---
name: build
description: devloop step 5. Builds one task at a time from the task graph. Each task is built and tested together, then reviewed by a designer, a QA engineer and a fresh pair of eyes, fixed on the spot, and pushed as its own GitHub PR for the user to merge. Use only inside a devloop project, when /devloop:start routes here or the user runs this step by name.
---

> Part of devloop. If `.devloop/state.json` does not exist in this project, stop and tell the user to run `/devloop:start` first.

# Step 5: Build loop

**Goal:** each functionality reaches GitHub as soon as it is built, tested and reviewed, one PR
per task, never the whole project at once.

## The per-task loop

```
pick a ready task -> branch from main -> builder: tests + code -> run all checks
     ^                                                               |
     |                                     UI task? -> designer visual review
     |                                                               |
     |                         QA: acceptance + regression -> fresh-eyes review
     |                                                               |
     |                      defects? -> builder fixes on the spot -> re-check (max 3)
     |                                                               | clean
     |          secret check -> push -> open PR -> user merges -> mark merged
     |_______________________________________________________________|
```

### 1. Pick a ready task

A task is **ready** when its status is `todo` and every task in its `depends_on` is `merged`.
Take the ready task that comes first in the plan's build order. If none is ready because PRs are
waiting, ask the user to review the open PRs (list their links) and wait.

### 2. Branch

`git checkout main && git pull`, then `git checkout -b feat/<task-id>-<short-slug>`.
Set the task to `in_progress` with its branch in `state.json`.

### 3. Build (builder agent)

Spawn `devloop:builder`, `model: sonnet`, or `opus` when the task says `complexity: high`. Brief:
- task id and branch, the paths to `plan.md`, `design.md` and `requirements.md`
- "Implement only this task. Write the tests from its `tests:` line first, then the code.
  Commit in small steps on this branch. Do not push."

### 4. Run all checks (you)

Run the full test suites for frontend and backend, plus lint, type-check and build. Read the output
yourself. A failure goes back to the builder with the exact output.

### 5. Visual review (only when `ui: yes`)

Spawn `devloop:ui-designer` (`model: fable`, fallback `opus`) in review mode. Brief: start the app,
screenshot the task's screens at 360px, 768px and 1280px (Playwright MCP or the webapp-testing
skill), compare against `design.md` and the prototype, and check focus states, empty, loading and
error states, motion and the bans. Output deviations with screenshot paths.

### 6. QA (qa-engineer agent)

Spawn `devloop:qa-engineer` (`model: opus`). Brief: test this task against its acceptance
criteria and requirement IDs, write the missing automated tests (E2E for any journey it touches),
and run a regression on everything already merged. It writes `.devloop/qa/<task-id>.md`.

### 7. Fresh eyes (fresh-eyes agent)

Spawn `devloop:fresh-eyes`, `model: opus` if the builder ran on Sonnet, `fable` if the builder
ran on Opus. Brief: review `git diff main...HEAD` for correctness, security (injection, authz,
secrets, input validation), data safety, simplicity (ponytail rules) and whether the tests prove
the acceptance criteria. If the code-review plugin is installed, you may also run `/code-review`
on the PR after step 9.

### 8. Fix on the spot

Collect the defects from steps 4 to 7. Send them all at once to the builder (same branch), then
re-run steps 4 to 7 for what changed. Count rounds in `fix_attempts.<task-id>`.
After **3** rounds with defects still open: stop, show the user the defects and what was tried,
and ask how to proceed (human gate).

### 9. Secret check, push, PR

Before every push, run these and read the results. They are written for Bash (Git Bash on
Windows). If only PowerShell is available, adapt the quoting.
1. `git diff --name-only main...HEAD`: no `.env` (other than `.env.example`), key, certificate or
   credentials file.
2. `git grep -nIiE "(api[_-]?key|secret|passw(or)?d|token)[[:space:]]*[:=][[:space:]]*['\"][^'\"]{8,}" -- . ':!*.example'`:
   review every hit. A real secret blocks the push. Remove it from the commits and tell the user
   to rotate it.
3. `git push -u origin <branch>`, then open the PR with `gh pr create --base main` (or give the
   user the compare URL if `repo.pr_tool` is `manual`).

PR template:

```markdown
## <task-id>: <title>
Implements: FR-..., NFR-...

### What changed
### How it was tested
- unit: <n passed> · integration: <n passed> · e2e: <journeys> (commands used)
- QA report: .devloop/qa/<task-id>.md
### Screens (ui tasks)
### Review
- designer: PASS/notes · QA: PASS · fresh-eyes: PASS
### Known limits
(ponytail `shortcut:` comments, anything skipped)
```

Set the task to `pr_open` with the PR URL. Tell the user: "PR ready: <url>. Please review and merge."

### 10. While the PR waits

Continue with the next ready task only if it does **not** depend on any unmerged task. Otherwise
wait. Check merges with `gh pr view <n> --json state,mergedAt`. When `MERGED`: set the task to
`merged`, `git checkout main && git pull`. If an open branch now conflicts with `main`, rebase it,
re-run step 4, and push. Never force-push a branch the user has reviewed without asking.

If the user asks for changes on a PR, those are defects: go to step 8 on that branch.

## Exit

When every task is `merged`: `node = "qa"`. Tell the user how many tasks and PRs were completed
and what comes next.
