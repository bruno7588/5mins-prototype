# DES-379 UX audit (pre-build) - duplicate an event and record who delivered it

Date: 2026-12-08. Auditor: ux-auditor (fresh review; I did not see the discussion that made the plan).

Inputs:

- PRD `2026-12-08-DES-379-events-duplicate-delivered-by.md` and its research notes.
- Journey SVG `2026-12-08-DES-379-events-duplicate-delivered-by.journey.svg` (7 steps plus 3 side states).
- Current screens, captured from the dev server at 1440 x 900, dark mode, in `2026-12-08-DES-379-ux-audit-screens/`:
  - `des379-01-event-page-menu.png` - `/manage/events/ev-spooky` with the ⋯ menu open (today: Copy event link, Cancel event).
  - `des379-02-create-event-form.png` - `/manage/events/new?type=in_person` (today: one session, Date prefilled with today, Start 12:00).
  - `des379-03-events-list.png` - `/manage/events` (card with "Where:" meta line, status and attendee row).
- Code read: `CreateEvent.tsx`, `SessionFields.tsx`, `EventDetails.tsx`, `eventCard.ts`, `DatePickerField.tsx`, `Dropdown.tsx` (`footerLink`).

## 1. Plan

- Write the job and the job stage for each journey step.
- Check each planned screen against the DS (`RowActionsMenu`, `Alert` Callout, `Radio`, `Dropdown` `footerLink`, `ProviderModal`) and today's screens.
- Run Nielsen's 10 over the whole flow.
- Compare with Build For Mars and Mobbin evidence on long forms with a disabled commit button.
- Review the planned copy against the 5Mins copy rules and STE.
- Write ranked findings, then the scores, summary and recommendations.
- Check the plan: journey coverage, ACs, Confirm stage, blockers and phase order.

## 2. Audit plan table

| Criterion | Description | Pass/Fail | Notes |
|---|---|---|---|
| Job fit | The flow lets the admin publish a new run fast and report who delivered it | Partial | Duplicate half is covered. The report half (Export CSV) has no phase |
| Nielsen's 10 | See section 5 | Partial | Main gaps: error prevention on the long form, visibility of why Create is disabled |
| Apple HIG (clarity, deference, feedback) | Feedback after create, clear primary action | Pass | Create opens the new event page, the same as today |
| WCAG 2.2 AA | Radio group label, focus return from modal, disabled button reason | Partial | `radiogroup` labelled "Delivered by" is planned. A disabled button with no reason fails 3.3.1 intent for a long form |
| Visual design | Tokens only, existing components, card height | Pass with risk | Card line must not add a row (PRD risk noted) |
| Interaction design | One action fills the form; friction only on Date and Start | Pass with gap | Admin cannot remove an unwanted copied session before create |
| Brand and copy | Sentence case, Title Case buttons, STE, one term for one thing | Pass with 2 fixes | "Internal" on the card needs its label; "(copy)" suffix leaks |
| DS rule: no new components | Every element maps to an existing component | Pass | No new component is needed |

## 3. The job

**Job:** When the same training must run again, or the board asks who delivered last quarter's training, admins want to reuse the last run and tag each session with its provider, so they can publish the new dates in a minute and hand over a complete list, without retyping details or keeping a separate spreadsheet.

- **Situation that triggers it:** a repeat run is due (Push: retyping 3 sessions of the same details), or the board report is due (Push: a hand-added column in a spreadsheet).
- **Progress:** from "I rebuild each run by hand and keep provider data outside 5Mins" to "the new run is live and every session already carries who delivered it".
- **Two jobs in one ticket.** The duplicate job ends when the new event is live. The reporting job ends when the export holds the right provider for every session. The plan serves the first job end to end and stops the second job before its Confirm stage.

### Job stage per journey step

| Step | Surface | Stage it must support | Holds? |
|---|---|---|---|
| 1 | Events list (`des379-03`) | Trigger | Yes. Search and "Previous events" exist (DES-376) |
| 2 | Event page ⋯ menu (`des379-01`) | Orient, then Decide | Yes. One new item in an existing two-item menu |
| 3 | Create Event, duplicate mode (planned; base `des379-02`) | Orient | Mostly. Callout and empty Date/Start say what is left. The name suffix and session count are not explained |
| 4 | Session details, each session | Decide | Breaks when the copy has a session the new run does not need |
| 5 | Delivered by, each session | Decide | Yes. Progressive disclosure is right |
| 6 | Create Event | Act | Breaks when Create is disabled below the fold with no reason |
| 7 | Event page, Overview, Events list card | Confirm | For the duplicate job, yes. For the report job, no: the CSV is not in the plan |

## 4. Layout and visual analysis

### Layout

- Today's Create Event form (`des379-02`) holds one session block of six fields in a two-column grid, then Event type cards, Theme, and the CTA at the bottom right. In duplicate mode with three sessions (the seed event `ev-spooky` has three), the form gets about three times longer, and each block also gets a Delivered by radio pair and maybe a Provider field. The Create Event button moves well below the fold.
- Each copied session block needs a heading ("Session 1", "Session 2") so that an overlap error ("This overlaps with Session 1") can point somewhere the admin can find. The PRD says "Session N" blocks; keep the heading at the same level as on the event page.
- Delivered by sits next to Instructor. Online sessions hide Instructor, so the Delivered by pair will sit alone in the grid for online events (B3). That is acceptable; place it in the same grid slot in both modes so the eye finds it.

### Typography

- No new type styles. Session block titles must reuse the existing section title style (`eva-section-title`) one level down, not a new size.
- The Callout title "Copied from Fire Warden Training" holds a full event name. Long names (the seed has "Spooky Skill Battle Royale: The Ultimate Halloween Soft Skills Showdown!") will wrap to two lines. That is fine in a Callout; do not truncate the name, it is the only proof of the source.

### Color

- Delivered by uses DS `Radio` (amber `--selected` when checked). Event type above uses radio cards with an amber border. Two radio styles on one form is correct per the PRD (plain radios inside a dense grid) and does not need change.
- The archived-provider error uses `--text-error` under the field. This is the only error that can show on load without user input. That is correct here, because the data really is wrong.

### Interactions

- One action (Duplicate event) fills the form. Correct.
- Empty Date and Start are deliberate friction. Correct, and `DatePickerField` supports an empty value (placeholder "dd/mm/yyyy"), so `emptySessionDraft()` must not be used.
- Gap: no way to drop a copied session before create. On the event page each session already has a Delete icon when there is more than one session (`EventDetails.tsx` line ~147). The create form has no equivalent.
- Gap: a disabled primary button at the end of a long form gives no reason.
- `ProviderModal` over the full-screen form: focus must return to the Provider field and the new provider must show as selected. The PRD lists this as a risk. Good.

### System-level fixes

1. Wherever a long create form keeps its commit button disabled, show the first missing item in a DS Tooltip on the disabled button (the DS already has the "disabled + tooltip" edge state).
2. Any meta value on the shared `EventCard` that is not self-explaining gets a label prefix, the same as "Where:".

## 5. Heuristic evaluation (Nielsen's 10)

| Heuristic | Assessment | Severity (0-4) | Suggested fix |
|---|---|---|---|
| 1. Visibility of system status | After create, the event page opens on Sessions with Delivered by on each row. Before create, a disabled Create Event far below the fold does not say what is missing | 3 | Tooltip on the disabled button names the first gap, for example "Select a date for Session 2." |
| 2. Match with the real world | "Duplicate event", "Delivered by", "Internal" and "External provider" match the board report language. "Internal" alone on a card can read as a place | 2 | Card meta reads "Delivered by: Internal", the same pattern as "Where:" |
| 3. User control and freedom | Close (X) creates nothing. But a copied session cannot be removed before create, so the admin must invent a date for a session they do not want, then delete it later | 3 | Delete icon on each copied session block when there is more than one |
| 4. Consistency and standards | Uses the `CourseDrawer` provider pattern, `RowActionsMenu` and Callout. Delete on session blocks would match the event page | 1 | Reuse the event page's Trash icon button and "Delete session" tooltip |
| 5. Error prevention | Empty Date and Start stop an old date by accident. The "(copy)" suffix is not prevented: it goes live to learners and into the export if the admin forgets to rename | 2 | Drop the suffix (the Callout already shows the source); see F5 |
| 6. Recognition over recall | The Callout names the source event. The provider list is searchable and shows only approved providers | 0 | None |
| 7. Flexibility and efficiency | One action fills everything. Inline Add Provider avoids a trip to Learning records | 0 | None |
| 8. Aesthetic and minimalist design | Provider field shows only after External provider. The card is already dense (`des379-03`: date, time, place, status, avatars) | 2 | Put Delivered by on the existing "Where:" line row or the instructor slot; do not add a row |
| 9. Help users recover from errors | Overlap and duplicate-provider errors exist. The archived-provider error is clear and actionable | 1 | None beyond the copy check below |
| 10. Help and documentation | Not needed for this flow | 0 | None |

## 6. Build For Mars and Mobbin comparison

**What BFM teaches here.** BFM has no lesson on event duplication; the research file already says so. The nearest lessons:

- [JustEat: scrolling past options](https://builtformars.com/ux-bites/scrolling-past-options). If the user scrolls past a required choice, JustEat reminds them at the bottom, next to the disabled Add button, with one tap back to the gap. This is the exact situation of a three-session duplicate: the admin reaches a disabled Create Event and needs to know which session is not complete. Supports R3.
- [Fiverr: conversation prompts](https://builtformars.com/ux-bites/conversation-prompts). A prefilled message keeps Send disabled, and a hint says what to complete. Prefill plus a forced edit is good friction only when the reason shows. Supports R3 and the Callout message.
- From the PRD research (not re-fetched by me): Chase one-action fill and BFM's "adding friction" principle. Both fit the plan.

**Mobbin, retrieved for this audit.**

- [Going: form with disabled Continue and inline field error](https://mobbin.com/screens/bb2eab9b-636a-4647-9a82-873d25508bf9) and [Navan: create account with "Mandatory field" errors](https://mobbin.com/screens/715cbbe6-f797-4df8-8a82-cd6e9f00f598). Both keep the commit disabled but mark the missing fields. Supports R3; in 5Mins the lighter version is the tooltip, because Date and Start are empty on purpose and should not show red errors on load.
- [Square: "complete all of the required fields" message](https://mobbin.com/screens/2d04b11c-f3d4-4937-a056-1e1898bec97d). A generic message without the field name. Reject: name the session.

**Mobbin, cited by the PRD research** (Luma, Calendly, Proton, Eventbrite flows) support the menu entry and the forced time choice. Luma copies "everything except the guest list", which matches the plan. Calendly's "(clone)" copy is created switched off, so its suffix never reaches attendees; 5Mins creates the copy live, which is why F5 matters more here.

## 7. Copy review (5mins-copy-review, STE)

| Place | Planned copy | Verdict | Change |
|---|---|---|---|
| ⋯ menu | Duplicate event | Pass | None. Sentence case action menu |
| Callout title | Copied from Fire Warden Training | Pass | None |
| Callout message | Select a date and a start time for each session. | Pass | None. One instruction, imperative |
| Name | Fire Warden Training (copy) | Risk | See F5 |
| Section / radiogroup label | Delivered by | Pass | None |
| Radios | Internal / External provider | Pass | None |
| Provider field | Provider; "Select a provider"; "Search approved providers"; "No approved providers match "X"" | Pass | None. Same terms as `AddExternalTrainingDrawer` |
| Footer link | Add Provider | Pass | Title Case, it is a button |
| Modal | Add provider / Provider name / Save Provider; "There's already a provider called X." | Pass | Reused unchanged |
| Archived error | St John Ambulance is archived. Select another provider. | Pass | None. Two sentences, one idea each |
| Card value | Internal / St John Ambulance, +1 | Fail | "Delivered by: Internal" and "Delivered by: St John Ambulance, +1", the same as "Where:" |
| Session row | (not given in the PRD) | Gap | Match the instructor line: "Delivered by St John Ambulance" next to "Instructor Martina Rossi" |
| Disabled Create tooltip (new) | none | Gap | "Select a date for Session 2." / "Select a start time for Session 2." / "Select a provider for Session 1." One idea each, names the session |

## 8. Findings (ranked by impact on progress)

### F1. The reporting job has no Confirm stage in the plan (severity 4)

- **Job context:** Hand the board a list of who delivered each training, without a hand-added column.
- **Job stage:** Confirm.
- **Observed friction:** The journey's step 7 asks "Will this show correctly in the board report?" The Events list has Export CSV (`des379-03`). But the PRD puts the CSV under "Still open" and no phase changes `eventsCsv`. The admin can record Delivered by but cannot get it out.
- **Forces explanation:** Habit wins. The spreadsheet the admin keeps today is still needed, so the new field reads as extra data entry with no pay-off. The Pull of the feature (board-ready export) is the reason Metro asked for it.
- **Behavioural consequence:** Admins export, then add the provider column by hand again, or stop filling Delivered by because it never reaches the report.
- **Recommendation:** Move the CSV into Phase 5. Take the PRD's own recommendation: one row for each event, a "Delivered by" column, unique values separated by semicolons, "Internal" when empty. Add a verification line: export a multi-session event and check the column.

### F2. A copied session the new run does not need blocks Create (severity 3)

- **Job context:** Publish the new run with the sessions it really has.
- **Job stage:** Decide, then Act.
- **Observed friction:** Duplicate copies every session and keeps Create Event disabled until each one has a date and a start. The create form has no way to remove a session. On the event page (`des379-01`) each session has a Delete icon; in the form it does not.
- **Forces explanation:** Anxiety. To continue, the admin must type a fake date for a session they do not want, and trust that they will remember to delete it after create. Meanwhile learners can register for it.
- **Behavioural consequence:** Admins abandon duplicate for a fresh Create Event, or create a ghost session that leaks into the learner list and the export.
- **Recommendation:** In duplicate mode, show the event page's Trash icon button with the "Delete session" tooltip on each session block when there is more than one. No confirm: nothing is saved yet. Renumber the remaining blocks. No new component.

### F3. Create Event is disabled below the fold with no reason (severity 3)

- **Job context:** Act and move on.
- **Job stage:** Act.
- **Observed friction:** With three sessions, Create Event sits far below the first session (`des379-02` already places it at the bottom with one session). If Session 2 has no start, the button is grey and silent.
- **Forces explanation:** Anxiety. The admin cannot tell if the form is broken or which of several blocks is not complete, so confidence to act drops at the last step.
- **Behavioural consequence:** Scrolling up and down to compare blocks, or reloading and starting again.
- **Recommendation:** Keep Create disabled (AC5), and add the DS Tooltip on hover and focus of the disabled button that names the first gap ("Select a date for Session 2."). Evidence: [JustEat](https://builtformars.com/ux-bites/scrolling-past-options), [Going](https://mobbin.com/screens/bb2eab9b-636a-4647-9a82-873d25508bf9). The button needs a focusable wrapper so keyboard users also get the tooltip.

### F4. "Internal" on the card can read as a place (severity 2)

- **Job context:** Scan the list and see who delivers each run.
- **Job stage:** Confirm.
- **Observed friction:** The card meta is "Where: Main office, room 101" (`des379-03`). A bare "Internal" or "St John Ambulance" next to it reads as a location. The PRD itself warns that "External" means who delivers, not where.
- **Forces explanation:** Anxiety. The admin is not sure the value means what the board report means.
- **Behavioural consequence:** Opening each event to check, the repeated-checking signal of missing confidence.
- **Recommendation:** Prefix the value: "Delivered by: Internal". Put it on the existing meta row so the card height does not change.

### F5. The "(copy)" suffix can go live to learners (severity 2)

- **Job context:** Publish a run that looks like the real training.
- **Job stage:** Act.
- **Observed friction:** The name reads "[name] (copy)". Create publishes at once, and nothing asks the admin to rename. The Callout only asks for dates.
- **Forces explanation:** Habit. Admins focus on the fields that block Create; a valid name does not block, so they do not look at it.
- **Behavioural consequence:** Learners see "Fire Warden Training (copy)" on their events page; the export carries it; the admin renames later in Edit Details.
- **Recommendation:** Simplest: do not add a suffix. The Callout already shows the source, and the Events list separates runs by date. If Bruno keeps "(copy)", accept the rename step and add it to the Figma annotations as a known trade-off. Do not add more Callout copy.

### F6. "Every field copied" is not listed, so online and course duplicates can drift (severity 2)

- **Job context:** Trust that the copy is the same training.
- **Job stage:** Orient.
- **Observed friction:** `CreateEvent` reads delivery from `?type=`, kind from `?kind=`, and holds passcode, theme and description in local state. Phase 1 lists name and sessions only. A duplicate of an online event opened at `?from=<id>` would render the in-person form unless delivery comes from the source.
- **Forces explanation:** Anxiety. One wrong field (an in-person form for an online event, a lost passcode) breaks trust in every copied field.
- **Behavioural consequence:** The admin re-checks every field, which removes the time saved.
- **Recommendation:** In Phase 1, list the copied fields: title + suffix, description, delivery, kind, theme, passcode, courseIds, and each session (duration, unit, timezone, location, instructor, providerId). Delivery comes from the source event, not the query string. Add a Phase 3 check for an online duplicate.

### F7. Internal as a silent default can misstate past training (severity 2)

- **Job context:** A correct board report for past runs as well as new runs.
- **Job stage:** Confirm.
- **Observed friction:** `providerId` empty = Internal. Every existing session, including past runs that an outside provider delivered, will show "Internal" from day one.
- **Forces explanation:** Anxiety at report time; the data looks complete but is not.
- **Behavioural consequence:** Admins do not trust the column for the first quarter and go back to the spreadsheet.
- **Recommendation:** Keep the default (it is the plainest), but state in the PRD that existing sessions read Internal and that admins correct them in Edit session. Check that Edit session is available on past events; if it is not, say so in "Still open".

### F8. Course event duplicate goes live to course learners at create (severity 1)

- **Job context:** Publish a new run of a course event.
- **Job stage:** Act.
- **Observed friction:** B6 keeps `courseIds`. The existing Alert in the form already says learners are added through course enrolment. The plan checks that no invites are made at create time.
- **Forces explanation:** Minor anxiety; the existing Alert counters it.
- **Behavioural consequence:** None expected.
- **Recommendation:** Keep B6. Add one check: a course learner sees both runs on the learner course page and can register for the new one.

## 9. Validation and close

- Each journey step maps to a planned UI element: menu item (2), Callout + empty fields (3), session blocks (4), radio + dropdown + modal (5), Create button (6), session row, Overview block and card line (7). The mapping is correct. The one unmapped job outcome is the export (F1).
- Further review needed: yes, once Figma flows exist, a `/test-feature` pass on a three-session online duplicate.

**Does this flow help the user feel confident enough to make progress?** For a single-session repeat run, yes. For a multi-session repeat run, not yet: the admin cannot drop a session (F2) and cannot see why Create is disabled (F3). For the board report, no: the value does not reach the export (F1).

## 10. Scores

| Surface or flow | Score | Summary |
|---|---|---|
| Step 1, Events list (trigger) | 8/10 | Search and Previous events find the last run; no change needed |
| Step 2, ⋯ menu Duplicate event | 9/10 | One clear item in the right place, correct case and icon |
| Steps 3-4, Create Event in duplicate mode | 6/10 | Right friction on Date and Start; no way to drop a session and a silent disabled button |
| Step 5, Delivered by | 8/10 | Progressive disclosure and inline add reuse proven parts; default hides legacy gaps |
| Steps 6-7, Create and Confirm | 6/10 | New event page confirms the duplicate; card value is ambiguous and the export is missing |
| Whole journey | 7/10 | Duplicate job is close to done; reporting job stops before Confirm |

## 11. Executive summary

The plan is lean and uses only existing DS parts: a menu item, a Callout, radios, the `footerLink` provider pattern and `ProviderModal`. Empty Date and Start are the right friction. Three problems remain. First, the board report, which is half of the job, never gets the Delivered by value because the CSV is left open. Second, a multi-session duplicate forces the admin to date every copied session, with no way to drop one, behind a disabled button that does not say what is missing. Third, small trust gaps: a bare "Internal" on the card reads as a place, the "(copy)" suffix can go live, and "every field" is not listed for online and course events. All fixes are small and need no new component.

## 12. Recommendations (easiest first)

1. **Label the card value** "Delivered by: Internal" on the existing meta row (F4; `des379-03`, step 7).
2. **Name the session row value** "Delivered by St John Ambulance", the same shape as "Instructor Martina Rossi" (copy gap; step 7).
3. **List the copied fields in Phase 1** and take delivery from the source event; add an online-duplicate check to Phase 3 (F6; steps 3-4).
4. **Decide the "(copy)" suffix again**: drop it, or record the rename step as a known trade-off (F5; step 3).
5. **State the legacy rule** in the PRD: existing sessions read Internal; admins correct them in Edit session; confirm Edit session works on past events (F7; step 7).
6. **Tooltip on the disabled Create Event** naming the first gap per session (F3; `des379-02`, step 6).
7. **Delete icon on each copied session block** when there is more than one, reusing the event page's Trash button and tooltip (F2; `des379-01`, step 4).
8. **Put Export CSV into Phase 5** with a "Delivered by" column and a verification line (F1; `des379-03`, step 7).

## 13. Plan check

### Journey coverage

| Step | Phase | Note |
|---|---|---|
| 1 Events list | none (exists, DES-376) | Fine |
| 2 ⋯ menu | 2 | Fine |
| 3 Duplicate mode opens | 1, 3 | Field list missing (F6) |
| 4 Session details | 3 | No session removal (F2) |
| 5 Delivered by | 4 | Fine |
| 6 Create | 3 | No reason on disabled button (F3) |
| 7 Confirm | 5 | Card label (F4) |
| Job outcome: board report | **none** | F1 |

No phase serves no step. Phase 6 (Figma) serves all.

### Acceptance criteria

| AC | Step | Phase | Can the plan meet it? |
|---|---|---|---|
| AC1 Duplicate in ⋯ menu | 2 | 2 | Yes |
| AC2 Prefilled form, source shown | 3 | 1, 3 | Yes, if F6 lists every field |
| AC3 Delivered by in create and edit, inline add | 5 | 4 | Yes, through `SessionFields` (B2). Phase 4 verification must also cover the Add session and Edit session drawers |
| AC4 Card and Overview show the value | 7 | 5 | Yes |
| AC5 Date and start empty, Create disabled | 4, 6 | 3 | Yes |
| AC6 Internal, External with no provider, inline add | 5 | 4 | Yes |

### Confirm stage

The duplicate journey ends at Confirm: the new event page shows each session's Delivered by. The reporting journey ends at Act: the value is recorded but does not reach the export.

### Blockers and order

- B1 to B6 are real; I agree with each recommendation. B3 (Delivered by on online sessions) is right.
- Order issue: Phase 2's check ("the form opens prefilled") cannot pass before Phase 3 builds duplicate mode. Change Phase 2's check to "the option opens `/manage/events/new?from=<id>`", or merge Phases 2 and 3.
- Phase 3 must add the session Delete (F2) and the disabled tooltip (F3) so they are verified with the rest of the form.

**Verdict: Ready after plan fixes** - (1) add Export CSV "Delivered by" to Phase 5; (2) let the admin delete a copied session in the form; (3) tooltip on the disabled Create Event naming the gap; (4) list every copied field and take delivery from the source; (5) label the card value "Delivered by:"; (6) fix the Phase 2 verification order.
