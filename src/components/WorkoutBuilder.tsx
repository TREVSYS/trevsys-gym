import { useMemo, useState } from 'react'
import { EQUIPMENT_LABEL, GROUP_LABEL, getExercise, searchExercises } from '@/lib/catalog'
import { COUNT_BY_LEVEL, PRESETS, focusFor, groupsOf, suggestWorkout } from '@/lib/builder'
import { MAX_WORKOUT_EXERCISES, freeWorkoutId, saveWorkout, useApp } from '@/lib/store'
import type { Equipment, MuscleGroup, WorkoutId } from '@/lib/types'
import { ExerciseThumb } from './ExerciseDemo'
import { Badge, Button, Field, IconButton, Sheet, cx, inputCls } from './ui'

type Step = 'choose' | 'help' | 'edit'
const ALL_GROUPS = Object.keys(GROUP_LABEL) as MuscleGroup[]
const ALL_EQUIP = Object.keys(EQUIPMENT_LABEL) as Equipment[]
const LEVEL_LABEL: Record<string, string> = { iniciante: 'iniciante', intermediario: 'intermediário', avancado: 'avançado' }

/**
 * Creates a new workout (by hand or with an automatic suggestion) or edits an existing one.
 * Pass `editId` to edit; leave it out to create.
 */
export function WorkoutBuilder({ open, onClose, editId, onSaved }: { open: boolean; onClose: () => void; editId?: WorkoutId; onSaved: (id: WorkoutId) => void }) {
  if (!open) return null
  return <BuilderBody key={editId ?? 'new'} onClose={onClose} editId={editId} onSaved={onSaved} />
}

function BuilderBody({ onClose, editId, onSaved }: { onClose: () => void; editId?: WorkoutId; onSaved: (id: WorkoutId) => void }) {
  const s = useApp()
  const editing = editId ? s.workouts[editId] : undefined
  const newId = editing ? editId! : freeWorkoutId(s)
  const [step, setStep] = useState<Step>(editing ? 'edit' : 'choose')
  const [name, setName] = useState(editing?.name ?? `Treino ${newId ?? ''}`.trim())
  const [focus, setFocus] = useState(editing?.focus ?? '')
  // While the focus still matches the exercises, keep it in step with them; once typed by hand, leave it alone.
  const [focusTouched, setFocusTouched] = useState(!!editing && editing.focus !== focusFor(groupsOf(editing.exercises.map((p) => p.exerciseId))))
  const [ids, setIds] = useState<string[]>(editing?.exercises.map((p) => p.exerciseId) ?? [])
  const [adding, setAdding] = useState(false)
  // "With help" answers, kept so "another suggestion" can re-run them.
  const [groups, setGroups] = useState<MuscleGroup[]>(['costas', 'bracos'])
  const [equip, setEquip] = useState<Equipment[]>(ALL_EQUIP)
  const [count, setCount] = useState(COUNT_BY_LEVEL[s.profile.level] ?? 6)
  const [helped, setHelped] = useState(false)

  const shownFocus = focusTouched ? focus : focusFor(groupsOf(ids))
  const title = editing ? `Editar ${editing.name}` : step === 'help' ? 'Montar treino com ajuda' : 'Novo treino'

  const suggest = () => {
    setIds(suggestWorkout({ groups, equipment: equip, count }))
    const preset = PRESETS.find((p) => p.groups.length === groups.length && p.groups.every((g) => groups.includes(g)))
    if (!focusTouched && preset && groups.length > 2) { setFocus(preset.label); setFocusTouched(true) }
    setHelped(true)
    setStep('edit')
  }
  const save = () => {
    const id = saveWorkout({ id: editing ? editId : undefined, name, focus: shownFocus, exerciseIds: ids })
    if (id) { onSaved(id); onClose() }
  }
  const move = (i: number, d: -1 | 1) => setIds((l) => { const n = [...l]; const j = i + d; if (j < 0 || j >= n.length) return l; [n[i], n[j]] = [n[j], n[i]]; return n })

  if (!editing && !newId) {
    return <Sheet open onClose={onClose} title="Novo treino"><p className="text-sm text-muted">Você já tem o número máximo de treinos (26). Exclua um para criar outro.</p></Sheet>
  }

  return (
    <Sheet open onClose={onClose} title={title} wide>
      {step === 'choose' && (
        <div className="grid gap-3 sm:grid-cols-2">
          <button onClick={() => { setIds([]); setHelped(false); setStep('edit'); setAdding(true) }} className="rounded-2xl border border-line bg-card p-4 text-left hover:border-primary/60">
            <div className="text-2xl">✍️</div>
            <div className="mt-2 font-semibold">Montar do zero</div>
            <div className="mt-1 text-sm text-muted">Você escolhe cada exercício, a ordem e o nome do treino.</div>
          </button>
          <button onClick={() => setStep('help')} className="rounded-2xl border border-primary/40 bg-gradient-to-br from-primary/10 to-card p-4 text-left hover:border-primary">
            <div className="text-2xl">✨</div>
            <div className="mt-2 font-semibold">Montar com ajuda</div>
            <div className="mt-1 text-sm text-muted">Diga o que quer treinar e o app sugere um treino equilibrado. Depois você ajusta.</div>
          </button>
        </div>
      )}

      {step === 'help' && (
        <div className="space-y-4">
          <Field label="Sugestões rápidas" group>
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((p) => {
                const on = p.groups.length === groups.length && p.groups.every((g) => groups.includes(g))
                return <Chip key={p.id} on={on} onClick={() => setGroups(p.groups)}>{p.label}</Chip>
              })}
            </div>
          </Field>
          <Field label="O que você quer treinar?" group>
            <div className="flex flex-wrap gap-2">
              {ALL_GROUPS.map((g) => <Chip key={g} on={groups.includes(g)} onClick={() => setGroups((l) => (l.includes(g) ? l.filter((x) => x !== g) : [...l, g]))}>{GROUP_LABEL[g]}</Chip>)}
            </div>
          </Field>
          <Field label="Equipamento disponível" group>
            <div className="flex flex-wrap gap-2">
              {ALL_EQUIP.map((e) => <Chip key={e} on={equip.includes(e)} onClick={() => setEquip((l) => (l.includes(e) ? l.filter((x) => x !== e) : [...l, e]))}>{EQUIPMENT_LABEL[e]}</Chip>)}
            </div>
          </Field>
          <Field label="Quantos exercícios?" hint={`Sugerido para o nível ${LEVEL_LABEL[s.profile.level] ?? ''} do seu perfil: ${COUNT_BY_LEVEL[s.profile.level]}`} group>
            <div className="flex items-center gap-3">
              <IconButton label="Menos exercícios" onClick={() => setCount((c) => Math.max(3, c - 1))}>−</IconButton>
              <span className="w-8 text-center text-lg font-bold tabular-nums" aria-live="polite">{count}</span>
              <IconButton label="Mais exercícios" onClick={() => setCount((c) => Math.min(10, c + 1))}>+</IconButton>
            </div>
          </Field>
          <div className="flex gap-2 pt-1">
            <Button variant="outline" onClick={() => setStep('choose')}>Voltar</Button>
            <Button className="flex-1" disabled={groups.length === 0 || equip.length === 0} onClick={suggest}>Sugerir treino</Button>
          </div>
        </div>
      )}

      {step === 'edit' && (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Nome"><input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} maxLength={40} /></Field>
            <Field label="Foco"><input className={inputCls} value={shownFocus} onChange={(e) => { setFocus(e.target.value); setFocusTouched(true) }} maxLength={60} placeholder="Ex.: Costas e Bíceps" /></Field>
          </div>

          {helped && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-primary/30 bg-primary/10 p-2 pl-3 text-sm">
              <span className="text-muted">Sugestão montada para {focusFor(groups)}. Ajuste à vontade.</span>
              <Button variant="ghost" className="min-h-9 shrink-0 px-2 text-xs text-primary" onClick={suggest}>↻ Outra sugestão</Button>
            </div>
          )}

          <div>
            <div className="mb-1 flex items-baseline justify-between text-xs font-medium text-muted"><span>Exercícios ({ids.length})</span><span className="text-faint">na ordem em que você vai fazer</span></div>
            {ids.length === 0 && <p className="rounded-xl border border-dashed border-line p-4 text-center text-sm text-faint">Nenhum exercício ainda. Adicione abaixo.</p>}
            <ol className="space-y-1.5">
              {ids.map((id, i) => {
                const e = getExercise(id)
                return (
                  <li key={id} className="flex items-center gap-2 rounded-xl border border-line bg-card p-1.5 pr-1">
                    <span className="w-5 text-center text-xs font-semibold text-faint">{i + 1}</span>
                    <ExerciseThumb exerciseId={id} className="size-10 shrink-0 rounded-lg bg-[#111]" />
                    <div className="min-w-0 flex-1"><div className="line-clamp-2 text-sm font-medium leading-tight">{e.name}</div><div className="truncate text-[11px] text-faint">{GROUP_LABEL[e.group]} · {EQUIPMENT_LABEL[e.equipment]}</div></div>
                    <IconButton label={`Subir ${e.name}`} onClick={() => move(i, -1)}>↑</IconButton>
                    <IconButton label={`Descer ${e.name}`} onClick={() => move(i, 1)}>↓</IconButton>
                    <IconButton label={`Remover ${e.name}`} onClick={() => setIds((l) => l.filter((x) => x !== id))}>✕</IconButton>
                  </li>
                )
              })}
            </ol>
          </div>

          {adding
            ? <AddExercise selected={ids} full={ids.length >= MAX_WORKOUT_EXERCISES} onAdd={(id) => setIds((l) => (l.includes(id) || l.length >= MAX_WORKOUT_EXERCISES ? l : [...l, id]))} onDone={() => setAdding(false)} />
            : <Button variant="outline" className="w-full" disabled={ids.length >= MAX_WORKOUT_EXERCISES} onClick={() => setAdding(true)}>+ Adicionar exercício</Button>}

          {editing && s.sessions.some((x) => x.workoutId === editId) && (
            <p className="text-[11px] text-faint">Exercícios que você mantiver conservam carga e histórico. Os novos começam com a carga sugerida.</p>
          )}
          <div className="flex gap-2">
            <Button variant="outline" onClick={editing ? onClose : () => setStep('choose')}>{editing ? 'Cancelar' : 'Voltar'}</Button>
            <Button className="flex-1" disabled={ids.length === 0} onClick={save}>{editing ? 'Salvar alterações' : 'Criar treino'}</Button>
          </div>
        </div>
      )}
    </Sheet>
  )
}

function AddExercise({ selected, full, onAdd, onDone }: { selected: string[]; full: boolean; onAdd: (id: string) => void; onDone: () => void }) {
  const [q, setQ] = useState('')
  const [group, setGroup] = useState<MuscleGroup | ''>('')
  const results = useMemo(() => searchExercises(q, group), [q, group])
  return (
    <div className="space-y-2 rounded-2xl border border-line bg-card p-3">
      <div className="flex items-center justify-between"><span className="text-sm font-semibold">Adicionar exercícios</span><Button variant="ghost" className="min-h-9 px-2 text-xs text-primary" onClick={onDone}>Pronto</Button></div>
      <input className={inputCls} placeholder="Buscar (ex.: supino, bíceps)" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar exercício" />
      <div className="no-scrollbar flex gap-2 overflow-x-auto">
        {([['', 'Todos'], ...Object.entries(GROUP_LABEL)] as [MuscleGroup | '', string][]).map(([v, l]) => <Chip key={v || 'all'} on={group === v} onClick={() => setGroup(v)}>{l}</Chip>)}
      </div>
      {full && <p className="text-xs text-amber-300">Limite de {MAX_WORKOUT_EXERCISES} exercícios por treino.</p>}
      <ul className="max-h-72 divide-y divide-line overflow-y-auto">
        {results.map((e) => {
          const has = selected.includes(e.id)
          return (
            <li key={e.id}>
              <button disabled={has || full} onClick={() => onAdd(e.id)} className="flex min-h-12 w-full items-center gap-2 py-1.5 text-left disabled:opacity-50">
                <ExerciseThumb exerciseId={e.id} className="size-10 shrink-0 rounded-lg bg-[#111]" />
                <div className="min-w-0 flex-1"><div className="text-sm">{e.name}</div><div className="text-[11px] text-faint">{e.primary.join(', ')}</div></div>
                <Badge tone={has ? 'success' : 'primary'}>{has ? '✓ no treino' : '+ adicionar'}</Badge>
              </button>
            </li>
          )
        })}
        {results.length === 0 && <li className="py-4 text-center text-sm text-faint">Nada encontrado.</li>}
      </ul>
    </div>
  )
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button onClick={onClick} aria-pressed={on} className={cx('min-h-9 shrink-0 rounded-full border px-3 text-xs font-medium', on ? 'border-primary bg-primary/15 text-primary' : 'border-line text-muted')}>{children}</button>
}
