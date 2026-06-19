// Prisma URL for the throwaway test database (used by the Prisma repo integration
// test + global setup). The datasource provider is PostgreSQL (matches prod/Render),
// so tests run against a real Postgres. Point TEST_DATABASE_URL at any disposable
// Postgres; the default matches the docker one-liner in the deploy notes:
//   docker run -d --name tickfit-test-pg -e POSTGRES_PASSWORD=postgres \
//     -e POSTGRES_DB=tickfit_test -p 5433:5432 postgres:16
export const TEST_DB_URL =
  process.env.TEST_DATABASE_URL ??
  'postgresql://postgres:postgres@localhost:5433/tickfit_test?schema=public';
