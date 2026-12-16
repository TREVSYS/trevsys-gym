import type { ReactNode } from 'react'
import { palette } from './theme'

/**
 * A tiny 2D "rig" used to draw the exercise demonstrations.
 *
 * Angles are in degrees, measured from straight down and turning towards +x:
 * 0 = down, 90 = forward (side view) / outward (front and top views), 180 = up, -90 = back.
 * A pose is a flat record of numbers so that two poses can be interpolated key by key.
 */
export type View = 'side' | 'front' | 'top'
export type Pose = Record<string, number>
export type P = { x: number; y: number }
export type Seg = 'ua' | 'fa' | 'th' | 'sh' | 'trunk' | 'delt' | 'glute' | 'trap' | 'chest' | 'lats'

export const GROUND = 160
export const LEN = { trunk: 46, ua: 28, fa: 26, th: 40, sh: 38, ft: 11, head: 8, neck: 11, shoulder: 16, hip: 8 }

export const COLOR = {
  body: '#6B6B78',
  far: '#3F3F48',
  get hl() { return palette().primary },
  kit: '#8A8A8A',
  kitDark: '#4A4A4A',
  cable: '#C9C9C9',
  load: '#F5F5F5',
  ground: '#2A2A2A',
}

/** Default pose values; every demo pose is merged over this. */
export const BASE: Pose = {
  hx: 100, hy: GROUND - LEN.th - LEN.sh - 3, tr: 180, shr: 0,
  ua: 5, fa: 5, ul: 1, th: 0, sh: 0, ft: 90, tl: 1, sl: 1,
}

export interface Joints {
  view: View
  /** Hip (right hip in front/top views) and its far/left twin. */
  H: P; H2: P
  /** Shoulder (right) and far/left twin. */
  S: P; S2: P
  /** Neck base, head centre, hip centre. */
  N: P; C: P; Hc: P
  E: P; W: P; K: P; A: P; T: P
  E2: P; W2: P; K2: P; A2: P; T2: P
}

const rad = (d: number) => (d * Math.PI) / 180
export const dir = (a: number, l = 1): P => ({ x: Math.sin(rad(a)) * l, y: Math.cos(rad(a)) * l })
export const add = (p: P, q: P): P => ({ x: p.x + q.x, y: p.y + q.y })
export const dist = (p: P, q: P) => Math.hypot(p.x - q.x, p.y - q.y)
export const mid = (p: P, q: P, t = 0.5): P => ({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t })

/** Value of a key with a fallback (used for the far/left limb keys, e.g. `ua2`). */
const v = (p: Pose, k: string, fb: string) => p[k] ?? p[fb]

export function solve(view: View, pose: Pose): Joints {
  const p = { ...BASE, ...pose }
  const Hc = { x: p.hx, y: p.hy }
  const m = view === 'side' ? 1 : -1 // the left limbs mirror the right ones in front/top views

  if (view === 'side') {
    const S = add(add(Hc, dir(p.tr, LEN.trunk)), { x: 0, y: -p.shr })
    const N = S
    const C = add(S, dir(p.tr, LEN.neck + LEN.head - 2))
    const limbs = (sfx: string) => {
      const E = add(S, dir(v(p, 'ua' + sfx, 'ua'), LEN.ua * v(p, 'ul' + sfx, 'ul')))
      const W = add(E, dir(v(p, 'fa' + sfx, 'fa'), LEN.fa))
      const K = add(Hc, dir(v(p, 'th' + sfx, 'th'), LEN.th * v(p, 'tl' + sfx, 'tl')))
      const A = add(K, dir(v(p, 'sh' + sfx, 'sh'), LEN.sh * v(p, 'sl' + sfx, 'sl')))
      const T = add(A, dir(v(p, 'ft' + sfx, 'ft'), LEN.ft))
      return { E, W, K, A, T }
    }
    const n = limbs(''), f = limbs('2')
    return { view, H: Hc, H2: Hc, S, S2: S, N, C, Hc, ...n, E2: f.E, W2: f.W, K2: f.K, A2: f.A, T2: f.T }
  }

  const N = { x: Hc.x, y: Hc.y - LEN.trunk - p.shr }
  const S = { x: N.x + LEN.shoulder, y: N.y }
  const S2 = { x: N.x - LEN.shoulder, y: N.y }
  const C = view === 'top' ? N : { x: N.x, y: N.y - LEN.neck - LEN.head + 4 + p.shr * 0.6 }
  const H = { x: Hc.x + LEN.hip, y: Hc.y }
  const H2 = { x: Hc.x - LEN.hip, y: Hc.y }
  const limbs = (sfx: string, s: P, h: P, sign: number) => {
    const a = (k: string) => v(p, k + sfx, k) * sign
    const E = add(s, dir(a('ua'), LEN.ua * v(p, 'ul' + sfx, 'ul')))
    const W = add(E, dir(a('fa'), LEN.fa))
    const K = add(h, dir(a('th'), LEN.th * v(p, 'tl' + sfx, 'tl')))
    const A = add(K, dir(a('sh'), LEN.sh * v(p, 'sl' + sfx, 'sl')))
    const T = add(A, { x: 5 * sign, y: 0 })
    return { E, W, K, A, T }
  }
  const r = limbs('', S, H, 1), l = limbs('2', S2, H2, m)
  return { view, H, H2, S, S2, N, C, Hc, ...r, E2: l.E, W2: l.W, K2: l.K, A2: l.A, T2: l.T }
}

export function lerpPose(a: Pose, b: Pose, t: number): Pose {
  const out: Pose = {}
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = a[k] ?? BASE[k] ?? b[k], y = b[k] ?? BASE[k] ?? a[k]
    out[k] = x + (y - x) * t
  }
  return out
}

// ───────── Drawing helpers ─────────
export const Ln = ({ a, b, w = 3, c = COLOR.kit, o }: { a: P; b: P; w?: number; c?: string; o?: number }) =>
  <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={c} strokeWidth={w} strokeLinecap="round" opacity={o} />

/** Cable station: a column with a pulley at `anchor` and a weight stack that rises as the cable is pulled. */
export function Station({ x, anchor, to, rest, top = 12 }: { x: number; anchor: P; to: P | P[]; rest: number; top?: number }) {
  const ends = Array.isArray(to) ? to : [to]
  const pulled = Math.max(0, dist(anchor, ends[0]) - rest)
  const lift = Math.min(40, pulled * 0.55)
  return (
    <g>
      <rect x={x - 7} y={top} width={14} height={GROUND - top} rx={3} fill="none" stroke={COLOR.kitDark} strokeWidth={2} />
      <rect x={x - 5} y={GROUND - 24 - lift} width={10} height={22} rx={2} fill={COLOR.hl} opacity={0.8} />
      <Ln a={{ x, y: top + 4 }} b={{ x, y: GROUND - 24 - lift }} w={1} c={COLOR.cable} o={0.6} />
      {ends.map((e, i) => <Ln key={i} a={anchor} b={e} w={1.5} c={COLOR.cable} />)}
      <circle cx={anchor.x} cy={anchor.y} r={3.5} fill={COLOR.kitDark} stroke={COLOR.kit} strokeWidth={1.5} />
    </g>
  )
}

/** Dumbbell: end-on (side view) or seen from the front. */
export function Dumbbell({ p, view }: { p: P; view: View }) {
  if (view === 'side') return <circle cx={p.x} cy={p.y} r={5} fill={COLOR.load} stroke={COLOR.kitDark} strokeWidth={1.5} />
  return (
    <g>
      <Ln a={{ x: p.x - 7, y: p.y }} b={{ x: p.x + 7, y: p.y }} w={2} c={COLOR.load} />
      <rect x={p.x - 10} y={p.y - 5} width={4} height={10} rx={1} fill={COLOR.load} />
      <rect x={p.x + 6} y={p.y - 5} width={4} height={10} rx={1} fill={COLOR.load} />
    </g>
  )
}

export const Handle = ({ p }: { p: P }) => <circle cx={p.x} cy={p.y} r={3.2} fill={COLOR.load} />
export const Pad = ({ p, r = 5 }: { p: P; r?: number }) => <circle cx={p.x} cy={p.y} r={r} fill={COLOR.kitDark} stroke={COLOR.kit} strokeWidth={1.5} />
export const Block = ({ x, y, w, h, c = COLOR.kitDark }: { x: number; y: number; w: number; h: number; c?: string }) =>
  <rect x={x} y={y} width={w} height={h} rx={2.5} fill={c} />

// ───────── Figure ─────────
const limb = (pts: P[], c: string, w: number, outline = false) => {
  const d = pts.map((q) => `${q.x},${q.y}`).join(' ')
  const line = <polyline points={d} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
  if (!outline) return line
  return <g><polyline points={d} fill="none" stroke="#111" strokeWidth={w + 3} strokeLinecap="round" strokeLinejoin="round" />{line}</g>
}

export function Figure({ j, hl, legs = true }: { j: Joints; hl: Seg[]; legs?: boolean }) {
  const on = (s: Seg) => hl.includes(s)
  const H = COLOR.hl
  const arm = (S: P, E: P, W: P, c: string) => <g>{limb([S, E, W], c, 7, true)}{on('ua') && limb([S, mid(S, E, 0.85)], H, 5)}{on('fa') && limb([mid(E, W, 0.1), mid(E, W, 0.75)], H, 5)}</g>
  const leg = (Hp: P, K: P, A: P, T: P, c: string) => (
    <g>{limb([Hp, K, A, T], c, 9, true)}{on('th') && limb([mid(Hp, K, 0.15), mid(Hp, K, 0.9)], H, 6.5)}{on('sh') && limb([mid(K, A, 0.12), mid(K, A, 0.7)], H, 6.5)}</g>
  )

  if (j.view === 'side') {
    return (
      <g>
        {arm(j.S, j.E2, j.W2, COLOR.far)}
        {legs && leg(j.H, j.K2, j.A2, j.T2, COLOR.far)}
        {limb([j.H, j.S], COLOR.body, 15)}
        {on('trunk') && limb([mid(j.H, j.S, 0.2), mid(j.H, j.S, 0.85)], H, 8)}
        {on('chest') && limb([mid(j.H, j.S, 0.6), mid(j.H, j.S, 0.9)], H, 9)}
        {on('glute') && <circle cx={j.H.x} cy={j.H.y} r={6} fill={H} />}
        <Ln a={j.S} b={j.C} w={6} c={COLOR.body} />
        {on('trap') && <Ln a={mid(j.S, j.C, 0)} b={mid(j.S, j.C, 0.4)} w={7} c={H} />}
        <circle cx={j.C.x} cy={j.C.y} r={LEN.head} fill={COLOR.body} />
        {legs && leg(j.H, j.K, j.A, j.T, COLOR.body)}
        {arm(j.S, j.E, j.W, COLOR.body)}
        {on('delt') && <circle cx={j.S.x} cy={j.S.y} r={5.5} fill={H} />}
      </g>
    )
  }

  if (j.view === 'top') {
    return (
      <g>
        <ellipse cx={j.N.x} cy={j.N.y} rx={LEN.shoulder + 4} ry={9} fill={COLOR.body} />
        {on('chest') && <ellipse cx={j.N.x} cy={j.N.y + 4} rx={13} ry={4.5} fill={H} />}
        {on('trap') && <ellipse cx={j.N.x} cy={j.N.y - 4} rx={13} ry={4} fill={H} />}
        {arm(j.S2, j.E2, j.W2, COLOR.body)}
        {arm(j.S, j.E, j.W, COLOR.body)}
        {on('delt') && <><circle cx={j.S.x} cy={j.S.y} r={5.5} fill={H} /><circle cx={j.S2.x} cy={j.S2.y} r={5.5} fill={H} /></>}
        <circle cx={j.C.x} cy={j.C.y} r={LEN.head + 1} fill="#7A7A88" />
        <path d={`M${j.C.x - 3} ${j.C.y + 8} l3 4 l3 -4z`} fill="#7A7A88" />
      </g>
    )
  }

  // front
  const torso = `M${j.S2.x - 2} ${j.S2.y - 3} L${j.S.x + 2} ${j.S.y - 3} L${j.H.x + 3} ${j.H.y + 2} L${j.H2.x - 3} ${j.H2.y + 2}Z`
  return (
    <g>
      {legs && leg(j.H2, j.K2, j.A2, j.T2, COLOR.body)}
      {legs && leg(j.H, j.K, j.A, j.T, COLOR.body)}
      <path d={torso} fill={COLOR.body} stroke={COLOR.body} strokeWidth={4} strokeLinejoin="round" />
      {on('chest') && <><rect x={j.N.x - 14} y={j.N.y + 2} width={12} height={13} rx={4} fill={H} /><rect x={j.N.x + 2} y={j.N.y + 2} width={12} height={13} rx={4} fill={H} /></>}
      {on('lats') && <><path d={`M${j.S2.x + 2} ${j.S2.y + 6} L${j.N.x - 5} ${j.N.y + 34} L${j.S2.x + 6} ${j.S2.y + 26}Z`} fill={H} /><path d={`M${j.S.x - 2} ${j.S.y + 6} L${j.N.x + 5} ${j.N.y + 34} L${j.S.x - 6} ${j.S.y + 26}Z`} fill={H} /></>}
      {on('trunk') && <rect x={j.N.x - 10} y={j.N.y + 4} width={20} height={36} rx={5} fill={H} />}
      {on('glute') && <><circle cx={j.H.x + 3} cy={j.H.y - 3} r={5} fill={H} /><circle cx={j.H2.x - 3} cy={j.H2.y - 3} r={5} fill={H} /></>}
      <Ln a={j.N} b={j.C} w={7} c={COLOR.body} />
      {on('trap') && <path d={`M${j.S2.x + 2} ${j.S2.y - 2} Q${j.N.x} ${j.N.y - 14} ${j.S.x - 2} ${j.S.y - 2}`} fill="none" stroke={H} strokeWidth={5} strokeLinecap="round" />}
      <circle cx={j.C.x} cy={j.C.y} r={LEN.head} fill={COLOR.body} />
      {arm(j.S2, j.E2, j.W2, COLOR.body)}
      {arm(j.S, j.E, j.W, COLOR.body)}
      {on('delt') && <><circle cx={j.S.x} cy={j.S.y} r={5.5} fill={H} /><circle cx={j.S2.x} cy={j.S2.y} r={5.5} fill={H} /></>}
    </g>
  )
}

export type Props = (j: Joints, j0: Joints) => ReactNode
