// Main hub after login — the TickFit core loop wired to /api/progress:
// real per-user progress, cooldown-gated completion, live countdown, streak.
// Pacing math lives in lib/cooldown + hooks/use-cooldown (CLAUDE.md), not here.
import { useEffect, useRef, useState } from 'react';
import type { ProgressState, PublicUser } from '../types';
import { completeExercise, getToday } from '../lib/progress-api';
import { nextExerciseLabel } from '../lib/cooldown';
import { useCooldown } from '../hooks/use-cooldown';

interface Props {
  user: PublicUser;
  accessToken: string;
  onLogout: () => void;
  onSessionExpired: () => void;
}

const RING_RADIUS = 64;
const RING_CIRC = 2 * Math.PI * RING_RADIUS;

function nameFromEmail(email: string): string {
  const local = email.split('@')[0] ?? 'there';
  return local.charAt(0).toUpperCase() + local.slice(1);
}

export function MainHub({ user, accessToken, onLogout, onSessionExpired }: Props) {
  const [progress, setProgress] = useState<ProgressState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { now, cooling } = useCooldown(progress);
  const expiredRef = useRef(false);

  function handleResult(code: string | undefined): void {
    if (code === 'SESSION_EXPIRED' && !expiredRef.current) {
      expiredRef.current = true;
      onSessionExpired();
    }
  }

  // Load today's state on mount.
  useEffect(() => {
    let active = true;
    getToday(accessToken).then((res) => {
      if (!active) return;
      if (res.ok) setProgress(res.state);
      else { setError(res.message ?? 'Could not load your progress.'); handleResult(res.code); }
    });
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken]);

  async function onComplete() {
    if (busy) return;
    setBusy(true);
    setError(null);
    const res = await completeExercise(accessToken);
    setBusy(false);
    if (res.ok) {
      setProgress(res.state);
    } else if (res.code === 'COOLDOWN_ACTIVE') {
      // Re-sync to pick up the authoritative nextUnlockAt.
      const fresh = await getToday(accessToken);
      if (fresh.ok) setProgress(fresh.state);
    } else if (res.code === 'DAY_COMPLETE') {
      const fresh = await getToday(accessToken);
      if (fresh.ok) setProgress(fresh.state);
    } else {
      setError(res.message ?? 'Something went wrong.');
      handleResult(res.code);
    }
  }

  const done = progress?.completedToday ?? 0;
  const total = progress?.total ?? 6;
  const finished = done >= total;
  const nextLabel = nextExerciseLabel(progress, now); // 'Ready' | 'Tomorrow' | 'm:ss'

  let buttonLabel = 'Mark exercise done';
  if (busy) buttonLabel = 'Saving…';
  else if (finished) buttonLabel = 'All done for today! 🎉';
  else if (cooling) buttonLabel = `On cooldown · ${nextLabel}`;

  const exercises = progress?.exercises ?? [];

  return (
    <section>
      <div className="hub-top">
        <div>
          <div className="greet">Hi, {nameFromEmail(user.email)} 👋</div>
          <div className="greet-sub">Let’s keep moving today.</div>
        </div>
        <button type="button" className="ghost-btn" onClick={onLogout}>
          Log out
        </button>
      </div>

      {error && <div className="alert error" role="alert">{error}</div>}

      <div className="ring-wrap">
        <svg width="148" height="148" viewBox="0 0 148 148" aria-hidden="true">
          <defs>
            <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#ffe7c2" />
              <stop offset="1" stopColor="#ff6a88" />
            </linearGradient>
          </defs>
          <circle className="ring-bg" cx="74" cy="74" r={RING_RADIUS} />
          <circle
            className="ring-fg"
            cx="74"
            cy="74"
            r={RING_RADIUS}
            strokeDasharray={RING_CIRC}
            strokeDashoffset={RING_CIRC * (1 - done / total)}
          />
        </svg>
        <div className="ring-center">
          <div className="ring-count">{done}/{total}</div>
          <div className="ring-label">today</div>
        </div>
      </div>

      <div className="stats">
        <div className="stat">
          <div className="stat-num">🔥 {progress?.streak ?? 0}</div>
          <div className="stat-cap">day streak</div>
        </div>
        <div className="stat">
          <div className="stat-num">{nextLabel}</div>
          <div className="stat-cap">next exercise</div>
        </div>
      </div>

      <button
        type="button"
        className="btn"
        disabled={busy || finished || cooling || !progress}
        onClick={onComplete}
      >
        {buttonLabel}
      </button>

      <ul className="ex-list">
        {exercises.map((ex, i) => (
          <li key={ex.name} className={ex.done ? 'done' : ''}>
            <span className="tick">✓</span>
            <span className="ex-main">
              <span className="ex-name">{ex.name}</span>
              <span className="ex-reps">{ex.reps}</span>
            </span>
            <span className={`ex-intensity ${ex.intensity.toLowerCase()}`}>{ex.intensity}</span>
            {!ex.done && i === done && cooling && <span className="ex-watermark">{nextLabel}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}
