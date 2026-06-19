# Prompt Library — TickFit

Reusable, refined prompts for this project. Each demonstrates a prompt pattern. Copy, fill the `{{placeholders}}`, and run. Examples are tailored to TickFit (React/TS, cooldown pacing) but the patterns transfer to any task.

## Library

| Prompt | Pattern | Use for |
|--------|---------|---------|
| [feature-implementation.md](feature-implementation.md) | **XML-structured** | Multi-part tasks where context, task, and constraints must not blur together |
| [debug-root-cause.md](debug-root-cause.md) | **Chain-of-Thought** | Diagnosis/debugging where reasoning steps matter (e.g. pacing/time bugs) |
| [code-review.md](code-review.md) | **Few-Shot** | Tasks needing a consistent output shape (reviews, structured reports) |
| [commit-message.md](commit-message.md) | **Few-Shot** | Turning a staged diff into a Conventional Commit with consistent format |

## Which pattern fits which situation

- **XML / tagged structure** — when a prompt bundles several distinct inputs (background, the actual ask, rules, examples). Tags like `<context>`, `<task>`, `<constraints>` stop the model confusing reference material with instructions. Best for implementation specs and anything long. *TickFit use:* "implement the cooldown unlock logic" — separate the domain rules from the task.
- **Chain-of-Thought ("think step by step")** — when correctness depends on reasoning: debugging, root-cause analysis, trade-offs, time/timezone logic. Make the model reason before concluding so wrong assumptions surface early. Costs tokens; skip for trivial asks. *TickFit use:* "why does the next exercise unlock early across DST?"
- **Few-Shot (1–3 examples)** — when you need a specific, repeatable output format or tone. 1–3 examples beat prose. Best for reviews, classification, commit messages, structured data. *TickFit use:* consistent PR review output.

> Rule of thumb: **structure with XML, reason with CoT, standardize with Few-Shot.** They compose — a strong implementation prompt is often XML-structured *and* contains a few-shot example.
