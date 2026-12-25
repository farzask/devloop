---
name: setup
description: devloop step 0. Checks tools, offers the recommended plugins, connects the GitHub repo, and creates the .gitignore baseline and .devloop/ state. Use only inside a devloop project, when /devloop:start routes here or the user runs this step by name.
---

# Step 0: Setup

**Goal:** before any code exists, the project folder is under git, connected to a GitHub repo
the user controls, protected by a `.gitignore`, and the loop has a state file.

If `.devloop/state.json` exists and `gates.repo_connected` is true, this step is done. Go back to
the orchestrator.

## 1. Tool check

Run each command and record what you actually see. Do not guess versions.

| Tool | Check | Needed for |
|------|-------|-----------|
| git | `git --version` | everything |
| GitHub CLI | `gh --version` then `gh auth status` | opening PRs and checking merges |
| Node.js | `node --version` | the devloop secret guard hook, JS stacks, Playwright |
| Python | `python --version` or `python3 --version` | only if the webapp-testing skill will be used |

If `gh` is missing or not logged in: ask the user to install or log in (`gh auth login` is
interactive, so they run it themselves). If they decline, set `repo.pr_tool` to `"manual"`.
The loop will then push branches and give them the compare URL to open each PR.

## 2. Recommended plugins

Find what is installed: run `claude plugin list`. If that fails, ask the user to run `/plugin` and
tell you. Show the user **only the missing ones** in one table with the commands below, and ask
which to install. Never install without a yes.

| Plugin | What it adds to the loop | Install (type in Claude Code) |
|--------|--------------------------|-------------------------------|
| ponytail (MIT, community) | least-code, test-what-matters coding rules (level `full`) | `/plugin marketplace add DietrichGebert/ponytail` then `/plugin install ponytail@ponytail` |
| superpowers (MIT, community) | TDD, systematic debugging, verification before completion | `/plugin marketplace add obra/superpowers-marketplace` then `/plugin install superpowers@superpowers-marketplace` |
| example-skills (Anthropic) | `frontend-design` and `webapp-testing` skills | `/plugin marketplace add anthropics/skills` then `/plugin install example-skills@anthropic-agent-skills` |
| context7 (official marketplace) | current library docs over MCP, which cuts down on invented APIs | `/plugin install context7@claude-plugins-official` |
| playwright (official marketplace) | browser automation over MCP for E2E and visual checks | `/plugin install playwright@claude-plugins-official` |
| security-guidance (official marketplace) | security warnings on edits, review on commit, live-key scan | `/plugin install security-guidance@claude-plugins-official` |
| code-review (official marketplace) | multi-agent review of each PR (`/code-review`) | `/plugin install code-review@claude-plugins-official` |

Notes for the user:
- If `@claude-plugins-official` is reported as an unknown marketplace, run
  `/plugin marketplace add anthropics/claude-plugins-official` first.
- The same installs work from a terminal with `claude plugin marketplace add ...` and
  `claude plugin install ...`. With the user's yes you may run those yourself.
- After installing, the user runs `/reload-plugins` (or restarts Claude Code), then `/devloop:start`
  resumes here.
- Set ponytail to `full`: `/ponytail full`.
- webapp-testing needs Python Playwright: `pip install playwright` then `playwright install chromium`
  (ask before installing).

Log each yes or no in `.devloop/decisions.md`.

## 3. Search for more skills (web)

Ask the user whether to search for extra skills or MCP servers now. The plan step searches again
once the stack is known. If yes: run web searches, and accept a candidate only after you read its
**official repo or docs page** (not a directory or listing site). For each one show: name, what it
adds, license, install command copied from its README, and the source URL. Install only with a
yes. Community plugins run code on the user's machine, so say so.

## 4. Project folder and GitHub repo (human gate)

1. Confirm the project folder with the user (the current directory unless they say otherwise).
   If it is not empty, list what is there and ask before touching anything.
2. Ask: **"Connect an existing GitHub repo, or create a new one?"**
   - Existing: ask for the URL. Verify access with `git ls-remote <url>`. Never ask for a password
     or token in chat. Auth goes through `gh auth login` or the user's git credential manager.
   - New: ask for the name and **public or private** (never decide visibility yourself), then
     `gh repo create <name> --private|--public` after their yes.
3. `git init` if needed, `git branch -M main`, `git remote add origin <url>`.
4. Ask whether the default branch is `main` (or what else) and record it.

## 5. Security baseline (before the first commit)

Create `.gitignore` **before** any `.env` file can exist:

```gitignore
# secrets
.env
.env.*
!.env.example
*.pem
*.key
*.p12
*.pfx
*.jks
*.keystore
id_rsa*
id_ed25519*
credentials.json
service-account*.json
secrets/

# dependencies and builds
node_modules/
dist/
build/
.next/
out/
coverage/
__pycache__/
*.pyc
.venv/
venv/

# local data and logs
*.log
*.sqlite
*.sqlite3
*.db

# OS and editors
.DS_Store
Thumbs.db
.idea/
.vscode/*
!.vscode/extensions.json
```

Verify it: create no `.env` yet, but run `git check-ignore -v .env` and confirm a rule matches.
The database step adds stack-specific entries later.

## 6. First commit

Create `.devloop/state.json` (shape in the orchestrator), `.devloop/decisions.md`, and a one-line
`README.md` with the project name. Commit `chore: devloop setup` and push `main`. This first
commit goes straight to `main` because there is nothing to review yet. Every later change goes
through a branch and a PR.

## Exit

Set `gates.repo_connected = true` and `node = "requirements"`, then report to the user:
- which tools and plugins are present and which are missing
- the repo URL and default branch
- the next step: requirements
