// HTTP layer for /api/auth (spec.md §6). Thin: parse request, call service,
// shape response + refresh cookie, map AuthError -> { error: { code, message } }.
import { Router, type CookieOptions, type Request, type Response } from 'express';
import { AuthError } from './auth-types.js';
import { AuthService } from './auth-service.js';
import { verifyAccessToken } from './token-service.js';

const REFRESH_COOKIE = 'refreshToken';

function refreshCookieOptions(): CookieOptions {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd, // HTTPS-only in prod (spec NFR-Sec-2)
    // Frontend and BFF live on separate Render domains in prod, so the refresh
    // cookie must be cross-site: SameSite=None (requires Secure). Locally the
    // Vite proxy keeps things same-origin, where Strict is correct.
    sameSite: isProd ? 'none' : 'strict',
    path: '/api/auth',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  };
}

function sendAuthError(res: Response, err: unknown): void {
  if (err instanceof AuthError) {
    res.status(err.status).json({ error: { code: err.code, message: err.message } });
    return;
  }
  res.status(500).json({ error: { code: 'UNKNOWN', message: 'Something went wrong' } });
}

function bearerToken(req: Request): string | null {
  const header = req.header('authorization') ?? '';
  const [scheme, token] = header.split(' ');
  return scheme === 'Bearer' && token ? token : null;
}

export function createAuthRouter(service: AuthService): Router {
  const router = Router();

  router.post('/register', async (req: Request, res: Response) => {
    try {
      const { email, password } = req.body ?? {};
      const { user, tokens } = await service.register(email, password);
      res.cookie(REFRESH_COOKIE, tokens.refreshToken, refreshCookieOptions());
      res.status(201).json({ user, accessToken: tokens.accessToken });
    } catch (err) {
      sendAuthError(res, err);
    }
  });

  router.post('/login', async (req: Request, res: Response) => {
    try {
      const { email, password } = req.body ?? {};
      const { user, tokens } = await service.login(email, password);
      res.cookie(REFRESH_COOKIE, tokens.refreshToken, refreshCookieOptions());
      res.status(200).json({ user, accessToken: tokens.accessToken });
    } catch (err) {
      sendAuthError(res, err);
    }
  });

  router.get('/me', (req: Request, res: Response) => {
    try {
      const token = bearerToken(req);
      if (!token) {
        throw new AuthError('SESSION_EXPIRED', 401, 'Your session expired — please log in again');
      }
      const user = verifyAccessToken(token);
      res.status(200).json({ user });
    } catch (err) {
      sendAuthError(res, err);
    }
  });

  return router;
}
