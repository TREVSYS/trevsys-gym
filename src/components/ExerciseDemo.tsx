import { useEffect, useRef, useState } from 'react'
import { getExercise } from '@/lib/catalog'
import { VIEW_LABEL, demoFor, type Demo } from '@/lib/demos'
import { COLOR, Figure, GROUND, lerpPose, solve } from '@/lib/rig'
import { MuscleFigure } from './MuscleFigure'
import { cx } from './ui'

const HOLD_START = 0.6
const DEFAULT_TEMPO: [number, number, number] = [1, 0.5, 1.8]
const ease = (t: number) => 0.5 - Math.cos(Math.PI * t) / 2

type Phase = 0 | 1 | 2 | 3
const PHASES = ['Posição inicial', 'Executa', 'Segura', 'Volta devagar'] as const

/** Where the loop is at time `t` (seconds): movement progress 0..1 and the phase. */
function at(t: number, tempo: [number, number, number]): { p: number; phase: Phase } {
  const [up, hold, down] = tempo
  const cycle = HOLD_START + up + hold + down
  let x = t % cycle
  if (x < HOLD_START) return { p: 0, phase: 0 }
  x -= HOLD_START
  if (x < up) return { p: ease(x / up), phase: 1 }
  x -= up
  if (x < hold) return { p: 1, phase: 2 }
  x -= hold
  return { p: 1 - ease(x / down), phase: 3 }
}

/** The figure drawing of a demo at a given progress (0 = start, 1 = end). */
export function DemoSvg({ demo, p, className }: { demo: Demo; p: number; className?: string }) {
  const j = solve(demo.view, lerpPose(demo.from, demo.to, p))
  const j0 = solve(demo.view, demo.from)
  return (
    <svg viewBox="0 0 200 170" className={className} aria-hidden="true">
      {demo.view !== 'top' && <line x1={4} y1={GROUND} x2={196} y2={GROUND} stroke={COLOR.ground} strokeWidth={2} />}
      <g transform={demo.view === 'top' ? 'translate(100 87) scale(1.35) translate(-100 -87)' : undefined}>
        {demo.back?.(j, j0)}
        <Figure j={j} hl={demo.hl} legs={demo.legs !== false && demo.view !== 'top'} />
        {demo.front?.(j, j0)}
      </g>
    </svg>
  )
}

/**
 * Looping animation of how to perform an exercise: start → lift → hold → slow return.
 * Pauses when scrolled out of view; starts paused for people who prefer reduced motion.
 */
export function ExerciseDemo({ exerciseId }: { exerciseId: string }) {
  const e = getExercise(exerciseId)
  const demo = demoFor(e)
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const [playing, setPlaying] = useState(!reduce)
  const [slow, setSlow] = useState(false)
  const [state, setState] = useState<{ p: number; phase: Phase }>({ p: reduce ? 1 : 0, phase: reduce ? 2 : 0 })
  const [visible, setVisible] = useState(true)
  const box = useRef<HTMLDivElement>(null)
  const clock = useRef(0)

  useEffect(() => {
    const el = box.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([en]) => setVisible(en.isIntersecting))
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (!demo || !playing || !visible) return
    const tempo = demo.tempo ?? DEFAULT_TEMPO
    let raf = 0, last = performance.now()
    const tick = (now: number) => {
      clock.current += ((now - last) / 1000) * (slow ? 0.5 : 1)
      last = now
      setState(at(clock.current, tempo))
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [demo, playing, visible, slow])

  if (!demo) return null
  const tempo = demo.tempo ?? DEFAULT_TEMPO
  const step = (phase: Phase) => {
    setPlaying(false)
    setState({ p: phase === 0 ? 0 : 1, phase })
    clock.current = HOLD_START + (phase === 0 ? -HOLD_START : tempo[0] + 0.01)
  }

  return (
    <div ref={box} className="overflow-hidden rounded-2xl border border-line bg-[#111]">
      <DemoSvg demo={demo} p={state.p} className="mx-auto block aspect-[20/17] w-full max-w-xs" />
      <div className="flex items-center justify-between px-3 pb-1 text-[10px] text-faint">
        <span>{VIEW_LABEL[demo.view]}</span>
        <span className="flex items-center gap-1 text-primary"><span className="inline-block size-2 rounded-full bg-primary" />músculo trabalhado</span>
      </div>
      <div className="flex items-center gap-2 border-t border-line px-2 py-1.5">
        <button onClick={() => setPlaying((x) => !x)} aria-label={playing ? 'Pausar animação' : 'Reproduzir animação'}
          className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-card-2 text-sm text-ink active:scale-95">
          {playing ? '❚❚' : '▶'}
        </button>
        <div className="min-w-0 flex-1">
          <div className="truncate text-xs font-semibold text-ink" aria-live="polite">{state.phase + 1}. {PHASES[state.phase]}</div>
          <div className="mt-1 flex gap-1" role="group" aria-label="Ver cada fase do movimento">
            {PHASES.map((label, i) => (
              <button key={label} onClick={() => step(i as Phase)} aria-label={`Fase ${i + 1}: ${label}`}
                className={cx('h-1.5 flex-1 rounded-full transition', state.phase === i ? 'bg-primary' : 'bg-white/10')} />
            ))}
          </div>
        </div>
        <button onClick={() => setSlow((x) => !x)} aria-pressed={slow} aria-label="Câmera lenta"
          className={cx('shrink-0 rounded-lg px-2 py-1.5 text-[11px] font-semibold', slow ? 'bg-primary text-black' : 'bg-card-2 text-muted')}>
          {slow ? '0,5×' : '1×'}
        </button>
      </div>
    </div>
  )
}

/** Small still of the exercise (end of the movement), for lists. Falls back to the muscle diagram. */
export function ExerciseThumb({ exerciseId, className }: { exerciseId: string; className?: string }) {
  const e = getExercise(exerciseId)
  const demo = demoFor(e)
  if (!demo) return <MuscleFigure group={e.group} pattern={e.pattern} className={className} />
  return <DemoSvg demo={demo} p={0.85} className={className} />
}
