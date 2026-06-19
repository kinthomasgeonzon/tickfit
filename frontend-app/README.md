# TickFit — Frontend (Day 3)

React + TypeScript + Vite client for the TickFit auth BFF: a **login / sign-up** page
with inline validation and a **main hub** after login.

- Pairs with the API in [`../backend-bff`](../backend-bff). In dev, Vite proxies `/api`
  to the BFF on `:4000`, so the browser stays same-origin (cookies + fetch, no CORS).

## Run

```bash
# 1) start the API (separate terminal)
cd ../backend-bff && npm install && npm run db:push && npm run dev   # http://localhost:4000

# 2) start the frontend
npm install
npm run dev          # http://localhost:5173
```

Open <http://localhost:5173/>. Build for production: `npm run build` (output in `dist/`).

## Structure

```
src/
├── app.tsx                      # session state; switches auth screen ↔ hub
├── main.tsx                     # React entry
├── index.css                    # glass / sunset / shine visual system
├── types.ts                     # PublicUser, AuthMode
├── lib/
│   ├── credential-validation.ts # pure validators (mirror the BFF)
│   ├── auth-api.ts              # fetch wrapper for /api/auth/*
│   └── auth-errors.ts           # map AuthError code → friendly placed message
└── components/
    ├── auth-view.tsx            # login / sign-up form + inline errors
    └── main-hub.tsx             # progress ring + streak + today's bundle
```

## Behaviour (traces to spec.md)

- **Client validation** before submit: email format, password policy (≥ 8 chars,
  a letter + a number), confirm-match — inline per field (FR-002, EC-1/EC-3).
- **Server-error mapping**: `DUPLICATE_EMAIL`/`WEAK_PASSWORD` → inline; `INVALID_CREDENTIALS`/
  `SESSION_EXPIRED` → form banner (FR-010, NFR-Usab-1).
- Access token kept **in memory** only (NFR-Sec-2); password show/hide; in-flight button
  lock (EC-2); offline-aware submit (UC-5).
- After login → **main hub** wired to `/api/progress`: real per-user progress, cooldown-gated
  "Mark exercise done" with a live countdown, streak, and the day's bundle. State persists in
  the DB; a `SESSION_EXPIRED` response routes back to login.

## Notes

- Styling is plain CSS (the bespoke glassmorphism). Tailwind (per CLAUDE.md) can be layered
  in later without changing component structure.
