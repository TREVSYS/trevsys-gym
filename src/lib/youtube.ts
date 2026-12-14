/** Minimal typing for the bits of the YouTube IFrame Player API we use. */
export interface YTPlayer { destroy(): void }
interface YTNamespace {
  Player: new (el: HTMLElement, opts: {
    host?: string
    videoId: string
    width?: string | number
    height?: string | number
    playerVars?: Record<string, string | number>
    events?: { onReady?: () => void; onError?: (e: { data: number }) => void }
  }) => YTPlayer
}
declare global {
  interface Window { YT?: YTNamespace; onYouTubeIframeAPIReady?: () => void }
}

let loading: Promise<YTNamespace> | null = null

/** Loads the IFrame API script once. Rejects if it can't load (offline, blocked) within `timeoutMs`. */
export function loadYouTubeApi(timeoutMs = 8000): Promise<YTNamespace> {
  if (window.YT?.Player) return Promise.resolve(window.YT)
  if (loading) return loading
  loading = new Promise<YTNamespace>((resolve, reject) => {
    const timer = setTimeout(() => fail(new Error('timeout')), timeoutMs)
    const fail = (err: Error) => { clearTimeout(timer); loading = null; reject(err) }
    const prev = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => {
      prev?.()
      clearTimeout(timer)
      if (window.YT?.Player) resolve(window.YT)
      else fail(new Error('no YT'))
    }
    const s = document.createElement('script')
    s.src = 'https://www.youtube.com/iframe_api'
    s.async = true
    s.onerror = () => { s.remove(); fail(new Error('script error')) }
    document.head.appendChild(s)
  })
  return loading
}

/** Videos that already failed in this session, so we go straight to the animation next time. */
export const failedVideos = new Set<string>()
