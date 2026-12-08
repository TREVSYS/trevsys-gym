import type { SessionEntry, SessionRecord, SetLog } from './types'

/** Epley estimate of one-rep max. */
export function e1rm(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0
  if (reps === 1) return weightKg
  return Math.round(weightKg * (1 + reps / 30) * 10) / 10
}

export function setsVolume(sets: SetLog[]): number {
  return sets.filter((s) => s.done).reduce((t, s) => t + s.weightKg * s.reps, 0)
}

export function entriesVolume(entries: SessionEntry[]): number {
  return entries.reduce((t, e) => t + setsVolume(e.sets), 0)
}

export function bestE1rm(sessions: SessionRecord[], exerciseId: string): number {
  let best = 0
  for (const s of sessions)
    for (const e of s.entries)
      if (e.exerciseId === exerciseId)
        for (const set of e.sets) if (set.done) best = Math.max(best, e1rm(set.weightKg, set.reps))
  return best
}

export function lastEntryFor(sessions: SessionRecord[], exerciseId: string): SessionEntry | null {
  for (let i = sessions.length - 1; i >= 0; i--) {
    const e = sessions[i].entries.find((x) => x.exerciseId === exerciseId && x.sets.some((s) => s.done))
    if (e) return e
  }
  return null
}

export function startOfWeek(ts: number): number {
  const d = new Date(ts)
  d.setHours(0, 0, 0, 0)
  const dow = (d.getDay() + 6) % 7 // Monday = 0
  d.setDate(d.getDate() - dow)
  return d.getTime()
}

export function weeklyVolume(sessions: SessionRecord[], weeks = 8): { weekStart: number; volume: number; count: number }[] {
  const now = startOfWeek(Date.now())
  const out = Array.from({ length: weeks }, (_, i) => ({ weekStart: now - (weeks - 1 - i) * 7 * 86400000, volume: 0, count: 0 }))
  for (const s of sessions) {
    const w = startOfWeek(s.startedAt)
    const slot = out.find((o) => Math.abs(o.weekStart - w) < 2 * 3600000)
    if (slot) { slot.volume += s.volumeKg; slot.count++ }
  }
  return out
}

/** Consecutive weeks (ending this week or last) that met the weekly goal. */
export function streakWeeks(sessions: SessionRecord[], goal: number): number {
  const wv = weeklyVolume(sessions, 52)
  let i = wv.length - 1
  if (wv[i].count < goal) i-- // current week may still be in progress
  let n = 0
  for (; i >= 0 && wv[i].count >= goal; i--) n++
  return n
}

export function exerciseProgress(sessions: SessionRecord[], exerciseId: string) {
  const pts: { t: number; e1rm: number; topKg: number }[] = []
  for (const s of sessions) {
    let best = 0, top = 0
    for (const e of s.entries) if (e.exerciseId === exerciseId)
      for (const set of e.sets) if (set.done) { best = Math.max(best, e1rm(set.weightKg, set.reps)); top = Math.max(top, set.weightKg) }
    if (best > 0) pts.push({ t: s.startedAt, e1rm: best, topKg: top })
  }
  return pts
}

export function fmtKg(n: number): string {
  return n >= 1000 ? `${(n / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} t` : `${Math.round(n).toLocaleString('pt-BR')} kg`
}

export function fmtDuration(ms: number): string {
  const m = Math.round(ms / 60000)
  return m >= 60 ? `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}` : `${m} min`
}

export function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36)
}
