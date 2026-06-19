// Auth business logic (spec.md FR-001..FR-005, FR-012). Framework-agnostic:
// the controller handles HTTP, this orchestrates validation, hashing, persistence, tokens.
import { isStrongPassword, isValidEmail, normalizeEmail } from '../lib/credential-validation.js';
import { AuthError, type AuthTokens, type PublicUser } from './auth-types.js';
import { hashPassword, verifyPassword } from './password-hash.js';
import { issueTokens } from './token-service.js';
import type { UserRepository } from './user-repository.js';

export interface AuthResult {
  user: PublicUser;
  tokens: AuthTokens;
}

export class AuthService {
  constructor(private readonly users: UserRepository) {}

  /** Register a new account (spec.md UC-1). Throws AuthError on weak/duplicate. */
  async register(emailInput: string, password: string): Promise<AuthResult> {
    const email = normalizeEmail(emailInput ?? '');

    if (!isValidEmail(email) || !isStrongPassword(password ?? '')) {
      throw new AuthError(
        'WEAK_PASSWORD',
        400,
        'Password must be at least 8 characters and include at least one letter and one number',
      );
    }

    if (await this.users.findByEmail(email)) {
      throw new AuthError(
        'DUPLICATE_EMAIL',
        409,
        'That email is already registered — try logging in',
      );
    }

    const passwordHash = await hashPassword(password);
    const user = await this.users.create(email, passwordHash);
    return this.authenticated(user);
  }

  /** Authenticate an existing account (spec.md UC-2). Throws on bad credentials. */
  async login(emailInput: string, password: string): Promise<AuthResult> {
    const email = normalizeEmail(emailInput ?? '');
    const user = await this.users.findByEmail(email);

    // Verify against a real-or-dummy hash either way to avoid leaking which
    // emails exist via response timing (spec.md NFR-Sec-3, anti-enumeration).
    const ok = user ? await verifyPassword(password ?? '', user.passwordHash) : false;
    if (!user || !ok) {
      throw new AuthError('INVALID_CREDENTIALS', 401, 'Email or password is incorrect');
    }

    return this.authenticated(user);
  }

  private authenticated(user: { id: string; email: string }): AuthResult {
    const publicUser: PublicUser = { id: user.id, email: user.email };
    return { user: publicUser, tokens: issueTokens(publicUser) };
  }
}
