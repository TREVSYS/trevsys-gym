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
/** Default weight of one block in the MBX weight stack (Renato's station uses 4 kg blocks). */
export const DEFAULT_BLOCK_KG = 4

export const PHASES: Phase[] = [
  { name: 'Adaptação Anatômica', short: 'Adaptação', setsIsolation: 3, setsCompound: 3, reps: '12-15', restSeconds: 60, loadChange: 0, description: 'Volume moderado e técnica: prepara tendões e articulações.' },
  { name: 'Hipertrofia 1', short: 'Hipertrofia 1', setsIsolation: 3, setsCompound: 4, reps: '10-12', restSeconds: 75, loadChange: 0.1, description: 'Mais volume, carga moderada, foco em tensão mecânica.' },
  { name: 'Hipertrofia 2', short: 'Hipertrofia 2', setsIsolation: 4, setsCompound: 4, reps: '8-10', restSeconds: 90, loadChange: 0.1, description: 'Intensidade maior, faixa de repetições menor.' },
  { name: 'Força Máxima', short: 'Força', setsIsolation: 4, setsCompound: 5, reps: '5-6', restSeconds: 120, loadChange: 0.15, description: 'Cargas altas, descanso longo, poucas repetições.' },
]

/** Keeps the exact weight (to 0.5 kg) and clamps it to 0–100 kg, for every equipment type. */
export function clampKg(kg: number, _equipment?: string): number {
  if (!Number.isFinite(kg)) return 0
  return Math.min(MAX_KG, Math.max(0, Math.round(kg * 2) / 2))
}

/** A valid block weight for the MBX stack (falls back to the 4 kg default). */
export function blockKg(v: number | undefined): number {
  return v && Number.isFinite(v) && v > 0 && v <= 50 ? v : DEFAULT_BLOCK_KG
}

/** Converts an exact weight into MBX stack blocks: the nearest block count and the load it gives. */
export function toBlocks(kg: number, block: number): { blocks: number; kg: number; exact: boolean } {
  const blocks = Math.round(kg / block)
  const load = Math.round(blocks * block * 10) / 10
  return { blocks, kg: load, exact: Math.abs(load - kg) < 0.05 }
}

/** Short label for the set grid, e.g. "9 bl" or "≈9 bl". */
export function blocksShort(kg: number, block: number): string {
  const b = toBlocks(kg, block)
  return `${b.exact ? '' : '≈'}${b.blocks} bl`
}

/** Full label, e.g. "9 blocos" or "≈ 9 blocos (36 kg)". */
export function blocksLabel(kg: number, block: number): string {
  const b = toBlocks(kg, block)
  const word = b.blocks === 1 ? 'bloco' : 'blocos'
  return b.exact ? `${b.blocks} ${word}` : `≈ ${b.blocks} ${word} (${b.kg} kg)`
}

export function repRange(reps: string): [number, number] {
  const m = reps.match(/(\d+)\s*[-–]\s*(\d+)/)
  if (m) return [Number(m[1]), Number(m[2])]
  const n = parseInt(reps, 10) || 10
  return [n, n]
}
