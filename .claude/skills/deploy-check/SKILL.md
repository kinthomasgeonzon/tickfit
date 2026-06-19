---
name: deploy-check
description: Run TickFit's pre-deployment readiness gate (typecheck → test → build → secret scan) for backend-bff and/or frontend-app, then emit dated deployment notes. Use before opening a release PR, before merging to main/release, or whenever the user says "deploy", "ship", "release", "go live", or "is this ready to deploy".
---

# Deploy Check — TickFit Pre-Deployment Readiness Gate

Maps AIDD **Phase 5 · Step 5 (Verify Deployment)** to TickFit's actual npm scripts.
Goal: no service is deployed unless typecheck, tests, and build pass and no secret is
about to be committed. Output is a dated, checked-off deployment note.

## When to run

- Before opening a release PR or merging into `main` / `release/*`.
- On request: "deploy", "ship", "release", "is this ready", "deploy-check".

## Scope

Two deployable services. Pick the ones the user names; default to **both**.

| Service | Dir | Gate scripts (from package.json) |
|---------|-----|----------------------------------|
| Backend BFF | `backend-bff/` | `npm run typecheck` · `npm run test` · `npm run build` |
| Frontend App | `frontend-app/` | `npm run typecheck` · `npm run test` · `npm run build` |

> There is **no `lint` script** in this repo — do not invent one. The gate is
> typecheck + test + build + a secret scan. Do not add steps that aren't wired up.

## Steps

For each in-scope service, run in order and **stop the service's gate on first failure**:

1. **Install guard** — if `node_modules/` is missing, run `npm install` in that dir first.
2. **Typecheck** — `npm run typecheck`. Must exit 0.
3. **Test** — `npm run test` (Vitest, `vitest run`). All tests must pass; report counts.
4. **Build** — `npm run build`. Must produce artifacts with exit 0.
5. **Secret scan** — from the service dir, run:
   ```bash
   git diff --cached --name-only | grep -E '\.env' && echo "BLOCK: env file staged" || true
   grep -rEn '(secret|password|api[_-]?key|token)\s*[:=]\s*["\x27][^"\x27]{8,}' src --include='*.ts' | grep -vEi '(passwordHash|//|interface|type |import |\.test\.|placeholder)' || echo "no hardcoded secrets found"
   ```
   Treat any staged `.env*` or hardcoded literal credential as a **hard block**.

## Health-check hint (post-deploy, optional)

If the user has a running target, verify the auth service is alive per spec §6:
```bash
curl -f "$BASE_URL/api/auth/me" -H "Authorization: Bearer <token>" || echo "health check failed"
```

## Output — deployment note

Emit a markdown block the user can paste into the PR. Save to
`plans/reports/deploy-check-<YYYYMMDD-HHMM>.md` only if the user asks to persist it.

```markdown
## Deploy Check — <date>

| Service | Typecheck | Test | Build | Secrets | Verdict |
|---------|-----------|------|-------|---------|---------|
| backend-bff  | ✅/❌ | ✅ N passed | ✅/❌ | clean/BLOCK | GO / NO-GO |
| frontend-app | ... | ... | ... | ... | ... |

**Verdict:** GO / NO-GO
**Blockers:** <list, or "none">
**What to monitor after deploy:** auth p95 latency (spec NFR-Perf-1 ≤ 800ms),
  login 401 rate, `/api/auth/refresh` failures, error logs (no plaintext passwords).
```

## Rules

- Never report GO if any gate failed — be honest, list the exact failing step + output.
- Never skip or fake a test to go green (CLAUDE.md). If a test fails, surface it.
- Keep changes read-only — this skill verifies, it does not edit code.
