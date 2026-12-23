---
name: 5mins-copy-review
description: Write, review and pressure-test UI microcopy and email copy for the 5Mins.ai platform against the 5Mins voice, tone and writing conventions. Use whenever the user wants to check, audit, critique, improve or draft copy for any 5Mins surface - admin portal screens, learner web or mobile screens, marketing pages, or transactional and lifecycle emails - including button labels, headings, form labels, helper and placeholder text, error and empty states, tooltips, toasts, notifications and confirmation dialogs. Trigger on asks like "does this read right", "is this on-brand", "tighten this microcopy", "make this clearer or friendlier", "review this email", or "what should this button / heading / error say", and whenever a task touches the wording of any 5Mins-facing text, even if the word "copy" is not used.
---

# 5Mins.ai copy: write and review

The single source of truth for 5Mins wording. Use it to audit existing copy or to draft new copy, on every surface the company ships text on. It merges the 5Mins house voice with general UX microcopy practice; where the two ever disagree, the 5Mins rules win.

Claude's default UI copy drifts towards verbose, clever or generic ("Oops! Something went wrong", "Submit", "Are you sure?"). 5Mins copy is the opposite: plain, specific and quietly helpful.

Surfaces covered:

- **Admin portal** - used by L&D leads, compliance leads, HR and coordinators.
- **Learner web and mobile** - the short-form learner experience, including frontline auth flows.
- **Emails** - transactional and lifecycle messages (invites, reminders, escalations, nudges, reports).
- **Marketing pages** - the public www.5mins.ai site.

## Step 0: settle the context before writing or judging

1. **Surface and register** (see below). This picks the checklist in `references/surface-guides.md`.
2. **Reader** - who they are, the words they use, how familiar they are with the product. Use the reader's vocabulary, not internal system terms ("learner", not "user").
3. **The moment** - routine, mid-task, celebratory, sensitive (data, deletion, money, compliance deadlines) or error/recovery. The moment sets the tone more than the surface does.
4. **Device** - desktop says "click", mobile says "tap". Mobile copy must fit without truncating.

If any of these is unknown, state your assumption in one line and proceed.

## Two registers, one brand

**Marketing register** sells. Confident, benefit-led, saturated with concrete proof. Sentence fragments for punch are fine. Example energy: "Faster onboarding. Zero chasing. Development on autopilot."

**In-product register** serves. The user has already bought; now they need to get something done. Clear, calm, economical. It never sells, never hypes, never makes the user feel slow. A button says what will happen; an error says how to recover; an empty state says what to do next.

Marketing voice inside the product reads as noise. In-product flatness on a landing page reads as weak. Decide the register first.

## The five voice pillars

These hold across both registers; only the dial turns.

1. **Outcome first, mechanism second.** Lead with the result, then how. "Cut compliance admin to near zero" beats "Configurable automation rules engine". In-product, the outcome is usually just clarity about what happens next.
2. **Concrete over vague.** Real numbers, named things, specific verbs. "95%+ completion", "2-4 weeks to launch", "3 lessons left", not "many" or "soon". If a claim cannot be made specific, question whether it belongs.
3. **Brief and plainspoken.** Short sentences, one idea each. Most people scan rather than read, so cut throat-clearing ("In order to", "Please note that", "We are pleased to inform you"). Read it aloud: it should sound like a sharp colleague, not a policy document.
4. **Confident, not hyped.** State things plainly and let specifics carry the weight. No empty superlatives ("revolutionary", "world-class") or intensifiers ("very", "truly"). In sensitive moments, no hedging ("maybe", "try to").
5. **Human and on the reader's side.** Address the reader as "you". Warm without being cute. In friction moments (errors, failures, empty states) the product, not the user, owns the problem.

## Tone by moment

Pick the tone for the moment deliberately; never default to one everywhere.

| Moment | Tone | Notes |
|---|---|---|
| Routine admin task, labels, dense UI | Concise, precise | Do not strip context the reader needs |
| Everyday guidance, welcomes, onboarding | Warm, friendly | Contractions and "you" are fine |
| Learner effort and progress | Encouraging | Do not over-cheer routine actions |
| Real milestone (course passed, streak) | Celebratory, brief | The only place for an exclamation mark |
| Data, deletion, permissions, compliance deadlines | Confident, direct | Active voice; say exactly what happens; never mask intent |
| Errors and failures | Calm, reassuring, blame-free | Never playful, never alarmist |

Playful or witty copy has almost no place in 5Mins product UI; the audience is professional and often regulated. Keep any lightness to low-stakes learner moments, and never at the cost of clarity.

## Always-apply rules

- **ASD-STE100 for in-product copy (Bruno, 2026-12-08).** Use Simplified Technical English inside the 5Mins conventions (Title Case buttons, nav and tabs; British spelling; the word list). Write one idea in each sentence, use the active voice and plain verbs, put the condition first, and keep the articles. Never repeat what the screen already shows: "Search by event name, instructor or location." not "Nothing matches "Zumba". Search by event name, instructor or location."
- **Say what happens and what is next.** Where the reader is, what an action does, how long it takes, what just happened. Acknowledge completed actions.
- **Action-based labels.** Buttons are verb + object naming the outcome ("Assign Courses", "Delete Automation"), never "Submit", "OK", "Yes" or "Click here".
- **One term per concept** across the whole product (see `references/word-list.md`). Never "enrol" here and "assign" there for the same action.
- **Accessible and inclusive.** Gender-neutral (they/them). Descriptive link text ("Read the pricing guide", not "More"). Copy is live text, never baked into images. Labels stay visible: a placeholder is a hint or example, never the only label. Tooltips add non-obvious information and never restate the label.
- **Honest, never manipulative.** No confirmshaming ("No thanks, I don't care about compliance"), fake urgency or guilt. Dismissing or opting out is worded neutrally.
- **Notifications earn their interruption.** Ask "how does this help the reader?" One idea, value-led, never nagging.

## Core conventions (quick version)

Full detail is in `references/word-list.md`.

- **Spelling: British English.** "Personalise", "enrolment", "organisation", "behaviour", "licence" (noun). American spelling is a defect to flag.
- **Capitalisation: sentence case** for everything in-product (headings, body, form labels, action and dropdown menu options, filters, empty states, errors, toasts) **except three things in Title Case:** buttons on every surface ("Save Changes", "Add Learner", "Start Free Trial"), navigation menu items ("Learning Records", "People & Teams") and tabs ("Active Enrolments"). Genuine product nouns stay capitalised: see the proper-noun list in `references/word-list.md`.
- **The brand is "5Mins"** (or "5Mins.ai"). Never "5mins", "5 Mins" or "FiveMins". For the duration, write "5 minutes".
- **Numbers:** numerals in UI and for stats ("3 days left", "20,000+ lessons"). Spell out only when a number opens a sentence. Ranges use an unspaced hyphen: "60-80%", "2-4 weeks".
- **Dates:** prefer relative words in prose where they are clearer ("tomorrow", "due Friday"); use an explicit date for deadlines ("due Friday 30 May"). In tables, dates follow the design system's two-line date cell, not prose.
- **Punctuation:** no em dashes anywhere; use a spaced hyphen ( - ) for a parenthetical break. Oxford comma. Ellipsis only for in-progress states ("Saving…"), typed as the single character `…`, never three periods. Exclamation marks only for genuine positive moments, never in errors, warnings or neutral text.
- **Terms:** "lessons" are the bite-sized units; "courses" are grouped or uploaded multi-lesson content. End users are **learners**; portal users are **admins**; the workforce is the **team** or **people**.

## Reviewing copy: the workflow

1. **Settle the context** (Step 0).
2. **Read it as the reader would**, in their state (new, blocked, mid-task, finished, failing). Copy that ignores the reader's state is the most common failure.
3. **Run the surface checklist** in `references/surface-guides.md`, then the always-apply rules, the core conventions and the word list.
4. **Rank every issue:**
   - **Blocker** - factually wrong, genuinely confusing, breaks trust, inaccessible, manipulative, or misleading terminology. Fix before shipping.
   - **Should-fix** - off-voice, wrong tone for the moment, inconsistent, wordy, weak or generic CTA, wrong register.
   - **Polish** - minor tightening; optional but cheap.
5. **Give a concrete rewrite for every issue.** "This is wordy" is not a review. If a fix has trade-offs, offer two options and say what each optimises for.
6. **Output in the format below.**

## Output format

```
## Copy review: [surface] - [page or component name]

**Verdict:** [one line - e.g. "Ship after two should-fixes" / "Solid, polish only" / "Needs a rethink: wrong register"]

**Issues**

| # | Location | Severity | Issue | Suggested rewrite |
|---|----------|----------|-------|-------------------|
| 1 | [where] | Blocker | [what is wrong and why] | [the fix] |
| 2 | ...     | Should-fix | ... | ... |

**Rewritten copy**
[Only if the user asked for a clean version, or there are 3+ issues. The full corrected copy, ready to paste.]

**Notes**
[Optional. Cross-cutting observations, open questions, or non-copy issues that affect the copy.]
```

For several screens or a whole flow: one verdict line per screen, a combined issues table, then one note on consistency across the flow.

When **drafting** rather than reviewing, skip the table: write the copy directly, on-voice, then add a short "Why" note on the two or three judgement calls you made.

## Worked example

**Input** - admin portal, confirmation dialog for removing a learner:

> Are you sure you want to do this? This will permanently delete the user from your organization and cannot be undone. All of their data will be lost forever.

| # | Location | Severity | Issue | Suggested rewrite |
|---|----------|----------|-------|-------------------|
| 1 | Title / first line | Should-fix | "Are you sure you want to do this?" is filler; the title should name the action. | Title: "Remove [name] from your team?" |
| 2 | Body | Blocker | "organization" is American spelling. | "organisation" |
| 3 | Body | Should-fix | "lost forever" is alarmist and vague. State what actually happens, calmly. | "Their learning history and progress will be removed and can't be recovered." |
| 4 | Body | Polish | "the user" is system-speak; learners are people. | "this learner" |

**Rewritten copy:**

> **Remove [name] from your team?**
> This permanently removes the learner from your organisation. Their learning history and progress will be removed and can't be recovered.
> [Cancel] [Remove Learner]

**Notes:** destructive copy should be calm and precise, not dramatic. Tell the admin exactly what is lost so they can decide, and let the danger button carry the weight of the warning.

## Quick reference

| Situation | Do | Avoid |
|-----------|-----|-------|
| Button label | Verb first, names the outcome, Title Case: "Add Learner", "Save Changes" | "Submit", "OK", "Yes", "Click here" |
| Form field | Visible label + helper text for constraints | Placeholder as the only label |
| Empty state | What this is + the one next action | "Nothing here yet" with no action |
| Error | What happened + how to fix it, next to the problem, blame-free | "Invalid input", "Oops! Something went wrong", ALL CAPS |
| Destructive confirm | Name the action in the title; state exactly what is lost | "Are you sure?"; "lost forever" |
| Success toast | Short, specific, calm: "Course assigned to 12 learners" | "Success!"; vague "Done" |
| Tooltip | Non-obvious info in under ~12 words | Restating the label |
| Link | Descriptive: "View the audit log" | "Click here", "More" |
| Opt-out / dismiss | Neutral: "Not Now", "Skip" | Confirmshaming, guilt |
| Email subject | The value or action, plainly | Clickbait, ALL CAPS, emoji-stuffing |
| Marketing headline | Outcome + proof | Feature names; empty superlatives |
| Loading state | Present continuous + ellipsis: "Generating lessons…" | A bare spinner on long waits |

For per-surface checklists see `references/surface-guides.md`. For spelling, approved terms, the proper-noun list and words to avoid see `references/word-list.md`.

## Background reading

The general microcopy practice merged into this skill comes from Uxcel's UX writing lessons: [microcopy tips](https://uxcel.com/lessons/microcopy-tidbits-594), [UX writing tones](https://uxcel.com/lessons/ux-writing-tones-590), [action-based messages](https://uxcel.com/lessons/action-based-messages-095), [problem messages](https://uxcel.com/lessons/problem-messages-893), [patterns](https://uxcel.com/lessons/patterns-313) and [accessibility in microcopy](https://uxcel.com/lessons/accessibility-in-microcopy-877).
