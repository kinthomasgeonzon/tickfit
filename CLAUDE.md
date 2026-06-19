# Project Instructions for Claude Code — TickFit

> Single source of truth for how Claude works on this project. Read this first; follow it without being re-told. This repo (`coding-standards/`) is the AI-config + standards hub; the app lives in sibling repos (`frontend-app`, `backend-bff`, `shared-framework`).

## Project Overview

- **Name:** TickFit
- **What it is:** A web app that drip-feeds a daily set of short exercises across the user's working day. Anti-binge **cooldown pacing** — each exercise unlocks only after a cooldown (default 45 min) since the last one. Goal: fight prolonged sitting with frequent small movement, not one big workout.
- **Core loop:** pick a bundle → set active window → exercises unlock by cooldown → tap Done → daily progress ring + streak.
- **Brief:** `plans/260615-1602-hourmove-exercise-app/project-brief.md`.

## Tech Stack

- **Frontend (MVP):** React + TypeScript (strict) + Vite + Tailwind CSS. PWA (service worker + Web Notifications API).
- **State:** lightweight store (Zustand or React Context). Persist to `localStorage` for MVP (no account).
- **Testing:** Vitest + React Testing Library.
- **Data:** bundles/exercises as static JSON in `shared-framework` (MVP); `backend-bff` (Node) added later for accounts/sync.

## Conventions

### Naming
- Files: **kebab-case** (`bundle-picker.tsx`, `use-cooldown.ts`, `day-session.ts`).
- React components: PascalCase in code (`BundlePicker`), kebab-case filenames.
- Branches: `feature/<issue#>-<slug>`, `fix/<issue#>-<slug>`. Commits: **Conventional Commits**, no AI references.

### Structure (frontend-app)
```
src/
├── components/      # presentational UI (one folder per component)
├── features/        # feature slices (bundle, session, progress)
├── hooks/           # reusable hooks (use-cooldown, use-notifications)
├── lib/             # pure helpers (pacing math, time)
├── data/            # bundle/exercise JSON + types (mirrors shared-framework)
└── store/           # app state
```
- Keep files small and focused (< 200 lines). Pure logic (cooldown/pacing) lives in `lib/` and is unit-tested.
- Edit existing files — never create duplicate "enhanced" versions.

## Commands (run in `frontend-app/`)

- **Install:** `npm install`
- **Dev:** `npm run dev`
- **Build:** `npm run build`
- **Test:** `npm run test` (Vitest) · watch: `npm run test -- --watch`
- **Lint:** `npm run lint` (ESLint) · **Format:** `npm run format` (Prettier)

> Always run lint + test before opening a PR. Don't skip or fake tests to go green.

## Domain Rules (must hold)

- **Cooldown gating:** an exercise unlocks only when `now - lastCompletedAt >= cooldownMin`. The first unlocks at `windowStart`.
- **No bingeing:** never allow completing two exercises inside one cooldown window.
- **Missed slot:** roll forward; show a soft "behind pace" state — never hard-forfeit mid-day.
- **Offline-first:** core loop works with no network (localStorage).
- **Honor-system completion** for MVP; optional countdown timer. No sensors/rep detection yet.

## How to Work an Issue (default flow)

1. Read the issue + brief. Restate goal & acceptance criteria.
2. Reuse existing components/hooks/lib before adding new (DRY).
3. **TDD** for pacing/cooldown logic: failing test first, then minimal code.
4. Run lint + test; fix until green.
5. Summarize changes, edge cases (window boundaries, DST, midnight rollover), follow-ups. Open a PR.

## Do / Don't

**Do**
- Keep the cooldown/pacing logic pure and well-tested (it's the heart of the app).
- Handle time edge cases: window start/end, day rollover, timezone, cooldown == 0.
- Keep changes minimal and focused (YAGNI, KISS, DRY).
- Use `prompts/` and `.claude/commands/` for repeatable work.

**Don't**
- ❌ Commit secrets, `.env*`, or `.claude/settings.local.json`.
- ❌ Let UI components own pacing math — put it in `lib/` and test it.
- ❌ Invent exercise data, fake timers, or shortcuts to pass tests.
- ❌ Build out-of-scope features (accounts, social, sensors) during MVP.

## Slash Commands (`.claude/commands/`)
`/generate-epic` · `/generate-sub-issues` · `/implement` (TDD) · `/review-pr` · `/generate-test-plan` · `/fix-bug` · `/feedback`

## Prompt Library (`prompts/`)
Refined, reusable prompts (XML-structured, Chain-of-Thought, Few-Shot). See `prompts/README.md` for which pattern fits which situation.
