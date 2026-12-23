---
name: figma-learn
description: Learn from the edits Bruno makes in Figma after a delivery. Takes a snapshot of a Figma section when it ships, later compares the section with that snapshot (screens and callout copy), and turns the edits into proposed rules that future Figma designs follow. Use at the end of every figma-ship run (snapshot), before any later write to a shipped section and before figma-eval (compare), and when Bruno says "I changed the screens in Figma", "learn from my Figma edits" or types /learn-taste figma <link>.
---

# Figma learn

Bruno edits screens and callouts in Figma after a delivery. Those edits show what the next design must do differently. This skill records what was delivered, finds the edits, and proposes rules. It never edits Figma.

It applies to sections shipped from 2026-12-23. A section with no snapshot has nothing to compare: say so and continue.

## Snapshot (after a delivery)

Take it in the main session, after the last write to the section and after figma-eval passes:

1. Load `figma:figma-use`. Run `snapshot.js` with `use_figma`, with `SECTION_ID` replaced. It is read-only. You can leave out the comments.
2. If the result has a `next` number, run it again with `FROM` set to that number. Continue until `next` is `null`. Run the parts one after the other.
3. Run `node .claude/skills/figma-learn/learn.mjs baseline <sectionId>`. It reads the results from the session files. Never retype or edit them.

Before each new write to that section, run Compare. After the write, take a new snapshot. If you skip this, the next compare shows your own changes as Bruno's edits.

## Compare

1. Run `node .claude/skills/figma-learn/learn.mjs status`. If the section is not in the list, stop: there is no baseline.
2. Run `snapshot.js` as above, then `node .claude/skills/figma-learn/learn.mjs diff <sectionId>`. It prints the changes and saves a report in `.figma-learn/`.
3. If nothing changed, say so in one line and continue.

## Learn

Sort each change:

| Change | What to do |
| --- | --- |
| It would also apply to a different screen or callout | Propose a rule |
| It fits this screen only (its content, its position) | Keep it. No rule |
| It differs from the prototype | Keep it. Ask if the prototype changes too |
| A deleted frame | Leave it deleted ([[feedback-figma-no-restore]]). Ask why only if the answer changes a rule |
| A moved or resized frame with no other change | Ignore it, unless it repeats |

- **Look for an existing rule first**, in `figma-conventions`, the design system docs and memory. If a rule exists and the design did not follow it, make that rule stricter. Do not add a second one.
- **Repeats count more.** A change in two or more places, or in an older report in `.figma-learn/`, is strong evidence. If `figma-conventions/audit.js` can find it, propose a check there.
- **Callout copy:** compare the two texts line by line. Name what Bruno cut, joined, reordered or reworded. Describe the pattern, not the sentence.
- **Do not guess the reason.** Mark an inferred reason as inferred.
- **Another person can have made the edit.** The report cannot show who. Bruno confirms with the approval.

Then show one table and stop:

| # | You changed | Rule for future designs | Why | Where it goes |

Below it, list the questions (prototype changes, inferred reasons), then one line for each edit with no rule. Close with: "Say `write all` or `write 1, 3`." Write nothing before the answer.

## Write on approval

| Rule about | Goes in |
| --- | --- |
| Canvas, layout, components, cursors, naming in Figma | `figma-conventions/SKILL.md`, the matching section |
| Callout copy | `figma-conventions/SKILL.md` section 7. Also add the before and after text to the memory file `feedback_figma_callout_examples.md` (keep the 8 best) |
| How a component looks or behaves | `docs/design-system/`, with a changelog entry |
| UI copy | `5mins-copy-review` |

The repo is public. Put Bruno's words, customer names and full callout texts in memory only. After the rules are written or rejected, take a new snapshot, so the same edits do not come back.

If Bruno wants to decide later, leave the report in `.figma-learn/` and continue. Never undo an edit because no rule came from it.

## Limits

- It sees edits only when it runs, not live.
- It compares the text of a component and the variants inside it. It does not see effects, opacity, images or the drawing inside an illustration.
- `learn.mjs` finds snapshots from the last 6 hours. Run it soon after `snapshot.js`.
