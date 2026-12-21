import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { EQUIPMENT_LABEL, GROUP_LABEL, getExercise } from '@/lib/catalog'
import { PHASES, blockKg, blocksLabel, blocksShort } from '@/lib/phases'
import { addSet, deleteWorkout, discardSession, nextWorkoutId, restoreDefaultWorkout, workoutIds, finishSession, removeSet, replaceExercise, resetExercise, setNote, startSession, startTimer, toggleSet, updateSet, useApp, type FinishSummary } from '@/lib/store'
import { e1rm, fmtDuration, fmtKg, lastEntryFor } from '@/lib/stats'
import type { PlanExercise, SessionEntry, WorkoutId } from '@/lib/types'
import { ExerciseDetail } from '@/components/ExerciseDetail'
import { ExerciseThumb } from '@/components/ExerciseDemo'
import { ExercisePicker } from '@/components/ExercisePicker'
import { MuscleFigure } from '@/components/MuscleFigure'
import { Badge, Button, Card, IconButton, Sheet, cx } from '@/components/ui'
import { WorkoutBuilder } from '@/components/WorkoutBuilder'
import { useNow } from '@/components/RestTimer'

export function Workouts() {
  const s = useApp()
  const search = useSearch({ from: '/treinos' })
  const nav = useNavigate()
  const wanted = search.w ?? s.active?.workoutId
  const selected: WorkoutId = wanted && s.workouts[wanted] ? wanted : nextWorkoutId(s)
  const select = (w: WorkoutId) => nav({ to: '/treinos', search: { w }, replace: true })
  const [summary, setSummary] = useState<FinishSummary | null>(null)
  const [confirmFinish, setConfirmFinish] = useState(false)
  const [confirmDiscard, setConfirmDiscard] = useState(false)
  const [builder, setBuilder] = useState<{ editId?: WorkoutId } | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const workout = s.workouts[selected]
  const running = s.active?.workoutId === selected ? s.active : null
  const now = useNow(1000)

  const doneSets = running ? Object.values(running.entries).reduce((t, e) => t + e.sets.filter((x) => x.done).length, 0) : 0
  const totalSets = running ? Object.values(running.entries).reduce((t, e) => t + e.sets.length, 0) : 0

  return (
    <div className="space-y-4">
      <WorkoutCarousel selected={selected} onSelect={select} onNew={() => setBuilder({})} />
      <div className="-mt-2 flex justify-end"><button onClick={() => setBuilder({})} className="text-sm font-semibold text-primary">+ Novo treino</button></div>

      {s.active && s.active.workoutId !== selected && (
        <Card className="border-success/40 text-sm">Treino {s.active.workoutId} em andamento. <button className="font-semibold text-success underline" onClick={() => select(s.active!.workoutId)}>Voltar para ele</button></Card>
      )}

      {running ? (
        <Card className="sticky top-16 z-20 border-success/40 bg-[#101a13] lg:top-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-success">● EM ANDAMENTO · {fmtDuration(now - running.startedAt)}</div>
              <div className="text-sm text-muted">{doneSets}/{totalSets} séries concluídas</div>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => startTimer(workout.exercises[0]?.restSeconds ?? 60, 'manual')} aria-label="Iniciar descanso manual">⏱</Button>
              <Button variant="success" onClick={() => setConfirmFinish(true)}>Finalizar</Button>
            </div>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line"><div className="h-full bg-success transition-all" style={{ width: `${(doneSets / Math.max(1, totalSets)) * 100}%` }} /></div>
        </Card>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm text-muted">Fase: <span className="text-ink">{PHASES[s.plan.phaseIndex].name}</span> · {workout.exercises.length} exercícios</div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setBuilder({ editId: selected })} aria-label={`Editar ${workout.name}`}>✎ Editar</Button>
            <Button variant="outline" onClick={() => setConfirmDelete(true)} disabled={workoutIds(s.workouts).length <= 1} aria-label={`Excluir ${workout.name}`}>🗑</Button>
            <Button onClick={() => startSession(selected)} disabled={!!s.active}>▶ Iniciar {workout.name}</Button>
          </div>
        </div>
      )}

      <div className="grid gap-3 lg:grid-cols-2">
        {workout.exercises.map((p) => <ExerciseCard key={p.slotId} w={selected} plan={p} entry={running?.entries[p.slotId] ?? null} />)}
      </div>

      {running && (
        <div className="flex gap-2 pt-2">
          <Button variant="danger" onClick={() => setConfirmDiscard(true)}>Descartar</Button>
          <Button variant="success" className="flex-1" onClick={() => setConfirmFinish(true)}>Finalizar treino</Button>
        </div>
      )}

      <Sheet open={confirmFinish} onClose={() => setConfirmFinish(false)} title="Finalizar treino?">
        <p className="text-sm text-muted">{doneSets} de {totalSets} séries marcadas. Só as séries concluídas entram no histórico.</p>
        <div className="mt-4 flex gap-2"><Button variant="outline" className="flex-1" onClick={() => setConfirmFinish(false)}>Continuar treinando</Button><Button variant="success" className="flex-1" onClick={() => { setConfirmFinish(false); setSummary(finishSession()) }}>Finalizar</Button></div>
      </Sheet>
      <Sheet open={confirmDiscard} onClose={() => setConfirmDiscard(false)} title="Descartar treino?">
        <p className="text-sm text-muted">As séries de hoje não serão salvas.</p>
        <div className="mt-4 flex gap-2"><Button variant="outline" className="flex-1" onClick={() => setConfirmDiscard(false)}>Voltar</Button><Button variant="danger" className="flex-1" onClick={() => { setConfirmDiscard(false); discardSession() }}>Descartar</Button></div>
      </Sheet>
      <Sheet open={confirmDelete} onClose={() => setConfirmDelete(false)} title={`Excluir ${workout.name}?`}>
        <p className="text-sm text-muted">O treino sai da sua rotação. Os treinos que você já fez com ele continuam no histórico.{['A', 'B', 'C'].includes(selected) ? ' Dá para trazer o treino original de volta depois, aqui mesmo.' : ''}</p>
        <div className="mt-4 flex gap-2"><Button variant="outline" className="flex-1" onClick={() => setConfirmDelete(false)}>Voltar</Button><Button variant="danger" className="flex-1" onClick={() => { setConfirmDelete(false); if (deleteWorkout(selected)) nav({ to: '/treinos', search: {}, replace: true }) }}>Excluir</Button></div>
      </Sheet>
      <WorkoutBuilder open={!!builder} editId={builder?.editId} onClose={() => setBuilder(null)} onSaved={select} />
      <FinishModal summary={summary} onClose={() => setSummary(null)} />
    </div>
  )
}

function WorkoutCarousel({ selected, onSelect, onNew }: { selected: WorkoutId; onSelect: (w: WorkoutId) => void; onNew: () => void }) {
  const s = useApp()
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current?.querySelector<HTMLElement>(`[data-w="${selected}"]`)
    el?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
  }, [selected])
  return (
    <div ref={ref} className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 lg:mx-0 lg:grid lg:grid-cols-3 lg:px-0">
      {workoutIds(s.workouts).map((id) => {
        const w = s.workouts[id]
        const swapped = w.exercises.filter((p) => p.exerciseId !== p.defaultExerciseId).length
        const groups = [...new Set(w.exercises.map((p) => getExercise(p.exerciseId).group))]
        return (
          <button key={id} data-w={id} onClick={() => onSelect(id)} aria-pressed={selected === id}
            className={cx('flex w-[78%] shrink-0 snap-center items-center gap-3 rounded-2xl border p-4 text-left transition sm:w-[46%] lg:w-auto', selected === id ? 'border-primary bg-gradient-to-br from-primary/10 to-card' : 'border-line bg-card opacity-80')}>
            <div className={cx('flex size-12 shrink-0 items-center justify-center rounded-xl text-2xl font-black', selected === id ? 'bg-primary text-black' : 'bg-card-2 text-primary')}>{id}</div>
            <div className="min-w-0 flex-1">
              <div className="font-semibold">{w.name}{s.active?.workoutId === id && <span className="ml-2 text-xs text-success">● ativo</span>}</div>
              <div className="truncate text-xs text-muted">{w.focus}</div>
              <div className="mt-1 text-[11px] text-faint">{w.exercises.length} exercícios{swapped ? ` · ${swapped} trocado(s)` : ''}</div>
            </div>
            <MuscleFigure group={groups[0]} className="h-14 shrink-0" />
          </button>
        )
      })}
      <button onClick={onNew} className="flex w-[60%] shrink-0 snap-center flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-primary/50 p-4 text-center text-primary transition hover:bg-primary/5 sm:w-[30%] lg:w-auto">
        <span className="text-2xl font-black">+</span>
        <span className="text-sm font-semibold">Novo treino</span>
        <span className="text-[11px] text-faint">do zero ou com ajuda</span>
      </button>
      {(['A', 'B', 'C'] as const).filter((id) => !s.workouts[id]).map((id) => (
        <button key={id} onClick={() => { restoreDefaultWorkout(id); onSelect(id) }} className="flex w-[50%] shrink-0 snap-center flex-col items-center justify-center rounded-2xl border border-dashed border-line p-4 text-center text-xs text-muted sm:w-[26%] lg:w-auto">
          ↺ Restaurar Treino {id} original
        </button>
      ))}
    </div>
  )
}

const RPE = [6, 7, 8, 9, 10]

function ExerciseCard({ w, plan, entry }: { w: WorkoutId; plan: PlanExercise; entry: SessionEntry | null }) {
  const s = useApp()
  const ex = getExercise(entry?.exerciseId ?? plan.exerciseId)
  const [open, setOpen] = useState(false)
  const [picker, setPicker] = useState(false)
  const [showNote, setShowNote] = useState(false)
  const last = lastEntryFor(s.sessions, ex.id)
  const swapped = plan.exerciseId !== plan.defaultExerciseId
  const allDone = entry && entry.sets.every((x) => x.done)
  const mbx = ex.equipment === 'mbx'
  const block = blockKg(s.settings.mbxBlockKg)

  return (
    <Card className={cx('p-0', allDone && 'border-success/40')}>
      <div className="flex items-start gap-3 p-4 pb-2">
        <button onClick={() => setOpen((o) => !o)} className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#111]" aria-label="Ver como fazer o exercício">
          <ExerciseThumb exerciseId={ex.id} className="size-14" />
        </button>
        <div className="min-w-0 flex-1">
          <button onClick={() => setOpen((o) => !o)} className="text-left font-semibold leading-snug">{ex.name}</button>
          <div className="mt-1 flex flex-wrap gap-1">
            <Badge tone="primary">{GROUP_LABEL[ex.group]}</Badge>
            <Badge>{EQUIPMENT_LABEL[ex.equipment]}</Badge>
            {swapped && <Badge tone="warn">substituído</Badge>}
            {allDone && <Badge tone="success">✓ concluído</Badge>}
          </div>
          <div className="mt-1.5 text-xs text-muted">
            {plan.sets} × {plan.reps} · {plan.weightKg} kg{mbx && <span className="text-primary"> ({blocksLabel(plan.weightKg, block)})</span>} · {plan.restSeconds}s
            {last && <span className="text-faint"> · Última: {last.sets.map((x) => `${x.weightKg}×${x.reps}`).join(', ')}</span>}
          </div>
        </div>
        <IconButton label="Trocar exercício" onClick={() => setPicker(true)}>⇄</IconButton>
      </div>

      {open && (
        <div className="border-t border-line p-4">
          <ExerciseDetail exerciseId={ex.id} />
          {swapped && <Button variant="outline" className="mt-3 w-full" onClick={() => resetExercise(w, plan.slotId)}>↺ Reverter para {getExercise(plan.defaultExerciseId).name}</Button>}
        </div>
      )}

      {entry && (
        <div className="border-t border-line px-2 pb-3 pt-2 sm:px-4">
          <div className="grid grid-cols-[28px_1fr_1fr_64px_48px] items-center gap-1.5 px-1 pb-1 text-[10px] font-semibold uppercase tracking-wide text-faint">
            <span>#</span><span>kg</span><span>reps</span><span>RPE</span><span className="text-center">✓</span>
          </div>
          {entry.sets.map((set, i) => {
            const prev = last?.sets[i]
            return (
              <div key={i} className={cx('grid grid-cols-[28px_1fr_1fr_64px_48px] items-center gap-1.5 rounded-xl px-1 py-1', set.done && 'bg-success/10')}>
                <span className="text-center text-sm font-semibold text-muted" aria-label={`Série ${i + 1}`}>{set.pr ? '🏆' : i + 1}</span>
                <NumIn value={set.weightKg} step={0.5} max={100} onChange={(v) => updateSet(plan.slotId, i, { weightKg: v })} label={`Carga série ${i + 1}`} hint={prev ? `${prev.weightKg}` : undefined}
                  sub={mbx ? blocksShort(set.weightKg, block) : undefined} subLabel={mbx ? blocksLabel(set.weightKg, block) : undefined} />
                <NumIn value={set.reps} step={1} max={50} onChange={(v) => updateSet(plan.slotId, i, { reps: v })} label={`Repetições série ${i + 1}`} hint={prev ? `${prev.reps}` : undefined} />
                <select value={set.rpe ?? ''} onChange={(e) => updateSet(plan.slotId, i, { rpe: e.target.value ? Number(e.target.value) : undefined })}
                  className={cx('min-h-11 w-full rounded-lg border border-line bg-card-2 px-1 text-center text-sm', set.rpe && set.rpe >= 9 ? 'text-danger' : set.rpe ? 'text-primary' : 'text-faint')} aria-label={`RPE série ${i + 1}`}>
                  <option value="">–</option>{RPE.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
                <button onClick={() => toggleSet(plan.slotId, i)} aria-pressed={set.done} aria-label={`Marcar série ${i + 1} como concluída`}
                  className={cx('flex size-11 items-center justify-center justify-self-center rounded-xl border-2 text-lg font-bold transition active:scale-90', set.done ? 'border-success bg-success text-black' : 'border-line text-transparent hover:border-success/60')}>✓</button>
              </div>
            )
          })}
          <div className="mt-2 flex items-center gap-2 px-1">
            <Button variant="ghost" className="min-h-10 px-2 text-xs text-primary" onClick={() => addSet(plan.slotId)}>+ Série</Button>
            {entry.sets.length > 1 && !entry.sets[entry.sets.length - 1].done && <Button variant="ghost" className="min-h-10 px-2 text-xs text-muted" onClick={() => removeSet(plan.slotId, entry.sets.length - 1)}>− Série</Button>}
            <Button variant="ghost" className="min-h-10 px-2 text-xs text-muted" onClick={() => setShowNote((v) => !v)}>✎ Nota{entry.note ? ' •' : ''}</Button>
            <span className="ml-auto text-[11px] text-faint">1RM est.: {Math.max(0, ...entry.sets.filter((x) => x.done).map((x) => e1rm(x.weightKg, x.reps))) || '–'} kg</span>
          </div>
          {(showNote || entry.note) && (
            <textarea value={entry.note} onChange={(e) => setNote(plan.slotId, e.target.value)} placeholder="Notas de execução (pegada, banco, sensação...)"
              className="mt-1 w-full rounded-xl border border-line bg-card-2 p-2 text-sm outline-none focus:border-primary" rows={2} />
          )}
        </div>
      )}

      <ExercisePicker open={picker} onClose={() => setPicker(false)} currentId={ex.id} onPick={(id) => replaceExercise(w, plan.slotId, id)} />
    </Card>
  )
}

function NumIn({ value, onChange, step, max, label, hint, sub, subLabel }: { value: number; onChange: (v: number) => void; step: number; max: number; label: string; hint?: string; sub?: string; subLabel?: string }) {
  const [txt, setTxt] = useState(String(value))
  useEffect(() => setTxt(String(value)), [value])
  return (
    <div className="relative">
      <input inputMode="decimal" aria-label={subLabel ? `${label}, ${subLabel}` : label} value={txt} onFocus={(e) => e.target.select()}
        onChange={(e) => setTxt(e.target.value.replace(',', '.'))}
        onBlur={() => { const n = Math.min(max, Math.max(0, Number(txt) || 0)); const snapped = Math.round(n / step) * step; setTxt(String(snapped)); onChange(snapped) }}
        className={cx('min-h-11 w-full rounded-lg border border-line bg-card-2 text-center text-base font-semibold tabular-nums outline-none focus:border-primary', sub && 'pb-3')} />
      {hint && <span className="pointer-events-none absolute right-1.5 top-0.5 text-[9px] text-faint">{hint}</span>}
      {sub && <span className="pointer-events-none absolute inset-x-0 bottom-0.5 text-center text-[9px] font-medium text-primary" aria-hidden="true">{sub}</span>}
    </div>
  )
}

function FinishModal({ summary, onClose }: { summary: FinishSummary | null; onClose: () => void }) {
  if (!summary) return null
  const r = summary.record
  return (
    <Sheet open onClose={onClose} title="Treino concluído 💪">
      {r.setsDone === 0 ? <p className="text-sm text-muted">Nenhuma série marcada, então nada foi salvo.</p> : (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-card p-3"><div className="text-lg font-bold">{fmtDuration(r.endedAt - r.startedAt)}</div><div className="text-[11px] text-faint">duração</div></div>
            <div className="rounded-xl bg-card p-3"><div className="text-lg font-bold">{fmtKg(r.volumeKg)}</div><div className="text-[11px] text-faint">volume</div></div>
            <div className="rounded-xl bg-card p-3"><div className="text-lg font-bold">{r.setsDone}</div><div className="text-[11px] text-faint">séries</div></div>
          </div>
          {r.prs.length > 0 && (
            <div><div className="mb-1 text-sm font-semibold text-primary">🏆 {r.prs.length} recorde(s) pessoal(is)</div>
              <ul className="space-y-1 text-sm text-muted">{r.prs.map((p, i) => <li key={i}>{getExercise(p.exerciseId).name}: {p.weightKg} kg × {p.reps} (1RM {p.e1rm} kg)</li>)}</ul></div>
          )}
          <ul className="divide-y divide-line text-sm">
            {r.entries.map((e) => <li key={e.slotId} className="flex justify-between gap-2 py-1.5"><span className="truncate">{getExercise(e.exerciseId).name}</span><span className="shrink-0 text-faint tabular-nums">{e.sets.map((x) => `${x.weightKg}×${x.reps}`).join(' ')}</span></li>)}
          </ul>
          {summary.phaseAdvanced && (
            <div className="rounded-xl border border-primary/40 bg-primary/10 p-3 text-sm">
              <div className="font-semibold text-primary">Nova fase desbloqueada: {PHASES[summary.newPhaseIndex].name}</div>
              <div className="text-muted">{summary.newPhaseIndex === 0 ? `Ciclo ${summary.cycle} começou com deload de 10% nas cargas.` : `Séries, reps e descanso foram atualizados e as cargas subiram ${Math.round(PHASES[summary.newPhaseIndex].loadChange * 100)}%.`}</div>
            </div>
          )}
        </div>
      )}
      <Button className="mt-5 w-full" onClick={onClose}>Fechar</Button>
    </Sheet>
  )
}
