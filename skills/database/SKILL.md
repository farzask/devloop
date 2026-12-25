---
name: database
description: devloop step 4. Builds task T0, the project foundation. Scaffolds frontend/ and backend/, sets up the database, migrations and test database, and writes proper .env, .env.example and .gitignore files with secrets kept out of git and out of chat. Use only inside a devloop project, when /devloop:start routes here or the user runs this step by name.
---

> Part of devloop. If `.devloop/state.json` does not exist in this project, stop and tell the user to run `/devloop:start` first.

# Step 4: Foundation and database (task T0)

**Goal:** a running skeleton with a working, migrated database, tests that run with one command,
and secrets handled correctly. This is the first PR.

## 1. Ask the user what only they know (main session)

From `plan.md`, list exactly what is needed and ask:
- **Where does the database run?** Local install, Docker container, or a hosted service (name it).
  Never pick for them, and never create paid resources without a yes.
- **Do they already have the account or instance?** If not, tell them the steps to create it from
  the provider's official docs (cite the URL). They create it themselves.
- **Who provides credentials?** Tell them exactly which variable names the app needs.

## 2. Security protocol for secrets (applies to the whole loop)

1. `.gitignore` already ignores `.env` and `.env.*` from setup. Confirm with
   `git check-ignore -v backend/.env frontend/.env` **before** any `.env` file exists.
2. Create `backend/.env.example` and `frontend/.env.example` with every variable name, a comment
   on what it is and where to get it, and **no real values**. These are committed.
3. Create `backend/.env` and `frontend/.env` by copying the examples, then ask the user to
   **fill in the values themselves in their editor**. Values typed into chat are stored in the
   conversation history. If the user pastes a secret in chat anyway, write it into `.env`, never
   echo it back, and suggest rotating it.
4. **Frontend `.env` is public.** Anything with a client prefix (`VITE_`, `NEXT_PUBLIC_`,
   `REACT_APP_` and similar) ends up in the browser bundle. Only public values go there: never
   database URLs, secret keys or service-role keys.
5. Verify a connection without printing secrets: run a script that reports "connected" or the
   error type, never the URL or password.
6. The backend reads config from environment variables in one config module that fails fast with
   a clear message naming a missing variable (not its value).
7. Add the stack-specific entries to `.gitignore` (framework caches, local DB files, upload
   folders, coverage).

## 3. Build T0

Spawn `devloop:builder` (`model: sonnet`; `opus` if T0 is marked `complexity: high`) on branch
`feat/T0-foundation`, with the paths to `plan.md` and `design.md` (for design tokens) and this
brief:
- Scaffold `frontend/` and `backend/` exactly as in the plan's repository layout.
- Database: connection module, migration tool, first migration from the data model (tables,
  constraints, indexes), a seed script for **development data only**, and a separate **test
  database** (or schema) that tests reset safely.
- Least privilege: the app's DB user cannot drop the database or manage users. If the provider
  makes that impossible, report it.
- Design tokens from `design.md` go into the frontend as CSS variables.
- Test runners for both sides, each with one command, plus one smoke test each: backend health
  endpoint with DB check, frontend renders the app shell.
- Lint and format configured. A root `README.md` that explains how to run everything, with no secrets.

## 4. Verify (you, then QA)

1. Run the migrations from scratch on the test database, then run both test suites. Read the output.
2. Spawn `devloop:qa-engineer` (`model: opus`) to check T0: migrations apply on an empty database,
   constraints reject bad data, the app refuses to start without required env vars, no secret is
   in tracked files (`git ls-files`, then grep for likely keys), the frontend bundle holds no
   server secrets.
3. Fix loop through the builder, at most 3 rounds, then ask the user.

## 5. Push (human gate)

Run the pre-push secret check from the build step, push `feat/T0-foundation`, open the PR (title
`T0: project foundation`, body from the build step's PR template), and ask the user to review and
merge it. When `gh pr view <n> --json state` shows `MERGED`: set `tasks.T0.status = "merged"`,
`gates.db_ready = true`, `node = "build"`, pull `main`.
