import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { SyncAdapter } from './sync'
import type { AppState } from './types'

// Configured at build time: VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (see .env.example).
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/**
 * Supabase e-mail links (sign-up confirmation, magic link, recovery) come back as
 * `#access_token=...&refresh_token=...` or `#error=...`, or as `?code=...` with PKCE.
 * The app routes on the hash (`#/perfil`), so these must be taken out of the URL
 * before the router reads it, which is why this runs at import time, ahead of the router.
 */
type AuthRedirect =
  | { kind: 'tokens'; access_token: string; refresh_token: string; type: string | null }
  | { kind: 'code'; code: string }
  | { kind: 'error'; message: string }

function takeAuthRedirect(): AuthRedirect | null {
  if (typeof window === 'undefined') return null
  const hash = new URLSearchParams(window.location.hash.replace(/^#\/?/, ''))
  const query = new URLSearchParams(window.location.search)
  let found: AuthRedirect | null = null
  if (hash.get('access_token') && hash.get('refresh_token')) {
    found = { kind: 'tokens', access_token: hash.get('access_token')!, refresh_token: hash.get('refresh_token')!, type: hash.get('type') }
  } else if (hash.get('error') || hash.get('error_description')) {
    found = { kind: 'error', message: hash.get('error_description') ?? hash.get('error') ?? 'Link inválido' }
  } else if (query.get('code')) {
    found = { kind: 'code', code: query.get('code')! }
  } else if (query.get('error_description')) {
    found = { kind: 'error', message: query.get('error_description')! }
  }
  if (found) window.history.replaceState(null, '', `${window.location.pathname}#/perfil`)
  return found
}

const authRedirect = takeAuthRedirect()

export const supabase: SupabaseClient | null = url && anon
  ? createClient(url, anon, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } })
  : null

/** Message for the Profile screen after arriving from an e-mail link (null when there is nothing to say). */
export let authNotice: { tone: 'ok' | 'error'; text: string } | null = null

if (authRedirect) {
  if (authRedirect.kind === 'error') {
    authNotice = { tone: 'error', text: /expired|invalid/i.test(authRedirect.message) ? 'Este link expirou ou já foi usado. Entre com e-mail e senha.' : authRedirect.message.replace(/\+/g, ' ') }
  } else if (supabase) {
    authNotice = { tone: 'ok', text: 'E-mail confirmado. Entrando…' }
    const done = authRedirect.kind === 'tokens'
      ? supabase.auth.setSession({ access_token: authRedirect.access_token, refresh_token: authRedirect.refresh_token })
      : supabase.auth.exchangeCodeForSession(authRedirect.code)
    void done.then(({ error }) => {
      authNotice = error
        ? { tone: 'error', text: 'Seu e-mail foi confirmado, mas o login automático falhou. Entre com e-mail e senha.' }
        : { tone: 'ok', text: 'E-mail confirmado. Você está conectado e seus treinos vão para a nuvem.' }
      window.dispatchEvent(new Event('gymflow:auth-notice'))
    })
  }
}

/** Turns low-level errors into messages a user can act on. */
function friendly(msg: string): string {
  if (/failed to fetch|networkerror|load failed/i.test(msg)) return 'Sem conexão com a nuvem. Seus dados continuam salvos neste aparelho.'
  if (msg === 'Invalid login credentials') return 'E-mail ou senha incorretos'
  if (/already registered/i.test(msg)) return 'Este e-mail já tem conta. Use Entrar.'
  return msg
}

export async function supabaseUserEmail(): Promise<string | null> {
  if (!supabase) return null
  const { data } = await supabase.auth.getSession()
  return data.session?.user.email ?? null
}

export async function signUp(email: string, password: string): Promise<string> {
  if (!supabase) throw new Error('Nuvem não configurada')
  const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${window.location.origin}/` } })
  if (error) throw new Error(friendly(error.message))
  if (!data.session) throw new Error('Conta criada. Confirme o e-mail recebido e depois entre.')
  return data.user?.email ?? email
}

export function supabaseSync(client: SupabaseClient): SyncAdapter {
  return {
    id: 'supabase',
    label: 'Supabase',
    async currentUser() {
      const { data } = await client.auth.getSession()
      return data.session?.user.email ?? null
    },
    async signIn(email, password) {
      const { data, error } = await client.auth.signInWithPassword({ email, password })
      if (error) throw new Error(friendly(error.message))
      return data.user.email ?? email
    },
    async signOut() { await client.auth.signOut() },
    async push(snapshot) {
      const { data: u } = await client.auth.getUser()
      if (!u.user) throw new Error('Sessão expirada, entre de novo')
      const { error } = await client.from('user_state').upsert({ user_id: u.user.id, state: snapshot, updated_at: new Date().toISOString() })
      if (error) throw new Error(friendly(`Envio falhou: ${error.message}`))
    },
    async pull() {
      const { data, error } = await client.from('user_state').select('state').maybeSingle()
      if (error) throw new Error(friendly(`Download falhou: ${error.message}`))
      return (data?.state as AppState | undefined) ?? null
    },
  }
}
