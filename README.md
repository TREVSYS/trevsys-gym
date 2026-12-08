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

## Pontos de integração pendentes

**Coach IA (LLM):** configure em Perfil → Integrações um endpoint que receba `POST { context }` (ver `CoachContext`) e responda JSON validado por `CoachResultSchema`. A resposta é validada e ações com ids desconhecidos são descartadas. Sem endpoint ou sem internet, o coach offline por regras responde.

**Nuvem:** implemente `SyncAdapter` para o backend escolhido (Supabase, Firebase etc.) ou use o adaptador REST (`POST /login`, `GET/PUT /state`).

**TanStack Start:** o app usa TanStack Router (a base de roteamento do Start). Ao escolher o backend, basta adicionar `@tanstack/react-start` e mover o coach para uma server function.
