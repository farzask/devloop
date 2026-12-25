---
name: requirements
description: devloop step 1. Interviews the user, round after round, until every requirement is clear, including language and database preferences. Writes .devloop/requirements.md with testable acceptance criteria. Use only inside a devloop project, when /devloop:start routes here or the user runs this step by name.
---

> Part of devloop. If `.devloop/state.json` does not exist in this project, stop and tell the user to run `/devloop:start` first.

# Step 1: Requirements

**Goal:** a requirements document so clear that a stranger could build and test the product from
it, written only from what the user said or approved. Nothing is assumed.

You run this step yourself in the main session, because it is a conversation.

## The interview loop

```
ask a round of questions -> record answers -> list what is still unclear
        ^                                              |
        |______________ open questions remain ________|
                                                       | none left
                                                       v
                         fresh-eyes review -> gaps? -> back into the loop
                                                       | no gaps
                                                       v
                                            user approves -> step done
```

Start by asking the user to describe the idea in their own words (plain text, not multiple choice).
Then go through the topics below, one or two topics per round, at most 4 questions per round.
Skip a topic only when the user's answers already settle it. Never fill it in yourself.

| Topic | What you must find out |
|-------|------------------------|
| Problem and goal | What problem does this solve? What does success look like, and how would we measure it? |
| Users | Who uses it? Different roles (guest, user, admin)? Their skill level? |
| Core journeys | The 3 to 5 things a user must be able to do, step by step, from first visit to "got value" |
| Features | Must-have, should-have, nice-to-have, and explicitly **out of scope** |
| Data | What things does the app store (users, orders, posts)? How do they relate? What must never be lost? |
| Auth and permissions | Login method? Who can see or change what? |
| Platforms | Web, mobile web, native mobile, desktop? Which browsers and devices? |
| Integrations | Payments, email, maps, AI, third-party APIs? Which providers, and does the user already have accounts? |
| **Language preference** | Ask directly: "Do you have a programming language or framework preference for the frontend and the backend?" If none, say you will propose options in the plan step for their approval. |
| **Database preference** | Ask directly: "Do you have a database preference (for example PostgreSQL, MySQL, MongoDB, SQLite)? Local, or a hosted service?" If none, the plan step proposes options. |
| Non-functional | Expected users and data volume, speed expectations, accessibility, languages (i18n), compliance (GDPR, HIPAA...), uptime |
| Hosting and deploy | Where will it run? Domain? Budget limits for hosting and services? |
| Assets | Existing brand, logo, copy, designs, documents, competitor or reference products |
| Constraints | Deadline, budget, team, anything that must or must not be used |

Rules:
- When an answer is vague ("it should be fast", "simple login"), ask a follow-up that turns it
  into something testable ("Is under 2 seconds to load the dashboard on a phone OK?").
- When two answers contradict each other, show both and ask which one wins.
- If the user does not know, offer 2 or 3 concrete options with one trade-off each, and record
  their pick.
- Keep a visible running list of open questions and show it at the end of every round.

## Write `.devloop/requirements.md`

```markdown
# <Project> requirements
Status: draft | approved (date)

## Goal and success metrics
## Users and roles
## Core user journeys
## Functional requirements
- FR-001 <one sentence>
  - Acceptance: Given <state>, when <action>, then <observable result>
  - Priority: must | should | could
  - Source: user, <date>
## Non-functional requirements
- NFR-001 <measurable, e.g. "dashboard loads in under 2 s on a mid-range phone over 4G">
## Data entities
## Integrations
## Tech preferences
- Frontend language/framework: <user's answer, or "none, propose in plan">
- Backend language/framework: <...>
- Database: <...> (hosted or local: <...>)
## Out of scope
## Open questions
(must be empty before approval)
```

Every requirement gets an ID, a testable acceptance criterion and a source. QA tests against
these IDs later, so an untestable requirement is a defect in this document.

## Fresh-eyes review

Spawn `devloop:fresh-eyes` with `model: opus` (or `fable` if you, the author, are running on Opus).
Give it the path to `requirements.md` and this brief:
"Review as (1) a first-time user, (2) the QA engineer who must test this, (3) an attacker, (4) the
developer who must build it. Find missing journeys, missing error or empty states, untestable
criteria, contradictions, missing roles or permissions, and data-loss risks. Every finding must
quote the line it is about."

Turn each finding into a question for the user. Do not fix findings by assumption. Loop until the
review returns PASS or the user explicitly accepts the remaining findings (log that).

## Exit (human gate)

Show the user a summary: the journeys, the must-have list, the tech preferences, and what is out
of scope. Ask: **"Approve these requirements? On yes I commit them to main."**
On approval: set `Status: approved`, set `gates.requirements_approved = true`, `node = "design"`,
commit `docs: requirements approved` and push to `main`. The user's approval is the review for
documents. Code always goes through a branch and a PR.
