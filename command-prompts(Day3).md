# Command History — Day 3 (Auth BFF session)

> Shell commands run during the Day-3 implementation session (TickFit auth BFF:
> feature → bug-fix → SQLite → Prisma). Grouped by phase, in execution order.
> Working dir unless noted: `Day3/KinGeonzon/backend-bff`.

---

## 0. Investigate inputs (Day3 folder + Phase 3 standard)

```bash
# Inspect the Phase 3 standards HTML + Day3 folder
ls -la "/mnt/c/Users/kinth/Downloads/Phase 3 - Implementation - AI-Driven Development Standards.html"
wc -c "/mnt/c/Users/kinth/Downloads/Phase 3 - Implementation - AI-Driven Development Standards.html"
cd "/mnt/c/Users/kinth/sph-aidd-training/Day3/KinGeonzon" && ls -la && git ls-files .
ls -la prompts/

# Extract readable text from the Phase 3 HTML (python helper)
~/.claude/skills/.venv/bin/python3   # strip tags -> /tmp/phase3.txt, print TDD/BFF sections

# Toolchain + branch check
node -v ; npm -v ; git branch --show-current
```

## 1. Feature: auth BFF (register / login / me)

```bash
# After writing package.json, tsconfig, src/* and tests/*
npm install
npm run typecheck
npm test
npm install -D @types/bcryptjs@2     # fix missing bcryptjs types
npm run typecheck

# Smoke test the running server
PORT=4111 node --import tsx src/server.ts &     # background
curl -s localhost:4111/health
curl -s -i -X POST localhost:4111/api/auth/register -H 'content-type: application/json' -d '{"email":"  Kin@Example.com ","password":"Move1234"}'
curl -s -o /dev/null -w '%{http_code}\n' -X POST localhost:4111/api/auth/login -H 'content-type: application/json' -d '{"email":"kin@example.com","password":"nope0000"}'
curl -s localhost:4111/api/auth/me
```

## 2. Bug-fix cycle (BUG-001: malformed JSON → HTML stack trace)

```bash
# Reproduce: malformed JSON body returns an HTML stack page (not the spec error shape)
PORT=4112 node --import tsx src/server.ts &
curl -s -i -X POST localhost:4112/api/auth/register -H 'content-type: application/json' -d '{"email":"kin@example.com", "password":'

# Red: failing regression test first
npx vitest run tests/error-handling.test.ts

# Green: after adding src/lib/http-error-handler.ts + app.use(...)
npx vitest run tests/error-handling.test.ts
npm test
npm run typecheck

# Verify fix on a live server
PORT=4113 node --import tsx src/server.ts &
curl -s -i -X POST localhost:4113/api/auth/register -H 'content-type: application/json' -d '{"email":"kin@example.com", "password":'
```

## 3. Persistence v1: SQLite via better-sqlite3 (later replaced by Prisma)

```bash
npm install better-sqlite3@^11
npm install -D @types/better-sqlite3@^7
npm run typecheck
npm test

# Prove persistence across a restart
DATABASE_FILE=./data/persist-test.db PORT=4115 node --import tsx src/server.ts &   # run 1: register
DATABASE_FILE=./data/persist-test.db PORT=4116 node --import tsx src/server.ts &   # run 2: login (200)
node -e "const D=require('better-sqlite3');const db=new D('./data/persist-test.db');console.log(db.prepare('SELECT id,email FROM users').all())"
rm -f data/persist-test.db data/persist-test.db-*
```

## 4. Persistence v2: switch to Prisma (SQLite provider)

```bash
# Swap deps
npm uninstall better-sqlite3 @types/better-sqlite3    # (failed on Windows mount; removed from package.json instead)
npm install -D prisma@^6
npm install @prisma/client@^6

# Generate client + create schema in the dev DB
npx prisma generate
npx prisma db push            # creates data/tickfit.db

npm run typecheck
npm test                      # 35 passing (incl. Prisma repo integration tests)

# Prove persistence across a restart (Prisma-backed)
PORT=4117 node --import tsx src/server.ts &   # run 1: register (201)
PORT=4118 node --import tsx src/server.ts &   # run 2: login after restart (200)

# Inspect rows via the Prisma client
node --import tsx -e "import('@prisma/client').then(async({PrismaClient})=>{const p=new PrismaClient();console.log(await p.user.findMany({select:{id:true,email:true,createdAt:true}}));await p.\$disconnect();})"
```

## Handy scripts (package.json)

```bash
npm run dev          # tsx watch server on PORT (default 4000) — serves API + UI at /
npm start            # run server once (no watch)
npm test             # vitest run (35 tests)
npm run typecheck    # tsc --noEmit
npm run db:push      # prisma db push — create/sync SQLite schema
npm run db:studio    # prisma studio — GUI to inspect the users table
```

> Notes: server logs `listening on http://localhost:<PORT>`; stop with Ctrl+C.
> The frontend tester lives at `public/index.html`, served same-origin at `/`.
