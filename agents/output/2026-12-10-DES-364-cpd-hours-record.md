# DES-364: CPD hours on courses and a learner CPD record

Status: In Design Phase · Customer: Winn Group · Related: DEV-4740 (approved list), DEV-5139 (External Trainings page), DEV-5142 (learner External Trainings tab) · Reference: [CPD Hours Demo](https://claude.ai/artifact/7NBbCPvR6ErFT3LWTJp6Jf) · Supporting research: `2026-12-10-DES-364-cpd-hours-record.research.md`

---

## 1. Context

### The problem

Winn Group's solicitors keep a record of their learning for the yearly renewal of their practising certificate. Their old platform, Flick, printed CPD points on each certificate. 5Mins has no CPD figure and no CPD record, so solicitors rebuild their evidence by hand each year.

In England and Wales, the SRA removed the 16-hour CPD rule in November 2016. Solicitors now make a declaration at renewal, and the SRA expects a record of learning ([SRA](https://www.sra.org.uk/sra/research-publications/continuing-competence/), [Law Gazette](https://www.lawgazette.co.uk/law/annual-declaration-replaces-cpd-hours-/5041355.article)). So CPD hours are evidence, not a count that the regulator checks. 5Mins must give a record that is correct and must not claim more than is true.

**Table stakes:** CPD or credit values per course, and a total on a learner transcript (Docebo, Absorb, Dayforce). **Novel:** one total for courses and external training together. Absorb declined to combine the two, and Docebo learners cannot see external training on the transcript (Research).

### What the code does today

| Area | File / component | Today |
|---|---|---|
| Course settings | `src/pages/your-courses/components/CourseSettings/CourseSettings.tsx` (`CourseSettings`) | Setting cards with a `Checkbox`, a description and a `Collapse` expand. "Expiry date" (DES-366) is the model: field, inline error, Update Settings disabled while invalid, a toast on save. No CPD setting |
| Course rules | `src/data/courseValidity.ts` (`CourseCompletionRule`, `getCourseRule`, `setCourseRule`) | `validityMonths` and `certificate` per course title. No CPD hours |
| Course duration | `src/pages/courses/mockCourse.ts` (`durationMinutes`, `durationLabel`) | 5Mins course durations are in minutes only, for example "20 min" |
| Learner course page | `src/pages/courses/ProgramCourseDetails.tsx`, app `src/pages/mobile/CourseScreen.tsx` | Meta row: lessons, duration. Helper row (`.pcd-helper`): "Earn {n} jewels", "Certificate of completion", "Pass score {n}%" |
| Certificate | `src/pages/courses/components/CourseCertificate/CourseCertificate.tsx` (`CourseCertificate`, `Field`), app `src/pages/mobile/CertificateScreen.tsx` | Footer fields: Date of completion, Expiry date, Certificate ID. Footer logos on **every** certificate: ISO, IAF and the CPD Certification Service mark (`@/assets/certificate/cpd.svg`) |
| Learning Records | `src/pages/learning-records/LearningRecords.tsx` (`courseColumns`, `downloadCurrentView`) | 15 columns incl. Duration and Expiry date. Some rows are `Completed` with `passed: false` (below the pass score, no certificate, DEV-5171). Download Report is a toast |
| Approved list | `src/pages/account/components/ExternalTraining/ExternalTraining.tsx`, `CourseDrawer.tsx` (720px `SideDrawer`) | Table: Course, Providers, Duration, Valid for ("No expiry"), Records. Drawer: name, providers, duration (`InputInteger` + unit), Valid for (`Radio`). Full admins only |
| External training data | `src/data/externalTraining.ts` | `DurationUnit = 'minutes' \| 'hours' \| 'days'`, `ExternalResult = 'Passed' \| 'Not Passed'`. Records store `retrainingDueDate` but read the duration live from the course (`recordDurationLabel`) |
| My Progress (learner) | `/my-learning` in `src/pages/user-profile/UserProfile.tsx` (`TABS`), app `src/pages/mobile/MyLearningScreen.tsx` | The ticket's "My Progress" is **My Learning** (DES-369); `/my-progress` redirects. Tabs: Engagement, Skills, Course Progress, External Training. No Certificates tab. The same page is the admin People profile and the manager view |
| Account & Settings | `src/pages/account/Account.tsx` (`TABS`) | Ten tabs; only Layout and Audit Log are built. No tab for learning settings |
| Design system | `docs/design-system/input.md`, `chips-switcher-tabs.md`, `summary-stat.md`, `empty-state.md`, `table.md` | `InputInteger` takes whole numbers only (it strips "." as you type). Inside a tabbed page, the second level is `Chip` only. No doc for a generated PDF |

The demo is a working reference for behaviour and content, not visual design. This PRD changes four things in it: the setting is a Checkbox card (as every Course setting), the unit is "CPD hours" (not "hours CPD"), the year switch is chips (not a segmented control), and hours are fixed when earned (the demo reads them live).

### Decisions taken

| Decision | Reason |
|---|---|
| The certificate gets a "CPD hours" field as plain text, only when CPD is on. Nothing is removed from the current certificate: its logos, fields and layout stay as they are (Bruno, 2026-12-11) | Smallest change; the CPD hours read as a plain fact, like Date of completion |
| Hours are fixed when earned. A later change to a course's hours applies to new completions only | Totals and downloaded records never change without warning; matches the DEV-4740 duration rule |
| Only completions and external records saved while CPD is on earn hours. Turning CPD on does not back-fill earlier completions (changed on 2026-12-11, after the UX audit) | One rule everywhere: a completion gets the hours that are set when it is saved. A typo can never become permanent evidence on past learners' records. Cost: CPD records start empty at launch |
| When an admin turns CPD off, earned hours stay. Only new completions stop earning CPD | Evidence never disappears |
| The unit is "CPD hours" everywhere | The value comes from the duration, so "hours" is honest |
| Only Passed external training records earn CPD; Not Passed records do not | Matches 5Mins courses, where only a completion earns CPD |
| The CPD tab (My Learning) and the CPD hours column (Learning Records) show only when a course or an approved external course awards CPD | Tenants that do not use CPD never see it; no new setting |
| A completion of a 5Mins course follows the current rules: the learner reaches the pass score and gets the certificate (Bruno, 2026-12-11) | No new rule; CPD matches what learners already see |
| The CPD record downloads as a PDF (Bruno, 2026-12-11, after a CSV file was first chosen) | A fixed document is evidence a solicitor can send as it is, and it opens on a phone. LMSs and professional bodies give learners a PDF (Docebo, Absorb, ICAEW, ICE); CSV stays for admin reports |
| CPD hours use `InputInteger` with 0.25 steps; the minimum is 0.25 (Bruno, 2026-12-11) | No new component |
| The CPD year setting is a new last tab "CPD" in Account & Settings (Bruno, 2026-12-11) | Account & Settings has no learning tab today |
| The CPD year starts in January by default; the admin can change the month | Calendar year is the common expectation; the SRA year (November) is one setting away |

Rejected: live hours that follow the current setting; a back-fill of earlier completions when CPD is turned on (a wrong value would become permanent on every past record); removal of earned hours when CPD is turned off; "CPD points"; a CPD tab for every tenant; a tenant CPD on/off switch; removal of the CPD Certification Service mark or any other part of the current certificate.

### The user journey

**Job:** When a solicitor prepares for the yearly renewal of their practising certificate, they want to see and download the CPD hours they earned in that CPD year, so they can give evidence of their learning without the need to log each course by hand.

![User journey](./2026-12-10-DES-364-cpd-hours-record.journey.svg)

Editable version in Claude Design: [DES-364 user journey](https://claude.ai/artifact/V7A6N78vriK1usWzMxXJC6)

1. **Trigger** - Admin, course page, Settings tab (`/your-courses/course`): the admin wants the course to count for CPD.
2. **Orient** - Course settings, Course completion section: the admin sees the "Award CPD" card.
3. **Act** - Same card: the admin ticks Award CPD. The CPD hours field opens, filled in from the duration and rounded to the nearest quarter hour. *Branches:* the course has no duration, or rounds to 0, so the admin enters the hours; the hours are missing or invalid, so an error shows and Update Settings stays disabled.
4. **Confirm** - The admin selects Update Settings. The toast says "CPD hours set to 1.5". Only completions after the save earn the hours. The admin course header shows the CPD hours.
5. **Act** - Admin, External Training, Approved list, Edit course drawer: the admin ticks Award CPD on an approved course. *Branch:* the duration is in days, so the admin enters the hours. Records that already exist do not get the hours.
6. **Act** - Admin, Account & Settings, CPD tab (shown once the tenant uses CPD): the admin keeps January or picks another start month.
7. **Orient** - Learner, course page (web and app): "Earn 1.5 CPD hours" before completion, "1.5 CPD hours earned" after a pass. After completion, the certificate shows the CPD hours. *Branch:* the learner completes below the pass score, so the page says "Pass the course to earn CPD hours".
8. **Trigger** - Learner, My Learning, CPD tab (web and app): renewal is near.
9. **Orient** - CPD tab: the learner sees the CPD year dates, the total and each item that counts.
10. **Decide** - CPD tab: the learner picks "This CPD year" or "Previous CPD year". *Branch:* nothing counts in that year, so the empty state shows and Download CPD Record is not shown.
11. **Confirm** - The learner selects Download CPD Record. The PDF matches the screen. The toast says "CPD record downloaded".
12. **Confirm** - Admin, Learning Records: the CPD hours column shows each completion's hours; Download Report includes them.

### Acceptance criteria

The ticket has no formal ACs. Its "What to design" and "States to cover" items are the ACs, word for word.

- **AC1.** Course settings, Award CPD (admin web): a setting to turn CPD on for a course, then a CPD hours field filled in from the course duration. States: off, on with filled-in hours, on when the course has no duration (admin enters the hours), hours missing or invalid.
- **AC2.** Course page (learner web and learner mobile app): show the course's CPD hours alongside the existing lessons, duration and certificate details, only when CPD is on.
- **AC3.** Certificate (learner web and learner mobile app): add the CPD hours to the course certificate when CPD is on. Unchanged when it is off.
- **AC4.** Learning Records (admin web): a CPD hours column in the table and export.
- **AC5.** Account & Settings, CPD year (admin web): set the month the tenant's CPD year starts.
- **AC6.** My Progress, CPD record (learner web and learner mobile app): total CPD hours for the CPD year and its date range, plus the list of each course and external training that counts (name, type, completion date, hours). Learners can switch between the current and previous CPD years, and download the record for the selected year as a PDF. Needs an empty state.
- **AC7.** External Trainings, approved list (admin web): the same Award CPD setting and CPD hours on each approved course. Hours are filled in from the course duration when it is in hours or minutes; when the duration is in days, the admin enters the hours. Every record of that course that is saved while CPD is on takes its hours, however it was added (Add training, from a certificate or a CSV upload), and counts in the CPD year of its completion date, earlier records of a retaken training included. Records saved before CPD was turned on get no hours. A later change to the hours applies to new records only.
- **AC8.** CPD on and off, everywhere CPD appears.
- **AC9.** Approved course with a duration in days (no hours filled in).
- **AC10.** Empty CPD record (nothing completed in the selected CPD year).

AC7 was changed in the ticket on 2026-12-11 to match the no back-fill decision. AC6 says "as a PDF", which matches the PRD.

### Out of scope

Learner-added CPD activity (webinars, reading); CPD on the admin People profile and the manager view in My Team; CPD years older than the previous year; CPD on course cards, programs and events; CPD categories, targets or reminders; accreditation of hours; any change to the current certificate other than the added CPD hours field; a change to the External Training tab on My Learning.

---

## 2. Research

Full tables and the internal code survey are in the research file. Prior art informs; the 5Mins design system and copy rules win.

### CPD values on courses and certificates

| Source | What it does | Verdict | Link |
|---|---|---|---|
| Docebo | Per-course "Credits (CEUs)" field; certificates read the value at issue time | Adopt the per-course setting and fixed-at-issue value | [Docebo help](https://help.docebo.com/hc/en-us/articles/22103785651986), [community](https://community.docebo.com/product-q-a-7/continued-education-program-ceus-11936) |
| Absorb | Credits set in Course > Completion settings | Adopt: CPD sits with completion settings | [Absorb Credits Report](https://support.absorblms.com/hc/en-us/articles/1500004072662-The-Credits-Report) |
| Cademy, LearnUpon | CPD hours or credits per course, separate from the certificate | Adopt: Award CPD is its own setting, not part of Certificate | [Cademy](https://cademy.io/blog/cpd-points-hours-for-courses), [LearnUpon](https://support.learnupon.com/hc/en-us/articles/360011458117) |
| CPD Certification Service | 1 CPD point usually equals 1 CPD hour; the service does not assign hours to courses | Supports "CPD hours" as the unit | [CPD UK](https://www.cpduk.co.uk/news/cpd-points-units-credits), [EcoVadis support](https://support.ecovadis.com/hc/en-us/articles/30836712171538-Does-CPD-assign-or-provide-credits-for-completion-of-courses-certified-by-CPD) |
| Sana Labs | Certificates have title, description, authority and validity; no CPD or credit field; no transcript | Nothing to adopt; CPD is a gap in Sana | [Sana: Certificates](https://help.sana.ai/en/articles/79376-certificates) |
| TalentLMS | No CPD or credit field found | Nothing found | [TalentLMS certifications](https://www.talentlms.com/blog/talentlms-certifications-lms-feature/) |

### Yearly total, record and external training

| Source | What it does | Verdict | Link |
|---|---|---|---|
| Docebo | "Continuous education" transcript with a total credits banner; external training not on the learner transcript | Adopt the total. Do better: one total with external training | [community thread](https://community.docebo.com/product-tips-tricks-3/is-there-a-way-to-have-internal-training-combined-with-external-my-added-learning-in-a-single-report-14917) |
| Absorb | Total at the top of the transcript, credits per course, the same in the app. Declined to combine course and external credits | Adopt total plus per-item hours. Reject split totals | [User Transcript](https://support.absorblms.com/hc/en-us/articles/11978971507603-The-User-Transcript), [idea LMS-I-1118](https://ideas.absorblms.com/ideas/LMS-I-1118) |
| Dayforce | CPD view: summary, list with type, credits and completion date; Excel export | Adopt the summary over a list. Reject Excel for learners: a PDF is evidence | [Dayforce CPD](https://help.dayforce.com/r/documents/Dayforce-Learning-Guide/Track-Your-Continuing-Professional-Development) |
| Cornerstone, Workday | No period total for credits; clients export to Excel. Workday transcript has no CE hours | Confirms the job | [Cornerstone eeds](https://help.csod.com/help/csod_0/Content/Integrations/Learning/eeds_Integration.htm), [UVA Workday guide](https://hr.virginia.edu/career-development/workday-learning-essentials/workday-learning-employee-essentials) |
| SRA | Practising year 1 November to 31 October; a learning record is expected, the template is optional | Supports the start-month setting | [SRA FAQs](https://www.sra.org.uk/solicitors/resources/continuing-competence/continuing-competence-faqs), [record and evaluate](https://www.sra.org.uk/solicitors/resources/continuing-competence/record-evaluate) |

### Mobbin

| App | What it does | Verdict | Link |
|---|---|---|---|
| Turo | Total for the year as a headline, year select, download, a note on what the figure is | Adopt headline total and a plain note | [Screen](https://mobbin.com/screens/845b8b62-ce4f-4cf4-9a4b-4047a3117eeb) |
| Fiverr | One card: download a yearly statement | Adopt one action per period | [Screen](https://mobbin.com/screens/4aaf7cff-29f8-4c7a-af94-6801cee8cb12) |
| Gusto | Year table with grand totals; Download menu (CSV, PDF, Excel) | Adopt a total that matches the rows. Reject the format menu | [Screen](https://mobbin.com/screens/1bf4cc38-732e-4473-8bd2-9f39da6c9c34) |
| The Outsiders, Fitbit (iOS) | "This year", the date range under the total, a list below | Adopt the date range with the total. Reject the segmented control (DS: chips inside a tab) | [The Outsiders](https://mobbin.com/screens/5f945b6c-9fde-4063-82b6-cf96c8da36a4), [Fitbit](https://mobbin.com/screens/757c0c7f-1a02-4d8f-821c-6831f9b5d205) |
| Maze, HoneyBook | A checkbox reveals a number field with a unit word and helper text | Adopt; matches Course settings | [Maze](https://mobbin.com/screens/98306503-0e9a-4e4c-80c5-d56ab0ffd8b8), [HoneyBook](https://mobbin.com/screens/aeb402c2-c9ae-4d4a-b65c-6b45c3c35656) |
| Workable | "Renewal cycle: Yearly" with a start choice | Adopt one tenant setting for the year start | [Screen](https://mobbin.com/screens/c45ca062-191a-4c41-b692-7fbec142188a) |

No Mobbin screen showed a decimal hours stepper.

### Build For Mars

| Source | Lesson | Verdict | Link |
|---|---|---|---|
| The Labour Illusion | People trust a result when they see the work behind it | Adopt: the list is the proof of the total; the PDF repeats it with a generated date | [Glossary](https://builtformars.com/ux-glossary/the-labour-illusion) |
| A smarter empty state | Say what will appear; add more only when there is a reason | Adopt: say what counts; no action, because learners cannot add CPD | [UX Bite](https://builtformars.com/ux-bites/a-smarter-empty-state) |
| Playful empty states | Hand-drawn placeholders | Reject: Library illustrations, regulated audience | [UX Bite](https://builtformars.com/ux-bites/playful-empty-states) |

Build For Mars has nothing on CPD, transcripts, PDF exports or changed values.

---

## 3. Implementation

### Blockers

Bruno settled blockers 1, 2 and 4 on 2026-12-11. Blocker 3 is open: the format is PDF, but the layout does not exist yet.

1. **Quarter hours (AC1, AC7): settled.** `InputInteger` takes 0.25 steps (for example "0.25" and "1.5"). No new component. Phase 2 extends it and updates `input.md` and the Figma Integer set (`10145:10895`).
2. **Home for the CPD year (AC5): settled.** A new last tab "CPD" in Account & Settings, with one `Dropdown`. It shows to full admins only when the tenant uses CPD (`tenantUsesCpd()`).
3. **CPD record PDF layout (AC6): format settled, layout open.** The CPD record downloads as a PDF. No DS doc or Figma frame covers a generated document. *Recommendation:* a one-page A4 layout in Figma, with the certificate's paper tokens: tenant logo, learner name and email, CPD year dates, total, the same table as the screen, "Generated on Dec 11, 2026", and the "what counts" line from phase 6. In the prototype, `useDownload` and a toast stand in, as for certificates. Bruno to give the Figma link when the layout exists.
4. **What counts as a completion (AC2 to AC6): settled.** The current rules to complete a course apply: the learner reaches the pass score and gets the certificate (DEV-5171). A completion below the pass score earns no CPD hours. Each completion of a repeated course earns hours in its own CPD year.

Phase 1 still stores `cpdHours` on each completion and each external record when it is earned; the prototype reads values live today (`recordDurationLabel`, `getCourseRule`).

### Phases

| # | Change | Verifies it | ACs | Steps |
|---|---|---|---|---|
| 1 | **Data and rules.** `CourseCompletionRule.cpdHours: number \| null` in `courseValidity.ts`. `ExternalCourse.cpdHours` and `ExternalRecord.cpdHours` in `externalTraining.ts`. Hours stored on a completion or a Passed record at save time (manual, AI and CSV), from the course's hours at that moment. Turning on does not back-fill: completions and records saved before stay without hours. A change of hours touches new completions only. Turning off keeps stored hours. Fill-in rule: the duration rounded to the nearest quarter hour, never up; a result of 0 leaves the field empty. Helper `cpdYear(date, startMonth)` and `tenantUsesCpd()` (any course or approved course awards CPD, or any stored hours). Hours show as 0.25, 0.5, 1, 1.5 (no trailing zeros); "1 CPD hour", else "CPD hours" | Unit tests in `src/data/*.test.ts`: no back-fill on turn-on, an external record added later with an old completion date gets hours, fixed hours after a change, rounding (7 min gives empty, 8 min gives 0.25, 20 min gives 0.25, 45 min gives 0.75), Not Passed gets none, CPD year boundaries for January and November starts | AC7, AC8 | 4, 5 |
| 2 | **Course settings, Award CPD.** New card in Course completion, after Expiry date: `Checkbox`, title "Award CPD", description "Learners earn CPD hours when they complete this course with the pass score. Only completions after you save earn CPD hours." `Collapse` opens the CPD hours field (`InputInteger` with 0.25 steps, suffix "hours"; update `input.md` and the Figma Integer set `10145:10895` to match). Filled-in helper: "We filled this in from the course duration (45 min). You can change it." No duration, or under 8 minutes: empty field, helper "Enter the CPD hours for this course." Invalid: "Enter a number of 0.25 or more, in steps of 0.25." and Update Settings disabled (as `validityInvalid`). Saved hours: helper "A change applies to new completions only." Toasts: "CPD hours set to 0.75", "CPD turned off". The admin course header (`CourseDetails.tsx`, meta row) shows "0.75 CPD hours" when CPD is on | Every AC1 state reachable on one course; the header shows the hours after save; Settings History logs the change | AC1, AC8 | 1 to 4 |
| 3 | **Approved list.** `ExternalTraining.tsx` table: "CPD hours" column after Duration ("1.5" or "No CPD"). `CourseDrawer.tsx`: after Duration, `Checkbox` "Award CPD" and the same field. Hours and minutes fill in; a duration change refills the field until the admin types in it. Days: empty field, helper "The duration is in days. Enter the CPD hours." Course with records, helper under the field: "Only records you add after you save earn CPD hours." Later change: "A change applies to new records only." No Callout. Archived courses keep their records' hours | Seed c1 (3 days), c2 (6 hours), c7 (90 min) show each fill rule; Add training, AI and CSV records all get hours | AC7, AC8, AC9 | 5 |
| 4 | **Account & Settings, CPD tab.** `Dropdown` "CPD year starts in", January to December, default January. Helper "This CPD year: Jan 1, 2026 - Dec 31, 2026." Then "A change moves the CPD year for every learner. Records downloaded before the change can show other totals." The tab shows only when `tenantUsesCpd()`. Save Changes button, enabled only after a change. Toast "CPD year now starts in November" | Helper dates update with the month; My Learning CPD tab follows the saved month | AC5 | 6 |
| 5 | **Course page and certificate, web and app.** `ProgramCourseDetails.tsx` `.pcd-helper`: item with `Medal` icon, after "Certificate of completion", only when CPD is on. Three states: not complete "Earn 1.5 CPD hours"; passed "1.5 CPD hours earned" (the stored hours); completed below the pass score "Pass the course to earn CPD hours". `CourseScreen.tsx`: the same item in `.m-course__meta`. `CourseCertificate.tsx`: prop `cpdHours`, `Field` "CPD hours" (plain text, for example "1.5") after Expiry date (also in the sign-off layout). Nothing else on the certificate changes. `CertificateScreen.tsx` passes the same prop | CPD on and off on one course in both themes and in the app; all three course page states; with CPD off, the certificate is identical to today | AC2, AC3, AC8 | 7 |
| 6 | **My Learning, CPD tab (web).** New `src/pages/user-profile/components/CpdTab/CpdTab.tsx`; `TABS` gets `{ key: 'cpd', label: 'CPD' }` after External Training, only when `isOwn` and `tenantUsesCpd()`. Chips "This CPD year" and "Previous CPD year". `StatTile` label "CPD hours", value "12.5", the dates "Jan 1, 2026 - Dec 31, 2026" under it, then the "what counts" line: "A course counts after you complete it with the pass score. Your organisation sets the CPD hours for each course." Button "Download CPD Record" (secondary, `ImportCurve`). `Table`: Name, Type ("Course" or "External training", plain text), Completion date (`.tbl-date`), CPD hours; newest first. Empty: `EmptyState` with a Library illustration, title "No CPD hours in this CPD year", description "Courses and external training that award CPD show here after you pass them."; the Download button does not show. External Training tab unchanged | Both years, the empty year, and a tenant with no CPD (no tab) | AC6, AC8, AC10 | 8 to 10 |
| 7 | **My Learning, CPD tab (app).** `MyLearningScreen.tsx` `TABS` gets "CPD" (tabs scroll). Same chips, `StatTile` Mobile variant, one `.m-xt-card` per item (name, type, completion date, CPD hours), `EmptyState device="mobile"`, Download CPD Record as a full-width button under the total | 375px frame, dark only, no truncation of "Previous CPD year"; the CPD tab scrolls into view when selected | AC6, AC10 | 8 to 11 |
| 8 | **CPD record PDF.** Layout from blocker 3. Same rows, total and dates as the screen, plus the generated date and the "what counts" line. File name `CPD_record_2026-01-01_to_2026-12-31.pdf` (the CPD year dates). In the prototype, `useDownload` and a toast stand in. Toast "CPD record downloaded" | The PDF rows and total equal the screen for both years | AC6 | 11 |
| 9 | **Learning Records.** `courseColumns` gets "CPD hours" after Duration, only when `tenantUsesCpd()`. A cell shows the stored hours, or "-" when the completion has no CPD hours. Download Report adds the same column | Column absent for a tenant with no CPD; CSV header and values match the table | AC4, AC8 | 12 |

### Risks to watch during build

- **Year boundaries move.** A new start month moves items between years, so an older PDF can differ from the screen. The helper text says so; the PDF carries its generated date.
- **Two hour values on one course.** After a change, the course page shows new hours to new learners and earned hours to past learners. Never mix them on one screen.
- **Edits to an external record.** Not Passed to Passed gets the course's current hours. A change of course gets the new course's hours. A date change can move a record into another CPD year.
- **Chips, not ContentSwitcher.** The Course Progress tab uses a `ContentSwitcher`; do not copy it into the CPD tab.
- **Naming.** The ticket says "My Progress" and "External Trainings"; the prototype says "My Learning" and "External Training". Use the prototype names on screen.
- **Global CSS.** The `.cpd-` prefix is already taken by `CoursePickerDrawer` (`.cpd-row`, `.cpd-list` and others). Prefix new classes `.cpdrec-` and `.m-cpdrec-`, and grep first.
- **Certificate footer space.** The CPD hours field joins Date of completion, Expiry date and Certificate ID in the footer, and in the sign-off layout. Check that the footer still fits with all four fields, on web and in the app.

### UX audit

**Verdict: Ready after plan fixes.** Full audit: [`2026-12-10-DES-364-cpd-hours-record.ux-audit.md`](./2026-12-10-DES-364-cpd-hours-record.ux-audit.md); current screens in `2026-12-10-DES-364-ux-audit-screens/`.

| Screen or flow | Score |
|---|---|
| Course settings, Award CPD (steps 1 to 4) | 6/10 |
| Approved list drawer and column (step 5) | 8/10 |
| Account & Settings, CPD year (step 6) | 6/10 |
| Course page and certificate, web and app (step 7) | 6/10 |
| My Learning CPD tab, web and app (steps 8 to 11) | 8/10 |
| Learning Records (step 12) | 6/10 |

The main finding (severity 4): the back-fill on turn-on wrote the hours onto every earlier completion, permanently, with no count shown and no way to correct a typo. **Changes made to the plan:**

- The back-fill is removed. Only completions and records saved while CPD is on earn hours (decision change, Context).
- Rounding is to the nearest quarter hour, never up; a course under 8 minutes leaves the field empty (phases 1 and 2).
- Pass-score wording on the Award CPD description and the empty state; a "what counts" line under the total and on the PDF (phases 2, 6 and 8).
- The quarter-step error "Enter a number of 0.25 or more, in steps of 0.25." (phase 2).
- Three course page states, with a below-pass branch in the journey (phase 5, step 7).
- CPD hours in the admin course header (phase 2).
- The Account & Settings CPD tab shows only when the tenant uses CPD, with a helper about older PDFs (blocker 2, phase 4).
- "-" for a Learning Records row with no CPD (phase 9); the app CPD tab scrolls into view (phase 7).

Not taken: the impact Callout and the count in the toast (not needed without the back-fill); building Learning Records earlier (less needed without the back-fill); a check before the certificate mark is removed (the mark stays: nothing is removed from the current certificate).

### Still open

Learner-added CPD activity stays out of scope, so the record can be incomplete; learning that Winn completes before launch never counts (accept the gap, or a one-off import for that customer); a way for admins to correct wrong hours on completions already earned; the maximum CPD hours for one course (not set); jurisdiction (Scotland still counts 20 hours, so a Scottish tenant may need verifiable CPD).
