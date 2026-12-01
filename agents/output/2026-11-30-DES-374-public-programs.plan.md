# DES-374 plan of action

Source: `2026-11-30-DES-374-public-programs.md` (PRD, phases and acceptance criteria). This file is the order of work; the PRD stays the specification.

## How we work

- **Mode: conversation, one step at a time.** The steps share one data file (`programStore.ts`) and the new pieces are taste-heavy, so parallel agents would collide and guess. One fresh tester agent runs at the end.
- **Three review points** where Bruno looks before the next step starts: after step 3 (program page), after step 4 (Content Hub), after step 6 (duplicate and edit).
- Every step ends with `pnpm build` passing. Nothing is committed or pushed until Bruno asks.

## Defaults I will build with unless told otherwise

| Open item | Default |
|---|---|
| Which activities are graded for pass score | Situational tests only; Exercise and Short Text count as complete when submitted |
| Remove action on an enrolled 5Mins program | "Remove Program", with a confirm dialog saying enrolled learners lose access |
| Preview on an enrolled 5Mins program | Shows courses only, as today; activities are listed on the overview |
| Setting dates before the first enrolment | Not possible; dates are edited afterwards from Your Programs |
| Enrol or assign | "Enrol People" everywhere on programs |
| Seed programs | Three: AI fluency, leadership essentials, care fundamentals, each with 3 to 5 outcomes and placeholder intro video |
| Limited admins (DES-308) | Not handled; full admins only |

## Steps

| # | Step | What Bruno sees at the end | Verified by | PRD phase, AC |
|---|---|---|---|---|
| 1 | **Data.** Add activity steps, outcomes, intro video, source (5Mins or tenant) and the certificate rule to the program model. Seed three 5Mins programs. Make duplicate copy activities | Nothing visible yet | Unit tests: a duplicate keeps every step in order; every step belongs to exactly one outcome | 1; AC 7, 9 |
| 2 | **Sidebar and routes.** Content submenu becomes 5Mins Content Hub, Your Content, Your Courses, Your Programs; add the hub and program page routes | New sidebar order; the hub opens an empty page | Playwright: order and active states | 2; AC 1 |
| 3 | **Program page.** Header with promise, meta line and the two buttons; intro video card; numbered outcome accordion; certificate card; locked note | A complete program page at a direct URL, light and dark | Playwright: expand each outcome; no content edit controls | 4; AC 4, 6 |
| | **Review point 1** | | | |
| 4 | **5Mins Content Hub.** Search (programs and courses), Programs row in the carousel with the new program card, then Course catalogue, Business function essentials, Essential professional skills and Public courses you manage. View All opens the programs list | The hub, matching the production page plus the Programs row | Visual check against the Figma frames, both themes; Playwright: search and View All | 3; AC 2, 3 |
| | **Review point 2** | | | |
| 5 | **Enrol and Your Programs.** Enrol People from the program page; success modal says live or scheduled; one enrolled program per tenant with "In Your Programs"; in Your Programs a 5Mins badge, Duplicate Program and Remove Program instead of Edit and Delete, activities listed, dates editable | The full enrol path, ending in Your Programs | Playwright: enrol now, enrol scheduled, close with X, enrol twice and still one row, change a due date | 5a, 5b; AC 5, 6, 10 |
| 6 | **Duplicate and edit.** (a) Duplicate opens the builder with the toast and activity rows. (b) Clicking an activity opens its existing editor in a drawer. (c) Add Activity between courses. (d) Completion or pass score rule in Settings | The full adapt path, ending with a saved copy | Playwright: duplicate, edit a situational test, add a short text, set pass score, save and reload | 6a to 6d; AC 7, 8, 9 |
| | **Review point 3** | | | |
| 7 | **Test.** `/test-feature` with a fresh tester: both journeys, both themes, keyboard pass, copy review. Fix what it finds | Tester report with no blocking issues | The report | 7; all |
| 8 | **Hand-off.** Add the screens and flow callouts to Figma, light and dark. Write the design system docs for the carousel, program card, outcome row, video card and certificate card | Figma flows and updated docs | figma-conventions audit script | none |

## Dependencies

- Step 1 comes first; everything reads the new data.
- Step 3 comes before step 4 on purpose: the program page is the part meant to impress, so it gets reviewed first, and the hub's program card links to it.
- Steps 5 and 6 both change the builder and Your Programs, so they run in order, not side by side.

## Risks

- **Activity editors were built for the course builder.** They can be reused, but their titles say "Add assessment"; they may need a small wording option rather than a copy of the component.
- **Learners will not see activities.** The learner side only shows courses today. This prototype is admin-only; do not demo the learner view of a 5Mins program.
- **Global CSS.** New classes are prefixed `.hub-` and `.pgp-`; every class name is searched before use.
- **Four new components have no Figma design.** They follow the moodboard direction in the PRD; review points 1 and 2 are where their look gets corrected.

## Not in this plan

Polls, games and role plays; AI-generated programs and templates; the public certificate link; "what's new" banners beyond the New badge; editing outcomes in a copy; learner-side activities.
