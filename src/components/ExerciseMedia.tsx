import { useEffect, useRef, useState } from 'react'
import { getExercise } from '@/lib/catalog'
import { useApp } from '@/lib/store'
import { CURATED_VIDEOS } from '@/lib/videos'
import { failedVideos, loadYouTubeApi, type YTPlayer } from '@/lib/youtube'
import { ExerciseDemo } from './ExerciseDemo'
import { cx } from './ui'

type Mode = 'video' | 'animation'
type Status = 'loading' | 'ready' | 'failed'

/** How long the player may take to be ready before we give up and show the animation. */
const READY_TIMEOUT_MS = 12000

const online = () => typeof navigator === 'undefined' || navigator.onLine !== false

/**
 * Real video of the exercise when available (the user's pinned video first, then the curated one),
 * with the animated demo as a fallback when offline, when the video can't load, or on request.
 */
export function ExerciseMedia({ exerciseId }: { exerciseId: string }) {
  const e = getExercise(exerciseId)
  const pinned = useApp().videos?.[exerciseId]
  const videoId = pinned ?? CURATED_VIDEOS[exerciseId]
  const canTry = !!videoId && !failedVideos.has(videoId)
  const [mode, setMode] = useState<Mode>(canTry && online() ? 'video' : 'animation')
  const [status, setStatus] = useState<Status>('loading')
  const [isOnline, setIsOnline] = useState(online())

  // A newly pinned video (or another exercise) gets a fresh attempt.
  useEffect(() => {
    setStatus('loading')
    setMode(videoId && !failedVideos.has(videoId) && online() ? 'video' : 'animation')
  }, [videoId])

  useEffect(() => {
    // Back online: let videos that failed while offline be tried again.
    const on = () => { failedVideos.clear(); setIsOnline(true); setStatus('loading') }
    const off = () => { setIsOnline(false); setMode('animation') }
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off) }
  }, [])

  const fail = () => {
    if (videoId) failedVideos.add(videoId)
    setStatus('failed')
    setMode('animation')
  }

  const videoAvailable = !!videoId && isOnline && status !== 'failed'
  const note = !videoId ? null
    : !isOnline ? 'Sem internet: mostrando a animação.'
    : status === 'failed' ? 'O vídeo não carregou: mostrando a animação.'
    : null

  return (
    <div className="space-y-1.5">
      {videoId && (
        <div className="flex gap-1 rounded-xl bg-card-2 p-1 text-xs font-semibold" role="tablist" aria-label="Demonstração">
          {(['video', 'animation'] as const).map((m) => (
            <button key={m} role="tab" aria-selected={mode === m}
              disabled={m === 'video' && !videoAvailable}
              onClick={() => setMode(m)}
              className={cx('flex-1 rounded-lg py-1.5 transition disabled:opacity-40',
                mode === m ? 'bg-primary text-black' : 'text-muted')}>
              {m === 'video' ? (pinned ? 'Seu vídeo' : 'Vídeo real') : 'Animação'}
            </button>
          ))}
        </div>
      )}
      {mode === 'video' && videoId
        ? <YouTubeVideo key={videoId} videoId={videoId} title={`Vídeo: ${e.name}`} onReady={() => setStatus('ready')} onFail={fail} />
        : <ExerciseDemo exerciseId={exerciseId} />}
      {note && <p className="text-[11px] text-faint">{note}</p>}
    </div>
  )
}

/** Embedded YouTube player (privacy-enhanced host) that reports load errors and timeouts. */
function YouTubeVideo({ videoId, title, onReady, onFail }: { videoId: string; title: string; onReady: () => void; onFail: () => void }) {
  const host = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState(false)
  const cb = useRef({ onReady, onFail })
  cb.current = { onReady, onFail }

  useEffect(() => {
    let player: YTPlayer | null = null
    let done = false
    let cancelled = false
    const fail = () => { if (!done && !cancelled) { done = true; cb.current.onFail() } }
    const timer = setTimeout(fail, READY_TIMEOUT_MS)

    loadYouTubeApi().then((YT) => {
      if (cancelled || !host.current) return
      const el = document.createElement('div')
      host.current.appendChild(el)
      player = new YT.Player(el, {
        host: 'https://www.youtube-nocookie.com',
        videoId,
        width: '100%',
        height: '100%',
        playerVars: { rel: 0, playsinline: 1, modestbranding: 1 },
        events: {
          onReady: () => {
            if (cancelled) return
            clearTimeout(timer)
            setReady(true)
            cb.current.onReady()
          },
          // 2 invalid id, 5 HTML5 error, 100 removed/private, 101/150 embedding not allowed
          onError: () => { clearTimeout(timer); fail() },
        },
      })
    }, fail)

    return () => {
      cancelled = true
      clearTimeout(timer)
      try { player?.destroy() } catch { /* already gone */ }
      if (host.current) host.current.innerHTML = ''
    }
  }, [videoId])

  return (
    <div className="relative aspect-video overflow-hidden rounded-2xl border border-line bg-black" title={title}>
      <div ref={host} className="absolute inset-0 [&>iframe]:size-full" />
      {!ready && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-faint" aria-live="polite">Carregando vídeo…</div>
      )}
    </div>
  )
}
