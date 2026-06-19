# Code Review — Day-3 Auth BFF (TickFit)

> **AIDD Phase 4 · Step 2 (Code Review).** Reviewed with the `prompts/code-review.md`
> Few-Shot template. Scope: `Day4/KinGeonzon/backend-bff/src`. Format: `[severity] file:line — issue + fix`.
>
> - **Reviewer:** Kin Geonzon · **Date:** 2026-06-18

---

## Findings

- [important] `src/lib/http-error-handler.ts` — security-critical error boundary had only the
  malformed-JSON branch tested (68% stmts / 37.5% branch); the **413 and 500 paths were
  unverified**. A regression there silently re-opens BUG-001 (info disclosure). Fix: add
  branch-level tests for too-large and generic-error paths. **→ DONE this phase** (now 100%/100%).

- [nit] `src/lib/http-error-handler.ts:26-41 (pre-refactor)` — the spec §6 body
  `res.status(s).json({ error: { code, message } })` was hand-written in 4 branches (DRY).
  Fix: extract one `sendError(res, status, code, message)` serializer so the wire shape lives
  in a single place. **→ DONE this phase** (behavior unchanged, verified by suite).

- [important] `src/progress/progress-repository.ts:25-50` — `PrismaProgressRepository`
  (the real persistence path) is at 37.8% coverage because `createApp()` defaults to the
  in-memory repo, so tests never touch Prisma. Not a logic bug, but the production data path is
  unverified. Fix: add a DB-backed integration test (SQLite fixture) in a follow-up; tracked in
  `test-plan.md` §6, not blocking this feature.

- [nit] `src/auth/auth-service.ts:19,44` — `normalizeEmail(emailInput ?? '')` and
  `password ?? ''` defensively coerce nullish input that the controller/validation already
  guards. Harmless, but the empty-string-credential branch isn't exercised. Optional: a unit
  test asserting empty email/password → `WEAK_PASSWORD` / `INVALID_CREDENTIALS` would cover it.

- [nit] `src/app.ts:21-23` — default wiring constructs in-memory repos inline. Readable and
  correct for MVP; no change needed. Flagging only so the in-memory-vs-Prisma default is a
  conscious choice, not an oversight (it's why the Prisma repo shows low coverage).

## Verdict

**Approve with minor follow-ups.** Correctness, security (anti-enumeration, no hash leak, no
stack/path disclosure), and spec §6 error contract all hold. The one material gap — an
under-tested security boundary — was the flagged section and is fixed this phase (refactor +
tests, 100% coverage, no behavior change). Remaining items (Prisma path coverage, empty-input
unit tests) are non-blocking follow-ups recorded in `test-plan.md`.
