/** One letter, A–Z. A, B and C are the built-in plan; the rest are workouts the user created. */
export type WorkoutId = string
export type MuscleGroup = 'costas' | 'peito' | 'pernas' | 'ombros' | 'bracos'
export type Equipment = 'mbx' | 'academia' | 'livre'
export type Goal = 'hipertrofia' | 'emagrecimento' | 'forca'
export type Level = 'iniciante' | 'intermediario' | 'avancado'

export interface Exercise {
  id: string
  name: string
  group: MuscleGroup
  equipment: Equipment
  /** Movement pattern: exercises sharing it are biomechanically similar. */
  pattern: string
  compound: boolean
  primary: string[]
  secondary: string[]
  tips: string[]
  errors: string[]
  posture?: string
  defaultWeightKg: number
}

export interface PlanExercise {
  slotId: string
  defaultExerciseId: string
  exerciseId: string
  sets: number
  reps: string
  weightKg: number
  restSeconds: number
  /** True when the user changed it from the phase defaults. */
  custom?: boolean
}

export interface Workout {
  id: WorkoutId
  name: string
  focus: string
  exercises: PlanExercise[]
  /** True for workouts the user created (by hand or with the assistant). */
  custom?: boolean
}

export interface SetLog {
  reps: number
  weightKg: number
  done: boolean
  doneAt?: number
  rpe?: number
  pr?: boolean
}

export interface SessionEntry {
  slotId: string
  exerciseId: string
  sets: SetLog[]
  note: string
}

export interface ActiveSession {
  workoutId: WorkoutId
  startedAt: number
  entries: Record<string, SessionEntry>
}

export interface SessionRecord {
  id: string
  workoutId: WorkoutId
  startedAt: number
  endedAt: number
  phaseIndex: number
  entries: SessionEntry[]
  volumeKg: number
  setsDone: number
  prs: { exerciseId: string; weightKg: number; reps: number; e1rm: number }[]
}

export interface PlanState {
  phaseIndex: number
  sessionsInPhase: number
  cycle: number
}

export interface Profile {
  name: string
  weightKg: number
  heightCm: number
  age: number
  sex: 'M' | 'F' | 'O'
  weeklyGoal: number
  goal: Goal
  level: Level
  frequency: number
  limitations: string
}

export interface BodyLog {
  date: string
  weightKg?: number
  waistCm?: number
  chestCm?: number
  armCm?: number
  thighCm?: number
  hipCm?: number
}

export interface Timer {
  endsAt: number | null
  pausedRemaining: number | null
  total: number
  label: string
}

export interface Settings {
  autoTimer: boolean
  sound: boolean
  vibrate: boolean
  syncEndpoint: string
  /** Colour theme: "original" (lilac) or "lima" (from the Home Workout logo). */
  theme?: string
  /** Weight of one block in the MBX stack, in kg (default 4). */
  mbxBlockKg?: number
}

export interface SyncState {
  lastSyncedAt: number | null
  dirtySince: number | null
  status: 'off' | 'idle' | 'syncing' | 'error'
  message?: string
  user?: string
}

export interface AppState {
  version: 1
  profile: Profile
  plan: PlanState
  workouts: Record<WorkoutId, Workout>
  active: ActiveSession | null
  sessions: SessionRecord[]
  body: BodyLog[]
  settings: Settings
  timer: Timer
  sync: SyncState
  /** Pinned demonstration video (YouTube id) per exercise id, chosen by the user. */
  videos?: Record<string, string>
  updatedAt: number
}
