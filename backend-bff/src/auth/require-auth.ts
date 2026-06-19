// Express middleware: require a valid Bearer access token; attach the user id.
// Protects routes like /api/progress (spec FR-009 — protected views).
import type { NextFunction, Request, Response } from 'express';
import { AuthError } from './auth-types.js';
import { verifyAccessToken } from './token-service.js';

export interface AuthedRequest extends Request {
  userId?: string;
}

function bearerToken(req: Request): string | null {
  const header = req.header('authorization') ?? '';
  const [scheme, token] = header.split(' ');
  return scheme === 'Bearer' && token ? token : null;
}

export function requireAuth(req: AuthedRequest, _res: Response, next: NextFunction): void {
  const token = bearerToken(req);
  if (!token) {
    throw new AuthError('SESSION_EXPIRED', 401, 'Your session expired — please log in again');
  }
  const user = verifyAccessToken(token); // throws AuthError(SESSION_EXPIRED) if invalid/expired
  req.userId = user.id;
  next();
}
