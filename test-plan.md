# Test Plan — User Authentication BFF (TickFit)

> **AIDD Phase 4 · Step 1 (Create Test Plan).** Quality gate for the Day-3 auth feature.
> Scope: `Day4/KinGeonzon/backend-bff`. Tied to `spec.md` Acceptance Criteria (AC-n).
>
> - **Author:** Kin Geonzon · **Date:** 2026-06-18 · **Status:** Executed
> - **Test stack:** Vitest + Supertest (in-process app via `createApp()`), v8 coverage.
> - **Coverage target:** ≥ 90% statements / ≥ 85% branch on `src/**`; **100%** on the
>   security-critical global error boundary (`src/lib/http-error-handler.ts`).

---

## 1. What to test (mapped to acceptance criteria)

| Area | AC / spec ref | Cases (happy · edge · error) | Status |
|------|---------------|------------------------------|--------|
| Register success | AC-1, FR-001 | 201 + access token + refresh cookie | ✅ existing |
| Email normalization | EC-1 | trim + lowercase before lookup | ✅ existing |
| Duplicate email | AC-3, FR-003 | 409 `DUPLICATE_EMAIL`, no account created | ✅ existing |
| No hash leak | AC-11, FR-012 | password hash never in response body | ✅ existing |
| Login success | AC-4, FR-004 | 200 + token | ✅ existing |
| Wrong password | AC-4, FR-010 | 401 `INVALID_CREDENTIALS` | ✅ existing |
| Anti-enumeration | NFR-Sec-3 | unknown email → same 401 as wrong password | ✅ existing |
| `GET /me` | FR-006 | valid access token → current user | ✅ existing |
| Password policy | AC-2, FR-002 | boundary 8-char/1-number accepted, 7 rejected | ✅ existing (credential-validation) |
| **Error boundary — malformed body** | §6, EC-9, BUG-001 | 400 JSON, no stack/path leak | ✅ existing + extended |
| **Error boundary — oversized body** | EC-9 (16kb cap) | 413 JSON `{code,message}` | ➕ **added this phase** |
| **Error boundary — domain passthrough** | §6 | `ApiError` → status+code preserved; missing message → safe default | ➕ **added this phase** |
| **Error boundary — generic fallback** | §6, NFR-Rel-1 | unknown error → 500, internals not leaked | ➕ **added this phase** |

## 2. Test types & layers

- **Unit** — pure logic: `credential-validation`, `password-hash`, `token-service`,
  and the `httpErrorHandler` branch matrix (called directly with a mock `Response`).
- **Integration (HTTP)** — `auth-endpoints`, `progress-endpoints`, `error-handling`
  through the real Express stack (Supertest), incl. body-parser middleware paths.

## 3. Focus this phase — the global error boundary

The flagged section is `http-error-handler.ts` (the BUG-001 fix). It is **security-critical**
(prevents stack-trace / server-path disclosure) yet baseline coverage was **68% stmts /
37.5% branch** — only the malformed-JSON path was exercised. The 413 and 500 branches were
untested. Plan: refactor for DRY (single serializer), then cover every branch.

### Cases added
1. Domain error (`ApiError` 409) → spec §6 shape, status + code preserved. *(happy)*
2. Domain error with no message → falls back to `"Error"`. *(edge)*
3. `entity.parse.failed` / bare `SyntaxError` status 400 → 400 "valid JSON". *(error)*
4. `entity.too.large` / bare status 413 → 413 "too large". *(edge/error)*
5. Oversized real body (>16kb) end-to-end → 413 JSON. *(error, integration)*
6. Unknown error → 500 generic, no `/home/`, no raw message leak. *(error, security)*

## 4. Coverage — before → after (backend `src/**`)

| Scope | Stmts | Branch |
|-------|------:|-------:|
| **All files — before** | 92.17% | 84.67% |
| **All files — after** | **93.68%** | **88.96%** |
| `http-error-handler.ts` — before | 68.18% | 37.5% |
| `http-error-handler.ts` — after | **100%** | **100%** |

Test count: **47 → 55** (+8). Typecheck (`tsc --noEmit`) clean.

## 5. Regression-safety check

Per the exercise, the new tests were verified to **fail if behavior regresses**: mutating the
413 branch to return 400 produced **3 failing tests**; reverting restored green (10/10 in the
error-handling file, 55/55 overall).

## 6. Out of scope / not exercised (noted, not silently dropped)

- `PrismaProgressRepository` (37.8% cov) is unused by tests by design — `createApp()` defaults
  to the in-memory repos. Real DB persistence is a separate integration concern (needs a DB
  fixture); tracked as a follow-up, not a gap in this feature's logic.
- Frontend (`frontend-app`) auth UI has its own Vitest/RTL suite; this plan covers the BFF.
- NFR-Perf (p95 ≤ 800 ms) and NFR-Sec-4 (rate-limiting) are backend-hardening follow-ups.

## Unresolved questions
- Should a malformed body get a dedicated `MALFORMED_BODY` / `BAD_REQUEST` code instead of the
  generic `UNKNOWN`? (Carried over from `bug-report.md` — needs a spec revision to the
  `AuthError` union before the FE can branch on it.)
