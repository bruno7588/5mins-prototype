# DES-374 Public Programs Prototype - supporting research

Date: 2026-11-30. Companion to `2026-11-30-DES-374-public-programs.md`. Source code was read but not changed.

## 1. Internal research: what the code does today

### Navigation and routes

- `src/components/LeftSidebar/LeftSidebar.tsx`, Content group (around lines 122-160): the sub-items are, in order, "Programs" (`/programs`), "5Mins Courses" (a disabled stub with `className="sidebar-sub-item ui-disabled"`), "Your Content" (`/content-library`) and "Your Courses" (`/your-courses`). The ticket order needs a reorder, a rename and a route for the stub.
- `src/App.tsx`: the admin routes are `/programs` (ProgramsAdmin), `/programs/:id/overview` (ProgramAdminDetails), `/programs/builder` and `/programs/builder/:id` (ProgramBuilder, a full page with no TopNav), `/your-courses/course/assessments/:id` (AssessmentAnswers) and `/create-course` (CreateCourse, the course builder). The learner route is `/programs/:id` (ProgramDetails). There is no route for a 5Mins catalogue.

### Program data (`src/pages/programs/programStore.ts`)

- `StepType = 'course' | 'email' | 'review'`, and `ProgramStep = CourseStep | EmailStep | ReviewStep`. There is no activity or assessment step.
- `ProgramCertificate { enabled; template?; expiryMonths? }`. There is no completion-or-pass-score rule. The course-level rule lives in `src/pages/your-courses/components/CourseSettings/CourseSettings.tsx`: an `enablePassScore` toggle, `INITIAL_PASS_SCORE = 80`, and a `certificate` toggle.
- `ProgramDraft` has no `source` (5Mins or tenant), no outcomes and no intro video.
- Drafts are saved to localStorage key `5mins-programs`. Seed programs `p1` to `p7` come from `workspacePrograms` in `src/pages/workspace/mockItems.ts`. `SEED_DRAFTS` holds one draft, "Emerging Leaders Program".
- `duplicateProgram(id)` deep-clones the program, appends "(Copy)" to the title, sets status to `draft`, and **saves straight away** with `saveProgram`. `mockToDraft` keeps course steps only.
- `toWorkspaceProgram` turns **course steps only** into learner outline rows. Email and review steps are "builder-only for now". Learners would not see an activity step today.
- `getAdminProgramRows()` feeds the Your Programs table. Seed and draft rows are all tenant-owned.

### Program screens

- `ProgramsAdmin.tsx`: an H2 "Programs", a `Search`, a hand-rolled `.programs-create-btn` "Create Program" (not the shared `Button`: drift), and a `Table` with a kebab menu.
- `ProgramAdminDetails.tsx`: tabs `['Courses', 'Enrolments', 'Settings']`, `StatTile`, `ProgressBar`, `Tooltip`, two "Enrol People" buttons, `EnrolPeopleDrawer` and `LaunchSuccessModal`.
- `components/EnrolPeopleDrawer/EnrolPeopleDrawer.tsx`: props `{ open, onClose, launched, onEnrol(summary, startDate) }`. The CTA reads "Launch Program", "Schedule Program" or "Enrol People", depending on start mode and whether the program has launched. It is built on SideDrawer (720px).
- `ProgramBuilder.tsx`: tabs Details / Courses / Settings. The Courses tab uses `CourseOutline` (HTML5 drag to reorder, remove, release and due date popovers) and `CoursePickerDrawer`. Its comment reads "V1: programs bundle courses only". The Settings tab has one certificate checkbox, "Add a certificate for completion."
- `ProgramDetails.tsx` (learner): renders outline rows and `ProgramCertificate`, which is Locked or Unlocked per `docs/design-system/program-certificate.md`.
- `coursesCatalog.ts`: function and skill filter options (Compliance, Leadership, ... ; Soft skills, Life skills, Tools). It can seed the Content Hub's function and skill sections.

### Existing assessments ("activities")

| Activity in the brief | Code type | Editor | Where it is mounted today |
|---|---|---|---|
| Situational test | `'situational-test'` (`SituationalTestData`: title, brief, up to 8 `SituationalQuestion`s, optional `media`) | `src/pages/your-courses/components/SituationalTestDrawer/SituationalTestDrawer.tsx` (props `initial`, `onSave`, `onCreate`) | `ContentDrawer` in `CreateCourse.tsx`; AI path through `src/components/AIGenerateDrawer` and `GenerateAssessmentsDrawer` |
| Exercise question (multiple choice) | `'single-choice'`, labelled "Multiple Choice" | `src/pages/your-courses/components/AssessmentModal/AssessmentModal.tsx` (`type`, `initial`, `onAdd`, `variant: 'modal' \| 'drawer'`) | `ContentDrawer` |
| Reflection question | none. The closest type is `'short-text'`, "Short Text: Users can submit a text response" | `AssessmentModal` | `ContentDrawer` |

- Note: in code, `'exercise'` means a **file upload** ("Users can upload files such as video, audio, image, excel, and PDF"), not multiple choice. The PRD treats "exercise question" as Multiple Choice and "reflection" as Short Text. This needs confirming.
- `src/data/aiAssessmentGeneration.ts` holds `ASSESSMENT_TYPES`, `GENERATABLE_TYPES` and `typeLabel()`. `src/data/interactiveQuestions.ts` holds the match pairs, sequencing, categorisation and fill-blank types, edited in `InteractiveDrawer`. `src/data/courseFeed.ts` holds the learner `FeedAssessment` types and the situational test feed items, played by `src/components/SituationalTestPlayer`. `src/assets/assessment-illustrations/index.ts` maps each `AssessmentType` to a 56px mobile or 80px desktop illustration. Answers can be viewed at `/your-courses/course/assessments/:id` (`AssessmentAnswers`).
- `ContentDrawer` (`src/pages/your-courses/components/ContentDrawer/ContentDrawer.tsx`) is a single SideDrawer that hosts every course-builder content type. It takes about 37 props tied to the course builder (library, SCORM, resources). It is not reusable as it is. The three editors inside it **are** standalone components with an `initial`/`onSave` contract, so the program builder can mount them in its own SideDrawer.
- `src/pages/your-courses/components/AddContentMenu/AddContentMenu.tsx` is the course builder's anchored menu with flyouts, including Situational test (Create With AI / Create Manually) and an Assessments list (Multiple Choice, Image Choice, Short Text, Exercise, Poll, ...).
- Nothing in `src/` mentions AI Studio, role play or games, and there is no "reflection" type.

### Design system coverage for the new surfaces

| Need | Component | DS doc | Status |
|---|---|---|---|
| Page and section headings | `SectionHeader` (page-local, `src/pages/your-courses/components/SectionHeader`), page header per page | headers.md | Covered |
| Full-width search | `Search` (`size="L"`) | search.md | Covered |
| Horizontal rows with arrows | `src/components/Carousel` (used in Workspace and ForYou) | none (only mentioned in cards.md as context) | **Doc missing** |
| Category image tiles | `CategoryCard` (glow stack, New badge, disabled) | cards.md | Covered, but confirm it is the production admin "Card/ Category" |
| Function cards (icon, name, count) | none | none; Figma has "Card/ Functions" in file `IAYebmfOrNlrqtnW6hjsdE` | **Missing** |
| Skill image cards with info tooltip | `Tooltip` exists; the card does not | alerts-toast.md for the tooltip only | **Card missing** |
| Program card in the Programs row | none (`WorkspaceCourseCard` is a learner course card) | none | **Missing** |
| Outcome rows that expand | `Collapse` (animation only) | collapse.md | **Row anatomy missing** |
| Intro video | `VideoPreview` (a 200 x 292 admin tile), `ScenarioMedia` (scenario player that mirrors production Video.js) | none for a page-level player | **Missing** |
| New badge | `Badge type="new"` | badges.md | Covered |
| Locked note | `Alert` callout | alerts-toast.md | Covered |
| Empty Programs row | `EmptyState` | empty-state.md | Covered |
| Buttons | `Button` | buttons.md | Covered |
| Drawer for enrolling and editing activities | `SideDrawer` (720px) | overlays.md | Covered |

### Figma: the production 5Mins Courses page

File `IAYebmfOrNlrqtnW6hjsdE`, section "Course categorization" (`4264:79269`), read only. It holds dark and light flows of the admin Courses page: Page Header with tabs and search, Card/ Category tiles plus a "View All Categories" tile, a Card/ Functions carousel, "thumbs soft / life / tools" skill cards with a Tooltip, a "Playlists section", and Table drill-down screens with Breadcrumb and Pagination. Quiz-type colour swatches are also noted: Blaze Quiz, Flash Poll, Certificate Quiz and Case Study Quiz.

## 2. External research

### Web (LMS vendors)

| Product | Finding | URL |
|---|---|---|
| Docebo | Its Content Marketplace offers "curated course collections aligned to roles, industries, and programs" that admins can preview before activating. Retiring courses are labelled, with a suggested replacement. | https://www.docebo.com/products/content/ |
| Docebo | A community answer says learning plans cannot be duplicated natively (search snippet only, weak). | https://community.docebo.com/product-q-a-7/duplicating-a-learning-plan-for-onboarding-7062 |
| LinkedIn Learning Hub | The create-path flow has a "Copy existing" option: pick a path or collection, copy it, then edit. | https://www.linkedin.com/help/learning/answer/72048 |
| LinkedIn Learning | Quarterly admin product updates and a monthly "Content Corner" of new releases (snippet). | https://learning.linkedin.com/customer-success-center/product-updates/all-updates/q1-26 |
| Coursera for Business | SkillSets are framed as "Design learning programs to achieve business goals", with skills mapped to roles. Academies group them by domain. | https://www.coursera.org/business/collections/ |
| TalentLMS | TalentLibrary collections offer "Get this course" or "Get all", and courses arrive hidden until shown (snippet). | https://help.talentlms.com/hc/en-us/articles/9651423539100-How-to-add-the-TalentLibrary-courses-to-your-portal-in-TalentLMS |
| TalentLMS | Courses can be cloned. Store courses from external providers reportedly cannot (snippet). | https://help.talentlms.com/hc/en-us/articles/9651437649436-How-to-clone-courses-and-units |
| Cornerstone | Content Anytime subscriptions get new courses every month. Retired courses get replacements (snippet). | https://help.csod.com/help/csod_0/Content/Content/Cornerstone_Content/Cornerstone_Content_Delivery_and_Maintenance.htm |
| Workday Learning | Programs group courses and lessons. Campaigns push them to "Required for You". Nothing outcome-led (snippet). | https://doc.workday.com/admin-guide/en-us/human-capital-management/learning/learning-content/qqs1548170650369.html |
| Sana Labs | Programs have synced sections and translation. No public page covers a catalogue, outcomes or duplicating. | https://sanalabs.com/products/sana-learn/summer-2026 |
| Certificate sharing | No vendor page found on public verification links. | - |

### Mobbin

| App | Interaction | URL |
|---|---|---|
| Unity Learn | A pathway page with a lead sentence, an intro video, a "Continue Pathway" CTA and a Content Outline whose missions expand to show their steps | https://mobbin.com/screens/d8b28d0e-d326-49fc-905e-1b817eb0031e |
| Codecademy | "Skills you'll gain" next to "About this course". The syllabus mixes Lesson, Project and Quiz rows, with a certificate row last | https://mobbin.com/screens/9dfc13ed-f050-4347-8aff-72d50960e6c2 |
| Uxcel | "Skills you'll gain" as bold outcome plus explanation, with a side card "Earn your course certificate" | https://mobbin.com/screens/60529f8a-86fe-409a-bd5b-bd992f3751f7 |
| Canva Design School | A "What you'll learn" card, key skills chips, and LinkedIn share for the certificate | https://mobbin.com/screens/6828de14-e033-46ee-bf04-650c5812e1b5 |
| SchoolAI | Stacked titled rows, each with a subtitle and "View all (12)" | https://mobbin.com/screens/3c4a28fc-d7d3-4683-ab3e-7a2ea47657cc |
| Brilliant | Collections shown as titled rows with a next arrow | https://mobbin.com/screens/4c4267e5-11b9-42e4-8d5d-85f31a207901 |
| Weavy | A locked template shows "You're viewing a read-only version of this workflow" plus a duplicate CTA, and opens as "Copy of ..." | https://mobbin.com/flows/dda6025e-b50e-4f36-9696-5a54154685ab |
| Heidi | Row menu "Duplicate" creates "(Copy)" with the toast "Template duplicated" | https://mobbin.com/flows/5e3fe2a1-1087-4372-94f7-927aa2a82e8d |
| Apollo | A "Link or Clone Template?" dialog explains that a clone is separate from the original | https://mobbin.com/flows/47cfe433-586e-440b-9ada-73bf20f7eb68 |

### Build For Mars

| Item | Lesson | URL |
|---|---|---|
| Contextualising Notion templates | The CTA changes from "Use template" to "Add again" once you have used the template | https://builtformars.com/ux-bites/contextualising-notion-templates |
| Templates without the hassle (Trello) | "Made by Trello" attribution, and a toggle to keep or drop sample cards when copying | https://builtformars.com/ux-bites/templates-without-the-hassle |
| Discover new cookbooks (CookShelf) | Your own items and recommendations sit together with a clear divider | https://builtformars.com/ux-bites/discover-new-cookbooks |
| Argos' persuasive prompts | Scarcity and social proof on a product page | https://builtformars.com/ux-bites/argos-persuasive-prompts |
| "What's new" and freshness | No matching lesson found | - |
