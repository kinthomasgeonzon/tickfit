// Tests for the global error boundary (src/lib/http-error-handler.ts).
// Part 1: regression for BUG-001 (see ../bug-report.md) via the real HTTP stack.
// Part 2: unit tests of every handler branch — domain passthrough, malformed body,
// oversized body (413), and the generic 500 fallback — covering paths that cannot be
// triggered through the routes alone (spec §6 consistent errors, EC-9, NFR-Rel-1).
import { describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import type { Request, Response } from 'express';
import { createApp } from '../src/app.js';
import { httpErrorHandler } from '../src/lib/http-error-handler.js';
import { ApiError } from '../src/lib/api-error.js';

describe('global error handling (BUG-001) — HTTP integration', () => {
  it('returns JSON { error: { code, message } } for a malformed JSON body', async () => {
    const res = await request(createApp())
      .post('/api/auth/register')
      .set('content-type', 'application/json')
      .send('{"email":"kin@example.com", "password":'); // truncated / invalid JSON

    expect(res.status).toBe(400);
    expect(res.headers['content-type']).toMatch(/application\/json/);
    expect(res.body.error).toBeDefined();
    expect(res.body.error.code).toBeTruthy();
    expect(res.body.error.message).toBe('Request body must be valid JSON');
  });

  it('never leaks a stack trace, server path, or raw input in the error body', async () => {
    const res = await request(createApp())
      .post('/api/auth/register')
      .set('content-type', 'application/json')
      .send('{bad');

    // Assert on the raw response text — that is where a leaked stack/path would appear.
    expect(res.text).not.toMatch(/SyntaxError|node_modules|\/mnt\/|\/home\//);
    expect(res.headers['content-type']).toMatch(/application\/json/);
  });

  it('returns 413 JSON for a body over the 16kb cap (EC-9 length-cap)', async () => {
    const huge = 'x'.repeat(20_000);
    const res = await request(createApp())
      .post('/api/auth/register')
      .set('content-type', 'application/json')
      .send(JSON.stringify({ email: 'kin@example.com', password: huge }));

    expect(res.status).toBe(413);
    expect(res.headers['content-type']).toMatch(/application\/json/);
    expect(res.body.error.code).toBe('UNKNOWN');
    expect(res.body.error.message).toBe('Request body is too large');
  });
});

// Minimal Express Response double: records the last status + JSON body, supports chaining.
function mockRes() {
  const res = {} as Response & { statusCode?: number; body?: unknown };
  res.status = vi.fn((code: number) => {
    res.statusCode = code;
    return res;
  }) as unknown as Response['status'];
  res.json = vi.fn((body: unknown) => {
    res.body = body;
    return res;
  }) as unknown as Response['json'];
  return res;
}

const req = {} as Request;
const next = vi.fn();

describe('httpErrorHandler — branch unit tests', () => {
  it('passes a domain error (status + code) through to the spec §6 shape', () => {
    const res = mockRes();
    httpErrorHandler(new ApiError('DUPLICATE_EMAIL', 409, 'Already registered'), req, res, next);

    expect(res.statusCode).toBe(409);
    expect(res.body).toEqual({ error: { code: 'DUPLICATE_EMAIL', message: 'Already registered' } });
  });

  it('falls back to a safe default message when a domain error has none', () => {
    const res = mockRes();
    httpErrorHandler({ status: 418, code: 'TEAPOT' }, req, res, next);

    expect(res.statusCode).toBe(418);
    expect(res.body).toEqual({ error: { code: 'TEAPOT', message: 'Error' } });
  });

  it('maps a body-parser entity.parse.failed to 400 valid-JSON message', () => {
    const res = mockRes();
    const err = Object.assign(new SyntaxError('bad'), { type: 'entity.parse.failed', status: 400 });
    httpErrorHandler(err, req, res, next);

    expect(res.statusCode).toBe(400);
    expect(res.body).toEqual({ error: { code: 'UNKNOWN', message: 'Request body must be valid JSON' } });
  });

  it('maps a bare SyntaxError with status 400 to the same 400 message', () => {
    const res = mockRes();
    httpErrorHandler(Object.assign(new SyntaxError('bad'), { status: 400 }), req, res, next);

    expect(res.statusCode).toBe(400);
    expect(res.body).toEqual({ error: { code: 'UNKNOWN', message: 'Request body must be valid JSON' } });
  });

  it('maps entity.too.large to 413', () => {
    const res = mockRes();
    httpErrorHandler(Object.assign(new Error('too big'), { type: 'entity.too.large' }), req, res, next);

    expect(res.statusCode).toBe(413);
    expect(res.body).toEqual({ error: { code: 'UNKNOWN', message: 'Request body is too large' } });
  });

  it('maps a bare status 413 to the too-large message', () => {
    const res = mockRes();
    httpErrorHandler(Object.assign(new Error('payload'), { statusCode: 413 }), req, res, next);

    expect(res.statusCode).toBe(413);
    expect(res.body).toEqual({ error: { code: 'UNKNOWN', message: 'Request body is too large' } });
  });

  it('maps any unknown error to a generic 500 without leaking internals', () => {
    const res = mockRes();
    httpErrorHandler(new Error('connection reset at /home/app/db.ts'), req, res, next);

    expect(res.statusCode).toBe(500);
    expect(res.body).toEqual({ error: { code: 'UNKNOWN', message: 'Something went wrong' } });
    expect(JSON.stringify(res.body)).not.toMatch(/\/home\/|connection reset/);
  });
});
