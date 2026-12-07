---
name: ticket-sync
description: Check that a Jira ticket's description still matches what was designed, and update only the parts that drifted, with Bruno's approval per change. Compares the ticket (description, acceptance criteria, comments) against the prototype's state inventory (the same one figma-eval builds, which Figma has already been checked against), lists what changed, was dropped or is new, proposes wording, and edits the ticket in place. Use when the user types /ticket-sync <KEY>, asks "does the ticket match the design?", "update the ticket to match the prototype" or "sync the ticket", and at the end of every figma-ship run that has a ticket, once figma-eval passes.
---

# Ticket sync

After a design ships to Figma, the Jira ticket must describe what was designed. The prototype is the source of truth, and figma-eval has already proved Figma matches it, so this skill compares the ticket against the prototype only. It updates the Jira ticket only: never the PRD, Figma or code.

## Usage

```
/ticket-sync <TICKET-KEY> <route or feature> [--files <component paths>]
```

- `<TICKET-KEY>`: for example `DES-371`. If missing, ask. Do not guess.
- `<route or feature>`: the prototype route and flow, as for figma-eval.
- `--files`: optional. The components that render the flow. Without it, find them from the route in `src/App.tsx`.

When run from figma-ship, reuse the coverage eval's state inventory instead of building a new one.

## 1. Read the ticket

The 5Mins Jira cloudId is `944c118b-f708-4d9a-a0dc-39dd83e16e24`.

```
ToolSearch: select:mcp__claude_ai_Atlassian__getJiraIssue,mcp__claude_ai_Atlassian__editJiraIssue
```

Fetch the issue with `responseContentFormat: "markdown"` and fields `summary, description, status, comment, parent, updated`. Keep the description text exactly as returned; step 5 edits it. Comments only give context: a decision made in a comment that the description does not carry yet counts as a difference.

## 2. Compare (fresh subagent)

Spawn one fresh `general-purpose` subagent, never a fork and never the agent that built the prototype or the Figma screens ([[feedback-verifier-isolation]]). Brief it with only:

- the ticket summary, description and comments, verbatim;
- the state inventory (from figma-eval if available), or the route and component files so it can build one the same way (figma-eval section 1);
- this skill's path.

The agent reads the components' code and splits the ticket into single claims (one behaviour, rule, state or piece of copy each), then sorts every difference into:

- **Changed**: the ticket says X, the prototype does Y.
- **Dropped**: the ticket asks for it; the prototype does not build it.
- **New**: the prototype does it; the ticket does not say so. Only behaviour that changes what engineering builds or what Product decides: edge cases, disabled reasons, limits, empty and error states, rules, user-facing copy that carries a rule. Not layout, spacing, tokens or component names; those live in Figma.

Each difference gets: the ticket text it affects (quoted, or "none" for New), what the prototype does with `file:line` evidence, and proposed ticket wording. Matching claims are not listed, only counted.

## 3. Show the differences

```
Ticket sync: <KEY>, <flow>
Matches: N claims. Differences: N (changed X, dropped Y, new Z)

| # | Type | Ticket says | Prototype does | Proposed wording |
| 1 | Changed | "Admins can assign up to 10 courses" | No limit (AssignCoursesWizard.tsx:88) | "Admins can assign any number of courses" |
| 2 | New | none | Held courses show "Will be skipped" with the toggle off (CourseRow.tsx:41) | "When a person already holds a course and the toggle is off, the course shows 'Will be skipped'." |
```

Then ask with `AskUserQuestion` (batch up to four differences per question, more questions if needed). For each difference the options are:

- **Update ticket** (use the proposed wording);
- **Keep ticket** (the prototype is wrong: list it as a prototype fix, do not change the ticket);
- **Skip** (not worth recording).

The user can edit wording through "Other". A Dropped item is never removed from the ticket without an explicit Update ticket choice: it may be descoped, or it may be a prototype gap.

## 4. Writing rules

- Plain product language, concise, no implementation detail (no file names, tokens, components or pixel values).
- Match the ticket's existing structure, headings and list style. Put a New item under the section it belongs to (usually acceptance criteria).
- British English, sentence case, no em dashes; quote button and tab labels in Title Case as the prototype shows them.

## 5. Edit the ticket

1. Re-fetch the issue immediately before writing. If `updated` changed since step 1, re-read the description and re-apply the approved changes to the new text; if one no longer applies cleanly, ask.
2. Change only the approved lines in the fetched description. Every other character stays as it was (Bruno's Jira rule: never write a description from scratch).
3. Append one line at the end: `Synced with design on <YYYY-MM-DD>: <n> changes.`, replacing any earlier sync line rather than stacking them.
4. Write it with `editJiraIssue`, `contentFormat: "markdown"`, description field only.
5. Fetch once more and confirm the approved changes are there and nothing else moved.

## 6. Report

- The ticket link and the changes made, one line each.
- **Prototype fixes**: every Keep ticket item, with its `file:line`, so it can be fixed in the prototype (and then in Figma).
- Anything skipped.

Never touch the PRD, Figma or code, and never post a comment, change status or edit any field other than the description, unless the user asks.
