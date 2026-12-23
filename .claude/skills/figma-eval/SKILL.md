---
name: figma-eval
description: Read-only eval that checks a Figma section holds every screen and edge case the prototype can show, for engineering and Product Management handover. It builds a state inventory from the prototype's code (steps, overlays, disabled reasons with tooltips, toggles on/off, skipped items, "nothing to do", empty, error, limit and permission states, conditional copy), inventories the Figma section with a script, matches the two in light and dark, and returns a coverage table with a pass/fail verdict. Use when the user types /figma-eval, asks "is everything on Figma?", "are all the screens and edge cases in Figma?" or "check Figma coverage", and at the end of every figma-ship run or Figma flow update before reporting.
---

# Figma coverage eval

Figma is the handover for engineering and Product Management. Every screen the prototype can show must be there, with the edge cases that change what someone builds or decides (Bruno, 2026-12-04). This eval proves it or lists what is missing. It never edits Figma or code.

## Usage

```
/figma-eval <route or feature> --section <figma section URL> [--files <component paths>]
```

- `<route or feature>`: the prototype route, such as `/people/1?tab=course-progress`, and the flow, such as "Assign from a profile".
- `--section`: the Figma section to check. Extract `fileKey` and `nodeId` (`node-id=12-34` becomes `12:34`). If it is missing, ask for it.
- `--files`: optional. The components that render the flow. Without it, find them from the route in `src/App.tsx`.

## Who runs it

Run it in a **fresh `general-purpose` subagent with `model: sonnet`**, never a fork and never the agent that built the screens. Brief it with the inputs above and this skill's path only, never with the builder's report or self-assessment ([[feedback-verifier-isolation]]). When invoked from the main session, spawn the subagent and relay its table.

Before you spawn it, run `Skill: figma-learn` (Compare) in the main session. If the section has a baseline and edits, give the subagent the path of the report as an input: it lists what Bruno changed in Figma after the delivery. After the eval, continue with the Learn step.

## 1. State inventory from the code (the ground truth)

Read every component the flow renders and list each state the prototype can reach. Give each one an id, a short name, its `file:line` evidence, and a type, **core** or **edge**.

Look for:
- **Core:** each step or screen, each overlay (menu, popover, modal, drawer, toast), and the success and landing screens.
- **Disabled controls:** each `disabled={...}` condition, with the Tooltip text shown for it. The screen needs the control disabled, its tooltip and a cursor.
- **Toggles, switches and options** whose copy or outcome differs between on and off. Each side is a state.
- **Excluded items:** rows or items that are skipped, excluded or already done, and the "everything already done / nothing to do" state.
- **Empty, error, validation, limit and permission states**, plus counters at their edges (0, 1, max).
- **Conditional copy:** every ternary or plural in user-facing text (named person against count, singular against plural). Cover each branch that a reader would otherwise have to guess.
- Both themes: every state needs a light and a dark frame when the section keeps mirrored rows.

Don't list states the code cannot reach. If something seems needed but is not built, list it under **Gaps (not in prototype)**, never as missing from Figma.

Optional but recommended: confirm unclear states in the browser with Playwright at a 1536 viewport. Load `mcp__playwright__browser_navigate,browser_evaluate,browser_take_screenshot,browser_close`, and avoid `browser_snapshot` on long pages.

## 2. Figma inventory

- Load `figma:figma-use`.
- Run `inventory.js` from this folder with `use_figma`, replacing `SECTION_ID`. It is read-only.
- For every screen frame it returns:
  - the name, id, position and row;
  - the theme, guessed from the background;
  - all visible text;
  - every instance with its variant properties. Disabled buttons, Tooltips, Cursors with their Type, and Toggles on or off are flagged.
- It also returns the callouts.
- If the inventory is unclear for a screen, take a `get_screenshot` of it.

## 3. Match

For each inventory state, find the frame or frames that show it, by matching:
- the state's distinctive copy (titles, tooltip text, status lines, toast text, button labels);
- the variants (a Disabled button, a Toggle off, a Tooltip, a Cursor on the right control).

A state is:
- **Covered** when a frame shows it in every required theme.
- **Partial** when it is drawn but something is missing: one theme only, a disabled control without its tooltip or cursor, a disabled control whose cursor is not Type=Not Allowed, a cursor over a rest-state element, or stale copy.
- **Missing** when no frame shows it.

**Edits made in Figma are not defects.** If a difference is in the figma-learn report, mark the state **Covered (edited in Figma)**, never Partial or "stale copy". If the report shows a deleted frame, mark the state **Removed in Figma**, never Missing. Both count as a pass. List them under **Edited since delivery**, so Bruno can decide if the prototype changes too.

Also list **orphan frames**: screens that match no reachable state, usually leftovers from an older version of the flow.

## 4. Report

```
Figma coverage: <flow>, <section link>
Verdict: PASS | FAIL (core X/Y, edge X/Y, partial N, orphans N)

| # | State | Type | Code | Light | Dark | Verdict |
| 1 | Courses step, no courses | core | AssignCoursesWizard.tsx:212 | 7742:18094 | 7742:20393 | Covered |
| 7 | All held → CTA disabled + tooltip | edge | AssignCoursesWizard.tsx:112 | 7825:14103 | 7825:14449 | Covered |

Missing: ...
Partial: ... (what is missing on each)
Orphans: ... (frame ids)
Edited since delivery: ... (state, what changed in Figma)
Gaps (not in prototype): ...
```

**PASS** means every core and edge state is Covered and there are no orphans. Anything else is **FAIL**.

Keep the table to one line per state. Don't fix anything: offer to run the fixes through figma-ship or a Figma update, following figma-conventions.
