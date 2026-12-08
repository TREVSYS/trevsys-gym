export interface Phase {
  name: string
  short: string
  setsIsolation: number
  setsCompound: number
  reps: string
  restSeconds: number
  /** Load change (fraction) applied when entering the phase. */
  loadChange: number
  description: string
}

export const SESSIONS_PER_PHASE = 12
export const MAX_KG = 100
export const STEP_KG = 5

export const PHASES: Phase[] = [
  { name: 'Adaptação Anatômica', short: 'Adaptação', setsIsolation: 3, setsCompound: 3, reps: '12-15', restSeconds: 60, loadChange: 0, description: 'Volume moderado e técnica: prepara tendões e articulações.' },
  { name: 'Hipertrofia 1', short: 'Hipertrofia 1', setsIsolation: 3, setsCompound: 4, reps: '10-12', restSeconds: 75, loadChange: 0.1, description: 'Mais volume, carga moderada, foco em tensão mecânica.' },
  { name: 'Hipertrofia 2', short: 'Hipertrofia 2', setsIsolation: 4, setsCompound: 4, reps: '8-10', restSeconds: 90, loadChange: 0.1, description: 'Intensidade maior, faixa de repetições menor.' },
  { name: 'Força Máxima', short: 'Força', setsIsolation: 4, setsCompound: 5, reps: '5-6', restSeconds: 120, loadChange: 0.15, description: 'Cargas altas, descanso longo, poucas repetições.' },
]

/** Rounds to the 5 kg plate step of the MBX tower and clamps to 0–100 kg. */
export function snapKg(kg: number): number {
  if (!Number.isFinite(kg)) return 0
  return Math.min(MAX_KG, Math.max(0, Math.round(kg / STEP_KG) * STEP_KG))
}

export function clampKg(kg: number, equipment: string): number {
  return equipment === 'mbx' ? snapKg(kg) : Math.min(MAX_KG, Math.max(0, Math.round(kg * 2) / 2))
}

export function repRange(reps: string): [number, number] {
  const m = reps.match(/(\d+)\s*[-–]\s*(\d+)/)
  if (m) return [Number(m[1]), Number(m[2])]
  const n = parseInt(reps, 10) || 10
  return [n, n]
}
