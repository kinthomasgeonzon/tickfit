// Integration tests for the Prisma-backed UserRepository (spec.md §5; issues.md 1-BFF).
// Uses a real SQLite test DB (schema created by tests/global-setup.ts), reset per test.
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { PrismaClient } from '@prisma/client';
import { PrismaUserRepository } from '../src/auth/prisma-user-repository.js';
import { TEST_DB_URL } from './test-db.js';

const prisma = new PrismaClient({ datasourceUrl: TEST_DB_URL });
const repo = new PrismaUserRepository(prisma);

beforeEach(async () => {
  await prisma.user.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('PrismaUserRepository', () => {
  it('persists a user and finds it back by email', async () => {
    const created = await repo.create('kin@example.com', 'hash-1');
    expect(created.id).toBeTruthy();

    const found = await repo.findByEmail('kin@example.com');
    expect(found?.email).toBe('kin@example.com');
    expect(found?.passwordHash).toBe('hash-1');
    expect(found?.createdAt).toBeTruthy();
  });

  it('normalizes email on write and lookup (EC-1)', async () => {
    await repo.create('  Kin@Example.com ', 'hash-2');
    const found = await repo.findByEmail('KIN@example.com');
    expect(found?.email).toBe('kin@example.com');
  });

  it('returns null for an unknown email', async () => {
    expect(await repo.findByEmail('ghost@example.com')).toBeNull();
  });

  it('rejects a duplicate email via the @unique constraint', async () => {
    await repo.create('dup@example.com', 'hash-3');
    await expect(repo.create('dup@example.com', 'hash-4')).rejects.toThrow();
  });
});
