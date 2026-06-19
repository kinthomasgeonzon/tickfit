// Ticks once a second while a cooldown is active, so the countdown stays live.
// Keeps the timer/interval concern out of the UI component (CLAUDE.md).
import { useEffect, useState } from 'react';
import type { ProgressState } from '../types';
import { isCooling } from '../lib/cooldown';

export function useCooldown(state: ProgressState | null): { now: number; cooling: boolean } {
  const [now, setNow] = useState(() => Date.now());
  const cooling = isCooling(state, now);

  useEffect(() => {
    if (!cooling) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [cooling, state?.nextUnlockAt]);

  return { now, cooling };
}
