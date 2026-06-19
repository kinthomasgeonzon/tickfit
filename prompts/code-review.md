# Prompt: Code Review (Few-Shot pattern)

**When:** reviewing a diff/PR and you want a consistent, scannable output every time. The example fixes the format better than describing it.

---

```
Review the following changes for the TickFit web app (React + TypeScript).
Group findings by severity and use the exact format shown in the example.

Review against, in priority order:
1. [blocking] Correctness — meets acceptance criteria; logic, edge cases, error handling. Esp. cooldown/pacing and time/timezone math.
2. [blocking] Security — input validation, secrets, injection, unsafe data handling.
3. [important] Tests — happy/edge/error cases covered; coverage not reduced; no skipped or fake tests.
4. [important] Conventions (CLAUDE.md) — file naming & structure; pacing logic in lib/ not components; files < 200 lines; TS strict (no stray `any`); DRY.
5. [nit] Style/readability — names, comments, small cleanups.

<example>
Input: a hook that unlocks the next exercise using `Date.now() - last > cooldown` with cooldown in minutes.
Output:
- [blocking] use-cooldown.ts:21 — unit mismatch: `cooldown` is minutes but compared to a ms diff. Multiply by 60_000.
- [important] use-cooldown.ts:18 — no test for the window-start boundary (first exercise). Add one.
- [important] bundle-picker.tsx:33 — pacing math inline in the component; move to lib/ and unit-test (CLAUDE.md).
- [nit] use-cooldown.ts:12 — rename `t` → `lastCompletedAt` for readability.
Verdict: request changes.
</example>

<diff>
{{paste diff or PR reference}}
</diff>

Output (same format as the example): findings as `- [severity] file:line — issue + concrete fix`,
then a one-line Verdict (approve / request changes). Be specific; a human makes the final call.
```
