import { EQUIPMENT_LABEL, GROUP_LABEL, getExercise } from '@/lib/catalog'
import { ExerciseMedia } from './ExerciseMedia'
import { ExerciseVideo } from './ExerciseVideo'
import { MuscleFigure } from './MuscleFigure'
import { Badge } from './ui'

export function ExerciseDetail({ exerciseId }: { exerciseId: string }) {
  const e = getExercise(exerciseId)
  return (
    <div className="space-y-4 text-sm">
      <div className="grid items-start gap-2 sm:grid-cols-[1fr_110px]">
        <ExerciseMedia exerciseId={exerciseId} />
        <div className="hidden items-center justify-center rounded-2xl bg-card-2 p-1 sm:flex"><MuscleFigure group={e.group} pattern={e.pattern} className="h-44" /></div>
      </div>
      <div className="space-y-3">
        <div className="flex flex-wrap gap-1"><Badge tone="primary">{GROUP_LABEL[e.group]}</Badge><Badge>{EQUIPMENT_LABEL[e.equipment]}</Badge>{e.compound && <Badge>Multiarticular</Badge>}</div>
        <p><span className="text-faint">Primários: </span>{e.primary.join(', ')}</p>
        {e.secondary.length > 0 && <p><span className="text-faint">Secundários: </span>{e.secondary.join(', ')}</p>}
        {e.posture && <p className="rounded-xl border border-amber-400/30 bg-amber-400/10 p-2 text-amber-200">⚠ {e.posture}</p>}
        <div>
          <div className="mb-1 text-xs font-semibold text-success">Dicas de execução</div>
          <ul className="list-inside list-disc space-y-0.5 text-muted">{e.tips.map((t) => <li key={t}>{t}</li>)}</ul>
        </div>
        <div>
          <div className="mb-1 text-xs font-semibold text-danger">Erros comuns</div>
          <ul className="list-inside list-disc space-y-0.5 text-muted">{e.errors.map((t) => <li key={t}>{t}</li>)}</ul>
        </div>
        <ExerciseVideo exerciseId={exerciseId} />
      </div>
    </div>
  )
}
