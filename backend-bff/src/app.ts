// Express app factory. Kept separate from server.ts so tests can mount the app
// in-process (supertest) without binding a port. Pure JSON API — the UI is the
// separate React app in ../frontend-app (Vite dev-proxies /api here).
import express, { type Express } from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import { createAuthRouter } from './auth/auth-controller.js';
import { AuthService } from './auth/auth-service.js';
import { InMemoryUserRepository } from './auth/user-repository.js';
import { createProgressRouter } from './progress/progress-controller.js';
import { ProgressService } from './progress/progress-service.js';
import { InMemoryProgressRepository } from './progress/progress-repository.js';
import { httpErrorHandler } from './lib/http-error-handler.js';

export interface AppDeps {
  authService?: AuthService;
  progressService?: ProgressService;
}

/** Build a configured Express app. Pass deps in tests; defaults wire the MVP stack. */
export function createApp(deps: AppDeps = {}): Express {
  const authService = deps.authService ?? new AuthService(new InMemoryUserRepository());
  const progressService =
    deps.progressService ?? new ProgressService(new InMemoryProgressRepository());

  const app = express();
  // CORS: in prod the React app is served from a different Render domain, so the
  // BFF must allow that origin and echo credentials (the refresh cookie). Allowed
  // origins come from CORS_ORIGIN (comma-separated); empty = same-origin only (dev).
  const allowedOrigins = (process.env.CORS_ORIGIN ?? '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  if (allowedOrigins.length > 0) {
    app.use(cors({ origin: allowedOrigins, credentials: true }));
  }
  app.use(express.json({ limit: '16kb' })); // length-cap inputs (spec EC-9)
  app.use(cookieParser());

  app.get('/health', (_req, res) => res.json({ status: 'ok' }));
  app.use('/api/auth', createAuthRouter(authService));
  app.use('/api/progress', createProgressRouter(progressService));

  // Mounted last: normalizes every error to the spec §6 JSON shape (BUG-001).
  app.use(httpErrorHandler);

  return app;
}
