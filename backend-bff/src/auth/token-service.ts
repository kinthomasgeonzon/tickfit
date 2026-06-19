// JWT access/refresh token issuance + verification (spec.md FR-007, §5 AuthTokens).
// Access token returned in the response body (held in memory client-side);
// refresh token set as an httpOnly cookie by the controller.
import jwt, { type SignOptions } from 'jsonwebtoken';
import { AuthError, type AuthTokens, type PublicUser } from './auth-types.js';

interface AccessClaims {
  sub: string; // user id
  email: string;
}

function accessSecret(): string {
  return process.env.JWT_ACCESS_SECRET ?? 'dev-access-secret-change-me';
}

function refreshSecret(): string {
  return process.env.JWT_REFRESH_SECRET ?? 'dev-refresh-secret-change-me';
}

function accessTtl(): SignOptions['expiresIn'] {
  return (process.env.ACCESS_TOKEN_TTL ?? '15m') as SignOptions['expiresIn'];
}

function refreshTtl(): SignOptions['expiresIn'] {
  return (process.env.REFRESH_TOKEN_TTL ?? '7d') as SignOptions['expiresIn'];
}

/** Issue a fresh access + refresh token pair for a user. */
export function issueTokens(user: PublicUser): AuthTokens {
  const claims: AccessClaims = { sub: user.id, email: user.email };
  const accessToken = jwt.sign(claims, accessSecret(), { expiresIn: accessTtl() });
  const refreshToken = jwt.sign({ sub: user.id }, refreshSecret(), { expiresIn: refreshTtl() });
  return { accessToken, refreshToken };
}

/**
 * Verify an access token. Throws AuthError(SESSION_EXPIRED) on expiry/invalid
 * so the controller can return 401 with the spec'd message.
 */
export function verifyAccessToken(token: string): PublicUser {
  try {
    const payload = jwt.verify(token, accessSecret()) as AccessClaims;
    return { id: payload.sub, email: payload.email };
  } catch {
    throw new AuthError('SESSION_EXPIRED', 401, 'Your session expired — please log in again');
  }
}
