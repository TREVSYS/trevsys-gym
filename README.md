# GymFlow · TREVSYS

PWA mobile-first, dark mode, para acompanhamento de treinos de musculação na estação **MBX Press PRO 100 kg**. Funciona 100% offline (local-first em `localStorage`).

## Rodar

```bash
npm install
npm run dev            # desenvolvimento
npm run build          # PWA em dist/ (com service worker e manifest)
npm run build:single   # um único index.html em dist-single/ (prévia)
```

## Estrutura

| Pasta | Conteúdo |
|---|---|
| `src/lib/catalog.ts` | Catálogo: Treinos A/B/C na estação MBX, aparelhos de academia e peso livre, padrões de movimento para sugestão de troca, busca sem acentos |
| `src/lib/phases.ts` | 4 fases de 12 sessões, incrementos de 5 kg, teto de 100 kg |
| `src/lib/store.ts` | Estado local-first, execução do treino, PRs, transição de fase, cronômetro, ajustes, backup |
| `src/lib/coach.ts` | Schema Zod estrito do Coach, contexto enviado, coach offline por regras e provedor remoto (LLM) |
| `src/lib/sync.ts` | Interface `SyncAdapter` + adaptador REST genérico e merge (pull → merge → push) |
| `src/lib/audio.ts` | Beep sintetizado via Web Audio, agendado no relógio de áudio |
| `src/routes/*` | Início, Treinos, Coach, Histórico, Perfil |

## Regras de progressão

- Adaptação (3×12-15, 60s) → Hipertrofia 1 (3-4×10-12, 75s, +10%) → Hipertrofia 2 (4×8-10, 90s, +10%) → Força (4-5×5-6, 120s, +15%).
- Multiarticulares recebem o número maior de séries da faixa.
- A cada 12 sessões a fase avança; após Força começa um novo ciclo com deload de 10%.
- Cargas na estação MBX sempre múltiplas de 5 kg, máximo 100 kg.

## Nuvem (Supabase) e Coach IA (Claude)

O app continua 100% offline sem configuração. Para ligar a nuvem e o Coach IA:

1. Crie um projeto em [supabase.com](https://supabase.com) e instale a [Supabase CLI](https://supabase.com/docs/guides/cli).
2. No terminal, dentro do repositório:
   ```bash
   supabase login
   supabase link --project-ref SEU_PROJECT_REF
   supabase db push                                   # cria a tabela user_state com RLS
   supabase secrets set ANTHROPIC_API_KEY=sk-ant-...  # chave em platform.claude.com
   supabase functions deploy coach                    # publica o Coach IA
   ```
3. Copie `.env.example` para `.env` e preencha `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` (Project Settings → API).
4. `npm run build` e publique a pasta `dist/` (veja "Publicar na Vercel" abaixo).

Como funciona:

- **Sincronização:** cada usuário tem uma linha em `public.user_state` (snapshot JSON). RLS garante que só o dono lê e grava. O app baixa o estado da nuvem, mescla com o local (sessões e medidas são unidas por id/data, o resto vale o mais recente) e envia o resultado. Roda 4 s após cada alteração quando há login, e ao voltar a conexão.
- **Coach IA:** `supabase/functions/coach` chama `claude-opus-5-5` com saída estruturada em JSON Schema, valida de novo com Zod e descarta ações com ids desconhecidos ou cargas acima de 100 kg. Só usuários logados podem chamar. Está ligado o fallback do servidor da Anthropic (`fallbacks: "default"`): se o modelo recusar um pedido, outro modelo responde. Sem internet, o coach offline por regras responde.

## Publicar na Vercel

O `vercel.json` já define build, pasta e cabeçalhos de cache do service worker. As rotas usam `#/`, então não precisam de reescrita no servidor.

1. Entre em [vercel.com](https://vercel.com) com a conta do GitHub e clique em **Add New → Project**.
2. Importe `TREVSYS/trevsys-gym` (autorize o acesso ao repositório se pedir).
3. Em **Environment Variables**, adicione `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`. Sem elas o app sobe no modo offline.
4. Clique em **Deploy**. Cada push no `main` publica de novo; cada PR ganha um link de prévia.
5. No celular, abra o endereço e use **Adicionar à tela inicial** para instalar o app.
6. No Supabase, em **Authentication → URL Configuration**, coloque o endereço da Vercel em **Site URL** (para os links de confirmação de e-mail).

## Outras integrações

**Endpoint próprio do Coach / REST:** sem Supabase configurado, Perfil → Integrações aceita um endpoint de coach (`POST { context }` → JSON no `CoachResultSchema`) e um servidor REST (`POST /login`, `GET/PUT /state`).

**TanStack Start:** o app usa TanStack Router (a base de roteamento do Start). O Coach já roda numa função do Supabase, então o Start só é necessário se quiser renderização no servidor.
