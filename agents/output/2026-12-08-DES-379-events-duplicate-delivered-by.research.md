# DES-379 research notes - duplicate an event and record who delivered it

Date: 2026-12-08. These notes support the PRD `2026-12-08-DES-379-events-duplicate-delivered-by.md`.

## 1. Internal research (code, design system, copy)

### Code read

| File | What it does today | What matters for DES-379 |
|---|---|---|
| `src/App.tsx` | Routes `/manage/events`, `/manage/events/new` (full-screen, outside the shell), `/manage/events/:id` | Duplicate can reuse `/manage/events/new` with a source id, for example `?from=<eventId>` |
| `src/data/events.ts` | `EventItem` (title, description, delivery, kind, themeImage, passcode, status, sessions, courseIds); `EventSession` (date, start, duration, unit, timezone, location, instructor); `createEvent`, `addSession`, `updateSession`, `overlaps`, `moreSuffix` (~line 197), `eventsCsv` (~line 583) | `EventSession` has no "delivered by" field. `moreSuffix(count, noun)` gives the ", +1 ..." pattern. `eventsCsv` writes one row for each event with 9 columns |
| `src/data/externalTraining.ts` | `ExternalProvider { id, name, archived }`; 8 seed providers (St John Ambulance, Red Cross Training, NEBOSH, ...); `duplicateProvider(name)`, `saveProvider`, `setProviderArchived`, `providerById` | One shared provider list. Duplicate check and archive flag exist already |
| `src/pages/event-admin/CreateEvent.tsx` | Full-screen form: `InputInline` name and description, "Session details" (`SessionFields`), Passcode (online), "Event type" radio cards (`eva-type-card`, in-person only), `ThemeField`, course `Alert`, `Button` Create Event / Create Course Event. `ready` needs name, date, start, duration and location | Creates exactly one session. Has no prefill or duplicate mode |
| `src/pages/event-admin/SessionFields.tsx` | Grid: `DatePickerField` Date, `Dropdown` Start (every 30 min), `InputInteger` + `Dropdown` Duration, read-only Time zone, and for in-person only `InputField` Location and "Instructor (optional)". `emptySessionDraft()` sets today and 12:00 | Shared by Create Event and the Add/Edit session drawer: one change reaches both. Online hides Instructor |
| `src/pages/event-admin/SessionDrawer.tsx` | Add session / Edit session side drawer; a new session copies the last one plus one day; overlap error "This overlaps with Session 1" | This is the real "edit" surface for session fields |
| `src/pages/event-admin/EditEventDrawer.tsx` | Edit Details drawer: title, description, theme only | Not a place for a per-session value |
| `src/pages/event-admin/EventDetails.tsx` | Header: `EventTypeLabel`, Course/Standalone `Badge`, `RowActionsMenu` (Copy event link, Cancel event), Edit Details; `Tabs` Sessions, Learners, Overview; Overview = "About the event" + organiser + `LinkedCourses` | Duplicate goes into the `RowActionsMenu` items. The menu is hidden for cancelled events |
| `src/pages/event-admin/EventBits.tsx` | `SessionCard`: name, "Instructor X", date tile, time, place, learner count | Per-session "Delivered by" goes next to the instructor (shared row with DES-377) |
| `src/pages/event-admin/eventCard.ts` | `toCardItem()` maps an event to the shared `EventCard` (`src/pages/calendar/CalendarView.tsx`) | Also used by the learner page `src/pages/events/learnerEvents.tsx`, so an admin-only line needs a flag |
| `src/pages/account/components/ExternalTraining/ProviderModal.tsx` | "Add provider" modal: "Provider name" field, error "There's already a provider called X.", Cancel / Save Provider | Ready-made inline-create step |
| `src/pages/account/components/ExternalTraining/CourseDrawer.tsx` | Providers `Dropdown` with `footerLink` "Add Provider" (Iconsax `Add`), opens `ProviderModal`; on save the new provider is selected | The exact pattern the ticket asks for, already in production code. No toast after save |
| `src/pages/learning-records/components/ExternalTraining/AddExternalTrainingDrawer.tsx` | Provider `Dropdown` with `searchable`, "Search approved providers", archived providers left out, `emptyText` "No approved providers match ..." | Copy and filter rules to reuse |

### Design system

| Need | Component and doc | Note |
|---|---|---|
| Duplicate option in ⋯ menu | `RowActionsMenu` (`row-actions-menu.md`), Iconsax `Copy` 20px, `--text-primary` | Action menu options are sentence case: "Duplicate event". The code already says "Cancel event" (the ticket's "Cancel Event" is a typo against the copy rules) |
| "Copied from" indication | `Alert type="Callout"` with `icon` (`alerts-toast.md`) | Callout = neutral guidance. Not an Alert (warning) and not a Toast (leaves the screen) |
| Internal / External choice | `Radio` (`selection-controls.md`) | `dropdown.md`: 2 to 6 exclusive options that stay visible → Radio. Content switcher is for views, not values (`chips-switcher-tabs.md`). The input.md "Radio option row" is not built |
| Provider picker with inline add | `Dropdown` `searchable` + `footerLink` (`dropdown.md`, "e.g. Add Provider") + `ProviderModal` on `ConfirmModal` (`confirm-modal.md`) | No missing component. The modal portals, so it stacks over a drawer (`overlays.md`) |
| Empty date and start | `DatePickerField` with `value=""` shows "dd/mm/yyyy"; `Dropdown` with no value shows the placeholder | `emptySessionDraft()` must not be reused for duplicate mode |
| Delivered by on card and Overview | `Badge` or meta line on the shared `EventCard`; Overview block with `eva-section-title` | Decide the exact element in Figma from existing card parts; no new component |

### Copy (5mins-copy-review, STE100)

| Place | Proposed copy | Why |
|---|---|---|
| ⋯ menu | Duplicate event | Sentence case action menu; same verb as the ticket |
| Callout title | Copied from Fire Warden Training | The one fact the screen does not show |
| Callout message | Select a date and a start time for each session. | One instruction, imperative, 10 words |
| New name | Fire Warden Training (copy) | TP decision |
| Section label | Delivered by | Matches the ticket and the board report column |
| Radio options | Internal / External provider | Ticket wording |
| Provider field | Label "Provider"; placeholder "Select a provider"; search "Search approved providers"; empty "No approved providers match "X"" | Reuses `AddExternalTrainingDrawer` wording: one term for one thing |
| Footer link | Add Provider | Button copy is Title Case; matches `CourseDrawer` |
| Modal | Add provider / Provider name / Save Provider; error "There's already a provider called X." | Reuse `ProviderModal` unchanged |
| Archived provider on a copy | St John Ambulance is archived. Select another provider. | Two sentences, one idea each; the condition is the fact |
| Card and Overview | Internal / St John Ambulance / St John Ambulance, +1 | Existing `moreSuffix` pattern |

Rejected wording: the demo's "Copy the details, then pick a new date and time" menu description (repeats what the form shows), "Add it to the approved list" (a second term for Add Provider), "Run by your own team." helper (not needed; "Internal" is clear to admins).

## 2. External research

### Duplicating an event or session

| Source | What it does | Adopt / reject |
|---|---|---|
| [Sana: setting up a live session](https://help.sana.ai/en/articles/20633-setting-up-a-sana-live-session), [recurring Sana Live sessions](https://help.sana.ai/en/articles/375046-creating-recurring-sana-live-sessions) | No duplicate. Repeats are made through a connected Google or Outlook calendar; a past session can be "presented" again | Reject: no prior art for duplicate in Sana. Their gap supports a plain Duplicate |
| [Lessonly / Seismic: copy an event](https://intercom.help/lessonly/en/articles/5363110-copy-an-event) | "Copy" in the event's command menu opens a new event form with every detail filled; the title gets a "copy" suffix; the admin selects Create Event | Adopt: menu entry on the event page, prefilled create form, "(copy)" suffix |
| [SmarterU: copying a session](https://support.smarteru.com/docs/copying-a-session) | Copy duplicates all session information; the admin must update the date and time | Adopt the rule that date and time are the fields to change. We go further and clear them |
| [TalentLMS: ILT unit](https://help.talentlms.com/hc/en-us/articles/9651360955676-How-to-create-an-Instructor-Led-Training-ILT-unit) (from search summary; page returned 403 to the fetch) | Clone from the session menu; online sessions cannot be cloned | Reject the online limit: 5Mins duplicates both kinds |
| [Docebo community: duplicating ILT](https://community.docebo.com/product-q-a-7/duplicating-a-ilt-course-10756), [update on ILT](https://community.docebo.com/pdg-enhancements-to-the-ilt-and-v-ilt-course-experience-119/update-on-ilt-14943) | Sessions could be duplicated; full ILT course copy was added later. Help centre returned 403 | Context only: duplicate is table stakes in LMSs |
| [Cornerstone: ILT Primary Vendor](https://help.csod.com/help/csod_0/Content/ILT/ILT_Events/ILT_Event_-_Create/ILT_Event_-_Create_-_Props_-_Primary_Vendor.htm) | A copied session keeps the provider and instructor of the original | Adopt: the copy keeps Delivered by and Instructor |
| [Workday Learning admin guide](https://doc.workday.com/admin-guide/en-us/human-capital-management/learning/learning-content/chr1460978659140.html) | Search found no copy or vendor detail for ILT offerings | Nothing to adopt |

### Recording who delivered the training

| Source | What it does | Adopt / reject |
|---|---|---|
| [Cornerstone: ILT Primary Vendor](https://help.csod.com/help/csod_0/Content/ILT/ILT_Events/ILT_Event_-_Create/ILT_Event_-_Create_-_Props_-_Primary_Vendor.htm) | Required vendor on each event; sessions can differ from the event | Adopt per-session value. Reject "required vendor" for internal training: Internal is a default, not a vendor record |
| [Wisconsin DPM: Cornerstone create a vendor](https://dpm.wi.gov/Documents/JobAids/Cornerstone/CSOD_Create_a_Vendor.pdf) | Vendors are "the training providers, either internal or external" | Reject modelling Internal as a vendor; one radio is plainer for Metro |
| [OSU BuckeyeLearn: add an instructor to a vendor](https://it.osu.edu/buckeyelearn/buckeyelearn-for-administrators/add-an-instructor-to-a-vendor) | Instructors must belong to the vendor before scheduling | Reject: too heavy. Instructor stays free text |

### Mobbin

| Source | What it does | Adopt / reject |
|---|---|---|
| [Calendly: duplicating an event](https://mobbin.com/flows/cb66c0d5-8f09-4670-9190-86a43f3c5a5b) | "Duplicate" in the row ⋯ menu; the copy is named "(clone)" and opens in an edit panel, turned off | Adopt the ⋯ entry and suffix. Reject a hidden "off" state |
| [Luma: duplicating an event](https://mobbin.com/flows/589cf657-0963-4905-97b4-b715a91f27cb) | "Clone Event: everything except the guest list and event blasts will be copied", then a "Choose Times" step, then a list of new events | Adopt: people are not copied and the time is a forced choice. Reject bulk repeat times (out of scope) |
| [Eventbrite: copying an event](https://mobbin.com/flows/7692e64b-fc2f-4a11-b79b-acfd2300b89d) | "Copy Event" in the row menu creates "Copy of ..." as a Draft at once | Reject: an instant draft would keep the old date by accident |
| [Proton Calendar: duplicating an event](https://mobbin.com/flows/9445e873-8cdb-47ef-a748-e355f5d509d7) | Duplicate icon opens the full event form, prefilled, then Save | Adopt: the copy opens in the normal form |
| [Google Classroom: copy class](https://mobbin.com/screens/e3f6e93d-4ea5-4b3a-a72a-05288dd82cdb) | Prefilled copy form; "Rosters and announcements won't be copied" | Adopt the rule. Reject stating it on screen: the new event shows 0 learners |
| [Hotjar: duplicate widget](https://mobbin.com/screens/d9770b91-72f9-440d-adee-bef1fcd69b97), [VEED](https://mobbin.com/screens/ce3c9ee0-4cb4-4e68-b176-44e605df4a96), [Luma board](https://mobbin.com/screens/d836d3a3-a0af-4fa4-9955-887509672df5) | Prefix "(Copy)" or "Copy of" on the name | Suffix "(copy)" keeps the real name first in lists and search |
| [Bonsai: new project client select](https://mobbin.com/screens/c7bbb8d9-25a5-4b69-823d-d7ca93eb7ac8), [HubSpot: create new list](https://mobbin.com/screens/86857734-421a-4c66-97f3-b03af54ce9e0), [Melio: add new vendor](https://mobbin.com/screens/22b6930f-3b4a-421f-9b67-e53578b97a26) | Create option in the select menu; Melio shows it when search finds nothing | Adopt the pinned footer action (our `footerLink`) and prefill the typed text as the name |
| [Airwallex: new department panel](https://mobbin.com/screens/4a8bcfa7-7343-4687-be51-940f4d7ff231) | Inline create opens a panel over the form; the form keeps its values | Adopt: `ProviderModal` over the form, values kept |
| [Monarch](https://mobbin.com/screens/7c3ba645-f3b1-4841-8eee-a451a7eb4f96), [Upwork](https://mobbin.com/screens/4bb83c80-bbfb-4460-b925-97d4feaddbd2) | Two radio cards with a helper line | Partly: two visible options, but plain radios inside each session to save space |

### Build For Mars

| Source | What it does | Adopt / reject |
|---|---|---|
| [Chase: pasting payee details](https://builtformars.com/ux-bites/pasting-payee-details) | One action fills every field | Adopt: one Duplicate action fills the whole form |
| [Notion: contextualising templates](https://builtformars.com/ux-bites/contextualising-notion-templates) | Label changes to "Add again" when used before | Context only |
| [FigJam: automatic naming](https://builtformars.com/ux-bites/figjams-automatic-naming) | "Option 1" copy becomes "Option 2" | Reject: event names are not sequential; "(copy)" is the TP decision |
| [Built for Mars: adding friction](https://builtformars.com/case-studies/bfm) | Deliberate friction helps when it forces a real decision | Adopt: empty date and start are friction that stops an old date |
| [Slack: hides complexity](https://builtformars.com/case-studies/slack) | Show complexity only when needed | Adopt: the provider field shows only after External provider |

BFM analysis note: BFM has no direct material on duplication or inline create; the advice above is inference from the nearest principles.
