import { useState } from 'react'
import { EXERCISES, getExercise } from '@/lib/catalog'
import { buildContext, localCoach, remoteCoach, sanitize, type CoachAction } from '@/lib/coach'
import { repRange } from '@/lib/phases'
import { applyCoachAction, defaultWorkout, replaceExercise, resetExercise, restoreWorkout, setCoachResult, updatePlanExercise, updateProfile, useApp, getState } from '@/lib/store'
import { fmtKg } from '@/lib/stats'
import { supabase, supabaseCoach } from '@/lib/supabase'
import type { Goal, Level, PlanExercise, WorkoutId } from '@/lib/types'
import { ExercisePicker } from '@/components/ExercisePicker'
import { Badge, Button, Card, Field, IconButton, Segmented, Stepper, cx, inputCls } from '@/components/ui'

export function Coach() {
  const [tab, setTab] = useState<'ia' | 'manual'>('ia')
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold tracking-tight">Coach</h1>
      <Segmented value={tab} onChange={setTab} options={[{ value: 'ia', label: '✦ Coach IA' }, { value: 'manual', label: '⚙ Ajuste Manual' }]} />
      {tab === 'ia' ? <AiCoach /> : <ManualAdjust />}
    </div>
  )
}

const LIMITS = ['Dor lombar', 'Condromalácia', 'Lesão no manguito', 'Dor no joelho', 'Hérnia de disco']

function AiCoach() {
  const s = useApp()
  const p = s.profile
  const [loading, setLoading] = useState(false)
  const [note, setNote] = useState<string | null>(null)
  const r = s.coachResult

  const run = async () => {
    setLoading(true); setNote(null)
    const catalog = EXERCISES.map((e) => ({ id: e.id, name: e.name, group: e.group, equipment: e.equipment, pattern: e.pattern }))
    const ctx = buildContext(getState(), catalog)
    const ep = s.settings.coachEndpoint.trim()
    const online = navigator.onLine
    let provider = supabase && s.sync.user && online ? supabaseCoach(supabase) : ep && online ? remoteCoach(ep) : localCoach
    try {
      let out
      try { out = await provider.recommend(ctx) } catch (e) {
        if (provider.id === 'local') throw e
        setNote(`Coach IA indisponível (${(e as Error).message}). Usei o coach offline.`)
        provider = localCoach
        out = await provider.recommend(ctx)
      }
      setCoachResult({ ...sanitize(out, ctx), provider: provider.label, createdAt: Date.now(), applied: [] })
    } finally { setLoading(false) }
  }

  const toggleLimit = (l: string) => {
    const parts = p.limitations.split(',').map((x) => x.trim()).filter(Boolean)
    updateProfile({ limitations: (parts.includes(l) ? parts.filter((x) => x !== l) : [...parts, l]).join(', ') })
  }
  const pending = r?.actions.filter((a) => !r.applied.includes(a.id)) ?? []

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
      <Card className="space-y-4">
        <h2 className="font-semibold">Perfil atlético</h2>
        <Field label="Objetivo" group><Segmented value={p.goal} onChange={(v: Goal) => updateProfile({ goal: v })} options={[{ value: 'hipertrofia', label: 'Hipertrofia' }, { value: 'emagrecimento', label: 'Emagrecer' }, { value: 'forca', label: 'Força' }]} /></Field>
        <Field label="Nível" group><Segmented value={p.level} onChange={(v: Level) => updateProfile({ level: v })} options={[{ value: 'iniciante', label: 'Iniciante' }, { value: 'intermediario', label: 'Intermed.' }, { value: 'avancado', label: 'Avançado' }]} /></Field>
        <Field label="Treinos por semana" group><Stepper label="frequência" value={p.frequency} min={1} max={7} onChange={(v) => updateProfile({ frequency: v })} format={(v) => `${v}x`} /></Field>
        <Field label="Limitações físicas / articulares" group>
          <div className="mb-2 flex flex-wrap gap-1.5">
            {LIMITS.map((l) => { const on = p.limitations.includes(l); return <button key={l} onClick={() => toggleLimit(l)} className={cx('min-h-9 rounded-full border px-3 text-xs', on ? 'border-primary bg-primary/15 text-primary' : 'border-line text-muted')}>{l}</button> })}
          </div>
          <textarea aria-label="Descreva suas limitações" className={cx(inputCls, 'py-2')} rows={2} value={p.limitations} onChange={(e) => updateProfile({ limitations: e.target.value })} placeholder="Ex.: dor lombar ao agachar, ombro direito estala" />
        </Field>
        <Button className="w-full" onClick={run} disabled={loading}>{loading ? 'Analisando…' : '✦ Gerar recomendações'}</Button>
        <p className="text-[11px] text-faint">{supabase && s.sync.user ? 'Coach IA com Claude ativo (sem internet, o coach offline responde).' : supabase ? 'Entre na sua conta em Perfil para usar o Coach IA com Claude. Por enquanto responde o coach offline, por regras.' : s.settings.coachEndpoint ? 'Usando o Coach IA configurado no Perfil (com o coach offline como reserva).' : 'Coach offline ativo: regras de progressão e limitações, sem internet.'}</p>
      </Card>

      <div className="space-y-3">
        {note && <Card className="border-amber-400/30 text-sm text-amber-200">{note}</Card>}
        {!r && <Card className="text-sm text-muted">Envio ao coach: plano atual, fase, treinos A/B/C e suas últimas cargas. As sugestões aparecem aqui e podem ser aplicadas ao plano com um toque, sem apagar séries já feitas hoje.</Card>}
        {r && (
          <>
            <Card>
              <div className="flex items-center justify-between gap-2"><h2 className="font-semibold">Análise</h2><Badge tone="primary">{r.provider}</Badge></div>
              <p className="mt-2 text-sm text-muted">{r.summary}</p>
            </Card>
            {r.alerts.length > 0 && (
              <Card className="border-danger/30">
                <h3 className="mb-1 text-sm font-semibold text-danger">Alertas preventivos</h3>
                <ul className="list-inside list-disc space-y-1 text-sm text-muted">{r.alerts.map((a) => <li key={a}>{a}</li>)}</ul>
                <p className="mt-2 text-[11px] text-faint">Orientação geral, não substitui avaliação de médico ou fisioterapeuta.</p>
              </Card>
            )}
            {r.actions.length > 0 && (
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">{r.actions.length} ajuste(s) sugerido(s)</h3>
                <Button variant="primary" className="min-h-10" disabled={pending.length === 0} onClick={() => pending.forEach(applyCoachAction)}>Aplicar todas ({pending.length})</Button>
              </div>
            )}
            {r.actions.map((a) => <ActionCard key={a.id} a={a} applied={r.applied.includes(a.id)} />)}
          </>
        )}
      </div>
    </div>
  )
}

function ActionCard({ a, applied }: { a: CoachAction; applied: boolean }) {
  const s = useApp()
  const slot = s.workouts[a.workoutId].exercises.find((p) => p.exerciseId === a.originalExerciseId || p.defaultExerciseId === a.originalExerciseId)
  const diff: [string, string, string][] = []
  if (a.replacementExerciseId) diff.push(['Exercício', getExercise(a.originalExerciseId).name, getExercise(a.replacementExerciseId).name])
  if (slot && a.sets != null) diff.push(['Séries', String(slot.sets), String(a.sets)])
  if (slot && a.reps) diff.push(['Reps', slot.reps, a.reps])
  if (slot && a.weightKg != null) diff.push(['Carga', `${slot.weightKg} kg`, `${a.weightKg} kg`])
  if (slot && a.restSeconds != null) diff.push(['Descanso', `${slot.restSeconds}s`, `${a.restSeconds}s`])
  return (
    <Card className={cx(applied && 'border-success/40 opacity-75')}>
      <div className="flex items-start justify-between gap-2">
        <div><Badge>Treino {a.workoutId}</Badge><div className="mt-1 font-semibold">{getExercise(a.originalExerciseId).name}</div></div>
        <Button variant={applied ? 'ghost' : 'outline'} className="min-h-10 shrink-0" disabled={applied} onClick={() => applyCoachAction(a)}>{applied ? '✓ Aplicado' : 'Aplicar'}</Button>
      </div>
      <p className="mt-1 text-sm text-muted">{a.reason}</p>
      {!applied && diff.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2 text-xs">
          {diff.map(([k, from, to]) => <span key={k} className="rounded-lg bg-card-2 px-2 py-1"><span className="text-faint">{k}: </span><span className="line-through decoration-faint">{from}</span> → <span className="font-semibold text-primary">{to}</span></span>)}
        </div>
      )}
    </Card>
  )
}

const REP_PRESETS = ['5-6', '8-10', '10-12', '12-15', '15-20']
const planVolume = (list: PlanExercise[]) => list.reduce((t, p) => t + p.sets * repRange(p.reps)[1] * p.weightKg, 0)

function ManualAdjust() {
  const s = useApp()
  const [w, setW] = useState<WorkoutId>('A')
  const list = s.workouts[w].exercises
  const base = defaultWorkout(w, s.plan.phaseIndex).exercises
  const vol = planVolume(list), baseVol = planVolume(base)
  const delta = baseVol ? Math.round(((vol - baseVol) / baseVol) * 100) : 0
  return (
    <div className="space-y-3">
      <Segmented value={w} onChange={setW} options={(['A', 'B', 'C'] as WorkoutId[]).map((id) => ({ value: id, label: `Treino ${id}` }))} />
      <Card className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xs text-faint">Prévia do impacto · volume-alvo do {s.workouts[w].name}</div>
          <div className="text-lg font-bold tabular-nums">{fmtKg(vol)} <span className={cx('text-sm', delta > 0 ? 'text-success' : delta < 0 ? 'text-danger' : 'text-faint')}>{delta > 0 ? '+' : ''}{delta}% vs. padrão</span></div>
          <div className="text-xs text-faint">{list.reduce((t, p) => t + p.sets, 0)} séries · ~{Math.round(list.reduce((t, p) => t + p.sets * (45 + p.restSeconds), 0) / 60)} min estimados</div>
        </div>
        <Button variant="danger" onClick={() => restoreWorkout(w)}>↺ Restaurar padrão do treino</Button>
      </Card>
      <div className="grid gap-3 lg:grid-cols-2">{list.map((p) => <ManualRow key={p.slotId} w={w} p={p} />)}</div>
      {s.active?.workoutId === w && <p className="text-xs text-success">Treino {w} em andamento: as mudanças valem para as séries ainda não feitas.</p>}
    </div>
  )
}

function ManualRow({ w, p }: { w: WorkoutId; p: PlanExercise }) {
  const ex = getExercise(p.exerciseId)
  const [picker, setPicker] = useState(false)
  const upd = (patch: Partial<PlanExercise>) => updatePlanExercise(w, p.slotId, patch)
  return (
    <Card className="space-y-3">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <div className="font-semibold leading-snug">{ex.name}</div>
          <div className="mt-1 flex gap-1">{p.exerciseId !== p.defaultExerciseId && <Badge tone="warn">substituído</Badge>}{p.custom && <Badge tone="primary">ajustado</Badge>}</div>
        </div>
        <IconButton label="Trocar por equivalente" onClick={() => setPicker(true)}>⇄</IconButton>
        <IconButton label="Resetar exercício" onClick={() => resetExercise(w, p.slotId)}>↺</IconButton>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Séries (1–8)" group><Stepper label="séries" value={p.sets} min={1} max={8} onChange={(v) => upd({ sets: v })} /></Field>
        <Field label="Carga-alvo (máx. 100 kg)" group><Stepper label="carga" value={p.weightKg} step={ex.equipment === 'mbx' ? 5 : 1} min={0} max={100} onChange={(v) => upd({ weightKg: v })} format={(v) => `${v} kg`} /></Field>
        <Field label="Descanso" group><Stepper label="descanso" value={p.restSeconds} step={15} min={15} max={300} onChange={(v) => upd({ restSeconds: v })} format={(v) => `${v}s`} /></Field>
        <Field label="Repetições" group>
          <div className="flex flex-wrap gap-1">
            {REP_PRESETS.map((r) => <button key={r} onClick={() => upd({ reps: r })} className={cx('min-h-10 rounded-lg border px-2.5 text-xs font-medium', p.reps === r ? 'border-primary bg-primary/15 text-primary' : 'border-line text-muted')}>{r}</button>)}
          </div>
        </Field>
      </div>
      <ExercisePicker open={picker} onClose={() => setPicker(false)} currentId={p.exerciseId} onPick={(id) => replaceExercise(w, p.slotId, id)} />
    </Card>
  )
}
