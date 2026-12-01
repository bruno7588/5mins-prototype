# DES-374 5Mins programs for every tenant - test report

Date: 30 November 2026. Tester: fresh QA agent, no knowledge of the build. Persona: admin.
Screenshots: `agents/output/2026-11-30-DES-374-test-screens/final-*.png`.

## 1. Verdict

**Ready with fixes.** Both journeys complete, all ten acceptance criteria are met and all eight regression fixes hold. One should-fix defect sits on the main path of Journey A: the start-date calendar in the Enrol People drawer opens off the top of the screen, so the month cannot be changed.

## 2. Executive summary

- The biggest block to progress: an admin who wants to schedule a program for a date beyond the days currently shown cannot do it, because the calendar's month label and Previous / Next month arrows are cut off above the viewport (D1). Opening the calendar below the field (there is room) removes the problem.
- Second: dates for the same 5Mins program differ by a day between the hub ("Added Nov 18") and Your Programs ("Updated Nov 17") on machines west of UTC (D2).
- Everything else found is polish.

## 3. How it was tested

- Isolated browsers with fresh localStorage: Playwright scripts (Chromium and Chrome channel) for the journeys and the screenshot matrix, plus the Playwright MCP browser for the first walk-through and to confirm D1 in a second browser.
- Machine time zone during the run: Atlantic/Cape Verde (UTC-1). This matters for D2.
- Sizes: 1440 x 900 (base), 1024 x 768, 390 x 844 (hub and program page only). Light and dark on every screen.
- Evidence tags: [Tested] done in the browser, [Seen] visible in a screenshot, [Code] read from source only.

## 4. Journey results

| Journey | Result | Notes |
|---|---|---|
| A. Enrol as is | Pass with friction | Complete end to end. Friction: calendar header clipped (D1); only dates in the visible grid could be picked (3 December 2026 used). |
| B. Adapt a copy | Pass | Reorder, remove, edit situational test, edit Exercise, add Short text, certificate on at 70, Update Program, reopen: all persisted. Empty name blocked with an error toast. |

Journey A steps observed [Tested]:
1. Sidebar Content > 5Mins Content Hub opens `/content-hub`.
2. AI Fluency card opens `/content-hub/programs/fm-ai-fluency`: meta line (5 courses, 4 activities, 1h 21m, Certificate), locked note, intro video, 4 outcomes, certificate rule (80%).
3. Enrol People opens the 720px Enrol People drawer. All people selected, On specific date, 03/12/2026 picked. CTA reads "Schedule Program".
4. Success screen: "AI Fluency for Every Team is scheduled. It starts on 3 December 2026. You can change release and due dates in Your Programs."
5. Track Progress opens `/programs/fm-ai-fluency/overview` with the Enrolments tab selected.
6. Your Programs lists the program once with a "5Mins" badge and status Scheduled.
7. Row menu > Edit schedule opens the "Edit schedule" screen. Row 1 due date changed from "No due date" to "21 days after start date". Save Schedule shows one "Schedule saved" toast and returns to the overview.
8. After a full reload the due date still reads "21 days after start date" on both Edit schedule and the overview Courses tab.
9. Enrolling again (People tab, one person) shows "1 person enrolled in this program"; Your Programs still has one row.
10. Overview menu > Remove program > confirmation dialog > Remove Program: one toast, back on `/programs`, row gone, hub page back to its not-enrolled state.

Journey B steps observed [Tested]:
1. Duplicate Program opens `/programs/builder/<new id>` titled "AI Fluency for Every Team (Copy)" with one toast "Program duplicated. Your copy is saved in Your Programs", gone after about 5 seconds.
2. Courses tab: all 9 steps in the original order.
3. Dragged step 2 above step 1: order updated.
4. Removed "AI and Data Privacy at Work": row removed at once (no confirmation, no undo).
5. "The supplier contract" opened the situational test editor (Brief and Questions tabs). Question 1 text changed, Update Situational Test closed the drawer.
6. The Exercise opened the assessment form; question changed and saved.
7. Add Activity menu offers Situational test, Exercise, Short text. Short text added; Exercise and Situational test (two-step form) also added in a separate run.
8. Settings: Certificate ticked, pass-score option selected, default 80, changed to 70. Rule text updated to "score 70% or more".
9. Update Program: "Program updated" toast, overview shows 4 courses, 5 activities, and the 9 rows in the new order.
10. Reopened Edit from the overview menu: title, order, edited question, pass score 70 and certificate all persisted. The original 5Mins program still says 80%.
11. Title cleared (and whitespace only), Update Program from another tab: error toast "Add a program name before saving." and the Details tab is shown. Same result for Create Program on a new program.

## 5. Acceptance criteria

| # | Criterion | Result | Evidence |
|---|---|---|---|
| 1 | Content submenu order; Your Programs opens `/programs` | Pass | Order read from the sidebar: 5Mins Content Hub, Your Content, Your Courses, Your Programs. |
| 2 | Hub: search, Programs, Course catalogue, Business function essentials, Essential professional skills, Public courses you manage | Pass | `final-01-hub-top-*`, `final-02-hub-lower-*` |
| 3 | Programs above Course catalogue, one row, newest first, View All; no program among category cards; "public" not used for this section | Pass | Row order AI Fluency (18 Nov), Leadership (2 Oct), Care (20 Aug). View All opens `/content-hub/programs`. |
| 4 | Program page meta line, 3 to 5 outcomes with counts, animated expand, intro video, activities, certificate rule | Pass | 4 outcomes (AI Fluency, Leadership), 3 (Care). Row height animated 102px to 256px over roughly 300ms. Collapsed panels are inert and hidden from assistive tech. |
| 5 | Enrol People drawer, success screen "is live" / "is scheduled" with date, Track Progress to Enrolments, re-enrol adds people with no second row | Pass | "is scheduled ... 3 December 2026"; "is live. Learners can start now." for Leadership and Care. See D1 for the calendar. |
| 6 | 5Mins content locked everywhere; Duplicate is the only way to change it; dates editable | Pass | Overview Courses tab and Edit schedule have no drag handles, remove, edit or add controls; only Enrolment and Due date cells are editable. |
| 7 | Duplicate opens the builder with every course and activity in order | Pass | 9 of 9 steps, same order. |
| 8 | Activities open in their existing editor; all three types can be added | Pass | |
| 9 | Certificate setting: completion or pass score (default 80); copy keeps its own | Pass | New program defaults to completion, pass score field defaults to 80. Copy at 70, original still 80. Input clamps to 1 to 100. |
| 10 | "5Mins" badge; menus offer Edit schedule, Duplicate program, Remove program; Courses tab read-only | Pass | Other rows offer Edit and Delete. |

## 6. Regression checks

| # | Check | Result |
|---|---|---|
| R1 | Save Schedule, Update Program, Create Program enabled; empty name gives an error toast and returns to Details | Fixed |
| R2 | "Program duplicated..." toast appears once and clears itself (about 5s) | Fixed |
| R3 | Scheduled date on the success screen equals the date picked (03/12/2026 picked, "3 December 2026" shown) | Fixed |
| R4 | Hub carousel: left arrow hidden at rest (display none), arrows inside the content area (264 to 304 and 1376 to 1416 within 264 to 1416), 2px cyan ring on keyboard focus for both arrows | Fixed |
| R5 | `/content-hub/programs` Added dates: Nov 18, 2026; Oct 2, 2026; Aug 20, 2026 (tested in UTC-1) | Fixed. The same off-by-one remains on Your Programs, see D2. |
| R6 | Builder Courses tab: activity rows line up with course rows and headers (all cells at x=822 and x=982) | Fixed |
| R7 | Remove from the overview header menu shows one toast | Fixed |
| R8 | Program action menu buttons and Edit schedule date cells show the 2px cyan ring | Fixed |

## 7. Findings

### Should-fix

**D1. Start-date calendar opens off the top of the screen; the month cannot be changed** (Bug, Journey A, Act) [Tested]
1. 1440 x 900, light. Content > 5Mins Content Hub > AI Fluency for Every Team > Enrol People.
2. Tick "All people from Acme Inc.", choose "On specific date", click the date field.
- Expected: the full calendar is visible, including the month label and the Previous / Next month arrows.
- Actual: the calendar is anchored above the field and starts at y = -74px. The month label, both arrows and the weekday row are off screen. Only the day grid shows. Same at a 1100px tall window (it always opens upward).
- Consequence: the admin can only pick a day in the grid shown (today is 30 November, so the only future dates are 1 to 6 December). Any later start date is out of reach, with no hint why.
- Evidence: `final-a-calendar-clipped-1440-light.png`. Seen in both Chromium and Chrome.
- Note: the drawer file is unchanged in git, so this predates DES-374, but this feature puts the date field near the top of a short drawer, where the upward calendar no longer fits.
- Fix: open the calendar below the field when there is no room above (there is about 500px free below).

**D2. Your Programs shows a 5Mins program's date one day earlier than the hub** (Bug) [Tested, cause from Code]
1. Machine time zone west of UTC (tested in UTC-1). Enrol people in any 5Mins program.
2. Compare `/content-hub/programs` "Added" with `/programs` "Updated".
- Actual: hub Nov 18 / Oct 2 / Aug 20; Your Programs Nov 17 / Oct 1 / Aug 19.
- Cause [Code]: `ProgramsAdmin.tsx` formats the UTC-midnight date in local time (`new Date(iso).toLocaleDateString`), the same slip R5 fixed on the hub.
- Consequence: two dates for the same program; an admin in the Americas sees it on every 5Mins row.
- Evidence: `final-05-your-programs-two-5mins-1440-light.png` against `final-r5-hub-programs-1440-light.png`.
- Fix: format with the same helper the hub table now uses.

**D3. Your Programs row menu cannot be used from the keyboard** (Bug, accessibility) [Tested]
1. `/programs`, Tab to "Program actions" on a row, press Enter. The menu opens.
2. Press Tab: focus moves to the next row's program name, not into the menu. Press Escape: the menu stays open.
- Expected: Tab (or arrows) reaches the items and Escape closes the menu, as the overview header menu does (Tab reaches Edit schedule, Duplicate program, Remove program there).
- Consequence: keyboard users cannot reach Edit schedule, Duplicate or Remove from the list; they have to open the overview first.
- Related to the accepted "row menus ignore arrow keys", but wider: no key reaches the items and Escape does nothing.

### Polish

**D4. After reordering, step 1 can read "After delay - 3 days after previous course"** [Tested]. In the copy, drag step 2 above step 1. The new first step keeps its delay rule although nothing precedes it, and the step with "On program start" is now second. The rule is saved as is. Suggest resetting the first step to "On program start" or flagging it.

**D5. Overview meta line overlaps at 1024** [Seen]. `/programs/<5Mins id>/overview` at 1024 x 768: "5 courses" runs into the "4 activities" icon. `final-06-overview-courses-1024-light.png`.

**D6. Edit schedule: the info note is not aligned with the table** [Seen]. The note starts 140px left of the table at 1440 and 38px left at 1024. `final-07-edit-schedule-1440-light.png`.

**D7. Builder and Edit schedule scroll sideways by 8px** [Tested]. At 1440 and 1024 the page is 8px wider than the window (`.page-header-divider` overhangs). Present on the normal builder too.

**D8. Carousel right arrow covers the title of the part-visible card** [Seen]. Business function essentials at 1440: the arrow sits on top of "Creative". `final-02-hub-lower-1440-light.png`.

**D9. Direct links to a removed or never-enrolled 5Mins program still render** [Tested]. `/programs/fm-ai-fluency/overview` and `/programs/builder/fm-ai-fluency` open (with Save Schedule) although the program is not in Your Programs. Only reachable by URL.

**D10. Small items**
- Removing a step in the builder has no undo; closing the builder with unsaved edits discards them without a prompt (existing builder behaviour).
- Hub search placeholder is cut off at 390 ("Find programs and courses for you").
- "Public courses you manage" contains a course title written with an em dash (the "Mastering Feedback" course); the same course is written with a colon on the Leadership program page.
- If the intro video cannot play, the fallback reads "This video can't play on this device. The brief below describes the situation.", which is situational-test wording; there is no brief on a program page. Only seen in a browser without the video codec.
- The Certificate control on Settings is exposed as a checkbox; fine visually, noted in case a toggle was intended.

## 8. Coverage matrix

| Screen | 1440 light | 1440 dark | 1024 light | 1024 dark | 390 light | 390 dark |
|---|---|---|---|---|---|---|
| Hub top and lower | Pass (D8) | Pass (D8) | Pass | Pass | Pass | Pass |
| Hub programs table | Pass | Pass | Pass | Pass | Not tested | Seen only |
| Program page | Pass | Pass | Pass | Pass | Pass | Pass |
| Enrol People drawer | Issue D1 | Not tested | Not tested | Not tested | Not tested | Not tested |
| Success screen | Pass (scheduled, live) | Pass (live) | Not tested | Not tested | Not tested | Not tested |
| Your Programs | Pass (D2, D3) | Pass | Pass | Pass | Not tested | Not tested |
| Overview Courses tab | Pass | Pass | Issue D5 | Issue D5 | Not tested | Not tested |
| Edit schedule | Pass (D6, D7) | Pass | Pass (D6, D7) | Pass | Not tested | Not tested |
| Builder Courses (copy) | Pass (D7) | Pass | Pass | Pass | Not tested | Not tested |
| Activity editor drawer | Pass | Pass | Pass | Pass | Not tested | Not tested |
| Builder Settings | Pass | Pass | Pass | Pass | Not tested | Not tested |

No horizontal page scroll on the hub, programs table, program page or overviews at any tested size. At 1024 the 720px activity drawer fits and its primary button is visible.

## 9. Edge cases

| Area | Outcome |
|---|---|
| Empty program name, whitespace-only name | Blocked, error toast, back on Details (Update and Create). |
| Pass score 0, 101, -5, letters, empty | Clamped to 1 and 100; minus sign and letters ignored; empty keeps the last value. |
| Short text / Exercise with no question | Save disabled, helper "Write a question to save." |
| New situational test with empty brief | "Save & Add Questions" disabled. |
| Enrol again | People added by toast, one row only. |
| Remove program | Confirmation names the consequence; Escape does not close it (by design). |
| Hub search: "ai", "leadership", "zzzz", spaces | Programs and courses grouped with counts; empty state with Clear Search; spaces treated as empty. |
| Reload after saving schedule or copy | Persisted. |
| Not run | Long or non-Latin titles, double-click submit, browser back mid-flow, Limited Admin view. |

## 10. Accessibility (keyboard pass on hub and program page)

| Check | Result | Notes |
|---|---|---|
| Hub tab order and focus rings | Pass | Search, View All, three program cards (cyan ring on the card), carousel region, arrow, info buttons, collapsible. |
| Enter on a program card | Pass | Opens the program page. |
| Program page tab order and rings | Pass | Breadcrumb, Duplicate, Enrol, video controls, Expand All, four outcomes; all 2px cyan. |
| Outcomes with Enter and Space | Pass | `aria-expanded` toggles; Expand All becomes Collapse All. |
| Enrol drawer focus | Pass | Focus lands on Close; closing returns focus to Enrol People. Escape does not close it (by design). |
| Your Programs row menu | Fail | D3. |
| Touch targets at 390 | Note | Breadcrumb links and Expand All are 21px tall (under 24px). |
| Contrast, screen reader output, reduced motion | Not tested | |

## 11. Technical health

- Console: no errors or React warnings on any feature screen in either journey. One 404 for `/favicon.ico` (not part of this feature).
- No failed requests, no broken images, no dead clicks found.

## 12. Not tested

- Items on the accepted list were not re-reported.
- 640px zoom stand-in, tablet width, Limited Admin and learner views.
- Contrast ratios, screen reader output, reduced-motion handling.
- Design system doc comparison, copy review skill, Nielsen scoring and Build for Mars references from the skill were out of the scoped brief and not run.
- Drawer, success screen and builder at 390.
- Video playback itself (only that the player and its controls render and take focus).

## 13. State at the end

Test data lived in isolated browser contexts. The MCP browser profile was checked: `5mins-programs`, `5mins-programs-enrolled` and `5mins-programs-hidden` are absent and the theme is light. No source file was edited.
