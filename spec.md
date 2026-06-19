# Specification — User Authentication (TickFit)

> **AIDD Phase 1 · Step 2 (Fetch & Synthesize Spec).** Single source of truth for Day 3
> implementation. **SDD format**: Functional Requirements (FR-nnn), Non-Functional
> Requirements, Given-When-Then scenarios, Data Models, API Specification, Edge Cases,
> and numbered **Acceptance Criteria (AC-n)**.
>
> - **Feature:** User Authentication (sign up / log in / log out)
> - **Requirements source:** [`requirements.md`](./requirements.md)
> - **Author:** Kin Geonzon · **Date:** 2026-06-16 · **Status:** Draft (pending approval)

---

## 1. Overview

Add email + password authentication to TickFit so a user's TickFit state (active bundle,
streak, today's progress, cooldown timestamps) is tied to an identity and survives across
devices and browser-cache clears. Auth establishes **identity + session only**; the
cross-device data-merge engine is a separate feature. The **offline-first core loop must
keep working** regardless of auth state.

## 2. Functional Requirements

| ID | Requirement | Priority | Traces to |
|----|-------------|----------|-----------|
| **FR-001** | A visitor can register with email + password; on success they are authenticated and routed into the app. | Must | US1, G1 |
| **FR-002** | Registration validates email format and password policy (≥ 8 chars, ≥ 1 letter + 1 number) before submit. | Must | US1, OQ6 |
| **FR-003** | Registration rejects an already-registered email with a specific, non-enumerating message. | Must | US1 |
| **FR-004** | A registered user can log in with email + password and receive a session. | Must | US2, G2 |
| **FR-005** | On successful login, the client restores the user's server-side TickFit state. | Must | US2, G2 |
| **FR-006** | The session persists across page reload / app restart without re-prompting login. | Must | US3, G4 |
| **FR-007** | Sessions use a short-lived access token + longer-lived refresh token; the client silently refreshes an expired access token. | Must | A3, OQ5 |
| **FR-008** | A logged-in user can log out; session is cleared client-side and revoked server-side. | Must | US4, G3 |
| **FR-009** | Protected views are inaccessible when logged out and redirect to login. | Must | US4 |
| **FR-010** | Every defined failure shows a specific, actionable error (invalid creds, duplicate email, weak password, network error, expired session). | Must | US5 |
| **FR-011** | The offline core exercise loop functions regardless of auth/network state; auth actions that need network fail clearly without blocking the loop. | Must | US6, G5 |
| **FR-012** | Passwords are hashed server-side (bcrypt/argon2); plaintext is never stored, returned, or logged. | Must | A4, NFR-Sec |
| **FR-013** | On a visitor's first successful registration, locally-stored progress is pushed to the new account. | Should | US1, OQ4 |

## 3. Non-Functional Requirements

| ID | Category | Requirement (measurable) |
|----|----------|--------------------------|
| **NFR-Sec-1** | Security | Passwords hashed with bcrypt (cost ≥ 12) or argon2id. No plaintext at rest, in transit logs, or responses. |
| **NFR-Sec-2** | Security | All auth traffic over HTTPS only. Refresh token in `httpOnly`, `Secure`, `SameSite=Strict` cookie; access token held in memory. |
| **NFR-Sec-3** | Security | Auth error messages do not reveal whether an email exists (anti-enumeration), except where registration must report a duplicate — use a generic-but-actionable phrasing. |
| **NFR-Sec-4** | Security | Login endpoint is rate-limited (e.g. ≤ 10 attempts / 5 min / IP) — requirement noted; backend-hardening follow-up. |
| **NFR-Perf-1** | Performance | Login and register API respond within **p95 ≤ 800 ms** under nominal load. |
| **NFR-Perf-2** | Performance | Session restoration on app boot adds **≤ 100 ms** to time-to-interactive. |
| **NFR-Rel-1** | Reliability | An auth/network failure never crashes the app or blocks the local exercise loop. |
| **NFR-Usab-1** | Usability | Each error state maps to one specific message; no generic fallback where a precise cause is known. |
| **NFR-Maint-1** | Maintainability | Validation + token-expiry logic is pure, lives in `lib/`, unit-tested; components < 200 lines (CLAUDE.md). |

## 4. Use Cases — Given-When-Then Scenarios

### UC-1 — Register (FR-001, FR-002, FR-003, FR-013)
```gherkin
Scenario: Successful registration
  Given a visitor on the sign-up screen
  And no account exists for "kin@example.com"
  When they submit email "kin@example.com" and password "Move1234"
  Then an account is created
  And they are authenticated and routed to the app home
  And any local TickFit progress is pushed to the new account

Scenario: Duplicate email
  Given an account already exists for "kin@example.com"
  When a visitor submits sign-up with "kin@example.com"
  Then registration is rejected
  And a specific message "That email is already registered — try logging in" is shown
  And no new account is created

Scenario: Weak password rejected before submit
  Given a visitor on the sign-up screen
  When they enter password "move" (too short, no number)
  Then the submit is blocked
  And an inline message states the password policy (≥ 8 chars, 1 letter + 1 number)
```

### UC-2 — Log in (FR-004, FR-005, FR-010)
```gherkin
Scenario: Successful login restores state
  Given a registered user with saved server state (streak = 5)
  When they log in with correct credentials
  Then a session is issued
  And the app shows their restored state (streak = 5)

Scenario: Invalid credentials
  Given a registered user
  When they log in with a wrong password
  Then login fails
  And a message "Email or password is incorrect" is shown
  And no session is issued
```

### UC-3 — Session persistence & refresh (FR-006, FR-007)
```gherkin
Scenario: Stay logged in across reload
  Given a logged-in user
  When they reload the app
  Then they remain authenticated without re-entering credentials

Scenario: Silent access-token refresh
  Given a logged-in user whose access token has expired
  And whose refresh token is still valid
  When they perform an authenticated action
  Then the client silently obtains a new access token
  And the action succeeds without a visible re-login

Scenario: Refresh token expired
  Given a logged-in user whose refresh token has also expired
  When they perform an authenticated action
  Then they are logged out and routed to login
  And a message "Your session expired — please log in again" is shown
```

### UC-4 — Log out (FR-008, FR-009)
```gherkin
Scenario: Logout clears session
  Given a logged-in user on a shared device
  When they log out
  Then the session is cleared client-side and revoked server-side
  And protected views are no longer accessible
  And navigating to a protected view redirects to login
```

### UC-5 — Offline resilience (FR-011)
```gherkin
Scenario: Core loop works offline
  Given a user with no network connection
  When they open TickFit and complete an unlocked exercise
  Then the exercise is recorded locally and the progress ring updates
  And the app does not crash or block on auth

Scenario: Auth action while offline
  Given an unauthenticated user with no network
  When they attempt to log in
  Then the attempt fails fast with "You're offline — connect to log in"
  And the local exercise loop remains usable
```

## 5. Data Models

```ts
// User (server)
interface User {
  id: string;            // uuid
  email: string;         // unique, lowercased
  passwordHash: string;  // bcrypt/argon2 — never serialized to the client
  createdAt: string;     // ISO-8601
  updatedAt: string;     // ISO-8601
}

// Session token pair
interface AuthTokens {
  accessToken: string;   // JWT, short-lived (e.g. 15 min) — held in memory
  refreshToken: string;  // opaque/JWT, long-lived (e.g. 7–30 days) — httpOnly cookie
}

// Auth state (client store)
interface AuthState {
  status: 'anonymous' | 'authenticating' | 'authenticated' | 'expired' | 'error';
  user: Pick<User, 'id' | 'email'> | null;
  error: AuthError | null;
}

type AuthError =
  | 'INVALID_CREDENTIALS'
  | 'DUPLICATE_EMAIL'
  | 'WEAK_PASSWORD'
  | 'NETWORK_ERROR'
  | 'SESSION_EXPIRED'
  | 'UNKNOWN';
```

## 6. API Specification

> Base path: `/api/auth`. JSON over HTTPS. Errors use a consistent shape:
> `{ "error": { "code": <AuthError>, "message": <string> } }`.

| Method | Path | Purpose | Auth |
|--------|------|---------|------|
| POST | `/api/auth/register` | Create account, return user + set refresh cookie + access token | none |
| POST | `/api/auth/login` | Authenticate, return user + set refresh cookie + access token | none |
| POST | `/api/auth/refresh` | Exchange valid refresh cookie for a new access token | refresh cookie |
| POST | `/api/auth/logout` | Revoke refresh token, clear cookie | access token |
| GET | `/api/auth/me` | Return current user from access token | access token |

**Examples**

```http
POST /api/auth/register
{ "email": "kin@example.com", "password": "Move1234" }

201 Created
Set-Cookie: refreshToken=...; HttpOnly; Secure; SameSite=Strict
{ "user": { "id": "u_123", "email": "kin@example.com" },
  "accessToken": "eyJ..." }

409 Conflict
{ "error": { "code": "DUPLICATE_EMAIL",
             "message": "That email is already registered — try logging in" } }
```

```http
POST /api/auth/login
{ "email": "kin@example.com", "password": "wrong" }

401 Unauthorized
{ "error": { "code": "INVALID_CREDENTIALS",
             "message": "Email or password is incorrect" } }
```

| Endpoint | Success | Failure codes |
|----------|---------|---------------|
| register | 201 | 400 WEAK_PASSWORD · 409 DUPLICATE_EMAIL |
| login | 200 | 401 INVALID_CREDENTIALS |
| refresh | 200 | 401 SESSION_EXPIRED |
| logout | 204 | 401 (no/invalid access token) |
| me | 200 | 401 (no/invalid access token) |

## 7. Edge Cases

- **EC-1** — Email case/whitespace: trim + lowercase before lookup; `Kin@Example.com ` == `kin@example.com`.
- **EC-2** — Double-submit on register/login (rapid clicks): disable button while in flight; idempotent client handling.
- **EC-3** — Password at boundary (exactly 8 chars, exactly one number) is accepted; 7 chars rejected.
- **EC-4** — Network drops mid-login: surface `NETWORK_ERROR`, no partial session, retry allowed.
- **EC-5** — Access token expires mid-session: one transparent refresh attempt; on refresh failure → `SESSION_EXPIRED` → login.
- **EC-6** — Logout when already offline: clear client session optimistically; queue/skip server revoke; never block UI.
- **EC-7** — Two tabs open: logout in one tab logs out the others (broadcast via storage event).
- **EC-8** — Visitor with local progress registers: local state pushed once; subsequent logins pull server state (merge is out of scope).
- **EC-9** — Very long inputs / injection attempts: server validates + length-caps; never reflects raw input into errors.

## 8. Acceptance Criteria

> Numbered, testable, traceable. Day-3 issues map back to these (see `issues.md`).

- **AC-1** — Submitting valid new email + policy-compliant password creates an account, returns 201, sets a refresh cookie, returns an access token, and routes the user into the app. *(FR-001, UC-1)*
- **AC-2** — Email format and password policy (≥ 8 chars, ≥ 1 letter + 1 number) are validated client-side before submit, with an inline policy message on failure. *(FR-002, UC-1)*
- **AC-3** — Registering an existing email returns 409 `DUPLICATE_EMAIL` with the specified message and creates no account. *(FR-003, UC-1)*
- **AC-4** — Valid login returns 200 with user + access token and sets the refresh cookie; invalid credentials return 401 `INVALID_CREDENTIALS` with the specified message and no session. *(FR-004, FR-010, UC-2)*
- **AC-5** — After successful login, the client restores and displays the user's server-side TickFit state. *(FR-005, UC-2)*
- **AC-6** — A logged-in user remains authenticated after a full page reload without re-entering credentials. *(FR-006, UC-3)*
- **AC-7** — An expired access token with a valid refresh token is silently refreshed; the in-flight authenticated action then succeeds with no visible re-login. *(FR-007, UC-3)*
- **AC-8** — When the refresh token is also expired, the user is logged out, routed to login, and shown the `SESSION_EXPIRED` message. *(FR-007, UC-3)*
- **AC-9** — Logout clears the client session, calls `POST /logout` to revoke server-side, and afterward any protected route redirects to login. *(FR-008, FR-009, UC-4)*
- **AC-10** — With no network, the core exercise loop (unlock → Done → progress ring) works and the app never crashes on auth; an offline login attempt fails fast with the offline message. *(FR-011, UC-5)*
- **AC-11** — Passwords never appear in any response body, log line, or stored field except as a salted hash. *(FR-012, NFR-Sec-1)*
- **AC-12** — On a visitor's first registration, pre-existing local TickFit progress is pushed to the new account. *(FR-013, UC-1, EC-8)*

---

### Approval checklist (Phase 1 · Step 4)
- [x] Every FR has a Given-When-Then scenario
- [x] API spec complete (request / response / errors)
- [x] Data models defined
- [x] Edge cases documented
- [x] Acceptance criteria clear & measurable
- [x] No ambiguous terminology ("fast", "many", "soon") — budgets quantified
- [ ] UI design integrated from Figma *(N/A this exercise — no Figma source)*
- [ ] Approved by PM + BrSE (pending)
