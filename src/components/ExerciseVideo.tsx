import { useState } from 'react'
import { getExercise, parseYoutubeId, videoSearchUrl } from '@/lib/catalog'
import { setExerciseVideo, useApp } from '@/lib/store'
import { Button } from './ui'

/**
 * Optional real video for an exercise (the animated demo above is always shown).
 * Once the user pins a video by pasting its link, it plays embedded right here;
 * until then there is only a discreet link to search YouTube.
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
      <div className="text-xs font-semibold text-primary">{pinned ? 'Seu vídeo de execução' : 'Vídeo real (opcional)'}</div>
      {pinned && (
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
          <a className="text-muted underline" href={videoSearchUrl(e)} target="_blank" rel="noopener noreferrer">{pinned ? 'Buscar outros' : 'Buscar no YouTube'}</a>
          <button className="text-muted underline" onClick={() => setEditing(true)}>{pinned ? 'Trocar vídeo' : 'Fixar um vídeo aqui (colar link)'}</button>
          {pinned && <button className="text-muted underline" onClick={() => setExerciseVideo(exerciseId, null)}>Remover</button>}
        </div>
      )}
    </div>
  )
}
