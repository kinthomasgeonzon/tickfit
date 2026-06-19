// Shared frontend types (mirror the BFF spec.md §5 client-facing shapes).
export interface PublicUser {
  id: string;
  email: string;
}

export type AuthMode = 'login' | 'register';

export type Intensity = 'Light' | 'Moderate' | 'Vigorous';

export interface DailyExercise {
  name: string;
  reps: string; // e.g. "12 reps" or "30s hold"
  intensity: Intensity;
  done: boolean;
}

export interface ProgressState {
  completedToday: number;
  total: number;
  streak: number;
  locked: boolean; // cooldown active
  nextUnlockAt: string | null; // ISO timestamp
  exercises: DailyExercise[];
}
