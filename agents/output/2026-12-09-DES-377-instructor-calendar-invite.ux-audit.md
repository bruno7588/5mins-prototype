# DES-377 pre-build UX audit: calendar invite for the session instructor

Audited on 9 December 2026, before build. Inputs: the PRD, the research file, the journey SVG (15 steps), and two captures of today's screens:

- `2026-12-09-DES-377-ux-audit/des377-01-create-session-today.png` - Create event form, Session 1 card (in-person).
- `2026-12-09-DES-377-ux-audit/des377-02-sessions-tab-today.png` - event page, Sessions tab, First Aid Refresher Workshop.

There are no planned-screen mock-ups. "Planned screen" below means the screen that the PRD text and ACs describe.

---

## 1. Plan

- Write the jobs for the two people in the journey: the admin who schedules, and the instructor who runs the session.
- Audit four flows against their job stage: add the instructor (steps 1-5), confirm on the Sessions tab (step 6), change, replace or cancel (steps 9-14, admin side), and the instructor emails and calendar (steps 7, 8, 10, 12, 14). Step 15 is a check.
- Check the plan against the 5Mins design system and copy rules.
- Compare with Built For Mars and Mobbin evidence on "who gets told".
- Check that each journey step and AC has a phase that delivers and verifies it.

## 2. Audit plan

| Criterion | Description | Pass/Fail | Notes |
|---|---|---|---|
| Nielsen's 10 | Visibility of status, error prevention, recovery and so on (table in section 5) | Partial | System status after edits and deletes is the weak point |
| Apple HIG: feedback | Every action that has a side effect outside the app confirms it | Fail | Update, replace, delete and cancel send email with no visible sign to the admin |
| WCAG 2.2 AA | Visible labels, errors in text next to the field, status not by colour only | Pass | `InputField` error state has icon and text; the badge has icon and label |
| Visual design | Uses DS tokens and components only; hierarchy on card heading | Pass | `InputField`, `Badge` success, `Tooltip`, `ConfirmModal`, `Toast`; no new component |
| Interaction design | Validation timing, disabled save reasons, no dead UI | Pass | Error on blur; `gap` tooltip in Create; inline errors in the drawer |
| Copy and STE100 | Sentence case, Title Case buttons, condition first, one idea per sentence | Partial | Helper text does not say when it sends; name error does not say why |
| Brand alignment | Calm, plain, admin register; emails transactional | Pass | Emoji dropped from instructor subjects; good |
| Job coverage | Each job stage ends in Confirm for both people | Fail | Admin has no Confirm for steps 9-14; instructor has no contact path |

## 3. The jobs

**Admin (Metro L&D or coordinator).**
When I schedule or change a session that someone else runs, I want the trainer to have the right time and place without me chasing them, so I can stop thinking about it without a trainer counted as an attendee or a stale calendar entry.

- Progress: from "I must tell the trainer by hand and check they added it" to "5Mins told them, and I can see that it did".
- Stages: Trigger at step 1, Orient at step 2, Decide at step 3, Act at steps 4, 5, 9, 11, 13, Confirm at steps 6, 12 and 14. Steps 12 and 14 are Confirm stages in the instructor's inbox, which the admin never sees.

**Instructor (inside or outside trainer, maybe with no 5Mins account).**
When I am booked to run a session, I want it in my calendar and kept correct, so I can turn up at the right place and time without registering as a learner or keeping a second copy.

- Progress: from "a hand-made calendar entry that goes stale" to "one entry that moves when the session moves".
- Stages: Trigger at step 7, Act at step 8, Confirm at steps 10, 12 and 14.

## 4. Layout and visual analysis

Screens: `des377-01-create-session-today.png` (today) and the planned Session card in the same form and drawers; `des377-02-sessions-tab-today.png` (today) and the planned card with the badge.

**Layout**

- Planned form: Location moves to a full row, and name and email pair below it. This is a good fix. Today the name sits next to Location (`des377-01`), and a third field would break the two-column grid.
- The pair sits directly above "Delivered by" with "External provider" (`des377-01`). Two "who runs this" ideas are next to each other. AC 15 keeps them independent, and the helper names "the instructor", so the risk is low. Do not add a link between them.
- Planned card: the badge goes after "Instructor [name]" in the heading block (`des377-02`, top left). The heading block has room. The badge does not compete with the session name, which is Bold.
- No surface shows which address got the invite, except the Edit session drawer.

**Typography**

- "Instructor name (optional)" and "Instructor email (optional)" follow the existing label pattern with a lighter "(optional)" (`des377-01`). Pass.
- Helper text in `--text-tertiary` under the email only. This gives the two fields uneven heights in one row. That is acceptable, and it is the DS pattern.

**Color**

- `Badge type="success"` with TickCircle. The label carries the meaning, so the colour is not the only signal. Pass.
- No new colours or states. Pass.

**Interactions**

- Name error on email blur is the right timing (BFM Fuzzy Context). In the drawer, inline errors are the only feedback, because the drawer button has no tooltip. This is acceptable: a click on the disabled button blurs the email and shows the error.
- Saves that send email (Update Session, Delete Session, Cancel Event) give no sign that email went out. Today's toasts are "Session N updated" and "[name] deleted". This is the main interaction gap.

**System-level fixes**

1. Every save that emails someone outside the screen says who in its toast or dialog. Use the existing `Toast` and `ConfirmModal`, no new component.
2. Every destructive dialog that sends a cancellation says so before the admin confirms.

## 5. Heuristic evaluation

| Heuristic | Assessment | Severity (0-4) | Suggested fix |
|---|---|---|---|
| 1. Visibility of system status | On create, the badge shows that the invite went. On update, replace, delete and cancel, nothing tells the admin that email went out; the badge reads "Invite sent" before and after a replace. | 3 | Toast copy names the instructor on update and replace; dialogs say a cancellation goes out |
| 2. Match with the real world | "Instructor", "calendar invite" and "attendee" are the admin's words. "Invite sent" is clear. | 0 | None |
| 3. User control and freedom | No Resend and no undo. If the admin types a wrong address, the only fix is to edit the email, which sends a cancellation to the wrong address and a new invite. That works, but the admin does not know it. | 2 | Say in the helper text that changing the address sends a new invite |
| 4. Consistency and standards | Uses `InputField`, `Badge`, `gap` tooltip, `ConfirmModal`. Delete dialog body has no full stop today ("Learners might be registered to attend this session"). | 1 | Fix the full stop when the line is added |
| 5. Error prevention | Name required once an email exists; email format checked. No typo hint (Still open). The badge does not show the address, so a typo shows as "Invite sent". | 2 | Accept for this release; show the address in the toast on single-session saves |
| 6. Recognition over recall | The admin must recall which sessions have an email, because the card hides it. The badge covers most of the need. | 1 | None for this release |
| 7. Flexibility and efficiency | Duplicate copies name and email; good for repeat trainers. | 0 | None |
| 8. Aesthetic and minimalist design | No toggle, no preview link, no table. Fewest moving parts. | 0 | None |
| 9. Help users recover from errors | Error copy says what to do. The name error does not say why the name is now needed while the label still says "(optional)". | 2 | "Add the instructor's name to send the invite." |
| 10. Help and documentation | Helper text explains the effect but not the trigger (when it sends) or the cancellations. | 2 | Rewrite helper (section 7) |

## 6. Build For Mars and Mobbin

**What BFM teaches here.** When an action notifies someone the user cannot see, say who gets told, at the moment of the action. The user then does not message that person again "to be sure".

- Monzo tells the user before the action who will be notified: "We'll let [name] know you've added this transaction". [Monzo will send the notification](https://builtformars.com/ux-bites/monzo-will-send-the-notification)
- BetterStack confirms after the action who was and was not notified. BFM notes it is better before the action. [We have not notified your boss](https://builtformars.com/ux-bites/we-have-not-notified-your-boss)
- Slack confirms "has received a notification to join", so the user does not send a second message. [Slack's clear huddle notifications](https://builtformars.com/ux-bites/slack-2)
- The PRD's existing BFM sources (Fuzzy Context, Progressive Disclosure, Miro validation) support the form decisions. I agree with them.

Metro's workaround is the Habit force here. If the admin is not told that the trainer got the update, the admin will email the trainer by hand, and the feature does not replace the habit.

**Mobbin.**

- Sweatpals names the address and the effect inside the send dialog: "User will receive an invitation email at [address]". Supports naming the instructor in the toast or dialog. [Sweatpals screen](https://mobbin.com/screens/5d7b1d02-c955-4633-b362-2c718964e208)
- The PRD's Mobbin set (Calendly name and email pair, SavvyCal "We'll include this person's email address", Luma "Hosted by" apart from "Going") supports the form and the separation from attendees. I did not re-check those URLs; they come from the research file.
- I found no Mobbin screen for an admin-side "update sent" signal. The BFM evidence carries that point.

## 7. Copy review

## Copy review: admin web and transactional email - DES-377 instructor fields, card and emails

**Verdict:** Ship after four should-fixes. No blockers in the copy itself.

| # | Location | Severity | Issue | Suggested rewrite |
|---|---|---|---|---|
| 1 | Email helper text (AC 2) | Should-fix | Does not say when the invite goes, or that cancellations go too. "the calendar invite" assumes the admin knows one exists. | "When you save, 5Mins sends a calendar invite to this address. The instructor also gets updates and cancellations, and is not counted as an attendee." |
| 2 | Name error (AC 3) | Should-fix | The label still says "(optional)". The error says what to do but not why. | "Add the instructor's name to send the invite." |
| 3 | Create tooltip (AC 3) | Polish | Matches the `gap` pattern. Keep in step with #2. | "Add the instructor's name for Session 2." (unchanged) |
| 4 | Update Session toast (today "Session N updated") | Should-fix | Silent about the email that went out (step 9-10). | If an instructor update goes: "Session 2 updated. Sam Patel gets the update." Otherwise unchanged. |
| 5 | Replace or remove instructor email, toast | Should-fix | The card still says "Invite sent" after a replace (step 12), so nothing changes on screen. | Replace: "Session 2 updated. Sam Patel gets the invite." Remove: "Session 2 updated. The old instructor gets a cancellation." |
| 6 | Delete session dialog body | Should-fix | Says nothing about the instructor. The journey's own question at step 13 is "Who must I tell?". Missing full stop today. | "Learners might be registered for this session. The instructor gets a cancellation email." (second sentence only when the badge shows) |
| 7 | Cancel event dialog body (today the event title only) | Should-fix | Same gap. | Keep the title line; add "Instructors with an invite get a cancellation email." |
| 8 | Invite email body | Should-fix | An outside trainer gets mail from a no-reply address and has no account. There is no way to reach the organiser if the time is wrong. | Add a last line: "Questions about this session? Contact [admin name] at [admin email]." Or set reply-to to the admin who saved. |
| 9 | Invite email, online only | Should-fix | The PRD lists the lobby risk but the copy does not address it. | "[Organisation] hosts the meeting. If you need to present, ask them to make you a presenter." |
| 10 | Update email body | Polish | "changed the details of this session" makes the trainer compare with their calendar. | If the backend knows the changed fields: "The start time changed." before the details. Else keep. |
| 11 | Invite subject "You're the instructor for [Event] on [Fri 15 Jan]" | Polish | Fine. Word list prefers "15 Jan" style; the weekday helps. Keep. | None |
| 12 | Badge "Invite sent" | Pass | Sentence case, plain, does not claim delivery or acceptance. | None |

**Notes.** Toasts that confirm an on-screen change are allowed (memory rule "Toasts OK for visible changes"). Here the toast confirms a change the admin cannot see, which is the stronger case for it.

## 8. Findings

Ranked by impact on progress.

### F1. The admin gets no confirmation when an edit emails the instructor (severity 3)

- **Job context:** the admin changes a session and wants the trainer to know, without a second message.
- **Job stage:** Confirm, after Act at steps 9, 11 and 13.
- **Observed friction:** the Edit session drawer closes with "Session N updated". After a replace (step 12) the card still shows "Invite sent", so the screen looks the same before and after. The Delete session and Cancel event dialogs say nothing about the instructor. The journey writes the admin's question at step 9 ("Will the trainer know?") and step 13 ("Who must I tell?"), but no planned screen answers either. The PRD keeps this in Still open.
- **Forces explanation:** Habit. Metro admins already message trainers by hand. With no signal, Anxiety ("did it go?") wins and the habit continues.
- **Behavioural consequence:** the admin emails or phones the trainer after each edit, which is the workaround the ticket wants to remove. Some admins avoid edits and delete and recreate sessions instead.
- **Recommendation:** use the existing `Toast` and `ConfirmModal` copy (section 7, rows 4-7). Move the dialog line out of Still open and into the ACs. No new component.

### F2. Phase 4 cannot be verified in the prototype (severity 3, plan)

- **Job context:** the team needs to see that AC 9-11 work before handover.
- **Job stage:** Confirm, for the build.
- **Observed friction:** Phase 4 records sends "in the prototype data, no real email". No surface reads that record. Replace and remove look the same as no change on the card.
- **Forces explanation:** Anxiety, for reviewers and engineering. Rules that no one can see get built wrong.
- **Behavioural consequence:** QA and engineering read the code to check behaviour, or skip the check.
- **Recommendation:** the F1 toasts make Phase 4 observable. Add them to Phase 4's "What verifies it" column.

### F3. Outside trainers have no way to reach the organiser (severity 3)

- **Job context:** the instructor wants to turn up at the right time and place, and to raise a problem if they cannot.
- **Job stage:** Act and Confirm, steps 7-8 and 10.
- **Observed friction:** the instructor emails come from a no-reply address, have no View Event button (correctly), and name only "[Organisation]". The trainer has no account to log in to.
- **Forces explanation:** Anxiety. A trainer who sees a clash, or a wrong room, has no path to fix it.
- **Behavioural consequence:** the trainer replies to no-reply, or finds a contact some other way, or does not turn up.
- **Recommendation:** add a contact line or set reply-to to the admin who saved the session (section 7, row 8). Add this to Blocker 2 and Phase 6.

### F4. Online instructors can be stuck in the lobby (severity 2)

- **Job context:** the instructor wants to start the session on time.
- **Job stage:** Act, on the day (after step 8).
- **Observed friction:** AC 7 says the instructor is not the host. The PRD names the lobby risk, but the invite copy does not prepare the trainer.
- **Forces explanation:** Anxiety at the most critical moment, with learners waiting.
- **Behavioural consequence:** the trainer joins late, or the admin is called to admit them.
- **Recommendation:** one line in the online invite (section 7, row 9).

### F5. The helper text does not say when the invite goes (severity 2)

- **Job context:** the admin decides whether to add the email now.
- **Job stage:** Decide, step 3.
- **Observed friction:** the helper says what the instructor gets, not when. In duplicate mode (AC 13) the email is pre-filled. The admin can create the event without noticing that a copied trainer gets an invite.
- **Forces explanation:** Anxiety ("will this email someone now?") at Decide, and a small risk of a wrong invite in duplicate mode.
- **Behavioural consequence:** the admin leaves the email empty "to be safe", and the trainer keeps the manual entry.
- **Recommendation:** helper rewrite (section 7, row 1). It names the trigger: "When you save".

### F6. The name error contradicts the "(optional)" label (severity 2)

- **Job context:** the admin types an email for an outside trainer.
- **Job stage:** Act (edge), step 5.
- **Observed friction:** "Instructor name (optional)" shows an error "Add the instructor's name." The rule is right; the reason is hidden.
- **Forces explanation:** Anxiety, small. The admin may think the form is broken.
- **Behavioural consequence:** the admin deletes the email to clear the error, so no invite goes out.
- **Recommendation:** "Add the instructor's name to send the invite." It gives the reason and keeps the email as the switch.

### F7. A typo in the address still shows "Invite sent" (severity 2)

- **Job context:** the admin wants proof that the trainer got it.
- **Job stage:** Confirm, step 6.
- **Observed friction:** the badge confirms that the mail service accepted the email (Blocker 5). It does not show the address. A typo is only visible in the drawer.
- **Forces explanation:** false confidence. The badge removes the admin's anxiety but the trainer has nothing.
- **Behavioural consequence:** the trainer does not turn up, and the admin trusts the badge less next time.
- **Recommendation:** for this release, put the instructor name in the toast (F1) so the admin checks one more time, and keep the email typo hint and bounce state in Still open. Do not add a new state now.

### F8. The update email does not say what changed (severity 1)

- **Job context:** the trainer wants to know whether the change matters to them.
- **Job stage:** Confirm, step 10.
- **Observed friction:** "changed the details of this session", then the full details block.
- **Forces explanation:** Anxiety, small. The trainer compares with memory.
- **Behavioural consequence:** the trainer opens the calendar to compare, or emails the organiser.
- **Recommendation:** name the changed fields if the backend has them at save. Keep in Still open if not.

## 9. Validation

| Job | UI that serves it | Mapping correct? |
|---|---|---|
| Admin: get the trainer the session without chasing | Name and email fields, helper, Create, badge | Yes for create |
| Admin: keep the trainer correct after a change | Edit session drawer, Delete and Cancel dialogs | Partly. The action is there; the Confirm is missing (F1) |
| Instructor: have the session in the calendar | Invite email, `.ics`, Google and Outlook links | Yes |
| Instructor: stay correct and able to act | Update and cancellation emails | Partly. No contact path (F3), lobby (F4) |
| Both: instructor not counted | Learners tab, Mark Attendance unchanged | Yes |

**Does this help the user feel confident enough to make progress?** On create, yes. On change, replace, delete and cancel, not yet. The admin cannot see that the trainer was told, so the habit of a manual message stays. The F1 copy changes close this gap with existing components.

## 10. Scores

| Flow | Score | Summary |
|---|---|---|
| Add the instructor (steps 1-5, Create event form and session drawers) | 8/10 | Right fields, right rule, right timing; helper and error copy need the "when" and the "why" |
| Confirm on the Sessions tab (step 6) | 7/10 | Badge is honest and plain; it cannot show a typo |
| Change, replace, delete, cancel (steps 9-14, admin side) | 4/10 | The emails go out but the admin is never told, so the manual habit stays |
| Instructor emails and calendar (steps 7, 8, 10, 12, 14) | 6/10 | Good content and calendar rules; no contact path for outside trainers and no lobby guidance |
| Attendance (step 15) | 9/10 | Instructor stays out of invites by design; no risk |

## 11. Executive summary

The plan solves the core job for the create moment. The fields are in the right place, option B is the right rule, and the plain "Invite sent" badge is honest. The weak point is everything after create. The admin edits, replaces, deletes or cancels, and 5Mins emails the trainer, but nothing on screen says so. That keeps Metro's habit of messaging trainers by hand. It also leaves Phase 4 with nothing to verify in the prototype. The fixes are copy in existing toasts and dialogs, plus two lines in the instructor emails. No new component is needed.

## 12. Recommendations

From easiest to hardest.

1. **Rewrite the name error** to "Add the instructor's name to send the invite." AC 3, journey step 5. (F6)
2. **Rewrite the email helper** to "When you save, 5Mins sends a calendar invite to this address. The instructor also gets updates and cancellations, and is not counted as an attendee." AC 2, journey steps 2-3. (F5)
3. **Add the cancellation line to the Delete session and Cancel event dialogs.** Move it from Still open into a new AC. Journey step 13. (F1)
4. **Name the instructor in the Update Session toast** when an update, invite or cancellation goes out. New AC next to AC 9-10. Journey steps 9 and 11. Also the verification for Phase 4. (F1, F2, F7)
5. **Add a contact line or a reply-to** to the three instructor emails. AC 14, Blocker 2, Phase 6. Journey steps 7, 10, 12, 14. (F3)
6. **Add the lobby line to the online invite.** AC 7, Phase 6, journey step 7. (F4)
7. **Name the changed fields in the update email** if the backend has them at save. AC 9, Still open, journey step 10. (F8)

---

## 13. Plan check

**Journey coverage**

| Step | Phase | Gap |
|---|---|---|
| 1-4 | 1 | None |
| 5 | 2 | None |
| 6 | 3 | None |
| 7 | 6 (Figma only) | Depends on Blocker 2 (no learner email template) and Blocker 4 (meeting link timing) |
| 8 | None | No phase checks that the `.ics` adds, moves and cancels in Outlook, Google and Apple Calendar. Blocker 3 sets the rules but nothing tests them. Add an engineering check to the handover |
| 9, 11, 13 | 4 | Admin-side Confirm is missing (F1) |
| 10, 12, 14 | 4 and 6 | Not observable in the prototype (F2) |
| 15 | 5 | None |

Every phase serves at least one step. Phase 7 (Figma admin flows) must include the new toasts and dialog copy.

**Acceptance criteria**

- T1-T7 and AC 1-17 all map to a phase and a step.
- AC 7 cannot be met until Blocker 4 is answered. If the link is created after save, the first invite has no link.
- AC 14 cannot be designed until Blocker 2 is answered.
- AC 9-11 are met in code but not visible. Add the F1 toasts as their verification.

**Confirm stage**

- The instructor's journey ends at Confirm (steps 10, 12, 14).
- The admin's journey ends at Act for steps 9, 11 and 13. The admin's Confirm happens in someone else's inbox. Fix with recommendations 3 and 4.

**Blockers and order**

- All six blockers are real. Blocker 1 (option B) is sound; adopt it.
- Order: resolve Blocker 2 and Blocker 4 before Phase 6 starts. Phases 1-5 can go ahead now.
- Phase 4 needs the toast copy to be verifiable; put recommendation 4 into Phase 4, not later.

**Verdict: Ready after plan fixes.**

1. Add ACs for the Update Session toast and the Delete session and Cancel event dialog lines; use them as Phase 4's verification.
2. Add a contact line or reply-to, and the online lobby line, to the instructor emails (Phase 6, AC 7 and 14).
3. Apply the helper and name error copy (AC 2 and 3).
4. Add an engineering calendar check for step 8 (add, move, cancel in Outlook, Google and Apple Calendar).
5. Resolve Blockers 2 and 4 before Phase 6.
