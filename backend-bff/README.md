# TickFit — Auth BFF (Day 3)

Email + password authentication service for TickFit. Built in **Phase 3 (Implementation)**
of the AIDD workflow from the approved spec.

- **Spec / source of truth:** [`../spec.md`](../spec.md) · **Requirements:** [`../requirements.md`](../requirements.md) · **Issues:** [`../issues.md`](../issues.md)
- **Scope of this build:** the *basic main feature* — **register + login (+ `/me`)**, i.e. the
  foundation of the BFF dependency chain (issues `1-BFF`, `2-BFF`).
- **Deferred (tracked, not built here):** `POST /refresh`, `POST /logout` token revocation
  (`3-BFF`), and the whole FE/QA track (`4-FE`…`7-QA`).

## Endpoints

| Method | Path | Result | Spec |
|--------|------|--------|------|
| POST | `/api/auth/register` | `201` → `{ user, accessToken }` + httpOnly refresh cookie | AC-1, AC-2, AC-3, AC-11 |
| POST | `/api/auth/login` | `200` → `{ user, accessToken }` + cookie · `401 INVALID_CREDENTIALS` | AC-4, AC-11 |
| GET | `/api/auth/me` | `200` → `{ user }` from `Authorization: Bearer <accessToken>` | FR-007 |
| GET | `/api/progress/today` | `200` → daily `ProgressState` (auth required) | TickFit core loop |
| POST | `/api/progress/complete` | `200` → updated state · `409 COOLDOWN_ACTIVE` / `DAY_COMPLETE` | TickFit core loop |
| GET | `/health` | `200` → `{ status: "ok" }` | — |

Error shape (spec §6): `{ "error": { "code": <AuthError>, "message": <string> } }`.

### TickFit core loop (`/api/progress`)

Auth-gated (Bearer access token). One `Progress` row per user (Prisma):
- **Cooldown pacing** — an exercise unlocks only `COOLDOWN_MIN` minutes after the last
  (default 45; set low in `.env` for testing). Completing during cooldown → `409 COOLDOWN_ACTIVE`.
- **No bingeing** — at most one completion per cooldown window; the daily bundle caps at 6
  (`409 DAY_COMPLETE`).
- **Streak** — first completion each day extends the streak; it resets after a missed day.
- **Day rollover** — counters reset on a new (UTC) day; the streak survives a consecutive day.

Logic is in `src/progress/progress-service.ts` (injectable clock → unit-tested).

## How it maps to the spec

- **Password policy** (≥ 8 chars, ≥ 1 letter + 1 number) — pure, unit-tested in
  `src/lib/credential-validation.ts` (NFR-Maint-1).
- **Hashing** — bcrypt cost ≥ 12; plaintext never stored, returned, or logged (FR-012 / AC-11).
- **Tokens** — short-lived access JWT in the response body (held in memory client-side);
  long-lived refresh JWT in an `httpOnly`, `SameSite=Strict` cookie (NFR-Sec-2).
- **Anti-enumeration** — unknown email and wrong password both return the same `401` (NFR-Sec-3).
- **Email normalization** — trim + lowercase before lookup/storage (EC-1).

## Architecture (BFF layering — Phase 3 §6)

```
controller (auth-controller.ts)   HTTP, cookies, error mapping
   └─ service (auth-service.ts)    business logic: validate → hash → persist → issue tokens
        ├─ password-hash.ts          bcrypt wrapper
        ├─ token-service.ts          JWT issue/verify
        ├─ user-repository.ts        UserRepository interface + InMemory impl (used by tests)
        └─ prisma-user-repository.ts Prisma/SQLite impl (used by the running server)
```

The **running server persists via Prisma to SQLite** (`data/tickfit.db` by default),
so users survive restarts. Tests inject the in-memory repo via `createApp({ authService })`,
so the endpoint/logic tests stay fast and isolated — swapping the store touches only `server.ts`.

## Run

```bash
npm install                # also runs `prisma generate` (postinstall)
cp .env.example .env        # set JWT secrets + DATABASE_URL
npm run db:push             # create the SQLite schema (data/tickfit.db)
npm run dev                 # tsx watch on PORT (default 4000)
npm test                    # vitest — 35 tests
npm run typecheck           # tsc --noEmit
```

Open <http://localhost:4000/> for the glass/sunset auth-tester UI (served same-origin).

## Database (Prisma + SQLite)

- ORM: **Prisma**. Schema: `prisma/schema.prisma` (`User` model → `users` table; spec §5).
- Connection: `DATABASE_URL` env. Default `file:../data/tickfit.db` (relative to `prisma/`,
  so it lands in the project-root `data/` dir). Provider is SQLite — no server to run.
- Create / sync schema: `npm run db:push`.
- Inspect with the Prisma Studio GUI:
  ```bash
  npm run db:studio        # opens a browser table editor on the users table
  ```
- Or query from a script:
  ```bash
  node --import tsx -e "import('@prisma/client').then(async({PrismaClient})=>{const p=new PrismaClient();console.table(await p.user.findMany({select:{id:true,email:true,createdAt:true}}));await p.\$disconnect();})"
  ```
- Reset: stop the server and `rm data/tickfit.db*`, then `npm run db:push`.

## Tests (46 passing)

- `progress-service.test.ts` — cooldown gating, streak, day rollover (controlled clock)
- `progress-endpoints.test.ts` — auth-gated today/complete + `409 COOLDOWN_ACTIVE`
- `prisma-user-repository.test.ts` — persist/find/normalize/duplicate against a temp SQLite DB
- `credential-validation.test.ts` — policy + email + normalization (AC-2, EC-1, EC-3)
- `password-hash.test.ts` — no plaintext, salted, verify (AC-11)
- `token-service.test.ts` — issue/verify, expired → `SESSION_EXPIRED` (FR-007, AC-8)
- `auth-endpoints.test.ts` — register/login/me happy + error paths (AC-1, AC-3, AC-4)
