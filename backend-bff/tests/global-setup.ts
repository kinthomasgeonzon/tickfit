// Vitest global setup: sync the Prisma schema into the Postgres test DB once before
// the suite (not per file). Per-test isolation is handled by `deleteMany` in the
// integration tests. Provider is PostgreSQL (matches prod), so there is no local DB
// file to clean up — `db push` reconciles the schema idempotently.
import { execSync } from 'node:child_process';
import { TEST_DB_URL } from './test-db.js';

export default function setup(): void {
  // Push the Prisma schema into the test DB (client already generated via postinstall).
  execSync('npx prisma db push --skip-generate --accept-data-loss', {
    env: { ...process.env, DATABASE_URL: TEST_DB_URL },
    stdio: 'ignore',
  });
}
