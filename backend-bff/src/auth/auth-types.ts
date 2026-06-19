// Auth domain types. Mirrors spec.md §5 (Data Models).

export interface User {
  id: string; // uuid
  email: string; // unique, lowercased
  passwordHash: string; // bcrypt — never serialized to the client
  createdAt: string; // ISO-8601
  updatedAt: string; // ISO-8601
}

/** Public projection of a user — safe to return to the client (no hash). */
export type PublicUser = Pick<User, 'id' | 'email'>;

export interface AuthTokens {
  accessToken: string; // JWT, short-lived — returned in body, held in memory client-side
  refreshToken: string; // JWT, long-lived — set as httpOnly cookie
}

/** Machine-readable error codes (spec.md §5). */
export type AuthErrorCode =
  | 'INVALID_CREDENTIALS'
  | 'DUPLICATE_EMAIL'
  | 'WEAK_PASSWORD'
  | 'NETWORK_ERROR'
  | 'SESSION_EXPIRED'
  | 'UNKNOWN';

/** Thrown by the service layer; the controller maps it to an HTTP response. */
export class AuthError extends Error {
  constructor(
    public readonly code: AuthErrorCode,
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'AuthError';
  }
}

/** Consistent wire shape for failures (spec.md §6). */
export interface AuthErrorResponse {
  error: { code: AuthErrorCode; message: string };
}

export interface AuthSuccessResponse {
  user: PublicUser;
  accessToken: string;
}
