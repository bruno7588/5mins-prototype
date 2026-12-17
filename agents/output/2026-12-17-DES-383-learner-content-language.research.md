# DES-383 research: learner content language and admin preview

Supporting research for `2026-12-17-DES-383-learner-content-language.md`. Collected on 17 December 2026. The 34 screen images are in Figma: [Research screens](https://www.figma.com/design/95QLAxXAZoqpasilr3poZm/Account---Settings?node-id=9278-29). The numbers in brackets in the tables are the screen numbers. Eleven sources have no image; section 3 gives the reasons. In Figma, the two Sana screens and the Adobe screen show only the relevant part of the page.

---

## 1. Internal research (prototype code and design system)

### Surfaces the ticket touches

| Surface | Route | File / component | What is there today |
|---|---|---|---|
| Onboarding (web) | `/onboarding` (`src/App.tsx`) | `src/pages/onboarding/Onboarding.tsx` (`STEPS`, `StepDef`), `steps/StepRole.tsx`, `Progress.tsx`, `types.ts` (`OnboardingData`, `StepProps`) | Five steps: "Let's get started!", "Your role", "Just a few more details", "Your Personalised Upskilling Plan", "Tools & Life Skills". Each step has `title`, `subtitle`, `primaryLabel`, `Body`, `isValid`, `scrollable`. The footer has a back arrow and a `Button` "Continue". `Progress` reads `STEPS.length`. The page is dark only (`.onboarding` uses `--neutral-900`). `OnboardingData` has no language field. The steps differ from production (Get Started, Your Role, Skills, Interests, Weekly goal, Required fields, Finished). |
| "Your role" step | `/onboarding` | `steps/StepRole.tsx` | `RoleSearch` plus three experience `Chip`s. Subtitle: "Tell us about your role and we'll show the lessons most relevant to you". |
| Onboarding (app) | `/mobile` | `src/pages/mobile/MobileApp.tsx` | **No onboarding flow.** Log Out goes to the web `/onboarding`. There is no app "Your Role" screen to mirror. |
| Account menu (web) | sidebar, all learner and admin pages | `src/components/ProfileMenu/ProfileMenu.tsx` + `.css` | Items in order: Edit Profile (`User` icon, closes the menu only, no destination), Saved content (`/saved`), Dark Mode (`role="menuitemcheckbox"`, `Toggle size="sm"`, acts in place, menu stays open), Log out. Icons are 20px Linear in `--text-primary`. The menu opens upward from the profile card. It uses `--border` and a custom shadow; `listbox.md` asks for `--border-elevated` and `--shadow-l`. While an admin impersonates a learner, the menu shows the learner. |
| More menu (web, under 600px) | bottom tab bar | `src/components/LearnerMobileNav/LearnerMobileNav.tsx` + `.css` | Items: Admin, Your Workspace, Saved content, Knowledge Hub (disabled), Dark Mode (toggle), Log Out. The menu is 240px wide, opens upward and reuses `.profile-menu` classes. Icons are 24px Bold. No Edit Profile item. |
| Flyout precedent | `/your-courses` | `src/pages/your-courses/components/AddContentMenu/AddContentMenu.tsx` | The only flyout in the prototype. Page-local. A 240px menu with a 240px sub-list that opens on hover, flips near an edge, and uses `ArrowRight2`. Not a shared component. |
| Settings (app) | `/mobile`, Account settings | `src/pages/mobile/AccountSettingsScreen.tsx` (`SECTIONS`), prefix `m-acct-` | Preferences group: Role ("Customer Support"), Your Skills, Update Interests, Weekly Goal ("Casual"). Each row has a label, an optional value and a chevron. The rows are display only; their screens are not built, so the Weekly Goal list pattern cannot be read from code. |
| Course preview (admin) | `/courses/admin-preview` | `src/pages/your-courses/CourseDetails.tsx` (line 750, secondary `Button` "Preview" with `Eye`), `src/pages/courses/ProgramCourseDetails.tsx` (line 141 `adminPreview`, line 264 `.pcd-preview-banner`) | The preview is the learner course page with a banner (`role="status"`): "Preview mode - Your progress here won't affect your enrolment or analytics." The banner is page-local CSS; no DS doc covers it. Lesson rows do not open in the admin preview. Situational test rows open the feed without the preview state. The sidebar with `ProfileMenu` stays on screen. |
| Course feed (player) | `/courses/:id/feed` | `src/pages/course-feed/CourseFeed.tsx`, `src/data/courseFeed.ts` | Full-screen feed with `cf-topbar` (Close, title, progress ring). It plays lessons, lesson quizzes, assessments and situational tests. The lesson video is a still image. The feed does not know about the preview. |
| Subtitles | none | none | A search for subtitles, captions, `textTrack` and `<track` in `src` returned nothing. The prototype has no subtitle menu and no captions. |
| Account & Settings | `/account` | `src/pages/account/Account.tsx` (`TABS`, key `content-access`, label "Content Access") | Only Layout, Audit Log and CPD render. Content Access shows the placeholder "This section isn't part of this prototype yet." The "Content access" card and its "Allow content download" toggle are not built. `src/pages/account/components/CpdSettings/CpdSettings.tsx` is the nearest built settings card. |
| Tenant settings | none | `src/data/cpd.ts` (`getCpdEnabled`, `setCpdEnabled`, `useCpdEnabled`), `src/prototype/DemoSwitcher/DemoSwitcher.tsx` | The CPD switch is the model: a module store read with `useSyncExternalStore`. The demo switcher has no tenant toggles today. It is prototype chrome, not product UI. |

### Design system components to use

| Need | Component (`src/components/`) | Doc | Notes |
|---|---|---|---|
| Onboarding options | `Radio` | `selection-controls.md` | `Radio` takes a text label only. A two-line option (native name, English name) needs a wrapping `<label>`. The doc says Radio is for 2 to 6 options and that a long list uses a Dropdown. |
| Menu item with a value and a chevron | none shared | `listbox.md` | The doc lists the slots "Icon right / chevron: `ArrowRight2` for submenu" and "Helper text + chevron, right-aligned". Both are in Figma only. `ProfileMenu` has no doc (`navigation.md` says so). |
| Flyout list | none shared | `listbox.md` | Container and item values are in the doc. A selected plain row uses `--secondary-500` with `--text-on-selected`. Arrow-key movement is not built. |
| Confirmation of a change | `Toast` (`useToast`, `show(type, message)`) | `alerts-toast.md` | Label only, no action, 5 seconds. A full-width variant exists for the app. |
| Preview picker | `Dropdown` (`size="sm"`, `label`, `labelPlacement="start"`, option `description`, `searchable`, `menuAlign`) | `dropdown.md` | Works for any number of options. |
| Translation notice | `Alert type="Callout"` with `icon` | `alerts-toast.md` | Neutral notice. `AIWorkingCard` is for AI work that lands in place; it does not fit a notice above existing content. |
| Failure warning | `Alert type="Alert"` with `icon`, `title`, `message`, one `button`, `onClose` | `alerts-toast.md` | The component allows one action only. Other ways forward go in the message text. |
| Language labels in the Content tab | `Badge type="informative"` | `badges.md` | Read-only values use Badge, not Chip. |
| Settings card | pattern of `CpdSettings` | `cards.md` | Card surfaces have no border. |
| App list screen | `MobileTopNav variant="detail"`, `Radio` | `mobile.md` | The doc says: short option sets go in a `BottomSheet`; long work gets its own screen with a back control. Minimum touch target and the pressed state for rows are not specified yet. |
| Lock under impersonation | `ImpersonationLock` | `impersonation-banner.md` | Tooltip: "You can't {action} while impersonating". |
| Icon | `Global` (iconsax-react) | `find-icon` | `Translate`, `LanguageSquare` and `LanguageCircle` also exist. `Global` is in use five times already. |

**Components with no doc or no shared code:** the menu flyout (submenu); `ProfileMenu`; the preview banner; a mobile app list row with a selection mark. The PRD lists each one as a blocker or an open question. It does not propose a new component.

### Copy rules that apply (5mins-copy-review)

- Buttons, nav items and tabs use Title Case. All other copy uses sentence case, menu options and toasts included.
- A toast is one short, specific statement. It does not repeat what the screen shows.
- An error says what happened and how to recover. It does not blame the person. "Something went wrong" is not allowed.
- The app says "tap". British spelling. "learner" and "admin" are the approved terms.
- STE100: one idea in each sentence, active voice, simple tenses.

### Proposed copy and the reason for each

| Place | Copy | Reason |
|---|---|---|
| Onboarding title | Your language | Sentence case, same form as "Your role" in the prototype. The ticket writes "Your Language". |
| Onboarding helper | Choose the language for your lesson subtitles and course questions. You can change it later. | Names the two things that change. Does not name a place, because the place differs on web and the app. |
| Option | Français, with "French" below. English shows "English" only. | Native name first (decision 1, W3C). |
| Menu item | Language, with the current native name at the right | The decision fixes the item. The value shows the state without a click. |
| Toast after a change | Subtitles and questions now show in Français. Your progress and scores stay the same. | Says the scope (not menus) and covers DEV-5541 AC2. |
| App row | Language, value "Français" | Same form as Weekly Goal. |
| App list helper | Used for lesson subtitles and course questions. Menus and buttons stay in English. | Answers the stated product risk at the point of choice. |
| Preview dropdown label | Preview language | "Viewing as" suits a person or a role. "Language" alone can read as the Admin's own setting. |
| Translation notice | The translation into Polski is in progress. Questions show in English until it is ready. | States the cause and what the Admin sees now. |
| Translation ready (toast, open) | The Polski translation is ready | A short statement of the result. |
| Failure warning title | The preview did not change to Polski | States what happened. |
| Failure warning text | The translation failed. The preview is still in Français. Try again, or contact 5Mins support. | States the cause, the current state and two ways forward. The button "Try Again" is the third. |
| Report line | To report a translation problem, contact 5Mins support. | Same form as the Content tab line. |
| Content tab | Tab "Content". Section title "Content languages". Badges "English (Original)", "Français (French)". Line "To add a language, contact 5Mins support." | DEV-5535 AC7. The English name helps an admin who cannot read the native name. |

---

## 2. Prior art

### Sana Labs (closest comparator)

Sources: [Course editions](https://help.sana.ai/en/articles/77217-course-editions), [Translating courses](https://help.sana.ai/en/articles/71707-translating-courses). Screens 21 and 22.

- Sana keeps one "edition" of a course for each language. The learner gets the edition that matches the language in their profile.
- If no edition matches, the learner gets the default edition.
- A learner can also change the language of one course from a dropdown on the course overview.
- An admin starts a translation in the editor. A small notification shows at the bottom right while it runs. The admin can continue to work. The help page says a course is generally ready in 1 to 2 seconds, and that AI translation can take longer.
- If some languages fail, the admin opens the background job, reads the reason and selects "Retry" for the failed languages only.
- An editions dropdown at the top left of the editor changes the language on screen.
- Translations do not go live by themselves. The admin reviews them first.
- The pages do not describe a learner-view preview in a language. They do not say where the learner sets the profile language.

Verdict: adopt the match by profile language with a fallback, the notice in place, the Retry on failure, and one dropdown for the language. Reject a language choice on each course (5Mins gives one language to each person), a separate background jobs page, and review before go-live (out of scope in the epic).

### Adjacent LMS and HR tools

| Product | What it does | Source | Read directly? |
|---|---|---|---|
| 360Learning | A course shows in the learner's profile language. If the course has no version in it, the course default language shows. | [Help article](https://support.360learning.com/hc/en-us/articles/41554975559700), [Globalization page](https://360learning.com/solution/globalization) | No. HTTP 403 and a bot check. Search summary only. |
| Adobe Learning Manager | The learner opens Profile Settings from the profile menu. Interface Language and Content Language are two settings. The learner selects Save, then OK in a confirmation popup. | [Adobe eLearning community](https://elearning.adobe.com/2024/05/how-to-change-the-interface-language-and-content-language-to-your-preferred-language-in-the-adobe-learning-manager-as-a-learner/) (screen 25) | Yes |
| Docebo | Community answers: My Profile, Preferences, a Language dropdown, Save Changes. The learner sees the setting only if an admin setting allows it. A language must be active for the platform first. | [Community thread](https://community.docebo.com/product-q-a-7/preferred-language-change-11667) (screen 30), [Language toggle thread](https://community.docebo.com/product-q-a-7/language-toggle-286) | Yes (community answers, not official documentation) |
| TalentLMS | Profile image, My profile, Basic Info, Language, Save changes. Covers the interface only. | [Help article](https://help.talentlms.com/hc/en-us/articles/9652290507036-How-can-users-view-your-portal-in-their-preferred-language) | No. Bot check. Search summary only. |
| Cornerstone | My Account, My Preferences, Display Language, Save. The learner then logs out and logs in again. | [User guide PDF](https://ready.csod.com/clientimg/ready/emailUploads/User%20Guides/Change_Portal_Language_From_english.pdf) | No. Search summary only. |
| Workday Learning | A tenant check box, "Enable Language Preferences", turns the feature on. Learners then set their languages in "Learning Preferences". If no content matches, the recommendation row does not show. | [Workday documentation](https://doc.workday.com/admin-guide/en-us/human-capital-management/learning/learning-setup-and-maintenance/learner-experience/set-up-language-preferences-for-learning-recommend.html) (screen 28) | Yes |
| SafetyCulture (Mitti, earlier EdApp) | A learner can choose a language before a course. Progress stays if the learner changes language during the course. The original language is the fallback. | [Help article](https://help.safetyculture.com/003626) (screen 26) | Search summary; the screenshot shows the top of the page only |
| Qualtrics | The survey preview has a language dropdown in the top right corner. The author takes the survey in that language. | [Translate Survey](https://www.qualtrics.com/support/survey-platform/survey-module/survey-tools/translate-survey/) (screen 23) | Search summary; the screenshot shows the top of the page only |

Findings:

- A learner language in the profile, with content in that language and a fallback, is table stakes (Sana, 360Learning, Adobe, Docebo, Workday).
- Each product in this set that shows a language setting uses a form field with a Save button. None saves at once from the account menu. The 5Mins decision is faster, and has no direct precedent in this set.
- Only Adobe names the content language apart from the interface language. That supports clear wording about scope.
- A tenant gate before learners see the setting is common (Docebo, Workday).
- No product in this set shows a preview that translates on demand and updates by itself. Sana and SafetyCulture translate first and ask for a review. This part of DES-383 is new.

### Conventions

[W3C Internationalization, "Using select to link to localized content"](https://www.w3.org/International/questions/qa-navigation-select): write each language name in its own language and script ("français", not "French"). A description in the language of the page is optional ("日本語 (Japanese)"). The page recommends a known icon, such as a globe, in place of the text "Select language". The page text was read with a fetch; the screenshot browser got a bot check.

Verdict: adopt the native name with the English name as support text, and the `Global` icon. Keep the text label "Language", because the platform is in English and learners have working English.

### Mobbin

All calls used the screen search. Each row links to the Mobbin screen.

| Screen | Interaction | What it does | Verdict |
|---|---|---|---|
| [Amazon Alexa](https://mobbin.com/screens/4e81e0f3-64bb-4e1e-82a6-67a9abdaea69) (01) | 1 | Setup step: radio list of languages, one Continue button | Adopt |
| [Snoonu](https://mobbin.com/screens/cdfef0c8-c4e8-4469-8595-3b4fe7e0831a) (02) | 1 | First-run sheet with native names | Adopt the names; reject the position |
| [Headspace](https://mobbin.com/screens/79841c0e-77b1-4608-9e5a-046dc6c02bee) (31) | 1 | Language cards with native names and a tick | Reject cards (no radio card need here) |
| [Notion](https://mobbin.com/screens/efd159f7-2317-46c1-bca2-bfc495769903) (03), [Manus](https://mobbin.com/screens/a1212ac5-7afb-493d-9855-28d7ffe9d3d1) (32) | 1, 2 | Native name with the English name below; tick on the current one | Adopt |
| [Bluesky](https://mobbin.com/screens/ab4e738a-1aaf-4c00-a533-6c49f7d2c430) (33), [Cosmos](https://mobbin.com/screens/2456cdcd-c93f-4052-a6eb-e8606a89365e) (07) | 1, 2 | Native and English name on one line | Adopt where a row has one line |
| [Biosites](https://mobbin.com/screens/4f14a6d0-ca63-4797-8062-2a4b4cc58517) (04) | 2 | One menu holds Language (globe icon), a Dark Mode toggle and Log Out. Language opens a list with flags, Cancel and Save | Adopt the placement; reject Save and flags |
| [ElevenLabs](https://mobbin.com/screens/fa6fce5c-2cb1-487a-90a1-ef0800ad72eb) (05), [Slite](https://mobbin.com/screens/d8a83d9b-b93c-4479-bcf9-392f9e4daafc) (34) | 2 | The row shows the current value and saves in place | Adopt |
| [1Password](https://mobbin.com/screens/c4428bf7-6649-4b82-85a6-b3ce1747114c) (06) | 2 | A list of native names with a tick | Adopt |
| [Headspace web](https://mobbin.com/screens/f34397b4-21f6-43fe-bffc-3a329999a0c4) | 2 | Modal with "Save changes" | Adopt (changed 17 December 2026: Bruno selected a modal with Save, so the learner reads the scope first) |
| [Speak](https://mobbin.com/screens/39cab7f1-afa4-4cc0-9a02-015b973c29ce) (08), [Coinbase](https://mobbin.com/screens/5544d159-8286-4c2d-8b33-154dc1bd0f55) (09), [inDrive](https://mobbin.com/screens/61ec11bc-74d7-49f2-9b77-ee1b36f8f892) (35) | 2 (app) | Settings row opens an own screen with a back control and the full list; a tap saves | Adopt |
| [Peerspace](https://mobbin.com/screens/7fa263bf-2a37-407e-a026-97add277929e), [CapCut](https://mobbin.com/screens/e750a31c-4f3a-4526-8011-2878292b2a5c) | 2 (app) | List with a Save or Done button | Reject |
| [Docusign](https://mobbin.com/screens/2d6c6db1-799e-48a1-8631-2a084d555a5e) (10) | 3 | "Viewing as" label and dropdown in the preview bar; spinner while content loads | Adopt the labelled dropdown in the bar |
| [Substack](https://mobbin.com/screens/af6c0a3c-e18f-4315-ac99-8f523c284392) (11), [Patreon](https://mobbin.com/screens/9d714ada-dd7f-4da1-a92b-5806cad3701f) (36) | 3 | Audience dropdown in the preview bar | Adopt |
| [Arcade](https://mobbin.com/screens/3f6038f3-8c43-4b68-82a3-6ed23f0331ee) (12) | 3 | Language dropdown in the preview; the default is the original | Adopt |
| [Superhuman Docs](https://mobbin.com/screens/584dae08-f87f-4a31-8ee1-9d4a428ba164) (13) | 3 | Preview banner states that this is the reader's view | Already our pattern |
| [Air](https://mobbin.com/screens/f3726c2d-0cc1-4b10-81a9-c0ff71a80aad) (16) | 3 | "Translating" status label on the item; a "Review translations" panel | Adopt status in place; reject the panel |
| [Lyssna](https://mobbin.com/screens/a8dc48c1-23f8-4133-8d65-95c3be33a1a7) (14) | 3 | Inline error banner: try again or contact support | Adopt |
| [Synthesia](https://mobbin.com/screens/fddac9d3-2f38-4d7e-bbd7-a1156ba68450) (15) | 3 | Dialog with "Continue without transcription" and "Try again" | Adopt the two alternatives; reject the dialog and the vague title |
| [7shifts](https://mobbin.com/screens/a92ba631-0c56-4cdb-b1e9-5d0e34c15944) (17) | 4 | Read-only fields with a line that sends the admin to support | Adopt |

Gaps: no Mobbin screen showed a language item that opens a hover flyout from an account menu. No screen showed a preview that goes back to the earlier state after a failure. The searches for interaction 4 also returned Okta, Airwallex and Xero screens; they were not relevant.

### Build For Mars

| Lesson | Principle | Use here |
|---|---|---|
| [Is this taking too long?](https://builtformars.com/ux-bites/is-this-taking-too-long) (SmartLife, 18) | Give help when a wait runs longer than a few seconds | Risk check: say what the Admin does if the notice stays for a long time |
| [Publishing on Figma Make](https://builtformars.com/ux-bites/publishing-on-figma-make) (19) | Tell the person that work can continue while a process runs | The notice says what the Admin sees now; the preview is not blocked |
| [Don't worry, it's still pasting](https://builtformars.com/ux-bites/dont-worry-its-still-pasting) (Figma) | A visible status removes doubt about a silent process | Supports a notice in place, not a silent wait |
| [Asana needs to be reloaded](https://builtformars.com/ux-bites/asanas-needs-to-be-reloaded) (20) | An error gives the risk, a next step and a way to reach support | The failure warning has a next step and names support |
| [Contrast warning](https://builtformars.com/ux-bites/contrast-warning) (Slack) | Warn in place, then confirm when the problem is gone | Supports a signal when the translation is ready (open question) |
| [Wait, don't give up yet](https://builtformars.com/ux-bites/wait-dont-give-up-yet) (Clubhouse, 37) | State how long a wait usually is | Do not state a time until testing confirms "seconds" |
| [How clever design can reduce anxiety](https://builtformars.com/cheatsheets/anxiety) | Reassure at the moment of a change | The toast says that progress and scores stay the same |

Gaps: Build For Mars returned nothing on a language choice in onboarding. The results were course-level items from Duolingo and Babbel, such as [Let Duo find your level](https://builtformars.com/ux-bites/let-duo-find-your-level). The lesson analysis also returned "Context shifting", a glossary entry with no direct use here.

---

## 3. What could not be read or checked

- The flow demo and the product PRD (Claude artifacts). The artifact reader returned no content for the flow demo. This research uses the summary in the task brief.
- Production screens: onboarding, the profile settings list, the app Weekly Goal screen, the "Content access" card, the subtitle menu, and how the production preview plays a lesson.
- 360Learning, TalentLMS and W3C pages in a browser (bot checks). Cornerstone (PDF from a search result).
- Three Build For Mars pages in a browser (paywall). Their lesson text came from the Build For Mars connector.
- Three Mobbin screens have no saved image (Headspace web, Peerspace, CapCut).
- The translation time ("seconds"). The product PRD says it needs a test.
