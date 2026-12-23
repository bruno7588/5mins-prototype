---
name: figma-conventions
description: Bruno's house rules for building screens in the 5Mins Figma files - canvas layout of flows, screen anatomy, auto-layout, Library-first components, spacing/colour/text tokens, naming, callouts, cursors and arrows - plus an audit script to check a section before handing it over. Load before ANY write to a 5Mins Figma design file (use_figma that creates or edits frames, screens, flows or components), including inside figma-ship, when adding screens to an existing flow, or when asked to "send", "push", "build" or "fix" something in Figma.
---

# Figma conventions (5Mins)

How Bruno organises screens in Figma, derived from his files (analysed 2026-10-08) and his answers. Follow it on every write. When this file and a generic Figma skill disagree, this file wins; when the linked Figma frame and this file disagree, copy the Figma frame and flag the difference.

- **Reference (confirmed by Bruno):** Your Courses file `Vb5D6FLJP1vPbZQFJapILp`, page "Dashboard V2" (`6150:2`): 98% auto-layout, every instance from the Library, tokens bound throughout, no spacer frames. Open it and copy its patterns when in doubt.
- **Grid only:** the "Assign courses" section (`7605:8`) shows the row spacing in section 1 (120 / 120 / 200). Do not copy its screen internals: it has spacer frames, default screen names and unstyled text.
- **Do not copy:** pages from 2024 such as "Created by You" (1920px frames, raw values, loose text labels). That is the old way.

## 1. Canvas: sections, rows and the grid

Everything for a feature lives inside one **Section** named after the feature (`Assign courses`). Never place anything loose on the page. A big feature may hold nested sections (`Escalate to Managers` inside `Compliance Dashboard`).

Inside the section, content is stacked **rows**, all starting at the same left x:

```
Row 0   [ Why callout ]
Row 1   [ Flow callout ] 120 [ screen 01 ] 120 [ screen 02 ] 120 [ screen 03 ] ...
Row 2   [ Flow callout ] 120 [ screen 01 ] 120 [ screen 02 ] ...
...
Last    [ Proposed components ]   (only if any were built)
```

| Measure | Value |
|---|---|
| Flow callout width | 600 |
| Flow callout to first screen | 120 |
| Between screens in a row | 120 (pitch 1656 for 1536 screens) |
| Between rows | 200, measured from the bottom of the tallest item in the row above |
| Item alignment in a row | top edges aligned |
| Flow callout height | equal to the row's screen height (864 for a standard row) |

- One flow per row, in the order given. A short branch of the same flow may continue on the same row after 120px, opened by its own Flow callout carrying only the title (Bruno does this for `Flow 1 · Add courses` and `Flow 8 · Leave without launching`).
- Reference screenshots, scratch frames and captures stay out of the rows: to the right of the widest row or below everything.
- The Plugin API and `get_metadata` report different x/y for section children. Read and write coordinates through the Plugin API consistently.

## 2. Screen anatomy

### Root frame
- An auto-layout frame, **1536 wide**, vertical, gap 0, fill `Surface colours/Page-background`, clip content on.
- Height **864** by default. Grow it only when the state needs to show content below the fold (Bruno uses 900 and 1069); never shrink below 864.
- Named `<Flow> · NN · <state>`, e.g. `Review · 02 · Restart on`. NN is two digits, counting from 01 within the flow.

### Admin page shell (Dashboard V2 pattern)
```
<Flow> · NN · <state>          AL vertical, gap 0
├─ Top Nav/Admin               Library {System=Admin, Breakpoint=large}, FILL/FIXED 72
├─ Main                        AL horizontal, gap 0, FILL/FILL
│  ├─ Side navigation          Library {System=Admin, State=Expanded}, FIXED 240 / FILL
│  └─ Body                     AL vertical, gap L(24), padding ML(20) L(24) ML(20) L(24), FILL/HUG
│     ├─ Header                Library {Type=Page}
│     └─ ...page sections      each its own AL frame, FILL width, HUG height
└─ overlays (absolute)         Listbox, Cursor, Toast, scrim + modal
```

### Full-screen wizard / modal shell (Assign courses pattern)
```
<Flow> · NN · <state>          AL vertical, padding L(24) L(24) 0 L(24), counter-axis centred
├─ Page                        AL vertical, 1024 wide FIXED / FILL height, gap L(24)
│  ├─ Header                   wizard header (title + stepper)
│  └─ Content                  AL vertical, gap M(16)
├─ Footer                      full width, FIXED 1536 / HUG, padding M(16) top and bottom
└─ overlays (absolute)         close button, scroll bar, side drawer, popovers
```

### Overlays and states
- Menus, listboxes, popovers, tooltips, toasts, drawers, scrim + modal, the scroll bar and the Cursor are **absolute-positioned children of the root frame**, above the content in z-order, placed where the browser shows them.
- Every screen after the first in a flow must visibly differ from the one before (a new overlay, a ticked row, changed data). Build the flow's start state once and duplicate it for later states.

### Every state, plus edge cases (Bruno, 2026-12-04)
Figma is the handover for engineering and Product Management, so it shows every screen the prototype can reach, not just the happy path. Draw these as screens too, as well as any other situation that changes what someone builds or decides:
- **Disabled controls:** the control in its Disabled variant, with the tooltip the prototype shows on hover and a Cursor on it. A disabled control has no hover state, so it stays Disabled under the cursor. The Cursor on a disabled control is the Library `Cursor` {Type=Not Allowed}, never Pointer.
- **Toggles and options:** both on and off, when the copy or the outcome differs (for example "Will be skipped" against a reset warning).
- **Excluded items:** rows or items that will be skipped, excluded or already done.
- **Nothing to do:** the "everything already done" state, usually with the CTA disabled.
- **Empty, error, limit and permission states**, plus counters at their edges.
- **Conditional copy:** each branch of copy that changes with the data (singular and plural, named person and count).

How to find them: read the components' code for disabled reasons, tooltip text, conditional copy, empty and error branches and toggles. List those states, and check that each has a frame before handing over. A state the prototype does not build is not designed: report it as a gap, never invent it.

## 3. Auto-layout, always

- **Every container is an auto-layout frame.** The only frames allowed without auto-layout are vector artwork: illustrations, icon internals, confetti, a success tick.
- **Never use spacer frames** (empty frames named `Spacer` that push content apart). Use `primaryAxisAlignItems = 'SPACE_BETWEEN'` on the parent, or set the flexible child to `FILL`. Remove any spacer you find in frames you built.
- Sizing defaults: content columns and rows `FILL` width / `HUG` height; buttons, chips and badges `HUG/HUG`; fixed-width shells (`Page` 1024, `Side navigation` 240) `FIXED`.
- Wrap rows of cards (stats tiles) with `layoutWrap = 'WRAP'` and a bound gap, never by hand-placing them.
- Absolute positioning is only for the overlays listed above and for close buttons pinned to a corner.
- `figma.createAutoLayout()` gives a white fill by default; clear it (`fills = []`) unless the frame needs a surface, then bind a surface variable.

## 4. Library first

The 5Mins Library is file `EC26cSVe9KNTCWXvYovakw`. It holds Light mode / Dark mode frame pairs; duplicate names are the two themes, and colours resolve through variable modes.

1. Before building anything, list what the screen needs by its `src/components/` name, read the matching `docs/design-system/*.md` (they carry Library node ids), then `get_libraries` and `search_design_system` with `includeLibraryKeys` set to the 5Mins Library. Batch the queries in one call.
2. Use instances and set variants with `setProperties()`; never detach a Library instance, never redraw one with rectangles.
   - **Controls are always Library instances, no exceptions:** Radio, Checkbox, Toggle (both sizes), Input (label, helper and error via its properties), Buttons (every variant, AI filled and AI Outlined included), Badge, Tooltip, File uploader, Close button, Tabs, Dropdown, Chips. Set the variant and state (Enabled, Hover, Selected, Disabled, Error) and override only text. A proposed component may compose Library instances (an option row of Input + Radio + Badge) but never contains a drawn control. The audit's `handDrawnControls` list must be empty.
   - Read Library specs from the **screenshot**, not only the code export: `get_design_context` flattens gradient strokes to their first stop (the AI Outlined button's cyan-to-purple border comes back as flat `#00cee6`).
3. Components Bruno uses most: `Top Nav/Admin`, `Side navigation`, `Header` {Type=Page}, `Buttons`, `Chips`, `Search`, `Dropdown`, `Listbox`, `List itens`, `Checkbox instances`, `Badge`, `Content switcher`, `Filter bar`, `Table header`, `Table data`, `Pagination`, `Side Drawer`, `Toast`, `Tooltip`, `Empty state`, `Scroll Bar`, `Icons`, `Chevron`, `Illustrations/ ...`, `Callout`, `Cursor`.
4. **When the Library has no component** for something the screen shows: build a proper local component (variants where states differ, every value bound to a variable), named `5Mins / <Area> / <Name> (proposed)`, and place the main components in a frame named `Proposed components` on the section's last row (auto-layout horizontal, wrapping, gap 120). Use its instances in the screens. List every proposed component in the report, with what it stands in for and why the Library version could not be used.
5. Known Library gaps (flag, do not improvise): `Illustrations/ Assessments` lacks `Type=Lesson quiz, Device=Desktop`; Icons has no `refresh` glyph (`repeat` is nearest).

## 5. Tokens, never raw values

Bind every gap, padding, radius, fill and stroke to a Library variable, and every text layer to a text style. A raw number that happens to equal a token still counts as a defect. Look values up in `src/styles/tokens.css` and the DS docs, then bind the Figma variable.

**Spacing and radius** (collection `Padding/Spacing/Roundness`; the same variables drive gap, padding and corner radius):

| Var | px | Var | px | Var | px |
|---|---|---|---|---|---|
| `0` | 0 | `S` | 8 | `L` | 24 |
| `XXS` | 2 | `SSM` | 10 | `XL` | 32 |
| `XS` | 4 | `SM` | 12 | `XXL` | 40 |
| `XSS` | 6 | `M` | 16 | `100` | 100 (full radius) |
| | | `ML` | 20 | | |

Common bindings: card and input radius `SM`; icon-only button radius `100`; card padding `SM` vertical, `M` horizontal; page body gap `L`.

**Colour collections:** `Surface colours` (Page-background, Cards-background, Input-background, Input-background-elevated, Border, Border-elevated, Selected-row), `Text colours` (Text-primary, Text-secondary, Text-tertiary, Text-disabled), `Brand colours` (Primary-*, Secondary-*), `System colours` (Success-*, Warning-*, Danger-*). Border rule: `Border` on the page ground and inside drawers and modals, `Border-elevated` on cards and menus.

Raw colours are allowed only where no variable exists: illustration artwork, confetti, content-type colours inside thumbnails, and the black flow arrows on the canvas (section 7).

**Text styles** (all Poppins; never Inter):

| Style | Font | Style | Font |
|---|---|---|---|
| `Display (48)` | Bold 48 | `H5 (14)` | Bold 14 |
| `H1 (32)` | Bold 32 | `H6 (12)` | Bold 12 |
| `H2 (24)` | Bold 24 | `Paragraph L regular (16)` | Regular 16 |
| `H3 (20)` | Bold 20 | `Paragraph M regular (14)` | Regular 14 |
| `H4 (16)` | Bold 16 | `Paragraph M medium` | Medium 14 |
| | | `Paragraph M semibold (14)` | SemiBold 14 |
| | | `Paragraph S regular (12)` | Regular 12 |

Import with `figma.importStyleByKeyAsync(key)` / `figma.variables.importVariableByKeyAsync(key)`; read the keys from `search_design_system` or from an existing bound node in the target file. Copy comes verbatim from the prototype: button labels in Title Case, everything else in sentence case.

## 6. Naming

| Thing | Name |
|---|---|
| Section | the feature, sentence case (`Assign courses`) |
| Screen | `<Flow> · NN · <state>` |
| Flow callout instance | `Flow N · <title>` |
| Why callout instance | `Why` |
| Layers inside a screen | what they are, short: `Header`, `Content`, `Filters`, `Stats`, `Review list`, `Course 1`. Never leave `Frame 1317` or a default component name on a frame you built. |
| Proposed component | `5Mins / <Area> / <Name> (proposed)` |
| Arrow | `<source layer> -> <target screen>` |

## 7. Annotating the flow

All annotation uses the Library **Callout** component set (`Type` = `Why`, `Flow description`, `Note`). Fill its existing text layers; never add loose text to the canvas.

- **Why** (row 0, 1536 wide): heading "Why", body with three labels: `Context:`, `Problem to solve:`, `Solution:`. Each label on its own line, its text on the next, a blank line between labels. One or two plain sentences each. Context names every surface the feature covers. Solution says what the thing is in one line, never a list of its controls ("One page shaped for every format: the question, a chart of how everyone answered, and learner table view").
- **Flow description** (start of each row, 600 wide, row height): `Flow` = the flow title. `Description` = one opening line on what the flow is or what Correct means, then only the labelled groups that apply, each label on its own line and a blank line between groups: `Chart:`, `Table:`, `Filter:`, `Actions:` (bullets). Keep what engineering cannot see on the screen: what each control does to the data, scoring and sort rules, limits and defaults, sizes that matter to build. Never repeat copy a screen already shows (labels, titles, statuses, warnings, toasts); quote only text no screen shows, such as an email subject or an error the row does not reach. If the rules do not fit, carry the rest in a `Note` placed in the row right after the flow callout. Bullets, not paragraphs: follow the **Callout copy rules** below.
- **Write less** (Bruno cut about 40% of the Answers callouts on 2026-11-03; these are the cuts he made):
  - A spec shared by several flows (chart styling, motion, a common component) goes once in a `Note` with a link to the handover, never repeated in each Flow callout.
  - No cross-references ("as Multiple choice", "sort and filter as Situational test"). Describe only what is different in this flow.
  - Don't describe what isn't there: missing buttons, known gaps, "no on-screen change". Gaps go in the report.
  - Don't restate what the screen shows or what a standard DS control does: counts visible on screen, pagination arrows disabling, search resetting to page 1, badge colours.
  - No exports or off-screen data (CSV columns) unless the flow is about them.
  - Plain words: "%" not "share"; "on a badge" without its colours.
  - Draft, then cut: before handing over, remove every line that repeats another callout, describes the screen, or names something absent.
- **Callout copy rules** (Bruno, 2026-11-05: callouts were too verbose; readers scan, they don't read, so write for scanning). Apply to Why, Flow description and Note:
  1. **Lead with the point.** The opening line says what the flow is in 12 words or fewer. Everything after it is detail.
  2. **Bullets, not paragraphs.** Under each label, one idea per bullet, 15 words or fewer. No paragraph runs past two lines. Why lines stay one or two short sentences.
  3. **Labels as headings.** Each group gets a label on its own line (`Copy:`, `Actions:`, `Chart:`, `Table:`, `Filter:`), bullets under it, a blank line between groups. Only the groups that apply. Never use a `Rules:` label: general rules are bullets directly after the opening line and a blank line.
  4. **Condition, then result.** Write rules as `When X: Y` or `X → Y` ("No one to enrol → Assign Courses disabled"), not as a sentence that explains why.
  5. **Simplified Technical English (ASD-STE100, Bruno 2026-12-07).** Keep the articles and verbs; do not write fragments that leave them out. Remove filler ("so that", "in order to", "here we"). Use the active voice and the present tense. Use one word for one meaning. Write one idea in each sentence, with 20 words maximum. Put the condition first. The full rules are in the global CLAUDE.md, "Language and writing".
  6. **No copy the screens already show** (Bruno, 2026-12-04). The designer reads it on the screen. A `Copy:` group is only for text no screen in the row shows, each string in quotes on its own bullet.
  7. **At most five bullets per group.** More than that means a `Note`, or that some bullets restate the screen.
  8. **The cut test.** For each bullet ask: would engineering build anything differently without it? If not, delete it.
  9. House style: British English, plain words, no em dashes, button names in Title Case.

  Before (too long): "Opened from Assign Courses on a person's profile (People). The person is already chosen, so there is no People step: Courses, then Review. Assign Courses is disabled when no one would be enrolled, here because the person already has both courses and Include is off."

  After:
  ```
  Assign courses to one person, from their profile.

  • Person preset → one step, no stepper or Review
  • Course they already have → skipped unless its toggle is on
  • Every course skipped → Assign Courses disabled
  • Assign Courses → back to Course Progress, toast confirms
  ```
- **Note** (as needed): a short label placed just above the screen it explains, aligned to the detail it points at, width hugging the text (Bruno's run about 330-520 wide, 72-120 tall). Use it for edge cases, sticky behaviour, or copy such as an email subject line.
- **Cursor:** on every screen reached by a click, put a Library `Cursor` {Type=Pointer} instance on the element that is clicked to go to the next screen, absolute-positioned inside that element's parent frame, tip on the element. On a disabled control (shown with its tooltip), use `Cursor` {Type=Not Allowed} instead (Bruno, 2026-12-09). A button in its Loading state keeps the Pointer: it shows the moment after the click.
- **Hover states under the cursor (always):** wherever a cursor sits, the screen shows every hover state the prototype shows at that point, never the rest state. That means the element under the tip (button, icon button, link, menu item, chip) in its Library `State=Hover` variant, **and** any container that hovers too (a table row in its row-hover fill, a card in its hover fill, a list row). Read the hover styles from the matching `docs/design-system/*.md` and confirm them in the browser with `browser_hover` before building; bind the hover tokens, never a typed colour. A tooltip that the prototype shows on hover (every icon-only control) is shown as well. A screen with a cursor and no hover state is a defect.
- **Arrows:** connect the clicked element to the next screen when the next screen is not simply the one to its right (a jump to another row, a branch, an email or external page). Draw an elbow vector on the section, not inside a screen: stroke weight 3, black, round join, corner radius 20, end cap `ARROW_LINES`, no dash. Name it `<source layer> -> <target>`.

## 8. Workflow for any Figma write

1. Load `figma:figma-use` (and `figma:figma-generate-design` for screens, `figma:figma-generate-library` for proposed components) plus `5mins-design-system`.
2. Inspect the target section first (read-only): existing rows, callouts, screens, proposed components. If the section has a figma-learn baseline (`node .claude/skills/figma-learn/learn.mjs status`), run `Skill: figma-learn` (Compare) before you write, and take a new snapshot after the last write. Reuse what is there; never modify a pre-existing frame you were not asked to change, duplicate it instead.
   Before you write a callout, read the memory file `feedback_figma_callout_examples.md` if it exists: it shows how Bruno edits callouts.
3. List every state the prototype can reach for this flow, including the edge cases in section 2, "Every state, plus edge cases". Plan one screen per state, then map every component to the Library (section 4) before writing.
4. Build top-down in retry-safe calls (one screen, or one row of small changes, per call). Clone an existing screen with `frame.clone()` and retext it rather than rebuilding, when a similar screen exists; it keeps every instance linked.
   - **A clone copies its mistakes (Bruno, 2026-12-15).** An existing frame is not proof of the design system: an older session can have built it wrong. Before you clone a frame or a group (for example the Valid for radio group), check it against the code that renders it. Each control must be the Library component of the React component (`<Badge onDismiss>` is a Badge with `Icon right=true`, never a Chip). Each text must use the style of the code's font size (`--font-size-md` is `Paragraph M regular (14)`). Fix the source in the clone. Do not copy the error to new screens.
5. Run the audit (section 9) on the section. Fix every finding, in the frames you built **and** in every frame you cloned from. Do not report before the audit is clean. A screenshot does not replace the audit: a 16px label and a Chip look correct at screenshot scale.
6. Screenshot each new screen once and compare with the prototype.
7. Report: section link, one line per screen with node id, proposed components, audit result, edge cases covered, states named as gaps, anything left unverified.

## 9. Audit before reporting

Run `audit.js` from this folder with `use_figma`, replacing `SECTION_ID`. It walks only frames you built (it skips instance internals) and returns:

- frames without auto-layout (excluding vector artwork), spacer frames, frames with default names (`Frame 123`, `Modal/Full screen`)
- gaps, padding and radius not bound to a variable
- solid fills and strokes not bound to a variable
- text layers without a text style, or not in Poppins
- local component instances that are not `(proposed)`
- hand-drawn controls: any non-instance layer named like a DS control (Radio, Checkbox, Toggle, Button, Input, Badge, Tooltip, Tabs, ...); replace each with the Library instance
- screens whose name does not match `<Flow> · NN · <state>`, or not 1536 wide
- slot content inside instances (a drawer `Form`, a modal `Content`): the audit walks it, because those layers are built by hand
- `controlLabelSize`: a Radio or Checkbox label that is not 14px (`Paragraph M regular (14)`)
- `chipInForm`: a Library Chip inside a form slot. A value that a person removes from a set is a Badge with `Icon right=true` (badges.md)
- screens identical to the one before in the same row (same visible layers and same text), the "row of identical base pages" failure

A clean audit has every list empty except intentional raw colours (section 5). Report anything left and why.

## 10. Plugin API gotchas seen in these files

- Tables are always an instance of the Library `Table` component (`7896:2624`, key `f556add0a33a76d1bef2fc5906fa1e4c512d6d57`): a header slot, ten row slots and Pagination. Never hand-build header or row frames. Clear each slot and append fresh `Table header` / `Table data` instances (moving an existing cell into a slot fails with a stale id), then size them with the prototype's column widths and centre the `align: 'center'` columns. Hide unused row slots, and hide Pagination when all rows fit.
- `setProperties()` on an instance invalidates references to its children; re-read `children` after it.
- `Supporting text=true` on `Table data` collapses to one text node; carry the second line as `"lead\nsub"` and style ranges.
- Load each text node's own fonts (`getStyledTextSegments(['fontName'])`) before editing characters. The style is `SemiBold`, not `Semi Bold`, for Poppins in these files.
- Page context resets every call: `await figma.setCurrentPageAsync(page)` once per call, and address sections by node id (they are often not on the first page).
