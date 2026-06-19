# MCP & Agent Skills — TickFit (Day 5)

> **AIDD Phase 5–6 lab.** Apply MCP and an Agent Skill to a real TickFit task.
> Day-4 shipped feature under test: **User Authentication** (`backend-bff`, `frontend-app`).
> Author: Kin Geonzon · Date: 2026-06-19

---

## 1. MCP Integration — `tickfit-db` (SQLite) — WIRED & USED

**What:** A project-scoped MCP server that gives Claude live, query-level access to TickFit's
real database (`backend-bff/data/tickfit.db`, SQLite via Prisma).

**Config (committed, `.mcp.json` at project root — project scope, shared with team):**
```json
{ "mcpServers": { "tickfit-db": {
  "command": "npx", "args": ["-y", "mcp-server-sqlite-npx", "backend-bff/data/tickfit.db"] } } }
```
Equivalent CLI: `claude mcp add tickfit-db --scope project -- npx -y mcp-server-sqlite-npx backend-bff/data/tickfit.db`

**What it lets the AI do that it couldn't before:** read the running app's data — confirm an
account row, audit how passwords are stored, count users/progress rows — instead of only
reasoning about source code. Exposes tools: `read_query`, `write_query`, `create_table`,
`list_tables`, `describe_table`.

**Verified live this session** — server handshakes over stdio (`initialize` →
`serverInfo: sqlite-manager 0.8.0`) and answered real queries:
- `list_tables` → `users`, `progress`
- `describe_table users` → `id, email, password_hash, created_at, ...`
- `SELECT count(*) FROM users` → **32 rows**

**Real task run — verify AC-11 (no plaintext passwords) against production data:**
```sql
SELECT substr(password_hash,1,4) algo, count(*) n, min(length(password_hash)) minlen
FROM users GROUP BY algo;
-- → [{ "algo":"$2a$", "n":32, "minlen":60 }]

SELECT count(*) FROM users WHERE password_hash NOT LIKE '$2%' OR length(password_hash) < 50;
-- → 0
```
**Result:** all 32 stored credentials are bcrypt `$2a$` hashes (len 60); **0 plaintext/short**.
AC-11 / NFR-Sec-1 confirmed against the live DB, not just unit tests.

> Note: `tickfit.db` holds real data — keep it git-ignored; only `.mcp.json` is committed.

---

## 2. Agent Skill — `deploy-check` (proposal + wired)

| Field | Value |
|-------|-------|
| **Name** | `deploy-check` |
| **Trigger** | "deploy" / "ship" / "release" / "is this ready to deploy"; before a release PR or merge to `main`/`release/*` |
| **What it automates** | TickFit's Phase 5 Step-5 *Verify Deployment* gate, mapped to the repo's real npm scripts: `typecheck → test → build → secret scan`, per service |
| **Expected output** | A dated, checked-off **deployment note** (GO / NO-GO table per service + "what to monitor") ready to paste into the PR |

Lives at `.claude/skills/deploy-check/SKILL.md`. Matches the **actual** scripts — there is no
`lint` script in this repo, so the skill does not invent one.

---

## 3. Wired Up — gate run on BOTH services (real, not simulated)

## Deploy Check — 2026-06-19

| Service | Typecheck | Test | Build | Secrets | Verdict |
|---------|-----------|------|-------|---------|---------|
| backend-bff | ✅ exit 0 | ✅ **55 passed** (8 files) | ✅ exit 0 | clean | **GO** |
| frontend-app | ✅ exit 0 | ✅ **23 passed** (3 files) | ✅ exit 0 (153 kB, gzip 49.6 kB) | clean* | **GO** |

**Verdict:** **GO** for both services.
**Blockers:** none.
**Evidence:** BE `tsc --noEmit` 0 · `vitest run` 55/55 (AC-1/3/4/11, anti-enumeration, cooldown
409) · build 0. FE `tsc --noEmit` 0 · `vitest run` 23/23 (cooldown, auth-view, credential
validation) · `vite build` 0.
*FE secret-scan matches were UI validation copy strings (`"Use at least 8 characters…"`), not
credentials — false positives, no real secret.
**What to monitor after deploy:** auth p95 latency (NFR-Perf-1 ≤ 800 ms), login 401 rate,
`/api/auth/refresh` failure rate, error logs contain no plaintext passwords (AC-11 — now also
DB-verified via `tickfit-db` MCP).

---

## 4. Results note — what worked / didn't / improve

**What worked**
- The SQLite MCP wired in minutes and proved its worth immediately: AC-11 was previously only
  unit-tested; via MCP I confirmed all 32 *real* rows are bcrypt-hashed — a check the AI simply
  could not do before.
- `deploy-check` mapped to real scripts (typecheck/test/build, no phantom `lint`) → both
  services gated green first try (55 + 23 = 78 tests).
- MCP + Skill compose cleanly: skill returns GO; MCP answers "is the live data actually safe?".

**What didn't / limits**
- Secret scan is a regex heuristic — it false-positived on FE UI copy and could false-negative on
  base64/obfuscated secrets.
- The SQLite MCP exposes `write_query` — powerful but risky on a prod DB; should be run
  read-only or against a replica.
- A monitoring MCP (Sentry/Datadog) is still only a future step — no live error/latency feed yet,
  so the post-deploy "what to monitor" list isn't auto-checked.

**What I'd improve**
- Swap the regex secret scan for `gitleaks`/`trufflehog`.
- Restrict the MCP DB user to read-only for verification use; keep writes out of the agent path.
- Add an optional post-deploy health-check step (`curl /api/auth/me` → assert 200) to close the
  Phase-5 Step-5 loop, and later add a Sentry MCP so `deploy-check` can fail NO-GO on open P1s.

---

### Definition of Done
- [x] `mcp-and-skills.md` with one MCP integration + one skill proposal
- [x] MCP integration **wired & used on a real task** (`tickfit-db` SQLite → AC-11 verified, 32 rows)
- [x] Agent Skill applied to a real task — both services gated (78/78 tests green)
- [x] Results note: what worked, what didn't, what to improve
