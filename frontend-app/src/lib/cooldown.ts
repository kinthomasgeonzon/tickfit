// Pure cooldown / pacing math (CLAUDE.md: pacing logic lives in lib/, not in UI components).
import type { ProgressState } from '../types';

/** Milliseconds until the next exercise unlocks (0 if already unlocked). */
export function remainingMs(nextUnlockAt: string | null, now: number): number {
  if (!nextUnlockAt) return 0;
  return Math.max(0, new Date(nextUnlockAt).getTime() - now);
}

/** Format a duration as "m:ss" (e.g. 65000 -> "1:05"). */
export function formatCountdown(ms: number): string {
  const totalSec = Math.ceil(ms / 1000);
  const minutes = Math.floor(totalSec / 60);
  const seconds = totalSec % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

/** True when a cooldown is actively blocking the next exercise. */
export function isCooling(
  state: Pick<ProgressState, 'locked' | 'nextUnlockAt'> | null,
  now: number,
): boolean {
  if (!state?.locked || !state.nextUnlockAt) return false;
  return now < new Date(state.nextUnlockAt).getTime();
}

/** Label for the "next exercise" stat: a countdown, "Ready", or "Tomorrow". */
export function nextExerciseLabel(state: ProgressState | null, now: number): string {
  if (!state) return '—';
  if (state.completedToday >= state.total) return 'Tomorrow';
  if (isCooling(state, now)) return formatCountdown(remainingMs(state.nextUnlockAt, now));
  return 'Ready';
}
