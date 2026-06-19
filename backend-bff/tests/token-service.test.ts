// Unit tests for JWT token issuance/verification (spec FR-007, AC-8).
import { describe, expect, it } from 'vitest';
import { issueTokens, verifyAccessToken } from '../src/auth/token-service.js';
import { AuthError } from '../src/auth/auth-types.js';

const user = { id: 'u_1', email: 'kin@example.com' };

describe('token service', () => {
  it('issues an access + refresh token pair', () => {
    const tokens = issueTokens(user);
    expect(tokens.accessToken).toBeTruthy();
    expect(tokens.refreshToken).toBeTruthy();
    expect(tokens.accessToken).not.toBe(tokens.refreshToken);
  });

  it('verifies a valid access token back to the user', () => {
    const { accessToken } = issueTokens(user);
    expect(verifyAccessToken(accessToken)).toEqual(user);
  });

  it('throws SESSION_EXPIRED on a tampered/invalid token (AC-8)', () => {
    try {
      verifyAccessToken('not-a-real-token');
      expect.unreachable('should have thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(AuthError);
      expect((err as AuthError).code).toBe('SESSION_EXPIRED');
      expect((err as AuthError).status).toBe(401);
    }
  });
});
