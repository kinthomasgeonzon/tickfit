# Bug Report — BUG-001: Malformed JSON body returns an HTML stack trace

> **AIDD Phase 3 · Bug Fixing template** (Reproduce → Diagnose → Fix → Verify).
> Found while testing the Day-3 auth BFF against the spec's error contract.
>
> - **Component:** `Day3/KinGeonzon/backend-bff` (TickFit auth BFF)
> - **Severity:** High — information disclosure (leaks server paths) + breaks the API error contract
> - **Spec refs:** §6 (consistent error shape), EC-9 (never reflect raw input), NFR-Rel-1, NFR-Usab-1
> - **Author:** Kin Geonzon · **Date:** 2026-06-17 · **Status:** Fixed & verified

---

## 1. Reproduce

**Steps**
1. Start the BFF: `PORT=4113 npm start`.
2. Send a request to a real endpoint with a **malformed JSON body** but a JSON content-type:
   ```bash
   curl -i -X POST localhost:4113/api/auth/register \
     -H 'content-type: application/json' \
     -d '{"email":"kin@example.com", "password":'   # truncated / invalid JSON
   ```

**Observed (before fix)**
```
HTTP/1.1 400 Bad Request
Content-Type: text/html; charset=utf-8

<!DOCTYPE html> ... <pre>SyntaxError: Unexpected end of JSON input
    at JSON.parse (<anonymous>)
    at parse (/mnt/c/Users/kinth/.../node_modules/body-parser/lib/types/json.js:92:19)
    ... full stack trace with absolute server paths ...</pre>
```

**Expected (per spec §6)**
```
HTTP/1.1 400 Bad Request
Content-Type: application/json
{ "error": { "code": "...", "message": "..." } }
```

**Impact**
- Breaks the spec §6 contract: not every error is `{ error: { code, message } }` → clients that parse the error shape crash on this path.
- **Information disclosure:** leaks absolute filesystem paths and dependency internals (violates EC-9 "never reflects raw input into errors"; a security smell).
- Non-actionable HTML where a precise message is possible (NFR-Usab-1).

## 2. Diagnose

- **Hypothesis:** Express's body-parser (`express.json()`) throws a `SyntaxError` (`type: 'entity.parse.failed'`) when the body isn't valid JSON. With no application error handler, the error reaches Express's **default** `finalhandler`, which renders an HTML page — and includes the stack outside production.
- **Confirmed root cause:** `src/app.ts` mounted the JSON parser and routes but **registered no error-handling middleware** (the 4-arg `(err, req, res, next)` form). So any thrown/forwarded error — not just parse errors — escaped the spec's JSON error contract.

This is a **root-cause** gap (missing global error boundary), not a one-off: a too-large body (`413`) or any unexpected throw had the same failure mode.

## 3. Fix

Minimal change addressing the root cause — add a single global error handler and mount it last.

- **New:** `src/lib/http-error-handler.ts` — maps `AuthError` → its status + code; body-parser `entity.parse.failed`/`SyntaxError` → `400 { code: UNKNOWN, message: "Request body must be valid JSON" }`; `entity.too.large`/`413` → `413`; everything else → `500 { code: UNKNOWN, message: "Something went wrong" }`. Never serializes the error object or stack.
- **Changed:** `src/app.ts` — `app.use(httpErrorHandler)` after the routes.

No change to the happy paths or existing error responses (still produced by the controller's `sendAuthError`).

## 4. Verify

**Regression test (Red → Green):** `tests/error-handling.test.ts`
- Asserts a malformed body returns `400`, `content-type: application/json`, a populated `{ error: { code, message } }`, and that the raw response contains no `SyntaxError` / `node_modules` / server path.
- Failed before the fix (got `text/html`); passes after.

**Live re-run of the exact repro (after fix)**
```
HTTP/1.1 400 Bad Request
Content-Type: application/json; charset=utf-8
{"error":{"code":"UNKNOWN","message":"Request body must be valid JSON"}}
```

**Full suite:** `npm test` → **31 passed** (was 29; +2 regression tests). `npm run typecheck` → clean.
Control: valid `POST /register` still returns `201`.

---

### Unresolved questions
- The spec's `AuthError` union has no `BAD_REQUEST`/`MALFORMED_BODY` code, so a parse failure is reported as `UNKNOWN`. If the FE wants to branch on it, consider adding a dedicated code in a spec revision.
