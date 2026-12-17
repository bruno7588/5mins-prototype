# DES-383 UX audit: learner content language and admin preview

Pre-build audit, 17 December 2026. Nothing is built yet. The "screens" are the journey steps, the planned screens in the PRD and the screens in the prototype today.

**Inputs**

- PRD: `2026-12-17-DES-383-learner-content-language.md`
- Journey diagram: `2026-12-17-DES-383-learner-content-language.journey.svg`
- Research: `2026-12-17-DES-383-learner-content-language.research.md`
- Current-state screenshots: `2026-12-17-DES-383-learner-content-language.ux-audit-screens/` (28 files, captured for this audit from `http://localhost:5173`, light theme, 1440 x 900 and 375 x 812)

**Limits of this audit**

- I audited the SVG. I did not open the Claude Design copy of the diagram or the 34 research screens in Figma.
- I did not see production. Each statement about production comes from the PRD.
- The decisions D1 to D13 are treated as claims to test, not as facts.

---

## 1. Plan

- Read the PRD, the research and the journey. Capture today's screens for each surface.
- Write the job, the trigger and the progress for each flow, and name the stage of each step.
- Check layout, type, colour and interaction of each planned screen against the design system docs.
- Score the plan against Nielsen's 10 heuristics.
- Compare with Build For Mars lessons and Mobbin screens.
- Review each line of proposed copy.
- Write the findings by severity, then the scores, the recommendations and the plan check.

## 2. Audit plan

Heuristics in use: Nielsen's 10, Apple HIG (app only), WCAG 2.2 AA, the 5Mins design system docs, the 5Mins copy rules. "Pass" and "Fail" describe the plan as written.

| Criterion | Description | Pass/Fail | Notes |
|---|---|---|---|
| Nielsen's 10 | Status, match, control, consistency, error prevention, recognition, efficiency, minimal design, error recovery, help | Fail | Status and help break down in the preview and in the learner confirmation. See section 5 |
| Apple HIG (app) | Settings row with a value, a list with one selection mark, a change that applies on tap | Pass | The row matches today's Preferences rows (`06-app-account-settings.png`). The list pattern still needs a ruling (finding 9) |
| WCAG 2.2 AA | Language of parts (3.1.2), status messages (4.1.3), keyboard (2.1.1), reflow (1.4.10), focus visible (2.4.7) | Fail | No `lang` on native names. No announcement when the translation notice comes and goes. The toast does not reflow at 375px |
| Visual design | Tokens only, existing components, borders by surface | Pass | The plan names an existing component for each part and lists each gap as a blocker |
| Interaction design | Each state has a trigger, feedback and a way back | Fail | The preview has no layout in the player. The More menu list moves under the finger. Locked rows stop the Admin |
| Accessibility | Focus rings, roles, keyboard path, reduced motion | Fail | Phase 10 checks focus rings only |
| Brand alignment | Voice, casing, British spelling, STE100 | Pass with fixes | Casing and spelling are correct. Four lines need a rewrite (section 7) |

## 3. The jobs

### Flow A - learner sets a language in onboarding (L1 to L3)

- **Job:** When a new learner signs in for the first time, they want to say which language they learn best in, so they can understand their first lesson without a request to an Admin.
- **Trigger:** the tenant turned the step on. The learner did not ask for it.
- **Progress:** from "each question is in English" to "my lessons and questions are in my language from day one".
- **Stage:** Orient and Decide in one step, then Act.

### Flow B - learner changes the language later (L4 to L8)

- **Job:** When a subtitle or a question is hard to read, the learner wants to change the language at once, so they can pass the test without a loss of progress and without a request for help.
- **Trigger:** a moment of difficulty inside a lesson or a question. This is not "any learner page".
- **Progress:** from "I guess the meaning" to "I read it in my language, and my progress is intact".
- **Stage:** Trigger, Orient, Decide, Act, Confirm. The plan is weakest at Trigger and Confirm.

### Flow C - Admin previews a course in a content language (A1 to A6)

- **Job:** When a course is about to reach learners in other languages, the Admin wants to see each part of it as that learner sees it, so they can find translation problems first without a change to a live setting.
- **Trigger:** a course is ready, or a learner reported a bad translation.
- **Progress:** from "translations go live and I never see them" to "I checked this course in Polish and I know what to do about a problem".
- **Stage:** Orient (which language is on screen), Act (open each part), Confirm (what I checked, what I report).

### Flow D - Admin finds which languages the tenant has (A3 branch)

- **Job:** When a language is not in the list, the Admin wants to know whether it can be added, so they can answer their team without a guess.
- **Stage:** Orient only. The screen is read-only.

## 4. Layout and visual analysis

### Flow A - onboarding step

![Your role, empty](./2026-12-17-DES-383-learner-content-language.ux-audit-screens/02-onboarding-your-role-empty.png)

- **Layout.** The step frame is fixed: title, helper, fields, back arrow, "Continue". A radio list fits. A two-line option (native name, English name) takes about 56px. Six options fit in the frame at 900px high. More than six need the `scrollable` step type.
- **Typography.** "Your language" in sentence case matches "Your role". The helper uses the same style as the role helper.
- **Colour.** Dark only, as today. No new colour.
- **Interactions.** On "Your role", "Continue" is disabled until the learner gives an answer (see the screenshot). On the planned step, English is selected at the start, so "Continue" is always enabled. The step that "mirrors Your role" does not mirror its one gate.
- **Issues.** Default selection (finding 7). Radio limit of 2 to 6 options (blocker 7, real). The prototype has five steps and production has seven, so the Figma hand-off will show a position that production does not have.
- **System-level fix.** One rule for a list of languages in each place: `Radio` up to six options, `Dropdown` with `searchable` above six. Write it in `selection-controls.md` once.

### Flow B - account menu, More menu, app

![Account menu today](./2026-12-17-DES-383-learner-content-language.ux-audit-screens/14-account-menu-learner.png)

- **Layout (web).** The menu is about 215px wide and opens up from the profile card at the bottom left. A row with an icon, "Language", a value such as "Português" and a chevron needs about 250px. The menu must get wider, or the value will be cut. The flyout opens to the right, over page content. There is room.
- **Layout (under 600px).** The More menu is 240px wide and opens up from the tab bar (`16-more-menu-375.png`). It has six rows today. A list of five two-line options in place adds about 280px. The menu grows up, so the Language row moves away from the finger when the list opens. With eight or more languages the menu goes past the top of an 812px screen.
- **Layout (app).** The Preferences group has rows with a label, a value and a chevron (`06-app-account-settings.png`). A "Language" row after Weekly Goal matches. A tap on Weekly Goal does nothing today (`06c-app-weekly-goal-tap.png`), so "same pattern as Weekly Goal" has no built reference.
- **Typography.** Menu rows are Regular 14. The toast is Bold 16 and does not wrap (`Toast.css`, `white-space: nowrap`).
- **Colour.** The selected row in a listbox fills `--secondary-500`. A radio row keeps a plain fill. The plan must pick one for the flyout and use the same in the More menu list.
- **Interactions.** Dark Mode acts in place and the menu stays open. Language saves and closes the menu. So the row with the new value is hidden at the moment of confirmation, and the toast carries the full confirmation alone.
- **Issues.** The toast is too long for its component (finding 2). The web list gives no scope (finding 4). The player has no menu (finding 3). The More menu list moves (finding 8). The app pattern conflicts with `mobile.md` (finding 9).
- **System-level fix.** Use one confirmation line on each platform. Put scope before the choice on each platform, not after it.

### Flow C - course preview and player

![Course preview today](./2026-12-17-DES-383-learner-content-language.ux-audit-screens/11-course-preview.png)

![Player opened from the preview](./2026-12-17-DES-383-learner-content-language.ux-audit-screens/12b-feed-from-preview-situational.png)

- **Layout.** The banner is one centred line of Medium 14 text in the card header. The plan adds a labelled dropdown, a second line about reports, a Callout and an Alert to this strip. At 375px the banner text already takes three lines (`19-course-preview-375.png`). The player top bar holds Close, the title and the progress ring. It has no room for an Alert with a title, text and a button.
- **Typography.** No issue in the plan.
- **Colour.** The banner uses a cyan tint. An Alert is in warning colours. A Callout is neutral. Three tints will stack in one strip. This needs a Figma frame before code.
- **Interactions.** Lesson rows do not open in the preview today, and each row after the first shows a lock (`11c-course-preview-lesson-rows.png`). Situational test rows open the player, and the player shows no "Preview mode" text and a live "Start Situational Test" button. The Admin's own account menu stays in the sidebar on the preview page.
- **Issues.** Locked rows (finding 1). No home for the controls in the player (finding 5). Silent completion (finding 5). Support lines with no route (finding 6).
- **System-level fix.** Treat "preview mode" as one state with one bar that goes with the Admin from the course page into the player. Document it once. Today the banner is page-local CSS with no doc.

### Flow D - Content tab

![Content Access tab today](./2026-12-17-DES-383-learner-content-language.ux-audit-screens/07-account-content-access.png)

- **Layout.** "Content Access" is the last of 11 tabs. The card is not built. `07b-account-cpd-card-pattern.png` shows the card pattern to copy.
- **Typography and colour.** `Badge type="informative"` for read-only values is correct.
- **Interactions.** None. The section is read-only.
- **Issues.** The preview dropdown does not point to this tab, so the "language not in the list" branch has no path (finding 11).

## 5. Heuristic evaluation

Severity: 0 none, 1 cosmetic, 2 minor, 3 major, 4 stops progress.

| Heuristic | Assessment | Severity (0-4) | Suggested fix |
|---|---|---|---|
| 1. Visibility of system status | The preview shows a notice while a translation runs, then removes it in silence. On the course page no other part of the screen changes. The learner sees no status when their course is not translated yet | 3 | Show a "ready" toast in the preview. State what the learner sees during the wait |
| 2. Match with the real world | "Language" with the value "Français" sits in a menu that stays in English. The label says more than the setting does | 3 | Give the scope in the list, before the choice: subtitles and questions |
| 3. User control and freedom | The change saves at once and is reversed in the same two clicks. On failure the dropdown goes back by itself, and the warning says so. Locked rows take control from the Admin in the preview | 4 | Open each row in the admin preview. Keep the revert, keep the warning |
| 4. Consistency and standards | Dark Mode keeps the menu open and Language closes it. The app explains the scope and the web does not. The app screen conflicts with the BottomSheet rule in `mobile.md`. Admin sentences use native names and the Content tab adds English names | 2 | One scope line and one confirmation line for each platform. A ruling on the app pattern |
| 5. Error prevention | English is selected in onboarding, so a learner can go past the step with no choice. A selection in the preview starts a real translation with no sign that it does | 2 | Select the device language when the tenant has it. Say in the notice that learners get the same translation |
| 6. Recognition, not recall | The item shows the current value. The dropdown shows the language on screen. Native name first is correct | 0 | None |
| 7. Flexibility and efficiency | Two clicks to change a language is fast. In the player the path is five steps: close, find the avatar, open, hover, select, then open the lesson again | 3 | Decide how the player's subtitle menu and this setting relate |
| 8. Aesthetic and minimal design | The preview strip can hold five items at once: mode text, dropdown, report line, notice, warning | 2 | Design the bar in Figma first. Show the report line only next to a problem, or as one link |
| 9. Recognise, diagnose and recover from errors | The failure warning says what happened, what is on screen and what to do. "Contact 5Mins support" has no route | 3 | One link to support in each of the three lines |
| 10. Help and documentation | Existing learners get no prompt. The Content tab does not say whether the onboarding step is on | 2 | A decision on discovery (finding 3) |

## 6. Build For Mars and Mobbin

Each URL below came from a connector call in this audit.

### Build For Mars

| Lesson | What it teaches for this problem | Where it applies |
|---|---|---|
| [Fuzzy Context](https://builtformars.com/ux-glossary/fuzzy-context) | A short explanation that leaves the next questions open causes more doubt. Answer three things: who sees it, what it changes, and whether it can be undone | The label "Language" with no scope on web (finding 4). The onboarding helper says "You can change it later" and does not say where |
| [Visible Lifeboats](https://builtformars.com/ux-glossary/visible-lifeboats) | A safety net helps only if it is on screen at the anxious moment. Words alone, after the fact, do not count | The line about progress and scores is in a toast after the change. The fear comes before the change (finding 2) |
| [Context Craving](https://builtformars.com/ux-glossary/context-craving) | People check with support whether an action worked when the screen does not tell them what happens next | The learner whose course is not translated yet, and the Admin who cannot tell whether a translation is ready (findings 2 and 5) |
| [Default Bias](https://builtformars.com/ux-glossary/default-bias) | People accept the default because a choice is effort | English selected in the onboarding step (finding 7) |
| [Doherty Threshold](https://builtformars.com/ux-glossary/doherty-threshold) | A wait of 0.5 to 5 seconds needs a visible state. A slower response makes people doubt that anything happened | The translation wait in the preview. "Seconds" is not confirmed (PRD risk) |
| [The Labour Illusion](https://builtformars.com/ux-glossary/the-labour-illusion) | People trust a result more when they saw the work | Supports the notice in place and a "ready" signal. A silent change of text is easy to miss and hard to trust |
| [Context + feature onboarding](https://builtformars.com/ux-bites/context-feature-onboarding) | Tell people about a feature at the moment they need it, in the place where they are | Existing learners get no prompt (finding 3) |
| [You'll need volume for this](https://builtformars.com/ux-bites/youll-need-volume-for-this) | Offer captions at the moment the person cannot follow the audio | The need for a language appears in the player, not in a menu (finding 3) |

### Mobbin

| Screen | What it shows | Recommendation it supports |
|---|---|---|
| [ElevenLabs](https://mobbin.com/screens/fa6fce5c-2cb1-487a-90a1-ef0800ad72eb) | The setting is named "Application language". The label carries the scope | Finding 4: say what the language is for |
| [Polarsteps](https://mobbin.com/screens/14581494-4393-40e8-b27d-892b4d326d0d) | A language sheet with one line under the list that says what is translated and what is not | Finding 4: scope next to the list, before the choice |
| [HBO Max](https://mobbin.com/screens/cdf96e26-676b-4e4b-9514-6be1511ca122) | The subtitle menu in the player holds a short pointer to Settings | Finding 3: point from the place of need to the setting |
| [MasterClass](https://mobbin.com/screens/d8b6e1a1-f3e4-4de6-b3a0-bf7ea7082d44) | Caption languages in the player. Machine-made tracks are marked "(auto-generated)" | Finding 3, and the open question about a marker in the list (D6) |
| [Netflix](https://mobbin.com/screens/8a747b08-eeaa-4344-a596-210f5810f35b) | Language choice lives in the player. The original track is marked "[Original]" | Finding 3. Supports "English (Original)" in the Content tab |
| [Arcade](https://mobbin.com/screens/35876cc2-3566-486f-b26a-98877bfc3d19) | A short toast confirms that a translation was made | Finding 5: a "ready" toast |
| [Kraken](https://mobbin.com/screens/a4c74391-6f64-4b8f-ab76-bb04bc36b5a8), [Alan](https://mobbin.com/screens/db9a9973-a23d-40bb-90b0-ef73c3505686), [talabat](https://mobbin.com/screens/cc4d0f56-5697-4670-bb17-fae0d30b817a) | A short language list in a bottom sheet over Settings. A tap saves | Finding 9: the `mobile.md` rule for short option sets |
| [Sora](https://mobbin.com/screens/f3421fc6-bbaa-4f1c-ac3e-04e822bc409f), [Skype](https://mobbin.com/screens/4bdffc44-ab00-4a52-88e0-d0a219fb252b) | A long list in a dropdown with a tick, or with a search field | Blocker 7: above six languages, a dropdown with search |
| [Biosites](https://mobbin.com/screens/1a738a78-484a-49f9-9f33-517b55f04de2) | Language, Dark Mode and Log Out in one menu. Language opens a separate list | Supports D2 for placement. No screen in my searches showed a hover flyout for language |

## 7. Copy review

**Context.** In-product register. Learners with working English (web and app), and admins (web). Moments: routine setting, a wait, a failure.

**Verdict.** Ship after one blocker and five should-fixes. Casing and spelling are correct.

| # | Location | Severity | Issue | Suggested rewrite |
|---|---|---|---|---|
| 1 | Toast after a change (phases 3, 4, 5) | Blocker | 15 words in a pill that takes one line and stays 5 seconds. It is wider than a 375px screen. "Now show" is not true while a course is not translated yet | "Language changed to Français" |
| 2 | Flyout and More menu list (phases 3, 4) | Should-fix | No words say what the language is for. The PRD lists this as a risk and leaves the web list with no helper | A group header in the list: "For subtitles and questions" |
| 3 | App helper (phase 5) | Should-fix | "Used for lesson subtitles..." has no subject. The progress line belongs here, before the choice | "This language is for lesson subtitles and course questions. Menus and buttons stay in English. Your progress and scores stay the same." |
| 4 | Translation notice, warning, ready toast (phase 8) | Should-fix | Admin sentences use the native name only. An Admin who checks 日本語 or العربية cannot read it in an English sentence. The Content tab already adds the English name for this reason | "The translation into Polish is in progress. Questions show in English until it is ready." |
| 5 | Failure warning text (phase 8) | Should-fix | "Try again" in the text repeats the button next to it | "The translation failed. The preview is still in French. If the problem continues, contact 5Mins support." |
| 6 | Three support lines (phases 7, 8, 9) | Should-fix | "Contact 5Mins support" gives no route | A link in each line, with the same destination |
| 7 | Onboarding helper (phases 2, 6) | Polish | "You can change it later" does not say where | "You can change it later in your account." |
| 8 | Ready toast (phase 8, open) | Polish | "The Polski translation is ready" is longer than it needs to be | "Polish translation ready" |
| 9 | Content tab badge | Polish | "English (Original)" has a capital in the bracket. The AC text is verbatim, so flag it on the ticket | "English (original)" |
| 10 | Preview banner (today) | Polish | "Preview mode - Your progress..." has a capital after the hyphen | "Preview mode - your progress here won't affect your enrolment or analytics." |

**Notes.** "Preview language" is the correct label; "Viewing as" suits a person. Keep "Language" as the menu label (D2) if the list carries the scope (row 2). One term for one thing: learners see "Language", admins see "Content languages" and "Preview language". That is acceptable because each audience sees one term.

## 8. Findings

Ranked by the effect on progress. Severity 4 stops the job. Severity 1 is cosmetic.

### Finding 1 - the Admin cannot reach most of the course in the preview (severity 4)

- **Job context:** the Admin wants to read each lesson, quiz, assessment and situational test in a language before learners do.
- **Job stage:** Act (A5).
- **Observed friction:** in the preview today, lesson rows do not open, and each row after the first is locked (`11c-course-preview-lesson-rows.png`). The PRD covers the first part in blocker 1. It does not mention the locks. Phase 7 asks the test to "open a lesson, a quiz and an assessment". Locked rows stop that test and stop the Admin.
- **Forces explanation:** anxiety. The Admin wants to check the assessment, because a bad question costs a learner a pass. The lock sends them through each lesson first, in each language.
- **Behavioural consequence:** the Admin checks the first lesson only, or skips the preview and waits for a learner to complain.
- **Recommendation:** in the admin preview, each row opens and no row is locked. Add this to blocker 1 and to the phase 7 check.

![Locked rows in the preview](./2026-12-17-DES-383-learner-content-language.ux-audit-screens/11c-course-preview-lesson-rows.png)

### Finding 2 - the learner's confirmation promises more than the system does (severity 3)

- **Job context:** the learner changed the language and wants to know that it worked and that nothing was lost.
- **Job stage:** Confirm (L8).
- **Observed friction:** the confirmation is one toast: "Subtitles and questions now show in Français. Your progress and scores stay the same." Three problems. The pill takes one line and does not wrap, so at 375px it is wider than the screen; phase 4's own check ("toast shows inside the viewport") will fail. The doc budgets about 5.5 seconds for 15 words and the toast stays 5. And "now show" is not true for a course with no translation yet: the PRD says the learner then sees English for some seconds, with no notice. Also, the menu closes on selection, so the row with the new value is hidden.
- **Forces explanation:** anxiety. The reassurance about progress comes after the act, when the fear is past. The promise about content can be false on the next screen, which is the moment the learner tests it.
- **Behavioural consequence:** a learner who opens a lesson and sees English questions decides that the setting did not work. They change it again, or they ask an Admin. This is the request the job tries to avoid.
- **Recommendation:** shorten the toast to "Language changed to Français". Move the scope and the progress line to the list, before the choice (finding 4). Add a learner check to the plan: after a change, open a lesson and a question and see the language (no phase does this today; see section 11).

### Finding 3 - the setting is not where the need appears (severity 3)

- **Job context:** the learner meets a subtitle or a question they cannot read well.
- **Job stage:** Trigger (L4).
- **Observed friction:** the journey says "any learner page". The player is a full screen with Close, the title and a progress ring, and no account menu (`12c-feed-default.png`). The need appears in the player. The control is two screens away. Production also has a subtitle menu in the player that keeps a choice on the device (PRD, section 1). The PRD puts that menu out of scope and does not say which choice wins. Existing learners get no prompt (AC4, PRD risk).
- **Forces explanation:** habit. The learner's habit is the subtitle menu in the player, or to read on in English. The new setting competes with both and is not visible at the moment of need.
- **Behavioural consequence:** the learner changes the subtitles in the player, sees English questions, and does not connect the two. Use of the setting stays low for each learner who joined before the change.
- **Recommendation:** write one rule in the PRD: which of the two choices sets the subtitles in a lesson, and what the subtitle menu shows after a change in the account. Then decide how an existing learner finds the setting. The smallest option with an existing component is one dismissible `Alert type="Callout"` on the learner course page for tenants with content languages. This needs Bruno's ruling, because the PRD puts an announcement out of scope.

![The player has no account menu](./2026-12-17-DES-383-learner-content-language.ux-audit-screens/12c-feed-default.png)

### Finding 4 - "Language: Français" in an English interface, with no scope before the choice (severity 3)

- **Job context:** the learner looks at the item and decides whether it is for their lessons.
- **Job stage:** Orient and Decide (L5, L6). The journey writes the question itself: "Is this for my lessons?"
- **Observed friction:** on web the item is "Language" and the flyout is a list of names. No words say what changes. The app screen has a helper that says it. The web gets the scope in a toast after the act. After a change, the menu shows "Language, Français" and each menu item is still in English.
- **Forces explanation:** anxiety. The learner fears that the whole product will change to a language setting they cannot reverse, or expects that it will and sees that it did not.
- **Behavioural consequence:** some learners do not select a language. Others select one, see English menus and report a defect.
- **Recommendation:** add one group header to the flyout and to the More menu list: "For subtitles and questions". `listbox.md` has a header slot for a grouped list; confirm the Library reference with blocker 5. Keep the label "Language" (D2).

### Finding 5 - the preview does not tell the Admin what they are looking at, or when to look (severity 3)

- **Job context:** the Admin selected a language and wants to trust that the text on screen is the translation.
- **Job stage:** Act and Confirm (A4, A5, A6).
- **Observed friction:** four points.
  1. While a translation runs, subtitles are in the new language and questions are in English. On the course page no question is on screen, so the notice comes and goes and nothing else changes. The "ready" toast is still open in the PRD.
  2. The player has no "Preview mode" text today and shows a live "Start Situational Test" button (`12b-feed-from-preview-situational.png`). The plan puts the dropdown, the notice and the warning "in the player top bar". That bar has no room for an Alert with a title, text and a button. No Figma frame or production reference exists.
  3. The banner takes three lines at 375px today (`19-course-preview-375.png`). The plan does not say whether the preview works under 600px.
  4. A selection starts a real translation that learners then get, with no review. The banner says that the preview "won't affect your enrolment or analytics". The Admin's question at A6 is "Did I change anything?" The plan answers it for the Admin's own language only.
- **Forces explanation:** anxiety. The Admin cannot tell a translated question from an English fallback unless the notice is on screen at that moment.
- **Behavioural consequence:** the Admin reloads the page, selects the language again, or reads an English question and reports "not translated".
- **Recommendation:** decide yes on the "ready" toast. Get the player layout in Figma before phase 7, and state the smallest width the preview supports. Keep the notice on screen in the player until the questions change. Add one sentence to the notice: "Learners get the same translation."

### Finding 6 - three lines send the Admin to support and give no route (severity 3)

- **Job context:** the Admin found a translation problem, or a failed translation, or a language that is not in the list.
- **Job stage:** Confirm (A6), and the A3 branch.
- **Observed friction:** "contact 5Mins support" is in the report line, the failure warning and the Content tab. None has a link or an address. The PRD lists this as open. D9 says "the check must lead somewhere".
- **Forces explanation:** habit. With no route, the Admin uses the channel they know: an email to their account manager, or a message to a colleague. The report has no course, no language and no question.
- **Behavioural consequence:** problems are reported late or not at all. The preview finds problems and the product loses them.
- **Recommendation:** one destination for the three lines, as a link in each. Bruno gives the address or URL. This is a copy and link change only.

### Finding 7 - English is selected in onboarding, so the step asks nothing (severity 2)

- **Job context:** a new learner with a second language reads the step.
- **Job stage:** Decide (L2).
- **Observed friction:** English is first and selected. "Continue" is enabled at once. "Your role" disables "Continue" until the learner answers (`02-onboarding-your-role-empty.png`). The tenant turned this step on because some of its learners need another language.
- **Forces explanation:** habit. The learner selects "Continue" on each step to get to the product. The default makes the status quo the easiest path.
- **Behavioural consequence:** learners who need French keep English, and find the setting later only if they open the account menu.
- **Recommendation:** select the device or browser language when the tenant has it; if not, select English. This keeps one click for English speakers and removes the bias for the others. It is a logic rule, with no new UI. If Bruno prefers no rule, keep English and accept the risk in writing.

### Finding 8 - the list in the More menu moves and can leave the screen (severity 2)

- **Job context:** a learner on a phone browser opens More and selects Language.
- **Job stage:** Decide and Act (L6, L7, under 600px).
- **Observed friction:** the menu is anchored to the tab bar and grows up (`16-more-menu-375.png`). A list that opens in place pushes the Language row up, away from the finger. Five two-line options add about 280px. Eight or more languages push the menu past the top of the screen.
- **Forces explanation:** anxiety. A row that moves under a tap causes a wrong selection, and a wrong selection here saves at once.
- **Behavioural consequence:** the learner selects the wrong language, then must find the row again in a menu that changed shape.
- **Recommendation:** give the list a maximum height with a scroll inside the menu, and test it at 375 x 667 with the largest number of languages. Blocker 6 already asks for Bruno's ruling and a Figma reference; add these two checks to it.

![More menu today](./2026-12-17-DES-383-learner-content-language.ux-audit-screens/16-more-menu-375.png)

### Finding 9 - the app pattern conflicts with the mobile doc (severity 2)

- **Job context:** a learner in the app opens Settings and taps Language.
- **Job stage:** Decide (L6, app).
- **Observed friction:** phase 5 gives a short list its own screen. `mobile.md` says "Put details and short option sets in a `BottomSheet`; give long or multi-step work its own screen". D5 says "same pattern as Weekly Goal", and that screen is not built and not seen (blocker 8).
- **Forces explanation:** none for the learner. Both patterns work (Mobbin shows both). The risk is to the design system.
- **Behavioural consequence:** the build picks one, and the doc or the next settings row then disagrees with it.
- **Recommendation:** get the production Weekly Goal screenshot first. If it is an own screen, keep phase 5 and add the exception to `mobile.md` in phase 11. If it is a sheet, use `BottomSheet`. The own screen has one real advantage: it has room for the scope helper.

### Finding 10 - accessibility checks are missing from the plan (severity 2)

- **Job context:** a learner or an Admin who uses a screen reader or a keyboard.
- **Job stage:** each stage.
- **Observed friction:** phase 10 checks focus rings only. The plan has no `lang` attribute on native names, so a screen reader reads "Français" and "Polski" with English rules (WCAG 3.1.2). The translation notice appears and goes away with no announcement, and question text changes under the reader (WCAG 4.1.3). `listbox.md` says that arrow keys are not built; phase 3 promises Right Arrow to open the flyout and says nothing about Up and Down in the list. Right-to-left names are a risk in the PRD with no check.
- **Forces explanation:** anxiety. A person who cannot hear the name of a language cannot select it with confidence.
- **Behavioural consequence:** these people ask an Admin to change the language, which the job tries to avoid.
- **Recommendation:** add to phase 10: `lang` and `dir="auto"` on each native name; `role="status"` on the notice and on the "ready" message; a keyboard path through the flyout list (Up, Down, Enter, Escape, Left Arrow to go back); one demo language with a right-to-left name.

### Finding 11 - the Content tab is far from the question it answers (severity 1)

- **Job context:** the Admin opens the preview dropdown and the language they want is not there.
- **Job stage:** Orient (A3 branch).
- **Observed friction:** the answer is in the last of 11 tabs in Account & Settings (`07-account-content-access.png`). Nothing in the dropdown points to it. The tab also does not say whether the onboarding step is on, so the Admin cannot answer "why was I not asked?" (D11 rejected a sentence for this).
- **Forces explanation:** habit. The Admin asks a colleague or support, which is the correct outcome by a longer route.
- **Behavioural consequence:** a short delay. Low risk.
- **Recommendation:** `Dropdown` has a `footerLink` slot. Use it in the preview dropdown for one link to the Content tab, or remove the branch from the journey. Accept the onboarding point as a known limit.

## 9. Validation

| Job | UI that serves it | Mapping correct? | Does it help the user feel confident enough to make progress? |
|---|---|---|---|
| Flow A - set a language in onboarding | "Your language" step, radio list, "Continue" | Yes | **Yes, with one fix.** The helper names what changes and says it can change later. The default lets the learner pass with no choice (finding 7) |
| Flow B - change the language later | Account menu item and flyout, More menu list, app row and screen, toast | Partly. The trigger is in the player and no UI serves it there | **No.** The learner cannot tell what the setting changes before they act on web, and the confirmation can be false on the next screen. Missing: scope in the list, a true toast, and a check that the next lesson shows the language |
| Flow C - preview in a language | Banner, dropdown, notice, warning, report line, player | Partly. The player and the locked rows are not mapped | **No.** The Admin cannot open each part, cannot tell when the translation is ready, and has no route for a report. Missing: unlocked rows, a bar in the player, a "ready" signal, a support link |
| Flow D - which languages the tenant has | Content tab, read-only badges, support line | Yes | **Yes**, when the support line has a route |

Further review is necessary after the fixes for Flow B and Flow C, on the built prototype, with `/test-feature`.

## 10. Final outputs

### Scores

| Flow or screen | Score | Summary |
|---|---|---|
| Onboarding "Your language" step (L1 to L3) | 7/10 | Correct pattern and good helper. The English default removes the decision the step exists for |
| Web account menu and flyout (L4 to L8) | 5/10 | Fast to use. No scope before the choice, and a toast that is too long and can be false |
| More menu under 600px (L5 to L8) | 4/10 | The list in place moves under the finger, the menu can leave the screen, and the toast is wider than the screen |
| App Settings row and Language screen (L5 to L8) | 7/10 | The best orientation in the feature. The pattern needs a ruling against `mobile.md` |
| Course preview and player (A1 to A6) | 4/10 | The idea is strong. Locked rows, no bar in the player, a silent completion and no report route stop the check |
| Content tab (A3 branch) | 7/10 | Read-only and plain. It needs a support route, and nothing points to it |
| Journey diagram | 7/10 | Each stage is present and each branch is drawn. It leaves out the learner's real outcome and joins two outcomes in one branch card |

### Executive summary

The plan gives the learner a fast way to set a language and gives the Admin a new way to check a translation. Both ideas are sound and the component choices follow the design system. Progress breaks down in three places. The Admin cannot reach most of a course in the preview, because rows are locked and the player has no preview state. The learner gets a confirmation that is too long for the toast and is not true while a course has no translation. And the setting sits in a menu, while the need appears in the player, where the old subtitle habit competes with it. Most fixes are copy and rules, not new UI: a five-word toast, one scope header in the list, one link to support, a "ready" toast, and unlocked rows in the preview. The plan is ready to build after those fixes.

### Recommendations

Ordered from the easiest to the hardest.

1. **Shorten the toast to "Language changed to Français".** Applies to L8, phases 3, 4, 5. Severity 3.
2. **Use English language names in sentences for admins, and remove "Try again" from the warning text.** Applies to A4, phase 8. Severity 1.
3. **Rewrite the app helper as full sentences and add the progress line to it.** Applies to L6 (app), phase 5. Severity 1.
4. **Add a demo tenant with more than six languages, one of them right to left.** Applies to phase 1. It tests DEV-5560 AC1, blocker 7 and the More menu. Severity 2.
5. **Decide yes on the "ready" toast: "Polish translation ready".** Applies to A4, phase 8. Severity 3.
6. **Give the three support lines one link.** Applies to A6, the A3 branch and the failure state; phases 7, 8, 9. Bruno gives the destination. Severity 3.
7. **Add a scope header to the flyout and the More menu list: "For subtitles and questions".** Applies to L5 and L6, phases 3 and 4. Uses the listbox header slot; confirm with blocker 5. Severity 3.
8. **Add the accessibility checks to phase 10:** `lang` and `dir="auto"` on native names, `role="status"` on the notice, a keyboard path in the list. Applies to each step. Severity 2.
9. **Select the device language in onboarding when the tenant has it; if not, English.** Applies to L2, phases 2 and 6. Needs Bruno's ruling. Severity 2.
10. **Add a learner check: after a change, open a lesson and a question and see the language.** Applies to L8. Add it to phase 7, or build the content display before phase 3. Severity 3.
11. **State what a learner sees while a course is not translated yet, and that question text does not change during an attempt.** Applies to L8 and D10. A product decision for Bruno and Divjot. Severity 3.
12. **Open each row in the admin preview, with no lock.** Applies to A5, blocker 1, phase 7. Severity 4.
13. **Cap the height of the More menu list and test it at 375 x 667.** Applies to L6 under 600px, blocker 6, phase 4. Severity 2.
14. **Settle the app pattern with the production Weekly Goal screen.** Applies to L6 (app), blocker 8, phase 5. Severity 2.
15. **Design the preview bar for the player in Figma before phase 7, and state the smallest width.** Applies to A5, blocker 1, phases 7 and 8. Severity 3.
16. **Link the preview dropdown to the Content tab with `footerLink`, or remove the branch.** Applies to the A3 branch, phases 7 and 9. Severity 1.
17. **Write the rule for the subtitle menu and this setting, and decide how existing learners find it.** Applies to L4, which has no phase. Needs Bruno's ruling on scope. Severity 3.

## 11. Plan check

### Journey coverage

| Step | Phase that delivers it | Note |
|---|---|---|
| L1 to L3 | 2 (web), 6 (app) | Phase 6 waits for blocker 3 |
| L4 | **None** | No phase gives an existing learner a trigger. The player, where the need appears, has no route to the setting |
| L5 to L7 | 3 (web), 4 (under 600px), 5 (app) | Covered |
| L8 | 3, 4, 5 for the toast and the item | **Gap.** "The next lesson and questions use it" has no phase and no check. The plan shows translated content in the admin preview only (phase 7) |
| L8 branch, assessment open | **None** | D10 says the menu is behind a modal. In the prototype the player is a full-screen route with no menu. Add one check |
| A1 to A3 | 7 | Covered |
| A3 branch | 9 | The tab is covered. No phase joins the dropdown to the tab |
| A4 | 7, 8 | Covered. The "ready" signal is open |
| A5 | 7 | Waits for blockers 1 and 2. Locked rows are not in the plan |
| A6 | 7 | The report line has no route |

Phases 1, 10, 11, 12 and 13 serve no step. Each one is an enabler or a hand-off, so this is correct.

Diagram fixes: add the content outcome to L8 ("opens the next lesson and sees the language"). Divide the "Not translated yet" card into two: the wait, and the failure with its "Try Again" loop.

### Acceptance criteria

| AC | Step and phase | Can the plan meet it? |
|---|---|---|
| DEV-5535 AC1, AC5, AC6 | Branches, phase 1 | Yes, as demo switches |
| DEV-5535 AC2 | L1 to L3, phases 2 and 6 | Web yes. App not until blocker 3 is closed |
| DEV-5535 AC3 | L3, phase 2 | Yes |
| DEV-5535 AC4 | L4, phase 3 | Yes for "not sent back". The second half, "they can set their language", depends on discovery, which has no phase |
| DEV-5535 AC7 | A3 branch, phase 9 | The rename yes. The section not until blocker 4 is closed |
| DEV-5541 AC1 | L5 to L7, phases 3, 4, 5 | Yes. The wording "profile settings" needs phase 13 |
| DEV-5541 AC2 | L8, phase 3 | Yes. The prototype check is weak, because language and progress are not linked in the mock data |
| DEV-5541 AC3 | L5 branch, phases 3 and 5 | Yes. Add the More menu (phase 4) to this check |
| DEV-5560 AC1 | A2, A3, phase 7 | Yes. "Whatever the number of languages" needs a long demo list |
| DEV-5560 AC2 | A4, A5, phase 7 | **Not today.** It needs blockers 1 and 2, and unlocked rows. Subtitles show as one caption line only |
| DEV-5560 AC3 | A4, phase 8 | Yes |
| DEV-5560 AC4 | A6, phase 7 | Yes for the Admin. "Any learner's" cannot be checked in the prototype |

### Confirm stage

- **Learner.** The journey ends at Confirm (L8), with a toast and the new value. It is a weak Confirm: the value is hidden when the menu closes, the toast can be false, and no phase checks the content. The learner knows that a setting changed. They do not yet know that it worked.
- **Admin.** A6 is marked Confirm. On the "translated" path it holds. On the "not translated yet" path the journey ends at Act: the text changes in silence and nothing tells the Admin to look. The failure path ends with a warning and "Try Again", which is correct.

### Blockers and order

- **Blockers 1 to 8 are real.** I checked 1, 2, 3, 4, 6 and 8 in the running prototype (screenshots `11d`, `12b`, `05`, `07`, `16`, `06c`).
- **Add to blocker 1:** locked rows, the layout of the bar in the player, and the smallest width.
- **Missing blockers:** the support destination (it gates copy in phases 7, 8 and 9); the rule for the subtitle menu and the account language; the learner's view while a course is not translated yet.
- **Not a blocker, but a hand-off risk:** the web onboarding in the prototype has five steps and production has seven. Phase 12 will send a step position to Figma that production does not have. Say so in the Figma callout.
- **Order.** Each step can be checked as it lands, with one exception. Phase 3 cannot check the learner's outcome, because translated content first exists in phase 7. Move the content display (caption line and translated questions in the player) before phase 3, or add the learner check to phase 7. Phase 4 must wait for the ruling in blocker 6. Phase 5 must wait for blocker 8.

### Verdict

**Ready after plan fixes:**

1. Shorten the toast, and put the scope in the list (recommendations 1 and 7).
2. Open each row in the admin preview, and design the preview bar for the player before phase 7 (12 and 15).
3. Decide yes on the "ready" toast (5).
4. Give the three support lines one destination (6).
5. Add a learner check for translated content, and state what the learner sees while a course is not translated yet (10 and 11).
6. Write the rule for the subtitle menu and the account language, and decide on discovery for existing learners (17).
7. Add the accessibility checks and the long demo list (8 and 4).
8. Close the rulings in blockers 6 and 8 with the two checks from this audit (13 and 14).
