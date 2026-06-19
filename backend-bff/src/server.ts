// Process entry point. Wires the Prisma-backed repository and binds the app to a port.
// (createApp's default repo stays in-memory so tests run fast and isolated; the real
// process persists to the SQLite DB configured via DATABASE_URL.)
import { createApp } from './app.js';
import { AuthService } from './auth/auth-service.js';
import { PrismaUserRepository } from './auth/prisma-user-repository.js';
import { ProgressService } from './progress/progress-service.js';
import { PrismaProgressRepository } from './progress/progress-repository.js';
import { prisma } from './lib/prisma-client.js';

const port = Number(process.env.PORT ?? 4000);
const authService = new AuthService(new PrismaUserRepository(prisma));
const progressService = new ProgressService(new PrismaProgressRepository(prisma));

const server = createApp({ authService, progressService }).listen(port, () => {
  // eslint-disable-next-line no-console
  console.log(`TickFit auth BFF listening on http://localhost:${port}`);
});

// Close the DB connection cleanly on shutdown.
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    server.close(() => {
      void prisma.$disconnect().finally(() => process.exit(0));
    });
  });
}
