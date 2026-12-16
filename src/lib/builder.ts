import { EXERCISES, GROUP_LABEL, getExercise } from './catalog'
import type { Equipment, Exercise, Level, MuscleGroup } from './types'

/** Ready-made splits for the "build with help" flow. */
export const PRESETS: { id: string; label: string; groups: MuscleGroup[] }[] = [
  { id: 'full', label: 'Corpo inteiro', groups: ['pernas', 'costas', 'peito', 'ombros', 'bracos'] },
  { id: 'upper', label: 'Superiores', groups: ['costas', 'peito', 'ombros', 'bracos'] },
  { id: 'lower', label: 'Inferiores', groups: ['pernas'] },
  { id: 'push', label: 'Empurrar', groups: ['peito', 'ombros', 'bracos'] },
  { id: 'pull', label: 'Puxar', groups: ['costas', 'bracos'] },
]

export const COUNT_BY_LEVEL: Record<Level, number> = { iniciante: 5, intermediario: 6, avancado: 7 }

/** "Costas, Peito e Pernas" */
export function focusFor(groups: MuscleGroup[]): string {
  const names = groups.map((g) => GROUP_LABEL[g])
  return names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} e ${names[names.length - 1]}`
}

/** Groups covered by a list of exercises, in the order they first appear. */
export const groupsOf = (ids: string[]): MuscleGroup[] => [...new Set(ids.map((id) => getExercise(id).group))]

function shuffle<T>(a: T[]): T[] {
  const out = [...a]
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]] }
  return out
}

/**
 * Suggests a balanced workout: exercises split evenly across the chosen groups,
 * multi-joint movements first, no two exercises with the same movement pattern when avoidable,
 * only with the chosen equipment. Random among equivalent options, so it can be asked again for another option.
 */
export function suggestWorkout(opts: { groups: MuscleGroup[]; equipment: Equipment[]; count: number }): string[] {
  const { groups, equipment, count } = opts
  const pool = (g: MuscleGroup) => {
    const list = shuffle(EXERCISES.filter((e) => e.group === g && equipment.includes(e.equipment)))
    return list.sort((a, b) => Number(b.compound) - Number(a.compound))
  }
  const byGroup = new Map(groups.map((g) => [g, pool(g)]))
  const live = groups.filter((g) => (byGroup.get(g)?.length ?? 0) > 0)
  if (live.length === 0) return []

  const picked: Exercise[] = []
  const patterns = new Set<string>()
  const take = (g: MuscleGroup): boolean => {
    const list = byGroup.get(g)!
    let i = list.findIndex((e) => !patterns.has(e.pattern))
    if (i < 0) i = 0
    const e = list.splice(i, 1)[0]
    if (!e) return false
    picked.push(e); patterns.add(e.pattern)
    return true
  }
  // Round-robin over the groups so the workout stays balanced.
  for (let round = 0; picked.length < count; round++) {
    let any = false
    for (const g of live) { if (picked.length >= count) break; any = take(g) || any }
    if (!any) break
  }
  // Big multi-joint movements first, then group order.
  const order = (e: Exercise) => (e.compound ? 0 : 10) + live.indexOf(e.group)
  return picked.sort((a, b) => order(a) - order(b)).map((e) => e.id)
}
