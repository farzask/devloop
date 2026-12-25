# devloop

A development loop for [Claude Code](https://code.claude.com) that takes a project from idea to
tested, merged code. It asks you instead of assuming, designs for the experience before the
pixels, and pushes every feature to GitHub as its own pull request.

```
setup -> requirements -> design -> plan -> database -> build (one PR per task) -> QA -> done
```

## Why it's built this way

- **Loop:** every step repeats until its exit condition is met: no open questions, reviews pass,
  tests pass. Every loop has a limit (3 fix rounds), after which it stops and asks you.
- **Graph:** the workflow is a state graph with conditional edges and human gates, saved in
  `.devloop/state.json` so it survives restarts. The plan is a dependency graph of tasks, so the
  build order comes from dependencies, not from guesswork.
- **Prompt engineering:** each agent has a role, explicit inputs, a procedure, hard rules, a
  self-check and a fixed report format the orchestrator checks.
- **Fresh eyes:** every artifact is reviewed by a separate agent with a clean context and, where
  possible, a *different model* than the one that wrote it.

```mermaid
flowchart TD
  S[0 setup] -->|repo connected| R[1 requirements]
  R -->|open questions| R
  R -->|approved by you| D[2 design]
  D -->|requirement gap| R
  D -->|approved by you| P[3 plan]
  P -->|contradiction| R
  P -->|approved by you| DB[4 database foundation]
  DB -->|you merge the PR| B[5 build]
  B -->|next ready task| B
  B -->|all tasks merged| Q[6 QA]
  Q -->|defects: fix PR| Q
  Q -->|release approved by you| X((done))
```

Inside **build**, every task goes through:

```mermaid
flowchart LR
  A[pick ready task] --> B[branch from main] --> C[builder: tests first, then code]
  C --> D[run all checks] --> E[designer visual review, UI tasks]
  E --> F[QA: acceptance and regression] --> G[fresh-eyes review]
  G -->|defects, up to 3 rounds| C
  G -->|clean| H[secret check, push, PR] --> I[you merge] --> A
```

## Install

In Claude Code:

```
/plugin marketplace add farzask/devloop
/plugin install devloop@devloop
```

Then open an empty folder for your new project and run:

```
/devloop:start
```

Run `/devloop:start` again at any time to resume where the loop stopped.

**Needs:** Claude Code with plugin support, git, and Node.js (for the secret-guard hook). The
[GitHub CLI](https://cli.github.com) (`gh`) is optional but recommended: without it, the loop
pushes branches and gives you a link to open each PR yourself.

## Steps

| Step | File | What happens | You are asked to |
|------|------|--------------|------------------|
| 0 setup | [skills/setup](skills/setup/SKILL.md) | checks tools, offers companion plugins, connects the GitHub repo, creates `.gitignore` before any secret exists | connect or create the repo, pick plugins |
| 1 requirements | [skills/requirements](skills/requirements/SKILL.md) | interview in rounds until nothing is unclear, including language and database preferences; testable acceptance criteria | answer, then approve |
| 2 design | [skills/design](skills/design/SKILL.md) | 3 design directions (researched on the web if you have no preferences), then a full design system and clickable prototype, UX built for retention | pick a direction, approve |
| 3 plan | [skills/plan](skills/plan/SKILL.md) | stack options if you have none, architecture, data model, API, task dependency graph with `frontend/` and `backend/` | pick a stack, approve |
| 4 database | [skills/database](skills/database/SKILL.md) | scaffold, database, migrations, test DB, `.env` / `.env.example` / `.gitignore` | say where the DB runs, fill `.env` yourself, merge PR |
| 5 build | [skills/build](skills/build/SKILL.md) | one task at a time: tests and code, review, fix on the spot, PR | merge each PR |
| 6 QA | [skills/qa](skills/qa/SKILL.md) | end-to-end test of everything as a senior SQA engineer, fix PRs, release report | approve the release |

The orchestrator is [skills/start](skills/start/SKILL.md).

## Agents and models

| Agent | Model | Role |
|-------|-------|------|
| [planner](agents/planner.md) | Fable (falls back to Opus) | architecture and task graph |
| [ui-designer](agents/ui-designer.md) | Fable (falls back to Opus) | directions, design system, prototype, visual review |
| [builder](agents/builder.md) | Sonnet, or Opus for complex tasks | code with tests first |
| [qa-engineer](agents/qa-engineer.md) | Opus | tests against requirements, writes automated tests, never edits app code |
| [fresh-eyes](agents/fresh-eyes.md) | a different model than the author | read-only adversarial review |

The requirements interview runs in your main session, because it is a conversation.

## Design rules

No gradients. No capsule (pill) buttons. No floating blobs. These are checked by grep during
design and again in QA. Engagement comes from real value: fast time to first value, instant
feedback, never losing work, and resuming where you left off. No dark patterns.

## Security

- `.gitignore` is created before any `.env` can exist. `.env.example` files are committed;
  `.env` files never are.
- You type secrets into `.env` in your editor, not into the chat.
- Frontend environment variables are treated as public.
- A `PreToolUse` hook ([hooks/guard-secrets.mjs](hooks/guard-secrets.mjs)) blocks `git commit`
  through the Bash or PowerShell tool while a secret-looking file (`.env`, keys, certificates,
  credentials) is tracked or not ignored. It runs without a shell, so it works on Windows, macOS
  and Linux. If Node.js is missing, the hook is skipped and never blocks your work.
- Before every push, the build step also scans the branch for secret files and hard-coded keys.

## Companion plugins (optional, offered during setup)

| Plugin | Used for | Source |
|--------|----------|--------|
| ponytail | least-code rules for builder and reviewer (level `full`) | [DietrichGebert/ponytail](https://github.com/DietrichGebert/ponytail), MIT |
| superpowers | TDD, systematic debugging, verification | [obra/superpowers](https://github.com/obra/superpowers), MIT |
| example-skills | `frontend-design`, `webapp-testing` | [anthropics/skills](https://github.com/anthropics/skills) |
| context7 | current library docs | [claude-plugins-official](https://github.com/anthropics/claude-plugins-official) |
| playwright | browser automation for E2E | [claude-plugins-official](https://github.com/anthropics/claude-plugins-official) |
| security-guidance | security checks on edits and commits | [claude-plugins-official](https://github.com/anthropics/claude-plugins-official) |
| code-review | multi-agent PR review | [claude-plugins-official](https://github.com/anthropics/claude-plugins-official) |

devloop does not bundle or copy these plugins. The setup step shows their install commands and
installs only what you approve. Each one is licensed by its own authors.

## Adding a step

1. Create `skills/<step>/SKILL.md` with a description that starts with `devloop step N.` and ends
   with "Use only inside a devloop project...", plus a goal, a procedure and an exit condition.
   Step skills stay model-invocable: the orchestrator loads them with the Skill tool.
2. Add a row for it to the graph table in [skills/start/SKILL.md](skills/start/SKILL.md) and
   point the previous node's pass edge to it.
3. Bump `version` in `.claude-plugin/plugin.json` so installed copies update.

Check your changes with `claude plugin validate .`.

## License

[MIT](LICENSE)
