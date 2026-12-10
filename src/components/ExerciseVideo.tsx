import { useState } from 'react'
import { getExercise, parseYoutubeId, videoSearchUrl } from '@/lib/catalog'
import { setExerciseVideo, useApp } from '@/lib/store'
import { Button } from './ui'

/**
 * Demonstration video for an exercise. By default it opens a YouTube search for the exercise;
 * once the user pins a video (pasting its link), that video plays embedded right here.
 */
export function ExerciseVideo({ exerciseId }: { exerciseId: string }) {
  const e = getExercise(exerciseId)
  const pinned = useApp().videos?.[exerciseId]
  const [editing, setEditing] = useState(false)
  const [link, setLink] = useState('')
  const [error, setError] = useState('')

  const save = () => {
    const id = parseYoutubeId(link)
    if (!id) { setError('Link do YouTube não reconhecido.'); return }
    setExerciseVideo(exerciseId, id)
    setEditing(false); setLink(''); setError('')
  }

  return (
    <div className="space-y-2">
      <div className="text-xs font-semibold text-primary">Vídeo de execução</div>
      {pinned ? (
        <div className="aspect-video overflow-hidden rounded-xl bg-black">
          <iframe
            className="size-full"
            src={`https://www.youtube-nocookie.com/embed/${pinned}?rel=0&playsinline=1`}
            title={`Vídeo: ${e.name}`}
            loading="lazy"
            allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            allowFullScreen
          />
        </div>
      ) : (
        <a href={videoSearchUrl(e)} target="_blank" rel="noopener noreferrer"
          className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 text-sm font-semibold text-white active:scale-[0.98]">
          ▶ Ver vídeos de execução no YouTube
        </a>
      )}
      {editing ? (
        <div className="space-y-2">
          <input value={link} onChange={(ev) => setLink(ev.target.value)} onKeyDown={(ev) => ev.key === 'Enter' && save()} autoFocus
            placeholder="Cole o link do vídeo do YouTube" inputMode="url"
            className="min-h-11 w-full rounded-xl border border-line bg-card-2 px-3 text-sm" aria-label="Link do vídeo do YouTube" />
          {error && <p className="text-xs text-danger">{error}</p>}
          <div className="flex gap-2">
            <Button className="flex-1" onClick={save}>Salvar vídeo</Button>
            <Button variant="outline" className="flex-1" onClick={() => { setEditing(false); setError('') }}>Cancelar</Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
          <button className="text-muted underline" onClick={() => setEditing(true)}>{pinned ? 'Trocar vídeo' : 'Fixar um vídeo aqui (colar link)'}</button>
          {pinned && <a className="text-muted underline" href={videoSearchUrl(e)} target="_blank" rel="noopener noreferrer">Buscar outros</a>}
          {pinned && <button className="text-muted underline" onClick={() => setExerciseVideo(exerciseId, null)}>Remover</button>}
        </div>
      )}
    </div>
  )
}
