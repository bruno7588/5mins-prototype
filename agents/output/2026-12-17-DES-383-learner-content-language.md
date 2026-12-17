# DES-383: Learners choose their content language, and admins preview courses in it

Status: In Design Phase · Related: DEV-5534 (epic), DEV-5535 (onboarding and Content tab), DEV-5541 (profile), DEV-5560 (preview) · Reference: [flow demo](https://claude.ai/artifact/4DH1brXZPjFyYxdc8CEyDE), [product PRD](https://claude.ai/artifact/GwgJdYtbjiF5FNGuRfQLWp) · Supporting research: [research file](./2026-12-17-DES-383-learner-content-language.research.md)

---

## 1. Context

### The problem

A learner with working English wants lesson subtitles and course questions in their own language. Today each question is in English, and the subtitle choice is kept on the device, not on the person. Phase 1 gives each person one language, which only the learner sets. An Admin also wants to check a course in a content language before learners see it, because translations go live with no review.

**Table stakes:** a learner language in the profile, with content in that language and a fallback (Sana, 360Learning, Adobe Learning Manager, Docebo, Workday). **Novel:** a preview that translates on demand and updates by itself. The language change follows the research: a list with a Save button, here in a modal that opens from the account menu (Research).

### What the code does today

| Area | File / component | Today |
|---|---|---|
| Onboarding (web) | `Onboarding.tsx` (`STEPS`), `steps/StepRole.tsx`, `types.ts` in `src/pages/onboarding/` | Five steps: Welcome, "Your role", Details, Plan, Tools. Footer: back arrow and "Continue". Dark only. No language field. **Gap:** the steps differ from production (Get Started, Your Role, Skills, Interests, Weekly goal, Required fields, Finished) |
| Onboarding (app) | `MobileApp.tsx` in `src/pages/mobile/` | **Gap:** the app prototype has no onboarding and no "Your Role" screen. Web onboarding is built. The app screens are build work (D15) |
| Account menu (web) | `ProfileMenu.tsx` in `src/components/ProfileMenu/` | Edit Profile (no destination, closes the menu), Saved content, Dark Mode (toggle, acts in place), Log out. **Gap:** no DS doc; the menu uses `--border` and a custom shadow, not the `listbox.md` values |
| More menu (under 600px) | `LearnerMobileNav.tsx` in `src/components/LearnerMobileNav/` | Admin, Your Workspace, Saved content, Knowledge Hub (disabled), Dark Mode, Log Out. 240px wide. No Edit Profile |
| Modal shell | `ConfirmModal.tsx` in `src/components/ConfirmModal/` | The shared centred modal. With `closable` it has a close X, and Escape and the backdrop close it. A short form is a documented use (`confirm-modal.md`). The panel is 560px with `max-width: 100%` |
| App settings | `AccountSettingsScreen.tsx` (`SECTIONS`) in `src/pages/mobile/` | Preferences: Role, Your Skills, Update Interests, Weekly Goal ("Casual"). **Gap:** rows are display only; the Weekly Goal screen is not built |
| Course preview | `CourseDetails.tsx` in `src/pages/your-courses/` ("Preview" button, line 750); `ProgramCourseDetails.tsx` in `src/pages/courses/` (`adminPreview`, `.pcd-preview-banner`) | The learner course page with the banner "Preview mode - Your progress here won't affect your enrolment or analytics." **Gap:** lessons do not open in the prototype preview (production opens them); the banner is page-local CSS with no doc |
| Player | `CourseFeed.tsx` in `src/pages/course-feed/` | Plays lessons, quizzes, assessments and situational tests. **Gap:** the feed does not know about the preview; the lesson video is a still; no subtitle menu or captions exist in the prototype (the production lesson feed has subtitles) |
| Account & Settings | `Account.tsx` in `src/pages/account/` (`TABS`, `content-access`) | Tab label "Content Access" shows a placeholder. **Gap:** the "Content access" card and its toggle are not built. `CpdSettings` is the nearest built card |
| Tenant settings | `src/data/cpd.ts`; `DemoSwitcher.tsx` in `src/prototype/DemoSwitcher/` | The CPD switch is the model for a tenant setting. **Gap:** the demo switcher has no tenant toggles; no language data exists |

### Decisions taken

These come from the Thinking Partner session. They are fixed.

| # | Decision | Reason |
|---|---|---|
| D1 | The onboarding step mirrors "Your Role" and stays after it. The title and helper are in English. Each option shows the native name first. | Learners have working English. AC2 fixes the position |
| D2 | Web: "Content Language" is an item in the account menu, directly below Edit Profile. It shows the current language and opens a modal. The modal says what changes and what does not change. It has the language list, "Cancel" and "Save". A short toast confirms the change. | Bruno, 17 December 2026: the learner must know that only the content changes. The name of the item states the scope. Each product in the research uses Save. This replaces the flyout |
| D3 | The Content Language item replaces the Language field in the Profile form. | One place on web |
| D4 | Responsive web: in the "More" menu, Content Language is its own item in the list. It opens the same modal. | Bruno's instruction. One pattern at each width |
| D5 | App: a "Content Language" row in Settings, Preferences group, with the current value and a chevron. It opens a screen with the same text as the modal and the language list. | Same pattern as Weekly Goal |
| D6 | The options in each picker are English plus the tenant's subtitle languages. So each option has a subtitle track, and the preview dropdown shows no "Not translated yet" marker. | Bruno: "The language options will match the subtitles language." The no-marker part is an assumption of the main session |
| D7 | Preview: a language in translation shows a notice and English questions. The screen updates by itself when the translation is ready, and the notice goes away. Translation takes seconds. | The Admin always knows when to look. Agrees with AC3 |
| D8 | Preview: if the translation fails, the preview goes back to the language shown before. A warning says that the change failed and gives ways forward. | Bruno's instruction |
| D9 | Preview: one line of text tells the Admin how to report a translation problem. | The check must lead somewhere |
| D10 | A learner cannot change language during an assessment attempt. Assessments open in modals. No special state is necessary. | Bruno's answer |
| D11 | Content tab: exactly DEV-5535 AC7. The languages and the support line only. | Fewest parts |
| D12 | Build the four surfaces in the prototype first (web and `/mobile`), then send each screen and state to Figma. | Figma follows the prototype |
| D13 | The flow demo is a reference for behaviour and content only. | The ticket says so |
| D14 | The lesson feed gets its subtitles menu in this work. The three-dot button in the player opens it. The menu lists the content languages. | Bruno, 17 December 2026. Production has this menu |
| D15 | A screen that production has and the prototype does not have is build work, not a blocker. This applies to the lesson in preview, the subtitles and the app onboarding. | Bruno, 17 December 2026 |
| D16 | A change in the lesson feed subtitles menu applies to that lesson only. It does not change the Content Language setting. The next lesson starts in the Content Language setting again. | Bruno, 17 December 2026 |

Rejected: a helper line in the selected language; the Language step before "Your Role"; a manual refresh or a blocked preview; a Report button in the preview; Language as a profile settings item or a form field; a Content tab sentence about the onboarding setting; Figma only, or admin surfaces only.

### The user journey

**Learner.** When they first sign in, or their needs change, the Learner wants to choose their content language so they can learn and take tests in it without a request to an Admin and without a loss of progress.

![User journey](./2026-12-17-DES-383-learner-content-language.journey.svg)

Editable version in Claude Design: [DES-383 user journey](https://claude.ai/artifact/HULdZf37yhDfgJosRYVgJt)

1. **Trigger** - Onboarding (web and app). A new learner completes "Your role". *Branch: the tenant has no content languages, or the onboarding setting is off. Onboarding is as today. The learner counts as English and starts at step 4 when they want.*
2. **Orient and decide** - "Your language" step. The learner reads the helper and the list. English is first and selected. Each other option shows the native name with the English name below.
3. **Act** - The learner selects a language and then "Continue". The language is saved. Onboarding goes on to the next step.
4. **Trigger** - Any learner page, later. The learner wants a different language. *Branch: a learner who completed onboarding before this change starts here; nothing sends them back.*
5. **Orient** - Web: the account menu shows "Content Language" with the current language, below Edit Profile. Under 600px: the item is in the More menu. App: Account settings, Preferences, "Content Language" row. *Branch: no content languages, so no item and no row.*
6. **Decide** - Web, at each width: the "Content language" modal. It says that the language is for lesson subtitles and course questions, that menus and buttons stay in English, and that progress and scores stay the same. The current language is selected in the list. App: a Content Language screen with the same text.
7. **Act** - Web: the learner selects a language, then "Save". "Cancel" closes the modal with no change. App: a tap saves.
8. **Confirm** - The modal closes. A short toast confirms the change. The item shows the new language. The next lesson and questions use it. *Branch: an assessment is open. The learner closes it first, because the account menu is behind the assessment (D10).*

**Admin.** When a course is ready for learners in other languages, the Admin wants to preview it in each content language so they can find translation problems first without a change to their own language or to a learner's.

1. **Trigger** - Course page (admin), "Preview" button.
2. **Orient** - Course preview. The banner shows "Preview mode" and a "Preview language" dropdown set to English. *Branch: no content languages, so no dropdown; the preview is as today.*
3. **Decide** - The Admin opens the dropdown. It lists English and the tenant's content languages. *Branch: the language they want is not in the list. The Content tab in Account & Settings shows the tenant's languages and says to contact 5Mins support.*
4. **Act** - The Admin selects a language.
   - *Translated:* subtitles and questions show in it at once.
   - *Not translated yet:* a notice shows. Subtitles are in the language; questions are in English. When the translation is ready, the questions change and the notice goes away. The Admin does nothing.
   - *Translation fails:* the dropdown goes back to the language shown before. A warning says so, with "Try Again" and the support route.
5. **Act** - The Admin opens a lesson, a quiz, an assessment and a situational test. The dropdown and any notice stay on screen in the player (blocker 1).
6. **Confirm** - The Admin sees the course as a learner in that language sees it. One line says how to report a problem. The Admin closes the preview. The Content Language item in their own account menu did not change.

### Acceptance criteria

**Design criteria (DES-383, "What to design", verbatim)**

- **Onboarding "Your Language" step** (learner web and learner mobile app): a new step after "Your Role", shown only when the tenant has the onboarding language setting turned on. It lists English and the tenant's content languages, and the learner picks one. Mirror the existing "Your Role" step.
- **Language in profile settings** (learner web and learner mobile app): a new setting where learners see their language and change it. The choices are English and the tenant's content languages. It is shown only for tenants with content languages turned on. Changing it keeps progress and scores.
- **Language picker in course preview** (admin web): a dropdown listing English and the tenant's content languages, shown only for tenants with content languages turned on. The Admin chooses a language and sees the course as a learner in that language would, with subtitles and questions. States: English (the default); a language that is already translated; a language still being translated, where questions show in English until the translation is ready. Previewing doesn't change the Admin's own language.
- **Content tab in Account & Settings** (admin web): the "Content access" tab is renamed "Content". Below the existing "Allow content download" setting, tenants with content languages get a read-only "Content languages" section listing English (Original) and the tenant's content languages, with "To add a language, contact 5Mins support." Admins can't add or remove languages or turn on the onboarding step here; Super Admins do both in Backoffice. Tenants without content languages see the tab as today, under its new name.

**DEV-5535: Onboarding asks learners for their language when the tenant turns it on (verbatim)**

- AC1: A tenant setting, "Ask learners for their language during onboarding", is off by default. Super Admins turn it on or off in Backoffice, next to the tenant's content languages. Customer admins can't change it.
- AC2: When it is on, new learners see a "Your Language" step after "Your Role" on web and the app, listing English and the tenant's content languages.
- AC3: The language chosen in onboarding becomes the learner's language.
- AC4: Learners who finished onboarding before the step was added are not sent back through onboarding. They can set their language in their profile settings.
- AC5: When the setting is off, onboarding is unchanged.
- AC6: People who have no language, including everyone who existed before this change, count as English.
- AC7: In Account & Settings, the "Content access" tab is renamed "Content". For tenants with content languages turned on, it has a read-only "Content languages" section listing English (Original) and the tenant's content languages, with the line "To add a language, contact 5Mins support." Admins can't add or remove languages or change the onboarding setting there.

**DEV-5541: Learners change their language in their profile settings (verbatim)**

- AC1: Learners can change their language in their profile settings on web and the app, choosing from English and the tenant's content languages.
- AC2: Their progress and scores stay as they were.
- AC3: The language setting is shown only for tenants that have content languages turned on.

**DEV-5560: Admins preview a course in a content language (verbatim)**

- AC1: The course preview has a language dropdown listing English and the tenant's content languages, whatever the number of languages. It is shown only for tenants with content languages turned on.
- AC2: Choosing a language shows the lesson subtitles and questions as a learner in that language would see them.
- AC3: If the course isn't in that language yet, choosing it translates the course. Questions show in English until the translation is ready.
- AC4: Previewing doesn't change the Admin's own language or any learner's.

Note: D2 and D3 put the web setting in the account menu. The "profile settings" wording in DES-383, DEV-5535 AC4 and DEV-5541 needs an update (phase 13).

### Out of scope

The quiz, assessment and situational test screens; Backoffice (the onboarding setting, content languages, the correction form); Admins who set a person's language (invite, profile, CSV, People list); Admins who edit translations; review before translations go live; platform screens in other languages (buttons, menus, navigation, emails); course and lesson titles and descriptions; a Report button in the preview.

---

## 2. Research

Full notes are in the research file. The 34 research screens are in Figma: [Research screens](https://www.figma.com/design/95QLAxXAZoqpasilr3poZm/Account---Settings?node-id=9278-29). Prior art informs the design. It does not change the decisions or the design system.

### Language choice in onboarding

| Source | What it does | Verdict |
|---|---|---|
| [W3C Internationalization](https://www.w3.org/International/questions/qa-navigation-select) | Write each language name in its own language and script. A description in the page language is optional, for example "日本語 (Japanese)". A globe icon is a known sign | **Adopt:** native name first, English name as support text, `Global` icon. Agrees with D1 |
| [Workday Learning](https://doc.workday.com/admin-guide/en-us/human-capital-management/learning/learning-setup-and-maintenance/learner-experience/set-up-language-preferences-for-learning-recommend.html) | A tenant check box turns language preferences on. Learners then set their own languages | **Adopt:** tenant gate plus learner choice. **Reject:** no content when nothing matches; 5Mins shows English |
| [SafetyCulture](https://help.safetyculture.com/003626) | A learner chooses a language before a course. Progress stays when the language changes | **Adopt:** tell the learner that progress is kept |

### Language in the account or profile

| Source | What it does | Verdict |
|---|---|---|
| [Sana, course editions](https://help.sana.ai/en/articles/77217-course-editions) | The learner gets the course edition that matches the profile language. The default edition is the fallback. A dropdown on each course also changes it | **Adopt:** match by profile language, with a fallback. **Reject:** a choice on each course; one language for each person |
| [Adobe Learning Manager](https://elearning.adobe.com/2024/05/how-to-change-the-interface-language-and-content-language-to-your-preferred-language-in-the-adobe-learning-manager-as-a-learner/) | Profile Settings from the profile menu. Interface Language and Content Language are two settings. Save, then a confirmation popup | **Adopt:** the copy says that the setting is for content. **Reject:** Save and the popup |
| [Docebo community](https://community.docebo.com/product-q-a-7/preferred-language-change-11667) | My Profile, Preferences, Language dropdown, Save Changes. Shown only if an admin setting allows it | **Adopt:** the tenant gate (AC3). **Reject:** Save button |
| [TalentLMS](https://help.talentlms.com/hc/en-us/articles/9652290507036-How-can-users-view-your-portal-in-their-preferred-language), [Cornerstone](https://ready.csod.com/clientimg/ready/emailUploads/User%20Guides/Change_Portal_Language_From_english.pdf) | A profile form field with Save. Cornerstone also needs a new login | **Reject.** Not read directly (bot check, PDF) |
| [360Learning](https://support.360learning.com/hc/en-us/articles/41554975559700) | The course shows in the profile language, or in the course default language | **Adopt:** the fallback. Not read directly (HTTP 403) |

No product in this set saves a language at once from the account menu. D2 is faster than each of them.

### Preview in a language, with a wait and a failure

| Source | What it does | Verdict |
|---|---|---|
| [Sana, translating courses](https://help.sana.ai/en/articles/71707-translating-courses) | A notification shows while the translation runs, and the author continues to work. Failed languages have a "Retry". An editions dropdown changes the language in the editor. Translations need a review before go-live | **Adopt:** notice in place, a retry, one dropdown. **Reject:** a separate jobs page; review before go-live (out of scope) |
| [Qualtrics](https://www.qualtrics.com/support/survey-platform/survey-module/survey-tools/translate-survey/) | The survey preview has a language dropdown in the top right corner | **Adopt:** direct precedent for DEV-5560 AC1 |

Sana and SafetyCulture translate first and then ask for a review. No source showed a preview that translates on demand, or one that goes back after a failure. D7 and D8 have no direct precedent; phase 8 must test them with care.

### Read-only settings that point to support

Only Mobbin gave a useful example (7shifts, below). The LMS help pages did not show this pattern.

### Mobbin

| Screen | What it does | Verdict |
|---|---|---|
| [Amazon Alexa](https://mobbin.com/screens/4e81e0f3-64bb-4e1e-82a6-67a9abdaea69) | Setup step: radio list of languages and one Continue button | **Adopt** for the onboarding step |
| [Notion](https://mobbin.com/screens/efd159f7-2317-46c1-bca2-bfc495769903), [Manus](https://mobbin.com/screens/a1212ac5-7afb-493d-9855-28d7ffe9d3d1) | Native name with the English name below; a tick on the current one | **Adopt** for each list |
| [Biosites](https://mobbin.com/screens/4f14a6d0-ca63-4797-8062-2a4b4cc58517) | One menu holds Language (globe icon), a Dark Mode toggle and Log Out. Language opens a list with flags, Cancel and Save | **Adopt:** the placement (D2). **Reject:** Save and flags |
| [ElevenLabs](https://mobbin.com/screens/fa6fce5c-2cb1-487a-90a1-ef0800ad72eb) | The language row shows the current value | **Adopt** for the menu item |
| [Speak](https://mobbin.com/screens/39cab7f1-afa4-4cc0-9a02-015b973c29ce), [Coinbase](https://mobbin.com/screens/5544d159-8286-4c2d-8b33-154dc1bd0f55) | App: the Settings row opens an own screen with the full list; a tap saves | **Adopt** for the app (D5) |
| [Docusign](https://mobbin.com/screens/2d6c6db1-799e-48a1-8631-2a084d555a5e), [Substack](https://mobbin.com/screens/af6c0a3c-e18f-4315-ac99-8f523c284392) | A labelled dropdown in the preview bar sets whose view is on screen | **Adopt:** the labelled dropdown stays in the preview bar |
| [Arcade](https://mobbin.com/screens/3f6038f3-8c43-4b68-82a3-6ed23f0331ee) | A language dropdown in the preview; the default is the original | **Adopt** |
| [Air](https://mobbin.com/screens/f3726c2d-0cc1-4b10-81a9-c0ff71a80aad) | A "Translating" status on the item; a review panel | **Adopt:** status in place. **Reject:** the review panel |
| [Lyssna](https://mobbin.com/screens/a8dc48c1-23f8-4133-8d65-95c3be33a1a7) | Inline error banner: try again or contact support | **Adopt** for the failure warning (D8) |
| [Synthesia](https://mobbin.com/screens/fddac9d3-2f38-4d7e-bbd7-a1156ba68450) | Dialog with two ways forward: continue without, or try again | **Adopt:** the alternatives. **Reject:** a dialog and a vague title |
| [7shifts](https://mobbin.com/screens/a92ba631-0c56-4cdb-b1e9-5d0e34c15944) | Read-only fields with a line that sends the admin to support | **Adopt** for the Content tab (D11) |

Mobbin showed no language item that opens a flyout from an account menu.

### Build For Mars

| Lesson | Principle | Use here |
|---|---|---|
| [Publishing on Figma Make](https://builtformars.com/ux-bites/publishing-on-figma-make) | Say that work can continue while a process runs | The notice says what the Admin sees now (D7) |
| [Is this taking too long?](https://builtformars.com/ux-bites/is-this-taking-too-long) | Give help when a wait is longer than a few seconds | A risk to test: the notice has no next step if translation is slow |
| [Asana needs to be reloaded](https://builtformars.com/ux-bites/asanas-needs-to-be-reloaded) | An error gives a next step and a route to support | The warning has "Try Again" and names support (D8) |
| [Contrast warning](https://builtformars.com/ux-bites/contrast-warning) | Warn in place, then confirm when the problem is gone | Supports a signal when the translation is ready (still open) |
| [How clever design can reduce anxiety](https://builtformars.com/cheatsheets/anxiety) | Reassure at the moment of a change | The toast says that progress and scores stay the same |

Build For Mars gave nothing on a language choice in onboarding.

---

## 3. Implementation

### Blockers

Settle these before feature code. Each one has a recommendation.

1. **The prototype preview cannot open a lesson, and the prototype player has no preview state. This is a prototype gap only.** In production, the preview opens a lesson from the course (Bruno, 17 December 2026). DEV-5560 AC2 is buildable in production. The prototype must copy the production behaviour before phase 7. Recommendation: lesson rows open in the admin preview; the preview state and the language go with the Admin into `/courses/:id/feed`; the dropdown, the notice and the warning show in the course page banner and in the player top bar. Bruno gives a production screenshot of a lesson in preview and confirms the dropdown placement in the player.
2. **The prototype has no subtitles. This is a prototype gap only, and it is build work (D14).** In production, the three-dot button on the lesson feed opens the subtitles. The prototype has the three-dot button, but it is inert (`CourseFeed.tsx`, "More (coming soon)"). Phase 6b builds the menu and the caption line. One input is necessary first: Bruno gives a screenshot of the production three-dot menu and subtitle list.
3. **The app prototype has no onboarding and no "Your Role" screen. This is a prototype gap only, and it is build work (D15).** Web onboarding is built at `/onboarding`. Phase 6 builds "Your Role" (static) and "Your language" as two app screens. One input is necessary first: Bruno gives the Figma link or production screenshots of the app "Your Role" step.
4. **The "Content access" card is not in the prototype.** The tab rename is buildable now; the new section needs the card above it. Recommendation: Bruno gives the Figma link. Rebuild the card on the `CpdSettings` pattern.
5. **Closed by D2 (17 December 2026).** The Content Language item opens a modal on the shared `ConfirmModal`, so no flyout is necessary. One part stays: `ProfileMenu` has no doc. Phase 11 adds it.
6. **Closed by D2 (17 December 2026).** The More menu item opens the same modal. No list opens in the menu.
7. **`selection-controls.md` limits Radio to 2 to 6 options.** A tenant can have more languages. Recommendation: Divjot gives the largest number for a tenant. Use the radio list up to six options. Above six, Bruno rules: a list that scrolls, or `Dropdown` with `searchable` as the doc says.
8. **The app Weekly Goal screen is not built, so D5's "same pattern" cannot be checked.** Recommendation: an own screen with the detail top nav and a `Radio` list; a tap saves. Bruno gives the production Weekly Goal screenshot.

### Phases

Proposed copy is in the Change column. Journey steps are L1 to L8 (Learner) and A1 to A6 (Admin).

| # | Change | Verifies it | ACs | Steps |
|---|---|---|---|---|
| 1 | **Data and demo toggles.** New store `src/data/contentLanguage.ts` on the `cpd.ts` pattern: tenant languages (demo: Français, Español, Português, Polski), "content languages" switch, "ask in onboarding" switch (off by default), the learner's language (default English), translated languages for each course, "next translation fails" switch. `DemoSwitcher` gets the three switches as prototype chrome | Vitest: defaults are off and English; each switch updates a reader | DEV-5535 AC1, AC5, AC6; DEV-5541 AC3; DEV-5560 AC1 | All branches |
| 2 | **Onboarding step (web).** Insert after "Your role" when both switches are on. Title: "Your language". Helper: "Choose the language for your lesson subtitles and course questions. You can change it later." `Radio` list in a `radiogroup`: "English" first and selected; then "Français" with "French" below, and so on. Footer as today ("Continue"). Dark only, like the rest of onboarding | E2E: switch on, the step shows after "Your role" and the progress dots show six; select Français, "Continue"; the account menu shows Français. Switch off: five steps as today | DEV-5535 AC2 (web), AC3, AC5 | L1 to L3 |
| 3 | **Account menu item and modal (web).** Below Edit Profile: `Global` icon, "Content Language", and the current native name at the right. The item closes the menu and opens a `ConfirmModal` with `closable`. Title (`SectionHeader`): "Content language". Text: "This language is for lesson subtitles and course questions. Menus and buttons stay in English. Your progress and scores stay the same." `Radio` list as in phase 2; the current language is selected. Buttons: "Cancel" (tertiary) and "Save" (primary). "Save" closes the modal and shows a success toast: "Language changed to Français". The item is hidden when the tenant has no content languages. It is locked while an Admin impersonates a learner (`ImpersonationLock`, "change the language"; still open) | E2E: open the modal, select Español, "Save"; the toast shows; the item shows Español; course progress is the same before and after. "Cancel", the close X, Escape and the backdrop each close the modal with no change. Keyboard pass; focus goes back to the menu button. Switch off: no item. Light and dark | DEV-5541 AC1 (web), AC2, AC3; DEV-5535 AC4 | L4 to L8 |
| 4 | **More menu item (under 600px).** "Content Language" with the current value, directly above Dark Mode. It opens the same modal as phase 3 | E2E at 375 x 667: open the modal and change the language; the modal and the toast show inside the viewport. With the largest demo list, the list scrolls and the buttons stay in view | DEV-5541 AC1 (web) | L5 to L8 |
| 5 | **App: Settings row and Content Language screen.** Preferences: "Content Language" row with the value and a chevron, after Weekly Goal. The screen has the detail top nav "Content Language", the same text as the modal ("This language is for lesson subtitles and course questions. Menus and buttons stay in English. Your progress and scores stay the same."), and the `Radio` list. A tap saves; the toast "Language changed to Português" shows in the app variant. Dark only | E2E at `/mobile`: open the row, tap Português, toast shows, go back, the row shows Português | DEV-5541 AC1 (app), AC2, AC3 | L5 to L8 |
| 6 | **App: onboarding screens** (reference from blocker 3). Build "Your Role" (static), then "Your language". Same title, helper and list as phase 2, in the app frame | E2E at `/mobile`: the step shows after "Your Role" only when the switch is on | DEV-5535 AC2 (app), AC3 | L1 to L3 |
| 6b | **Lesson feed: subtitles menu** (reference from blocker 2). Make the three-dot button in the player live. It opens a menu with "Subtitles" and the current value. The list has "Off", "English" and the tenant's subtitle languages. One caption line shows over the lesson still in the selected language. The learner's Content Language setting is the default. A change in this menu applies to that lesson only (D16). Build to `listbox.md`; the three-dot button gets a Tooltip on web | E2E: set Language to Français, open a lesson; the caption is in French and the menu shows Français. Select Español; the caption changes and the Content Language item still shows Français. Open the next lesson; the caption is in French again. Select Off; the caption goes away. Keyboard pass | DEV-5560 AC2 (subtitles); DEV-5541 AC2 | L8, A5 |
| 7 | **Preview: dropdown, English and translated states.** In `.pcd-preview-banner`: `Dropdown` `size="sm"`, `labelPlacement="start"`, label "Preview language", options with the native name and the English name as `description`. Default English. A second banner line shows for a language other than English: "To report a translation problem, contact 5Mins support." Lesson rows open; the state goes into the player (blocker 1). Français is translated in the demo data: the caption line and the questions show in French at once | E2E: select Français on the course page, open a lesson, a quiz and an assessment; each shows French text and the dropdown shows Français. The Admin's own Content Language item still shows its earlier value | DEV-5560 AC1, AC2, AC4 | A1 to A6 |
| 8 | **Preview: translation in progress, ready, failed.** Polski is not translated in the demo data. On selection: `Alert type="Callout"` with an icon, "The translation into Polski is in progress. Questions show in English until it is ready." After about three seconds the questions change and the notice goes away. With the "fails" switch on: the dropdown goes back to the earlier language and `Alert type="Alert"` shows. Title: "The preview did not change to Polski". Text: "The translation failed. The preview is still in Français. Try again, or contact 5Mins support." Button: "Try Again". The Admin can close the warning | E2E: select Polski on a question screen; an English question and the notice show; Polish text replaces the English text with no reload; the notice is gone. Failure: the dropdown shows the earlier language; "Try Again" starts the translation again | DEV-5560 AC3 | A4 |
| 9 | **Content tab.** Rename the tab to "Content". Rebuild the "Content access" card (blocker 4). Below the toggle, a read-only section: title "Content languages"; `Badge type="informative"` for "English (Original)", then "Français (French)" and the others; the line "To add a language, contact 5Mins support." No description line (D11). No section when the switch is off | E2E: switch on, the section lists the tenant's languages and has no control; switch off, the tab shows the card only. Light and dark | DEV-5535 AC7 | A3 branch |
| 10 | **Theme and quality pass.** Web in light and dark (onboarding stays dark only). App in dark only. Each new control has a `:focus-visible` ring. `pnpm build` (runs `pnpm lint:css`), `pnpm test`, `pnpm test:e2e`, then `/test-feature` on the four surfaces | All commands pass; no raw colour or font size; no dead control | All | All |
| 11 | **DS docs.** `navigation.md`: add `ProfileMenu` with the Content Language item, in the account menu and in the More menu. `confirm-modal.md`: the Content language modal as a short modal example. `mobile.md`: the Content Language screen and its row. `alerts-toast.md`: the preview notice and warning as examples | Doc review against the built screens | None | None |
| 12 | **Figma hand-off.** `figma-ship` for each flow, then `figma-eval`. One section for each flow, with a light row and a dark row; the app and onboarding are dark only. Include each state: both tenant switches on and off, English, translated, in progress, ready, failed, impersonation lock, and the modal at 375px | `figma-eval` passes with no missing state | Deliverables | All |
| 13 | **Ticket wording.** Run `/ticket-sync DES-383`. Change only the "profile settings" parts to the account menu (web) and Settings (app). Send the same wording to Divjot for DEV-5541 and DEV-5535 AC4. Do not replace a full description | Bruno approves each change | DEV-5541 AC1 wording | None |

### Risks to watch during build

- **Two language controls on one screen.** The preview page also shows the Admin's own Content Language item in the sidebar. The label "Preview language" keeps them apart. Test that a change in one does not change the other (AC4).
- **The language can read as the platform language.** The product PRD states this risk. The item is named "Content Language". The modal, the onboarding helper and the app screen each say that menus and buttons stay in English.
- **The change can look late.** After a change, a course with no translation yet shows English questions for some seconds. No learner notice is in scope.
- **A slow translation.** "Seconds" is not confirmed. If it takes longer, the notice stays with no next step. Test the real time before sign-off of the copy.
- **Right-to-left names and text.** Arabic or Hebrew names must show correctly in each list. Translated question text in these languages shows inside English chrome.
- **Shared CSS.** `.profile-menu` classes serve both menus. Prefix each new class and search for the name first. `ProgramCourseDetails.tsx` also serves the learner course page and the builder preview; show the dropdown in the admin preview only.
- **Progress dots.** `Progress` reads `STEPS.length`. The count must follow the switch.
- **Existing learners get no prompt (AC4).** They find the setting only if they open the account menu. No announcement is in scope.
- **Engineering events.** DEV-5535 and DEV-5541 each add a Mixpanel event with the language. The prototype does not show them.

### UX audit

Verdict: **Ready after plan fixes** (ux-auditor, 17 December 2026). Full audit: [UX audit](./2026-12-17-DES-383-learner-content-language.ux-audit.md).

| Flow or screen | Score |
|---|---|
| Onboarding "Your language" step (L1 to L3) | 7/10 |
| Web account menu and flyout (L4 to L8) | 5/10 |
| More menu under 600px (L5 to L8) | 4/10 |
| App Settings row and Language screen (L5 to L8) | 7/10 |
| Course preview and player (A1 to A6) | 4/10 |
| Content tab (A3 branch) | 7/10 |
| Journey diagram | 7/10 |

The audit found three places where progress stops. The admin preview locks each row after the first lesson, and the player has no preview state. The toast in phase 3 is too long for the `Toast` component and is not true while a course has no translation. The setting is in a menu, but the need shows in the player.

Changes to the plan after the audit (Bruno, 17 December 2026). The scores above are for the plan before these changes.

- The web flyout is now the "Content language" modal (D2, phases 3 and 4). This acts on recommendations 1 (short toast), 3 (app text), 7 (scope before the choice) and 13 (list in the More menu).
- The lesson in preview, the subtitles menu and the app onboarding are build work (D14, D15, phases 6, 6b and 7). This acts on recommendation 12.
- D16 gives the rule for the subtitles menu. This acts on the first part of recommendation 17.
- The other recommendations wait for Bruno's ruling.

### Still open

The ticket wording for "profile settings" (phase 13); the other items in the three-dot menu, which stay inert until Bruno gives the production screenshot; subtitles in the preview on a tenant's own lesson with no track in the language (recommend: subtitles off, as the product PRD says, with no notice); the D6 assumption that no "Not translated yet" marker is necessary; the dropdown label "Preview language" in place of the demo's "Viewing as"; a toast when the translation is ready, "The Polski translation is ready" (recommend yes, because the course page shows no other change); English selected by default in onboarding (recommend yes, AC6); the step title "Your language" in sentence case, as "Your role" is in the prototype; the order of the languages (recommend English first, then A to Z by English name); the Badge text "Français (French)"; a link or address for 5Mins support in the three support lines; the lock on the Content Language item under impersonation (recommend yes); what a learner sees if a Super Admin removes their language (recommend English); the largest number of languages for a tenant (blocker 7); the real translation time.
