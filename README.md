# Home Workout · TREVSYS

_Antes chamado GymFlow._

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
| `src/lib/phases.ts` | 4 fases de 12 sessões, conversão kg → blocos da estação MBX, teto de 100 kg |
| `src/lib/store.ts` | Estado local-first, execução do treino, PRs, transição de fase, cronômetro, ajustes, backup |
| `src/lib/sync.ts` | Interface `SyncAdapter` + adaptador REST genérico e merge (pull → merge → push) |
| `src/lib/audio.ts` | Beep sintetizado via Web Audio, agendado no relógio de áudio |
| `src/lib/supabase.ts` | Login e sincronização com o Supabase |
| `src/routes/*` | Início, Treinos, Histórico, Perfil |

## Regras de progressão

- Adaptação (3×12-15, 60s) → Hipertrofia 1 (3-4×10-12, 75s, +10%) → Hipertrofia 2 (4×8-10, 90s, +10%) → Força (4-5×5-6, 120s, +15%).
- Multiarticulares recebem o número maior de séries da faixa.
- A cada 12 sessões a fase avança; após Força começa um novo ciclo com deload de 10%.
- Cargas da estação MBX em kg exato (máximo 100 kg); o app mostra quantos blocos colocar (bloco de 4 kg por padrão, ajustável no Perfil).

## Nuvem (Supabase)

O app continua 100% offline sem configuração. A URL e a chave pública do projeto ficam em `.env.production` (a chave publicável pode ir no app; quem protege os dados é o RLS).

Configuração do projeto, toda pelo painel do Supabase:

1. **SQL Editor → New query:** cole os arquivos de `supabase/migrations/` em ordem e clique em **Run**. Criam a tabela `user_state` com RLS e dão acesso a ela aos usuários logados. Se o editor recusar com "Only singular query allowed", rode um comando (terminado em `;`) por vez.
2. **Authentication → URL Configuration:** coloque o endereço do app (ex.: `https://trevsys-gym.vercel.app`) em **Site URL**, para os links de confirmação de e-mail.

Como funciona: cada usuário tem uma linha em `public.user_state` (snapshot JSON) e só o dono lê e grava. O app baixa o estado da nuvem, mescla com o local (sessões e medidas são unidas por id/data, o resto vale o mais recente) e envia o resultado. Roda 4 s após cada alteração quando há login, e ao voltar a conexão.

## Publicar na Vercel

O `vercel.json` já define build, pasta e cabeçalhos de cache do service worker. As rotas usam `#/`, então não precisam de reescrita no servidor.

1. Entre em [vercel.com](https://vercel.com) com a conta do GitHub e clique em **Add New → Project**.
2. Importe `TREVSYS/trevsys-gym` (autorize o acesso ao repositório se pedir).
3. Clique em **Deploy**. Cada push no `main` publica de novo; cada PR ganha um link de prévia.
4. No celular, abra o endereço e use **Adicionar à tela inicial** para instalar o app.

## Outras integrações

**Servidor REST próprio:** sem Supabase configurado, Perfil → Integrações aceita um servidor REST (`POST /login`, `GET/PUT /state`).
