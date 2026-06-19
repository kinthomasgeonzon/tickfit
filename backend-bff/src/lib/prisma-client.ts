// Shared PrismaClient singleton for the running server. Reads DATABASE_URL from the
// environment (see .env). Tests construct their own client against a temp DB instead.
import { PrismaClient } from '@prisma/client';

export const prisma = new PrismaClient();
