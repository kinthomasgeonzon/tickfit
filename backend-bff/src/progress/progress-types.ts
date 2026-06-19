// TickFit core-loop domain: rotating daily bundles (with reps + intensity),
// 1-hour cooldown pacing, streak. Pacing rules live in progress-service.

export type Intensity = 'Light' | 'Moderate' | 'Vigorous';

export interface Exercise {
  name: string;
  reps: string; // human-readable target, e.g. "12 reps" or "30s hold"
  intensity: Intensity;
}

/** One exercise as returned to the client (bundle entry + completion flag). */
export interface DailyExercise extends Exercise {
  done: boolean;
}

/**
 * Pool of daily bundles. A different bundle is served each day (rotated by date),
 * so when today finishes, tomorrow brings a fresh set.
 */
export const BUNDLES: Exercise[][] = [
  [
    { name: 'Neck rolls', reps: '10 each way', intensity: 'Light' },
    { name: 'Shoulder shrugs', reps: '15 reps', intensity: 'Light' },
    { name: 'Standing stretch', reps: '30s hold', intensity: 'Light' },
    { name: 'Calf raises', reps: '20 reps', intensity: 'Moderate' },
    { name: 'Desk push-ups', reps: '12 reps', intensity: 'Moderate' },
    { name: 'Hip hinge', reps: '12 reps', intensity: 'Moderate' },
  ],
  [
    { name: 'Chair squats', reps: '15 reps', intensity: 'Moderate' },
    { name: 'Wall sit', reps: '45s hold', intensity: 'Vigorous' },
    { name: 'Desk dips', reps: '10 reps', intensity: 'Moderate' },
    { name: 'Reverse lunges', reps: '10 each leg', intensity: 'Moderate' },
    { name: 'Glute bridge', reps: '15 reps', intensity: 'Light' },
    { name: 'Plank', reps: '30s hold', intensity: 'Vigorous' },
  ],
  [
    { name: 'Jumping jacks', reps: '30 reps', intensity: 'Vigorous' },
    { name: 'High knees', reps: '40 steps', intensity: 'Vigorous' },
    { name: 'Arm circles', reps: '20 each way', intensity: 'Light' },
    { name: 'Side bends', reps: '12 each side', intensity: 'Light' },
    { name: 'Toe touches', reps: '15 reps', intensity: 'Light' },
    { name: 'Squat pulses', reps: '20 reps', intensity: 'Moderate' },
  ],
];

/** Cooldown minutes between exercises (default 60 = 1 hour). Override with COOLDOWN_MIN. */
export function cooldownMs(): number {
  const min = Number(process.env.COOLDOWN_MIN);
  return (Number.isFinite(min) && min >= 0 ? min : 60) * 60_000;
}

/** Deterministic bundle for a given YYYY-MM-DD (rotates day to day). */
export function bundleForDay(day: string): Exercise[] {
  const dayNumber = Math.floor(Date.parse(`${day}T00:00:00Z`) / 86_400_000);
  return BUNDLES[((dayNumber % BUNDLES.length) + BUNDLES.length) % BUNDLES.length]!;
}

/** Persisted per-user progress record. */
export interface ProgressRecord {
  userId: string;
  day: string; // YYYY-MM-DD the counters apply to
  completedToday: number;
  lastCompletedAt: Date | null;
  streak: number;
}

/** Client-facing daily state (returned by the API). */
export interface ProgressState {
  completedToday: number;
  total: number;
  streak: number;
  locked: boolean; // cooldown active → next exercise not yet unlocked
  nextUnlockAt: string | null; // ISO timestamp when the next exercise unlocks
  exercises: DailyExercise[];
}
