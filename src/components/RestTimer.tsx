import { useEffect, useRef, useState } from 'react'
import { adjustTimer, stopTimer, useApp } from '@/lib/store'
import { beepNow } from '@/lib/audio'

export function useNow(interval = 250) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), interval); return () => clearInterval(t) }, [interval])
  return now
}

export function fmtClock(sec: number) {
  const s = Math.max(0, Math.ceil(sec))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/** Floating rest timer shown above the nav while a rest is running. */
export function RestTimerBar() {
  const { timer, settings } = useApp()
  const now = useNow()
  const fired = useRef<number | null>(null)
  const remaining = timer.endsAt ? (timer.endsAt - now) / 1000 : 0
  const finished = timer.endsAt != null && remaining <= 0

  useEffect(() => {
    if (finished && fired.current !== timer.endsAt) {
      fired.current = timer.endsAt
      if (settings.vibrate) navigator.vibrate?.([200, 100, 200])
      // Audio was pre-scheduled on the audio clock; this is a fallback if the context was suspended.
      if (settings.sound && document.visibilityState === 'visible') setTimeout(beepNow, 900)
      const t = setTimeout(stopTimer, 4000)
      return () => clearTimeout(t)
    }
  }, [finished, timer.endsAt, settings])

  if (!timer.endsAt) return null
  const pct = timer.total ? Math.max(0, Math.min(1, remaining / timer.total)) : 0
  return (
    <div className="anim-rise fixed inset-x-3 bottom-[calc(76px+env(safe-area-inset-bottom))] z-40 mx-auto max-w-md lg:bottom-6 lg:left-auto lg:right-6">
      <div className={`overflow-hidden rounded-2xl border shadow-2xl backdrop-blur ${finished ? 'border-success bg-[#0f2417]' : 'border-primary/40 bg-[#141414]'}`}>
        <div className="flex items-center gap-2 px-3 py-2">
          <div className="min-w-0 flex-1">
            <div className="truncate text-[11px] text-muted">{finished ? 'Descanso concluído: próxima série!' : `Descanso · ${timer.label}`}</div>
            <div className={`text-2xl font-bold tabular-nums ${finished ? 'text-success' : 'text-primary'}`} aria-live="polite">{fmtClock(remaining)}</div>
          </div>
          <button onClick={() => adjustTimer(-15)} className="min-h-11 rounded-xl border border-line px-3 text-sm font-semibold" aria-label="Menos 15 segundos">−15s</button>
          <button onClick={() => adjustTimer(15)} className="min-h-11 rounded-xl border border-line px-3 text-sm font-semibold" aria-label="Mais 15 segundos">+15s</button>
          <button onClick={stopTimer} className="min-h-11 rounded-xl bg-white/10 px-3 text-sm font-semibold">Pular</button>
        </div>
        <div className="h-1 bg-line"><div className="h-full bg-primary transition-[width] duration-200" style={{ width: `${pct * 100}%` }} /></div>
      </div>
    </div>
  )
}
