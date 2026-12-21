import { useSyncExternalStore } from 'react'
import { DEFAULT_WORKOUTS, getExercise } from './catalog'
import { DEFAULT_BLOCK_KG, PHASES, SESSIONS_PER_PHASE, blockKg, clampKg, repRange, toBlocks } from './phases'
import { bestE1rm, e1rm, entriesVolume, uid } from './stats'
import { cancelAlarm, celebrate, scheduleAlarm } from './audio'
import { mergeStates, restSync, type SyncAdapter } from './sync'
import { supabase, supabaseSync } from './supabase'
import type { ActiveSession, AppState, BodyLog, PlanExercise, Profile, SessionRecord, SetLog, Settings, Workout, WorkoutId } from './types'

const KEY = 'gymflow.state.v1'

function phaseExercise(p: PlanExercise, phaseIndex: number): PlanExercise {
  const ph = PHASES[phaseIndex]
  const ex = getExercise(p.exerciseId)
  return { ...p, sets: ex.compound ? ph.setsCompound : ph.setsIsolation, reps: ph.reps, restSeconds: ph.restSeconds }
}

export function defaultWorkout(id: 'A' | 'B' | 'C', phaseIndex = 0): Workout {
  const d = DEFAULT_WORKOUTS[id]
  return {
    id, name: d.name, focus: d.focus,
    exercises: d.exerciseIds.map((exId, i) =>
      phaseExercise({ slotId: `${id}${i + 1}`, defaultExerciseId: exId, exerciseId: exId, sets: 3, reps: '', restSeconds: 60, weightKg: getExercise(exId).defaultWeightKg }, phaseIndex)),
  }
}

function initialState(): AppState {
  return {
    version: 1,
    profile: { name: '', weightKg: 80, heightCm: 175, age: 30, sex: 'M', weeklyGoal: 3, goal: 'hipertrofia', level: 'intermediario', frequency: 3, limitations: '' },
    plan: { phaseIndex: 0, sessionsInPhase: 0, cycle: 1 },
    workouts: { A: defaultWorkout('A'), B: defaultWorkout('B'), C: defaultWorkout('C') },
    active: null,
    sessions: [],
    body: [],
    settings: { autoTimer: true, sound: true, vibrate: true, syncEndpoint: '', theme: 'original', mbxBlockKg: DEFAULT_BLOCK_KG },
    timer: { endsAt: null, pausedRemaining: null, total: 0, label: '' },
    sync: { lastSyncedAt: null, dirtySince: null, status: 'off' },
    updatedAt: Date.now(),
  }
}

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return initialState()
    const parsed = JSON.parse(raw) as AppState
    const base = initialState()
    return { ...base, ...parsed, profile: { ...base.profile, ...parsed.profile }, settings: { ...base.settings, ...parsed.settings }, sync: { ...base.sync, ...parsed.sync } }
  } catch {
    return initialState()
  }
}

let state: AppState = typeof localStorage !== 'undefined' ? load() : initialState()
const listeners = new Set<() => void>()

function emit() { listeners.forEach((l) => l()) }

/** Every write goes to localStorage immediately (local-first) and marks the state dirty for sync. */
export function setState(fn: (s: AppState) => AppState, opts: { dirty?: boolean } = {}) {
  const next = fn(state)
  const dirty = opts.dirty ?? true
  state = dirty ? { ...next, updatedAt: Date.now(), sync: { ...next.sync, dirtySince: next.sync.dirtySince ?? Date.now() } } : next
  try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* quota */ }
  emit()
  if (dirty) scheduleSync()
}

export function getState() { return state }

export function subscribe(l: () => void) { listeners.add(l); return () => { listeners.delete(l) } }

export function useApp(): AppState {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, () => state, () => state)
}

// Keep tabs in sync.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => { if (e.key === KEY) { state = load(); emit() } })
}

// ───────── PR events (for the celebration overlay) ─────────
type PrEvent = { exerciseId: string; weightKg: number; reps: number; e1rm: number }
const prListeners = new Set<(e: PrEvent) => void>()
export function onPR(fn: (e: PrEvent) => void) { prListeners.add(fn); return () => { prListeners.delete(fn) } }

// ───────── Profile, settings, body ─────────
export const updateProfile = (patch: Partial<Profile>) => setState((s) => ({ ...s, profile: { ...s.profile, ...patch } }))
export const updateSettings = (patch: Partial<Settings>) => setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }))
export function saveBodyLog(log: BodyLog) {
  setState((s) => ({ ...s, body: [...s.body.filter((b) => b.date !== log.date), log].sort((a, b) => a.date.localeCompare(b.date)) }))
  if (log.weightKg) updateProfile({ weightKg: log.weightKg })
}
export const removeBodyLog = (date: string) => setState((s) => ({ ...s, body: s.body.filter((b) => b.date !== date) }))

// ───────── Session execution ─────────
function buildSets(p: PlanExercise): SetLog[] {
  const [, hi] = repRange(p.reps)
  return Array.from({ length: p.sets }, () => ({ reps: hi, weightKg: p.weightKg, done: false }))
}

export function startSession(workoutId: WorkoutId) {
  setState((s) => {
    const entries: ActiveSession['entries'] = {}
    for (const p of s.workouts[workoutId].exercises) entries[p.slotId] = { slotId: p.slotId, exerciseId: p.exerciseId, sets: buildSets(p), note: '' }
    return { ...s, active: { workoutId, startedAt: Date.now(), entries } }
  })
}

export function discardSession() {
  stopTimer()
  setState((s) => ({ ...s, active: null }))
}

function patchEntry(slotId: string, fn: (sets: SetLog[]) => SetLog[], note?: string) {
  setState((s) => {
    if (!s.active) return s
    const e = s.active.entries[slotId]
    if (!e) return s
    return { ...s, active: { ...s.active, entries: { ...s.active.entries, [slotId]: { ...e, sets: fn(e.sets), note: note ?? e.note } } } }
  })
}

export const updateSet = (slotId: string, i: number, patch: Partial<SetLog>) =>
  patchEntry(slotId, (sets) => sets.map((x, j) => (j === i ? { ...x, ...patch } : x)))
export const addSet = (slotId: string) =>
  patchEntry(slotId, (sets) => (sets.length >= 8 ? sets : [...sets, { ...(sets[sets.length - 1] ?? { reps: 10, weightKg: 0 }), done: false, doneAt: undefined, pr: false, rpe: undefined }]))
export const removeSet = (slotId: string, i: number) => patchEntry(slotId, (sets) => (sets.length <= 1 ? sets : sets.filter((_, j) => j !== i)))
export const setNote = (slotId: string, note: string) => patchEntry(slotId, (x) => x, note)

export function toggleSet(slotId: string, i: number) {
  const s = state
  const entry = s.active?.entries[slotId]
  if (!s.active || !entry) return
  const set = entry.sets[i]
  if (set.done) { updateSet(slotId, i, { done: false, doneAt: undefined, pr: false }); return }

  const est = e1rm(set.weightKg, set.reps)
  const prior = bestE1rm(s.sessions, entry.exerciseId)
  const inSession = Math.max(0, ...entry.sets.filter((x, j) => j !== i && x.done).map((x) => e1rm(x.weightKg, x.reps)))
  const pr = prior > 0 && est > prior && est > inSession
  updateSet(slotId, i, { done: true, doneAt: Date.now(), pr })
  if (pr) {
    if (s.settings.sound) celebrate()
    if (s.settings.vibrate) navigator.vibrate?.([60, 40, 60, 40, 120])
    prListeners.forEach((l) => l({ exerciseId: entry.exerciseId, weightKg: set.weightKg, reps: set.reps, e1rm: est }))
  }
  const plan = s.workouts[s.active.workoutId].exercises.find((p) => p.slotId === slotId)
  if (s.settings.autoTimer && plan) startTimer(plan.restSeconds, getExercise(entry.exerciseId).name)
}

export interface FinishSummary { record: SessionRecord; phaseAdvanced: boolean; newPhaseIndex: number; cycle: number }

export function finishSession(): FinishSummary | null {
  const s = state
  if (!s.active) return null
  stopTimer()
  const entries = Object.values(s.active.entries)
    .map((e) => ({ ...e, sets: e.sets.filter((x) => x.done) }))
    .filter((e) => e.sets.length > 0)
  const prs = entries.flatMap((e) => e.sets.filter((x) => x.pr).map((x) => ({ exerciseId: e.exerciseId, weightKg: x.weightKg, reps: x.reps, e1rm: e1rm(x.weightKg, x.reps) })))
  const record: SessionRecord = {
    id: uid(), workoutId: s.active.workoutId, startedAt: s.active.startedAt, endedAt: Date.now(), phaseIndex: s.plan.phaseIndex,
    entries, volumeKg: entriesVolume(entries), setsDone: entries.reduce((t, e) => t + e.sets.length, 0), prs,
  }
  let { phaseIndex, sessionsInPhase, cycle } = s.plan
  let workouts = s.workouts
  let phaseAdvanced = false
  if (record.setsDone > 0) {
    sessionsInPhase++
    if (sessionsInPhase >= SESSIONS_PER_PHASE) {
      phaseAdvanced = true
      sessionsInPhase = 0
      const deload = phaseIndex === PHASES.length - 1
      phaseIndex = deload ? 0 : phaseIndex + 1
      if (deload) cycle++
      const change = deload ? -0.1 : PHASES[phaseIndex].loadChange
      workouts = advanceWorkouts(s.workouts, phaseIndex, change, blockKg(s.settings.mbxBlockKg))
    }
  }
  setState((st) => ({ ...st, active: null, sessions: record.setsDone > 0 ? [...st.sessions, record] : st.sessions, plan: { phaseIndex, sessionsInPhase, cycle }, workouts }))
  return { record, phaseAdvanced, newPhaseIndex: phaseIndex, cycle }
}

function advanceWorkouts(ws: AppState['workouts'], phaseIndex: number, change: number, block: number): AppState['workouts'] {
  const out = { ...ws }
  for (const id of Object.keys(ws)) {
    out[id] = { ...ws[id], exercises: ws[id].exercises.map((p) => {
      const ex = getExercise(p.exerciseId)
      const next = phaseExercise(p, phaseIndex)
      const mbx = ex.equipment === 'mbx'
      // On the MBX the new target lands on a whole number of stack blocks, so it can actually be pinned.
      const target = p.weightKg * (1 + change)
      const bumped = clampKg(mbx ? toBlocks(target, block).kg : target, ex.equipment)
      // Guarantee at least one step of progression when going up a phase: one stack block on the MBX, 5 kg elsewhere.
      const weightKg = change > 0 && bumped <= p.weightKg ? clampKg(mbx ? toBlocks(p.weightKg, block).kg + block : p.weightKg + 5, ex.equipment) : bumped
      return { ...next, weightKg }
    }) }
  }
  return out
}

// ───────── Plan editing (exercise swaps) ─────────
/** Mirrors a plan change into today's session without touching sets already done. */
function syncActive(s: AppState, w: WorkoutId, p: PlanExercise, replaced: boolean): AppState['active'] {
  const a = s.active
  if (!a || a.workoutId !== w || !a.entries[p.slotId]) return a
  const e = a.entries[p.slotId]
  const done = e.sets.filter((x) => x.done)
  if (replaced && done.length > 0) return a // keep what was already lifted on the old exercise
  const [, hi] = repRange(p.reps)
  const pending = Array.from({ length: Math.max(0, p.sets - done.length) }, () => ({ reps: hi, weightKg: p.weightKg, done: false }))
  return { ...a, entries: { ...a.entries, [p.slotId]: { ...e, exerciseId: p.exerciseId, sets: [...done, ...pending] } } }
}

export function updatePlanExercise(w: WorkoutId, slotId: string, patch: Partial<Omit<PlanExercise, 'slotId' | 'defaultExerciseId'>>) {
  setState((s) => {
    const list = s.workouts[w].exercises
    const cur = list.find((p) => p.slotId === slotId)
    if (!cur) return s
    const ex = getExercise(patch.exerciseId ?? cur.exerciseId)
    const next: PlanExercise = {
      ...cur, ...patch, custom: true,
      sets: Math.min(8, Math.max(1, patch.sets ?? cur.sets)),
      weightKg: clampKg(patch.weightKg ?? cur.weightKg, ex.equipment),
      restSeconds: Math.min(300, Math.max(15, patch.restSeconds ?? cur.restSeconds)),
    }
    const replaced = !!patch.exerciseId && patch.exerciseId !== cur.exerciseId
    const workouts = { ...s.workouts, [w]: { ...s.workouts[w], exercises: list.map((p) => (p.slotId === slotId ? next : p)) } }
    return { ...s, workouts, active: syncActive(s, w, next, replaced) }
  })
}

export function replaceExercise(w: WorkoutId, slotId: string, exerciseId: string) {
  const ex = getExercise(exerciseId)
  const cur = state.workouts[w].exercises.find((p) => p.slotId === slotId)
  if (!cur) return
  const sameEquip = getExercise(cur.exerciseId).equipment === ex.equipment
  updatePlanExercise(w, slotId, { exerciseId, weightKg: sameEquip ? cur.weightKg : ex.defaultWeightKg })
}

export function resetExercise(w: WorkoutId, slotId: string) {
  const cur = state.workouts[w]?.exercises.find((p) => p.slotId === slotId)
  if (!cur) return
  const def = newSlot(cur.slotId, cur.defaultExerciseId, state.plan.phaseIndex)
  setState((s) => {
    const workouts = { ...s.workouts, [w]: { ...s.workouts[w], exercises: s.workouts[w].exercises.map((p) => (p.slotId === slotId ? def : p)) } }
    return { ...s, workouts, active: syncActive(s, w, def, true) }
  })
}

// ───────── Workout list (built-in A/B/C + user-created) ─────────
function newSlot(slotId: string, exerciseId: string, phaseIndex: number): PlanExercise {
  return phaseExercise({ slotId, defaultExerciseId: exerciseId, exerciseId, sets: 3, reps: '', restSeconds: 60, weightKg: getExercise(exerciseId).defaultWeightKg }, phaseIndex)
}

/** Workout ids in display and rotation order (A, B, C, then the user's D, E...). */
export const workoutIds = (ws: AppState['workouts']): WorkoutId[] => Object.keys(ws).sort()

/** The workout after the last one trained, cycling through every workout in order. */
export function nextWorkoutId(s: Pick<AppState, 'sessions' | 'workouts'>): WorkoutId {
  const ids = workoutIds(s.workouts)
  const last = s.sessions[s.sessions.length - 1]?.workoutId
  const i = last ? ids.indexOf(last) : -1
  if (i >= 0) return ids[(i + 1) % ids.length]
  // Last trained workout was deleted: continue with the first one after it alphabetically.
  return (last && ids.find((id) => id > last)) || ids[0]
}

/** First free letter, preferring one that never appeared in the history so old sessions keep their meaning. */
export function freeWorkoutId(s: AppState = state): WorkoutId | null {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')
  const used = new Set(s.sessions.map((x) => x.workoutId))
  return letters.find((l) => !s.workouts[l] && !used.has(l)) ?? letters.find((l) => !s.workouts[l]) ?? null
}

export const MAX_WORKOUT_EXERCISES = 12

/**
 * Creates a workout (no id) or replaces the exercise list of an existing one.
 * Exercises kept from before keep their sets, loads and history; new ones start from the phase defaults.
 */
export function saveWorkout(input: { id?: WorkoutId; name: string; focus: string; exerciseIds: string[] }): WorkoutId | null {
  const id = input.id ?? freeWorkoutId()
  if (!id || input.exerciseIds.length === 0) return null
  setState((s) => {
    const prev = s.workouts[id]
    const pool = [...(prev?.exercises ?? [])]
    const exercises = input.exerciseIds.slice(0, MAX_WORKOUT_EXERCISES).map((exId) => {
      const i = pool.findIndex((p) => p.exerciseId === exId)
      if (i >= 0) return pool.splice(i, 1)[0]
      return newSlot(`${id}-${uid()}`, exId, s.plan.phaseIndex)
    })
    const name = input.name.trim() || `Treino ${id}`
    const workout: Workout = { ...(prev ?? {}), id, name, focus: input.focus.trim(), exercises, custom: prev ? prev.custom : true }
    return { ...s, workouts: { ...s.workouts, [id]: workout } }
  })
  return id
}

/** Deletes a workout. Its past sessions stay in the history. The last workout and the one in progress can't be deleted. */
export function deleteWorkout(id: WorkoutId): boolean {
  if (state.active?.workoutId === id || !state.workouts[id] || Object.keys(state.workouts).length <= 1) return false
  setState((s) => {
    const workouts = { ...s.workouts }
    delete workouts[id]
    return { ...s, workouts }
  })
  return true
}

/** Brings back a built-in workout (A, B or C) that was deleted. */
export function restoreDefaultWorkout(id: 'A' | 'B' | 'C') {
  setState((s) => ({ ...s, workouts: { ...s.workouts, [id]: defaultWorkout(id, s.plan.phaseIndex) } }))
}

// ───────── Rest timer ─────────
export function startTimer(seconds: number, label = 'Descanso') {
  const endsAt = Date.now() + seconds * 1000
  if (state.settings.sound) scheduleAlarm(seconds)
  setState((s) => ({ ...s, timer: { endsAt, pausedRemaining: null, total: seconds, label } }), { dirty: false })
}
export function adjustTimer(delta: number) {
  const t = state.timer
  if (!t.endsAt) return
  const remaining = Math.max(1, Math.round((t.endsAt - Date.now()) / 1000) + delta)
  if (state.settings.sound) scheduleAlarm(remaining)
  setState((s) => ({ ...s, timer: { ...t, endsAt: Date.now() + remaining * 1000, total: Math.max(t.total + delta, remaining) } }), { dirty: false })
}
export function stopTimer() {
  cancelAlarm()
  setState((s) => ({ ...s, timer: { endsAt: null, pausedRemaining: null, total: 0, label: '' } }), { dirty: false })
}

// ───────── Exercise videos ─────────
export function setExerciseVideo(exerciseId: string, youtubeId: string | null) {
  setState((s) => {
    const videos = { ...(s.videos ?? {}) }
    if (youtubeId) videos[exerciseId] = youtubeId
    else delete videos[exerciseId]
    return { ...s, videos }
  })
}

// ───────── Backup ─────────
export function exportJson(): string { return JSON.stringify(state, null, 2) }
export function importJson(text: string) {
  const parsed = JSON.parse(text) as AppState
  if (parsed.version !== 1 || !parsed.workouts || !Array.isArray(parsed.sessions)) throw new Error('Arquivo inválido')
  setState(() => ({ ...initialState(), ...parsed }))
}
export function resetAll() { setState(() => initialState()) }

/** Fills the app with 3 weeks of realistic sessions so the dashboards can be tried out. */
export function loadDemoData() {
  const s0 = initialState()
  const sessions: SessionRecord[] = []
  const order = ['A', 'B', 'C'] as const
  const now = Date.now()
  for (let i = 0; i < 9; i++) {
    const w = order[i % 3]
    const day = now - (26 - i * 3) * 86400000
    const entries = s0.workouts[w].exercises.map((p) => {
      const ex = getExercise(p.exerciseId)
      const kg = clampKg(p.weightKg + Math.floor(i / 3) * 5 - 5, ex.equipment)
      return { slotId: p.slotId, exerciseId: p.exerciseId, note: '', sets: Array.from({ length: p.sets }, (_, j) => ({ reps: 15 - j - (i % 2), weightKg: kg, done: true, doneAt: day + j * 90000 })) }
    })
    sessions.push({ id: uid(), workoutId: w, startedAt: day, endedAt: day + 52 * 60000, phaseIndex: 0, entries, volumeKg: entriesVolume(entries), setsDone: entries.reduce((t, e) => t + e.sets.length, 0), prs: [] })
  }
  const body: BodyLog[] = [0, 7, 14, 21].map((d, i) => ({ date: new Date(now - (21 - d) * 86400000).toISOString().slice(0, 10), weightKg: 82 - i * 0.6, waistCm: 90 - i * 0.7 }))
  setState((s) => ({ ...s, sessions, body, plan: { phaseIndex: 0, sessionsInPhase: 9, cycle: 1 }, profile: { ...s.profile, name: s.profile.name || 'Atleta', weightKg: 80.2 } }))
}

// ───────── Cloud sync ─────────
export function getSyncAdapter(): SyncAdapter | null {
  if (supabase) return supabaseSync(supabase)
  const ep = state.settings.syncEndpoint.trim()
  return ep ? restSync(ep) : null
}

let syncTimer: ReturnType<typeof setTimeout> | null = null
function scheduleSync() {
  if (!state.sync.user || !getSyncAdapter()) return
  if (syncTimer) clearTimeout(syncTimer)
  syncTimer = setTimeout(() => { if (navigator.onLine) void syncNow() }, 4000)
}

export async function syncNow() {
  const adapter = getSyncAdapter()
  if (!adapter || !state.sync.user) return
  setState((s) => ({ ...s, sync: { ...s.sync, status: 'syncing', message: undefined } }), { dirty: false })
  try {
    const remote = await adapter.pull()
    const merged = mergeStates(state, remote)
    await adapter.push({ ...merged, sync: { ...merged.sync, dirtySince: null } })
    setState(() => ({ ...merged, sync: { ...merged.sync, status: 'idle', lastSyncedAt: Date.now(), dirtySince: null } }), { dirty: false })
  } catch (e) {
    setState((s) => ({ ...s, sync: { ...s.sync, status: 'error', message: (e as Error).message } }), { dirty: false })
  }
}

// Keep the signed-in user in step with the Supabase session (restored on launch, token refresh, sign-out).
if (supabase) {
  supabase.auth.onAuthStateChange((event, session) => {
    const user = session?.user.email ?? undefined
    if (user === state.sync.user) return
    setState((s) => ({ ...s, sync: { ...s.sync, user, status: user ? 'idle' : 'off' } }), { dirty: false })
    if (user && (event === 'SIGNED_IN' || event === 'INITIAL_SESSION')) void syncNow()
  })
}

if (typeof window !== 'undefined') window.addEventListener('online', () => { if (state.sync.dirtySince) void syncNow() })
