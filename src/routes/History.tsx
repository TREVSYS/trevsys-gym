import { useMemo, useState } from 'react'
import { getExercise } from '@/lib/catalog'
import { removeBodyLog, saveBodyLog, useApp } from '@/lib/store'
import { exerciseProgress, fmtDuration, fmtKg } from '@/lib/stats'
import type { BodyLog } from '@/lib/types'
import { LineChart } from '@/components/Charts'
import { Badge, Button, Card, Field, IconButton, Segmented, cx, inputCls } from '@/components/ui'

const dkey = (t: number | Date) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
const short = (t: number) => new Date(t).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })

export function History() {
  const s = useApp()
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold tracking-tight">Histórico & Evolução</h1>
      <div className="grid gap-4 lg:grid-cols-2">
        <Calendar days={new Map(s.sessions.map((x) => [dkey(x.startedAt), x.workoutId]))} />
        <ExerciseProgress />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Sessions />
        <Body />
      </div>
    </div>
  )
}

function Calendar({ days }: { days: Map<string, string> }) {
  const [offset, setOffset] = useState(0)
  const base = new Date(); base.setDate(1); base.setMonth(base.getMonth() + offset)
  const first = (base.getDay() + 6) % 7
  const n = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate()
  const cells = [...Array(first).fill(null), ...Array.from({ length: n }, (_, i) => i + 1)]
  const count = Array.from({ length: n }, (_, i) => days.has(dkey(new Date(base.getFullYear(), base.getMonth(), i + 1)))).filter(Boolean).length
  const today = dkey(Date.now())
  return (
    <Card>
      <div className="mb-3 flex items-center justify-between">
        <IconButton label="Mês anterior" onClick={() => setOffset(offset - 1)}>‹</IconButton>
        <div className="text-center"><div className="font-semibold capitalize">{base.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}</div><div className="text-xs text-faint">{count} treino(s)</div></div>
        <IconButton label="Próximo mês" onClick={() => setOffset(offset + 1)} disabled={offset >= 0}>›</IconButton>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-[10px] text-faint">{['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((d, i) => <div key={i}>{d}</div>)}</div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {cells.map((d, i) => {
          if (!d) return <div key={i} />
          const k = dkey(new Date(base.getFullYear(), base.getMonth(), d))
          const w = days.get(k)
          return (
            <div key={i} className={cx('flex aspect-square flex-col items-center justify-center rounded-lg text-xs', w ? 'bg-primary font-bold text-black' : 'bg-card-2 text-muted', k === today && !w && 'ring-1 ring-primary')} title={w ? `Treino ${w}` : undefined}>
              {d}{w && <span className="text-[9px] leading-none">{w}</span>}
            </div>
          )
        })}
      </div>
    </Card>
  )
}

function ExerciseProgress() {
  const s = useApp()
  const ids = useMemo(() => [...new Set(s.sessions.flatMap((x) => x.entries.map((e) => e.exerciseId)))], [s.sessions])
  const [id, setId] = useState<string>('')
  const [metric, setMetric] = useState<'e1rm' | 'top'>('e1rm')
  const cur = id || ids[0]
  const pts = cur ? exerciseProgress(s.sessions, cur) : []
  return (
    <Card>
      <h2 className="mb-2 font-semibold">Evolução por exercício</h2>
      {ids.length === 0 ? <p className="py-8 text-center text-sm text-faint">Registre treinos para ver a evolução.</p> : (
        <>
          <select className={inputCls} value={cur} onChange={(e) => setId(e.target.value)} aria-label="Exercício">
            {ids.map((x) => <option key={x} value={x}>{getExercise(x).name}</option>)}
          </select>
          <Segmented className="mt-2" value={metric} onChange={setMetric} options={[{ value: 'e1rm', label: '1RM estimado' }, { value: 'top', label: 'Carga máxima' }]} />
          <div className="mt-3">
            <LineChart title={`${metric === 'e1rm' ? '1RM estimado' : 'Carga máxima'} – ${getExercise(cur).name}`} format={(v) => `${v} kg`}
              data={pts.map((p) => ({ value: metric === 'e1rm' ? p.e1rm : p.topKg, label: short(p.t), tip: new Date(p.t).toLocaleDateString('pt-BR') }))} />
          </div>
        </>
      )}
    </Card>
  )
}

function Sessions() {
  const s = useApp()
  const [open, setOpen] = useState<string | null>(null)
  const list = [...s.sessions].reverse()
  return (
    <Card>
      <h2 className="mb-2 font-semibold">Sessões concluídas</h2>
      {list.length === 0 && <p className="py-6 text-center text-sm text-faint">Nenhuma sessão ainda.</p>}
      <ul className="max-h-[480px] divide-y divide-line overflow-y-auto">
        {list.map((x) => (
          <li key={x.id}>
            <button className="flex min-h-14 w-full items-center gap-3 py-2 text-left" onClick={() => setOpen(open === x.id ? null : x.id)} aria-expanded={open === x.id}>
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-card-2 font-bold text-primary">{x.workoutId}</span>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium">{new Date(x.startedAt).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' })}</div>
                <div className="text-xs text-faint">{fmtDuration(x.endedAt - x.startedAt)} · {fmtKg(x.volumeKg)} · {x.setsDone} séries</div>
              </div>
              {x.prs.length > 0 && <Badge tone="primary">🏆 {x.prs.length}</Badge>}
            </button>
            {open === x.id && (
              <ul className="mb-2 space-y-1 rounded-xl bg-card-2 p-3 text-xs">
                {x.entries.map((e) => (
                  <li key={e.slotId}><div className="flex justify-between gap-2"><span>{getExercise(e.exerciseId).name}</span><span className="text-faint tabular-nums">{e.sets.map((z) => `${z.weightKg}×${z.reps}`).join(' ')}</span></div>{e.note && <div className="text-faint">“{e.note}”</div>}</li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </Card>
  )
}

const FIELDS: [keyof BodyLog, string][] = [['weightKg', 'Peso (kg)'], ['waistCm', 'Cintura'], ['chestCm', 'Peito'], ['armCm', 'Braço'], ['thighCm', 'Coxa'], ['hipCm', 'Quadril']]

function Body() {
  const s = useApp()
  const [form, setForm] = useState<BodyLog>({ date: dkey(Date.now()) })
  const [metric, setMetric] = useState<keyof BodyLog>('weightKg')
  const pts = s.body.filter((b) => b[metric] != null)
  const save = () => { if (FIELDS.some(([k]) => form[k] != null)) { saveBodyLog(form); setForm({ date: dkey(Date.now()) }) } }
  return (
    <Card className="space-y-3">
      <h2 className="font-semibold">Peso corporal & medidas</h2>
      <select className={inputCls} value={metric} onChange={(e) => setMetric(e.target.value as keyof BodyLog)} aria-label="Medida">
        {FIELDS.map(([k, l]) => <option key={k} value={k}>{k === 'weightKg' ? l : `${l} (cm)`}</option>)}
      </select>
      <LineChart title="Evolução corporal" format={(v) => `${v.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} ${metric === 'weightKg' ? 'kg' : 'cm'}`}
        data={pts.map((b) => ({ value: Number(b[metric]), label: b.date.slice(8, 10) + '/' + b.date.slice(5, 7), tip: new Date(b.date + 'T12:00').toLocaleDateString('pt-BR') }))} />
      <div className="grid grid-cols-3 gap-2">
        <Field label="Data"><input type="date" className={inputCls} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Field>
        {FIELDS.map(([k, l]) => (
          <Field key={k} label={l}><input inputMode="decimal" className={inputCls} value={(form[k] as number | undefined) ?? ''} onChange={(e) => setForm({ ...form, [k]: e.target.value === '' ? undefined : Number(e.target.value.replace(',', '.')) })} /></Field>
        ))}
      </div>
      <Button className="w-full" onClick={save}>Salvar medida</Button>
      {s.body.length > 0 && (
        <ul className="max-h-48 divide-y divide-line overflow-y-auto text-xs">
          {[...s.body].reverse().map((b) => (
            <li key={b.date} className="flex items-center justify-between gap-2 py-1">
              <span>{new Date(b.date + 'T12:00').toLocaleDateString('pt-BR')}</span>
              <span className="text-faint">{FIELDS.filter(([k]) => b[k] != null).map(([k, l]) => `${l.split(' ')[0]} ${b[k]}`).join(' · ')}</span>
              <IconButton label="Apagar medida" className="size-9" onClick={() => removeBodyLog(b.date)}>✕</IconButton>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
