# Requirements Analysis — User Authentication (TickFit)

> **AIDD Phase 1 · Step 1 (Gather Requirements).** Source of truth for the spec.
> Produced with the **Requirements Analysis** template. Feeds `spec.md`.
>
> - **Feature:** User Authentication (sign up / log in / log out)
> - **Project:** TickFit — see `Day1/KinGeonzon/CLAUDE.md`
> - **Author:** Kin Geonzon · **Date:** 2026-06-16 · **Status:** Draft (pending review)

---

## 1. Problem Statement

TickFit's MVP is **offline-first and account-less** — a user's bundle choice, daily
progress, streak, and cooldown state live only in `localStorage` on one device/browser.
This blocks three things the product needs after MVP:

- **Continuity across devices** — a user who starts a day on their phone cannot continue
  on their laptop; clearing browser data wipes their streak.
- **Durable streaks** — streak is TickFit's core retention mechanic, yet today it is as
  fragile as a single browser cache.
- **A foundation for sync/accounts** — `backend-bff` (planned) needs an identity to attach
  per-user data to.

Authentication is the **enabling feature** that turns TickFit from a single-device toy
into a product whose progress follows the user.

## 2. Goals & Non-Goals

### Goals
- **G1** — A new user can create an account with email + password.
- **G2** — A returning user can log in and recover their server-side TickFit state
  (active bundle, streak, today's progress, cooldown timestamps).
- **G3** — A logged-in user can log out on a shared device, leaving no session behind.
- **G4** — Sessions persist across reloads/app restarts so daily users are not re-prompted
  to log in every visit.
- **G5** — Auth must not break the **offline-first core loop**: an unauthenticated or
  offline user can still do exercises locally; their data syncs/merges on next login.

### Non-Goals (this feature)
- **NG1** — Social / OAuth login (Google, Apple). Future enhancement.
- **NG2** — Password-less / magic-link / OTP login.
- **NG3** — Multi-factor authentication (MFA).
- **NG4** — Roles, permissions, teams, or admin accounts (TickFit is single-user).
- **NG5** — The actual cross-device **data-sync/merge engine** — auth only establishes
  identity + session; conflict-merge logic is a separate feature.
- **NG6** — Account deletion / GDPR export flows (tracked separately for Day 5 hardening).

## 3. Actors

| Actor | Description | Goals |
|-------|-------------|-------|
| **Visitor (unauthenticated)** | Using TickFit with no account; data in `localStorage`. | Try the app; optionally create an account to persist progress. |
| **Registered user** | Has an account; may be logged in or out. | Log in to sync progress; log out on shared devices. |
| **TickFit frontend (PWA)** | React client. | Hold session, gate UI, call auth API, keep offline loop working. |
| **Auth service (backend-bff)** | Node BFF issuing/verifying credentials & sessions. | Register, authenticate, issue/refresh/revoke tokens. |

## 4. User Stories

- **US1** — As a *visitor*, I want to **sign up** with email + password so my streak and
  progress are saved beyond this browser.
- **US2** — As a *registered user*, I want to **log in** so my TickFit state follows me to
  any device.
- **US3** — As a *logged-in user*, I want to **stay logged in** across reloads so I'm not
  re-prompted every day.
- **US4** — As a *logged-in user on a shared device*, I want to **log out** so the next
  person can't see or change my data.
- **US5** — As a *user who mistypes credentials*, I want **clear, specific error feedback**
  so I know whether to retry, reset, or sign up.
- **US6** — As an *offline user*, I want the **core exercise loop to keep working** so a
  dropped connection doesn't block my movement breaks.

## 5. Scope

### In Scope
- Email + password **registration** with validation and duplicate-email handling.
- Email + password **login** issuing a session.
- **Logout** clearing the session client- and server-side.
- **Session persistence** across reloads (token storage + restoration on app boot).
- **Session expiry & refresh** (short-lived access token + longer-lived refresh).
- **Auth-aware routing/UI**: gated vs. public views; logged-in vs. logged-out affordances.
- **Error states**: invalid credentials, duplicate email, weak password, network failure,
  expired session.
- Graceful behavior when **offline** (core loop continues; auth actions queue/deny clearly).

### Out of Scope
- Everything in **Non-Goals (§2)**.
- Email verification & "forgot password" reset flow — **deferred but tracked** as an open
  question (likely a Day 4/5 follow-up).
- Rate-limiting / brute-force lockout infrastructure (NFR noted; impl. is backend hardening).

## 6. Assumptions

- **A1** — `backend-bff` (Node) exists or will be stood up to host the auth API; the
  frontend talks to it over HTTPS.
- **A2** — Credentials are **email + password**; email is the unique identifier.
- **A3** — Sessions use **JWT**: short-lived access token + refresh token (industry-standard,
  matches the AIDD auth worked example).
- **A4** — Passwords are **hashed** server-side (bcrypt/argon2); plaintext is never stored
  or logged.
- **A5** — Per the project's offline-first rule, **local progress is the source of truth
  while offline** and reconciles to the server on login (merge engine out of scope here).
- **A6** — One account = one human user (no shared/family accounts in MVP).
- **A7** — Modern evergreen browsers with Web Crypto / secure storage available (PWA target).

## 7. Constraints (Non-Functional, summarized)

- **Security** — OWASP-aligned: hashed passwords, no secret logging, HTTPS-only, tokens not
  in plain `localStorage` if avoidable (prefer `httpOnly` cookie for refresh token).
- **Performance** — auth calls (login/register) respond within a clear budget (target p95
  ≤ 800 ms) so the gate doesn't feel slow.
- **Reliability/Offline** — auth failure or no network must **never** crash or block the
  local exercise loop (G5).
- **Usability** — every error state is specific and actionable; no generic "something went
  wrong" where a precise message is possible.
- **Maintainability** — pure logic (validation, token expiry math) lives in `lib/`, unit-
  tested; UI components stay thin (CLAUDE.md rule, files < 200 lines).

## 8. Acceptance Criteria (high level → expanded as AC-n in spec.md)

- A visitor can register, is logged in immediately, and lands in the app.
- A registered user can log in and see their restored server state.
- A logged-in user stays logged in across a reload.
- A logged-in user can log out; protected views become inaccessible afterward.
- All defined error states show specific, actionable messages.
- The offline core loop is unaffected by auth state.

## 9. Open Questions

> Listed per the Requirements Analysis template — must be resolved (or explicitly deferred)
> before the spec is approved.

- **OQ1** — **Password reset / "forgot password":** in MVP scope or deferred? (Affects
  whether email-sending infra is needed now.) *Proposed: defer to Day 5; record as Non-Goal.*
- **OQ2** — **Email verification:** require a verified email before first login, or allow
  unverified use? *Proposed: allow unverified for MVP; verification later.*
- **OQ3** — **Token storage:** access token in memory + refresh token in `httpOnly` cookie,
  or both in `localStorage`? (Security vs. PWA/offline simplicity trade-off.) *Proposed:
  in-memory access + httpOnly-cookie refresh.*
- **OQ4** — **Local→server merge on first login:** if a visitor built local progress *then*
  signs up, do we push local state up, pull server state down, or merge? *Proposed: on first
  login, push local state to a fresh account; true merge is the separate sync feature.*
- **OQ5** — **Session lifetime:** access-token TTL (e.g. 15 min) and refresh-token TTL
  (e.g. 7/30 days)? Needs a product call balancing security vs. "don't re-prompt daily users."
- **OQ6** — **Password policy:** minimum length / complexity? *Proposed: ≥ 8 chars, at least
  one letter + one number; no max-length cap below 64.*
- **OQ7** — **Rate-limiting/lockout:** in this feature or backend-hardening follow-up?
  *Proposed: follow-up; note the requirement here.*

---

### Review checklist (Requirements Analysis)
- [x] Problem clearly stated
- [x] Goals **and** non-goals explicit
- [x] All actors identified
- [x] In/out of scope drawn
- [x] Assumptions documented
- [x] Open questions listed with proposed resolutions
- [ ] Reviewed & approved by PM/BrSE (pending)
