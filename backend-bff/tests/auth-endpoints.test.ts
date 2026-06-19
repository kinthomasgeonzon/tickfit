// Endpoint tests for /api/auth (spec AC-1, AC-3, AC-4, AC-11 + UC-1/UC-2 scenarios).
import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Express } from 'express';
import { createApp } from '../src/app.js';
import { AuthService } from '../src/auth/auth-service.js';
import { InMemoryUserRepository } from '../src/auth/user-repository.js';

let app: Express;

beforeEach(() => {
  // Fresh in-memory store per test for isolation.
  app = createApp({ authService: new AuthService(new InMemoryUserRepository()) });
});

const VALID = { email: 'kin@example.com', password: 'Move1234' };

describe('POST /api/auth/register', () => {
  it('creates an account, returns 201 + access token, sets refresh cookie (AC-1)', async () => {
    const res = await request(app).post('/api/auth/register').send(VALID);

    expect(res.status).toBe(201);
    expect(res.body.user).toEqual({ id: expect.any(String), email: 'kin@example.com' });
    expect(res.body.accessToken).toBeTruthy();
    expect(res.body).not.toHaveProperty('user.passwordHash'); // AC-11
    const cookies = res.headers['set-cookie'] as unknown as string[];
    expect(cookies.some((c) => c.startsWith('refreshToken='))).toBe(true);
    expect(cookies.some((c) => /HttpOnly/i.test(c))).toBe(true);
  });

  it('normalizes email case + whitespace (EC-1)', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: '  Kin@Example.com ', password: 'Move1234' });
    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe('kin@example.com');
  });

  it('rejects a duplicate email with 409 DUPLICATE_EMAIL (AC-3)', async () => {
    await request(app).post('/api/auth/register').send(VALID);
    const res = await request(app).post('/api/auth/register').send(VALID);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('DUPLICATE_EMAIL');
    expect(res.body.error.message).toMatch(/already registered/i);
  });

  it('rejects a weak password with 400 WEAK_PASSWORD (AC-2)', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'new@example.com', password: 'move' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('WEAK_PASSWORD');
  });

  it('never returns the password hash in the body (AC-11)', async () => {
    const res = await request(app).post('/api/auth/register').send(VALID);
    expect(JSON.stringify(res.body)).not.toMatch(/passwordHash|\$2[aby]\$/);
  });
});

describe('POST /api/auth/login', () => {
  beforeEach(async () => {
    await request(app).post('/api/auth/register').send(VALID);
  });

  it('logs in with correct credentials → 200 + token (AC-4)', async () => {
    const res = await request(app).post('/api/auth/login').send(VALID);
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('kin@example.com');
    expect(res.body.accessToken).toBeTruthy();
  });

  it('rejects a wrong password with 401 INVALID_CREDENTIALS (AC-4)', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: VALID.email, password: 'Wrong000' });
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
    expect(res.body.error.message).toMatch(/incorrect/i);
  });

  it('rejects an unknown email with the same 401 (anti-enumeration, NFR-Sec-3)', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ghost@example.com', password: 'Move1234' });
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  });
});

describe('GET /api/auth/me', () => {
  it('returns the current user for a valid access token', async () => {
    const reg = await request(app).post('/api/auth/register').send(VALID);
    const res = await request(app)
      .get('/api/auth/me')
      .set('authorization', `Bearer ${reg.body.accessToken}`);
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('kin@example.com');
  });

  it('returns 401 SESSION_EXPIRED without a token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('SESSION_EXPIRED');
  });
});
