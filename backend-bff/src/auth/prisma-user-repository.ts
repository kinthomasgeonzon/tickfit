// Prisma-backed UserRepository (spec.md §5). Drop-in for the in-memory store —
// AuthService depends only on the UserRepository interface, so nothing else changes.
import type { PrismaClient, User as PrismaUser } from '@prisma/client';
import { normalizeEmail } from '../lib/credential-validation.js';
import type { User } from './auth-types.js';
import type { UserRepository } from './user-repository.js';

function toUser(row: PrismaUser): User {
  return {
    id: row.id,
    email: row.email,
    passwordHash: row.passwordHash,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export class PrismaUserRepository implements UserRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findByEmail(email: string): Promise<User | null> {
    const row = await this.prisma.user.findUnique({
      where: { email: normalizeEmail(email) },
    });
    return row ? toUser(row) : null;
  }

  async create(email: string, passwordHash: string): Promise<User> {
    const row = await this.prisma.user.create({
      data: { email: normalizeEmail(email), passwordHash }, // @unique(email) guards duplicates
    });
    return toUser(row);
  }
}
