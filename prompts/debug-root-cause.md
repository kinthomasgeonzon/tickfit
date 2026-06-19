# Prompt: Debug Root Cause (Chain-of-Thought pattern)

**When:** a bug, test failure, or unexpected behavior where the *reasoning* matters. Asking for explicit steps surfaces wrong assumptions before a fix is written.

---

```
<problem>
Symptom: {{what's observed}}
Expected: {{what should happen}}
Repro steps: {{steps}}
Relevant files/logs: {{paths or paste}}
</problem>

Think step by step. Do NOT jump to a fix.

1. Reproduce: confirm the exact failing path. State observed vs expected.
2. Hypotheses: list plausible causes, most-likely first, with reasoning.
3. Evidence: for each hypothesis, what in the code/logs supports or refutes it?
4. Root cause: name the single underlying cause (not the symptom). Explain why.
5. Fix: the minimal change. Add a failing test that reproduces the bug FIRST.
6. Regression check: what else could this change affect? List related edge cases.

Only after step 4 do you propose code. If evidence is insufficient, say what you'd
inspect next instead of guessing.

<fix_standards>
The fix must:
- Target the root cause, not the symptom — no band-aids or silencing.
- Ship with the regression test from step 5 (fails before, passes after).
- Pass the full gate: lint, format, type-check, and the ENTIRE test suite green.
- Follow CLAUDE.md conventions; cover the related edge cases from step 6.
- Add no invented data and skip no tests to go green.
</fix_standards>
```
