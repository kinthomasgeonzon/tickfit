# Planning & Issues — User Authentication (TickFit)

> **AIDD Phase 2 (Planning & Issue Management).** Transforms the approved [`spec.md`](./spec.md)
> into an **Epic → layer-split sub-issues → sprint backlog**, per the Phase 2 standard.
> Every sub-issue links to the Epic and traces back to spec **Acceptance Criteria (AC-n)**.
>
> - **Repo:** `framgia/sph-aidd-training` · **Author:** Kin Geonzon · **Date:** 2026-06-16
> - **Status:** Drafted. ⏳ **Live GitHub issues pending user confirmation** (shared repo).

---

## Labels (Phase 2 standard + course)

| Label | Color | Purpose | Exists? |
|-------|-------|---------|---------|
| `epic` | `#7057ff` | Mark Epic issues | ✅ as `good first issue` color clash — create distinct |
| `feature` | `#0075ca` | New feature | ❌ create |
| `bff` | `#ef6c00` | BFF (Node auth service) sub-issue | ❌ create |
| `frontend` | `#7b1fa2` | FE sub-issue | ❌ create |
| `qa` | `#c62828` | QA sub-issue | ❌ create |
| `difficulty: S` / `M` / `L` / `XL` | `#c5def5` | Scope: S(<1d) M(1–3d) L(3–5d) XL(>5d) | ❌ create |
| `day-3` | `#1d76db` | Course schedule (build Day 3) | ❌ create |

> TickFit's MVP backend is the **BFF** (`backend-bff`, Node) — there is no separate `backend`
> tier yet (CLAUDE.md), so the auth service sub-issues use the `bff` label.

```bash
gh label create epic        --color 7057ff --description "Epic parent issue" --force
gh label create feature     --color 0075ca --description "New feature" --force
gh label create bff         --color ef6c00 --description "BFF sub-issue" --force
gh label create frontend    --color 7b1fa2 --description "FE sub-issue" --force
gh label create qa          --color c62828 --description "QA sub-issue" --force
gh label create "difficulty: S" --color c5def5 --description "Scope < 1d" --force
gh label create "difficulty: M" --color c5def5 --description "Scope 1-3d" --force
gh label create "difficulty: L" --color c5def5 --description "Scope 3-5d" --force
gh label create day-3       --color 1d76db --description "Course schedule: build Day 3" --force
```

---

## EPIC — User Authentication

**Labels:** `epic`, `feature` · **File:** `Epic-User-Authentication.md`

### Overview — Background & Purpose
TickFit's MVP is offline-first and account-less; all progress (active bundle, streak, today's
progress, cooldown timestamps) lives only in one browser's `localStorage`. This Epic adds
email + password authentication so a user's TickFit state is tied to an identity and survives
across devices and cache clears, while **preserving the offline-first core loop**. Auth
establishes identity + session only; the cross-device data-merge engine is a separate feature.

### User Stories
- As a *visitor*, I want to **sign up** with email + password so my streak/progress persist beyond this browser. *(US1)*
- As a *registered user*, I want to **log in** so my TickFit state follows me to any device. *(US2)*
- As a *logged-in user*, I want to **stay logged in** across reloads so I'm not re-prompted daily. *(US3)*
- As a *logged-in user on a shared device*, I want to **log out** so the next person can't see/change my data. *(US4)*
- As a *user who mistypes credentials*, I want **specific, actionable errors**. *(US5)*
- As an *offline user*, I want the **core exercise loop to keep working**. *(US6)*

### Acceptance Criteria (Epic-level → detailed AC-1…AC-12 in `spec.md`)
- [ ] Visitor can register and is authenticated into the app *(AC-1, AC-2, AC-3)*
- [ ] Registered user can log in and see restored server state *(AC-4, AC-5)*
- [ ] Session persists across reload + silently refreshes; expiry routes to login *(AC-6, AC-7, AC-8)*
- [ ] Logout clears + revokes session; protected routes redirect *(AC-9)*
- [ ] Offline core loop unaffected; passwords never leaked *(AC-10, AC-11)*
- [ ] First-login local→server progress push *(AC-12)*
- [ ] All sub-issue tests pass

### Expected Impact
- **Cross-device retention** — streak/progress no longer lost on cache clear or device switch.
- **KPIs:** D1/D7 retention, streak-length distribution, % of users who register.

> **PM review gate:** confirm scope (≤ 10 sub-issues ✓ — 7 here), acceptance criteria, labels;
> then create the Epic issue and link sub-issues to it.

---

## Sub-issues (split by layer)

> ID format `[ID]-[LAYER]-[Title]`. Each links to the Epic and cites spec ACs. Detail sections
> reference `spec.md` (the source of truth) rather than restating it — no implementation code
> (Phase 2 scope).

### Overview table

| ID | Layer | Title | Labels | Difficulty | Traces to | Depends on |
|----|-------|-------|--------|-----------|-----------|------------|
| 1-BFF | bff | Register endpoint + password hashing | feature, bff, day-3 | M | AC-1, AC-2, AC-3, AC-11 | — |
| 2-BFF | bff | Login + JWT access/refresh issuance | feature, bff, day-3 | M | AC-4, AC-7, AC-11 | 1-BFF |
| 3-BFF | bff | Refresh + logout (token revocation) | feature, bff, day-3 | S | AC-7, AC-8, AC-9 | 2-BFF |
| 4-FE | frontend | Auth store + session persistence & silent refresh | feature, frontend, day-3 | M | AC-5, AC-6, AC-7, AC-8 | 2-BFF, 3-BFF |
| 5-FE | frontend | Sign-up / log-in / log-out UI + error states | feature, frontend, day-3 | M | AC-1–AC-4, AC-9, AC-10 | 4-FE |
| 6-FE | frontend | Protected routing + offline-safe gating | feature, frontend, day-3 | S | AC-9, AC-10 | 4-FE |
| 7-QA | qa | Auth E2E test plan + coverage | qa, day-3 | S | AC-1–AC-12 | 5-FE, 6-FE |

*(Epic + 7 sub-issues — exceeds the ≥ 5 DoD. #7-QA can be folded into per-sub-issue tests if needed.)*

---

#### 1-BFF — Register endpoint + password hashing
**Epic:** #EPIC · **Labels:** `feature`,`bff`,`day-3` · **`difficulty: M`** · **AC:** AC-1, AC-2, AC-3, AC-11
- **Overview:** `POST /api/auth/register` for `backend-bff`. Implements spec §6 register row.
- **Implementation (files):** `backend-bff/src/auth/register.controller`, `.../auth/auth.service`, `.../auth/password.hash`, `.../auth/user.repository`.
- **Type Definitions:** `User`, `AuthTokens`, `AuthError` — see spec §5.
- **Request/Response:** see spec §6 (`201` + cookie / `409 DUPLICATE_EMAIL` / `400 WEAK_PASSWORD`).
- **DB Schema:** `users(id uuid pk, email unique, password_hash, created_at, updated_at)`.
- **Unit Tests:** validation (AC-2), hashing never returns plaintext (AC-11), duplicate→409 (AC-3).
- **Endpoint Tests:** happy path 201 + cookie set (AC-1); duplicate 409; weak password 400.
- **Notes:** bcrypt cost ≥ 12 / argon2id. Resolve OQ6 (password policy). New table — **DB review required**.

#### 2-BFF — Login + JWT access/refresh issuance
**Epic:** #EPIC · **Labels:** `feature`,`bff`,`day-3` · **`difficulty: M`** · **AC:** AC-4, AC-7, AC-11
- **Overview:** `POST /api/auth/login`; verify hash, issue access + refresh tokens.
- **Implementation:** `.../auth/login.controller`, `.../auth/token.service`, `.../auth/jwt.config`.
- **Request/Response:** spec §6 (`200` + cookie / `401 INVALID_CREDENTIALS`).
- **Unit Tests:** valid → tokens; wrong password → 401 (AC-4); access TTL math (AC-7).
- **Endpoint Tests:** login success sets cookie; invalid creds 401.
- **Notes:** Resolve OQ5 (access/refresh TTLs). No plaintext in logs (AC-11).

#### 3-BFF — Refresh + logout (token revocation)
**Epic:** #EPIC · **Labels:** `feature`,`bff`,`day-3` · **`difficulty: S`** · **AC:** AC-7, AC-8, AC-9
- **Overview:** `POST /api/auth/refresh` + `POST /api/auth/logout`.
- **Request/Response:** spec §6 (`200` new access / `401 SESSION_EXPIRED`; logout `204`).
- **Unit Tests:** valid refresh → new token (AC-7); expired refresh → 401 (AC-8); revoke on logout (AC-9).
- **Endpoint Tests:** refresh + logout flows; revoked token rejected.
- **Notes:** Refresh token store/denylist for revocation.

#### 4-FE — Auth store + session persistence & silent refresh
**Epic:** #EPIC · **Labels:** `feature`,`frontend`,`day-3` · **`difficulty: M`** · **AC:** AC-5, AC-6, AC-7, AC-8
- **Overview:** Client `AuthState` store; restore session on boot; transparent refresh; restore TickFit state on login.
- **Implementation (files):** `frontend-app/src/store/auth-store.ts`, `src/lib/token-expiry.ts` (pure, unit-tested), `src/lib/auth-client.ts`, `src/hooks/use-auth.ts`.
- **Type Definitions:** `AuthState`, `AuthError` — spec §5.
- **Unit Tests:** expiry math (AC-7), boot-restore (AC-6), state restore on login (AC-5), refresh-expired → expired (AC-8).
- **Notes:** access token in memory; refresh via httpOnly cookie (spec NFR-Sec-2). Files < 200 lines (CLAUDE.md).

#### 5-FE — Sign-up / log-in / log-out UI + error states
**Epic:** #EPIC · **Labels:** `feature`,`frontend`,`day-3` · **`difficulty: M`** · **AC:** AC-1, AC-2, AC-3, AC-4, AC-9, AC-10
- **Overview:** Auth screens + map every `AuthError` to its specific message.
- **Implementation (files):** `src/features/auth/sign-up.tsx`, `.../log-in.tsx`, `.../log-out-button.tsx`, `.../auth-error-message.tsx`.
- **Unit Tests:** client validation (AC-2); each error renders its message (AC-3, AC-4, AC-10); in-flight disable (EC-2).
- **Notes:** offline message (AC-10); no generic fallback where cause is known (NFR-Usab-1).

#### 6-FE — Protected routing + offline-safe gating
**Epic:** #EPIC · **Labels:** `feature`,`frontend`,`day-3` · **`difficulty: S`** · **AC:** AC-9, AC-10
- **Overview:** Gate protected views; redirect to login when logged out; never block offline loop.
- **Implementation (files):** `src/app/protected-route.tsx`, `src/lib/auth-broadcast.ts` (cross-tab logout, EC-7).
- **Unit Tests:** logged-out → redirect (AC-9); offline core loop usable (AC-10); cross-tab logout (EC-7).
- **Notes:** auth must not block `lib/` cooldown/pacing loop.

#### 7-QA — Auth E2E test plan + coverage
**Epic:** #EPIC · **Labels:** `qa`,`day-3` · **`difficulty: S`** · **AC:** AC-1–AC-12
- **Overview:** End-to-end test plan covering all 5 use cases (UC-1…UC-5) + edge cases (EC-1…EC-9).
- **Implementation (files):** `frontend-app/e2e/auth.spec.ts` (or Vitest integration).
- **Test Plan:** register/login/refresh/logout/offline journeys; assert each AC; coverage not reduced.
- **Notes:** QA observer on DB-changing sub-issue (1-BFF).

---

## Step 4 — Sprint Planning

**Dependency chain:**
```
1-BFF → 2-BFF → 3-BFF ┐
                      ├→ 4-FE → 5-FE ┐
                      ┘        → 6-FE ┘ → 7-QA
```

**Sprint backlog (Day 3 build order):**
- **Sprint 1 (BFF foundation):** `1-BFF`, `2-BFF`, `3-BFF`
- **Sprint 2 (FE core):** `4-FE`, `5-FE`, `6-FE`
- **Sprint 3 (verify):** `7-QA`

Effort total ≈ 2×M + … → S+M+S (BFF) + 2×M+S (FE) + S (QA). Each sub-issue assigned to 1 dev.

---

## `gh` commands (run after confirmation)

```bash
# 1) Labels — see the gh label create block at top of this file, then:

# 2) Create the Epic first, capture its number:
gh issue create --repo framgia/sph-aidd-training \
  --title "[Epic] User Authentication (TickFit)" \
  --label epic --label feature \
  --body "See Day2/KinGeonzon/spec.md + requirements.md. Adds email+password auth (sign up/log in/log out) so TickFit state follows the user across devices while preserving the offline-first loop. Epic ACs map to spec AC-1..AC-12. Sub-issues: 1-BFF,2-BFF,3-BFF,4-FE,5-FE,6-FE,7-QA."
# -> note the returned issue number as <EPIC#>, then in each sub-issue body replace #EPIC.

# 3) Sub-issues (replace <EPIC#>):
gh issue create --repo framgia/sph-aidd-training \
  --title "[1-BFF] Register endpoint + password hashing" \
  --label feature --label bff --label day-3 --label "difficulty: M" \
  --body "Epic #<EPIC#>. Implements spec AC-1,AC-2,AC-3,AC-11 (spec §6 register). Hash bcrypt>=12/argon2id; duplicate->409; password never returned/logged. New users table -> DB review."

gh issue create --repo framgia/sph-aidd-training \
  --title "[2-BFF] Login + JWT access/refresh issuance" \
  --label feature --label bff --label day-3 --label "difficulty: M" \
  --body "Epic #<EPIC#>. Implements AC-4,AC-7,AC-11. POST /login; access+refresh tokens; 401 INVALID_CREDENTIALS. Resolve OQ5 (TTLs)."

gh issue create --repo framgia/sph-aidd-training \
  --title "[3-BFF] Refresh + logout (token revocation)" \
  --label feature --label bff --label day-3 --label "difficulty: S" \
  --body "Epic #<EPIC#>. Implements AC-7,AC-8,AC-9. POST /refresh (401 SESSION_EXPIRED when expired) + POST /logout (revoke,204)."

gh issue create --repo framgia/sph-aidd-training \
  --title "[4-FE] Auth store + session persistence & silent refresh" \
  --label feature --label frontend --label day-3 --label "difficulty: M" \
  --body "Epic #<EPIC#>. Implements AC-5,AC-6,AC-7,AC-8. Auth store, in-memory access token, boot-restore, silent refresh, restore TickFit state. Pure expiry logic in lib/ unit-tested."

gh issue create --repo framgia/sph-aidd-training \
  --title "[5-FE] Sign-up / log-in / log-out UI + error states" \
  --label feature --label frontend --label day-3 --label "difficulty: M" \
  --body "Epic #<EPIC#>. Implements AC-1,AC-2,AC-3,AC-4,AC-9,AC-10. Auth UI + client validation; every AuthError -> specific message; disable in-flight."

gh issue create --repo framgia/sph-aidd-training \
  --title "[6-FE] Protected routing + offline-safe gating" \
  --label feature --label frontend --label day-3 --label "difficulty: S" \
  --body "Epic #<EPIC#>. Implements AC-9,AC-10. Gate protected views + redirect; offline core loop never blocked; cross-tab logout."

gh issue create --repo framgia/sph-aidd-training \
  --title "[7-QA] Auth E2E test plan + coverage" \
  --label qa --label day-3 --label "difficulty: S" \
  --body "Epic #<EPIC#>. Covers AC-1..AC-12 across UC-1..UC-5 + EC-1..EC-9. E2E journeys; coverage not reduced."
```

## Live issue links

> Filled after creation (DoD: ≥ 5 live links, each tracing to an AC).

| ID | Issue | URL | AC |
|----|-------|-----|----|
| EPIC | User Authentication | https://github.com/framgia/sph-aidd-training/issues/32 | AC-1…AC-12 |
| 1-BFF | Register + hashing | https://github.com/framgia/sph-aidd-training/issues/34 | AC-1, AC-2, AC-3, AC-11 |
| 2-BFF | Login + JWT | https://github.com/framgia/sph-aidd-training/issues/35 | AC-4, AC-7, AC-11 |
| 3-BFF | Refresh + logout | https://github.com/framgia/sph-aidd-training/issues/36 | AC-7, AC-8, AC-9 |
| 4-FE | Auth store + persistence | https://github.com/framgia/sph-aidd-training/issues/37 | AC-5, AC-6, AC-7, AC-8 |
| 5-FE | Auth UI + errors | https://github.com/framgia/sph-aidd-training/issues/38 | AC-1–AC-4, AC-9, AC-10 |
| 6-FE | Protected routing | https://github.com/framgia/sph-aidd-training/issues/39 | AC-9, AC-10 |
| 7-QA | E2E test plan | https://github.com/framgia/sph-aidd-training/issues/40 | AC-1–AC-12 |

---

### Definition of Done
- [x] Phase 2 standard followed: **Epic** + **layer-split sub-issues** + standard **labels** + **sprint plan**
- [x] `requirements.md` complete, open questions listed
- [x] `spec.md` complete, numbered acceptance criteria
- [x] ≥ 5 sub-issues drafted, each linked to Epic + tracing to a spec AC
- [x] Epic (#32) + 7 GitHub issues (#34–#40) **created** and linked here
