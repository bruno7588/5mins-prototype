---
name: ticket-sync
description: Check that a Jira ticket's description still matches what was designed, and update only the parts that drifted, with Bruno's approval per change. Compares the ticket (description, acceptance criteria, comments) against the prototype's state inventory (the same one figma-eval builds, which Figma has already been checked against), lists what changed, was dropped or is new, proposes wording, and edits the ticket in place. Use when the user types /ticket-sync <KEY>, asks "does the ticket match the design?", "update the ticket to match the prototype" or "sync the ticket", and at the end of every figma-ship run that has a ticket, once figma-eval passes.
---

# Ticket sync

After a design ships to Figma, the Jira ticket must describe what was designed. The prototype is the source of truth, and figma-eval has already proved Figma matches it, so this skill compares the ticket against the prototype only. It updates the Jira ticket only: never the PRD, Figma or code.

## Usage

```
/ticket-sync <TICKET-KEY> <route or feature> [--figma <section URL>] [--files <component paths>]
```

- `<TICKET-KEY>`: for example `DES-371`. If missing, ask. Do not guess.
- `<route or feature>`: the prototype route and flow, as for figma-eval.
- `--figma`: optional. The Figma section the flow was shipped to. When run from figma-ship, use that run's section link.
- `--files`: optional. The components that render the flow. Without it, find them from the route in `src/App.tsx`.

When run from figma-ship, reuse the coverage eval's state inventory instead of building a new one.

## 1. Read the ticket

The 5Mins Jira cloudId is `944c118b-f708-4d9a-a0dc-39dd83e16e24`.

The tools come from the official Atlassian connector ("Atlassian MCP", V2 endpoint):

```
ToolSearch: select:mcp__claude_ai_Atlassian_MCP__getJiraIssue,mcp__claude_ai_Atlassian_MCP__listJiraIssueComments,mcp__claude_ai_Atlassian_MCP__editJiraIssue
```

Fetch the issue with `getJiraIssue`, `view: "evidence"` and `responseContentFormat: "html"`, and its comments with `listJiraIssueComments` (`getJiraIssue` only counts them). Use HTML, not markdown: it is lossless, so smart links, images and panels in the description survive the write in step 5. Keep the description exactly as returned; step 5 edits it. Comments only give context: a decision made in a comment that the description does not carry yet counts as a difference.

### Prototype and Figma links

Every ticket carries two links at the top of its description, so engineering and Product can open the design from the ticket:

```
Prototype: <prototype page URL>
Figma: <Figma section URL>
```

- **Prototype**: the deployed page for the flow, `https://5mins-prototype.vercel.app` plus the route (for example `https://5mins-prototype.vercel.app/people/2`). Use the deployed URL, never `localhost`.
- **Figma**: the link to the section the flow lives in (with its `node-id`), not just the file. Take it from `--figma`, else from the ticket's Design field (`getJiraIssue` returns it under custom fields), else ask. Never guess a node id.

Check the description for each link:
- **Missing**: add it as a difference of type **Link**, placed at the top of the description with the label in bold, as above.
- **Present but pointing elsewhere** (another route, the whole file instead of the section, a localhost URL): a **Link** difference that replaces it.
- **Present and right**: count it as a match.

Link differences go in the table and the approval question like any other difference, and count towards the sync line.

## 2. Compare (fresh subagent)

Spawn one fresh `general-purpose` subagent with `model: sonnet`, never a fork and never the agent that built the prototype or the Figma screens ([[feedback-verifier-isolation]]). Brief it with only:

- the ticket summary, description and comments, verbatim;
- the state inventory (from figma-eval if available), or the route and component files so it can build one the same way (figma-eval section 1);
- this skill's path.

The agent reads the components' code and splits the ticket into single claims (one behaviour, rule, state or piece of copy each), then sorts every difference into:

- **Changed**: the ticket says X, the prototype does Y.
- **Dropped**: the ticket asks for it; the prototype does not build it.
- **New**: the prototype does it; the ticket does not say so. Only behaviour that changes what engineering builds or what Product decides: edge cases, disabled reasons, limits, empty and error states, rules, user-facing copy that carries a rule. Not layout, spacing, tokens or component names; those live in Figma. Keep the ticket short (Bruno, 2026-12-08): propose a New item only when it changes scope or a product decision. Detail rules (case, spaces, typing behaviour, copy shown on a screen) stay in Figma and the prototype; list them as "Seen, not proposed" in one line.

Each difference gets: the ticket text it affects (quoted, or "none" for New), what the prototype does with `file:line` evidence, and proposed ticket wording. Matching claims are not listed, only counted.

## 3. Show the differences

```
Ticket sync: <KEY>, <flow>
Matches: N claims. Differences: N (changed X, dropped Y, new Z, links L)

| # | Type | Ticket says | Prototype does | Proposed wording |
| 1 | Changed | "Admins can assign up to 10 courses" | No limit (AssignCoursesWizard.tsx:88) | "Admins can assign any number of courses" |
| 2 | New | none | Held courses show "Will be skipped" with the toggle off (CourseRow.tsx:41) | "When a person already holds a course and the toggle is off, the course shows 'Will be skipped'." |
| 3 | Link | none | Figma section shipped to node 10402-62703 | "**Figma:** https://www.figma.com/design/<fileKey>/<name>?node-id=10402-62703" |
```

Then ask with `AskUserQuestion` (batch up to four differences per question, more questions if needed). For each difference the options are:

- **Update ticket** (use the proposed wording);
- **Keep ticket** (the prototype is wrong: list it as a prototype fix, do not change the ticket);
- **Skip** (not worth recording).

The user can edit wording through "Other". A Dropped item is never removed from the ticket without an explicit Update ticket choice: it may be descoped, or it may be a prototype gap.

## 4. Writing rules

- Write in ASD-STE100 Simplified Technical English: short sentences (25 words maximum), active voice, one word for one meaning, the condition first. The full rules are in the global CLAUDE.md, "Language and writing".
- Plain product language, concise, no implementation detail (no file names, tokens, components or pixel values).
- Match the ticket's existing structure, headings and list style. Put a New item under the section it belongs to (usually acceptance criteria).
- British English, sentence case, no em dashes; quote button and tab labels in Title Case as the prototype shows them.

## 5. Edit the ticket

1. Re-fetch the issue immediately before writing. If `updated` changed since step 1, re-read the description and re-apply the approved changes to the new text; if one no longer applies cleanly, ask.
2. Change only the approved lines in the fetched description. Every other character stays as it was (Bruno's Jira rule: never write a description from scratch).
3. Append one line at the end: `Synced with Figma on <YYYY-MM-DD>.`, replacing any earlier sync line rather than stacking them. Give the date only, never a count of changes (Bruno, 2026-12-10).
4. Write it with `editJiraIssue`, `contentFormat: "html"`, description field only (the HTML fetched in step 1, with the approved lines changed).
5. Fetch once more and confirm the approved changes are there and nothing else moved.

## 6. Report

- The ticket link and the changes made, one line each.
- **Prototype fixes**: every Keep ticket item, with its `file:line`, so it can be fixed in the prototype (and then in Figma).
- Anything skipped.

Never touch the PRD, Figma or code, and never post a comment, change status or edit any field other than the description, unless the user asks.
