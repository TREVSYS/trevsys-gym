import { z } from 'zod'
import { getExercise, normalize } from './catalog'
import { MAX_KG, PHASES, clampKg, repRange } from './phases'
import { lastEntryFor } from './stats'
import type { AppState, PlanExercise, Profile, WorkoutId } from './types'

// ───────── Strict output schema (shared by every provider) ─────────
export const CoachActionSchema = z.object({
  id: z.string(),
  workoutId: z.enum(['A', 'B', 'C']),
  originalExerciseId: z.string(),
  sets: z.number().int().min(1).max(8).optional(),
  reps: z.string().regex(/^\d{1,2}(-\d{1,2})?$/).optional(),
  weightKg: z.number().min(0).max(MAX_KG).optional(),
  restSeconds: z.number().int().min(15).max(300).optional(),
  replacementExerciseId: z.string().optional(),
  reason: z.string(),
})
export const CoachResultSchema = z.object({
  summary: z.string(),
  actions: z.array(CoachActionSchema),
  alerts: z.array(z.string()),
})
export type CoachAction = z.infer<typeof CoachActionSchema>
export type CoachResult = z.infer<typeof CoachResultSchema> & { provider: string; createdAt: number; applied: string[] }

// ───────── Context sent to the model ─────────
export interface CoachContext {
  profile: Pick<Profile, 'goal' | 'level' | 'frequency' | 'limitations' | 'weightKg' | 'age' | 'sex'>
  phase: { index: number; name: string; sessionsDone: number; sessionsTotal: number; reps: string; restSeconds: number }
  equipment: string
  workouts: { id: WorkoutId; focus: string; exercises: (Omit<PlanExercise, 'slotId' | 'defaultExerciseId' | 'custom'> & { name: string; equipment: string })[] }[]
  recentLoads: { exerciseId: string; sets: { weightKg: number; reps: number }[] }[]
  /** Allowed ids for replacementExerciseId. */
  catalog: { id: string; name: string; group: string; equipment: string; pattern: string }[]
}

export function buildContext(s: AppState, catalog: CoachContext['catalog']): CoachContext {
  const ph = PHASES[s.plan.phaseIndex]
  const workouts = (['A', 'B', 'C'] as WorkoutId[]).map((id) => ({
    id,
    focus: s.workouts[id].focus,
    exercises: s.workouts[id].exercises.map((p) => ({
      exerciseId: p.exerciseId, name: getExercise(p.exerciseId).name, equipment: getExercise(p.exerciseId).equipment,
      sets: p.sets, reps: p.reps, weightKg: p.weightKg, restSeconds: p.restSeconds,
    })),
  }))
  const recentLoads = workouts.flatMap((w) => w.exercises).map((e) => {
    const last = lastEntryFor(s.sessions, e.exerciseId)
    return { exerciseId: e.exerciseId, sets: (last?.sets ?? []).filter((x) => x.done).map((x) => ({ weightKg: x.weightKg, reps: x.reps })) }
  })
  const { goal, level, frequency, limitations, weightKg, age, sex } = s.profile
  return {
    profile: { goal, level, frequency, limitations, weightKg, age, sex },
    phase: { index: s.plan.phaseIndex, name: ph.name, sessionsDone: s.plan.sessionsInPhase, sessionsTotal: 12, reps: ph.reps, restSeconds: ph.restSeconds },
    equipment: 'MBX Press PRO 100 kg (torre de 100 kg, incrementos de 5 kg)',
    workouts, recentLoads, catalog,
  }
}

export interface CoachProvider {
  id: string
  label: string
  recommend(ctx: CoachContext, signal?: AbortSignal): Promise<z.infer<typeof CoachResultSchema>>
}

// ───────── Provider 1: offline rule-based coach (always available) ─────────
export const localCoach: CoachProvider = {
  id: 'local',
  label: 'Coach offline (regras)',
  async recommend(ctx) {
    const lim = normalize(ctx.profile.limitations)
    const has = (...k: string[]) => k.some((x) => lim.includes(x))
    const actions = new Map<string, CoachAction>()
    const alerts: string[] = []
    const why: string[] = []
    const edit = (w: WorkoutId, exId: string, patch: Partial<CoachAction>, reason: string) => {
      const key = `${w}:${exId}`
      const prev = actions.get(key)
      actions.set(key, { id: key, workoutId: w, originalExerciseId: exId, ...prev, ...patch, reason: prev ? `${prev.reason} ${reason}` : reason })
    }
    const find = (exId: string) => {
      for (const w of ctx.workouts) { const e = w.exercises.find((x) => x.exerciseId === exId); if (e) return { w: w.id, e } }
      return null
    }

    // 1. Progressive overload from last session.
    const [lo, hi] = repRange(ctx.phase.reps)
    for (const w of ctx.workouts) for (const e of w.exercises) {
      const last = ctx.recentLoads.find((r) => r.exerciseId === e.exerciseId)
      if (!last || last.sets.length === 0) continue
      const allTop = last.sets.length >= e.sets && last.sets.every((s) => s.reps >= hi && s.weightKg >= e.weightKg)
      const missed = last.sets.filter((s) => s.reps < lo).length >= Math.ceil(last.sets.length / 2)
      if (allTop && e.weightKg < MAX_KG) edit(w.id, e.exerciseId, { weightKg: clampKg(e.weightKg + 5, e.equipment) }, `Você fez ${hi}+ reps em todas as séries: suba 5 kg.`)
      else if (missed && e.weightKg >= 5) edit(w.id, e.exerciseId, { weightKg: clampKg(e.weightKg - 5, e.equipment) }, `Metade das séries ficou abaixo de ${lo} reps: reduza 5 kg.`)
    }
    if (actions.size) why.push('Ajustei cargas pela regra de dupla progressão (topo da faixa em todas as séries = +5 kg).')

    // 2. Limitations.
    if (has('lombar', 'coluna', 'hernia')) {
      const hack = find('mbx-hack-prensa')
      if (hack) edit(hack.w, 'mbx-hack-prensa', { weightKg: clampKg(hack.e.weightKg * 0.8, 'mbx'), reps: ctx.phase.index >= 3 ? '8-10' : undefined }, 'Dor lombar: menos carga axial e reps mais altas no hack/prensa.')
      alerts.push('Dor lombar: mantenha a lombar apoiada no hack e na remada; pare se a dor irradiar para a perna.')
      why.push('Reduzi a carga axial por causa da lombar.')
    }
    if (has('condromal', 'joelho', 'patel', 'menisco')) {
      const ext = find('mbx-extensora')
      if (ext) edit(ext.w, 'mbx-extensora', { weightKg: clampKg(ext.e.weightKg * 0.7, 'mbx'), reps: '12-15' }, 'Condromalácia: extensora leve, amplitude parcial (últimos 60°).')
      const hack = find('mbx-hack-prensa')
      if (hack) edit(hack.w, 'mbx-hack-prensa', { reps: '12-15' }, 'Joelho: reps mais altas e descida até 90°.')
      alerts.push('Joelho: evite flexão profunda sob carga e dor anterior durante o movimento. Fortaleça glúteo médio.')
      why.push('Protegi a articulação patelofemoral.')
    }
    if (has('manguito', 'ombro', 'impacto')) {
      const testa = find('mbx-triceps-testa')
      if (testa) edit(testa.w, 'mbx-triceps-testa', { replacementExerciseId: 'gym-triceps-maquina' }, 'Manguito: troquei o tríceps acima da cabeça por um com braço ao lado do corpo.')
      const dev = find('mbx-desenvolvimento')
      if (dev) edit(dev.w, 'mbx-desenvolvimento', { weightKg: clampKg(dev.e.weightKg * 0.8, 'mbx') }, 'Manguito: menos carga no desenvolvimento e amplitude até a linha do queixo.')
      const fp = find('mbx-face-pull')
      if (fp) edit(fp.w, 'mbx-face-pull', { sets: Math.min(8, fp.e.sets + 1) }, 'Face pull extra fortalece os rotadores externos.')
      alerts.push('Ombro: sem dor acima de 3/10. Faça aquecimento com rotação externa leve antes do treino C.')
      why.push('Priorizei a saúde do manguito rotador.')
    }

    // 3. Goal and level.
    if (ctx.profile.goal === 'emagrecimento') {
      for (const w of ctx.workouts) for (const e of w.exercises.filter((x) => !getExercise(x.exerciseId).compound))
        edit(w.id, e.exerciseId, { restSeconds: Math.max(30, e.restSeconds - 15) }, 'Emagrecimento: descanso menor nos isoladores aumenta a densidade do treino.')
      why.push('Encurtei descansos nos exercícios isolados para mais densidade.')
    }
    if (ctx.profile.goal === 'forca' && ctx.phase.index < 3) {
      for (const w of ctx.workouts) { const c = w.exercises.find((x) => getExercise(x.exerciseId).compound); if (c) edit(w.id, c.exerciseId, { restSeconds: Math.max(c.restSeconds, 120) }, 'Força: descanso completo no exercício principal.') }
      why.push('Força: descanso maior nos multiarticulares.')
    }
    if (ctx.profile.level === 'iniciante') {
      for (const w of ctx.workouts) for (const e of w.exercises) if (e.sets > 3) edit(w.id, e.exerciseId, { sets: 3 }, 'Iniciante: 3 séries bem feitas bastam.')
    }
    if (ctx.profile.frequency < 3) alerts.push('Com menos de 3 treinos por semana cada grupo é treinado menos de 1x. Tente manter A/B/C na semana.')
    if (ctx.profile.frequency > 5) alerts.push('Acima de 5 treinos/semana, durma 7–9 h e monitore dores para evitar overreaching.')

    const list = [...actions.values()].map((a) => Object.fromEntries(Object.entries(a).filter(([, v]) => v !== undefined)) as CoachAction)
    return {
      summary: `Fase ${ctx.phase.name} (${ctx.phase.sessionsDone}/12). ${why.join(' ') || 'Seu plano está coerente com a fase e o objetivo. Continue registrando as cargas para eu ajustar a progressão.'}`,
      actions: list,
      alerts,
    }
  },
}

// ───────── Provider 2: remote LLM endpoint (backend to be chosen) ─────────
// POST {context} → must answer JSON that matches CoachResultSchema.
// Plug any server here (Edge Function, Worker, TanStack Start server function...).
export function remoteCoach(endpoint: string): CoachProvider {
  return {
    id: 'remote',
    label: 'Coach IA (LLM)',
    async recommend(ctx, signal) {
      const res = await fetch(endpoint, {
        method: 'POST', signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ context: ctx }),
      })
      if (!res.ok) throw new Error(`Servidor do coach respondeu ${res.status}`)
      return CoachResultSchema.parse(await res.json())
    },
  }
}

/** Drops actions that reference unknown ids, so a model can never corrupt the plan. */
export function sanitize(result: z.infer<typeof CoachResultSchema>, ctx: CoachContext) {
  const ids = new Set(ctx.catalog.map((c) => c.id))
  return {
    ...result,
    actions: result.actions.filter((a) =>
      ctx.workouts.find((w) => w.id === a.workoutId)?.exercises.some((e) => e.exerciseId === a.originalExerciseId) &&
      (!a.replacementExerciseId || ids.has(a.replacementExerciseId))),
  }
}
