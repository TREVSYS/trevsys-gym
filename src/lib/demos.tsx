import type { Exercise } from './types'
import { Block, COLOR, Dumbbell, GROUND, Handle, LEN, Ln, Pad, Station, add, dir, mid, type P, type Pose, type Props, type Seg, type View } from './rig'

/** An animated demonstration: start pose → end pose, with the equipment drawn around the figure. */
export interface Demo {
  view: View
  /** Start (stretched) and end (contracted) poses. */
  from: Pose
  to: Pose
  /** Body parts lit up in the accent colour: where the exercise is felt. */
  hl: Seg[]
  /** Drawn behind / in front of the figure. */
  back?: Props
  front?: Props
  legs?: boolean
  /** Seconds: lifting, hold at the top, lowering. */
  tempo?: [number, number, number]
}

const G = GROUND

/** Two-link leg IK: thigh/shin angles that put the ankle at `ankle`, knee bent towards `bend` (+1 = knee on the up side). */
function legIK(hip: P, ankle: P, bend = 1): { th: number; sh: number } {
  const dx = ankle.x - hip.x, dy = ankle.y - hip.y
  const d = Math.min(Math.hypot(dx, dy), LEN.th + LEN.sh - 0.5)
  const base = (Math.atan2(dx, dy) * 180) / Math.PI
  const a = (Math.acos((LEN.th ** 2 + d ** 2 - LEN.sh ** 2) / (2 * LEN.th * d)) * 180) / Math.PI
  const th = base + a * bend
  const knee = add(hip, dir(th, LEN.th))
  const sh = (Math.atan2(ankle.x - knee.x, ankle.y - knee.y) * 180) / Math.PI
  return { th, sh }
}
const LP_HIP = { x: 70, y: 128 }, LP_DIR = 122
const lpLeg = (reach: number) => ({ hx: LP_HIP.x, hy: LP_HIP.y, ...legIK(LP_HIP, add(LP_HIP, dir(LP_DIR, reach))), ft: LP_DIR + 90 })
const SIT = 119 // hip height when seated with thighs level
const STAND = G - 40 - 38 - 3

// ───────── Shared equipment pieces ─────────
const seatSide = (hx: number, back = true): Props => () => (
  <g>
    <Block x={hx - 14} y={SIT + 6} w={34} h={7} />
    <Ln a={{ x: hx + 2, y: SIT + 13 }} b={{ x: hx + 2, y: G }} w={4} c={COLOR.kitDark} />
    {back && <Ln a={{ x: hx - 12, y: SIT + 4 }} b={{ x: hx - 15, y: SIT - 44 }} w={7} c={COLOR.kitDark} />}
  </g>
)
const seatFront = (hy: number): Props => (j) => (
  <g>
    <Block x={j.Hc.x - 24} y={hy + 5} w={48} h={7} />
    <Ln a={{ x: j.Hc.x, y: hy + 12 }} b={{ x: j.Hc.x, y: G }} w={4} c={COLOR.kitDark} />
  </g>
)
const db: Props = (j) => <Dumbbell p={j.W} view={j.view} />
const dbBoth: Props = (j) => <g><Dumbbell p={j.W} view={j.view} /><Dumbbell p={j.W2} view={j.view} /></g>
const bothHands: Props = (j) => <g><Handle p={j.W} /><Handle p={j.W2} /></g>

// Seated legs seen from the front: short thighs (pointing at the viewer) and shins down.
const sitFrontLegs: Pose = { th: 6, tl: 0.3, sh: 0, sl: 0.92 }
const standArmsDown: Pose = { ua: 13, fa: 6 }

export const DEMOS: Record<string, Demo> = {
  // ───────── Costas ─────────
  pulldown: {
    view: 'front', hl: ['lats', 'ua'],
    from: { hy: 112, ...sitFrontLegs, ua: 158, fa: 168 },
    to: { hy: 112, ...sitFrontLegs, ua: 62, fa: 176 },
    back: (j, j0) => {
      const bar = mid(j.W, j.W2), anchor = { x: 100, y: 6 }
      return (
        <g>
          <rect x={169} y={4} width={14} height={G - 4} rx={3} fill="none" stroke={COLOR.kitDark} strokeWidth={2} />
          <Ln a={anchor} b={{ x: 176, y: 6 }} w={1.5} c={COLOR.cable} />
          <Ln a={anchor} b={bar} w={1.5} c={COLOR.cable} />
          <rect x={171} y={G - 24 - Math.min(40, Math.max(0, bar.y - mid(j0.W, j0.W2).y) * 0.55)} width={10} height={22} rx={2} fill={COLOR.hl} opacity={0.8} />
          <circle cx={anchor.x} cy={anchor.y} r={3.5} fill={COLOR.kitDark} stroke={COLOR.kit} strokeWidth={1.5} />
          {seatFront(112)(j, j0)}
          <Block x={j.Hc.x - 26} y={118} w={52} h={6} />
        </g>
      )
    },
    front: (j) => <Ln a={add(j.W2, { x: -10, y: 2 })} b={add(j.W, { x: 10, y: 2 })} w={3.5} c={COLOR.load} />,
  },
  pullup: {
    view: 'front', hl: ['lats', 'ua'],
    from: { hy: 110, ua: 150, fa: 160, th: 4, sh: -2, sl: 0.42 },
    to: { hy: 78, ua: 70, fa: 175, th: 4, sh: -2, sl: 0.42 },
    back: () => <g><Ln a={{ x: 40, y: 15.6 }} b={{ x: 160, y: 15.6 }} w={4} c={COLOR.load} /><Ln a={{ x: 40, y: 12 }} b={{ x: 40, y: G }} w={4} c={COLOR.kitDark} /><Ln a={{ x: 160, y: 12 }} b={{ x: 160, y: G }} w={4} c={COLOR.kitDark} /></g>,
    tempo: [1.1, 0.5, 1.8],
  },
  'row-cable': {
    view: 'side', hl: ['trunk', 'ua'],
    from: { hx: 62, hy: 132, tr: 168, ua: 102, fa: 98, th: 80, sh: 98, ft: 180 },
    to: { hx: 62, hy: 132, tr: 180, ua: -32, fa: 84, th: 80, sh: 98, ft: 180 },
    back: (j, j0) => (
      <g>
        <Station x={186} anchor={{ x: 180, y: 126 }} to={j.W} rest={Math.hypot(180 - j0.W.x, 126 - j0.W.y)} />
        <Block x={30} y={136} w={60} h={6} />
        <Ln a={{ x: 60, y: 142 }} b={{ x: 60, y: G }} w={4} c={COLOR.kitDark} />
        <Ln a={{ x: 138, y: 112 }} b={{ x: 132, y: G }} w={5} c={COLOR.kitDark} />
      </g>
    ),
    front: (j) => <Handle p={j.W} />,
    tempo: [1, 1, 1.8],
  },
  'row-machine': {
    view: 'side', hl: ['trunk', 'ua'],
    from: { hx: 70, hy: SIT, tr: 172, ua: 92, fa: 90, th: 90 },
    to: { hx: 70, hy: SIT, tr: 172, ua: -42, fa: 78, th: 90 },
    back: (j, j0) => <g>{seatSide(70, false)(j, j0)}<Block x={j0.S.x + 12} y={j0.S.y - 2} w={8} h={30} /></g>,
    front: (j) => <Handle p={j.W} />,
    tempo: [1, 1, 1.8],
  },
  'row-dumbbell': {
    view: 'side', hl: ['trunk', 'ua'],
    from: { hx: 92, hy: 86, tr: 98, th: 10, sh: -8, ua: 0, fa: 0, th2: 2, sh2: -90, tl2: 0.95, ft2: 0, ua2: 24, fa2: -16 },
    to: { hx: 92, hy: 86, tr: 98, th: 10, sh: -8, ua: -70, fa: 4, th2: 2, sh2: -90, tl2: 0.95, ft2: 0, ua2: 24, fa2: -16 },
    back: () => <g><Block x={40} y={124} w={120} h={7} /><Ln a={{ x: 50, y: 131 }} b={{ x: 50, y: G }} w={4} c={COLOR.kitDark} /><Ln a={{ x: 150, y: 131 }} b={{ x: 150, y: G }} w={4} c={COLOR.kitDark} /></g>,
    front: db,
  },
  'face-pull': {
    view: 'side', hl: ['delt'],
    from: { ua: 96, fa: 96 },
    to: { ua: 96, ul: 0.45, fa: 160 },
    back: (j, j0) => <Station x={188} anchor={{ x: 182, y: 36 }} to={j.W} rest={Math.hypot(182 - j0.W.x, 36 - j0.W.y)} />,
    front: (j) => <Handle p={j.W} />,
  },
  'shrug-cable': {
    view: 'front', hl: ['trap'],
    from: { ...standArmsDown }, to: { ...standArmsDown, shr: 11 },
    back: (j) => <g><Ln a={{ x: 100, y: G - 2 }} b={mid(j.W, j.W2)} w={1.5} c={COLOR.cable} /><circle cx={100} cy={G - 2} r={3.5} fill={COLOR.kitDark} stroke={COLOR.kit} strokeWidth={1.5} /></g>,
    front: (j) => <Ln a={add(j.W2, { x: -6, y: 0 })} b={add(j.W, { x: 6, y: 0 })} w={3.5} c={COLOR.load} />,
    tempo: [0.8, 1, 1.4],
  },
  'shrug-db': {
    view: 'front', hl: ['trap'],
    from: { ua: 14, fa: 8 }, to: { ua: 14, fa: 8, shr: 11 },
    front: dbBoth,
    tempo: [0.8, 1, 1.4],
  },
  'shrug-smith': {
    view: 'front', hl: ['trap'],
    from: { ...standArmsDown }, to: { ...standArmsDown, shr: 11 },
    back: () => <g><Ln a={{ x: 40, y: 10 }} b={{ x: 40, y: G }} w={4} c={COLOR.kitDark} /><Ln a={{ x: 160, y: 10 }} b={{ x: 160, y: G }} w={4} c={COLOR.kitDark} /></g>,
    front: (j) => <Ln a={{ x: 40, y: j.W.y }} b={{ x: 160, y: j.W.y }} w={4} c={COLOR.load} />,
    tempo: [0.8, 1, 1.4],
  },

  // ───────── Bíceps / tríceps ─────────
  'curl-cable': {
    view: 'side', hl: ['ua'],
    from: { ua: 4, fa: 12 }, to: { ua: 10, fa: 160 },
    back: (j, j0) => <Station x={186} anchor={{ x: 178, y: 152 }} to={j.W} rest={Math.hypot(178 - j0.W.x, 152 - j0.W.y)} />,
    front: (j) => <Handle p={j.W} />,
  },
  'curl-rope': {
    view: 'side', hl: ['fa', 'ua'],
    from: { ua: 4, fa: 12 }, to: { ua: 10, fa: 155 },
    back: (j, j0) => <Station x={186} anchor={{ x: 178, y: 152 }} to={j.W} rest={Math.hypot(178 - j0.W.x, 152 - j0.W.y)} />,
    front: (j) => <g><Ln a={j.W} b={add(j.W, { x: 0, y: 8 })} w={3} c={COLOR.load} /></g>,
  },
  'curl-db': {
    view: 'side', hl: ['ua'],
    from: { ua: 2, fa: 6, ua2: 2, fa2: 6 }, to: { ua: 8, fa: 160, ua2: 2, fa2: 6 },
    front: (j) => <g><Dumbbell p={j.W2} view="side" /><Dumbbell p={j.W} view="side" /></g>,
  },
  'curl-machine': {
    view: 'side', hl: ['ua'],
    from: { hx: 72, hy: SIT, tr: 172, th: 90, ua: 120, fa: 98 }, to: { hx: 72, hy: SIT, tr: 172, th: 90, ua: 120, fa: 196 },
    back: (j, j0) => <g>{seatSide(72, false)(j, j0)}<Ln a={add(j0.S, { x: 4, y: 10 })} b={add(j0.E, { x: 3, y: 8 })} w={7} c={COLOR.kitDark} /><Ln a={add(j0.E, { x: 3, y: 8 })} b={{ x: j0.E.x + 3, y: G }} w={4} c={COLOR.kitDark} /></g>,
    front: (j) => <Handle p={j.W} />,
  },
  pushdown: {
    view: 'side', hl: ['ua'],
    from: { tr: 174, ua: 6, fa: 150 }, to: { tr: 174, ua: 6, fa: 4 },
    back: (j, j0) => <Station x={186} anchor={{ x: 178, y: 14 }} to={j.W} rest={Math.hypot(178 - j0.W.x, 14 - j0.W.y)} />,
    front: (j) => <Ln a={add(j.W, { x: -6, y: 2 })} b={add(j.W, { x: 6, y: -2 })} w={3.5} c={COLOR.load} />,
  },
  'triceps-machine': {
    view: 'side', hl: ['ua'],
    from: { hx: 70, hy: SIT, th: 90, ua: 8, fa: 128 }, to: { hx: 70, hy: SIT, th: 90, ua: 8, fa: 12 },
    back: (j, j0) => <g>{seatSide(70)(j, j0)}<Ln a={add(j0.E, { x: 2, y: 4 })} b={j.W} w={4} c={COLOR.kit} /></g>,
    front: (j) => <Handle p={j.W} />,
  },
  'dip-machine': {
    view: 'side', hl: ['ua'],
    from: { hx: 76, hy: SIT, th: 90, ua: -60, fa: 30 }, to: { hx: 76, hy: SIT, th: 90, ua: -8, fa: -4 },
    back: (j, j0) => <g>{seatSide(76)(j, j0)}</g>,
    front: (j) => <Handle p={j.W} />,
  },
  'overhead-cable': {
    view: 'side', hl: ['ua'],
    from: { hx: 108, hy: SIT, th: 90, tr: 172, ua: 166, fa: -28 }, to: { hx: 108, hy: SIT, th: 90, tr: 172, ua: 166, fa: 168 },
    back: (j, j0) => <g><Station x={18} anchor={{ x: 24, y: 152 }} to={j.W} rest={Math.hypot(24 - j0.W.x, 152 - j0.W.y)} />{seatSide(108, false)(j, j0)}</g>,
    front: (j) => <g><Ln a={j.W} b={add(j.W, { x: 0, y: 7 })} w={3} c={COLOR.load} /></g>,
  },
  'overhead-db': {
    view: 'side', hl: ['ua'],
    from: { hx: 80, hy: SIT, th: 90, ua: 168, fa: -30, ua2: 168, fa2: -30 }, to: { hx: 80, hy: SIT, th: 90, ua: 168, fa: 172, ua2: 168, fa2: 172 },
    back: seatSide(80),
    front: (j) => <Dumbbell p={add(j.W, { x: 0, y: -3 })} view="side" />,
  },

  // ───────── Pernas ─────────
  'leg-ext': {
    view: 'side', hl: ['th'],
    from: { hx: 70, hy: SIT, tr: 174, th: 92, sh: 4, ft: 94, ua: 12, fa: 40 },
    to: { hx: 70, hy: SIT, tr: 174, th: 92, sh: 86, ft: 176, ua: 12, fa: 40 },
    back: seatSide(70),
    front: (j) => <Pad p={add(j.A, { x: 3, y: -5 + (j.A.y > 150 ? 0 : 0) })} r={5} />,
    tempo: [1, 1, 2],
  },
  'leg-curl-standing': {
    view: 'side', hl: ['th'],
    from: { ua: 60, fa: 82, th: 8, sh: 0, ft: 90, th2: 0, sh2: 0 },
    to: { ua: 60, fa: 82, th: 8, sh: -140, ft: -50, th2: 0, sh2: 0 },
    back: (j, j0) => <Station x={176} anchor={{ x: 168, y: 152 }} to={j.A} rest={Math.hypot(168 - j0.A.x, 152 - j0.A.y)} />,
    front: (j) => <circle cx={j.A.x} cy={j.A.y} r={4} fill="none" stroke={COLOR.load} strokeWidth={2} />,
  },
  'leg-curl-seated': {
    view: 'side', hl: ['th'],
    from: { hx: 66, hy: SIT, tr: 172, th: 90, sh: 76, ft: 166, ua: 14, fa: 40 },
    to: { hx: 66, hy: SIT, tr: 172, th: 90, sh: -12, ft: 78, ua: 14, fa: 40 },
    back: seatSide(66),
    front: (j) => <g><Pad p={add(j.A, { x: 0, y: 6 })} r={5} /><Block x={j.K.x - 14} y={j.K.y - 13} w={20} h={6} /></g>,
    tempo: [1, 1, 2],
  },
  'leg-press': {
    view: 'side', hl: ['th', 'glute'],
    from: { ...lpLeg(44), tr: 236, ua: 30, fa: 60 },
    to: { ...lpLeg(76), tr: 236, ua: 30, fa: 60 },
    back: (j) => {
      const sole = add(j.A, dir(LP_DIR, 3)), rail = dir(LP_DIR + 90, 16)
      return (
        <g>
          <Ln a={{ x: 80, y: 138 }} b={{ x: 36, y: 106 }} w={8} c={COLOR.kitDark} />
          <Block x={56} y={133} w={34} h={7} />
          <Ln a={{ x: 72, y: 140 }} b={{ x: 72, y: G }} w={4} c={COLOR.kitDark} />
          <Ln a={add(add(LP_HIP, dir(LP_DIR, 40)), rail)} b={add(add(LP_HIP, dir(LP_DIR, 130)), rail)} w={3} c={COLOR.kitDark} />
          <Ln a={add(add(LP_HIP, dir(LP_DIR, 100)), rail)} b={{ x: add(add(LP_HIP, dir(LP_DIR, 100)), rail).x, y: G }} w={3} c={COLOR.kitDark} />
          <Ln a={add(sole, dir(LP_DIR + 90, 13))} b={add(sole, dir(LP_DIR - 90, 13))} w={5} c={COLOR.load} />
        </g>
      )
    },
    tempo: [1, 0.4, 2],
  },
  goblet: {
    view: 'side', hl: ['th', 'glute'],
    from: { ua: 28, fa: 160 }, to: { hx: 80, hy: STAND + 36, tr: 154, ...legIK({ x: 80, y: STAND + 36 }, { x: 100, y: STAND + 78 }), ua: 40, fa: 170 },
    front: (j) => <Dumbbell p={add(j.W, { x: 2, y: 0 })} view="side" />,
    tempo: [1, 0.4, 1.4],
  },
  stiff: {
    view: 'side', hl: ['th', 'glute'],
    from: { ua: 0, fa: 0 }, to: { hx: 88, hy: STAND + 1, tr: 96, th: 14, sh: 0, ua: 0, fa: 0 },
    front: (j) => <Dumbbell p={j.W} view="side" />,
    tempo: [1, 0.3, 2],
  },
  'hip-abd-cable': {
    view: 'front', hl: ['glute'],
    from: { ua: 10, fa: 8, ua2: 40, fa2: 70, th2: 3, sh2: 1, th: 4 }, to: { ua: 10, fa: 8, ua2: 40, fa2: 70, th2: 3, sh2: 1, th: 36, sh: 36 },
    back: (j, j0) => <Station x={22} anchor={{ x: 30, y: 154 }} to={j.A} rest={Math.hypot(30 - j0.A.x, 154 - j0.A.y)} />,
    front: (j) => <circle cx={j.A.x} cy={j.A.y} r={4} fill="none" stroke={COLOR.load} strokeWidth={2} />,
  },
  'hip-add-cable': {
    view: 'front', hl: ['th'],
    from: { ua: 10, fa: 8, ua2: 40, fa2: 70, th2: 3, sh2: 1, th: 30, sh: 30 }, to: { ua: 10, fa: 8, ua2: 40, fa2: 70, th2: 3, sh2: 1, th: -12, sh: -14 },
    back: (j, j0) => <Station x={186} anchor={{ x: 178, y: 154 }} to={j.A} rest={Math.hypot(178 - j0.A.x, 154 - j0.A.y)} />,
    front: (j) => <circle cx={j.A.x} cy={j.A.y} r={4} fill="none" stroke={COLOR.load} strokeWidth={2} />,
  },
  'abductor-machine': {
    view: 'front', hl: ['glute'],
    from: { hy: 112, ...sitFrontLegs, th: 6, sh: 0, ua: 30, fa: 10 }, to: { hy: 112, ...sitFrontLegs, th: 44, sh: 8, ua: 30, fa: 10 },
    back: seatFront(112),
    front: (j) => <g><Block x={j.K.x + 1} y={j.K.y - 6} w={6} h={22} /><Block x={j.K2.x - 7} y={j.K2.y - 6} w={6} h={22} /></g>,
  },
  'adductor-machine': {
    view: 'front', hl: ['th'],
    from: { hy: 112, ...sitFrontLegs, th: 44, sh: 8, ua: 30, fa: 10 }, to: { hy: 112, ...sitFrontLegs, th: 6, sh: 0, ua: 30, fa: 10 },
    back: seatFront(112),
    front: (j) => <g><Block x={j.K.x - 7} y={j.K.y - 6} w={6} h={22} /><Block x={j.K2.x + 1} y={j.K2.y - 6} w={6} h={22} /></g>,
  },
  'calf-standing': {
    view: 'side', hl: ['sh'],
    from: { ua: 4, fa: 4 }, to: { hx: 105, hy: STAND - 9.5, ua: 4, fa: 4, ft: 30, ft2: 30 },
    back: (j, j0) => <Station x={176} anchor={{ x: 168, y: 156 }} to={j.W} rest={Math.hypot(168 - j0.W.x, 156 - j0.W.y)} />,
    front: (j) => <Handle p={j.W} />,
    tempo: [0.8, 1, 1.6],
  },
  'calf-step': {
    view: 'side', hl: ['sh'],
    from: { hy: STAND - 6, ft: 118, ft2: 118, sh2: -40, th2: 6, ua: 2, fa: 2, ua2: 50, fa2: 80 },
    to: { hx: 104, hy: STAND - 19, ft: 44, ft2: 44, sh2: -40, th2: 6, ua: 2, fa: 2, ua2: 50, fa2: 80 },
    back: () => <Block x={106} y={G - 13} w={50} h={13} />,
    front: db,
    tempo: [0.8, 1, 1.6],
  },
  'calf-seated': {
    view: 'side', hl: ['sh'],
    from: { hx: 66, hy: 112, th: 90, sh: 0, ft: 115, ua: 50, fa: 80 }, to: { hx: 66, hy: 104, th: 90, sh: 0, ft: 50, ua: 50, fa: 70 },
    back: () => <g><Block x={50} y={119} w={36} h={7} /><Ln a={{ x: 68, y: 126 }} b={{ x: 68, y: G }} w={4} c={COLOR.kitDark} /><Block x={98} y={G - 10} w={26} h={10} /></g>,
    front: (j) => <Block x={j.K.x - 14} y={j.K.y - 12} w={24} h={6} c={COLOR.kit} />,
    tempo: [0.8, 1, 1.6],
  },

  // ───────── Peito / ombros ─────────
  'chest-press': {
    view: 'side', hl: ['chest', 'ua'],
    from: { hx: 70, hy: SIT, th: 90, ua: -78, fa: 90 }, to: { hx: 70, hy: SIT, th: 90, ua: 86, fa: 90 },
    back: (j, j0) => <g>{seatSide(70)(j, j0)}</g>,
    front: (j) => <Ln a={add(j.W, { x: 0, y: -5 })} b={add(j.W, { x: 0, y: 5 })} w={4} c={COLOR.load} />,
  },
  'db-press': {
    view: 'side', hl: ['chest', 'ua'],
    from: { hx: 124, hy: 128, tr: 270, th: 100, sh: 0, ua: 0, ul: 0.5, fa: 180 },
    to: { hx: 124, hy: 128, tr: 270, th: 100, sh: 0, ua: 180, ul: 1, fa: 180 },
    back: () => <g><Block x={56} y={134} w={80} h={7} /><Ln a={{ x: 70, y: 141 }} b={{ x: 70, y: G }} w={4} c={COLOR.kitDark} /><Ln a={{ x: 124, y: 141 }} b={{ x: 124, y: G }} w={4} c={COLOR.kitDark} /></g>,
    front: db,
  },
  'db-fly': {
    // Seen from the feet end, lying on the bench: arms open wide, then close above the chest.
    view: 'front', hl: ['chest'], legs: false,
    from: { hy: 120, ua: 84, fa: 96 }, to: { hy: 120, ua: 166, fa: 174 },
    back: () => <g><Block x={86} y={124} w={28} h={8} /><Ln a={{ x: 100, y: 132 }} b={{ x: 100, y: G }} w={5} c={COLOR.kitDark} /></g>,
    front: dbBoth,
  },
  'pec-deck': {
    view: 'top', hl: ['chest'],
    from: { hy: 110, ua: 92, fa: 8 }, to: { hy: 110, ua: 50, fa: -50 },
    back: () => <Block x={78} y={44} w={44} h={10} />,
    front: (j) => <g><Ln a={j.E} b={j.W} w={5} c={COLOR.kit} o={0.7} /><Ln a={j.E2} b={j.W2} w={5} c={COLOR.kit} o={0.7} /></g>,
  },
  'reverse-fly': {
    view: 'top', hl: ['delt'],
    from: { hy: 110, ua: 10, fa: 4 }, to: { hy: 110, ua: 92, fa: 94 },
    back: () => <Block x={80} y={72} w={40} h={8} />,
    front: bothHands,
  },
  'shoulder-press': {
    view: 'front', hl: ['delt', 'ua'],
    from: { hy: 112, ...sitFrontLegs, ua: 80, fa: 178 }, to: { hy: 112, ...sitFrontLegs, ua: 158, fa: 174 },
    back: (j, j0) => <g>{seatFront(112)(j, j0)}<Block x={j.Hc.x - 15} y={56} w={30} h={58} c="#262626" /></g>,
    front: (j) => <g><Ln a={add(j.W, { x: 0, y: -5 })} b={add(j.W, { x: 0, y: 5 })} w={4} c={COLOR.load} /><Ln a={add(j.W2, { x: 0, y: -5 })} b={add(j.W2, { x: 0, y: 5 })} w={4} c={COLOR.load} /></g>,
  },
  'shoulder-press-db': {
    view: 'front', hl: ['delt', 'ua'],
    from: { hy: 112, ...sitFrontLegs, ua: 80, fa: 178 }, to: { hy: 112, ...sitFrontLegs, ua: 158, fa: 174 },
    back: (j, j0) => <g>{seatFront(112)(j, j0)}<Block x={j.Hc.x - 15} y={56} w={30} h={58} c="#262626" /></g>,
    front: dbBoth,
  },
  'lateral-db': {
    view: 'front', hl: ['delt'],
    from: { ua: 10, fa: 8 }, to: { ua: 84, fa: 80 },
    front: dbBoth,
  },
  'lateral-cable': {
    view: 'front', hl: ['delt'],
    from: { ua: -6, fa: -10, ua2: 30, fa2: 60 }, to: { ua: 84, fa: 80, ua2: 30, fa2: 60 },
    back: (j, j0) => <Station x={22} anchor={{ x: 30, y: 154 }} to={j.W} rest={Math.hypot(30 - j0.W.x, 154 - j0.W.y)} />,
    front: (j) => <Handle p={j.W} />,
  },
  'lateral-machine': {
    view: 'front', hl: ['delt'],
    from: { hy: 112, ...sitFrontLegs, ua: 14, fa: 150 }, to: { hy: 112, ...sitFrontLegs, ua: 84, fa: 170 },
    back: seatFront(112),
    front: (j) => <g><Pad p={mid(j.S, j.E, 0.8)} r={4} /><Pad p={mid(j.S2, j.E2, 0.8)} r={4} /></g>,
  },
}

/** Which demonstration each exercise uses. */
const BY_EXERCISE: Record<string, string> = {
  'mbx-puxada-frente': 'pulldown', 'gym-puxada-maquina': 'pulldown', 'free-barra-fixa': 'pullup',
  'mbx-remada-baixa': 'row-cable', 'gym-remada-articulada': 'row-machine', 'free-remada-halter': 'row-dumbbell',
  'mbx-face-pull': 'face-pull', 'gym-crucifixo-inverso': 'reverse-fly',
  'mbx-rosca-polia': 'curl-cable', 'mbx-rosca-martelo-corda': 'curl-rope', 'gym-rosca-maquina': 'curl-machine',
  'free-rosca-direta': 'curl-db', 'free-rosca-martelo': 'curl-db',
  'mbx-encolhimento': 'shrug-cable', 'gym-encolhimento-maquina': 'shrug-smith', 'free-encolhimento-halter': 'shrug-db',
  'mbx-extensora': 'leg-ext', 'gym-extensora': 'leg-ext',
  'mbx-flexora-pe': 'leg-curl-standing', 'gym-flexora': 'leg-curl-seated', 'free-stiff': 'stiff',
  'mbx-hack-prensa': 'leg-press', 'gym-leg-press': 'leg-press', 'free-agachamento-goblet': 'goblet',
  'mbx-abducao-polia': 'hip-abd-cable', 'gym-abdutora': 'abductor-machine',
  'mbx-aducao-polia': 'hip-add-cable', 'gym-adutora': 'adductor-machine',
  'mbx-panturrilha-pe': 'calf-standing', 'gym-panturrilha-sentada': 'calf-seated', 'free-panturrilha-unilateral': 'calf-step',
  'mbx-supino-maquina': 'chest-press', 'gym-chest-press': 'chest-press', 'free-supino-halter': 'db-press',
  'mbx-voador': 'pec-deck', 'gym-peck-deck': 'pec-deck', 'free-crucifixo': 'db-fly',
  'mbx-desenvolvimento': 'shoulder-press', 'gym-desenvolvimento-maquina': 'shoulder-press', 'free-desenvolvimento-halter': 'shoulder-press-db',
  'mbx-elevacao-lateral': 'lateral-cable', 'gym-elevacao-lateral-maquina': 'lateral-machine', 'free-elevacao-lateral': 'lateral-db',
  'mbx-triceps-pulley': 'pushdown', 'gym-triceps-maquina': 'triceps-machine', 'gym-triceps-mergulho': 'dip-machine',
  'mbx-triceps-testa': 'overhead-cable', 'free-triceps-frances': 'overhead-db',
}

/** Fallback by movement pattern, for exercises added later without an explicit entry. */
const BY_PATTERN: Record<string, string> = {
  'puxada-vertical': 'pulldown', 'remada-horizontal': 'row-cable', 'abducao-horizontal': 'reverse-fly',
  'flexao-cotovelo': 'curl-db', 'elevacao-escapular': 'shrug-db', 'extensao-joelho': 'leg-ext',
  'flexao-joelho': 'leg-curl-seated', agachamento: 'leg-press', 'abducao-quadril': 'abductor-machine',
  'aducao-quadril': 'adductor-machine', 'flexao-plantar': 'calf-standing', 'empurrar-horizontal': 'chest-press',
  'aducao-horizontal': 'pec-deck', 'empurrar-vertical': 'shoulder-press', 'abducao-ombro': 'lateral-db',
  'extensao-cotovelo': 'pushdown', 'extensao-cotovelo-overhead': 'overhead-db',
}

export function demoFor(e: Exercise): Demo | null {
  const key = BY_EXERCISE[e.id] ?? BY_PATTERN[e.pattern]
  return key ? DEMOS[key] : null
}

export const VIEW_LABEL: Record<View, string> = { side: 'vista lateral', front: 'vista de frente', top: 'vista de cima' }
