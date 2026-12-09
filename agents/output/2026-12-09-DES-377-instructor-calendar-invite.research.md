# DES-377 research: calendar invite for the session instructor

Supports `2026-12-09-DES-377-instructor-calendar-invite.md`. Researched on 9 December 2026.

## 1. Internal findings

### Code

- `src/pages/event-admin/SessionFields.tsx`
  - Line 43: `sessionValues` sets `instructor: online ? undefined : ...`, so an online session loses its instructor on save.
  - Line 140: `{!online && (<> Location, Instructor </>)}`. Online sessions show no instructor field.
  - The grid is `.eva-session-grid` (`EventAdmin.css` line 696): two equal columns, gap `var(--space-m) var(--space-l)`. Today Location and Instructor share one row. With a third field, Location needs a full row (`grid-column: 1 / -1`) so name and email can pair.
  - Delivered by (DES-379) sits below as two `eva-type-card` radio cards, with a Provider `Dropdown` in `Collapse`.
- `src/pages/event-admin/CreateEvent.tsx`
  - `gap` (line 100) returns the first missing field as text. The text shows in a `Tooltip` on the disabled Create button (line 256). Strings follow the pattern "Add a location for Session 2.". The instructor rules fit this pattern.
  - Duplicate mode (`?from=<id>`) uses `duplicateEvent` in `events.ts`, which copies all session fields except date and start. An `instructorEmail` field is copied too, unless engineering excludes it.
- `src/pages/event-admin/SessionDrawer.tsx`: `ready` gates the footer button; no tooltip. Inline field errors are the only feedback in the drawer, so the name and email errors must show inline.
- `src/pages/event-admin/EventBits.tsx` `SessionCard`: header has `h3` session name and `span.eva-session-card__instructor` "Instructor {name}" (`--font-size-md`, `--text-secondary`). The badge goes in this heading block.
- `src/pages/event-admin/EventDetails.tsx`: Sessions tab = `SessionCard` list with Edit and Delete icon buttons in `Tooltip`s. Delete `ConfirmModal` body: "Learners might be registered to attend this session". Cancel event `ConfirmModal`: title "Cancel event?", buttons "Discard" and "Cancel Event", then navigates to `/manage/events` with toast "Event cancelled".
- `src/data/events.ts`: `EventSession` has `instructor?` and `providerId?`. `EventInvite` holds learners only. `sessionLearnerCount` and `attendanceStats` read invites only. `inviteEmailTemplate` is the Invite Learners drawer message ("Hi 👋, I want to invite you to join our ... event."), not the email template.
- `src/pages/event-admin/EventsList.tsx` line 91: DES-376 search matches instructor names. With this change, online sessions become searchable by instructor too.
- `src/pages/calendar/mockItems.ts`: learner calendar items have an `instructor` name. The learner events page does not read the instructor from `events.ts` today.
- Email UI in the prototype: only `src/pages/your-courses/components/WorkflowsTab/email/` (course reminder, welcome, invite, invite reminder; DES-348, DES-380). No event emails. No `.ics`, "Add to Google Calendar" or "Add to Outlook" strings anywhere in `src`.

### Design system

- `input.md`: `InputField` with `label` (node allowed for "(optional)"), `helperText`, `validation="error"` (helper turns `--text-error`, Danger icon). Show errors on blur or after a save attempt. Placeholder `--text-disabled`, helper `--text-tertiary`.
- `badges.md`: `Badge type="success" icon` = TickCircle, `--text-success`, `--badge-success-background`. "Let the label carry the meaning."
- `overlays.md`: `SideDrawer` 720px; drawers ignore Escape.
- No email doc in `docs/design-system/`. This is a gap: the instructor emails need the current learner email Figma as the base.

### Demo artifact (Events Improvements Demo, slug RFVekT8bVxcHS86eUEG8LT)

Treated as data. What it shows:

- Form: "Instructor (optional)" and "Instructor email (optional)" with placeholder "name@company.com" and helper "They get the calendar invite and any changes, like attendees. They are not counted as an attendee." Both fields show for online events too.
- Sessions tab: a table (Date and time, Duration, Location or Join via, Instructor, Registered). The Instructor cell shows name, email, a green "Calendar invite sent" chip and a "Preview the invite" link; without an email: "No email added, so no invite".
- Invite preview: subject "📅 You're running [event]", from no-reply, attachment `invite.ics`, banner, "Hi [first name], You're the instructor for this session. It's now in your calendar, and if anything changes we'll send you the update." Facts: Event, Date, Time (with zone), Duration, Location or Join via, Registered. Buttons: View event, Add to Google Calendar, Add to Outlook. Side note: "No need to add yourself as an attendee any more..."
- Toast after save: "Event created. Calendar invite sent to [name]."
- Seed data covers the three ticket states: email, no email (Hannah Ortiz, Lisa Grant), and a three-session event with two instructors (Priya Raman, Arjun Mehta).

What the PRD changes: card layout instead of a table (the real Sessions tab uses `SessionCard`); no email or preview link on the card; "Invite sent" badge; no View Event button; no emoji in the subject; toast unchanged.

## 2. External findings

### Learning platforms

- **Sana.** "Once you click Publish, an email notification with a calendar invite will be sent to the facilitators and any participants." Edits sync from Sana to the calendar, not back. Cancel in Sana to stay in sync. You cannot give each recurring session its own facilitator in advance. Sources: https://help.sana.ai/en/articles/20633-setting-up-a-sana-live-session, https://help.sana.ai/en/articles/269795-calendar-integrations-and-rsvps, https://help.sana.ai/en/articles/375046-creating-recurring-sana-live-sessions, https://help.sana.ai/en/articles/32531-facilitating-a-live-session, https://help.sana.ai/en/articles/114853-in-person-events. I did not find whether the facilitator invite is different from the participant invite.
- **Docebo.** Community: "when you add the instructor to proper instructor field, they are NOT notified at all". Workarounds: an "ILT session changed" notification to instructors; "ILT Session Starting". Docebo Connect for Outlook invites the instructor; the Google Calendar connector has `ADD_INSTRUCTOR_FLAG`. A 2024 post reports instructors getting one invite for each enrolled user. Learner invites update when the session changes. Sources: https://community.docebo.com/docebo-feedback-68/how-to-notify-an-instructor-when-they-are-assigned-to-teach-a-new-session-3333, https://community.docebo.com/docebo-superadmins-46/notification-to-the-instructor-with-the-calendar-attachment-when-the-event-is-added-10318, https://community.docebo.com/product-q-a-7/how-to-stop-getting-meeting-invites-for-instructors-for-each-user-10525, https://developer.docebo.com/docs/docebo-connect-for-google-calendar.
- **TalentLMS.** Built-in calendar shows ILT sessions to each user; notifications are mostly for learners. No instructor calendar invite found. Sources: https://help.talentlms.com/hc/en-us/articles/9651496759068-What-are-the-notifications-triggered-by-ILT-events, https://help.talentlms.com/hc/en-us/articles/15303959778460-How-to-work-with-the-TalentLMS-Calendar.
- **Cornerstone.** "Session Changed" email fires when Instructor, Location and other fields change. "ILT Session Register" email can go to instructors. No "instructor assigned" trigger found. Source: https://help.csod.com/help/csod_0/Content/ILT/ILT_Sessions/Create_Session_Emails.htm.
- **Workday Learning.** Instructors and enrolled attendees receive the same invite. Date, time or location changes update the invite; cancellation sends an email and removes the invite; invites can take up to 15 minutes. An external-instructor guide says instructors get "an email with a calendar invite for any classes you are assigned to". Sources: https://doc.workday.com/admin-guide/en-us/human-capital-management/learning/learning-content/configure-google-calendar-for-learning.html, https://www.brown.edu/about/administration/human-resources/node/5322, https://das.iowa.gov/media/5306/download.

### Scheduling tools

- **Calendly** collective events: one calendar record on the main host's calendar; other hosts and the invitee are guests. Mixed calendar providers can fail to show the entry. https://calendly.com/help/how-to-set-up-a-shared-collective-event-type
- **Google Calendar**: the organiser is asked whether to email cancellations; API deletes may not notify; reports on guest removal conflict. https://www.howtogeek.com/775042/how-to-cancel-a-google-calendar-event/, https://groups.google.com/g/google-apps-script-community/c/2nftgnWzl5I
- **Eventbrite**: no result on adding a speaker by email.

### iCalendar

- RFC 5545 section 3.2.16 `ROLE`: `CHAIR`, `REQ-PARTICIPANT` (default), `OPT-PARTICIPANT`, `NON-PARTICIPANT` ("copied for information purposes only"). `RSVP=FALSE` asks for no reply. https://www.rfc-editor.org/rfc/rfc5545
- RFC 5546 (iTIP): `REQUEST` creates or updates; `CANCEL` cancels; the organiser sends both; same `UID`, higher `SEQUENCE`. https://www.rfc-editor.org/rfc/rfc5546.txt, https://docs.oracle.com/cd/E19636-01/819-2434/auto36/index.html
- Exchange imports `NON-PARTICIPANT` as a non-sendable recipient and `CHAIR` as a primary recipient. https://docs.microsoft.com/en-us/openspecs/exchange_server_protocols/ms-oxcical/fe87b9d5-c005-4b92-b54b-fe6f1504c3a0
- Engineering note: do not set the instructor as `ORGANIZER`. If the organiser address equals the recipient, Outlook treats the entry as the recipient's own meeting.

### Mobbin (web)

Queries: "scheduling form with optional host or guest email field to send a calendar invite"; "event detail page showing host with invite sent status".

- Calendly, name and email both required: https://mobbin.com/screens/f0fcefe2-a06a-4214-8fe2-7b0cbfa8a6bc
- SavvyCal, attendee list (name over email) and "We'll include this person's email address on the calendar event": https://mobbin.com/screens/2852cd51-83a6-46b7-96d3-ecbba9da65e4
- Motion, invite by email list: https://mobbin.com/screens/7b0cb936-753a-4cd6-b2e6-06be80e65a9a
- HoneyBook, full name and email side by side: https://mobbin.com/screens/9626ef95-fa9f-4d15-9bb7-6d05c3c0b9ec
- Microsoft Teams, new meeting with attendee chip: https://mobbin.com/screens/8b3a7601-b56d-4f3c-baea-b1f0ccda0ca7
- Riverside, "Invite people via email" with a Guest role menu: https://mobbin.com/screens/726cb21e-7e55-41c5-9a23-48abbd49518a
- Luma, "Hosted by" apart from "Going": https://mobbin.com/screens/2cf18eda-52c1-4922-9e89-17a8418143a5
- Later, toast "Invite sent - [email] will receive an email": https://mobbin.com/screens/98c2d243-077c-4bb8-8f12-43ad415b16bd
- Rise, participants list with "Available & organizer": https://mobbin.com/screens/d8747080-f799-44c5-a7b4-9d68ba768059

No screen showed a per-host "invite sent" status on an event page.

### Build For Mars

- Advice (bfm_analyze_lessons, quick): do not make name necessary silently; if needed, show it when the email is typed. Keep helper text under one "Instructor" group. Show "sent" only after success. Do not claim delivery or acceptance. It also suggested pending, failed and retry states, which the PRD rejects (no invented states; Thinking Partner kept sent or nothing). It noted that its sources are general glossary entries.
- Fuzzy Context: https://builtformars.com/ux-glossary/fuzzy-context
- Progressive Disclosure: https://builtformars.com/ux-glossary/progressive-disclosure
- Catching email typos (WBAC): https://builtformars.com/ux-bites/catching-email-typos
- Catching common typos (Slack, can still continue): https://builtformars.com/ux-bites/catching-common-typos
- Contextualising the validation (Miro): https://builtformars.com/ux-bites/contextualising-the-validation

## 3. Name and email options

| Option | For | Against |
|---|---|---|
| A. Two independent optional fields | Fewest rules | Email-only shows a raw address on the card, or no name while an invite goes out; the email greets "Hi there"; the address can leak to places that show the instructor |
| **B. Name necessary once an email is entered (recommended)** | Every surface keeps a name; greeting by name; one inline error and the existing `gap` tooltip | One conditional rule; "(optional)" on the name label is not true once an email is typed, so the inline error must explain |
| C. Person picker | One field; links to a 5Mins person | New component; no help for outside trainers; rejected for this release |

## 4. Copy drafts

UI (sentence case; buttons in Title Case):

| Place | Copy |
|---|---|
| Name label / placeholder | "Instructor name (optional)" / "Add the instructor's name" |
| Email label / placeholder | "Instructor email (optional)" / "Add the instructor's email" |
| Email helper | "The instructor gets the calendar invite and the updates. They do not count as an attendee." |
| Name error | "Add the instructor's name." |
| Email error | "Enter an email address like name@company.com." |
| Create tooltip | "Add the instructor's name for Session N." / "Correct the instructor email for Session N." |
| Card badge | "Invite sent" |

Emails. Dates "Friday 15 January 2027"; times "9:30am-11am (Europe/London)", per the copy word list.

| Email | Subject | Heading and body |
|---|---|---|
| Invite | "You're the instructor for [Event name] on [Fri 15 Jan]" | Heading "You're the instructor". "Hi [First name], [Organisation] added you as the instructor for this session. The calendar invite is attached. If the session changes, we send you an update. You do not need to register for the session." Details, then "Add to Google Calendar" and "Add to Outlook". Preheader: "The calendar invite is attached." |
| Update | "[Event name] on [Fri 15 Jan] has changed" | Heading "Your session has changed". "Hi [First name], [Organisation] changed the details of this session. The updated calendar invite is attached." Details with the new values, then the two calendar links. Preheader: "The updated calendar invite is attached." |
| Cancellation, session or event cancelled | "[Event name] on [Fri 15 Jan] is cancelled" | Heading "Your session is cancelled". "Hi [First name], [Organisation] cancelled this session. Open the attached file to remove the session from your calendar." Details without calendar links. |
| Cancellation, instructor replaced or removed | "You're no longer the instructor for [Event name] on [Fri 15 Jan]" | Heading "You're no longer the instructor". "Hi [First name], [Organisation] removed you as the instructor for this session. Open the attached file to remove the session from your calendar." Details without calendar links. |

Details block (invite and update): Event; Session (multi-session events only); Date; Time; Duration; Location, or Join link for online; Registered "12 learners (on 9 December 2026)". Cancellations: Event; Session; Date; Time.

Why:

- No emoji in the instructor subjects. The learner subjects use emoji ("🎉 You're invited!", "⚠️ Event update!"); the copy skill warns against emoji in subjects. The learner emails are out of scope.
- "[Organisation] added you" names the sender, as the transactional email checklist asks. An outside trainer may not know 5Mins.
- "You do not need to register for the session." speaks to Metro's workaround in one sentence.
