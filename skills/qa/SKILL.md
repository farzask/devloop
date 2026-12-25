---
name: qa
description: devloop step 6. A senior SQA engineer (Opus) tests the whole product end to end against every requirement, the design, the frontend, the backend and the database. Defects are fixed on the spot through fix PRs, then a release report goes to the user for approval. Use only inside a devloop project, when /devloop:start routes here or the user runs this step by name.
---

> Part of devloop. If `.devloop/state.json` does not exist in this project, stop and tell the user to run `/devloop:start` first.

# Step 6: QA and release

**Goal:** proof, not opinion, that the merged product meets every approved requirement and the
approved design, and that nothing found along the way is left unfixed without the user knowing.

Per-task testing already happened in the build loop. This step tests the **whole system** as
users will meet it.

## 1. Full test pass (qa-engineer agent)

Spawn `devloop:qa-engineer` (`model: opus`) on an up-to-date `main`, with the paths to
`requirements.md`, `design.md`, `plan.md` and `.devloop/qa/`. Brief: run every area below, write
the missing automated tests into the repo, and write `.devloop/qa/release.md`.

| Area | What is tested |
|------|----------------|
| Requirements | Every FR and NFR, through its acceptance criteria. Result: pass, fail or not testable (with reason). |
| E2E journeys | Every core journey from a clean database, in a real browser (Playwright), at 360px and 1280px |
| Frontend | Forms (valid, invalid, boundary and empty input), navigation, back button and refresh, empty, loading and error states, offline or slow-network behavior |
| Backend/API | Every endpoint in the contract: status codes, validation errors, auth required, **authorization** (user A cannot read or change user B's data), rate limits if specified |
| Database | Migrations from empty, constraints and cascades, transactions under failure, seed is dev-only, no N+1 queries on main screens |
| Security | Injection (SQL, NoSQL, command), XSS, CSRF where cookies are used, secrets absent from repo and frontend bundle, dependency audit (`npm audit` / `pip-audit` or the stack equivalent), security headers |
| Design | Screens match `design.md` and the prototype; **bans grep** below returns nothing |
| Accessibility | Keyboard-only run of every journey, visible focus, labels, contrast of the real palette, reduced-motion respected |
| Performance | The design's budgets (LCP, INP, CLS) measured on main screens, with the tool and the numbers |

**Bans grep** (run on `frontend/` source, excluding `node_modules`):
`gradient(`, `bg-gradient`, `9999px`, `rounded-full`, `border-radius: 50%`, and absolutely positioned
decorative elements using `blur(`. Each hit is a defect unless it is an avatar circle.

## 2. Defect report format

Each defect in `release.md`:

```markdown
### D-07 [blocker | major | minor] <title>
- Requirement: FR-004 (or design section, or "security")
- Steps to reproduce: 1. ... 2. ...
- Expected: ...   Actual: ...
- Evidence: test name and output, or screenshot path
```

No evidence, no defect. "Might be" findings go in a separate "To check" list.

## 3. Fix on the spot

For each blocker and major (and minors the user wants fixed): group related defects into one fix
task `FIX-n`, then run it through the build loop (branch `fix/FIX-n-<slug>`, builder, checks, QA
re-test of the defect **and** a regression run, fresh eyes, PR, user merges). Then re-run the
affected areas of the full pass.

At most 3 full rounds. If blockers remain after that, stop and show the user what is left and why
(human gate).

## 4. Release report (human gate)

Send the user `.devloop/qa/release.md` summarized:
- requirement coverage: X of Y pass, with any not-testable items and their reasons
- defects found, fixed and open by severity
- test totals per layer and the commands to re-run them
- performance and accessibility numbers
- known limits (collected ponytail `shortcut:` comments)

Ask: **"Approve this release?"** On yes: `gates.release_approved = true`, `node = "done"`, commit
`docs: release report` and push to `main`, and suggest (do not run) tagging a version.
