# DES-374: 5Mins programs in the Content Hub - pre-build UX audit

Audited: 2026-11-30 · Stage: before build · Reviewer: ux-auditor (fresh, no part in the PRD discussion)

Inputs: the PRD (`2026-11-30-DES-374-public-programs.md`), the research file, the journey SVG, the code the plan touches, the design system docs, and four screens captured today from `http://localhost:5173` (light, 1440 x 900):

- `2026-11-30-DES-374-ux-audit-screens/des374-01-programs-list.png` - `/programs` (future "Your Programs"); row menu is Edit and Delete only
- `2026-11-30-DES-374-ux-audit-screens/des374-02-program-overview.png` - `/programs/p1/overview`; header actions Copy link, kebab (Edit, Delete), Preview, Enrol People; Settings tab reads "Settings coming soon."
- `2026-11-30-DES-374-ux-audit-screens/des374-03-enrol-drawer.png` - Enrol people drawer: All / People / Cohort chips, start date, "Launch Program"; no Cancel button, X only
- `2026-11-30-DES-374-ux-audit-screens/des374-04-builder-courses.png` - `/programs/builder/p1` Courses tab: release and due date per course, reorder, remove

Not captured: the Content Hub and program page (they do not exist yet), and the production Figma (read only; the research file already lists its sections). The Claude Design artifact is the same journey as the SVG.

**Verdict: Ready after plan fixes.** The job, the outcome-first page and the "enrol as is, or duplicate to adapt" split are sound and well grounded in prior art. The plan is not buildable in the order written (four Figma blockers sit under phases 3 and 4), and it leaves undefined what an admin can still control on a locked program once enrolled, what happens after enrolment, and what "pass score" means for a program. Those three decide whether admins feel safe to commit.

---

## 1. Audit steps

- Read the PRD, research and journey; capture today's program screens the plan reuses.
- State the admin's job, trigger and progress; map each journey step to its stage.
- Walk each planned screen against the DS docs and the house rules.
- Run Nielsen's 10, a WCAG pass and a copy review of every proposed string.
- Compare with Build For Mars and Mobbin (retrieved, not invented).
- Check the plan: journey coverage, acceptance criteria, Confirm stage, blockers and order.

## 2. Audit plan

| Criterion | Description | Pass/Fail | Notes |
|---|---|---|---|
| Nielsen's 10 | Status, match, control, consistency, error prevention, recognition, flexibility, minimalism, recovery, help | Partial | Weakest on status after enrol, control over a locked program, and error prevention on duplicate (section 5) |
| Apple HIG (clarity, deference, depth) | Content first, chrome quiet, clear hierarchy | Pass | Outcome-led page puts content first |
| WCAG 2.2 AA | 1.2.2 captions, 1.3.1 structure, 2.1.1 keyboard, 2.4.6 headings, 4.1.2 name/role/state | Partial | Intro video needs captions or a text alternative; outcome rows need `aria-expanded`; carousel arrows need names and keyboard reach |
| Visual design | Hierarchy, tokens, existing DS components only | Partial | Five pieces have no DS doc (Blockers 1-5); plan correctly asks for Figma rather than improvising |
| Interaction design | States, reversibility, confirmation | Fail | No post-enrol state on the program page; "Launch Program" success copy is wrong when scheduled; locked-program controls undefined |
| Accessibility | Focus order, focus return from drawers, reduced motion on `Collapse` | Partial | `Collapse` covers reduced motion; focus return after Duplicate (route change) not specified |
| Brand and copy | 5Mins voice, British English, Title Case buttons only | Partial | Locked note omits the one fact that matters (copies lose 5Mins updates); activity vs assessment naming |
| BFM / Mobbin | Comparable patterns | Pass | Strong support for preview-before-commit, attribution, "already used" CTA state |

## 3. The job

**Admin (L&D or compliance lead).** When a team needs structured training and I don't have time to build it, I want to find a ready-made 5Mins program, see what my people will be able to do by the end, and put them on it (or adapt it to us), so I can roll out credible, outcome-based training without building it myself and without losing control of deadlines or ending up with something I can't change.

- Trigger: a training need lands (new starters, a compliance gap, a manager request).
- Progress: from "is there something ready-made?" to "my people are enrolled on the right thing, with the right deadline, and I can see it in my list".
- Dominant forces: **pull** is strong (outcomes, certificate, zero build). **Anxiety** is the brake: "is this right for my people?", "can I set deadlines?", "if I copy it, what do I lose?". **Habit**: building their own program from courses, which they already know how to do in the builder.

**Stage each surface should support**

| Surface | Journey step | Stage it should support | Where it is weak |
|---|---|---|---|
| Sidebar, 5Mins Content Hub | 1 | Trigger | Fine |
| Content Hub, Programs row | 2 | Orient | Search scope, View All destination and empty state undefined |
| Program page | 3 | Orient, Decide | Strong on "what will they learn"; missing time commitment, the meaning of the certificate rule, and whether this program is already in Your Programs |
| Locked note + Duplicate | 3, 6 | Decide | Does not say what a copy gives up; does not say what stays in the admin's control |
| Enrol People drawer | 4 | Act | Good reuse; no due dates anywhere in a locked program |
| Launch success + toast | 5 | Confirm | Copy says "now live" even when scheduled; where "Track Progress" goes from the hub is undefined |
| Builder with "(Copy)" | 6 | Act | Activity rows, editor drawer, add menu and certificate rule all land in one phase |
| Your Programs (5Mins row) | 5, 7 | Confirm | The row, its menu and its overview for a 5Mins program are not in any phase |

## 4. Layout and visual analysis

**Layout**
- Program page: `SectionHeader` with title, lead sentence, meta line, then intro video, outcomes, certificate. The CTA pair (Enrol People filled, Duplicate Program outlined) belongs in the header CTA slot, as on today's overview (`des374-02`), so the commit action is visible before scrolling past a video.
- The locked `Alert` should sit directly above or beside the CTA pair, not at the foot of the page; it explains the secondary button.
- Hub: a Programs row above the Course catalogue is the right order for the upsell, but the row uses an undocumented `Carousel` and an undocumented program card. Both need Figma before build (Blockers 1, 2).
- Your Programs (`des374-01`): a 5Mins program must be distinguishable at a glance in the table. A `Badge` reading "5Mins" in the title cell is enough; do not add a new column.

**Typography**
- Outcome rows: outcome title as a Semibold body line, one-line detail in `--text-secondary`, child rows at body size. Bold stays for headings and buttons only.
- Today's builder Settings tab heading reads "Course completion" on a program (`des374-04` Settings). Phase 6 rewrites this tab; make the heading "Program completion".

**Color**
- 5Mins badge: use an existing `Badge` type from badges.md; do not invent a brand-coloured badge (no invented states).
- Activity rows in the builder use the existing assessment illustrations, which carry their own colour; keep row chrome identical to course rows.

**Interactions**
- Outcome expand: `Collapse`, keep mounted, `aria-expanded` on the row button, reduced motion. Default: first outcome open, the rest closed, so the page shows structure before asking for clicks.
- Locked program actions today: kebab menu Edit, Delete on both the table row (`des374-01`) and overview header (`des374-02`). For a 5Mins program both menus must change, not only the overview.
- Enrol drawer (`des374-03`) has no Cancel; it closes with X. The journey and AC text say "Cancel". Align the words with the drawer, do not add a button.

**Detected issues and system-level fixes**
1. One "locked" rule for every surface: a 5Mins program hides content edits (steps, activities, outcomes, certificate) everywhere it appears, and keeps schedule controls (see F1). Write it once in the PRD and apply to row menu, overview and builder.
2. One success pattern for enrol, whichever page it starts from: modal copy that reflects the start mode, then land on the program's overview in Your Programs.
3. One name per thing: "activity" on the program page and in the program builder; the editors keep their own titles.

## 5. Heuristic evaluation

| Heuristic | Assessment | Severity (0-4) | Suggested fix |
|---|---|---|---|
| 1. Visibility of system status | After enrolling from the hub, the program page does not change and the plan does not say where the admin lands. Re-opening the page later gives no sign it is already in Your Programs | 3 | Post-enrol state on the program page and a defined landing (F3, F4) |
| 2. Match with the real world | "Outcomes", "Enrol People", "Duplicate Program" match how L&D leads talk. "Pass score" for a whole program has no plain meaning yet | 2 | One sentence that states the rule (F6) |
| 3. User control and freedom | A locked program removes all edits, including due dates and release timing that admins in compliance-heavy sectors must set | 4 | Lock content, not schedule (F1) |
| 4. Consistency and standards | Activity vs assessment vs "exercise"/"reflection"; "Programs" breadcrumb vs "Your Programs" nav; drawer "Cancel" that does not exist | 2 | Naming pass (F11, F12) |
| 5. Error prevention | Duplicate saves at once; repeated clicks create several "(Copy)" drafts; enrolling twice may create a second instance | 2 | Toast that names the draft; enrol adds to the existing instance (F3, F10) |
| 6. Recognition rather than recall | Outcomes list keeps courses and activities in view under each outcome; good | 1 | Show counts per outcome so closed rows still say what is inside (F8) |
| 7. Flexibility and efficiency | Duplicate reachable from the hub page and from Your Programs; good | 0 | - |
| 8. Aesthetic and minimalist design | Video, outcomes, certificate, alert and two CTAs fit one page if the alert is one line and the video is not autoplay | 1 | Keep the alert to two short sentences |
| 9. Help users recover from errors | Leaving the builder leaves a "(Copy)" draft; acceptable if the admin is told it exists | 2 | Say so in the duplicate toast (F10) |
| 10. Help and documentation | Locked note is the only explanation of locking and copying; it omits that copies stop getting 5Mins updates | 3 | Rewrite the note (F2) |

## 6. Build For Mars and Mobbin

**Build For Mars (retrieved)**
- [Contextualising Notion templates](https://builtformars.com/ux-bites/contextualising-notion-templates): the CTA changes to "Add again" once a template is in the workspace. Lesson for 5Mins: once a program is in Your Programs, the hub page should say so and point there, so the admin does not enrol a second copy by accident (F3).
- [Templates without the hassle (Trello)](https://builtformars.com/ux-bites/templates-without-the-hassle): "Made by Trello" attribution sits next to the create CTA. Supports the 5Mins badge on the hub card, program page and Your Programs row.
- No BFM item covers locking an original while letting you copy it; the Apollo pattern below fills that gap.

**Mobbin (retrieved)**
- [SchoolAI space page](https://mobbin.com/screens/a7422811-12a7-4c57-9fef-e84bc989d1ba): "Preview & Launch" and "Remix" side by side above an Agenda and Outcomes section. Validates Enrol People plus Duplicate Program as a pair in the header, with outcomes below.
- [Uxcel career path](https://mobbin.com/screens/94eb41bb-ab28-4fcd-aef0-3a06b238e48f): hours, units and learner count sit right under the title, next to Enrol. Supports a meta line with time commitment on the program page (F8).
- [Turo course](https://mobbin.com/screens/add69f6f-6e9a-419f-82df-729e930baa86): expandable sections each show a count, e.g. "(0/2)", while closed. Supports counts on closed outcome rows (F8).
- [Canva Design School](https://mobbin.com/screens/6828de14-e033-46ee-bf04-650c5812e1b5): certificate offer stated as one plain line near the top. Supports a one-sentence certificate rule (F6).
- From the PRD and research (not re-retrieved here): [Weavy](https://mobbin.com/flows/dda6025e-b50e-4f36-9696-5a54154685ab) read-only banner plus duplicate; [Apollo](https://mobbin.com/flows/47cfe433-586e-440b-9ada-73bf20f7eb68) explains a clone is separate from the original. The PRD kept Apollo's idea "in the locked note copy", but the proposed note does not carry it (F2).

## 7. Copy review: admin portal - Content Hub, program page, enrol, duplicate

**Verdict:** Ship after one blocker and three should-fixes.

| # | Location | Severity | Issue | Suggested rewrite |
|---|---|---|---|---|
| 1 | Locked note | Blocker | Says the program can't be edited but not what a copy gives up, the fact that most drives the duplicate decision. "Duplicate it" has an unclear "it" after a plural subject | "5Mins keeps this program up to date, so its content can't be changed. Duplicate it to make your own version; your copy won't get 5Mins updates." |
| 2 | Launch success modal (reused) | Should-fix | "Success!" / "Your program is now live." is wrong when the admin picked a start date, and "Success!" is generic | Immediately: "{Program} is live" + "{n} people can start now". Scheduled: "{Program} is scheduled" + "{n} people can start on {date}" |
| 3 | Programs section subtitle | Should-fix | "Outcome-led courses and activities that end in a certificate" is mechanism, and not every program will have a certificate rule on | "Ready-made programs your people can complete for a certificate" or, if certificates are optional, "Ready-made programs built around what your people will be able to do" |
| 4 | Toast "Program duplicated" | Should-fix | Does not say where the copy lives or that it already exists | "Program duplicated. Your copy is saved as a draft in Your Programs" |
| 5 | Certificate rule line (program page) | Should-fix | Not drafted; "pass score" alone is meaningless to an admin | "Certificate when learners complete every course and score 80% or more on each activity" (or the rule chosen in F6) |
| 6 | Builder Settings heading | Polish | Reads "Course completion" on a program | "Program completion" |
| 7 | Overview breadcrumb | Polish | Reads "Programs" once the nav says "Your Programs" | "Your Programs" |
| 8 | Activity labels | Polish | PRD mixes "exercise question", "reflection question", Multiple Choice, Short Text | On the program page and builder rows: "Situational test", "Multiple choice", "Short text" (sentence case outside buttons) |
| 9 | Journey and AC 4 text | Polish | "Cancel closes the drawer"; the drawer has no Cancel | "Closing the drawer changes nothing" |

**Notes**
- "What learners will be able to do", "Enrol People", "Duplicate Program", "Add Activity", "View All" and "Course catalogue" are on-voice and correctly cased.
- The word list prefers "programme" for a training programme; the whole product says "program". Do not fix it in this ticket; raise it once as a product-wide decision.
- "5Mins Content Hub" is not on the proper-noun list. As a nav item it is Title Case anyway; decide whether it is a feature name before it appears in body copy.

## 8. Findings, ranked by impact on progress

### F1. A locked program takes away the admin's deadlines, so compliance admins will duplicate just to set a due date
- **Job context:** enrol a team on a ready-made program with the deadline their regulator or manager expects.
- **Job stage:** Decide, then Act.
- **Observed friction:** release and due dates live per course in the builder (`des374-04`) and show read-only on the overview (`des374-02`). The enrol drawer (`des374-03`) only sets a start date. AC 6 says a 5Mins program shows no edit controls and Duplicate is the only route to change it, so there is no place to set a due date on a 5Mins program.
- **Forces explanation:** anxiety ("I can't enforce a deadline") plus habit (they already know how to build their own). The lock blocks schedule, which the admin owns, along with content, which 5Mins owns.
- **Behavioural consequence:** admins duplicate every 5Mins program to add deadlines, so copies multiply, stop getting 5Mins updates, and the upsell story of "always current" content collapses.
- **Recommendation:** lock content, not schedule. Content (steps, order, activities, outcomes, certificate rule) is locked; release and due dates stay editable. Simplest build: for a 5Mins program in Your Programs, open the existing builder Courses tab with reorder, remove and add hidden, and the release and due date controls live. If that is too much for this prototype, say so explicitly in the PRD and the locked note so it is a known gap, not a surprise in the demo.

### F2. The locked note asks for a decision without the fact that decides it
- **Job context:** choose between enrolling as is and making a copy.
- **Job stage:** Decide.
- **Observed friction:** proposed note: "5Mins programs can't be edited. Duplicate it to make a version you can change."
- **Forces explanation:** anxiety. The admin cannot tell whether copying is safe, or what they lose (5Mins updates, any future fixes).
- **Behavioural consequence:** hesitation, or copying by default "to be safe" and then owning stale content.
- **Recommendation:** copy review row 1. Two sentences, in an `Alert` next to the CTA pair.

### F3. The program page never says "you already have this"
- **Job context:** return to a program to check or extend it, or avoid enrolling twice.
- **Job stage:** Orient on return visits.
- **Observed friction:** no state on the program page or hub card after enrolment. The plan does not say whether a second Enrol People adds people to the existing Your Programs instance or creates another.
- **Forces explanation:** anxiety ("did I already roll this out?") and error risk.
- **Behavioural consequence:** duplicate instances of the same program in Your Programs, split enrolment data, confused reporting.
- **Recommendation:** one instance per tenant. Once enrolled, the hub card and program page show the 5Mins `Badge` plus an "In Your Programs" text link (or Enrol People opens the drawer for the existing instance). Mirrors Notion's "Add again" state.

### F4. The enrol journey ends in a modal that can say the wrong thing and lands nowhere defined
- **Job context:** know the rollout went out and stop.
- **Job stage:** Confirm.
- **Observed friction:** `LaunchSuccessModal` always reads "Success! Your program is now live." with "Track Progress". From the hub, what Track Progress opens is not specified; journey step 5 says the program "now appears in Your Programs" but nothing shows it.
- **Forces explanation:** anxiety at the moment the admin wants to disengage; wrong copy for a scheduled start actively undermines trust.
- **Behavioural consequence:** admins navigate to Your Programs to check, or re-open the drawer.
- **Recommendation:** start-mode-aware copy (copy row 2), and Track Progress opens `/programs/:id/overview` of the enrolled instance, where the existing toast "{n} enrolled in this program" confirms it. That page is the Confirm stage.

### F5. Your Programs is the confirm surface, but its 5Mins version is not in any phase
- **Job context:** manage what was enrolled.
- **Job stage:** Confirm, then ongoing.
- **Observed friction:** Blocker 8 proposes the badge and swapping Edit/Delete for Duplicate on the overview, but no phase or AC delivers it. The table row menu (`des374-01`) also has Edit and Delete. Overview Preview uses `toWorkspaceProgram()`, which drops activities, and the Courses tab lists courses only, so the admin cannot see the activities they bought.
- **Forces explanation:** anxiety ("is this the same thing I picked?").
- **Behavioural consequence:** the admin's first look at the enrolled program contradicts the program page.
- **Recommendation:** add to Phase 5: 5Mins badge on the row; row and header menus show Duplicate Program and Remove from Your Programs (or unenrol) instead of Edit/Delete; the overview Courses tab lists activity rows read-only; hide Preview for programs with activities, or accept and note it.

### F6. "Pass score" for a program has no definition, so the certificate rule cannot be explained
- **Job context:** know what learners must do to earn the certificate, because that is what the admin reports on.
- **Job stage:** Decide (program page) and Act (builder Settings).
- **Observed friction:** AC 9 offers "completion or pass score, using the course pass score logic". Course pass score applies inside one course. Across a program it could mean each activity, an average, or each course.
- **Forces explanation:** anxiety about compliance evidence.
- **Behavioural consequence:** admins cannot answer "what does the certificate prove?", the core of the upsell.
- **Recommendation:** pick one rule and state it in one sentence on both surfaces. Simplest: completion = every course and activity complete; pass score = every course complete and each graded activity at or above the score (default 80). Add it to Phase 1 data and AC 9.

### F7. Outcomes can drift from steps, and copies carry outcomes nobody can see or edit
- **Job context:** trust that each outcome is backed by the listed courses and activities.
- **Job stage:** Decide.
- **Observed friction:** `outcomes[].stepIds[]` allows a step under two outcomes or none. Duplicate copies outcomes, but outcomes are not editable and not shown for copies; removing a step or adding an activity in a copy leaves the mapping stale.
- **Forces explanation:** low today, high later; a hidden data trap.
- **Behavioural consequence:** none in the demo; a misleading page once outcomes are shown for copies.
- **Recommendation:** Phase 1 unit test: every step of a seed program belongs to exactly one outcome. State in the PRD that copies do not show outcomes in this prototype; drop step ids from outcomes when a step is removed.

### F8. The program page sells the outcome but hides the cost in time
- **Job context:** judge whether the team can fit this in.
- **Job stage:** Decide.
- **Observed friction:** planned page has video, outcomes and certificate, but no total duration or counts. Today's overview already shows "6 courses · 183 mins" (`des374-02`).
- **Forces explanation:** anxiety ("how much of their time is this?").
- **Behavioural consequence:** admins open each course to add up the time, or postpone.
- **Recommendation:** reuse the overview meta line under the title: "{n} courses · {n} activities · {duration} · Certificate". Show a count on each closed outcome row ("3 courses, 1 activity").

### F9. The hub's Orient tools are half-specified
- **Job context:** find a program that fits the team.
- **Job stage:** Orient.
- **Observed friction:** does Search return programs as well as courses? Where does View All go? What does the Programs row show when there are none, or none match? What earns `Badge type="new"`?
- **Forces explanation:** low pull loss, but each gap becomes an improvised decision during build.
- **Recommendation:** Search covers programs and courses; View All opens a programs list (reuse `Table`, `.hub-` page); empty row uses `EmptyState`; "New" = added in the last 30 days.

### F10. Duplicate creates a draft silently
- **Job context:** make a version they can change, without losing track of it.
- **Job stage:** Act, then Confirm.
- **Observed friction:** `duplicateProgram()` saves at once; the builder opens in "Edit program" with "Update Program". The admin is not told a draft already exists, so leaving looks like cancelling.
- **Forces explanation:** anxiety and error (orphan "(Copy)" drafts).
- **Recommendation:** keep save-at-once, and show the toast in copy row 4 on arrival in the builder. That turns a risk into a reassurance at no build cost.

### F11. Activity editors are large; the add path must stay small
- **Job context:** add one check-in between courses.
- **Job stage:** Act.
- **Observed friction:** plan is sound (own `SideDrawer`, `listbox.md` menu with three items). Risk is scope: `AssessmentModal` titles say "Add assessment".
- **Recommendation:** use "activity" on the program page and builder rows; leave editor titles alone in this prototype rather than adding a prop.

### F12. Smaller points
- Overview breadcrumb and builder Settings heading (copy rows 6, 7).
- Intro video: no autoplay, captions or a one-line text summary beside it (WCAG 1.2.2).
- Learning Records already has a "5Mins Courses" item; renaming the Content stub to "5Mins Content Hub" removes the collision. Good.

## 9. Validation

| Job | UI elements that serve it | Mapping correct? |
|---|---|---|
| Find a program | Sidebar item, hub Programs row, search, View All | Yes, once F9 is specified |
| Judge fit | Intro video, outcomes with courses and activities, meta line, certificate line | Partly: needs time (F8) and the certificate rule (F6) |
| Choose enrol or adapt | Enrol People, Duplicate Program, locked note | Partly: note lacks the trade-off (F2), lock removes deadlines (F1) |
| Enrol | Enrol People drawer | Yes |
| Know it went out | Success modal, overview in Your Programs | No: wrong copy, undefined landing (F4, F5) |
| Adapt | Builder with activity rows, editor drawer, add menu, certificate setting | Yes, if Phase 6 is split |
| Know the copy is safe | Toast, draft row in Your Programs | Partly (F10) |

**Does this flow help the admin feel confident enough to make progress?** Not yet. The program page builds pull well, but the admin cannot set deadlines without copying, is not told what copying costs, and is not shown clearly that the enrolment landed. Fix F1-F4 and the answer is yes.

## 10. Scores

| Screen or flow | Score | Summary |
|---|---|---|
| Sidebar entry (step 1) | 8/10 | Clear order and naming; removes a disabled stub |
| 5Mins Content Hub (step 2) | 6/10 | Right order for the upsell; search scope, View All and empty states undefined; card and carousel blocked on Figma |
| Program page (step 3) | 6/10 | Strong outcome-first idea; missing time cost, certificate meaning and "already yours" state |
| Enrol (steps 4-5) | 5/10 | Good reuse; Confirm copy wrong when scheduled and landing undefined |
| Duplicate and adapt (steps 6-7) | 6/10 | Sound reuse of editors; silent draft and an oversized phase |
| Your Programs with a 5Mins program | 4/10 | The confirm and management surface is not in any phase |
| Plan overall | 6/10 | Buildable after the fixes below; blockers need resolving before phases 3-4 |

## 11. Executive summary

The plan gives admins a real reason to buy: a shop window where programs lead, and a page that sells what learners will be able to do. The weak points are all at the commitment end. A locked 5Mins program also locks the admin's deadlines, which in compliance-heavy sectors will push almost everyone into Duplicate and undo the "always current" promise. The locked note does not say what a copy gives up, the program page does not say when a program is already in Your Programs, and the enrol confirmation can say "live" when it is scheduled and lands nowhere defined. Your Programs, where the admin confirms and manages a 5Mins program, has no phase. Fixing these is mostly copy and plan wording, plus one scoped decision on schedule controls.

## 12. Recommendations, easiest first

1. **Rewrite the locked note** (copy row 1). Job: choose enrol or adapt. Screen: program page. Plan change: replace the proposed note in "Proposed copy".
2. **Duplicate toast names the draft** (copy row 4). Job: adapt safely. Screen: builder on arrival. Plan change: Phase 6 toast text; journey step 6.
3. **Start-mode-aware success copy and a defined landing** (F4). Job: know it went out. Screen: `LaunchSuccessModal`, overview. Plan change: Phase 5 adds "Track Progress opens `/programs/:id/overview` of the enrolled instance"; modal copy per copy row 2.
4. **Meta line and outcome counts** (F8). Job: judge fit. Screen: program page. Plan change: Phase 4 lists the meta line and per-outcome counts; AC 4 adds "shows total duration and counts".
5. **Define the program certificate rule in one sentence** (F6). Job: know what the certificate proves. Screens: program page, builder Settings. Plan change: Phase 1 data comment and AC 9 state the rule; heading "Program completion".
6. **Specify hub Orient behaviour** (F9). Job: find a program. Screen: hub. Plan change: Phase 3 adds search scope, View All route, empty state and the "New" rule.
7. **"Already in Your Programs" state, one instance per tenant** (F3). Job: avoid enrolling twice. Screens: hub card, program page. Plan change: Phase 5 adds the state and states that Enrol People targets the existing instance.
8. **Put Your Programs for 5Mins programs into a phase** (F5). Job: confirm and manage. Screens: `des374-01`, `des374-02`. Plan change: Phase 5 adds badge on the row, row and header menus (Duplicate Program instead of Edit/Delete; decide remove/unenrol wording), activity rows on the overview Courses tab, Preview behaviour. New AC 10.
9. **Outcome mapping rule** (F7). Job: trust the outcomes. Plan change: Phase 1 unit test "every step in exactly one outcome"; PRD states copies don't show outcomes.
10. **Lock content, not schedule** (F1). Job: enrol with a deadline. Screens: builder Courses tab for a 5Mins program, overview. Plan change: a decision in "Decisions taken", AC 6 reworded to "no content edit controls; release and due dates stay editable", and a Phase 5 or 6 item reusing the builder Courses tab with reorder, remove and add hidden. Needs Bruno's call; if deferred, write it into Out of scope and the locked note.
11. **Split Phase 6 and reorder around blockers** (plan check). See section 13.

## 13. Plan check

**Journey coverage**

| Step | Phase | Gap |
|---|---|---|
| 1 Trigger | 2 | None |
| 2 Orient | 3 | Search scope, View All, empty state (F9); blocked by Blockers 1-3 |
| 3 Decide | 4 | Meta line, certificate sentence, already-enrolled state (F3, F6, F8); blocked by Blockers 4-5 |
| 4 Act (enrol) | 5 | None |
| 5 Confirm (enrol) | 5 | Landing and copy undefined (F4); Your Programs 5Mins row and overview not delivered (F5) |
| 6 Act (adapt) | 6 | None, but phase too large |
| 7 Confirm (adapt) | 6 | Toast wording (F10) |

Phases serving no step: none. Phase 1 (data) and Phase 7 (review) serve all steps.

**Acceptance criteria**

| AC | Step | Phase | Can the plan meet it? |
|---|---|---|---|
| 1 Sidebar | 1 | 2 | Yes |
| 2 Hub rebuild | 2 | 3 | Only after Figma for Carousel, Functions and skill cards (Blockers 1, 3) |
| 3 Programs section | 2 | 3 | Only after the program card Figma (Blocker 2) |
| 4 Outcomes page | 3 | 4 | Only after outcome row and video decisions (Blockers 4, 5). Wording: drawer has no Cancel |
| 5 Enrol | 4, 5 | 5 | Yes; add the landing and copy (F4) |
| 6 No edit controls | 3 | 4 | Yes as written, but it removes deadlines (F1); reword |
| 7 Duplicate keeps steps | 6 | 1, 6 | Yes |
| 8 Edit and add activities | 6 | 6 | Yes |
| 9 Certificate rule | 3, 6 | 1, 6 | Not testable until "pass score" is defined (F6) |
| Missing | 5 | 5 | No AC for the 5Mins row and overview in Your Programs (F5); add AC 10 |

**Confirm stage**
- Enrol branch ends on a modal whose copy can be wrong and whose next step is undefined. It reaches Confirm only after F4.
- Adapt branch ends at a builder toast; acceptable once the toast names the draft (F10).

**Blockers and order**
- The blockers are real. Blockers 1-5 all need Figma links or a Bruno decision and sit under Phases 3 and 4. Request them before Phase 2 starts (a "Phase 0: links and decisions", including F1 and F6), or the build stalls mid-way.
- Blocker 6 (own `SideDrawer` for editors) and Blocker 7 (activity naming) are sound recommendations; Blocker 7 still needs Bruno's confirmation that "exercise" means multiple choice, since in code "Exercise" is a file upload.
- Blocker 9 (Enrol vs assign): keep "Enrol People"; production subtitle change can follow.
- Order: Phase 4 (program page) can be built and verified by direct URL before Phase 3's cards exist. If the card Figma is late, swap 3 and 4.
- Split Phase 6 so each part is verifiable as it lands: 6a duplicate opens the builder with read-only activity rows and the toast; 6b edit an activity in the builder's `SideDrawer`; 6c Add Activity menu between courses; 6d certificate rule in Settings.

**Verdict: Ready after plan fixes.** Fixes: add Phase 0 for Figma links and the two decisions (lock content not schedule; program pass score rule); add the 5Mins row and overview to Phase 5 with a new AC 10; define the enrol landing and start-mode copy; specify hub search, View All and empty state; rewrite the locked note and duplicate toast; add the meta line; split Phase 6.
