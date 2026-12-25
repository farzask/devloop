---
name: plan
description: devloop step 3. A Fable-run planner turns the approved requirements and design into an architecture and a dependency graph of small, testable tasks, one PR each, with separate frontend/ and backend/ directories. Use only inside a devloop project, when /devloop:start routes here or the user runs this step by name.
---

> Part of devloop. If `.devloop/state.json` does not exist in this project, stop and tell the user to run `/devloop:start` first.

# Step 3: Plan

**Goal:** a plan in which every requirement maps to at least one small task, every task can be
tested on its own, and the order comes from a dependency graph, not from guesswork.

## 1. Stack decision (main session, only if still open)

If `requirements.md` says the user has no language or database preference, spawn
`devloop:planner` (`model: fable`, fallback `opus`) to propose **two or three stacks** that fit the
requirements. For each: frontend, backend, database, hosting fit, why it fits, one real downside,
and official doc links. Ask the user to pick. Never choose for them. Log the choice.

## 2. Skills for this stack (web)

Now that the stack is known, search the web for skills, plugins or MCP servers made for it (for
example an official framework MCP or a database MCP). Accept a candidate only after reading its
official repo or docs. Show name, purpose, license, install command from its README and source URL.
Install only with a yes, and log the decision.

## 3. Delegate the plan

Spawn `devloop:planner` (`model: fable`, fallback `opus`) with the paths to `requirements.md`,
`design.md` and `decisions.md`. It writes `.devloop/plan.md`:

```markdown
# Plan
## Stack (as approved, with doc links and versions checked against official sources)
## Architecture (diagram in mermaid; frontend <-> API <-> database; auth flow)
## Repository layout
  frontend/   all client code, its own package manifest, tests and .env.example
  backend/    all server code, its own manifest, migrations, tests and .env.example
  .devloop/   loop state and docs
## Data model (mermaid ER diagram; constraints, indexes, what cascades, what must never be deleted)
## API contract (each endpoint: method, path, auth, request, response, errors)
## Test strategy (tools per layer: unit, integration, E2E; how to run each with one command)
## Task graph
## Risks and unknowns (each with a mitigation or a question for the user)
## Open questions
```

### Task format (one task = one functionality = one branch = one PR)

```markdown
### T3: <verb-first title, e.g. "Sign up with email">
- area: frontend | backend | fullstack | db
- requirements: FR-002, NFR-001
- depends_on: T1, T2        (empty if none)
- complexity: normal | high (high = auth, payments, money, permissions, data migration, concurrency; built on Opus)
- ui: yes | no              (yes = designer visual review)
- acceptance: Given / When / Then, copied or refined from requirements.md
- tests: unit: <what>; integration: <what>; e2e: <journey or "none">
- done_when: <observable result>
```

Rules for the planner:
- **T0 is always "Project foundation"**: scaffold `frontend/` and `backend/`, test runners, lint,
  `.env.example`, database connection and migration tool. The database step builds T0.
- Prefer **vertical slices** (one user-visible capability through UI, API and DB) over layers
  ("all models", "all endpoints"). A slice is something the user can see working in its PR.
- A task fits in one focused session. If not, split it.
- The graph must be acyclic. List a valid build order and mark which tasks can run in parallel.
- Every FR and NFR appears in at least one task. Include a **traceability table**: requirement
  to tasks to tests.
- Versions and APIs come from official docs (context7 if available). Write "unverified" next to
  anything not checked.
- Anything that needs the user (accounts, API keys, paid tiers, a domain) goes under Open questions.

## 4. Review loop

1. **Mechanical checks (you):** every requirement ID in `requirements.md` appears in the
   traceability table; every `depends_on` points to an existing task; no cycles; T0 exists.
2. **Fresh eyes:** spawn `devloop:fresh-eyes` with `model: opus` (the planner ran on Fable). Brief:
   "Review this plan as the developer who must build T1 tomorrow, the QA engineer, and a security
   reviewer. Find tasks too big to finish in one go, missing tasks, wrong dependencies,
   untestable tasks, risky choices, and stack claims without a source."
3. Findings go back to the planner, at most 3 rounds. Contradictions with requirements or design
   take the back-edge to that step and go to the user.

## Exit (human gate)

Show the user: the stack, the task list in build order (title, one line each), what needs their
input (accounts, keys), and the risks. Ask: **"Approve this plan? On yes I commit it to main."**
On approval: fill `state.json.tasks` from the task graph (all `todo`), set
`gates.plan_approved = true`, `node = "database"`, commit `docs: plan approved`, push to `main`.
