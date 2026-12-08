# DES-379 - Events: duplicate an event and record who delivered it

Status: In Design Phase. Surface: admin web. Related: DES-376 (search, built), DES-377 (instructor invite), DEV-4740 (External Training approved list). Research notes: `2026-12-08-DES-379-events-duplicate-delivered-by.research.md`. Demo: https://claude.ai/artifact/RFVekT8bVxcHS86eUEG8LT (behaviour reference only).

## 1. Context

### The problem

Metro runs the same training several times on different dates. Each run is a new event, and the admin types every field again. Metro must also tell its board who delivered each training: their own staff or an outside provider. Today they add that column by hand.

Duplicate is table stakes: Lessonly, SmarterU, TalentLMS, Docebo and Cornerstone all copy an event or session. A per-session "delivered by" value from a shared provider list is less common. Cornerstone has a required vendor on each event; 5Mins keeps it lighter with Internal as the default.

"External" means who delivers the training, not where it happens.

### What the code does today

| Area | Real file / component | Today |
|---|---|---|
| Routes | `src/App.tsx` | `/manage/events`, `/manage/events/new` (full screen), `/manage/events/:id` |
| Data | `src/data/events.ts` | `EventSession` = date, start, duration, unit, timezone, location, instructor. No "delivered by". `createEvent`, `addSession`, `overlaps`, `moreSuffix` (~line 197), `eventsCsv` (~line 583, one row for each event) |
| Providers | `src/data/externalTraining.ts` | `ExternalProvider { id, name, archived }`, 8 seed providers, `duplicateProvider()`, `saveProvider()` |
| Event page | `EventDetails.tsx` | `RowActionsMenu` items: Copy event link, Cancel event. Menu hidden for cancelled events. Tabs Sessions, Learners, Overview |
| Create form | `CreateEvent.tsx` | One session only, from `emptySessionDraft()` (today, 12:00). `ready` needs name, date, start, duration, location |
| Session fields | `SessionFields.tsx` | Shared by `CreateEvent` and `SessionDrawer`. Online hides Location and Instructor |
| Edit | `EditEventDrawer.tsx`, `SessionDrawer.tsx` | Edit Details = title, description, theme. Session values are edited in the Edit session drawer |
| Session row | `EventBits.tsx` `SessionCard` | Name, "Instructor X", date tile, time, place, learners |
| Card | `eventCard.ts` `toCardItem()` → shared `EventCard` in `src/pages/calendar/CalendarView.tsx` | Also used by the learner page `src/pages/events/learnerEvents.tsx` |
| Inline provider add | `src/pages/account/components/ExternalTraining/CourseDrawer.tsx` + `ProviderModal.tsx` | `Dropdown` `footerLink` "Add Provider" opens the modal. On save, the new provider is selected |

### Decisions taken

| Decision | Reason |
|---|---|
| Each new run is a new event (Duplicate), not a new session | Metro's model: a session is one sitting, which can last several days; runs on different dates are separate events |
| The duplicate is named "[original name] (copy)" | Bruno's call |
| Duplicate copies every session (location, duration, instructor, timezone, delivered by); the date and the start time are cleared on each session | No lost work; the admin cannot keep an old date by accident |
| Duplicate does not copy invitations, registrations or attendance | A new run gets new people |
| Duplicate keeps the course link for a course event; the "copied from" indication is the only extra signal | Plainest option |
| "Delivered by" is set for each session, in the session details (`SessionFields`), next to Instructor; Internal is the default | Different sessions can have different instructors and providers; the Create Event form is the first session |
| Provider comes from the External Trainings approved list (DEV-4740); a missing provider is added inline as a name only; DEV-4740 rules apply (no duplicates, archived not offered, new provider shows on the approved list) | One list for both features |
| Sessions tab shows "Delivered by" for each session next to the instructor, in a row design shared with DES-377 | Per-session data needs a per-session view |
| For an event with more than one session, the card and Overview show the first value plus a count, for example "St John Ambulance, +1" | Same `moreSuffix` pattern as location on multi-session cards |
| Delivered by shows on online sessions too | An outside provider can run an online session, and the board report needs every event |
| External sessions do not create External Training records for attendees | Larger scope; a later item |
| Cancelled events cannot be duplicated: the ⋯ menu stays hidden on them | No change to today's behaviour |

Rejected: add a session to the same event for each run; one Delivered by value for each event; copy people with the duplicate.

### The user journey

**Job:** When an admin runs a training again, or must report who delivered it, they want to copy the earlier event and record the provider of each session, so that they can publish the new run in seconds and export a board-ready list without retyping details or adding columns by hand.

![User journey](./2026-12-08-DES-379-events-duplicate-delivered-by.journey.svg)

Claude Design: https://claude.ai/artifact/WmeqAHHJruCNiNz5rnqNnm

1. **Trigger** - Events list (`/manage/events`). The admin finds the last run (DES-376 search, Previous section) and opens it.
2. **Orient** - Event page. The admin opens the ⋯ menu and sees "Duplicate event" between "Copy event link" and "Cancel event".
3. **Act** - The admin selects "Duplicate event". The Create Event form opens in duplicate mode. A Callout says "Copied from [name]". The name reads "[name] (copy)". Every session is filled, but Date and Start are empty.
4. **Decide** - Create Event form, Session details. The admin selects a date and a start time for each session, deletes any copied session they do not need, and checks location, instructor and Delivered by. While a date or start is empty, Create Event stays disabled, and its tooltip names the first gap (for example "Select a date for Session 2."). If two sessions overlap, the existing "This overlaps with Session 1" error shows.
5. **Decide** - Delivered by, in each session. Internal is selected by default. If the admin selects External provider, the Provider dropdown shows and Create Event is disabled until a provider is selected. If the provider is missing, the admin selects "Add Provider", types the name in the modal and saves. The new provider is selected. A duplicate name shows "There's already a provider called X." Cancel closes the modal and changes nothing.
6. **Act** - The admin selects Create Event (or Create Course Event). The new event page opens on the Sessions tab. If the admin closes the form (X) instead, nothing is created and the Events list shows.
7. **Confirm** - Event page Sessions tab, Overview tab, the Events list card and Export CSV show "Internal" or the provider name.

### Acceptance criteria

The ticket has no formal ACs. These are its "What to design" and "States to cover" bullets, verbatim.

- **AC1** Event page, ⋯ menu (admin web): a Duplicate event option, next to Copy event link and Cancel Event.
- **AC2** Create Event form in duplicate mode (admin web): opens with every field copied from the original except date and start time, which the admin must pick before creating. Needs a clear indication of which event it was copied from.
- **AC3** Create and Edit event forms (admin web): a "Delivered by" choice: Internal (default) or External provider. External needs a provider picker from the External Trainings approved list, including adding a missing provider without leaving the form.
- **AC4** Event card on the Events list, and the event's Overview tab (admin web): show whether the event is Internal or which provider delivered it.
- **AC5** Duplicate: date and start time still to fill; Create disabled until they are picked.
- **AC6** Delivered by: Internal selected; External with no provider chosen yet (Create disabled); adding a new provider inline.

### Out of scope

Search (DES-376); instructor email and calendar invite (DES-377); creating External Training records for attendees of External sessions; bulk or repeating dates; copying people; learner-facing display of Delivered by; mobile app.

## 2. Research

Full notes and screenshots references are in the research file. Prior art never overrides the 5Mins DS, tokens or copy rules.

### Duplicating an event

| Source | What it does | Adopt / reject |
|---|---|---|
| [Lessonly: copy an event](https://intercom.help/lessonly/en/articles/5363110-copy-an-event) | "Copy" in the event menu opens a prefilled create form; title gets a "copy" suffix | Adopt: menu entry, prefilled form, suffix |
| [SmarterU: copying a session](https://support.smarteru.com/docs/copying-a-session) | Copies all session data; tells the admin to update date and time | Adopt; we go further and clear date and time |
| [Cornerstone: ILT Primary Vendor](https://help.csod.com/help/csod_0/Content/ILT/ILT_Events/ILT_Event_-_Create/ILT_Event_-_Create_-_Props_-_Primary_Vendor.htm) | A copied session keeps the provider and instructor | Adopt: copy keeps Delivered by and Instructor |
| [TalentLMS: ILT unit](https://help.talentlms.com/hc/en-us/articles/9651360955676-How-to-create-an-Instructor-Led-Training-ILT-unit) | Clone from the session menu; online sessions cannot be cloned | Reject the online limit |
| [Sana: live sessions](https://help.sana.ai/en/articles/20633-setting-up-a-sana-live-session), [recurring](https://help.sana.ai/en/articles/375046-creating-recurring-sana-live-sessions) | No duplicate; repeats go through the connected calendar | Nothing to adopt; Sana had no prior art |
| [Workday Learning admin guide](https://doc.workday.com/admin-guide/en-us/human-capital-management/learning/learning-content/chr1460978659140.html) | Search found no copy or vendor detail for ILT offerings | Nothing to adopt |

### Recording the provider

| Source | What it does | Adopt / reject |
|---|---|---|
| [Cornerstone: ILT Primary Vendor](https://help.csod.com/help/csod_0/Content/ILT/ILT_Events/ILT_Event_-_Create/ILT_Event_-_Create_-_Props_-_Primary_Vendor.htm) | Required vendor; sessions can differ from the event | Adopt per-session value; reject "required vendor" |
| [Wisconsin DPM: create a vendor](https://dpm.wi.gov/Documents/JobAids/Cornerstone/CSOD_Create_a_Vendor.pdf) | Vendors are "internal or external" training providers | Reject Internal as a vendor record; a radio is plainer |
| [OSU: add an instructor to a vendor](https://it.osu.edu/buckeyelearn/buckeyelearn-for-administrators/add-an-instructor-to-a-vendor) | Instructors must belong to a vendor | Reject: too heavy; Instructor stays free text |

### Mobbin

| Source | What it does | Adopt / reject |
|---|---|---|
| [Calendly: duplicating an event](https://mobbin.com/flows/cb66c0d5-8f09-4670-9190-86a43f3c5a5b) | "Duplicate" in the ⋯ menu; copy named "(clone)" | Adopt menu entry and suffix |
| [Luma: duplicating an event](https://mobbin.com/flows/589cf657-0963-4905-97b4-b715a91f27cb) | Copies everything except guests; forces a time choice | Adopt both rules; reject bulk repeat times |
| [Eventbrite: copying an event](https://mobbin.com/flows/7692e64b-fc2f-4a11-b79b-acfd2300b89d) | Creates "Copy of ..." as a draft at once | Reject: keeps the old date by accident |
| [Proton Calendar: duplicating an event](https://mobbin.com/flows/9445e873-8cdb-47ef-a748-e355f5d509d7) | Opens the normal form, prefilled | Adopt |
| [Google Classroom: copy class](https://mobbin.com/screens/e3f6e93d-4ea5-4b3a-a72a-05288dd82cdb) | "Rosters won't be copied" | Adopt the rule; reject the sentence (new event shows 0 learners) |
| [Bonsai](https://mobbin.com/screens/c7bbb8d9-25a5-4b69-823d-d7ca93eb7ac8), [HubSpot](https://mobbin.com/screens/86857734-421a-4c66-97f3-b03af54ce9e0), [Melio](https://mobbin.com/screens/22b6930f-3b4a-421f-9b67-e53578b97a26) | Create option in the select menu; Melio offers it when search is empty | Adopt our `footerLink`; prefill the typed text as the name |
| [Airwallex: new department](https://mobbin.com/screens/4a8bcfa7-7343-4687-be51-940f4d7ff231) | Inline create over the form; form values kept | Adopt via `ProviderModal` |
| [Monarch](https://mobbin.com/screens/7c3ba645-f3b1-4841-8eee-a451a7eb4f96), [Upwork](https://mobbin.com/screens/4bb83c80-bbfb-4460-b925-97d4feaddbd2) | Two radio cards with helper lines | Partly: two visible radios, without cards, inside each session |

### Build For Mars

| Source | What it does | Adopt / reject |
|---|---|---|
| [Chase: pasting payee details](https://builtformars.com/ux-bites/pasting-payee-details) | One action fills every field | Adopt: one Duplicate action fills the form |
| [Built for Mars: adding friction](https://builtformars.com/case-studies/bfm) | Friction helps when it forces a real decision | Adopt: empty date and start |
| [Slack: hides complexity](https://builtformars.com/case-studies/slack) | Show complexity only when needed | Adopt: Provider shows only after External provider |
| [FigJam: automatic naming](https://builtformars.com/ux-bites/figjams-automatic-naming) | "Option 1" copy becomes "Option 2" | Reject: "(copy)" is decided |

BFM has no direct lesson on duplication or inline create; these rows are the nearest principles.

## 3. Implementation

### Components and copy (from the DS and the copy rules)

- ⋯ menu: `RowActionsMenu` item "Duplicate event", Iconsax `Copy` 20px `--text-primary`. Action menu options are sentence case; the code's "Cancel event" is correct (the ticket's "Cancel Event" is not).
- Copied-from: `Alert type="Callout"` with `icon`, at the top of the form column. Title "Copied from Fire Warden Training". Message "Select a date and a start time for each session."
- Delivered by: two `Radio` controls in a `radiogroup` labelled "Delivered by": "Internal", "External provider". Not a Content switcher (that is for views).
- Provider: `Dropdown` `searchable`, label "Provider", placeholder "Select a provider", search "Search approved providers", empty text "No approved providers match "X"", `footerLink` "Add Provider" with Iconsax `Add`. Archived providers are left out.
- Add provider: reuse `ProviderModal` unchanged ("Add provider", "Provider name", "Save Provider", duplicate error). No toast: the new value shows in the field.
- No new component is needed. Tokens only from `src/styles/tokens.css`.

### Blockers

| # | Blocker | Recommendation |
|---|---|---|
| B1 | `CreateEvent` makes one session; a duplicate can have several | In duplicate mode, show one "Session N" block of `SessionFields` for each copied session, under "Session details". Run the `overlaps()` check between them, as `SessionDrawer` does. Create Event creates all sessions |
| B2 | The ticket says "Create and Edit event forms", but session values are not in Edit Details | Put Delivered by in `SessionFields`. It then shows in Create Event, Add session and Edit session. Leave `EditEventDrawer` unchanged. Call this out in the Figma annotations |
| B3 | `SessionFields` hides Instructor for online events, and Delivered by sits next to Instructor | Show Delivered by for in-person and online sessions. An outside provider can run a Teams session, and the board report needs every event. Confirmed by Bruno |
| B4 | A copied session can point to a provider that is now archived | Keep External provider selected, clear the provider and show the error "St John Ambulance is archived. Select another provider." Create Event stays disabled |
| B5 | `EventCard` is shared with the learner page | Add an optional admin-only field to `CalendarItem`, set only from the admin list. Learners see no change |
| B6 | Duplicate of a course event keeps `courseIds` | Course learners can be added through course enrolment as soon as the copy exists. Check that the copy adds no invites at create time; registration then follows the course rules |

### Phases

| Phase | Change | Verification | ACs | Steps |
|---|---|---|---|---|
| 1 (done 2026-12-08) | Data: `EventSession.providerId?: string` (empty = Internal); `duplicateEvent` draft builder. The copy keeps: name + " (copy)", description, online or in person, kind (standalone or course), theme, passcode, linked courses (`courseIds`), and for each session: duration, timezone, location or meeting platform, instructor and provider. The copy clears: each session's date and start. The copy does not take: invitations, registrations, attendance. Online or in person comes from the source event, never from the page address | Unit test in Vitest: copy has every listed field, the same sessions, no dates, no invites, same `courseIds`; an online source gives an online copy. Done: `duplicateEvent` and `EventDraft` in `src/data/events.ts`, 4 tests in `src/data/events.test.ts`. "Event availability" is not stored on an event today, so the copy cannot carry it; Phase 2 must check whether the Create Event form keeps it | AC2, AC5 | 3 |
| 2 (done 2026-12-08) | ⋯ menu "Duplicate event" → `/manage/events/new?from=<id>`, and `CreateEvent` duplicate mode: Callout, one block for each session, empty Date and Start, overlap check, a Trash button with a "Delete session" Tooltip on each copied session when there is more than one (no confirm, because nothing is saved yet), Create disabled until valid. While disabled, a DS Tooltip on Create Event names the first gap, for example "Select a date for Session 2."; it also shows on keyboard focus | Playwright: the option opens the form prefilled with the Callout; Create disabled with an empty date and the tooltip names it; enabled after all dates and starts; overlap error shows; deleting a copied session leaves the others and renumbers them; duplicate of an online event opens the online form | AC1, AC2, AC5 | 2-4, 6 |
| 3 (done 2026-12-08) | `SessionFields` Delivered by: Radio pair, Provider `Dropdown`, `footerLink` → `ProviderModal`, archived rule | Internal default; External with no provider disables Create; new provider is selected and shows on `/learning-records/external?tab=approved-list`; duplicate name error; the same field works in the Add session and Edit session drawers | AC3, AC6 | 5 |
| 4 (done 2026-12-08) | Display and export: `SessionCard` row next to Instructor (shared with DES-377), Overview "Delivered by" block, admin card line with `moreSuffix`. Export CSV gets a "Delivered by" column: one row for each event, unique values separated by semicolons, "Internal" when no session has a provider | Single and multi-session events show "Internal", "St John Ambulance" or "St John Ambulance, +1"; the CSV for a multi-session event with one Internal and one External session reads "Internal; St John Ambulance" | AC4 | 7 |
| 5 | Figma flows for admin web, light and dark, with all states from AC5 and AC6 (including the disabled tooltip and a deleted copied session) and the B2 annotation | `/figma-eval` passes | All | All |

### Risks to watch during build

- `emptySessionDraft()` fills today and 12:00. Duplicate mode must start with empty values, or the old-date protection fails.
- `SessionFields` is shared; a layout change also reaches the Add session and Edit session drawers. Check both.
- The `ProviderModal` must portal over the full-screen form and over the session drawer, and return focus to the Provider field.
- The Learners tab and attendance must show 0 for the copy; check no invite with `source: 'course'` is made at create time.
- The card line must not push the card past its current height on the Events list.
- Copy: keep "Add Provider" (Title Case button) and "Select a provider" (one term) everywhere.
- The "(copy)" suffix stays (Bruno's decision). If the admin does not rename the copy, learners see "(copy)" in the event name. This is a known trade-off.

### UX audit

**Verdict:** Ready after plan fixes. Full audit: [2026-12-08-DES-379-events-duplicate-delivered-by.ux-audit.md](./2026-12-08-DES-379-events-duplicate-delivered-by.ux-audit.md).

| Surface | Score |
|---|---|
| Step 1, Events list | 8/10 |
| Step 2, ⋯ menu "Duplicate event" | 9/10 |
| Steps 3-4, Create Event in duplicate mode | 6/10 |
| Step 5, Delivered by | 8/10 |
| Steps 6-7, Create and confirm | 6/10 |
| Whole journey | 7/10 |

**Changes made to the plan:**

- Export CSV gets a "Delivered by" column (Phase 4). It was under Still open; the audit rated its absence the most serious gap, because the board report is half of the job.
- In duplicate mode, the admin can delete a copied session when there is more than one (Phase 2).
- A Tooltip on the disabled Create Event button names the first gap (Phase 2).
- Phase 1 lists every copied field, and online or in person comes from the source event.
- Phases 2 and 3 are merged, so that the "opens prefilled" check can pass.

**Not taken:** the "Delivered by:" label on the card and the session row; a PRD note that existing sessions read Internal; dropping "(copy)" (kept by decision, trade-off recorded under Risks).

### Still open

None. Bruno settled the last four items on 2026-12-08; they are now under Decisions taken.
