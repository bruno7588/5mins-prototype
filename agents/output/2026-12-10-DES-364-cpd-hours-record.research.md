# DES-364 research: CPD hours on courses and a learner CPD record

Supporting research for `2026-12-10-DES-364-cpd-hours-record.md`. Collected on 10 December 2026.

---

## 1. Internal research (prototype code and design system)

### Surfaces the ticket touches

| Surface (ticket name) | Route | File / component | What is there today |
|---|---|---|---|
| Course settings (admin) | `/your-courses/course`, Settings tab | `src/pages/your-courses/components/CourseSettings/CourseSettings.tsx` (`CourseSettings`), tab list `TABS` in `src/pages/your-courses/CourseDetails.tsx` line 157 | Four sections (Data privacy, Course organisation, Course completion, Video playback). Each setting is a card with a `Checkbox` (production pattern), title, description and an optional `Collapse` expand. "Expiry date" (DES-366) is the nearest model: Checkbox, then `InputInteger` + `Dropdown`, inline error "Enter a whole number from 1 to 240", the page-level Update Settings button disabled while invalid, a toast on save ("Completion validity set to 3 years"). One Update Settings button for the page. Settings History deep-links to the Audit Log. |
| Course rules store | none | `src/data/courseValidity.ts` (`CourseCompletionRule`, `getCourseRule`, `setCourseRule`, `useCourseRules`) | Per-course rule keyed by course title: `validityMonths`, `certificate`. Learning Records, Course Progress and the certificate read it. The natural home for `cpdHours`. |
| Course page (learner web) | `/courses/:id` | `src/pages/courses/ProgramCourseDetails.tsx` | Meta row (`.pcd-meta__item`): "{n} lessons" (PlayCircle), duration (Clock, `course.durationLabel`), status Badge. Helper row (`.pcd-helper`): "Earn {n} jewels", "Certificate of completion", "Pass score {n}%". Course duration comes from `durationMinutes` in `mockCourse.ts` (minutes only). |
| Course page (mobile app) | `/mobile` | `src/pages/mobile/CourseScreen.tsx` | `.m-course__meta`: lessons and duration; a "Certificate of completion" row with Get Certificate. |
| Certificate (web + app) | modal on the course page; `CertificateScreen` in the app | `src/pages/courses/components/CourseCertificate/CourseCertificate.tsx` (`CourseCertificate`, `FittedCourseCertificate`, `Field`), `src/pages/mobile/CertificateScreen.tsx` | Footer `dl.ccert__fields`: Date of completion, Expiry date (when set), Certificate ID. Footer logos (`.ccert__logos`): ISO, IAF and **CPD Certification Service** (`@/assets/certificate/cpd.svg`) on every certificate, then "Powered by 5Mins". Paper: raw palette tokens, same in light and dark. |
| Learning Records (admin) | `/learning-records` | `src/pages/learning-records/LearningRecords.tsx` (`courseColumns`, line 505 onward; `downloadCurrentView`) | Columns: User, Team, Region, Course, Category, Enrolment history, Start date, Due date, Completion date, Expiry date, Days late, Duration, Progress, Status, certificate action. Rows have `status: 'Completed'` and `passed?: false` (completed but below the pass score: no certificate, DEV-5171). Download Report is a `useDownload` toast in the prototype. |
| External training approved list (admin) | `/learning-records/external?tab=approved-list` | `src/pages/account/components/ExternalTraining/ExternalTraining.tsx` (table), `CourseDrawer.tsx` (Add / Edit course, `SideDrawer` 720px) | Courses table: Course, Providers, Duration (`durationLabel`), Valid for (`retrainingLabel`: "Valid for 12 months" / "No expiry"), Records. Drawer: Course name, Providers, Duration (`InputInteger` + unit `Dropdown`), Valid for (`Radio` "No expiry" / "Valid for [n] months"). Only full admins (`isFullAdmin`, DES-336 D21). |
| External training data | none | `src/data/externalTraining.ts` | `DurationUnit = 'minutes' \| 'hours' \| 'days'`, `ExternalResult = 'Passed' \| 'Not Passed'`. `ExternalCourse { duration: { value, unit }, retrainingMonths, ... }`. `ExternalRecord { completionDate, retrainingDueDate (stored, D9), result, source: 'manual' \| 'ai' \| 'csv' }`. Records store their due date, but not a duration: `recordDurationLabel` reads the course live. Seed durations: days (c1, c4, c5, c6, c8), hours (c2, c3, c9), minutes (c7, 90 min). |
| My Progress (learner web) | `/my-learning` (`/my-progress` redirects via `MyLearningRedirect` in `src/App.tsx`) | `src/pages/user-profile/UserProfile.tsx` (`TABS` line 78), `src/pages/user-profile/components/ExternalTrainingTab/ExternalTrainingTab.tsx` | The ticket's "My Progress" is called **My Learning** in the prototype (DES-369). Tabs: Engagement, Skills, Course Progress, External Training. A tenant can hide a panel (`panel`). The same component is the admin People profile (`/people/:id`) and the manager view (`/my-team/people/:id`); `isOwn` marks the learner's own page. Course Progress uses a `ContentSwitcher` (All Courses / Compliance Only) inside the tab. There is no Certificates tab. |
| My Progress (mobile app) | `/mobile` | `src/pages/mobile/MyLearningScreen.tsx`, `ExternalTrainingScreen.tsx` | Same four tabs; tabs scroll sideways (`width: max-content`). Lists are cards (`.m-xt-card`) with a `BottomSheet` for details. |
| Account & Settings (admin) | `/account` | `src/pages/account/Account.tsx` (`TABS`) | Tabs: Layout, Audit Log, Skill Lessons Visibility, Instructor Visibility, Skill Map, Skill Name, Categories, Authentication, Hugo AI, Content Access. Only Layout and Audit Log are built. **No tab holds learning or certificate settings.** |

### Design system components to use

| Need | Component | Doc | Note |
|---|---|---|---|
| Award CPD setting on a course | Setting card with `Checkbox` + `Collapse` | `selection-controls.md`, `collapse.md` | Course settings use Checkbox cards, not Toggles (the demo's Toggle does not match the page) |
| CPD hours field | `InputInteger` | `input.md` | **Gap:** `InputInteger` strips every non-digit (`handleType`), so it cannot take 1.5 or 0.25. The doc says it is for "small whole-number settings". No DS component takes a decimal number |
| CPD year start month | `Dropdown` | `dropdown.md` | 12 options |
| Approved list column and drawer | `Table`, `SideDrawer` (720px), `Checkbox`, `Collapse`, `Alert type="Callout"` | `table.md`, `overlays.md` | Matches DES-336 phase 1.5 |
| Learning Records column | `Table` | `table.md` | Column only; no new cell type |
| CPD tab on My Learning | `Tabs` (existing row) | `chips-switcher-tabs.md` | Tab label "CPD" |
| This / previous CPD year | `Chip` | `chips-switcher-tabs.md` | "A second level inside a tabbed page is chips only". Course Progress uses a ContentSwitcher, which breaks this rule; do not copy it |
| Total CPD hours | `StatTile` | `summary-stat.md` | Has a Mobile variant |
| List of what counts | `Table` (web), `.m-xt-card` cards (app) | `table.md`, `mobile.md` | Dates use the DS two-line `.tbl-date` cell |
| Empty CPD year | `EmptyState` (`device="mobile"` in the app) | `empty-state.md` | 72px Library illustration, no border or fill |
| Download CPD Record | `Button` with `ImportCurve` or `DocumentDownload` icon, `useDownload` | `buttons.md` | Both icons exist in iconsax-react |
| CPD hours on the certificate | `Field` in `CourseCertificate` | `program-certificate.md` (programs only) | No doc covers the course certificate; it follows Figma 17637:93334 |
| CPD record PDF | none | none | **Gap:** no DS doc or Figma layout for a generated PDF document |

Icons that exist (checked in `node_modules/iconsax-react`): `Medal`, `MedalStar`, `Award`, `Timer1`, `Clock`, `DocumentDownload`, `ReceiptText`, `Teacher`.

### Copy rules that apply (5mins-copy-review)

- CPD stays uppercase (word list section 2). "Complete", never "finish". "Learner", not "user".
- Title Case for buttons ("Download CPD Record", "Update Settings"), nav items and tabs ("CPD"). Sentence case for everything else, also chips ("This CPD year").
- STE100: one idea per sentence, active voice, condition first, no repetition of what the screen shows.
- Existing parallel wording: "No expiry" in the approved list, so "No CPD" for a course with CPD off.

---

## 2. Regulatory context (verified)

| Fact | Source |
|---|---|
| The SRA replaced the 16-hour CPD rule for solicitors in England and Wales with its continuing competence approach in November 2016. Solicitors make a declaration when they renew their practising certificate | [SRA: implementation of continuing competence](https://www.sra.org.uk/sra/research-publications/continuing-competence/), [Law Gazette: annual declaration replaces CPD hours](https://www.lawgazette.co.uk/law/annual-declaration-replaces-cpd-hours-/5041355.article) |
| The SRA practising year runs from 1 November to 31 October | [SRA continuing competence FAQs](https://www.sra.org.uk/solicitors/resources/continuing-competence/continuing-competence-faqs) |
| The SRA expects an up-to-date record of learning; its template is optional | [SRA: record and evaluate](https://www.sra.org.uk/solicitors/resources/continuing-competence/record-evaluate), [SRA development record template](https://www.sra.org.uk/globalassets/documents/solicitors/cpd/development-record.doc) |
| Scotland differs: the Law Society of Scotland still sets 20 hours a year, 15 of them verifiable | [Law Society of Scotland CPD requirements](https://Lawscot.org.uk/media/obbpou13/cpd-requirements.pdf) |
| CPD points, units and credits usually equal CPD hours 1:1 | [CPD Certification Service: points, units, credits](https://www.cpduk.co.uk/news/cpd-points-units-credits) |
| The CPD Certification Service does not assign hours to courses it certifies | [EcoVadis support, quoting the CPD Certification Service](https://support.ecovadis.com/hc/en-us/articles/30836712171538-Does-CPD-assign-or-provide-credits-for-completion-of-courses-certified-by-CPD) |

So for Winn Group in England and Wales, CPD hours are evidence for the declaration, not a count the regulator checks. The CPD year default of January suits most firms; the SRA year starts in November.

---

## 3. Prior art

### Sana Labs

| What it does | Verdict | Link |
|---|---|---|
| Certificates have a title, description, certificate authority and validity period; three templates; learners download from My library. No CPD, credit or hours field, and no learner transcript in the help article | Nothing to adopt for CPD. Gap confirms CPD is a differentiator for 5Mins in regulated sectors | [Sana: Certificates](https://help.sana.ai/en/articles/79376-certificates) |
| Third parties (TRUE) issue certificates from Sana completion events | Reject: not native | [TRUE Sana integration](https://www.trueoriginal.com/integrations/sana-certificate-integration) |

### LMS prior art: credits on a course, totals and transcripts

| Source | What it does | Verdict | Link |
|---|---|---|---|
| Docebo | Admin sets "Credits (CEUs)" per course (Advanced Settings > Score & Credits). My Transcript can focus on "Continuous education" with a total credits banner. External training import has an optional CEU field. Certificates read CEUs from the course at issue time. Community reports external training does not reach the learner transcript | Adopt per-course setting and total banner. Adopt the "read at issue time" rule (hours fixed). Do better: courses and external training in one total | [Docebo help 22103785651986](https://help.docebo.com/hc/en-us/articles/22103785651986), [Docebo community: CEU program](https://community.docebo.com/product-q-a-7/continued-education-program-ceus-11936), [Docebo community: external training in transcript](https://community.docebo.com/product-tips-tricks-3/is-there-a-way-to-have-internal-training-combined-with-external-my-added-learning-in-a-single-report-14917) |
| Absorb | Credits set in Course > Completion settings. User Transcript shows total credits at the top and credits per course; the mobile app lists completed courses with credits. Absorb declined to combine course and external credits in one total | Adopt total at the top and per-item hours. Reject separate totals | [Absorb: User Transcript](https://support.absorblms.com/hc/en-us/articles/11978971507603-The-User-Transcript), [Absorb: transcript in the app](https://support.absorblms.com/hc/en-us/articles/41537090822291-Learner-Transcript-in-the-Absorb-Learn-Mobile-App), [Absorb idea LMS-I-1118](https://ideas.absorblms.com/ideas/LMS-I-1118) |
| Cornerstone | CME credits from eeds flow into the transcript, but Cornerstone does not total them; clients export to Excel. Period reports needed custom work | Confirms the gap: a period total is the job | [Cornerstone eeds integration](https://help.csod.com/help/csod_0/Content/Integrations/Learning/eeds_Integration.htm) |
| Workday Learning | Transcript does not show CE hours (University of Virginia guide). External professional development is often kept outside Workday (UPenn) | Confirms the gap | [UVA Workday Learning essentials](https://hr.virginia.edu/career-development/workday-learning-essentials/workday-learning-employee-essentials), [UPenn Workday](https://workday.upenn.edu/node/45) |
| Dayforce Learning | A CPD view with a summary, a list (activity type, credits, completion date), learner-added external activities and an Excel export | Adopt summary over list. Reject learner-added activity (out of scope). Reject Excel for learners: a PDF is evidence | [Dayforce: track your CPD](https://help.dayforce.com/r/documents/Dayforce-Learning-Guide/Track-Your-Continuing-Professional-Development) |
| TalentLMS | No CPD or credit field found in the help centre; certificates are HTML templates | Nothing found | [TalentLMS certifications](https://www.talentlms.com/blog/talentlms-certifications-lms-feature/) |
| Kallidus Learn | Has an article on learners adding CPD done outside the platform | Could not read (403). Note only | [Kallidus article](https://kallidus.zendesk.com/hc/en-us/articles/20373261695633-Learn-How-Users-add-CPD-achieved-outside-of-Learn) |
| Cademy, LearnUpon | CPD points or hours set per course, separate from the certificate; learning credits awarded on completion | Adopt: CPD is its own setting, not part of the certificate setting | [Cademy: CPD points and hours](https://cademy.io/blog/cpd-points-hours-for-courses), [LearnUpon: learning credits](https://support.learnupon.com/hc/en-us/articles/360011458117) |

### Mobbin

| App | What it does | Verdict | Link |
|---|---|---|---|
| Turo, Earnings | "$0 earned in 2026" headline, year select, Download CSV, note that figures should not be used for tax filing | Adopt the headline total for the selected year and a plain note about what the figure is | [Screen](https://mobbin.com/screens/845b8b62-ce4f-4cf4-9a4b-4047a3117eeb) |
| Fiverr, Statement of earnings | A card: "download a statement summarizing your yearly earnings" | Adopt one action for one period | [Screen](https://mobbin.com/screens/4aaf7cff-29f8-4c7a-af94-6801cee8cb12) |
| PayPal, Statements | Year group with Download all, then a row per month | Reject: one record per CPD year is enough | [Screen](https://mobbin.com/screens/64c0ed49-09e6-4881-a421-04f12f85a542) |
| Gusto, Reports | Year view, table with grand totals, Download menu (CSV, PDF, Excel) | Adopt total that matches the rows. Reject a format menu | [Screen](https://mobbin.com/screens/1bf4cc38-732e-4473-8bd2-9f39da6c9c34) |
| Amplitude, Year in review | Year select, KPI tiles, list | Adopt tile plus list. Reject celebratory tone | [Screen](https://mobbin.com/screens/e29b3284-4b22-43f9-9bdc-6bbc8b197db7) |
| Fitbit (iOS), Steps | "This year" with prev/next, total sentence, then a list | Adopt "This year" wording and the date range under the total | [Screen](https://mobbin.com/screens/757c0c7f-1a02-4d8f-821c-6831f9b5d205) |
| The Outsiders, Gentler Streak (iOS) | Segmented Week / Month / Year, then "Summary" with the date range ("Jan 1 - Dec 14") | Adopt the date range next to the total. Reject the segmented control: DS says chips inside a tab | [The Outsiders](https://mobbin.com/screens/5f945b6c-9fde-4063-82b6-cf96c8da36a4), [Gentler Streak](https://mobbin.com/screens/0770467c-efce-4c31-8522-c651e6037af6) |
| Maze, Lyssna, Sentry, settings forms | A number field with a unit word and helper text under it ("15 minutes", "Avoid back to back sessions...") | Adopt the unit and helper under the field | [Maze](https://mobbin.com/screens/98306503-0e9a-4e4c-80c5-d56ab0ffd8b8), [Lyssna](https://mobbin.com/screens/271e4e87-c20f-4738-bbf4-e856baa3ca6e), [Sentry](https://mobbin.com/screens/7303ee16-6bfa-4578-a603-f9222dab19c6) |
| HoneyBook, Zoom scheduler | A checkbox or toggle that reveals the dependent fields | Adopt; matches the Course settings Checkbox + Collapse | [HoneyBook](https://mobbin.com/screens/aeb402c2-c9ae-4d4a-b65c-6b45c3c35656), [Zoom](https://mobbin.com/screens/dfc7136d-ba65-4743-9455-ca8283a847ac) |
| Workable, time-off policy | "Renewal cycle: Yearly" and a renewal date choice | Adopt: one tenant setting for when the year starts | [Screen](https://mobbin.com/screens/c45ca062-191a-4c41-b692-7fbec142188a) |

No Mobbin result showed a decimal hours stepper; the screens use whole numbers with a unit word.

### Build For Mars

| Source | Lesson | Verdict | Link |
|---|---|---|---|
| The Labour Illusion (glossary) | People trust a result more when they see the work behind it | Adopt: the list under the total is the proof. The PDF repeats the list, with a generated date | [The Labour Illusion](https://builtformars.com/ux-glossary/the-labour-illusion) |
| A smarter empty state (Structured) | Explain what will appear; add more only when the user has a reason | Adopt: say what counts. No call to action, because learners cannot add CPD | [A smarter empty state](https://builtformars.com/ux-bites/a-smarter-empty-state) |
| Playful empty states (Superlist) | Hand-drawn scribbles instead of grey placeholders | Reject: 5Mins uses Library illustrations; the audience is regulated | [Playful empty states](https://builtformars.com/ux-bites/playful-empty-states) |
| BFM analysis (synthesis) | Make the PDF match the screen line for line; date-stamp it; label the period on the total, not only on the switcher | Adopt all three | (synthesis of the items above) |

Build For Mars has no item on CPD, transcripts, PDF exports or changed hours. The analysis tool said so.
