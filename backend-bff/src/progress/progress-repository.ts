// Persistence for per-user progress. Interface + in-memory (tests) + Prisma (server).
import type { PrismaClient } from '@prisma/client';
import type { ProgressRecord } from './progress-types.js';

export interface ProgressRepository {
  get(userId: string): Promise<ProgressRecord | null>;
  save(record: ProgressRecord): Promise<void>;
}

export class InMemoryProgressRepository implements ProgressRepository {
  private readonly byUser = new Map<string, ProgressRecord>();

  async get(userId: string): Promise<ProgressRecord | null> {
    return this.byUser.get(userId) ?? null;
  }

  async save(record: ProgressRecord): Promise<void> {
    this.byUser.set(record.userId, { ...record });
  }
}

export class PrismaProgressRepository implements ProgressRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async get(userId: string): Promise<ProgressRecord | null> {
    const row = await this.prisma.progress.findUnique({ where: { userId } });
    return row
      ? {
          userId: row.userId,
          day: row.day,
          completedToday: row.completedToday,
          lastCompletedAt: row.lastCompletedAt,
          streak: row.streak,
        }
      : null;
  }

  async save(record: ProgressRecord): Promise<void> {
    const data = {
      day: record.day,
      completedToday: record.completedToday,
      lastCompletedAt: record.lastCompletedAt,
      streak: record.streak,
    };
    await this.prisma.progress.upsert({
      where: { userId: record.userId },
      create: { userId: record.userId, ...data },
      update: data,
    });
  }
}
