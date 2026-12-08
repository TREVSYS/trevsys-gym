import { Link, useNavigate } from '@tanstack/react-router'
import { useApp, startSession, loadDemoData } from '@/lib/store'
import { PHASES, SESSIONS_PER_PHASE } from '@/lib/phases'
import { getExercise } from '@/lib/catalog'
import { fmtKg, startOfWeek, streakWeeks, weeklyVolume } from '@/lib/stats'
import { BarChart } from '@/components/Charts'
import { TrevsysMark } from '@/components/Logo'
import { Button, Card, Stat, cx } from '@/components/ui'
import type { WorkoutId } from '@/lib/types'

export function nextWorkoutId(sessions: { workoutId: WorkoutId }[]): WorkoutId {
  const last = sessions[sessions.length - 1]?.workoutId
  return last === 'A' ? 'B' : last === 'B' ? 'C' : 'A'
}

function greeting() {
  const h = new Date().getHours()
  return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'
}

export function Dashboard() {
  const s = useApp()
  const nav = useNavigate()
  const next = s.active?.workoutId ?? nextWorkoutId(s.sessions)
  const w = s.workouts[next]
  const phase = PHASES[s.plan.phaseIndex]
  const wv = weeklyVolume(s.sessions, 8)
  const thisWeek = wv[wv.length - 1]
  const weekSessions = s.sessions.filter((x) => x.startedAt >= startOfWeek(Date.now())).length
  const streak = streakWeeks(s.sessions, s.profile.weeklyGoal)
  const recentPrs = s.sessions.flatMap((x) => x.prs.map((p) => ({ ...p, t: x.startedAt }))).slice(-4).reverse()

  const go = () => { if (!s.active) startSession(next); nav({ to: '/treinos', search: { w: next } }) }

  return (
    <div className="space-y-4">
      <section className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm text-muted">{greeting()}{s.profile.name ? `, ${s.profile.name}` : ''} 👋</p>
          <h1 className="text-2xl font-bold tracking-tight">Hoje é dia de <span className="text-primary">{w.name}</span></h1>
          <p className="text-sm text-faint">{w.focus}</p>
        </div>
        <div className="hidden sm:block"><TrevsysMark size={56} /></div>
      </section>

      <Card className="relative overflow-hidden border-primary/30 bg-gradient-to-br from-[#1b1a2e] to-card">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-primary">Ciclo {s.plan.cycle} · Fase {s.plan.phaseIndex + 1}/4</div>
            <div className="mt-0.5 text-lg font-bold">{phase.name}</div>
            <div className="text-sm text-muted">{phase.reps} reps · {phase.setsIsolation === phase.setsCompound ? phase.setsCompound : `${phase.setsIsolation}–${phase.setsCompound}`} séries · {phase.restSeconds}s descanso</div>
          </div>
          <div className="text-right"><div className="text-2xl font-bold tabular-nums">{s.plan.sessionsInPhase}<span className="text-base text-faint">/{SESSIONS_PER_PHASE}</span></div><div className="text-[11px] text-faint">sessões</div></div>
        </div>
        <div className="mt-3 grid grid-cols-12 gap-1" aria-label={`${s.plan.sessionsInPhase} de 12 sessões`}>
          {Array.from({ length: SESSIONS_PER_PHASE }, (_, i) => <div key={i} className={cx('h-2 rounded-full', i < s.plan.sessionsInPhase ? 'bg-primary' : 'bg-line')} />)}
        </div>
        <p className="mt-2 text-xs text-faint">{SESSIONS_PER_PHASE - s.plan.sessionsInPhase} sessões até {s.plan.phaseIndex === 3 ? 'o deload e novo ciclo' : PHASES[s.plan.phaseIndex + 1].name}.</p>
        <Button className="mt-4 w-full sm:w-auto" onClick={go}>{s.active ? `Continuar Treino ${s.active.workoutId}` : `Iniciar ${w.name}`} →</Button>
      </Card>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Volume na semana" value={fmtKg(thisWeek.volume)} sub={`${weekSessions} treino(s)`} />
        <Stat label="Meta semanal" value={`${weekSessions}/${s.profile.weeklyGoal}`} sub={weekSessions >= s.profile.weeklyGoal ? 'Meta batida ✓' : `faltam ${s.profile.weeklyGoal - weekSessions}`} />
        <Stat label="Total de treinos" value={s.sessions.length} sub={`${s.sessions.reduce((t, x) => t + x.setsDone, 0)} séries`} />
        <Stat label="Consistência" value={`${streak} sem.`} sub="seguidas na meta" />
      </div>

      <div className="grid gap-3 lg:grid-cols-[2fr_1fr]">
        <Card>
          <div className="mb-2 flex items-baseline justify-between"><h2 className="font-semibold">Volume semanal</h2><span className="text-xs text-faint">últimas 8 semanas · kg</span></div>
          <BarChart title="Volume semanal em kg" format={fmtKg}
            data={wv.map((x) => ({ value: x.volume, label: new Date(x.weekStart).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }), tip: `Semana de ${new Date(x.weekStart).toLocaleDateString('pt-BR')} · ${x.count} treino(s)` }))} />
        </Card>
        <Card>
          <h2 className="mb-2 font-semibold">Recordes recentes</h2>
          {recentPrs.length === 0 && <p className="text-sm text-faint">Seus PRs aparecem aqui quando você supera sua melhor marca.</p>}
          <ul className="space-y-2">
            {recentPrs.map((p, i) => (
              <li key={i} className="flex items-center gap-3 rounded-xl bg-card-2 p-2">
                <span className="text-xl">🏆</span>
                <div className="min-w-0 flex-1"><div className="truncate text-sm font-medium">{getExercise(p.exerciseId).name}</div><div className="text-xs text-faint">{p.weightKg} kg × {p.reps} · 1RM {p.e1rm} kg</div></div>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {s.sessions.length === 0 && (
        <Card className="text-sm text-muted">
          Primeira vez aqui? Seus dados ficam salvos neste aparelho e funcionam sem internet.{' '}
          <button className="font-semibold text-primary underline underline-offset-2" onClick={loadDemoData}>Carregar 3 semanas de exemplo</button> para ver os gráficos, ou <Link to="/perfil" className="font-semibold text-primary underline underline-offset-2">preencha seu perfil</Link>.
        </Card>
      )}
    </div>
  )
}
