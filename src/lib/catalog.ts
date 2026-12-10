import type { Equipment, Exercise, MuscleGroup, WorkoutId } from './types'

type Def = Omit<Exercise, 'compound'> & { compound?: boolean }
const ex = (d: Def): Exercise => ({ compound: false, ...d })

export const EXERCISES: Exercise[] = [
  // ───────── Treino A: Costas, Bíceps e Trapézio (Estação MBX) ─────────
  ex({ id: 'mbx-puxada-frente', name: 'Puxada Alta Frente', group: 'costas', equipment: 'mbx', pattern: 'puxada-vertical', compound: true, defaultWeightKg: 40,
    primary: ['Latíssimo do dorso'], secondary: ['Bíceps', 'Romboides', 'Redondo maior'],
    tips: ['Pegada um pouco mais larga que os ombros', 'Puxe a barra até a parte alta do peito', 'Inicie o movimento descendo as escápulas'],
    errors: ['Jogar o tronco para trás para roubar carga', 'Puxar atrás da nuca', 'Subir sem controle'],
    posture: 'Mantenha o peito aberto e a lombar neutra; não balance o tronco.' }),
  ex({ id: 'mbx-remada-baixa', name: 'Remada Baixa no Cabo', group: 'costas', equipment: 'mbx', pattern: 'remada-horizontal', compound: true, defaultWeightKg: 35,
    primary: ['Dorsal', 'Romboides'], secondary: ['Trapézio médio', 'Bíceps', 'Deltoide posterior'],
    tips: ['Leve o pegador até o umbigo', 'Segure 1 s com as escápulas juntas', 'Joelhos levemente flexionados'],
    errors: ['Arredondar a lombar ao estender os braços', 'Usar impulso do tronco'],
    posture: 'Coluna neutra o tempo todo: o tronco quase não se move.' }),
  ex({ id: 'mbx-face-pull', name: 'Face Pull no Cabo', group: 'ombros', equipment: 'mbx', pattern: 'abducao-horizontal', defaultWeightKg: 15,
    primary: ['Deltoide posterior', 'Manguito rotador'], secondary: ['Trapézio médio', 'Romboides'],
    tips: ['Polia na altura dos olhos, com corda', 'Puxe em direção ao rosto abrindo as mãos', 'Termine com rotação externa'],
    errors: ['Carga alta demais', 'Puxar com os bíceps em vez dos ombros'],
    posture: 'Cotovelos altos, na linha dos ombros.' }),
  ex({ id: 'mbx-rosca-polia', name: 'Rosca Bíceps na Polia Baixa', group: 'bracos', equipment: 'mbx', pattern: 'flexao-cotovelo', defaultWeightKg: 20,
    primary: ['Bíceps braquial'], secondary: ['Braquial', 'Braquiorradial'],
    tips: ['Cotovelos fixos ao lado do corpo', 'Desça até quase estender o braço', 'Contraia no topo'],
    errors: ['Balançar o corpo', 'Avançar os cotovelos'] }),
  ex({ id: 'mbx-rosca-martelo-corda', name: 'Rosca Martelo com Corda na Polia', group: 'bracos', equipment: 'mbx', pattern: 'flexao-cotovelo', defaultWeightKg: 20,
    primary: ['Braquial', 'Braquiorradial'], secondary: ['Bíceps braquial'],
    tips: ['Pegada neutra (palmas uma para a outra)', 'Suba até a altura do peito'],
    errors: ['Usar o trapézio para subir', 'Abrir os cotovelos'] }),
  ex({ id: 'mbx-encolhimento', name: 'Encolhimento de Ombros no Cabo', group: 'costas', equipment: 'mbx', pattern: 'elevacao-escapular', defaultWeightKg: 40,
    primary: ['Trapézio superior'], secondary: ['Levantador da escápula'],
    tips: ['Suba os ombros em direção às orelhas', 'Pausa de 1 s no topo'],
    errors: ['Girar os ombros', 'Dobrar os cotovelos'],
    posture: 'Pescoço neutro, sem projetar a cabeça para frente.' }),

  // ───────── Treino B: Pernas, Glúteos e Panturrilhas ─────────
  ex({ id: 'mbx-extensora', name: 'Extensão de Pernas', group: 'pernas', equipment: 'mbx', pattern: 'extensao-joelho', defaultWeightKg: 30,
    primary: ['Quadríceps'], secondary: [],
    tips: ['Eixo do joelho alinhado com o eixo da máquina', 'Segure 1 s em extensão', 'Desça devagar'],
    errors: ['Chutar o peso', 'Tirar o quadril do banco'],
    posture: 'Com condromalácia, limite a amplitude aos últimos 60° e use carga leve.' }),
  ex({ id: 'mbx-flexora-pe', name: 'Flexão de Pernas em Pé', group: 'pernas', equipment: 'mbx', pattern: 'flexao-joelho', defaultWeightKg: 15,
    primary: ['Isquiotibiais'], secondary: ['Panturrilha'],
    tips: ['Unilateral: apoie-se firme na estação', 'Leve o calcanhar ao glúteo'],
    errors: ['Hiperestender a lombar', 'Mover o quadril'] }),
  ex({ id: 'mbx-hack-prensa', name: 'Agachamento Hack Guiado / Prensa de Pernas', group: 'pernas', equipment: 'mbx', pattern: 'agachamento', compound: true, defaultWeightKg: 50,
    primary: ['Quadríceps', 'Glúteo máximo'], secondary: ['Adutores', 'Isquiotibiais'],
    tips: ['Pés na largura dos ombros', 'Desça até 90° ou até onde a lombar fica neutra', 'Empurre pelo meio do pé'],
    errors: ['Joelhos para dentro', 'Tirar o quadril do encosto no fundo'],
    posture: 'Lombar colada no encosto; com dor lombar, reduza a amplitude.' }),
  ex({ id: 'mbx-abducao-polia', name: 'Abdução de Quadril na Polia com Tornozeleira', group: 'pernas', equipment: 'mbx', pattern: 'abducao-quadril', defaultWeightKg: 10,
    primary: ['Glúteo médio'], secondary: ['Glúteo mínimo', 'Tensor da fáscia lata'],
    tips: ['Movimento lateral controlado', 'Tronco estável'],
    errors: ['Inclinar o tronco', 'Girar o pé para fora'] }),
  ex({ id: 'mbx-aducao-polia', name: 'Adução de Quadril na Polia Baixa', group: 'pernas', equipment: 'mbx', pattern: 'aducao-quadril', defaultWeightKg: 10,
    primary: ['Adutores'], secondary: ['Grácil'],
    tips: ['Cruze a perna à frente da perna de apoio', 'Volte devagar'],
    errors: ['Usar impulso'] }),
  ex({ id: 'mbx-panturrilha-pe', name: 'Panturrilha em Pé na Estação', group: 'pernas', equipment: 'mbx', pattern: 'flexao-plantar', defaultWeightKg: 40,
    primary: ['Gastrocnêmio'], secondary: ['Sóleo'],
    tips: ['Amplitude total: alongue embaixo, suba na ponta', 'Pausa de 1 s no topo'],
    errors: ['Movimentos curtos e rápidos', 'Dobrar os joelhos'] }),

  // ───────── Treino C: Peito, Ombros e Tríceps ─────────
  ex({ id: 'mbx-supino-maquina', name: 'Supino Reto na Máquina / Chest Press', group: 'peito', equipment: 'mbx', pattern: 'empurrar-horizontal', compound: true, defaultWeightKg: 35,
    primary: ['Peitoral maior'], secondary: ['Tríceps', 'Deltoide anterior'],
    tips: ['Pegadores na linha do meio do peito', 'Escápulas retraídas', 'Não trave os cotovelos'],
    errors: ['Elevar os ombros', 'Tirar as costas do banco'],
    posture: 'Ombros para baixo e para trás; com lesão no manguito, reduza a amplitude.' }),
  ex({ id: 'mbx-voador', name: 'Voador Peitoral / Peck Deck', group: 'peito', equipment: 'mbx', pattern: 'aducao-horizontal', defaultWeightKg: 25,
    primary: ['Peitoral maior'], secondary: ['Deltoide anterior'],
    tips: ['Cotovelos levemente flexionados', 'Feche contraindo o peito'],
    errors: ['Abrir demais e forçar o ombro'] }),
  ex({ id: 'mbx-desenvolvimento', name: 'Desenvolvimento de Ombros na Máquina', group: 'ombros', equipment: 'mbx', pattern: 'empurrar-vertical', compound: true, defaultWeightKg: 25,
    primary: ['Deltoide anterior', 'Deltoide lateral'], secondary: ['Tríceps', 'Trapézio superior'],
    tips: ['Empurre até quase estender', 'Desça até a altura do queixo'],
    errors: ['Arquear a lombar', 'Descer rápido demais'],
    posture: 'Abdômen firme e costas apoiadas.' }),
  ex({ id: 'mbx-elevacao-lateral', name: 'Elevação Lateral na Polia Baixa', group: 'ombros', equipment: 'mbx', pattern: 'abducao-ombro', defaultWeightKg: 5,
    primary: ['Deltoide lateral'], secondary: ['Trapézio superior'],
    tips: ['Suba até a linha do ombro', 'Cotovelo levemente flexionado'],
    errors: ['Encolher o ombro ao subir', 'Usar impulso'] }),
  ex({ id: 'mbx-triceps-pulley', name: 'Tríceps Pulley com Barra V', group: 'bracos', equipment: 'mbx', pattern: 'extensao-cotovelo', defaultWeightKg: 25,
    primary: ['Tríceps braquial'], secondary: [],
    tips: ['Cotovelos colados ao corpo', 'Estenda totalmente embaixo'],
    errors: ['Inclinar o tronco sobre a barra', 'Abrir os cotovelos'] }),
  ex({ id: 'mbx-triceps-testa', name: 'Tríceps Testa na Polia', group: 'bracos', equipment: 'mbx', pattern: 'extensao-cotovelo-overhead', defaultWeightKg: 20,
    primary: ['Tríceps (cabeça longa)'], secondary: [],
    tips: ['Cotovelos apontando para cima e fixos', 'Alongue bem atrás da cabeça'],
    errors: ['Abrir os cotovelos', 'Mover os ombros'] }),

  // ───────── Aparelhos de academia ─────────
  ex({ id: 'gym-extensora', name: 'Cadeira Extensora Tradicional', group: 'pernas', equipment: 'academia', pattern: 'extensao-joelho', defaultWeightKg: 35,
    primary: ['Quadríceps'], secondary: [], tips: ['Ajuste o encosto para o joelho ficar no eixo', 'Segure 1 s no topo'], errors: ['Chutar o peso'] }),
  ex({ id: 'gym-flexora', name: 'Cadeira Flexora', group: 'pernas', equipment: 'academia', pattern: 'flexao-joelho', defaultWeightKg: 30,
    primary: ['Isquiotibiais'], secondary: ['Panturrilha'], tips: ['Trave a coxa no apoio'], errors: ['Levantar o quadril'] }),
  ex({ id: 'gym-abdutora', name: 'Cadeira Abdutora Tradicional', group: 'pernas', equipment: 'academia', pattern: 'abducao-quadril', defaultWeightKg: 40,
    primary: ['Glúteo médio'], secondary: ['Glúteo mínimo'], tips: ['Tronco levemente inclinado à frente para mais glúteo'], errors: ['Soltar o peso na volta'] }),
  ex({ id: 'gym-adutora', name: 'Cadeira Adutora', group: 'pernas', equipment: 'academia', pattern: 'aducao-quadril', defaultWeightKg: 40,
    primary: ['Adutores'], secondary: [], tips: ['Controle a abertura'], errors: ['Amplitude excessiva'] }),
  ex({ id: 'gym-leg-press', name: 'Leg Press 45°', group: 'pernas', equipment: 'academia', pattern: 'agachamento', compound: true, defaultWeightKg: 80,
    primary: ['Quadríceps', 'Glúteo máximo'], secondary: ['Isquiotibiais'], tips: ['Pés no meio da plataforma', 'Não trave os joelhos'], errors: ['Tirar o quadril do banco'],
    posture: 'Lombar apoiada; desça só até onde o quadril não sai do encosto.' }),
  ex({ id: 'gym-panturrilha-sentada', name: 'Panturrilha Sentada (Máquina)', group: 'pernas', equipment: 'academia', pattern: 'flexao-plantar', defaultWeightKg: 30,
    primary: ['Sóleo'], secondary: ['Gastrocnêmio'], tips: ['Amplitude completa'], errors: ['Quicar embaixo'] }),
  ex({ id: 'gym-remada-articulada', name: 'Remada Sentada Articulada / Máquina', group: 'costas', equipment: 'academia', pattern: 'remada-horizontal', compound: true, defaultWeightKg: 40,
    primary: ['Dorsal', 'Romboides'], secondary: ['Bíceps', 'Deltoide posterior'], tips: ['Peito apoiado no suporte', 'Junte as escápulas'], errors: ['Tirar o peito do apoio'] }),
  ex({ id: 'gym-puxada-maquina', name: 'Puxada Articulada (Máquina)', group: 'costas', equipment: 'academia', pattern: 'puxada-vertical', compound: true, defaultWeightKg: 45,
    primary: ['Latíssimo do dorso'], secondary: ['Bíceps'], tips: ['Cotovelos descem rente ao corpo'], errors: ['Encolher os ombros'] }),
  ex({ id: 'gym-desenvolvimento-maquina', name: 'Desenvolvimento de Ombros em Máquina', group: 'ombros', equipment: 'academia', pattern: 'empurrar-vertical', compound: true, defaultWeightKg: 30,
    primary: ['Deltoide anterior', 'Deltoide lateral'], secondary: ['Tríceps'], tips: ['Banco ajustado com pegadores na altura dos ombros'], errors: ['Arquear a lombar'] }),
  ex({ id: 'gym-elevacao-lateral-maquina', name: 'Elevação Lateral na Máquina', group: 'ombros', equipment: 'academia', pattern: 'abducao-ombro', defaultWeightKg: 20,
    primary: ['Deltoide lateral'], secondary: [], tips: ['Empurre com os cotovelos'], errors: ['Subir acima da linha do ombro'] }),
  ex({ id: 'gym-crucifixo-inverso', name: 'Crucifixo Inverso (Peck Deck)', group: 'ombros', equipment: 'academia', pattern: 'abducao-horizontal', defaultWeightKg: 20,
    primary: ['Deltoide posterior'], secondary: ['Romboides'], tips: ['Braços quase estendidos'], errors: ['Usar o trapézio'] }),
  ex({ id: 'gym-chest-press', name: 'Supino Máquina Convergente', group: 'peito', equipment: 'academia', pattern: 'empurrar-horizontal', compound: true, defaultWeightKg: 40,
    primary: ['Peitoral maior'], secondary: ['Tríceps', 'Deltoide anterior'], tips: ['Escápulas retraídas'], errors: ['Elevar os ombros'] }),
  ex({ id: 'gym-peck-deck', name: 'Peck Deck Tradicional', group: 'peito', equipment: 'academia', pattern: 'aducao-horizontal', defaultWeightKg: 35,
    primary: ['Peitoral maior'], secondary: ['Deltoide anterior'], tips: ['Feche contraindo o peito'], errors: ['Abrir demais'] }),
  ex({ id: 'gym-rosca-maquina', name: 'Rosca Bíceps Máquina', group: 'bracos', equipment: 'academia', pattern: 'flexao-cotovelo', defaultWeightKg: 25,
    primary: ['Bíceps braquial'], secondary: ['Braquial'], tips: ['Axila encostada no apoio'], errors: ['Tirar o cotovelo do apoio'] }),
  ex({ id: 'gym-triceps-maquina', name: 'Tríceps Máquina', group: 'bracos', equipment: 'academia', pattern: 'extensao-cotovelo', defaultWeightKg: 30,
    primary: ['Tríceps braquial'], secondary: [], tips: ['Cotovelos fixos'], errors: ['Abrir os cotovelos'] }),
  ex({ id: 'gym-triceps-mergulho', name: 'Tríceps Mergulho (Máquina)', group: 'bracos', equipment: 'academia', pattern: 'extensao-cotovelo', compound: true, defaultWeightKg: 40,
    primary: ['Tríceps braquial'], secondary: ['Peitoral inferior', 'Deltoide anterior'], tips: ['Tronco ereto para focar o tríceps'], errors: ['Descer demais forçando o ombro'],
    posture: 'Evite com lesão no manguito rotador.' }),
  ex({ id: 'gym-encolhimento-maquina', name: 'Encolhimento na Máquina / Smith', group: 'costas', equipment: 'academia', pattern: 'elevacao-escapular', defaultWeightKg: 50,
    primary: ['Trapézio superior'], secondary: [], tips: ['Pausa no topo'], errors: ['Girar os ombros'] }),

  // ───────── Peso livre ─────────
  ex({ id: 'free-remada-halter', name: 'Remada Unilateral com Halter', group: 'costas', equipment: 'livre', pattern: 'remada-horizontal', compound: true, defaultWeightKg: 16,
    primary: ['Dorsal'], secondary: ['Romboides', 'Bíceps'], tips: ['Apoie joelho e mão no banco', 'Puxe o cotovelo em direção ao quadril'], errors: ['Girar o tronco'],
    posture: 'Coluna neutra e paralela ao chão.' }),
  ex({ id: 'free-barra-fixa', name: 'Barra Fixa (Graviton se necessário)', group: 'costas', equipment: 'livre', pattern: 'puxada-vertical', compound: true, defaultWeightKg: 0,
    primary: ['Latíssimo do dorso'], secondary: ['Bíceps'], tips: ['Desça até estender os braços'], errors: ['Kipping'] }),
  ex({ id: 'free-rosca-direta', name: 'Rosca Direta com Halteres', group: 'bracos', equipment: 'livre', pattern: 'flexao-cotovelo', defaultWeightKg: 10,
    primary: ['Bíceps braquial'], secondary: ['Braquial'], tips: ['Supinação durante a subida'], errors: ['Balançar o corpo'] }),
  ex({ id: 'free-rosca-martelo', name: 'Rosca Martelo com Halteres', group: 'bracos', equipment: 'livre', pattern: 'flexao-cotovelo', defaultWeightKg: 10,
    primary: ['Braquial', 'Braquiorradial'], secondary: ['Bíceps'], tips: ['Pegada neutra'], errors: ['Abrir os cotovelos'] }),
  ex({ id: 'free-encolhimento-halter', name: 'Encolhimento com Halteres', group: 'costas', equipment: 'livre', pattern: 'elevacao-escapular', defaultWeightKg: 20,
    primary: ['Trapézio superior'], secondary: [], tips: ['Pausa no topo'], errors: ['Girar os ombros'] }),
  ex({ id: 'free-agachamento-goblet', name: 'Agachamento Goblet', group: 'pernas', equipment: 'livre', pattern: 'agachamento', compound: true, defaultWeightKg: 16,
    primary: ['Quadríceps', 'Glúteo máximo'], secondary: ['Core'], tips: ['Halter junto ao peito', 'Joelhos acompanham a ponta dos pés'], errors: ['Calcanhar sair do chão'] }),
  ex({ id: 'free-stiff', name: 'Stiff com Halteres', group: 'pernas', equipment: 'livre', pattern: 'flexao-joelho', compound: true, defaultWeightKg: 16,
    primary: ['Isquiotibiais', 'Glúteo máximo'], secondary: ['Eretores da espinha'], tips: ['Quadril para trás, halteres rentes à perna'], errors: ['Arredondar a lombar'],
    posture: 'Evite com dor lombar aguda.' }),
  ex({ id: 'free-supino-halter', name: 'Supino Reto com Halteres', group: 'peito', equipment: 'livre', pattern: 'empurrar-horizontal', compound: true, defaultWeightKg: 16,
    primary: ['Peitoral maior'], secondary: ['Tríceps', 'Deltoide anterior'], tips: ['Desça até a linha do peito'], errors: ['Bater os halteres no topo'] }),
  ex({ id: 'free-crucifixo', name: 'Crucifixo com Halteres', group: 'peito', equipment: 'livre', pattern: 'aducao-horizontal', defaultWeightKg: 10,
    primary: ['Peitoral maior'], secondary: [], tips: ['Arco amplo e controlado'], errors: ['Descer demais'] }),
  ex({ id: 'free-desenvolvimento-halter', name: 'Desenvolvimento com Halteres', group: 'ombros', equipment: 'livre', pattern: 'empurrar-vertical', compound: true, defaultWeightKg: 12,
    primary: ['Deltoide anterior', 'Deltoide lateral'], secondary: ['Tríceps'], tips: ['Sentado com encosto'], errors: ['Arquear a lombar'] }),
  ex({ id: 'free-elevacao-lateral', name: 'Elevação Lateral com Halteres', group: 'ombros', equipment: 'livre', pattern: 'abducao-ombro', defaultWeightKg: 6,
    primary: ['Deltoide lateral'], secondary: [], tips: ['Leve inclinação à frente'], errors: ['Encolher os ombros'] }),
  ex({ id: 'free-triceps-frances', name: 'Tríceps Francês com Halter', group: 'bracos', equipment: 'livre', pattern: 'extensao-cotovelo-overhead', defaultWeightKg: 12,
    primary: ['Tríceps (cabeça longa)'], secondary: [], tips: ['Cotovelos apontando para cima'], errors: ['Abrir os cotovelos'] }),
  ex({ id: 'free-panturrilha-unilateral', name: 'Panturrilha Unilateral no Degrau', group: 'pernas', equipment: 'livre', pattern: 'flexao-plantar', defaultWeightKg: 10,
    primary: ['Gastrocnêmio'], secondary: ['Sóleo'], tips: ['Amplitude completa no degrau'], errors: ['Quicar'] }),
]

export const EXERCISE_BY_ID: Record<string, Exercise> = Object.fromEntries(EXERCISES.map((e) => [e.id, e]))

export function getExercise(id: string): Exercise {
  return EXERCISE_BY_ID[id] ?? EXERCISES[0]
}

export const GROUP_LABEL: Record<MuscleGroup, string> = {
  costas: 'Costas', peito: 'Peito', pernas: 'Pernas', ombros: 'Ombros', bracos: 'Braços',
}
export const EQUIPMENT_LABEL: Record<Equipment, string> = {
  mbx: 'Estação MBX', academia: 'Aparelho de Academia', livre: 'Peso Livre',
}

export const DEFAULT_WORKOUTS: Record<WorkoutId, { name: string; focus: string; exerciseIds: string[] }> = {
  A: { name: 'Treino A', focus: 'Costas, Bíceps e Trapézio', exerciseIds: ['mbx-puxada-frente', 'mbx-remada-baixa', 'mbx-face-pull', 'mbx-rosca-polia', 'mbx-rosca-martelo-corda', 'mbx-encolhimento'] },
  B: { name: 'Treino B', focus: 'Pernas, Glúteos e Panturrilhas', exerciseIds: ['mbx-extensora', 'mbx-flexora-pe', 'mbx-hack-prensa', 'mbx-abducao-polia', 'mbx-aducao-polia', 'mbx-panturrilha-pe'] },
  C: { name: 'Treino C', focus: 'Peito, Ombros e Tríceps', exerciseIds: ['mbx-supino-maquina', 'mbx-voador', 'mbx-desenvolvimento', 'mbx-elevacao-lateral', 'mbx-triceps-pulley', 'mbx-triceps-testa'] },
}

/** Accent- and case-insensitive normalisation for search. */
export function normalize(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
}

export function searchExercises(q: string, group?: MuscleGroup | '', equipment?: Equipment | ''): Exercise[] {
  const nq = normalize(q)
  return EXERCISES.filter((e) =>
    (!group || e.group === group) &&
    (!equipment || e.equipment === equipment) &&
    (!nq || normalize(`${e.name} ${e.primary.join(' ')} ${e.secondary.join(' ')}`).includes(nq)),
  )
}

/** Biomechanically similar exercises: same movement pattern first, then same group. */
export function similarExercises(id: string, limit = 6): Exercise[] {
  const base = getExercise(id)
  const same = EXERCISES.filter((e) => e.id !== id && e.pattern === base.pattern)
  const near = EXERCISES.filter((e) => e.id !== id && e.pattern !== base.pattern && e.group === base.group && e.compound === base.compound)
  return [...same, ...near].slice(0, limit)
}

// ───────── Demonstration videos ─────────
/** Search terms for the YouTube demonstration of an exercise: the main name plus "execução correta". */
export function videoQuery(e: Exercise): string {
  const main = e.name.split(' / ')[0].replace(/\s*\(.*?\)\s*/g, ' ').replace(/ na Estação| com Tornozeleira/g, '').trim()
  return `${main} como fazer execução correta`
}
export const videoSearchUrl = (e: Exercise) => `https://www.youtube.com/results?search_query=${encodeURIComponent(videoQuery(e))}`

/** Extracts the 11-char video id from any YouTube link (watch, youtu.be, shorts, embed) or a bare id. */
export function parseYoutubeId(input: string): string | null {
  const t = input.trim()
  if (/^[\w-]{11}$/.test(t)) return t
  const m = t.match(/(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/|v\/)|youtu\.be\/)([\w-]{11})/)
  return m ? m[1] : null
}
