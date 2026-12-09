# DES-377: Calendar invite for the session instructor

Status: In Design Phase · Customer: Metro (Paul Davies) · Urgency: High · Planned release: 13 January 2027 · Related: DES-376, DES-379 · Supporting research: `2026-12-09-DES-377-instructor-calendar-invite.research.md`

---

## 1. Context

### The problem

Metro's trainers cannot get a session into their own calendar without a workaround. Some trainers add themselves as attendees, so 5Mins counts them in attendance. Other trainers make a calendar entry by hand, and that entry goes out of date when the session changes. Paul says that this change is his top priority.

The instructor needs a calendar entry that stays correct and never counts as attendance. The instructor can be anyone with an email address, also an outside trainer with no 5Mins account.

This is not common in learning platforms. Docebo sends no notice when an admin sets the instructor field; admins add a custom notification or a calendar connector. TalentLMS has no instructor invite. Cornerstone sends a "Session changed" email that also fires on an instructor change. Workday Learning and Sana send the same invite to instructors and attendees. See Research.

### What the code does today

| Area | File / component | Today |
|---|---|---|
| Session fields | `src/pages/event-admin/SessionFields.tsx` (`SessionFields`, `SessionDraft`, `sessionValues`, `emptySessionDraft`, `addSessionDraft`, `draftFromSession`) | Date, Start, Duration, Time zone, then Location and "Instructor (optional)" (placeholder "Add the instructor's name"), then Delivered by (DES-379). Location and Instructor render only for in-person events (`{!online && ...}`, line 140). `sessionValues` clears the instructor for online events (line 43). No email field. |
| Create event form | `src/pages/event-admin/CreateEvent.tsx` (`/manage/events/new`) | One card per session with `SessionFields`. Duplicate mode (`?from=<id>`, DES-379) copies sessions with date and start cleared. The `gap` function names the first missing field in a `Tooltip` on the disabled Create button, for example "Add a location for Session 2." |
| Session drawer | `src/pages/event-admin/SessionDrawer.tsx` | "Add session" and "Edit session" in `SideDrawer`, footer "Add Session" / "Update Session". Save is disabled until `ready`; no tooltip. Toasts: "Session N successfully created", "Session N updated". |
| Edit event drawer | `src/pages/event-admin/EditEventDrawer.tsx` | Title, description and theme only. Sessions are edited from their cards, so "Edit event form" in the ticket means the Edit session drawer. |
| Event page, Sessions tab | `src/pages/event-admin/EventDetails.tsx` (`/manage/events/:id`), `SessionCard` in `EventBits.tsx` | A list of `SessionCard`s, not a table. The card header shows the session name and "Instructor {name}" (`.eva-session-card__instructor`), with Edit and Delete icon buttons. Delete opens a `ConfirmModal` ("Learners might be registered to attend this session"). "Cancel event" opens a `ConfirmModal` and calls `cancelEvent`. |
| Learners and attendance | `LearnersTab.tsx`, `MarkAttendanceDrawer.tsx`, `sessionLearnerCount` and `attendanceStats` in `src/data/events.ts` | Built from `EventInvite` rows only. The instructor is not in these rows, so a field on the session never counts as attendance. |
| Data | `src/data/events.ts` (`EventSession`) | `instructor?: string`, `providerId?: string`. No email, no invite state. `deleteSession` and `cancelEvent` send nothing in the prototype. |
| Event search (DES-376) | `src/pages/event-admin/EventsList.tsx` line 91 | Matches the instructor name on any session. Online sessions have no instructor today, so search misses them. |
| Event emails | None in the prototype | The learner invite, update and cancellation emails exist in production only. The only email UI in the prototype is the course Workflows editor (`src/pages/your-courses/components/WorkflowsTab/email/`, DES-348/DES-380), which does not include event emails. `inviteEmailTemplate` in `events.ts` is the message text in the Invite Learners drawer, not the email. |
| Design system | `docs/design-system/input.md`, `badges.md`, `overlays.md`, `confirm-modal.md` | `InputField` (label, helper text, `validation="error"`), `Badge` (`type="success"`, `icon`), `SideDrawer` (720px), `Tooltip`. **No email template doc** exists in `docs/design-system/`. |

The demo artifact (Events Improvements Demo) shows the reference: an "Instructor email (optional)" field next to the name with helper text, a table row with the email, a "Calendar invite sent" chip and a "Preview the invite" link, and an email "📅 You're running [event]" with an `invite.ics` attachment, a facts block (event, date, time, duration, location, registered), and View event, Add to Google Calendar and Add to Outlook buttons. The demo also shows the instructor field on online sessions. It is a working reference, not the visual design. This PRD keeps the card layout, drops the preview link and the View Event button, and shows a plain "Invite sent" badge.

### Decisions taken

| Decision | Why |
|---|---|
| Instructor name and email are on every session, in-person and online | Online sessions have no instructor field today (`SessionFields.tsx` lines 43 and 140), so Metro's online sessions would be missed |
| **Name and email: option B (confirmed by Bruno, 2026-12-09).** Both fields are optional. If the admin enters an email, the name becomes necessary. A name without an email is valid and sends nothing, as today | See "Name and email" below |
| Online: the invite carries the meeting link. 5Mins does not make the instructor the meeting host | Keeps the change inside 5Mins, with no change to Zoom, Teams or Google Meet |
| The instructor gets an invite, an update and an instructor version of the cancellation email | The learner cancellation email already exists. Without a cancellation, a replaced instructor keeps a wrong calendar entry |
| The old instructor gets a cancellation when the admin replaces or removes them, deletes the session or cancels the event | Same reason |
| The Sessions tab shows the instructor name and an "Invite sent" badge, or no badge. No Resend, no accept or decline tracking | Calendar replies do not come back to 5Mins. This is the plainest option |
| Instructor and Delivered by (DES-379) stay independent | Delivered by says who is accountable for the board report. Instructor says who runs the session |
| The instructor email shows only in the Create event form and the session drawers, never on the session card (Bruno, 2026-12-09) | The card shows the name and the badge. The email is a delivery address, not a label |
| Learners see the instructor name on online sessions, as on in-person sessions. Learners never see the email (Bruno, 2026-12-09) | Online sessions now have an instructor, so the learner view treats both types the same |
| One invite per session, also when one instructor runs several sessions | Each session is a separate calendar entry, with its own update and cancellation |
| The instructor emails have no View Event button | An outside trainer has no 5Mins account, so the button would open a sign-in page they cannot pass. The calendar links and the attached file do the job |
| The email field is in the Create event form (also in duplicate mode) and in the Add session and Edit session drawers | The Edit event drawer has no session fields |

Rejected: a person picker (a new component, and no help for outside trainers); accept and decline tracking (the backend gets no calendar replies); a Resend action; a prompt for an instructor when the admin selects External provider (it couples two features that answer different questions); a "Preview the invite" link on the card (adds a surface; the email is designed in Figma); a "Did you mean..." typo hint on the email (it checks only well-known domains, and the DS has no pattern; the format check in AC 4 stays).

#### Name and email: option B (confirmed)

Bruno confirmed **option B** on 2026-12-09: name optional, but necessary once an email is entered. The reasons:

1. **Every surface shows the name, not the email.** The session card ("Instructor Sam Patel"), the DES-376 search and the email greeting all use the name. With option A, an email-only instructor shows a raw address on the card, or nothing while an invite goes out.
2. **The email is a delivery address, not a display label.** Option B keeps the address out of places that learners or reports can see later.
3. **The email can greet the instructor by name.** With option A, the email must fall back to "Hi there", and an outside trainer gets a less clear message.
4. **The rule is small and visible.** It adds one inline error under the name field. It uses the existing `gap` tooltip pattern on the Create button. No new component.
5. **Prior art agrees.** Calendly asks for name and email together for an invitee. Workday and Cornerstone hold instructors as named records with an email. Built For Mars advises: if a field becomes necessary, show it when the email is typed, not after the admin selects Create.

Option A has fewer rules, and Bruno prefers fewer moving parts. But the cost of A is a raw email on the card and in the greeting, and that shows on every session. Option C (person picker) stays rejected for this release.

### The user journey

**Job:** When an admin schedules a session, the instructor wants it in their own calendar and kept up to date, so they can turn up at the right time and place without being counted as an attendee or maintaining a second copy by hand.

![User journey](./2026-12-09-DES-377-instructor-calendar-invite.journey.svg)

Claude Design: [DES-377 user journey](https://claude.ai/artifact/RQQGonjZVk719RFYYEYLJ2)

1. **Trigger** - Events list (`/manage/events`): the admin selects Create Event, then In-Person Event or Online Event.
2. **Orient** - Create event form, Session details: the admin sees "Instructor name (optional)" and "Instructor email (optional)", and the helper text under the email.
3. **Decide** - Create event form: the admin decides to add the email, for an internal trainer or an outside trainer.
4. **Act** - Create event form: the admin types a name and an email for each session. In a multi-session event, each session can have a different instructor.
5. **Act (edge)** - Create event form: the admin types an email but no name. The name field shows "Add the instructor's name to send the invite." and the Create button tooltip names the session.
6. **Confirm** - Event page, Sessions tab: the toast says "New event created". Each session card shows "Instructor [name]" and an "Invite sent" badge. A session with a name and no email shows no badge.
7. **Trigger** - Instructor's inbox: the instructor invite email arrives with the calendar file.
8. **Act** - Instructor's calendar app: the instructor adds the session. The entry shows the date, time, place or meeting link.
9. **Act** - Event page, Edit session drawer: the admin changes the start time and selects Update Session.
10. **Confirm** - Instructor's inbox and calendar: the instructor update email arrives, and the calendar entry moves.
11. **Act** - Edit session drawer: the admin replaces the instructor email with a new instructor.
12. **Confirm** - Old instructor's inbox: the instructor cancellation email ("You're no longer the instructor") arrives. The new instructor gets an invite (step 7). The card still shows "Invite sent".
13. **Act** - Event page: the admin deletes a session, or cancels the event, in the `ConfirmModal`. The dialog says that the instructor gets a cancellation email.
14. **Confirm** - Instructor's inbox: the instructor cancellation email ("is cancelled") arrives, and the calendar entry is cancelled.
15. **Confirm** - Mark Attendance drawer, on the day: the instructor is not in the list and does not count in attendance.

### Acceptance criteria

From the ticket (verbatim, labelled T1-T7):

- T1. **Session details in the Create and Edit event forms, and the session create and edit drawers (admin web):** an optional instructor email next to the existing instructor name. Explain that the instructor gets the calendar invite and updates, and isn't counted as an attendee.
- T2. **Sessions tab on the event page (admin web):** show each session's instructor and whether an invite was sent to them.
- T3. **Instructor invite email (transactional email):** a version of today's event invite written for the person running the session, not attending it, with the calendar attachment and the session's date, time, duration, location and number registered.
- T4. **Instructor update email (transactional email):** the same treatment for today's "event details changed" email.
- T5. No instructor email added (no invite sent).
- T6. Instructor email added and invite sent.
- T7. A multi-session event where sessions have different instructors.

Added from design discussion:

1. Every session, in-person and online, shows "Instructor name (optional)" and "Instructor email (optional)" side by side. This applies to the Create event form (also in duplicate mode) and to the Add session and Edit session drawers. In-person sessions show Location on a full row above them.
2. The name field label becomes "Instructor name (optional)". The email field has the label "Instructor email (optional)", the placeholder "Add the instructor's email" and the helper text "The instructor gets an invite and all updates. They do not count as an attendee." (Bruno, 2026-12-09).
3. If the admin enters an email and leaves the name empty, the name field shows the error "Add the instructor's name to send the invite." after the email field loses focus. When the email field has text, the name label drops "(optional)" and reads "Instructor name" (Bruno, 2026-12-09). The error gives the reason. The admin cannot save. In the Create event form, the Create button tooltip says "Add the instructor's name for Session N." (without "for Session N" for one session).
4. If the email is not a valid address, the email field shows "Enter an email address like name@company.com." after it loses focus. The admin cannot save. The Create button tooltip says "Correct the instructor email for Session N."
5. A name without an email saves as today. 5Mins sends nothing, and the card shows the name with no badge.
6. When the admin saves a session with a name and a valid email, 5Mins sends one instructor invite email for that session, with a calendar file. The session card shows a success `Badge` "Invite sent" with the `SmsNotification` icon, as on reminders (Bruno, 2026-12-09), after the instructor name.
7. For an online session, the invite has the meeting link in the email and in the calendar file. The instructor is not the meeting host.
8. The instructor is never added as an invite or registration. The instructor is not in the Learners tab, the Mark Attendance drawer, the learner count on the card or the attendance figures.
9. If the date, start, duration, time zone, location or meeting link of a session changes, the instructor gets the instructor update email with an updated calendar file. The update email names the fields that changed (engineering confirms that the backend has them at save). A change to the instructor name only, or to Delivered by, sends nothing.
10. If the admin replaces the instructor email, the old address gets the cancellation email and the new address gets the invite email. If the admin removes the email, the old address gets the cancellation email and the badge goes away.
11. If the admin deletes a session or cancels the event, each instructor with a sent invite on a future session gets the cancellation email.
12. In a multi-session event, each session sends its own invite. One instructor on three sessions gets three invites and three calendar entries.
13. Duplicate event copies the instructor name and email. 5Mins sends the invites only when the admin creates the new event.
14. The instructor emails have no View Event button. The invite and update emails have the Add to Google Calendar and Add to Outlook links and the calendar file. All instructor emails show the event, the session (multi-session events only), date, time with time zone, duration, and location or meeting link. The invite and update emails also show the number of registered learners and the date of that count.
15. Selecting External provider in Delivered by does not change, show or require the instructor fields.
16. 5Mins sends no instructor email for a session that has already ended.
17. The Sessions tab has no Resend action and no accept or decline status.
18. The Delete session `ConfirmModal` adds "The instructor gets a cancellation email." only when the session shows "Invite sent". The Cancel event `ConfirmModal` always says who gets a cancellation email: "All invited learners and instructors get a cancellation email." when one or more future sessions show "Invite sent", else "All invited learners get a cancellation email." (Bruno, 2026-12-09).
19. All instructor emails set reply-to to the admin who last saved the session, and show a contact line with that admin's name and email. An outside trainer cannot reply to a no-reply address and has no 5Mins account.
20. The session card never shows the instructor email. The email shows only in the Create event form and the Add session and Edit session drawers.
21. Wherever learners see the instructor name for an in-person session, they also see it for an online session. Learners never see the instructor email. The prototype has no learner surface that shows the instructor today.

### Out of scope

Resend invite; accept and decline tracking; a person picker; making the instructor the meeting host; the instructor in attendance, Learners tab or the events CSV; an instructor account or sign-in; changes to the learner emails; the instructor email on any learner surface.

---

## 2. Research

Full notes and more sources are in `2026-12-09-DES-377-instructor-calendar-invite.research.md`.

### Does the instructor get an invite in other learning platforms?

| Source | What it does | Adopt / reject | Link |
|---|---|---|---|
| Sana | When the admin publishes a live session, Sana sends an email with a calendar invite to the facilitators and the participants. Edits in Sana sync to the calendar. You cannot set a different facilitator for each recurring session in advance | Adopt: invite on save, edits sync. We do better on per-session instructors | [Sana: set up a live session](https://help.sana.ai/en/articles/20633-setting-up-a-sana-live-session), [calendar integrations](https://help.sana.ai/en/articles/269795-calendar-integrations-and-rsvps), [recurring sessions](https://help.sana.ai/en/articles/375046-creating-recurring-sana-live-sessions) |
| Docebo | The instructor field sends no notice. Admins add a "Session changed" notification for instructors, or a calendar connector (Outlook, or Google with `ADD_INSTRUCTOR_FLAG`). Some admins report one invite per enrolled learner to the instructor | Adopt the gap as our reason. Reject one invite per learner: one invite per session | [Community: notify an instructor](https://community.docebo.com/docebo-feedback-68/how-to-notify-an-instructor-when-they-are-assigned-to-teach-a-new-session-3333), [Google Calendar connector](https://developer.docebo.com/docs/docebo-connect-for-google-calendar), [instructor invite per user](https://community.docebo.com/product-q-a-7/how-to-stop-getting-meeting-invites-for-instructors-for-each-user-10525) |
| TalentLMS | Instructors see ILT sessions in the built-in calendar. No instructor invite; admins can sync the calendar feed | Reject: a feed needs set-up and does not suit outside trainers | [ILT notifications](https://help.talentlms.com/hc/en-us/articles/9651496759068-What-are-the-notifications-triggered-by-ILT-events), [Calendar](https://help.talentlms.com/hc/en-us/articles/15303959778460-How-to-work-with-the-TalentLMS-Calendar) |
| Cornerstone | "Session Changed" email fires on a change to the instructor, location or description. Registration emails can also go to instructors | Adopt: an instructor change is a change the instructor hears about | [Create session emails](https://help.csod.com/help/csod_0/Content/ILT/ILT_Sessions/Create_Session_Emails.htm) |
| Workday Learning | Sends email and Google Calendar invites for instructor-led sessions. Instructors and attendees get the same invite. Changes update the invite; cancellation sends an email and removes the invite. External instructors get the invite too | Adopt: invite, update, cancellation, and outside instructors. Reject the same invite: ours is written for the instructor | [Configure Google Calendar](https://doc.workday.com/admin-guide/en-us/human-capital-management/learning/learning-content/configure-google-calendar-for-learning.html), [Brown University guide](https://www.brown.edu/about/administration/human-resources/node/5322), [Iowa external instructor guide](https://das.iowa.gov/media/5306/download) |

### Host and guest in scheduling tools

| Source | What it does | Adopt / reject | Link |
|---|---|---|---|
| Calendly (collective events) | One calendar record on the main host's calendar; other hosts and the invitee are guests on it | Adopt: one entry per session that updates in place | [Collective event type](https://calendly.com/help/how-to-set-up-a-shared-collective-event-type) |
| Google Calendar | On delete, the organiser chooses to send cancellations. Deletes through the API do not always notify guests | Adopt: 5Mins always sends the cancellation and never relies on the calendar to do it | [How-To Geek](https://www.howtogeek.com/775042/how-to-cancel-a-google-calendar-event/), [Apps Script thread](https://groups.google.com/g/google-apps-script-community/c/2nftgnWzl5I) |
| Eventbrite | No result for adding a speaker by email | Nothing found | - |

### Calendar file rules (iCalendar)

| Source | What it says | Adopt / reject | Link |
|---|---|---|---|
| RFC 5545, ATTENDEE `ROLE` | `CHAIR` is the chair of the meeting. `REQ-PARTICIPANT` is the default. `NON-PARTICIPANT` is "for information purposes only" | Adopt `ROLE=CHAIR` with `RSVP=FALSE` for the instructor. Reject `NON-PARTICIPANT`: Exchange treats it as a non-sendable recipient | [RFC 5545](https://www.rfc-editor.org/rfc/rfc5545), [MS-OXCICAL ATTENDEE](https://docs.microsoft.com/en-us/openspecs/exchange_server_protocols/ms-oxcical/fe87b9d5-c005-4b92-b54b-fe6f1504c3a0) |
| RFC 5546 (iTIP), `METHOD:REQUEST` and `METHOD:CANCEL` | The organiser sends REQUEST for a new or changed event, and CANCEL to cancel it. The same UID with a higher SEQUENCE replaces the earlier version | Adopt: one UID per session and instructor; update = REQUEST with SEQUENCE + 1; cancellation = CANCEL with the same UID | [RFC 5546](https://www.rfc-editor.org/rfc/rfc5546.txt), [Oracle Calendar Server](https://docs.oracle.com/cd/E19636-01/819-2434/auto36/index.html) |

### Mobbin

Searched the interaction, not the feature: "scheduling form with optional host or guest email field to send a calendar invite" and "event detail page showing host with invite sent status" (web).

| App | What it does | Adopt / reject | Link |
|---|---|---|---|
| Calendly | Name and email side by side, both required, before the invite | Adopt the pair. Reject both required: name only becomes necessary with an email | [Screen](https://mobbin.com/screens/f0fcefe2-a06a-4214-8fe2-7b0cbfa8a6bc) |
| SavvyCal | Attendee list shows name over email; "We'll include this person's email address on the calendar event" | Adopt: say plainly what the email is for (our helper text) | [Screen](https://mobbin.com/screens/2852cd51-83a6-46b7-96d3-ecbba9da65e4) |
| Riverside | One "Invite people via email" row with a role menu (Guest) | Reject: a role menu is a new pattern we do not need | [Screen](https://mobbin.com/screens/726cb21e-7e55-41c5-9a23-48abbd49518a) |
| Luma | Event page lists "Hosted by" with names, separate from "Going" | Adopt: the instructor is shown apart from attendees | [Screen](https://mobbin.com/screens/2cf18eda-52c1-4922-9e89-17a8418143a5) |
| Later | Toast "Invite sent - [email] will receive an email" | Reject for this release: the badge on the card shows the result; toasts stay as today | [Screen](https://mobbin.com/screens/98c2d243-077c-4bb8-8f12-43ad415b16bd) |

No Mobbin screen showed an "invite sent" status on a host. That status is our own.

### Build For Mars

| Source | Lesson | Adopt / reject | Link |
|---|---|---|---|
| Fuzzy Context (glossary) | Explain a dependency where the user types; answer "who sees it, what does it change" | Adopt: helper text under the email, and the name error appears when the email loses focus | [Fuzzy Context](https://builtformars.com/ux-glossary/fuzzy-context) |
| Progressive Disclosure (glossary) | Keep the main form to essential fields; no extra toggles | Adopt: no "Send invite" toggle; the email is the switch | [Progressive Disclosure](https://builtformars.com/ux-glossary/progressive-disclosure) |
| Catching email typos (WBAC, Slack) | Warn about common domain typos, and let the user continue | Reject: a hint can only check well-known domains, not the company domains of outside trainers, and the DS has no pattern. The format check (AC 4) stays | [WBAC](https://builtformars.com/ux-bites/catching-email-typos), [Slack](https://builtformars.com/ux-bites/catching-common-typos) |
| Contextualising the validation (Miro) | The error says exactly what to do | Adopt: "Enter an email address like name@company.com." | [Miro](https://builtformars.com/ux-bites/contextualising-the-validation) |
| BFM advice on "sent" status | Show "sent" only after the send succeeds. Do not claim delivery or acceptance you cannot track | Adopt: see Blocker 5 | [Fuzzy Context](https://builtformars.com/ux-glossary/fuzzy-context) |

BFM also suggested a pending and failed state with a retry. Rejected: the ticket and the Thinking Partner kept "Invite sent" or nothing, and we do not invent states.

---

## 3. Implementation

### Blockers

1. **Name and email rule (option B).** Resolved 2026-12-09: Bruno confirmed option B.
2. **Current learner event emails.** Resolved 2026-12-09: Bruno shared the [Events Figma, emails section](https://www.figma.com/design/MaSiEPNVKxn8rKVS6LuFya/Events?node-id=10226-145157). The instructor emails copy the learner layout (header, Event details, Alert, calendar links, sign-off, Divider, Footer) and change only the text and buttons. Base frames: [invite](https://www.figma.com/design/MaSiEPNVKxn8rKVS6LuFya/Events?node-id=10226-140138), [second invite variant](https://www.figma.com/design/MaSiEPNVKxn8rKVS6LuFya/Events?node-id=10226-140253), [update](https://www.figma.com/design/MaSiEPNVKxn8rKVS6LuFya/Events?node-id=10226-140600) and [cancellation](https://www.figma.com/design/MaSiEPNVKxn8rKVS6LuFya/Events?node-id=10226-140529).
3. **Calendar file details for engineering.** Recommendation: one UID for each session and instructor address; instructor as `ATTENDEE;ROLE=CHAIR;RSVP=FALSE`; the same `ORGANIZER` as the learner invites; update = `METHOD:REQUEST` with `SEQUENCE` + 1; cancellation = `METHOD:CANCEL` with the same UID. Engineering confirms what the learner files use today.
4. **Meeting link timing (online).** The prototype stores only the meeting tool (`MeetingTool`), not a link. If production creates the link after the session is saved, the first invite has no link. Recommendation: send the instructor invite at the same time as the learner invite has the link; engineering confirms.
5. **What "Invite sent" means.** Recommendation: the badge shows after the mail service accepts the email. There is no failed or bounced state in this release. Engineering logs bounces.
6. **Number registered goes out of date.** The count changes after the invite. Recommendation: show "12 learners (on 9 December 2026)" in the invite and update emails, and do not send an update when only registrations change.

### Phases

| # | Change | What verifies it | ACs | Journey steps |
|---|---|---|---|---|
| 1 | `SessionFields`: show name and email for in-person and online; Location on a full row; email `InputField` with helper text; `sessionValues` keeps the instructor for online events; add `instructorEmail` to `EventSession` and the drafts | Create an online and an in-person event; both show the two fields; online saves the name | T1, AC 1, 2, 15 | 1-4 |
| 2 | Validation: name error and email error on blur; `gap` in `CreateEvent` and `ready` in `SessionDrawer` | Email without name and a bad email both block save with the copy in AC 3 and AC 4 | AC 3, 4, 5 | 5 |
| 3 | Invite state on the session (the address the current invite went to); `SessionCard` shows `Badge` success "Invite sent"; seed data with three states: no email, email, multi-session with different instructors | Sessions tab shows all three ticket states | T2, T5-T7, AC 6, 12, 13, 17 | 6 |
| 4 | Change rules in `updateSession`, `deleteSession`, `cancelEvent`: which saves send an invite, update or cancellation (recorded in the prototype data, no real email). Dialog lines in the Delete session and Cancel event `ConfirmModal`s | Edit time, change email, remove email, delete session, cancel event; the invite state matches AC 9-11; the dialog lines show only with a sent invite | AC 9, 10, 11, 16, 18 | 9-14 |
| 5 | Check attendance: the instructor stays out of `EventInvite`, Learners tab and Mark Attendance | Mark Attendance lists learners only | AC 8 | 15 |
| 6 | Figma: four email frames (invite, update, two cancellations) from today's learner email layout, with the copy drafts in the research file ("Copy drafts"). Add the contact line (AC 19) and the changed fields in the update email (AC 9) | Copy review against the 5Mins copy skill; details block matches AC 14 | T3, T4, AC 7, 9, 14, 19 | 7, 8, 10, 12, 14 |
| 7 | Figma: admin web flows, light and dark rows | `/figma-eval` passes | All UI ACs | 1-6, 9, 11, 13 |
| 8 | Engineering check of the calendar file: the invite adds the entry, an update moves it and a cancellation removes it, in Outlook, Google Calendar and Apple Calendar | Manual test on the three calendar apps | AC 6, 9, 10, 11 | 8, 10, 12, 14 |

### Risks to watch

- **Instructor also registered as a learner.** If the trainer is also on the invite list, they count in attendance through that registration. That is correct, but the admin may not expect it.
- **Online lobby.** An outside instructor who is not the host can wait in the Teams or Zoom lobby, or be unable to present. The organiser must admit them.
- **Spam filters.** Outside trainers' mail servers can hold mail from no-reply addresses with calendar files.
- **One email for each save.** Three edits in a row send three update emails. This is correct, but trainers can find it noisy.
- **Same address on many sessions.** A trainer who runs ten sessions gets ten invites. This is correct for calendars, but the inbox fills.
- **Copy drift with learner emails.** If the learner templates change later, the instructor templates can drift.

### UX audit

Verdict: **ready to build after plan fixes.** Full audit: [`2026-12-09-DES-377-instructor-calendar-invite.ux-audit.md`](./2026-12-09-DES-377-instructor-calendar-invite.ux-audit.md).

| Flow | Score |
|---|---|
| Add the instructor (steps 1-5) | 8/10 |
| Sessions tab confirm (step 6) | 7/10 |
| Change, replace, delete, cancel, admin side (steps 9-14) | 4/10 |
| Instructor emails and calendar (steps 7, 8, 10, 12, 14) | 6/10 |
| Attendance (step 15) | 9/10 |

Changes to the plan:

- The name error gives the reason: "Add the instructor's name to send the invite." (AC 3).
- The email helper said when the invite goes ("When you save, ..."). Bruno later shortened it to "The instructor gets an invite and all updates. They do not count as an attendee." (AC 2).
- The Delete session and Cancel event dialogs say that the instructor gets a cancellation email (new AC 18, Phase 4, step 13).
- The instructor emails set reply-to to the admin and show a contact line (new AC 19, Phase 6).
- The update email names the fields that changed (AC 9, Phase 6).
- New Phase 8: an engineering test of the calendar file in Outlook, Google Calendar and Apple Calendar (step 8).

Not taken: a toast that names the instructor after Update Session; a line in the online invite about who hosts the meeting.

### Still open

None. The email check is a format check only (AC 4); there is no typo hint (Bruno, 2026-12-09).
