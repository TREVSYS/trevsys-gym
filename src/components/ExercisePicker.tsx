import { useMemo, useState } from 'react'
import { EQUIPMENT_LABEL, GROUP_LABEL, getExercise, searchExercises, similarExercises } from '@/lib/catalog'
import type { Equipment, Exercise, MuscleGroup } from '@/lib/types'
import { ExerciseThumb } from './ExerciseDemo'
import { Badge, Sheet, cx, inputCls } from './ui'

export function ExercisePicker({ open, onClose, currentId, onPick }: { open: boolean; onClose: () => void; currentId: string; onPick: (id: string) => void }) {
  const cur = getExercise(currentId)
  const [q, setQ] = useState('')
  const [group, setGroup] = useState<MuscleGroup | ''>(cur.group)
  const [equip, setEquip] = useState<Equipment | ''>('')
  const similar = useMemo(() => similarExercises(currentId), [currentId])
  const results = useMemo(() => searchExercises(q, group, equip).filter((e) => e.id !== currentId), [q, group, equip, currentId])
  const pick = (id: string) => { onPick(id); onClose() }

  return (
    <Sheet open={open} onClose={onClose} title={`Trocar: ${cur.name}`} wide>
      <section>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-primary">Semelhantes (1 clique)</h3>
        <div className="no-scrollbar -mx-5 flex snap-x gap-2 overflow-x-auto px-5 pb-1">
          {similar.map((e) => (
            <button key={e.id} onClick={() => pick(e.id)} className="min-w-[190px] snap-start rounded-xl border border-line bg-card p-3 text-left hover:border-primary/60">
              <div className="text-sm font-semibold leading-snug">{e.name}</div>
              <div className="mt-1.5 flex flex-wrap gap-1"><Badge tone={e.pattern === cur.pattern ? 'primary' : 'neutral'}>{e.pattern === cur.pattern ? 'mesmo movimento' : 'mesmo grupo'}</Badge><Badge>{EQUIPMENT_LABEL[e.equipment]}</Badge></div>
            </button>
          ))}
        </div>
      </section>

      <section className="mt-5 space-y-3">
        <input className={inputCls} placeholder="Buscar exercício ou músculo (ex.: extensao, triceps)" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar exercício" />
        <Chips value={group} onChange={setGroup} options={[['', 'Todos'], ...Object.entries(GROUP_LABEL)] as [MuscleGroup | '', string][]} />
        <Chips value={equip} onChange={setEquip} options={[['', 'Qualquer equipamento'], ...Object.entries(EQUIPMENT_LABEL)] as [Equipment | '', string][]} />
        <ul className="divide-y divide-line">
          {results.map((e) => <Row key={e.id} e={e} onPick={pick} />)}
          {results.length === 0 && <li className="py-6 text-center text-sm text-faint">Nada encontrado.</li>}
        </ul>
      </section>
    </Sheet>
  )
}

function Chips<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: [T, string][] }) {
  return (
    <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
      {options.map(([v, l]) => (
        <button key={v || 'all'} onClick={() => onChange(v)} className={cx('min-h-9 shrink-0 rounded-full border px-3 text-xs font-medium', value === v ? 'border-primary bg-primary/15 text-primary' : 'border-line text-muted')}>{l}</button>
      ))}
    </div>
  )
}

function Row({ e, onPick }: { e: Exercise; onPick: (id: string) => void }) {
  return (
    <li>
      <button onClick={() => onPick(e.id)} className="flex min-h-14 w-full items-center justify-between gap-3 py-2 text-left">
        <ExerciseThumb exerciseId={e.id} className="size-12 shrink-0 rounded-lg bg-[#111]" />
        <div className="min-w-0 flex-1">
          <div className="text-sm font-medium">{e.name}</div>
          <div className="text-xs text-faint">{e.primary.join(', ')}</div>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1 sm:flex-row"><Badge>{GROUP_LABEL[e.group]}</Badge><Badge tone={e.equipment === 'mbx' ? 'primary' : 'neutral'}>{EQUIPMENT_LABEL[e.equipment]}</Badge></div>
      </button>
    </li>
  )
}
