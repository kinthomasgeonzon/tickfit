// In-memory user store for the Day-3 MVP (spec.md §5 User; issues.md 1-BFF user.repository).
// Swap this implementation for a real DB-backed repo without touching the service layer.
import { randomUUID } from 'node:crypto';
import { normalizeEmail } from '../lib/credential-validation.js';
import type { User } from './auth-types.js';

export interface UserRepository {
  findByEmail(email: string): Promise<User | null>;
  create(email: string, passwordHash: string): Promise<User>;
}

export class InMemoryUserRepository implements UserRepository {
  private readonly byEmail = new Map<string, User>();

  async findByEmail(email: string): Promise<User | null> {
    return this.byEmail.get(normalizeEmail(email)) ?? null;
  }

  async create(email: string, passwordHash: string): Promise<User> {
    const now = new Date().toISOString();
    const user: User = {
      id: `u_${randomUUID()}`,
      email: normalizeEmail(email),
      passwordHash,
      createdAt: now,
      updatedAt: now,
    };
    this.byEmail.set(user.email, user);
    return user;
  }

  /** Test helper — clears all stored users. */
  clear(): void {
    this.byEmail.clear();
  }
}
