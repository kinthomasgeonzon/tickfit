# Prompt: Commit Message (Few-Shot pattern)

**When:** turning a staged diff into a Conventional Commit. Examples pin the format and tone far better than describing the spec — and stop AI references or vague subjects from creeping in.

---

```
Write a Conventional Commit message for the staged changes in the TickFit repo.
Match the exact style of the examples. Output ONLY the commit message — no preamble.

Rules:
- Format: `type(scope): subject` — types: feat, fix, docs, refactor, test, chore, perf.
- Scope = the affected area (cooldown, session, bundle, progress, pwa, deps). Omit if broad.
- Subject: imperative mood, lower-case, no trailing period, ≤ 72 chars.
- Body (optional, wrap ~72 cols): WHY the change, not a restatement of the diff. Bullet with `-`.
- Footer: `Fixes #<issue>` / `Refs #<issue>` when relevant; `BREAKING CHANGE:` if applicable.
- No AI references, no "as requested", no co-author trailers.

<example>
Input: cooldown unlock compared a ms diff against a minutes value; fixed unit + added boundary test.
Output:
fix(cooldown): compare elapsed time in matching units

`now - lastCompletedAt` is milliseconds but was compared against
cooldownMin directly, unlocking exercises ~60x too early.

- Convert cooldownMin to ms before the gate check
- Add boundary test for the first unlock at windowStart

Fixes #142
</example>

<example>
Input: extracted inline pacing math from bundle-picker into lib/pacing.ts with unit tests.
Output:
refactor(bundle): move pacing math out of the picker component

Keeps UI presentational and the pacing logic pure/testable per CLAUDE.md.

- Add lib/pacing.ts with unit tests
- bundle-picker.tsx now consumes the helper
</example>

<example>
Input: bumped vite to 5.2 and updated lockfile.
Output:
chore(deps): bump vite to 5.2
</example>

<diff>
{{paste `git diff --staged` or a summary of staged changes}}
</diff>

Output (same style as the examples): the commit message only.
```
