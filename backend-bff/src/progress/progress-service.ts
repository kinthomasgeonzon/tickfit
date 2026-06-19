// TickFit core-loop logic: cooldown-gated exercise completion + streak + day rollover.
// Pure-ish: a injectable clock makes the time rules unit-testable.
import { ApiError } from '../lib/api-error.js';
import type { ProgressRepository } from './progress-repository.js';
import {
  bundleForDay,
  cooldownMs,
  type Exercise,
  type ProgressRecord,
  type ProgressState,
} from './progress-types.js';

function dayString(d: Date): string {
  return d.toISOString().slice(0, 10); // YYYY-MM-DD (UTC)
}

function previousDay(day: string): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

export class ProgressService {
  constructor(
    private readonly repo: ProgressRepository,
    private readonly now: () => Date = () => new Date(),
  ) {}

  /** Read today's state (no mutation), rolling the view forward if the day changed. */
  async getToday(userId: string): Promise<ProgressState> {
    const rec = await this.repo.get(userId);
    const now = this.now();
    const today = dayString(now);

    const sameDay = rec?.day === today;
    const completed = sameDay ? rec!.completedToday : 0;
    const lastAt = sameDay ? rec!.lastCompletedAt : null;
    const streak = rec?.streak ?? 0;

    return this.buildState(completed, streak, lastAt, now, bundleForDay(today));
  }

  /** Complete the next exercise. Enforces cooldown + "no bingeing" + daily cap. */
  async complete(userId: string): Promise<ProgressState> {
    const now = this.now();
    const today = dayString(now);
    const rec = (await this.repo.get(userId)) ?? this.fresh(userId, today);

    let { completedToday, lastCompletedAt, streak, day } = rec;
    const bundle = bundleForDay(today);

    // Day rollover: reset counters; streak survives only if yesterday had activity.
    if (day !== today) {
      const continues = day === previousDay(today) && completedToday > 0;
      streak = continues ? streak : 0;
      completedToday = 0;
      lastCompletedAt = null;
      day = today;
    }

    if (completedToday >= bundle.length) {
      throw new ApiError('DAY_COMPLETE', 409, 'You’ve finished today’s set — see you tomorrow!');
    }

    // Cooldown gating: an exercise unlocks only cooldownMs after the last one.
    if (completedToday > 0 && lastCompletedAt) {
      const unlockAt = lastCompletedAt.getTime() + cooldownMs();
      if (now.getTime() < unlockAt) {
        throw new ApiError('COOLDOWN_ACTIVE', 409, 'Next exercise is still on cooldown.');
      }
    }

    completedToday += 1;
    lastCompletedAt = now;
    if (completedToday === 1) streak += 1; // first of the day extends the streak

    const updated: ProgressRecord = { userId, day, completedToday, lastCompletedAt, streak };
    await this.repo.save(updated);
    return this.buildState(completedToday, streak, lastCompletedAt, now, bundle);
  }

  private fresh(userId: string, day: string): ProgressRecord {
    return { userId, day, completedToday: 0, lastCompletedAt: null, streak: 0 };
  }

  private buildState(
    completed: number,
    streak: number,
    lastAt: Date | null,
    now: Date,
    bundle: Exercise[],
  ): ProgressState {
    const total = bundle.length;
    const finished = completed >= total;
    let locked = false;
    let nextUnlockAt: string | null = null;

    if (!finished && completed > 0 && lastAt) {
      const unlock = new Date(lastAt.getTime() + cooldownMs());
      if (now < unlock) {
        locked = true;
        nextUnlockAt = unlock.toISOString();
      }
    }

    return {
      completedToday: completed,
      total,
      streak,
      locked,
      nextUnlockAt,
      exercises: bundle.map((ex, i) => ({ ...ex, done: i < completed })),
    };
  }
}
