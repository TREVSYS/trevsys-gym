import { useEffect, useRef, useState } from 'react'
import { getExercise } from '@/lib/catalog'
import { exportJson, getSyncAdapter, importJson, loadDemoData, resetAll, setState, syncNow, updateProfile, updateSettings, useApp } from '@/lib/store'
import { e1rm } from '@/lib/stats'
import { beepNow, unlockAudio } from '@/lib/audio'
import { BrandMark } from '@/components/Logo'
import { THEMES, themeId, type ThemeId } from '@/lib/theme'
import { authNotice, signUp, supabase } from '@/lib/supabase'
import { blockKg } from '@/lib/phases'
import { Badge, Button, Card, Field, Segmented, Sheet, Stepper, Toggle, inputCls } from '@/components/ui'

function bmiLabel(b: number) {
  return b < 18.5 ? 'Abaixo do peso' : b < 25 ? 'Normal' : b < 30 ? 'Sobrepeso' : 'Obesidade'
}

export function ProfilePage() {
  const s = useApp()
  const p = s.profile
  const bmi = p.weightKg / (p.heightCm / 100) ** 2
  const fileRef = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)

  // Best set (by estimated 1RM) per exercise.
  const best = new Map<string, { kg: number; reps: number; e: number; t: number }>()
  for (const x of s.sessions) for (const en of x.entries) for (const set of en.sets) {
    const e = e1rm(set.weightKg, set.reps)
    if (e > (best.get(en.exerciseId)?.e ?? 0)) best.set(en.exerciseId, { kg: set.weightKg, reps: set.reps, e, t: x.startedAt })
  }
  const totalPrs = s.sessions.reduce((t, x) => t + x.prs.length, 0)
  const badges = [
    { on: s.sessions.length >= 1, icon: '🎯', label: 'Primeiro treino' },
    { on: s.sessions.length >= 12, icon: '🔥', label: '12 sessões' },
    { on: s.plan.phaseIndex >= 1 || s.plan.cycle > 1, icon: '📈', label: 'Fase concluída' },
    { on: totalPrs >= 5, icon: '🏆', label: '5 recordes' },
    { on: s.sessions.reduce((t, x) => t + x.volumeKg, 0) >= 100000, icon: '🦾', label: '100 t levantadas' },
    { on: s.plan.cycle > 1, icon: '👑', label: 'Ciclo completo' },
  ]

  const download = () => {
    const blob = new Blob([exportJson()], { type: 'application/json' })
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `home-workout-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click()
  }
  const upload = async (f: File) => { try { importJson(await f.text()); setMsg('Backup restaurado.') } catch (e) { setMsg(`Falha: ${(e as Error).message}`) } }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <BrandMark size={52} />
        <div><h1 className="text-2xl font-bold tracking-tight">{p.name || 'Seu perfil'}</h1><p className="text-sm text-faint">Home Workout by TREVSYS</p></div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="space-y-3">
          <h2 className="font-semibold">Dados antropométricos</h2>
          <Field label="Nome"><input className={inputCls} value={p.name} onChange={(e) => updateProfile({ name: e.target.value })} placeholder="Como quer ser chamado" /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Peso (kg)"><input inputMode="decimal" className={inputCls} value={p.weightKg} onChange={(e) => updateProfile({ weightKg: Number(e.target.value.replace(',', '.')) || 0 })} /></Field>
            <Field label="Altura (cm)"><input inputMode="numeric" className={inputCls} value={p.heightCm} onChange={(e) => updateProfile({ heightCm: Number(e.target.value) || 0 })} /></Field>
            <Field label="Idade"><input inputMode="numeric" className={inputCls} value={p.age} onChange={(e) => updateProfile({ age: Number(e.target.value) || 0 })} /></Field>
            <Field label="Sexo" group><Segmented value={p.sex} onChange={(v) => updateProfile({ sex: v })} options={[{ value: 'M', label: 'M' }, { value: 'F', label: 'F' }, { value: 'O', label: 'Outro' }]} /></Field>
          </div>
          <div className="flex items-center justify-between rounded-xl bg-card-2 p-3">
            <div><div className="text-xs text-faint">IMC</div><div className="text-xl font-bold tabular-nums">{Number.isFinite(bmi) && p.heightCm > 0 ? bmi.toFixed(1) : '–'}</div></div>
            {Number.isFinite(bmi) && p.heightCm > 0 && <Badge tone={bmi >= 18.5 && bmi < 25 ? 'success' : 'warn'}>{bmiLabel(bmi)}</Badge>}
          </div>
          <Field label="Meta semanal de treinos" group><Stepper label="meta semanal" value={p.weeklyGoal} min={1} max={7} onChange={(v) => updateProfile({ weeklyGoal: v })} format={(v) => `${v}x / semana`} /></Field>
        </Card>

        <Card className="space-y-3">
          <h2 className="font-semibold">Conquistas</h2>
          <div className="grid grid-cols-3 gap-2">
            {badges.map((b) => <div key={b.label} className={`rounded-xl border p-2 text-center ${b.on ? 'border-primary/40 bg-primary/10' : 'border-line opacity-40 grayscale'}`}><div className="text-2xl">{b.icon}</div><div className="text-[11px]">{b.label}</div></div>)}
          </div>
          <h3 className="pt-2 text-sm font-semibold">Melhores marcas (PRs)</h3>
          {best.size === 0 && <p className="text-sm text-faint">Ainda sem registros.</p>}
          <ul className="max-h-64 divide-y divide-line overflow-y-auto text-sm">
            {[...best.entries()].sort((a, b) => b[1].e - a[1].e).map(([id, b]) => (
              <li key={id} className="flex justify-between gap-2 py-1.5"><span className="truncate">{getExercise(id).name}</span><span className="shrink-0 tabular-nums text-muted">{b.kg} kg × {b.reps} <span className="text-faint">· 1RM {b.e}</span></span></li>
            ))}
          </ul>
        </Card>

        <Card className="space-y-3">
          <h2 className="font-semibold">Aparência</h2>
          <p className="text-sm text-muted">Escolha as cores do app.</p>
          <div role="radiogroup" aria-label="Tema de cores" className="grid grid-cols-2 gap-2">
            {(Object.keys(THEMES) as ThemeId[]).map((id) => {
              const t = THEMES[id]
              const on = themeId(s.settings.theme) === id
              return (
                <button key={id} role="radio" aria-checked={on} onClick={() => updateSettings({ theme: id })}
                  className={`flex min-h-14 items-center gap-3 rounded-xl border p-3 text-left text-sm font-medium transition ${on ? 'border-primary bg-primary/10' : 'border-line hover:border-muted'}`}>
                  <span className="flex shrink-0 overflow-hidden rounded-full border border-white/10" aria-hidden="true">
                    <span className="size-5" style={{ background: t.bg }} /><span className="size-5" style={{ background: t.primary }} /><span className="size-5" style={{ background: t.secondary }} />
                  </span>
                  {t.label}
                </button>
              )
            })}
          </div>
        </Card>

        <Card className="space-y-1">
          <h2 className="mb-1 font-semibold">Treino & cronômetro</h2>
          <Toggle label="Iniciar descanso ao concluir série" checked={s.settings.autoTimer} onChange={(v) => updateSettings({ autoTimer: v })} />
          <Toggle label="Alerta sonoro (Web Audio)" checked={s.settings.sound} onChange={(v) => updateSettings({ sound: v })} />
          <Toggle label="Vibrar" checked={s.settings.vibrate} onChange={(v) => updateSettings({ vibrate: v })} />
          <Button variant="outline" className="mt-2" onClick={() => { unlockAudio(); beepNow() }}>🔔 Testar beep</Button>
          <div className="flex items-center justify-between gap-3 border-t border-line pt-3">
            <div className="min-w-0">
              <div className="text-sm font-medium">Peso de cada bloco da estação MBX</div>
              <div className="text-xs text-muted">Você digita o peso exato e o app mostra quantos blocos colocar.</div>
            </div>
            <Stepper label="peso do bloco" value={blockKg(s.settings.mbxBlockKg)} step={0.5} min={1} max={20} onChange={(v) => updateSettings({ mbxBlockKg: v })} format={(v) => `${v} kg`} />
          </div>
        </Card>

        <CloudCard />

        <Card className="space-y-3">
          <h2 className="font-semibold">Backup local</h2>
          <p className="text-sm text-muted">Tudo fica salvo neste aparelho. Exporte um arquivo para guardar ou levar para outro celular.</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={download}>⬇ Exportar JSON</Button>
            <Button variant="outline" onClick={() => fileRef.current?.click()}>⬆ Importar</Button>
            <input ref={fileRef} type="file" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
            {s.sessions.length === 0 && <Button variant="ghost" onClick={loadDemoData}>Dados de exemplo</Button>}
            <Button variant="danger" onClick={() => setConfirmReset(true)}>Apagar tudo</Button>
          </div>
          {msg && <p className="text-sm text-primary">{msg}</p>}
        </Card>
      </div>

      <Sheet open={confirmReset} onClose={() => setConfirmReset(false)} title="Apagar todos os dados?">
        <p className="text-sm text-muted">Treinos, histórico, medidas e ajustes deste aparelho serão apagados. Exporte um backup antes se quiser guardar.</p>
        <div className="mt-4 flex gap-2"><Button variant="outline" className="flex-1" onClick={() => setConfirmReset(false)}>Cancelar</Button><Button variant="danger" className="flex-1" onClick={() => { resetAll(); setConfirmReset(false) }}>Apagar</Button></div>
      </Sheet>
    </div>
  )
}

function CloudCard() {
  const s = useApp()
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const adapter = getSyncAdapter()
  const [notice, setNotice] = useState(authNotice)
  useEffect(() => {
    const h = () => setNotice(authNotice)
    window.addEventListener('gymflow:auth-notice', h)
    return () => window.removeEventListener('gymflow:auth-notice', h)
  }, [])
  const login = async () => {
    setErr(null)
    try {
      const user = await adapter!.signIn(email, pw)
      setState((st) => ({ ...st, sync: { ...st.sync, user, status: 'idle' } }), { dirty: false })
      void syncNow()
    } catch (e) { setErr((e as Error).message) }
  }
  const register = async () => {
    setErr(null)
    try {
      const user = await signUp(email, pw)
      setState((st) => ({ ...st, sync: { ...st.sync, user, status: 'idle' } }), { dirty: false })
      void syncNow()
    } catch (e) { setErr((e as Error).message) }
  }
  const logout = async () => { await adapter?.signOut(); setState((st) => ({ ...st, sync: { ...st.sync, user: undefined, status: 'off' } }), { dirty: false }) }
  const st = s.sync
  return (
    <Card className="space-y-3">
      <div className="flex items-center justify-between"><h2 className="font-semibold">Conta & nuvem</h2>
        <Badge tone={st.status === 'error' ? 'danger' : st.user ? 'success' : 'neutral'}>{st.status === 'syncing' ? 'Sincronizando…' : st.status === 'error' ? 'Erro' : st.user ? 'Conectado' : 'Somente local'}</Badge></div>
      {!adapter && <p className="text-sm text-muted">A sincronização em nuvem ainda não está configurada. O app funciona 100% offline; seus dados ficam neste aparelho.</p>}
      {notice && <p role="status" className={`rounded-xl p-2 text-sm ${notice.tone === 'ok' ? 'bg-success/10 text-success' : 'bg-danger/10 text-danger'}`}>{notice.text}</p>}
      {adapter && !st.user && <p className="text-sm text-muted">Entre para guardar seus treinos na nuvem e usar em outro aparelho. Sem conta, tudo continua funcionando offline.</p>}
      {adapter && !st.user && (
        <div className="space-y-2">
          <input className={inputCls} type="email" placeholder="E-mail" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          <input className={inputCls} type="password" placeholder="Senha" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" />
          <Button className="w-full" onClick={login}>Entrar e sincronizar</Button>
          {supabase && <Button variant="ghost" className="w-full" onClick={register}>Criar conta</Button>}
        </div>
      )}
      {st.user && (
        <div className="space-y-2 text-sm">
          <p className="text-muted">{st.user}</p>
          <p className="text-xs text-faint">Última sincronização: {st.lastSyncedAt ? new Date(st.lastSyncedAt).toLocaleString('pt-BR') : 'nunca'}{st.dirtySince ? ' · alterações pendentes' : ''}</p>
          <div className="flex gap-2"><Button variant="outline" onClick={() => syncNow()}>↻ Sincronizar agora</Button><Button variant="ghost" onClick={logout}>Sair</Button></div>
        </div>
      )}
      {(err || st.message) && <p className="text-sm text-danger">{err || st.message}</p>}
      {!supabase && <details className="text-sm">
        <summary className="cursor-pointer text-faint">Integrações (avançado)</summary>
        <div className="mt-2 space-y-2">
          <Field label="Endpoint de sincronização (REST)" hint="POST /login, GET e PUT /state."><input className={inputCls} value={s.settings.syncEndpoint} onChange={(e) => updateSettings({ syncEndpoint: e.target.value })} placeholder="https://…/api" /></Field>
        </div>
      </details>}
    </Card>
  )
}
