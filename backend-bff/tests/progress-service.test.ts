// Unit tests for the TickFit core loop (1-hour cooldown, streak, day rollover,
// rotating bundles). In-memory repo + controllable clock; COOLDOWN_MIN pinned to 60.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ProgressService } from '../src/progress/progress-service.js';
import { InMemoryProgressRepository } from '../src/progress/progress-repository.js';
import { ApiError } from '../src/lib/api-error.js';

let clock = new Date('2026-06-17T08:00:00Z');
const setClock = (iso: string) => { clock = new Date(iso); };

function makeService() {
  return new ProgressService(new InMemoryProgressRepository(), () => clock);
}

beforeAll(() => { process.env.COOLDOWN_MIN = '60'; });
afterAll(() => { delete process.env.COOLDOWN_MIN; });
beforeEach(() => { setClock('2026-06-17T08:00:00Z'); });

describe('ProgressService', () => {
  it('starts at 0/6 with reps + intensity on every exercise', async () => {
    const state = await makeService().getToday('u1');
    expect(state.completedToday).toBe(0);
    expect(state.total).toBe(6);
    expect(state.exercises).toHaveLength(6);
    for (const ex of state.exercises) {
      expect(ex.reps).toBeTruthy();
      expect(['Light', 'Moderate', 'Vigorous']).toContain(ex.intensity);
      expect(ex.done).toBe(false);
    }
  });

  it('completes the first exercise and starts a streak', async () => {
    const state = await makeService().complete('u1');
    expect(state.completedToday).toBe(1);
    expect(state.streak).toBe(1);
    expect(state.exercises[0]?.done).toBe(true);
    expect(state.locked).toBe(true);
  });

  it('blocks a second completion within the 1-hour cooldown', async () => {
    const svc = makeService();
    await svc.complete('u1');
    setClock('2026-06-17T08:45:00Z'); // +45 min < 60
    await expect(svc.complete('u1')).rejects.toBeInstanceOf(ApiError);
  });

  it('allows the next exercise once the hour elapses', async () => {
    const svc = makeService();
    await svc.complete('u1');
    setClock('2026-06-17T09:01:00Z'); // +61 min > 60
    const state = await svc.complete('u1');
    expect(state.completedToday).toBe(2);
  });

  it('caps the day at the full bundle (hourly spacing)', async () => {
    const svc = makeService();
    for (let i = 0; i < 6; i++) {
      setClock(`2026-06-17T${String(8 + i).padStart(2, '0')}:00:00Z`); // 1h apart
      await svc.complete('u1');
    }
    setClock('2026-06-17T20:00:00Z');
    await expect(svc.complete('u1')).rejects.toBeInstanceOf(ApiError);
  });

  it('rolls over to a new day and extends the streak', async () => {
    const svc = makeService();
    await svc.complete('u1');
    setClock('2026-06-18T08:00:00Z');
    const state = await svc.complete('u1');
    expect(state.completedToday).toBe(1);
    expect(state.streak).toBe(2);
  });

  it('resets the streak after a missed day', async () => {
    const svc = makeService();
    await svc.complete('u1');
    setClock('2026-06-19T08:00:00Z'); // skipped the 18th
    const state = await svc.complete('u1');
    expect(state.streak).toBe(1);
  });

  it('serves a different bundle on a different day', async () => {
    const svc = makeService();
    const today = (await svc.getToday('u1')).exercises.map((e) => e.name);
    setClock('2026-06-18T08:00:00Z');
    const tomorrow = (await svc.getToday('u1')).exercises.map((e) => e.name);
    expect(tomorrow).not.toEqual(today);
  });
});
