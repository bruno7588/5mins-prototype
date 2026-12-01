# DES-374 Public Programs prototype

Ticket: DES-374 "Public Programs Prototype" (In Design Phase). Date: 2026-11-30. Supporting research: `2026-11-30-DES-374-public-programs.research.md`.

## 1. Context

### The problem

Admins buy the training. Today they have nowhere to discover 5Mins programs: a program exists only as a row in their own management table, and "5Mins Courses" is a disabled stub in the sidebar. Without a shop window and a program page that sells an outcome, programs cannot drive the Essentials to Advanced upsell. Some of this is table stakes: a catalogue page with a search, rows, View All, an enrol action and a copy-to-edit action, which Docebo, LinkedIn Learning and TalentLMS all offer. Two parts are new: a program page that leads with learning outcomes and expands each one to the courses and activities behind it, and graded activities that sit between courses and feed a certificate.

### What the code does today

| Area | Today | Files |
|---|---|---|
| Sidebar | The Content group reads Programs, 5Mins Courses (disabled `.ui-disabled` stub), Your Content, Your Courses | `src/components/LeftSidebar/LeftSidebar.tsx` |
| Routes | `/programs`, `/programs/:id/overview`, `/programs/builder/:id` and learner `/programs/:id`. No catalogue route | `src/App.tsx` |
| Program list | H2 "Programs", Search and Table. The "Create Program" button is hand-rolled (`.programs-create-btn`), not the shared Button | `src/pages/programs/ProgramsAdmin.tsx` |
| Program overview | Tabs Courses / Enrolments / Settings, plus Enrol People | `src/pages/programs/ProgramAdminDetails.tsx` |
| Enrol | A 720px drawer whose CTA reads Launch Program, Schedule Program or Enrol People | `src/pages/programs/components/EnrolPeopleDrawer/EnrolPeopleDrawer.tsx`, `LaunchSuccessModal` |
| Builder | Tabs Details / Courses / Settings. The Courses tab is `CourseOutline` (reorder, remove, release and due dates) with `CoursePickerDrawer`. Settings has a single certificate checkbox | `src/pages/programs/ProgramBuilder.tsx`, `components/CourseOutline`, `components/CoursePickerDrawer` |
| Data model | `StepType = 'course' \| 'email' \| 'review'`. There is no activity step, outcomes, intro video, `source` or certificate rule. `duplicateProgram()` clones and saves at once as "(Copy)". `toWorkspaceProgram()` passes only course steps to learners | `src/pages/programs/programStore.ts`, `src/pages/workspace/mockItems.ts` (`p1`-`p7`) |
| Course catalogue data | Function and skill browse options for Compliance, Leadership and the rest, plus Soft skills, Life skills and Tools | `src/pages/programs/coursesCatalog.ts` |
| Certificate rule | Course level only: a pass score toggle (default 80) and a certificate toggle | `src/pages/your-courses/components/CourseSettings/CourseSettings.tsx`, `docs/design-system/program-certificate.md` |
| Activities (existing assessments) | Situational test (`SituationalTestDrawer`, played by `SituationalTestPlayer`), Exercise (file upload) and Short Text (`AssessmentModal`, `variant="drawer"`, types `'exercise'` and `'short-text'`). All three are mounted inside the course builder's `ContentDrawer` and listed in `AddContentMenu` | `src/pages/your-courses/components/{SituationalTestDrawer,AssessmentModal,ContentDrawer,AddContentMenu}`, `src/data/aiAssessmentGeneration.ts`, `src/data/interactiveQuestions.ts`, `src/data/courseFeed.ts`, `src/assets/assessment-illustrations`, `src/components/AIGenerateDrawer`, `/your-courses/course/assessments/:id` |

### Decisions taken

| Decision | Reason |
|---|---|
| "Public" means open to every tenant's admins, never to the open web. On screen the section is labelled "Programs", never "public" | Production already uses "Public courses you manage" for something else |
| Rebuild the production 5Mins Courses page with DS components, then add a Programs section above the Course catalogue: one row, newest first, View All | This becomes the base of the Content Hub. Programs go first because they are what's being sold |
| Production HTML and Figma show what to build, not how: DS components and tokens only | DS rules |
| Sidebar order: 5Mins Content Hub, Your Content, Your Courses, Your Programs. The existing "Programs" item is renamed "Your Programs" | Ticket decision, starting from the smallest unit |
| Programs are kept out of category pages such as AI Academy | Programs are collections of courses, and mixing them in with courses confuses admins |
| The program page leads with outcomes: 3 to 5 outcomes, each expanding to its courses and activities, with the intro video, activities and certificate shown | Admins care about what learners can do |
| Prototype depth: program page, Enrol (reuses `EnrolPeopleDrawer`) and Duplicate (opens `ProgramBuilder` with an editable copy) | Covers the full browse, evaluate and assign path |
| 5Mins programs are locked. Duplicated and admin-built programs are fully editable, activities included | Ticket |
| Activities are the existing course assessments: situational test, Exercise (the existing file-upload assessment) and reflection question (the existing Short Text assessment). A duplicate copies its activities, and admins can edit them or add new ones between courses with the existing editors | Decided with Bruno; avoids new activity types |
| Certificate at program completion. The rule is a setting, completion or pass score, reusing the course certificate logic. Copies and admin-built programs can have their own certificate | Ticket |
| Pass score for a program means every course is complete and each graded activity reaches the score (default 80). The rule is shown on the program page and in builder Settings | UX audit; makes the rule testable |
| Lock content, not schedule. On a 5Mins program the steps, activities, outcomes and certificate rule are locked; release and due dates stay editable in the tenant's enrolled program | UX audit; without deadlines, compliance-heavy tenants would all duplicate and lose 5Mins updates |
| One copy of each 5Mins program per tenant. Once enrolled, the hub card and program page show "In Your Programs", and Enrol People adds people to that same program | UX audit; avoids duplicate rows and split reporting |
| A duplicate does not receive 5Mins updates and does not show outcomes in this prototype | UX audit; the locked note says what a copy gives up |

Rejected: the whole vision (it dilutes the moment meant to impress admins); the journey or timeline as the page backbone (it sells the outcome less); new activity types; dropping activities on duplicate.

### User journey

When an admin is looking for training for a team, they want to find a 5Mins program, understand what learners will be able to do by the end, and assign it (or adapt a copy), so they can roll out structured, outcome-based training without building it themselves.

![User journey](./2026-11-30-DES-374-public-programs.journey.svg)

Editable in Claude Design: https://claude.ai/artifact/Y9tavKQ4AkPz1tsGZdWpLy

1. **Trigger** - Sidebar, Content, 5Mins Content Hub. The admin needs training for a team and opens the hub.
2. **Orient** - 5Mins Content Hub. The admin scans the Programs row above the Course catalogue, or uses View All or the search.
3. **Decide** - Program page. A meta line under the title gives the size of the commitment (courses, activities, duration, certificate). The admin watches the intro video, expands outcomes to see the courses and activities behind each one, and checks the certificate rule. A locked note explains what is locked and what a copy gives up, and offers Duplicate. If the program is already enrolled, the page shows "In Your Programs".
4. **Act (enrol)** - Enrol People drawer (720px). The admin picks people or cohorts and a start date. The X closes the drawer and nothing changes.
5. **Confirm (enrol)** - The success modal says the program is live, or scheduled with its start date. Track Progress opens the program's overview in Your Programs, where it carries a 5Mins badge and its release and due dates can be edited.
6. **Act (adapt)** - Duplicate Program opens Program builder with "<title> (Copy)", activities included, and a toast says the copy is saved as a draft in Your Programs. The admin reorders, removes or edits steps (each activity opens its existing editor in a 720px drawer), adds an activity between courses, and sets the certificate rule.
7. **Confirm (adapt)** - Save in the builder shows a toast, and the copy is listed in Your Programs as a draft, ready for Enrol People. Saving without a name shows the builder's existing error and returns to Details.

### Acceptance criteria

The ticket has no formal acceptance criteria; the prototype is accepted when (derived from the ticket decisions and the Thinking Partner decisions):

1. The Content submenu reads, in order: 5Mins Content Hub, Your Content, Your Courses, Your Programs. "Your Programs" opens the existing `/programs` list.
2. 5Mins Content Hub rebuilds the production 5Mins Courses sections (search, Course catalogue, Business function essentials, Essential professional skills, Public courses you manage) with DS components only.
3. A Programs section sits above the Course catalogue: one row, newest first, with View All. No program appears in a course category page. The word "public" never labels this section.
4. The program page shows a meta line (courses, activities, duration, certificate) and leads with 3 to 5 outcomes. Each closed outcome row shows its count of courses and activities, and expands (with `Collapse`) to show them. The intro video, activities and certificate rule are visible.
5. Enrol People on a 5Mins program opens the existing `EnrolPeopleDrawer` and completes through `LaunchSuccessModal`, which says "is live" or "is scheduled" with the start date. Track Progress opens `/programs/:id/overview` for the enrolled program. Enrolling again adds people to the same program; no second row is created.
6. A 5Mins program's content (steps, activities, outcomes, certificate rule) cannot be changed; Duplicate Program is the only route to change content. Release and due dates stay editable on the enrolled program.
7. Duplicate Program opens `ProgramBuilder` with an editable copy that keeps every course and activity step in order.
8. In a duplicated or admin-built program, admins can edit an activity with its existing editor and add a situational test, Exercise or Short Text activity between courses.
9. The builder's certificate setting offers completion or pass score. Pass score means every course is complete and each graded activity reaches the score (default 80). A copy keeps its own certificate setting.
10. In Your Programs, an enrolled 5Mins program carries a 5Mins badge. Its row and overview menus offer Duplicate Program and a remove action in place of Edit and Delete, and the overview Courses tab lists its activities as read-only rows.

### Out of scope

Polls, games and AI Studio role plays as activities; AI-generated program structure and outcome templates; per-company personalised assessments; the shareable public certificate link and share tracking; animated or personalised certificate designs; the "what's new" freshness banners; manager sign-off as a program step; learner-side rendering of activity steps; editing outcomes in the builder.

## 2. Research

Full notes and the code inventory are in the research file. Prior art never overrides the DS or copy rules.

### Catalogue with a programs row above categories

| Source | What it does | Verdict |
|---|---|---|
| [Docebo Content](https://www.docebo.com/products/content/) | Curated collections by role and industry, which admins preview before activating | Adopt the preview before commit: the program page is the preview |
| [SchoolAI on Mobbin](https://mobbin.com/screens/3c4a28fc-d7d3-4683-ab3e-7a2ea47657cc) | Stacked titled rows, each with a subtitle and "View all (12)" | Adopt: matches the production section pattern (title, subtitle, View All) |
| [Brilliant on Mobbin](https://mobbin.com/screens/4c4267e5-11b9-42e4-8d5d-85f31a207901) | A collection row with a next arrow | Adopt the behaviour through the existing `Carousel`, pending its doc (Blocker 1) |
| [Coursera SkillSets](https://www.coursera.org/business/collections/) | Programs framed by business goal and role | Adopt for program card meta (outcome-led subtitle); reject role mapping (out of scope) |
| [TalentLMS TalentLibrary](https://help.talentlms.com/hc/en-us/articles/9651423539100-How-to-add-the-TalentLibrary-courses-to-your-portal-in-TalentLMS) | "Get this course" copies library content into the portal, hidden by default | Reject: 5Mins programs are enrolled directly, with no import step |
| [Workday Learning](https://doc.workday.com/admin-guide/en-us/human-capital-management/learning/learning-content/qqs1548170650369.html) | Programs pushed through campaigns, not browsed by outcome | Reject: no outcome framing |
| [Sana Labs](https://sanalabs.com/products/sana-learn/summer-2026) | Nothing public on a catalogue, outcomes or duplicating | No verdict, source yielded nothing |

### Outcome-first program page

| Source | What it does | Verdict |
|---|---|---|
| [Unity Learn on Mobbin](https://mobbin.com/screens/d8b28d0e-d326-49fc-905e-1b817eb0031e) | A lead sentence and intro video, then an outline of missions that expand to show their steps | Adopt: closest match to intro video plus expanding outcomes |
| [Codecademy on Mobbin](https://mobbin.com/screens/9dfc13ed-f050-4347-8aff-72d50960e6c2) | "Skills you'll gain" beside the description. The syllabus mixes lessons, projects and quizzes, with the certificate row last | Adopt: mixed course and activity rows under each outcome; certificate last |
| [Uxcel on Mobbin](https://mobbin.com/screens/60529f8a-86fe-409a-bd5b-bd992f3751f7) | Bold outcome plus a one-line explanation, and a side card for the certificate | Adopt the outcome line format; reject the side card (no DS component) |
| [Canva on Mobbin](https://mobbin.com/screens/6828de14-e033-46ee-bf04-650c5812e1b5) | "What you'll learn" card and LinkedIn share | Adopt the heading idea; reject sharing (out of scope) |
| [Argos persuasive prompts, BFM](https://builtformars.com/ux-bites/argos-persuasive-prompts) | Scarcity and social proof | Reject: the copy rules ban fake urgency |

### Locked original and duplicate to edit

| Source | What it does | Verdict |
|---|---|---|
| [LinkedIn Learning "Copy existing"](https://www.linkedin.com/help/learning/answer/72048) | Copy a path or collection, then edit the copy | Adopt: same model as Duplicate Program |
| [Weavy on Mobbin](https://mobbin.com/flows/dda6025e-b50e-4f36-9696-5a54154685ab) | A read-only banner with a duplicate CTA, then "Copy of ..." | Adopt: the locked note sits next to the Duplicate CTA, using `Alert` |
| [Heidi on Mobbin](https://mobbin.com/flows/5e3fe2a1-1087-4372-94f7-927aa2a82e8d) | Duplicate creates "(Copy)" with a short toast | Adopt: matches `duplicateProgram()` naming |
| [Apollo on Mobbin](https://mobbin.com/flows/47cfe433-586e-440b-9ada-73bf20f7eb68) | A dialog explains that a clone is separate from the original | Reject the dialog (an extra step); keep the idea in the locked note copy |
| [Trello, BFM](https://builtformars.com/ux-bites/templates-without-the-hassle) | "Made by Trello" attribution; option to drop sample cards | Adopt attribution (a 5Mins badge); reject the toggle, since activities always copy |
| [Notion, BFM](https://builtformars.com/ux-bites/contextualising-notion-templates) | The CTA changes once the template has been used | Still open: could flag "already duplicated" later |
| [CookShelf, BFM](https://builtformars.com/ux-bites/discover-new-cookbooks) | Own items and recommendations kept visibly apart | Adopt: 5Mins programs in Your Programs carry a 5Mins badge |

### Freshness and certificates

| Source | What it does | Verdict |
|---|---|---|
| [Docebo retire and replace](https://www.docebo.com/products/content/), [Cornerstone monthly additions](https://help.csod.com/help/csod_0/Content/Content/Cornerstone_Content/Cornerstone_Content_Delivery_and_Maintenance.htm), [LinkedIn quarterly updates](https://learning.linkedin.com/customer-success-center/product-updates/all-updates/q1-26) | Release notes and labels, not in-catalogue signals | Adopt only the DS `Badge type="new"` on program cards; the rest stays open |
| Certificate public link | No vendor documentation found | No verdict |

### Mobbin

Searches covered a catalogue with collection rows, "what you'll learn" detail pages, and duplicating a template. The strongest patterns are Unity (intro video plus expanding outline), Codecademy (mixed lesson and quiz syllabus ending in a certificate) and Weavy (read-only banner plus duplicate). Links are in the tables above.

### Build For Mars

Searches covered catalogue discovery and persuasive detail pages, and templates and duplicating. Useful lessons: Trello attribution, Notion's contextual CTA and CookShelf's own-versus-recommended split. Nothing was found on "what's new" signals.

## 3. Implementation

### Blockers

1. **Carousel (resolved).** No Figma design exists. Reuse `src/components/Carousel` as it is for the Programs row and Business function essentials; the production frame in the Programs file shows chevrons overlaid on the row ends. Write `carousel.md` from the component after build.
2. **Program card (resolved, build from the moodboard).** No Figma design exists; Bruno asked for the moodboard as inspiration. Build a page-local `ProgramCard` from DS tokens and parts, see "Design direction" below. Document it in cards.md after build.
3. **Production tiles without docs.** "Card/ Functions" (icon, name, count) and the skill image cards with an info tooltip exist only in the production Figma file (`IAYebmfOrNlrqtnW6hjsdE`). Links received from Bruno (2026-11-30), build from these: [Function card](https://www.figma.com/design/IAYebmfOrNlrqtnW6hjsdE/5Mins-Courses?node-id=3649-70426); skill cards [3649:70180](https://www.figma.com/design/IAYebmfOrNlrqtnW6hjsdE/5Mins-Courses?node-id=3649-70180), [3649:70262](https://www.figma.com/design/IAYebmfOrNlrqtnW6hjsdE/5Mins-Courses?node-id=3649-70262) and [3649:70344](https://www.figma.com/design/IAYebmfOrNlrqtnW6hjsdE/5Mins-Courses?node-id=3649-70344). Confirmed by Bruno: the production category tiles are the existing DS `CategoryCard`. No longer a blocker.
4. **Outcome row (resolved, build from the moodboard).** No Figma design exists. Build a page-local outcome accordion with `Collapse`, see "Design direction" below.
5. **Intro video player (resolved by default).** No Figma design exists. Reuse the `ScenarioMedia` video mode with placeholder media from `public/scenario-media`, shown as a preview card near the top of the program page.
6. **Activity editors live inside the course builder.** `SituationalTestDrawer` and `AssessmentModal` (`variant="drawer"`) take an `initial`/`onSave` contract and can be reused. Their host, `ContentDrawer`, cannot: it takes about 37 props tied to the course builder. Recommendation: the program builder mounts its own `SideDrawer` (720px) that renders whichever of these two editors the activity needs. "Add activity" uses a `listbox.md` menu with three items (Situational test, Exercise, Short text), not `AddContentMenu`, which carries course-only items.
7. **Activity names (resolved by Bruno, 2026-11-30).** Exercise = the existing Exercise assessment (`'exercise'`, learners upload a file such as video, audio, image, Excel or PDF). Reflection question = the existing Short Text assessment (`'short-text'`). Multiple Choice is not a program activity in this prototype. No longer a blocker.
8. **Where an enrolled 5Mins program is managed (resolved, now phase 5b).** It appears in Your Programs with a `Badge` reading "5Mins" and opens the same overview. Both the row menu in `ProgramsAdmin` and the header menu in `ProgramAdminDetails` swap Edit and Delete for Duplicate Program and a remove action.
9. **Enrol or assign.** Production 5Mins Courses copy says "assign", while the program drawer says "Enrol People". The copy rules want one term. Recommendation: "Enrol People" on the program page, matching the drawer; confirm whether the production subtitle changes too.

### Design direction (moodboard)

Source: the "Programs V2" section of the Programs Figma file ([node 4256:75546](https://www.figma.com/design/vZnrpDkWeiDM259uLeY396/Programs?node-id=4256-75546)). It holds a Library-built frame of the current 5Mins Courses page and 16 reference screens (Built For Mars, Uxcel, Scrimba, MasterClass, Noom); 12 were reviewed. The references show what to build; every value comes from `tokens.css` and existing DS parts.

| Element | Reference | What we take | What we leave |
|---|---|---|---|
| Program card | Built For Mars Collections and Pathways; Uxcel Career Paths | A "Program" label, title, one-line outcome, meta (courses, activities, duration), a `Badge` for Certificate and New, and the whole card as the link | Logo walls, progress bars (admin is not a learner), a button inside each card |
| Programs row | Uxcel instructors row; production Functions row | One row in the existing `Carousel` with previous and next arrows | A wrapping grid on the hub; the grid is for View All only if `Table` reads poorly |
| Program page header | Scrimba path page; Uxcel stat strip | Title, one-paragraph promise, the meta line, then Enrol People and Duplicate Program | Ratings, learner counts and testimonials (the copy rules ban unproven social proof) |
| Outcomes | Scrimba and MasterClass accordions; Built For Mars step rail | A numbered vertical rail down the outcome list; each row has the outcome, its count and duration, and a chevron; open rows list courses and activities with their type icon | Nested accordions more than one level deep |
| Timeline | MasterClass numbered stepper; Built For Mars rail | The numbered rail on the outcomes list is the timeline; no separate view | Noom winding map (decorative, and a learner pattern) |
| Intro video | MasterClass intro card; Scrimba "Watch preview" | A video card with thumbnail, title and length above the outcomes | Autoplay |
| Certificate | Uxcel certificate side card | A card on the right with the existing `ProgramCertificate` preview and the certificate rule | A second Enrol button in the card |

### Phases

| # | Change | What verifies it | AC | Journey |
|---|---|---|---|---|
| 0 | Done 2026-11-30: Figma links received for the Functions and skill cards; the carousel, program card, outcome row and intro video have no Figma design and are built from the moodboard with DS tokens | Each blocker has a link or a written decision | 2, 3, 4 | 2, 3 |
| 1 | Data: in `programStore.ts` add `ActivityStep { type: 'activity'; assessmentType: 'situational-test' \| 'exercise' \| 'short-text'; data: SituationalTestData \| AssessmentData }`. Add `source: '5mins' \| 'tenant'`, `outcomes: { id; title; detail; stepIds[] }[]`, `introVideo?`, and `certificate.rule: 'completion' \| 'pass-score'` with `passScore`. Add a seed file `fiveMinsPrograms.ts` with 3 programs. `duplicateProgram()` copies activities and sets `source: 'tenant'`. Removing a step drops its id from the outcomes | `pnpm build`; Vitest: a duplicate keeps every step and its order and is tenant-owned; every step of a seeded program belongs to exactly one outcome | 7, 9 | 6 |
| 2 | Sidebar reorder and rename; new route `/content-hub` in the admin layout; "Your Programs" keeps `/programs`, and its overview breadcrumb reads "Your Programs" | Playwright: submenu order and active states | 1 | 1 |
| 3 | 5Mins Content Hub page: `Search` L returning programs and courses; a Programs section (newest first, `Badge type="new"` for programs added in the last 30 days, `EmptyState` when there are none); View All opens a programs list at `/content-hub/programs` built with `Table`; then the rebuilt production sections. Classes prefixed `.hub-` | Visual check against the Figma in both themes; Playwright: search finds a program, View All lists them; `pnpm lint:css` | 2, 3 | 2 |
| 4 | Program page `/content-hub/programs/:id`: `SectionHeader`, a meta line, intro video, an outcomes list with `Collapse` and a count on each row, a certificate rule line, a locked `Alert`, and Enrol People plus Duplicate Program. Classes prefixed `.pgp-`. Can be built before phase 3 if the card Figma is late, and checked by direct URL | Playwright: expand each outcome; no content edit controls on a 5Mins program | 4, 6 | 3 |
| 5a | Enrol: `EnrolPeopleDrawer` and `LaunchSuccessModal` on the program page. The modal copy follows the start mode (live or scheduled), and Track Progress opens the overview. One enrolled program per tenant: once enrolled, the hub card and program page show "In Your Programs", and Enrol People adds people to it | Playwright: enrol now, enrol scheduled, close with X, enrol a second time and still see one row | 5 | 4, 5 |
| 5b | Your Programs for a 5Mins program: `Badge` "5Mins" on the row; row and header menus offer Duplicate Program and a remove action; the overview Courses tab lists activities as read-only rows; release and due dates are editable through the existing `CourseOutline` with reorder, remove and add hidden | Playwright: the row and overview show no Edit or Delete; a due date can be changed and saved | 6, 10 | 5 |
| 6a | Duplicate: open `/programs/builder/:newId` with the toast; `CourseOutline` renders activity rows with their assessment illustration, read-only at this step | Playwright: duplicate, see every step in order and the toast | 7 | 6 |
| 6b | Edit an activity: clicking a row opens its editor in a builder-owned `SideDrawer` | Playwright: edit a situational test and save | 8 | 6 |
| 6c | Add Activity between courses, from a `listbox.md` menu with three items | Playwright: add a short text activity | 8 | 6 |
| 6d | Settings: the completion or pass score rule (pattern from `CourseSettings`), under the heading "Program completion" | Playwright: set pass score, save, and see the rule after reload | 9 | 6, 7 |
| 7 | Review: `/test-feature` in a fresh context, both themes, keyboard pass, copy review | Tester report with no blocking issues | all | all |

Proposed copy, checked against the 5Mins copy rules: section "Programs" with the subtitle "Outcome-led courses and activities that end in a certificate"; heading "Course catalogue" (production has Title Case); outcomes heading "What learners will be able to do"; meta line "{n} courses · {n} activities · {duration} · Certificate"; locked note "5Mins keeps this program up to date, so its content can't be changed. You can still set release and due dates. Duplicate it to make your own version; your copy won't get 5Mins updates."; success modal "{Program} is live" or "{Program} is scheduled" with the start date; buttons "Enrol People", "Duplicate Program", "Add Activity", "View All"; link "In Your Programs"; toast "Program duplicated. Your copy is saved in Your Programs" (the word "draft" was dropped at build: Your Programs labels a new copy "Ready to Launch", not draft).

### Risks to watch during build

- `duplicateProgram()` saves immediately, so leaving the builder leaves a "(Copy)" draft behind. Keep this behaviour; the duplicate toast now says so.
- `duplicateProgram()` is not called from any screen yet, and `LaunchSuccessModal` always says "Success! Your program is now live."; both need wiring, not just reuse.
- `toWorkspaceProgram()` drops non-course steps, so learner screens will hide activities. This is acceptable for an admin-only prototype, but do not demo the learner side.
- Global CSS: grep before adding classes; `.programs-*`, `.co-*`, `.epd-*` and `.st-drawer*` already exist.
- `AssessmentModal` titles read "Add assessment - ...". In a program context they may need a prop for "activity" wording; do not fork the component.
- Mobile at phone width, and dark mode: use semantic tokens only; card borders use `--border-elevated`.
- `ProgramsAdmin` uses a hand-rolled create button. Leave it, and mention it as drift.

### UX audit

Verdict: **ready after plan fixes** (2026-11-30). Full audit: `2026-11-30-DES-374-public-programs.ux-audit.md`; current-state screens in `2026-11-30-DES-374-ux-audit-screens/`.

| Screen or flow | Score |
|---|---|
| Sidebar entry | 8/10 |
| 5Mins Content Hub | 6/10 |
| Program page | 6/10 |
| Enrol | 5/10 |
| Duplicate and adapt | 6/10 |
| Your Programs with a 5Mins program | 4/10 |
| Plan overall | 6/10 |

All 11 recommendations were taken. Changes to the plan: new locked note and duplicate toast copy; enrol confirmation follows the start mode and Track Progress has a destination (AC 5); meta line and outcome counts on the program page (AC 4); the program pass score rule is defined (AC 9); hub search, View All, empty state and "New" are defined (phase 3); one enrolled program per tenant (phase 5a); Your Programs for 5Mins programs added as phase 5b with a new AC 10; outcome mapping test added to phase 1; content is locked but release and due dates stay editable (AC 6); phase 0 added and phase 6 split into 6a to 6d; "Cancel" corrected to the drawer's X. The journey diagram was updated to match.

### Still open

Which activity types count as graded for the pass score rule (Exercise and Short Text have no automatic score); the label and behaviour of the remove action for an enrolled 5Mins program; whether Preview shows activities; whether dates can be set before the first enrolment; "program" or "programme" across the product (the copy word list prefers "programme"); the "what's new" freshness signal; intro video placeholder content; whether outcomes are editable in a duplicated program; whether "5Mins Content Hub" joins the proper-noun list; whether limited admins (DES-308) can enrol or duplicate 5Mins programs; AI-generated structure and outcome templates (out of scope); the shareable public certificate link (out of scope).
