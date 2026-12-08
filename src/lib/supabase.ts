import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { CoachResultSchema, type CoachProvider } from './coach'
import type { SyncAdapter } from './sync'
import type { AppState } from './types'

// Configured at build time: VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (see .env.example).
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const supabase: SupabaseClient | null = url && anon ? createClient(url, anon, { auth: { persistSession: true, autoRefreshToken: true } }) : null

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
  const { data, error } = await supabase.auth.signUp({ email, password })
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

/** Coach IA backed by the `coach` Edge Function (Claude). Requires a signed-in user. */
export function supabaseCoach(client: SupabaseClient): CoachProvider {
  return {
    id: 'claude',
    label: 'Coach IA (Claude)',
    async recommend(ctx) {
      const { data, error } = await client.functions.invoke('coach', { body: { context: ctx } })
      if (error) {
        let msg = error.message
        try { const body = await (error as { context?: Response }).context?.json(); if (body?.error) msg = body.error } catch { /* keep default */ }
        throw new Error(msg)
      }
      return CoachResultSchema.parse(data)
    },
  }
}
