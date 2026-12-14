/**
 * Curated real demonstration videos (YouTube ids) for each catalog exercise,
 * picked from Brazilian fitness channels by title ("como fazer", "execução correta").
 *
 * These could not be played back while being chosen, so any of them may turn out
 * to be unavailable or not allow embedding. That is fine: the player detects it
 * and falls back to the animation (see ExerciseMedia). A video the user pins
 * (state.videos) always takes precedence over this list.
 */
export const CURATED_VIDEOS: Record<string, string> = {
  // MBX multi-station
  'mbx-puxada-frente': 'BOW9my4J_ek',
  'mbx-remada-baixa': 'mUgFn3aMAP4',
  'mbx-face-pull': 'p4U6b1wwhww',
  'mbx-rosca-polia': 'ELxHnN8Q5fw',
  'mbx-rosca-martelo-corda': 'RI9FftkN2_s',
  'mbx-encolhimento': 'mkEH5jD_j08',
  'mbx-extensora': 'RHgqvYAed_8',
  'mbx-flexora-pe': '6EyhGP485Ho',
  'mbx-hack-prensa': 'Whp712OHPl8',
  'mbx-abducao-polia': 'r_-tKXR2AIA',
  'mbx-aducao-polia': 'BS4jPGOqZ8M',
  'mbx-panturrilha-pe': 'opT3f__p12U',
  'mbx-supino-maquina': 'KlhflSA6624',
  'mbx-voador': 'zEcIgGm7fxU',
  'mbx-desenvolvimento': 'iAdTW8J2ZDk',
  'mbx-elevacao-lateral': 'ngk4YrK5fgk',
  'mbx-triceps-pulley': 'k4Rl9WksA5o',
  'mbx-triceps-testa': '53zM4xL0K1Y',
  // Gym machines
  'gym-extensora': 'mruTNzILY3U',
  'gym-flexora': 'CHsaztLSSrc',
  'gym-abdutora': 'gPDntkB838U',
  'gym-adutora': 'FvWoJW4qZQ0',
  'gym-leg-press': 'itJDw9I1qu4',
  'gym-panturrilha-sentada': 'N2iMP0q_nO0',
  'gym-remada-articulada': 'NHoOrhLr9mc',
  'gym-puxada-maquina': '0RfGSyuAOEE',
  'gym-desenvolvimento-maquina': 'cAwjHUklmig',
  'gym-elevacao-lateral-maquina': '5rOBZhdKmoM',
  'gym-crucifixo-inverso': 'DiBL11daWPc',
  'gym-chest-press': 'np22BPdFZj0',
  'gym-peck-deck': 'vpHr5eIvEUE',
  'gym-rosca-maquina': 'JWRoHF7I2NQ',
  'gym-triceps-maquina': '1ktSkNgDzPY',
  'gym-triceps-mergulho': 'R3Z1oduvWYM',
  'gym-encolhimento-maquina': 'rwnv5w16sh0',
  // Free weights
  'free-remada-halter': 'VoGNKTI5wG8',
  'free-barra-fixa': 'yoGQNEHGlak',
  'free-rosca-direta': 'c__3LAiXYOk',
  'free-rosca-martelo': '1-xCKLVxqqg',
  'free-encolhimento-halter': 'rqtfxLLuxn4',
  'free-agachamento-goblet': 'ge1vdJRP0UA',
  'free-stiff': 'po5ihi0-5rk',
  'free-supino-halter': '31j_Io3ncRg',
  'free-crucifixo': 'fG2fUgin3Zw',
  'free-desenvolvimento-halter': '0uB7PH3oFVo',
  'free-elevacao-lateral': 'QSNk4IdF4Qo',
  'free-triceps-frances': 'osZmauwdWqk',
  'free-panturrilha-unilateral': 'EhXN6BC8L3Q',
}
