# DES-364 UX audit: CPD hours on courses and a learner CPD record

Pre-build audit of the PRD `2026-12-10-DES-364-cpd-hours-record.md`, its journey diagram (`.journey.svg`) and today's screens. Audited on 10 December 2026. Nothing is built yet.

**Verdict: Ready after plan fixes** (see section 7).

## Inputs and evidence

| Input | What it gave |
|---|---|
| PRD, research file | Job, 12 journey steps, 10 ACs, 9 phases, 5 blockers, copy for every state |
| Journey SVG | Admin lane (5 stages + 3 branches), learner lane (5 stages + 2 branches) |
| Current screens, captured from `http://localhost:5173` at 1440px into `agents/output/2026-12-10-DES-364-ux-audit-screens/` | `01-course-settings.png`, `04-learning-records.png`, `05-approved-list.png`, `07-account-settings.png`, `08-my-learning.png`, `10-mobile.png` |
| Code read | `CourseSettings.tsx` (Expiry date pattern, one Update Settings), `CourseDetails.tsx` line 752 (admin course header helper row), `Account.tsx` (10 tabs), `MyLearningScreen.tsx` (4 scrolling tabs) |
| DS docs | `input.md` (InputInteger: whole numbers only), `chips-switcher-tabs.md` (chips inside a tab) |
| BFM, Mobbin | Retrieved through the connectors; URLs below are only those returned |

The Claude Design journey link and the CPD Hours Demo were not opened; the SVG is the same journey, and the PRD lists the four changes from the demo.

---

## 1. Plan

- Write the job for each of the two actors (admin who sets CPD, learner who proves CPD) and map each journey step to a job stage.
- Compare each planned screen with today's screen in the audit folder.
- Run the heuristic table, the layout and visual pass, and the copy review on the planned copy.
- Check BFM lessons and Mobbin screens on records, totals and changes that touch existing data.
- Write ranked findings, then scores, summary and recommendations.
- Check journey coverage, ACs, the Confirm stage and phase order.

## 2. Audit plan table

| Criterion | Description | Pass/Fail | Notes |
|---|---|---|---|
| Nielsen's 10 | Usability heuristics, section 5 | Fail (2 items at severity 3+) | Error recovery and visibility of impact on the admin side |
| Apple HIG (app) | Clarity, deference, platform patterns in the 375px app | Pass | Chips, StatTile Mobile and cards follow `mobile.md` |
| WCAG 2.2 AA | Text alternatives, labels, focus, status messages | Pass with notes | Toasts must be announced (`role="status"`); the decimal field needs a visible label and an error tied with `aria-describedby` |
| Visual design | DS tokens, existing components, hierarchy | Pass | Every surface reuses an existing component; one real gap (decimal input) is named |
| Interaction design | States, feedback, reversibility | Fail | No pre-save impact on Course settings; no correction path for wrong back-filled hours; after-completion and not-passed states not specified |
| Accessibility of copy | STE100, plain verbs, one idea a sentence | Pass with notes | Three should-fixes, section 7 of the workflow (copy review) |
| Brand alignment | 5Mins voice, Title Case buttons, sentence case elsewhere | Pass | "Download CPD Record", "Update Settings" correct; chips sentence case |

## 3. The jobs

**Learner (primary job).** When a solicitor's practising certificate renewal is near, they want to see and download the CPD hours they earned in that CPD year, so they can give evidence of their learning without the need to rebuild the record by hand or ask L&D.

- Progress: from "I do not know what I can prove" to "I have a PDF I trust and can stop".
- Stages: Trigger (renewal near) - Orient (CPD tab, total, dates) - Decide (which year) - Act (download) - Confirm (PDF matches the screen).

**Admin (enabling job).** When a firm needs course learning to count as CPD evidence, the admin wants to give each course a correct CPD value once, so that every learner's record is right without the need to correct records one by one.

- Progress: from "Flick did this, 5Mins does not" to "every completion carries the right hours, and I can see it".
- Stages: Trigger (course should count) - Orient (Award CPD card) - Decide (are the filled-in hours right?) - Act (Update Settings) - Confirm (toast, then Learning Records).

The journey diagram labels admin step 3 as Act. In practice it is the Decide moment: the admin must judge whether "0.25" is right before it is fixed for every past completion. That is where the plan is weakest.

---

## 4. Layout and visual analysis

### Layout

- **Course settings (`01-course-settings.png`).** The Course completion section already holds five cards (Enable Pass Score, Expiry date, Allow course access after Due Date, Rewards, Electronic Signature, Certificate). Award CPD after Expiry date fits the pattern. One page-level Update Settings button sits at the top right, far from a card at the bottom of the section: the impact message must live in the card, not only in the toast.
- **Admin course header.** Today's header shows "Earn 100 jewels · Certificate of completion · Pass score: 80%" (`CourseDetails.tsx` line 752). The plan adds CPD to the learner header only. The admin cannot see that a course awards CPD without opening Settings.
- **Approved list (`05-approved-list.png`).** The table has room for a "CPD hours" column after Duration. Rows with days durations (First Aid at Work, Forklift, NEBOSH, Personal Licence Holder) will show "No CPD" until an admin enters hours, which is the correct prompt.
- **Account & Settings (`07-account-settings.png`).** Ten tabs, eight not built. An eleventh tab for one dropdown is heavy, and it shows in tenants that never use CPD, against the PRD's own rule.
- **My Learning (`08-my-learning.png`).** Four tabs. A CPD tab after External Training is visible on web. In the app, tabs scroll; "CPD" is the fifth tab and will start off-screen at 375px.

### Typography

- StatTile H3 value for the total and the date range under it give a clear hierarchy. Keep the date range at body size, not tertiary, because "which year is this?" is the learner's first question.
- "Previous CPD year" chip at 375px: the plan already checks truncation. Keep it.

### Color

- No new colour. The CPD helper item reuses the helper row style. The `Medal` icon is also the skill-level medal family in `gamification.md`; on a compliance item this reads as a reward. `Award` or the certificate icon style is closer to evidence. Low severity.
- The certificate paper uses raw palette tokens in both modes; the new "CPD hours" `Field` follows that. Pass.

### Interactions

- Award CPD reveal with `Collapse`, error disables Update Settings: matches Expiry date. Pass.
- Decimal stepper: a 7.5-hour course means 30 presses of "+". Typing must stay the main path; the step buttons are secondary. Values that are not a quarter (1.3) have no rule.
- The approved-list drawer shows a Callout with the count of records that will get hours. Course settings has no matching message, so the same act has two levels of warning.

### Issues and system-level fixes

| Issue | System-level fix |
|---|---|
| Impact of a change that touches past records is shown in one place (drawer) and not the other (Course settings) | One rule: any setting that writes to existing records shows a Callout with the count before save. Expiry date already says "Applies to past and new completions"; Award CPD should say the number |
| Admin header and learner header drift | The admin course header shows the same helper items as the learner page |
| A whole tab for one tenant value | Tab shows on the same `tenantUsesCpd()` rule as the learner tab |
| Empty cells mean three things in Learning Records | One placeholder for "no CPD on this row" |

---

## 5. Heuristic evaluation

| Heuristic | Assessment | Severity (0-4) | Suggested fix |
|---|---|---|---|
| 1. Visibility of system status | Learner side is strong (total, dates, list, toast). Admin side: the toast "CPD hours set to 0.25" does not say how many past completions now hold that value | 3 | Callout with the count in the card before save; toast with the count after |
| 2. Match with the real world | "CPD hours" and "CPD year" match the SRA's words. Round-up of a 5-minute course to 0.25 hours does not match the real time spent | 3 | Round to the nearest quarter hour, never up; under 8 minutes, leave the field empty |
| 3. User control and freedom | Hours are fixed when earned. A typo (15 for 1.5) back-fills every past completion with no way to correct it | 4 | Warn before save with the count; record an admin correction path in Still open |
| 4. Consistency and standards | Checkbox card, Collapse, chips inside a tab, StatTile, EmptyState all follow the DS. Drawer and card disagree on impact warnings | 2 | Same Callout in both |
| 5. Error prevention | Missing or under-minimum hours are caught. Non-quarter values (1.3) and a maximum are not defined | 2 | Error "Enter a number of 0.25 or more, in steps of 0.25." and a maximum |
| 6. Recognition rather than recall | The learner sees each item that counts. A course completed below the pass score is absent with no reason | 3 | One line under the total: "A course counts after you complete it with the pass score." |
| 7. Flexibility and efficiency | Filled-in hours save effort. Typing is the fast path for decimals | 1 | Keep typing as the main input path |
| 8. Aesthetic and minimalist design | Learner tab is lean. An Account & Settings tab for one dropdown in every tenant adds noise | 2 | Show the tab only when the tenant uses CPD |
| 9. Help users recover from errors | Field errors are inline and specific. No recovery for wrong saved hours | 3 | See heuristic 3 |
| 10. Help and documentation | PDF says "Your organisation sets the CPD hours for each course." The screen does not | 1 | Show the same line on the CPD tab |

---

## 6. BFM and Mobbin comparison

**What BFM teaches here**

- [Intentional Friction](https://builtformars.com/ux-glossary/intentional-friction): friction is useful before a costly or irreversible mistake, and only when it is rare. Turning on CPD for a course with 128 past completions is exactly that moment. One Callout with the count is the right size of friction; a modal on every save is not.
- [Substack's danger zone](https://builtformars.com/ux-bites/highway-to-the-danger-zone): each consequential setting states what it changes, in one line, next to the control. Supports a count in the Award CPD card and a consequence line on the CPD year setting.
- [Common sense warning](https://builtformars.com/ux-bites/common-sense-warning): warn when the input looks unusual. Supports a soft check when the hours are far above the course duration (for example 15 hours on a 20-minute course). Optional.
- The PRD already cites The Labour Illusion and the smarter empty state. Both hold: the list is the proof of the total, and the empty state should say what counts.

**Mobbin screens retrieved**

| Screen | What it shows | Use for |
|---|---|---|
| [Mercury, Edit start date](https://mobbin.com/screens/2eac1e1f-c2df-469c-bbca-82eceef63405) | A period start setting that says it "may affect periods you've already reconciled" | The CPD year start: say that a change moves items between years and older PDFs can differ |
| [Buffer, change time zone](https://mobbin.com/screens/cbafc6ea-f8f6-48b4-92ea-aa32f3823c18) | Names the exact consequence of the change on existing items before commit | Award CPD impact Callout with a count |
| [AirOps, change extraction method](https://mobbin.com/screens/7df14730-e40f-4fe1-a31d-58934040eff7) | States the change affects future items only | The "applies to new completions only" helper on saved hours |
| [Navan, unused credit report](https://mobbin.com/screens/8b5ae73b-3cae-401a-a2ee-1b906dadf4f1) | One download card with a plain note on what the report includes and when items appear | A "what counts" note next to Download CPD Record |
| [Kajabi, certificate](https://mobbin.com/screens/62689075-08ba-4c91-b529-be65b01865c5) | A plain completion certificate with no accreditation mark | Supports a plain "CPD hours" field without the CPD Certification Service mark |

---

## 7. Copy review (planned copy, 5mins-copy-review)

**Verdict:** ship after three should-fixes. Title Case buttons, sentence case chips, "CPD" uppercase and British spelling are correct throughout.

| # | Location | Severity | Issue | Suggested rewrite |
|---|---|---|---|---|
| 1 | Award CPD description | Should-fix | Says "when they complete", but the rule is complete and meet the pass score (blocker 4) | "Learners earn CPD hours when they complete this course with the pass score. Earlier completions also get the hours." (drop "with the pass score" when Pass Score is off) |
| 2 | Empty state description (CPD tab) | Should-fix | Same gap; a learner who completed below the pass score reads this as a fault | "Courses and external training that award CPD show here after you pass them." |
| 3 | Course settings toast | Should-fix | Does not confirm the back-fill, the admin's main worry | "128 completions now have 0.25 CPD hours" (first turn-on); "CPD hours set to 0.5 for new completions" (later change) |
| 4 | Invalid hours error | Should-fix | Does not cover values that are not a quarter | "Enter a number of 0.25 or more, in steps of 0.25." |
| 5 | Filled-in helper | Polish | "filled this in" is a phrasal verb (STE) | "This value comes from the course duration (20 min). You can change it." |
| 6 | CPD year helper | Polish | Says what moves but not the effect on records already downloaded | "A change moves the CPD year for every learner. Records downloaded before the change can show other totals." |
| 7 | Approved list Callout | Polish | "Passed" capitalised mid-sentence | "14 passed records get these CPD hours." |
| 8 | Course page after completion | Should-fix | No copy defined; "Earn 1.5 CPD hours" is wrong after the learner earned them | "1.5 CPD hours earned" (passed); no CPD item, or "Pass the course to earn CPD hours" (completed below the pass score) |

**Consistency note:** "CPD hours" is used for the unit, the column, the StatTile label and the field. Keep "Award CPD" for the setting only. Do not add "credits" or "points" anywhere, including the PDF.

---

## 8. Findings (ranked by impact on progress)

### F1. A wrong back-filled value is permanent (severity 4)

- **Job context:** the admin wants every past completion to carry the correct hours once.
- **Job stage:** Decide, then Act (journey steps 3 and 4).
- **Observed friction:** PRD phase 2 and the Decisions table. Turning on CPD back-fills every earlier completion. A later change applies to new completions only. The Course settings card shows no count before save (`01-course-settings.png` has no Callout pattern in Course completion). The drawer (phase 3) does show "14 Passed records get these CPD hours."
- **Forces explanation:** Anxiety. The admin does not know how many records the save writes, and the plan gives no undo. A typo of 15 for 1.5 puts 15 hours on every past learner's PDF.
- **Behavioural consequence:** careful admins delay turning on CPD or test it on a copy course. Careless admins ship an over-claim into a regulated record, then raise a support ticket that has no product path.
- **Recommendation:** in the Award CPD card, before save, show `Alert type="Callout"`: "128 earlier completions get these CPD hours. You cannot change the hours of earlier completions later." Use the same component and wording as the drawer. Add "admin correction of wrong back-filled hours" to Still open. Do not add an "apply to earlier completions" choice now; it adds a decision the admin is not ready for.

### F2. Short courses over-claim hours (severity 3)

- **Job context:** the record must not claim more than is true (PRD section 1).
- **Job stage:** Decide (step 3).
- **Observed friction:** phase 2 proposes "a course under 8 minutes rounds up to 0.25". 5Mins courses are micro-learning; the demo course is 20 minutes and many lessons are 5 minutes.
- **Forces explanation:** Anxiety for the learner's firm (evidence that does not match the time spent) and a weak Pull for the admin (a filled-in value they cannot trust).
- **Behavioural consequence:** admins overwrite every filled-in value, or learners hold PDFs that a reviewer can challenge.
- **Recommendation:** round to the nearest quarter hour, never up. If the result is 0, leave the field empty with the no-duration helper: "This course is shorter than 8 minutes. Enter the CPD hours."

### F3. The learner cannot tell why a course is missing (severity 3)

- **Job context:** the learner wants to trust that the record is complete.
- **Job stage:** Orient (step 9, "Is everything there?" in the SVG).
- **Observed friction:** blocker 4 counts a completion only when the learner met the pass score. Learning Records has `Completed` rows with `passed: false`. The CPD tab, the empty state and the course page do not explain this. The journey SVG has no branch for it.
- **Forces explanation:** Anxiety. A missing item makes the whole total look wrong.
- **Behavioural consequence:** learners cross-check against Course Progress, screenshot certificates as a workaround, or email L&D, which is the work the feature should remove.
- **Recommendation:** one plain line under the StatTile, on web and app: "A course counts after you complete it with the pass score. Your organisation sets the CPD hours for each course." Same lines on the PDF. On the course page, define the completed-below-pass-score state (copy item 8). Add the branch to the journey.

### F4. Admin Confirm stage is weak and far away (severity 3)

- **Job context:** the admin wants to know the save worked for past learners.
- **Job stage:** Confirm (step 4, then step 12).
- **Observed friction:** the toast names the value but not the records. The admin course header (`CourseDetails.tsx` line 752, visible in `01-course-settings.png`) will not show CPD. Learning Records, the real proof, is phase 9, the last phase.
- **Forces explanation:** Anxiety ("Will past learners get credit?" in the SVG) with no answer on the same screen.
- **Behavioural consequence:** admins open Learning Records and filter by course to check, or ask a learner to look.
- **Recommendation:** toast with the count (copy item 3). Add the CPD helper item to the admin course header, as on the learner page. Move phase 9 to after phase 3 so each admin step can be checked as it lands.

### F5. After-completion states on the course page are not specified (severity 2)

- **Job context:** the learner wants to know a completed course counts.
- **Job stage:** Confirm (step 7).
- **Observed friction:** phase 5 says the item "shows the hours the learner earned" but gives no copy and no state for completed below the pass score, nor for "earned 1.5, course now set to 1".
- **Forces explanation:** Anxiety; the PRD's own risk "two hour values on one course" is not designed.
- **Behavioural consequence:** learners compare the course page with the CPD tab and lose trust when they differ.
- **Recommendation:** three states on web and app: not started or in progress ("Earn 1.5 CPD hours", current value), passed ("1.5 CPD hours earned", stored value), completed below the pass score ("Pass the course to earn CPD hours").

### F6. CPD year setting: a tab for one control, and an undersold consequence (severity 2)

- **Job context:** the admin wants the CPD year to match the regulator's year.
- **Job stage:** Act (step 6).
- **Observed friction:** blocker 2 proposes an eleventh tab "CPD" shown in every tenant (`07-account-settings.png`). The helper says the year moves for every learner but not that older PDFs can differ.
- **Forces explanation:** Habit (tenants that never use CPD see a tab they ignore) and hidden Anxiety (a change silently re-buckets records).
- **Behavioural consequence:** confusion in non-CPD tenants; in CPD tenants, a learner's earlier PDF stops matching the screen.
- **Recommendation:** show the tab on the same `tenantUsesCpd()` rule; January covers first use. Use the consequence line in copy item 6 (see Mercury above).

### F7. Certificate mark removal may remove a real claim (severity 2)

- **Job context:** a certificate must not claim an accreditation that does not exist.
- **Job stage:** Confirm (step 7, certificate).
- **Observed friction:** phase 5 removes the CPD Certification Service mark from every certificate in every tenant. The PRD calls it demo art.
- **Forces explanation:** Anxiety for 5Mins: if any 5Mins library content is accredited, the removal takes away a true claim from customers who rely on it.
- **Behavioural consequence:** a regression that customers notice before the team does.
- **Recommendation:** confirm with Bruno whether any 5Mins Content Hub course holds real CPD Certification Service accreditation before the removal ships. If none, keep the plan.

### F8. Learning Records cells and the mobile tab (severity 1)

- **Observed friction:** an empty "CPD hours" cell means "no CPD on this course", "not yet completed" or "completed below the pass score". In the app, "CPD" is the fifth scrolling tab and starts off-screen at 375px.
- **Recommendation:** show "-" for a row with no CPD hours, as the app tables do (`dayOrDash`). In the app, check that the selected tab scrolls into view when the learner opens it from a link.

### Out of scope, noted

The firm's compliance lead has a second job: "before renewal, check which solicitors have low CPD hours this CPD year". Learning Records gives per-completion hours but no CPD-year total per learner, so the lead will export and sum in Excel. This is a likely follow-up ticket, not a blocker.

---

## 9. Validation

| Job | UI that serves it | Mapping correct? |
|---|---|---|
| Admin: give a course a correct CPD value once | Award CPD card, CPD hours field, Update Settings, toast | Partly. Decide stage lacks the impact count (F1) and a trustworthy filled-in value (F2) |
| Admin: approved external course counts | Drawer checkbox, field, Callout | Yes |
| Admin: CPD year matches the regulator | Dropdown, helper, Save Changes, toast | Yes, with F6 |
| Admin: see that it is on the record | Learning Records column, Download Report | Yes, but late in the phase order (F4) |
| Learner: know a course counts before and after | Course page helper, certificate field | Partly (F5) |
| Learner: see, choose and download the year's record | CPD tab, chips, StatTile, Table, EmptyState, Download CPD Record, PDF | Yes, with the "what counts" line (F3) |

**Does this help the user feel confident enough to make progress?**

- **Learner:** almost. The total, dates, list and matching PDF give a clear stop point. What is still missing is one line that explains what counts, so a missing course does not break trust.
- **Admin:** not yet. The admin is asked to commit a value to every past completion without seeing how many, and with no way back. The count in the card and in the toast closes the gap.

---

## 10. Scores

| Screen or flow | Score | Summary |
|---|---|---|
| Course settings, Award CPD (steps 1-4) | 6/10 | Right pattern and states; no impact count before a permanent back-fill, and round-up over-claims |
| Approved list drawer and column (step 5) | 8/10 | Callout with a count and a clear days branch; the model the course card should copy |
| Account & Settings, CPD year (step 6) | 6/10 | Correct control and live helper dates; a tab in every tenant and an undersold consequence |
| Course page and certificate, web and app (step 7) | 6/10 | Plain certificate field is right; after-completion and not-passed states are missing; admin header left out |
| My Learning CPD tab, web and app (steps 8-11) | 8/10 | Total, dates, list and PDF match the job; needs a "what counts" line and a check on the app tab |
| Learning Records (step 12) | 6/10 | Column and export are right; ambiguous empty cells and last in the build order |

## 11. Executive summary

The plan answers the learner's renewal job well. One total for courses and external training, the year's dates, the list as proof, and a PDF that matches the screen give the learner a clear point to stop. The weak side is the admin's Decide moment. Turning on CPD writes hours to every earlier completion, and those hours can never change. The Course settings card does not show how many records the save touches, and short courses are rounded up. A typo or a rounded-up value becomes permanent evidence. The fixes are small and reuse existing components: a Callout with the count (as the drawer already has), round to the nearest quarter hour and never up, a toast with the count, and one line on the CPD tab that explains what counts.

## 12. Recommendations (easiest first)

1. **Copy fixes** (copy items 1-8): pass-score wording in the Award CPD description and the empty state, a toast with the count, a quarter-step error, the after-completion course page copy. Improves F3, F4, F5; screens: Course settings, CPD tab, course page.
2. **"What counts" line** under the StatTile and on the PDF: "A course counts after you complete it with the pass score. Your organisation sets the CPD hours for each course." Improves the learner Orient stage (F3); CPD tab, web and app.
3. **Rounding rule:** nearest quarter hour, never up; empty field under 8 minutes. Improves the admin Decide stage (F2); Course settings.
4. **Impact Callout in the Award CPD card** before save, same as the drawer, with the count and "You cannot change the hours of earlier completions later." Improves F1; Course settings.
5. **Admin course header** shows the CPD helper item. Improves admin Confirm (F4); `CourseDetails.tsx` header, `01-course-settings.png`.
6. **Define three course page states** (in progress, passed, completed below the pass score) on web and app. Improves learner Confirm (F5).
7. **CPD tab in Account & Settings on the `tenantUsesCpd()` rule**, with the consequence line on the helper. Improves F6; `07-account-settings.png`.
8. **Learning Records "-" for no CPD**, and the app tab scroll check. F8.
9. **Phase order:** move Learning Records (phase 9) to after phase 3. Improves verification of the admin journey.
10. **Verify the certificate mark** removal against 5Mins library accreditation before phase 5 ships (F7).
11. **Still open:** add an admin correction path for wrong back-filled hours, and a later per-learner CPD-year view for compliance leads.

---

## 13. Plan check

### Journey coverage

| Journey step | Phase |
|---|---|
| 1-4 Admin course settings | 1, 2 |
| 5 Approved list | 1, 3 |
| 6 CPD year | 4 |
| 7 Course page and certificate | 5 |
| 8-10 CPD tab | 6 (web), 7 (app) |
| 11 Download | 8 |
| 12 Learning Records | 9 |

Every step has a phase. Every phase serves a step; phase 1 serves all of them through the data rules. Not covered by any step or phase: the completed-below-pass-score path (F3, F5) and the admin header (F4).

### Acceptance criteria

| AC | Journey step | Phase | Can the plan meet it? |
|---|---|---|---|
| AC1 | 3, 4 | 2 | Only after blocker 1 (decimal `InputInteger`, Figma link from Bruno). Add the quarter-step rule |
| AC2 | 7 | 5 | Yes; after-completion states need definition (F5) |
| AC3 | 7 | 5 | Yes; mark removal needs verification (F7) |
| AC4 | 12 | 9 | Yes |
| AC5 | 6 | 4 | Yes, after blocker 2 decision |
| AC6 | 8-11 | 6, 7, 8 | Yes, after blocker 3 (PDF layout in Figma) |
| AC7 | 5 | 3 | Not as the ticket words it. "Every record takes its hours" conflicts with "fixed when earned". The PRD already flags the ticket wording change; it must change before build |
| AC8 | All | 1-9 | Yes |
| AC9 | 5 | 3 | Yes |
| AC10 | 10 | 6, 7 | Yes; empty state copy needs the pass-score wording |

### Confirm stage

- **Learner:** the journey ends at Confirm (PDF matches the screen, toast, "Done. I can stop."). Pass.
- **Admin:** the journey reaches Confirm only at step 12, the last phase. At step 4 the admin gets a toast without the count and no header change. Fix with recommendations 1, 4, 5 and 9.

### Blockers and order

- **Blocker 1 (decimal input): real.** `input.md` limits `InputInteger` to whole numbers, and the component strips ".". Needs a DS decision and a Figma link before phase 2.
- **Blocker 2 (CPD year home): real decision, not a build blocker.** Recommend the tab on the `tenantUsesCpd()` rule.
- **Blocker 3 (PDF layout): real** for the Figma handover; the prototype can use the toast stand-in.
- **Blocker 4 (what counts): real.** Without it, the empty state, course page and totals disagree. Confirm the pass-score rule.
- **Blocker 5 (stored hours): real**, and phase 1 handles it first. Good.
- **Order:** data first (1), then admin settings (2, 3, 4), then learner surfaces (5-8), then Learning Records (9). Move 9 to after 3 so the back-fill from phases 2 and 3 can be checked as it lands. Phase 4 before phase 6 is correct, because the CPD tab needs the year.

### Verdict

**Ready after plan fixes:**

1. Add the impact Callout with a count to the Award CPD card, and record an admin correction path for wrong back-filled hours in Still open (F1).
2. Change the fill rule to the nearest quarter hour, never up, and add the quarter-step error (F2).
3. Define the completed-below-pass-score state on the course page, CPD tab and journey diagram, with the "what counts" line (F3, F5).
4. Add CPD to the admin course header and a count to the toast (F4).
5. Move Learning Records (phase 9) to after phase 3.
6. Change the AC7 ticket wording, and confirm blockers 1 and 4 with Bruno, before phase 2 starts.
7. Fix the journey SVG: the toast shows "CPD hours set to 1.5" but the PRD's 20-minute course gives 0.25; add the not-passed and change-hours branches.
