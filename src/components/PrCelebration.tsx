import { useEffect, useState } from 'react'
import { onPR } from '@/lib/store'
import { getExercise } from '@/lib/catalog'
import { usePalette } from '@/lib/theme'

export function PrCelebration() {
  const pal = usePalette()
  const [ev, setEv] = useState<{ name: string; weightKg: number; reps: number; e1rm: number; key: number } | null>(null)
  useEffect(() => onPR((e) => {
    setEv({ name: getExercise(e.exerciseId).name, weightKg: e.weightKg, reps: e.reps, e1rm: e.e1rm, key: Date.now() })
  }), [])
  useEffect(() => { if (!ev) return; const t = setTimeout(() => setEv(null), 2800); return () => clearTimeout(t) }, [ev])
  if (!ev) return null
  const colors = [pal.primary, pal.secondary, '#22C55E', '#F5F5F5']
  return (
    <div key={ev.key} className="pointer-events-none fixed inset-0 z-[60] flex items-center justify-center" aria-live="assertive">
      {Array.from({ length: 28 }, (_, i) => {
        const a = (i / 28) * Math.PI * 2
        return <span key={i} className="confetti absolute size-2 rounded-sm" style={{ background: colors[i % 4], ['--dx' as string]: `${Math.cos(a) * (120 + (i % 5) * 30)}px`, ['--dy' as string]: `${Math.sin(a) * (120 + (i % 3) * 40)}px` } as React.CSSProperties} />
      })}
      <div className="anim-pop rounded-3xl border border-primary/50 bg-[#121212] px-6 py-5 text-center shadow-2xl">
        <div className="text-4xl">🏆</div>
        <div className="mt-1 text-xs font-bold tracking-[0.2em] text-primary">NOVO RECORDE</div>
        <div className="mt-1 font-semibold">{ev.name}</div>
        <div className="text-sm text-muted">{ev.weightKg} kg × {ev.reps} · 1RM est. {ev.e1rm} kg</div>
      </div>
    </div>
  )
}
