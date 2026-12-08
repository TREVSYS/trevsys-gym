// GymFlow Coach IA: Supabase Edge Function (Deno) that asks Claude for plan adjustments.
// Secrets: ANTHROPIC_API_KEY (supabase secrets set ANTHROPIC_API_KEY=...).
// SUPABASE_URL and SUPABASE_ANON_KEY are injected by Supabase automatically.
import Anthropic from 'npm:@anthropic-ai/sdk'
import { createClient } from 'npm:@supabase/supabase-js@2'
import { z } from 'npm:zod@4'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

// Structured-output schema: every field required, "no change" expressed as null.
const nullable = (t: string) => ({ anyOf: [{ type: t }, { type: 'null' }] })
const OUTPUT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['summary', 'actions', 'alerts'],
  properties: {
    summary: { type: 'string', description: 'Raciocínio técnico resumido, em português do Brasil.' },
    alerts: { type: 'array', items: { type: 'string' }, description: 'Alertas médicos/preventivos.' },
    actions: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['workoutId', 'originalExerciseId', 'sets', 'reps', 'weightKg', 'restSeconds', 'replacementExerciseId', 'reason'],
        properties: {
          workoutId: { type: 'string', enum: ['A', 'B', 'C'] },
          originalExerciseId: { type: 'string' },
          sets: nullable('integer'),
          reps: nullable('string'),
          weightKg: nullable('number'),
          restSeconds: nullable('integer'),
          replacementExerciseId: nullable('string'),
          reason: { type: 'string' },
        },
      },
    },
  },
}

// Server-side validation of what the model returned (limits the schema can't express).
const Action = z.object({
  workoutId: z.enum(['A', 'B', 'C']),
  originalExerciseId: z.string(),
  sets: z.number().int().min(1).max(8).nullable(),
  reps: z.string().regex(/^\d{1,2}(-\d{1,2})?$/).nullable(),
  weightKg: z.number().min(0).max(100).nullable(),
  restSeconds: z.number().int().min(15).max(300).nullable(),
  replacementExerciseId: z.string().nullable(),
  reason: z.string(),
})
const Output = z.object({ summary: z.string(), alerts: z.array(z.string()), actions: z.array(z.unknown()) })

const SYSTEM = `Você é o Coach IA do GymFlow, um treinador de musculação experiente.
Recebe o perfil do atleta, a fase atual do plano periodizado, os treinos A/B/C e as últimas cargas.
Regras do equipamento: estação MBX Press PRO, torre de 100 kg com placas de 5 kg. Para exercícios da estação (equipment "mbx"), weightKg deve ser múltiplo de 5 e no máximo 100.
Proponha apenas ajustes que tenham motivo claro: progressão de carga (dupla progressão), adequação ao objetivo, nível e frequência, e proteção de limitações articulares.
Use somente ids que existam: originalExerciseId deve ser um exerciseId presente no treino indicado; replacementExerciseId deve vir do catálogo enviado, preferindo o mesmo "pattern".
Use null nos campos que não mudam. Não repita o valor atual.
Escreva summary, reason e alerts em português do Brasil, de forma direta. Alertas são orientação geral e não substituem avaliação profissional.`

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return json({ error: 'Método não permitido' }, 405)

  // Only signed-in users may spend tokens.
  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
  })
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return json({ error: 'Faça login para usar o Coach IA' }, 401)

  let context: unknown
  try { ({ context } = await req.json()) } catch { return json({ error: 'JSON inválido' }, 400) }
  if (!context || typeof context !== 'object') return json({ error: 'Contexto ausente' }, 400)

  const client = new Anthropic() // reads ANTHROPIC_API_KEY
  try {
    const response = await client.beta.messages.create({
      model: 'claude-opus-5-5',
      max_tokens: 16000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'medium', format: { type: 'json_schema', schema: OUTPUT_SCHEMA } },
      system: SYSTEM,
      messages: [{ role: 'user', content: `Contexto do atleta (JSON):\n${JSON.stringify(context)}` }],
    })
    if (response.stop_reason === 'refusal') return json({ error: 'O coach não pôde responder a este pedido' }, 422)
    if (response.stop_reason === 'max_tokens') return json({ error: 'Resposta do coach incompleta' }, 502)
    const text = response.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('')
    const out = Output.parse(JSON.parse(text))
    const actions = out.actions.flatMap((raw, i) => {
      const a = Action.safeParse(raw)
      if (!a.success) return []
      const clean = Object.fromEntries(Object.entries(a.data).filter(([, v]) => v !== null))
      return [{ id: `ai-${i}-${a.data.workoutId}-${a.data.originalExerciseId}`, ...clean }]
    })
    return json({ summary: out.summary, alerts: out.alerts, actions })
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return json({ error: 'Limite de uso do Coach IA atingido, tente em instantes' }, 429)
    if (e instanceof Anthropic.AuthenticationError) return json({ error: 'Chave da Anthropic inválida no servidor' }, 500)
    if (e instanceof Anthropic.APIError) return json({ error: `Erro da API (${e.status})` }, 502)
    if (e instanceof z.ZodError || e instanceof SyntaxError) return json({ error: 'Resposta do coach fora do formato' }, 502)
    return json({ error: 'Erro inesperado no coach' }, 500)
  }
})
