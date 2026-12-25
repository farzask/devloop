---
name: design
description: devloop step 2. Gathers UI preferences, researches inspiration on the web when none are given, and has a Fable-run designer produce a bold, UX-first design system and a clickable HTML prototype. No gradients, capsule buttons or floating blobs. Use only inside a devloop project, when /devloop:start routes here or the user runs this step by name.
---

> Part of devloop. If `.devloop/state.json` does not exist in this project, stop and tell the user to run `/devloop:start` first.

# Step 2: Design and UX

**Goal:** a design the user is excited by, built for an experience people come back to, and
specified precisely enough that the builder cannot drift from it.

## 1. Ask the user (main session)

Ask, in at most two rounds:
- Do you have a brand: logo, colors, fonts? (Ask for files or hex values.)
- Any apps or sites whose look or feel you love? Any you dislike? Why?
- Three words for how the product should feel (for example calm, sharp, playful, premium).
- Light mode, dark mode, or both?
- Main devices: phone first, desktop first, or both equally?
- Accessibility needs beyond the standard (WCAG 2.2 AA is the default floor)?
- Tone of the copy: formal, friendly, witty?

If the user has no preferences, say so plainly and move to research. Do not invent preferences.

## 2. Hard bans (non-negotiable unless the user lifts them in writing)

| Banned | Means |
|--------|-------|
| Gradients | No `linear-gradient`, `radial-gradient` or `conic-gradient`, no gradient text, borders, overlays or mesh backgrounds, no Tailwind `bg-gradient-*`, `from-*`/`via-*`/`to-*` |
| Capsule buttons | No pill shapes on buttons, chips, tags, badges or inputs: no `border-radius: 9999px` or `50%`, no `rounded-full` on them. Keep button radius at 8px or less. Perfect circles only for avatars. |
| Floating blobs | No decorative organic shapes, blurred color orbs, glowing background spheres, or drifting abstract shapes |

QA greps the code for these later (see the qa step).

## 3. Delegate to the designer

Spawn `devloop:ui-designer` with `model: fable` (fallback `opus`). Give it:
- the paths `.devloop/requirements.md` and the user's design answers (paste them in the brief;
  they are not secret)
- the bans above
- this deliverable list, in two rounds:

**Round A: three directions.** If the user gave no visual preferences, first research inspiration
on the web (award and gallery sites, best-in-class products in the same domain) and cite each URL.
Then produce three clearly different directions, each with: a name, the idea in one sentence,
typography pairing, color palette (hex), one signature element (the single bold move), and a
motion attitude. Render all three as one static page, `.devloop/prototype/directions.html`, so
the user can see them side by side.

You (the orchestrator) show the user the file path and ask them to open it. Ask:
**"Which direction? Or mix: tell me what to take from each."**

**Round B: full design** for the chosen direction:
- `.devloop/design.md` (structure below)
- `.devloop/prototype/` with HTML and CSS only (no build step), with the 3 to 5 key screens from the
  core journeys, linked together so the user can click through, and responsive at 360px, 768px
  and 1280px

### `.devloop/design.md` structure

```markdown
# Design: <direction name>
## Direction and rationale (with inspiration URLs)
## Design tokens (copy-paste ready CSS variables: color, type scale, spacing, radius <= 8px, shadow, motion durations and easings)
## Typography
## Layout and grid
## Components (each with default, hover, focus-visible, active, disabled, loading, error states)
## Screens (one section per key screen: purpose, content priority, primary action, empty, loading and error states)
## Motion (what moves, why, duration; every animation answers a user action or guides attention; prefers-reduced-motion fallback)
## UX for retention (see below; each item mapped to a requirement ID or marked NEW for user approval)
## Accessibility (WCAG 2.2 AA: contrast ratios of the real palette, focus order, keyboard paths, labels, touch targets of 44px or more, which is stricter than AA's 24px minimum)
## Performance budgets (LCP 2.5 s or less, INP 200 ms or less, CLS 0.1 or less)
## Banned patterns (the table above, restated)
```

### UX for retention: what makes people stay and come back

Earn engagement through value, never through tricks. The designer considers each item and keeps
the ones that fit this product:
- **Time to first value:** the shortest path from landing to the first useful result. Count the
  steps and cut them.
- **Instant feedback:** every action responds within 100 ms (optimistic updates, pressed states),
  with skeletons instead of spinners for loading.
- **Never lose work:** autosave, drafts, undo instead of "are you sure?" dialogs.
- **Resume where I left off:** remember the last view, filters and position.
- **Empty states that teach:** every empty screen shows the next useful action.
- **Visible progress:** show what the user has built, done or learned.
- **Speed for regulars:** keyboard shortcuts and a command palette when the app is complex enough.
- **Personal touch:** use the user's own data and words in the UI.
- **Moments of delight:** small, fast, tied to real achievements. One signature interaction.
- **Respect:** no dark patterns, no fake urgency, no confirmshaming, no hidden cancel or delete.

Anything here that is not already a requirement is marked `NEW` and needs the user's approval.
Once approved, add it to `requirements.md` as a requirement with an ID.

## 4. Review loop

1. **Bans check:** grep `.devloop/prototype/` for `gradient`, `9999px`, `rounded-full`,
   `border-radius: 50%` and blur-based decorative layers. Any hit sends the work back to the designer.
2. **Fresh eyes:** spawn `devloop:fresh-eyes` with `model: opus`. Brief: "Review the design and
   prototype as a first-time user on a phone, a power user, a user relying on a keyboard or
   screen reader, and a brand-conscious founder. Check every core journey from requirements.md
   has screens, every screen has empty, loading and error states, contrast numbers are real, and
   nothing violates the bans."
3. Send findings back to the designer. At most 3 rounds, then ask the user.

If the design exposes a gap in the requirements (a screen nobody asked about, a missing role),
take the back-edge to `requirements`: ask the user, update the doc, return here.

## Exit (human gate)

Ask the user to click through `.devloop/prototype/index.html`. Ask:
**"Approve this design? On yes I commit it to main."** Collect change requests and loop if needed.
On approval: `gates.design_approved = true`, `node = "plan"`, commit `docs: design approved`
(design.md plus prototype/), push to `main`.
