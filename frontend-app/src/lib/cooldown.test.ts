import { describe, expect, it } from 'vitest';
import { formatCountdown, isCooling, nextExerciseLabel, remainingMs } from './cooldown';
import type { ProgressState } from '../types';

describe('formatCountdown', () => {
  it('formats milliseconds as m:ss', () => {
    expect(formatCountdown(0)).toBe('0:00');
    expect(formatCountdown(5000)).toBe('0:05');
    expect(formatCountdown(65000)).toBe('1:05');
  });
});

describe('remainingMs', () => {
  it('returns 0 when there is no unlock time', () => {
    expect(remainingMs(null, 1000)).toBe(0);
  });
  it('clamps a past unlock time to 0', () => {
    expect(remainingMs(new Date(500).toISOString(), 1000)).toBe(0);
  });
  it('computes the time until a future unlock', () => {
    expect(remainingMs(new Date(6000).toISOString(), 1000)).toBe(5000);
  });
});

const future = (now: number, ms: number) => new Date(now + ms).toISOString();

describe('isCooling', () => {
  it('is false when not locked', () => {
    expect(isCooling({ locked: false, nextUnlockAt: future(1000, 5000) }, 1000)).toBe(false);
  });
  it('is false without an unlock time', () => {
    expect(isCooling({ locked: true, nextUnlockAt: null }, 1000)).toBe(false);
  });
  it('is true while locked and the unlock is in the future', () => {
    expect(isCooling({ locked: true, nextUnlockAt: future(1000, 5000) }, 1000)).toBe(true);
  });
});

const base: ProgressState = {
  completedToday: 1,
  total: 6,
  streak: 1,
  locked: true,
  nextUnlockAt: future(1000, 5000),
  exercises: [],
};

describe('nextExerciseLabel', () => {
  it('shows a countdown while cooling', () => {
    expect(nextExerciseLabel(base, 1000)).toBe('0:05');
  });
  it('shows Ready when unlocked', () => {
    expect(nextExerciseLabel({ ...base, locked: false, nextUnlockAt: null }, 1000)).toBe('Ready');
  });
  it('shows Tomorrow when the day is complete', () => {
    expect(nextExerciseLabel({ ...base, completedToday: 6 }, 1000)).toBe('Tomorrow');
  });
});
