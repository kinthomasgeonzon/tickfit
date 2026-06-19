// Endpoint tests for /api/progress — auth-gated TickFit core loop.
import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Express } from 'express';
import { createApp } from '../src/app.js';

const USER = { email: 'mover@example.com', password: 'Move1234' };

async function appWithToken(): Promise<{ app: Express; token: string }> {
  const app = createApp(); // in-memory auth + progress
  const res = await request(app).post('/api/auth/register').send(USER);
  return { app, token: res.body.accessToken as string };
}

describe('GET /api/progress/today', () => {
  it('requires a valid access token', async () => {
    const app = createApp();
    const res = await request(app).get('/api/progress/today');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('SESSION_EXPIRED');
  });

  it('returns a fresh 0/6 day for a logged-in user', async () => {
    const { app, token } = await appWithToken();
    const res = await request(app).get('/api/progress/today').set('authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.completedToday).toBe(0);
    expect(res.body.total).toBe(6);
    expect(res.body.exercises).toHaveLength(6);
    expect(res.body.exercises[0]).toMatchObject({
      name: expect.any(String),
      reps: expect.any(String),
      intensity: expect.any(String),
      done: false,
    });
  });
});

describe('POST /api/progress/complete', () => {
  let app: Express;
  let token: string;
  beforeEach(async () => {
    process.env.COOLDOWN_MIN = '60';
    ({ app, token } = await appWithToken());
  });

  it('marks the first exercise done and starts a cooldown', async () => {
    const res = await request(app).post('/api/progress/complete').set('authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.completedToday).toBe(1);
    expect(res.body.streak).toBe(1);
    expect(res.body.locked).toBe(true);
  });

  it('rejects a second completion during cooldown with 409 COOLDOWN_ACTIVE', async () => {
    await request(app).post('/api/progress/complete').set('authorization', `Bearer ${token}`);
    const res = await request(app).post('/api/progress/complete').set('authorization', `Bearer ${token}`);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('COOLDOWN_ACTIVE');
  });
});
