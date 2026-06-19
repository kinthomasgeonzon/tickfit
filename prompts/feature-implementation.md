# Prompt: Feature Implementation (XML-structured pattern)

**When:** implementing a feature/issue with non-trivial context. XML tags keep background, the ask, the standards, and the quality gates from blurring together.

---

```
<context>
Project: {{project name}} — authoritative conventions in CLAUDE.md (and ./docs standards).
Relevant files: {{paths}}
Spec / issue: {{issue URL or summary}}
</context>

<task>
{{One clear sentence: what to build.}}
Acceptance criteria:
- {{criterion 1}}
- {{criterion 2}}
</task>

<standards>
Coding:
- Follow CLAUDE.md conventions (file naming, project structure, commit format).
- Keep files focused and < 200 lines; extract helpers/hooks. Pure logic in lib/ (e.g. pacing math), not in components.
- TypeScript strict — no `any` without a written reason. Self-documenting names; comment non-obvious logic.
- DRY / KISS / YAGNI. Edit existing files; never create duplicate "enhanced" versions.
- Validate inputs; handle errors and edge cases. Never log or commit secrets.
QA:
- TDD — write the failing test first, then minimal code.
- Tests cover happy path, edge cases, AND error scenarios.
- No invented data, mocks, cheats, or skipped tests to go green.
</standards>

<task_flow>
1. Restate goal + acceptance criteria in your words. If anything is ambiguous, STOP and ask — don't guess.
2. List the files you'll add/change and why.
3. Write failing tests for the acceptance criteria + edge cases.
4. Implement the minimal code to pass them.
5. Run the full gate below; fix until everything is green.
6. Summary: changes, edge cases handled, follow-ups.
</task_flow>

<definition_of_done>
All must pass before calling it done:
- [ ] Lint clean (`npm run lint`)
- [ ] Formatted (`npm run format`)
- [ ] Type-check clean (`tsc --noEmit` / build)
- [ ] All tests green incl. new ones (`npm run test`); coverage not reduced
- [ ] No file > 200 lines without justification
- [ ] No secrets, no fake data, no skipped tests
- [ ] Acceptance criteria demonstrably met
</definition_of_done>
```
