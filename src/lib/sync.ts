import type { AppState } from './types'

// Cloud sync is behind this interface so the backend can be swapped
// (Supabase, Firebase, Lovable Cloud, a custom API...) without touching the UI.
export interface SyncAdapter {
  id: string
  label: string
  /** Returns the signed-in user label, or null. */
  currentUser(): Promise<string | null>
  signIn(email: string, password: string): Promise<string>
  signOut(): Promise<void>
  push(snapshot: AppState): Promise<void>
  pull(): Promise<AppState | null>
}

/** Generic REST adapter: GET/PUT {endpoint}/state with a bearer token from POST {endpoint}/login. */
export function restSync(endpoint: string): SyncAdapter {
  const base = endpoint.replace(/\/$/, '')
  const KEY = 'gymflow.sync.token'
  const token = () => localStorage.getItem(KEY)
  const auth = (): Record<string, string> => (token() ? { Authorization: `Bearer ${token()}` } : {})
  return {
    id: 'rest',
    label: 'Servidor próprio (REST)',
    async currentUser() { return localStorage.getItem(KEY + '.user') },
    async signIn(email, password) {
      const r = await fetch(`${base}/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) })
      if (!r.ok) throw new Error('Login recusado')
      const { token: t } = (await r.json()) as { token: string }
      localStorage.setItem(KEY, t); localStorage.setItem(KEY + '.user', email)
      return email
    },
    async signOut() { localStorage.removeItem(KEY); localStorage.removeItem(KEY + '.user') },
    async push(snapshot) {
      const r = await fetch(`${base}/state`, { method: 'PUT', headers: { 'Content-Type': 'application/json', ...auth() }, body: JSON.stringify(snapshot) })
      if (!r.ok) throw new Error(`Envio falhou (${r.status})`)
    },
    async pull() {
      const r = await fetch(`${base}/state`, { headers: auth() })
      if (r.status === 404) return null
      if (!r.ok) throw new Error(`Download falhou (${r.status})`)
      return (await r.json()) as AppState
    },
  }
}

/**
 * Push-then-pull merge: sessions and body logs are unioned by id/date,
 * everything else is last-write-wins on updatedAt.
 */
export function mergeStates(local: AppState, remote: AppState | null): AppState {
  if (!remote) return local
  const newer = remote.updatedAt > local.updatedAt ? remote : local
  const sessions = [...new Map([...remote.sessions, ...local.sessions].map((s) => [s.id, s])).values()].sort((a, b) => a.startedAt - b.startedAt)
  const body = [...new Map([...remote.body, ...local.body].map((b) => [b.date, b])).values()].sort((a, b) => a.date.localeCompare(b.date))
  return { ...newer, active: local.active, timer: local.timer, settings: local.settings, sync: local.sync, sessions, body }
}
