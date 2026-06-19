
# Command Prompt Journal — Day 2 AIDD Training

**Project:** TickFit — User Authentication feature
**Trainee:** KinGeonzon
**Date:** 2026-06-16
**Phases covered:** Phase 1 (Requirements Analysis + Spec Generation), Phase 2 (Planning & Issues)
**Repo:** framgia/sph-aidd-training

---

## Table of Contents

- [CP-1 — Analyze folder + AIDD Phase 1 standards](#cp-1--analyze-folder--aidd-phase-1-standards)
- [CP-2 — Discover repo state](#cp-2--discover-repo-state)
- [CP-3 — Generate requirements.md](#cp-3--generate-requirementsmd)
- [CP-4 — Generate spec.md](#cp-4--generate-specmd)
- [CP-5 — Generate issues.md](#cp-5--generate-issuesmd)
- [CP-6 — Create GitHub labels (PENDING)](#cp-6--create-github-labels-pending)
- [CP-7 — Create GitHub issues (PENDING)](#cp-7--create-github-issues-pending)
- [CP-8 — Re-audit deliverables against Phase 1 + Phase 2 standards](#cp-8--re-audit-deliverables-against-phase-1--phase-2-standards)
- [CP-9 — Rewrite issues.md to Phase 2 standard](#cp-9--rewrite-issuesmd-to-phase-2-standard)
- [CP-10 — Verify Phase 2 completion + produce Step 3 implementation plans](#cp-10--verify-phase-2-completion--produce-step-3-implementation-plans)
- [Status / Pending](#status--pending)

---

## CP-1 — Analyze folder + AIDD Phase 1 standards

| Field | Value |
|---|---|
| **ID** | CP-1 |
| **Type** | natural-language prompt (user → assistant) |
| **Intent** | Analyze the KinGeonzon project folder and the AIDD Phase 1 standards document, then scope and begin Day 2 work. A secondary agent is requested to track all command prompts. |

**Verbatim prompt:**

```
analyze the information within the KinGeonzon folder. Then
'/mnt/c/Users/kinth/Downloads/Phase 1 - Spec Generation - AI-Driven Development Standards.html'
analyze the contents of this and follow the requirements for day 2.
Another agent should keep track of all the command prompts made.
```

*(Accompanied by a Day 2 schedule image showing: Spec Generation + Planning & Issues; Templates — Requirements + Spec auth example; Hands-on track — Requirements → Spec → Issues.)*

**Output:** Scoped the Day 2 work to Phase 1 (Requirements Analysis + Spec Generation) and Phase 2 (Planning & Issues); selected User Authentication as the feature. Spawned a doc-writer subagent to maintain this prompt journal.

---

## CP-2 — Discover repo state

| Field | Value |
|---|---|
| **ID** | CP-2 |
| **Type** | shell / gh command |
| **Intent** | Confirm remote, auth status, existing Day2 files, and available labels before creating issues. |

**Verbatim commands:**

```bash
git remote -v
gh auth status
ls -la Day2/
gh label list
```

**Output:**
- Remote: `framgia/sph-aidd-training`
- gh authenticated as `kinthomasgeonzon` (repo scope)
- `Day2/` contained only `README.md` at time of check
- Labels `feature` and `day-3` were absent from the repo

---

## CP-3 — Generate requirements.md

| Field | Value |
|---|---|
| **ID** | CP-3 |
| **Type** | natural-language prompt (template-driven) |
| **Intent** | Produce `requirements.md` using the AIDD Requirements Analysis template for the User Authentication feature. |

**Verbatim prompt:**

```
Run the Requirements Analysis template on the User Authentication feature for TickFit.
Produce requirements.md covering: problem statement, goals & non-goals, actors,
user stories, in/out of scope, assumptions, non-functional constraints,
high-level acceptance criteria, and open questions (with proposed resolutions).
```

**Output:** `Day2/KinGeonzon/requirements.md`

---

## CP-4 — Generate spec.md

| Field | Value |
|---|---|
| **ID** | CP-4 |
| **Type** | natural-language prompt (template-driven) |
| **Intent** | Feed `requirements.md` into the AIDD Spec Generation template to produce a full Software Design Document. |

**Verbatim prompt:**

```
Feed requirements.md into the Spec Generation template. Produce spec.md in SDD format:
Functional Requirements (FR-001...), Non-Functional Requirements,
Given-When-Then scenarios per use case, Data Models,
API Specification (request/response/errors), Edge Cases,
and numbered Acceptance Criteria (AC-1, AC-2, ...).
No ambiguous terms; quantify all budgets.
```

**Output:** `Day2/KinGeonzon/spec.md`

---

## CP-5 — Generate issues.md

| Field | Value |
|---|---|
| **ID** | CP-5 |
| **Type** | natural-language prompt |
| **Intent** | Decompose spec.md into trackable GitHub issues (Phase 2 Planning) and produce ready-to-run `gh issue create` commands. |

**Verbatim prompt:**

```
From spec.md, produce issues.md: break the work into >=5 trackable GitHub issues.
Each issue: clear title, short description linking back to the relevant spec
acceptance criteria (AC-n), labels (feature, day-3), and an estimate.
Include ready-to-run `gh issue create` commands and a live-links table
to fill after creation.
```

**Output:** `Day2/KinGeonzon/issues.md` — 7 issues, each citing spec ACs, with `gh issue create` commands and a placeholder live-links table.

---

## CP-6 — Create GitHub labels (PENDING)

| Field | Value |
|---|---|
| **ID** | CP-6 |
| **Type** | gh command |
| **Intent** | Create the required labels on the shared cohort repo before creating issues. Updated after CP-9 to use the Phase 2 standard label set. |
| **Status** | **PENDING** — not yet executed; awaiting explicit user confirmation (shared repo write) |

**Verbatim commands:**

```bash
gh label create feature  --color 0E8A16 --description "New feature work"
gh label create day-3    --color 1D76DB --description "Scheduled for Day 3"
gh label create epic     --color 6E40C9 --description "Epic parent issue"
gh label create bff      --color 0075CA --description "Backend-for-Frontend layer"
gh label create frontend --color E4E669 --description "Frontend layer"
gh label create qa       --color D93F0B --description "Quality Assurance"
gh label create "difficulty: S"  --color C5DEF5 --description "Small effort"
gh label create "difficulty: M"  --color BFD4F2 --description "Medium effort"
gh label create "difficulty: L"  --color 0052CC --description "Large effort"
gh label create "difficulty: XL" --color 003366 --description "Extra-large effort"
```

**Output:** PENDING user confirmation.

---

## CP-7 — Create GitHub issues (PENDING)

| Field | Value |
|---|---|
| **ID** | CP-7 |
| **Type** | gh command |
| **Intent** | Create live GitHub issues on `framgia/sph-aidd-training` from the commands in `issues.md` (now Phase 2-compliant after CP-9). |
| **Status** | **PENDING** — not yet executed; awaiting explicit user confirmation (shared repo write) |

**Verbatim:** See the full `gh issue create` block in `Day2/KinGeonzon/issues.md` (Epic + 7 layer-split sub-issues).

```bash
# Example shape — Epic first, then sub-issues referencing #EPIC:
gh issue create \
  --title "[Epic] User Authentication — TickFit" \
  --body "[Epic body with Overview, User Stories, ACs, Expected Impact]" \
  --label "epic,feature,day-3"

gh issue create \
  --title "[AUTH-BFF-1] POST /auth/register endpoint" \
  --body "[Sub-issue body linking to #EPIC and spec ACs]" \
  --label "feature,bff,day-3,difficulty: M"
```

**Output:** PENDING user confirmation; issue URLs to be pasted into the live-links table in `issues.md`.

---

## CP-8 — Re-audit deliverables against Phase 1 + Phase 2 standards

| Field | Value |
|---|---|
| **ID** | CP-8 |
| **Type** | natural-language prompt (user → assistant) |
| **Intent** | re-audit deliverables against BOTH Phase 1 AND the newly-read Phase 2 standards HTML. |

**Verbatim prompt:**

```
before anything else, recheck if the information in these 'Phase 1 - Spec Generation' and 'Phase 2 - Planning & Issues' AIDD standards HTML are followed properly. afterwards, let's circle back to the main question.
```

**Output:** Phase 1 (requirements.md, spec.md) confirmed compliant. Phase 2 gap found — original issues.md followed the Day 2 README but missed the Phase 2 standard's Epic parent issue, layer-split BE/FE/BFF/QA sub-issues, standard labels (epic/feature/bff/frontend/qa/difficulty), and sprint planning.

---

## CP-9 — Rewrite issues.md to Phase 2 standard

| Field | Value |
|---|---|
| **ID** | CP-9 |
| **Type** | natural-language prompt (Phase 2 "Planning & Issue Management" template) |
| **Intent** | rewrite issues.md to the Phase 2 standard. |

**Verbatim prompt:**

```
Rewrite issues.md per the AIDD Phase 2 standard: Epic parent issue (Overview/Background, User Stories, Acceptance Criteria, Expected Impact); sub-issues split by layer with IDs [ID]-[BFF|FE|QA]-[Title], each linked to the Epic and tracing to spec ACs, including Implementation files, Type Definitions, Request/Response, DB Schema, Unit + Endpoint Tests, Notes; Phase 2 standard labels (epic, feature, bff, frontend, qa, difficulty: S/M/L/XL) plus the course day-3 label; Step 4 Sprint Planning with dependency chain + sprint backlog; updated gh label create + gh issue create commands (Epic first, sub-issues referencing #EPIC).
```

**Output:** Day2/KinGeonzon/issues.md rewritten — Epic + 7 layer-split sub-issues (3 BFF, 3 FE, 1 QA), dependency chain, 3-sprint backlog, corrected labels, ready gh commands.

---

## CP-10 — Verify Phase 2 completion + produce Step 3 implementation plans

| Field | Value |
|---|---|
| **ID** | CP-10 |
| **Type** | natural-language prompt (user → assistant + follow-up template) |
| **Intent** | verify whether EVERYTHING in Phase 2 was followed, then produce the missing Step 3 implementation plans. |

**Verbatim prompt:**

```
did you follow everything mentioned in phase two? — [gap found: Step 3 implementation plans not produced] — Generate the per-sub-issue implementation plans (Phase 2 Step 3). Keep consolidated (one file). Defer live GitHub issue creation.
```

**Output:** Created Day2/KinGeonzon/implementation-plans.md — a consolidated Step 3 design doc with one plan per sub-issue (BFF plans: Overview/Impl files/Type Defs/Req-Res/DB Schema/Test Plan/Mermaid data flow; FE plans: References/Foundation/Core Logic/UI & Polish/Testing; QA test plan). Design docs only (type definitions/interfaces, no implementation code).

> **CP-11 (follow-up):** Per `Day2/README.md`, today's required deliverables are only `requirements.md`, `spec.md`, `issues.md`. User chose to keep the 3 required files + this prompt log, and **`implementation-plans.md` was removed** to match README scope. `issues.md` references to it were reverted.

---

## Status / Pending

**issues.md is now Phase 2-compliant** (CP-9): it contains an Epic parent issue, 7 layer-split sub-issues (3 BFF, 3 FE, 1 QA), a dependency chain, a 3-sprint backlog, and corrected `gh issue create` commands.

**Scope trimmed to README (CP-11):** `implementation-plans.md` was created (CP-10) then **removed** because `Day2/README.md` only requires `requirements.md`, `spec.md`, `issues.md`. Folder now holds the 3 required deliverables + this prompt log.

**CP-6 and CP-7 remain PENDING.** User deferred live GitHub issue creation on the shared `framgia/sph-aidd-training` repo. Both commands write to the shared cohort repo and require explicit user confirmation before execution.

Once user confirms:
1. Run CP-6 to create all required Phase 2 labels.
2. Run CP-7 (the `gh issue create` commands in `issues.md`) — Epic first, then sub-issues referencing `#EPIC`.
3. Paste returned URLs into the live-links table in `issues.md`.
