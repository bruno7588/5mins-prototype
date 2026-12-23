---
name: 5mins-table
description: Data table component for 5Mins.ai - card-style bordered rows (not a gridlined table), filled header bar with optional sorting and select-all, all cell content types (text, supporting text, date, icon, checkbox, avatar, avatar group, illustration, thumbnail, progress bar, action icon, badge, button, dropdown), row states (Enabled, Hover, Selected, Selected-Hover, Disabled), pagination footer. Use for any data table, list view, records grid, or tabular layout.
---

# Table

Data table component for the 5Mins.ai admin and learner platform. Use for any rows of records: learners, enrolments, courses, roles, reports, audit logs, or any "show me rows of data" screen.

**Code:** `import Table from '@/components/Table/Table'`
**Figma:** Library `EC26cSVe9KNTCWXvYovakw`, full table dark `7896:2624` (light `11927:7332` is an instance of it, not a component), row states `7896:2804`, header `11872:3077`, cell types `11766:619`. Colours are semantic tokens resolving per mode (see `colors.md`).
**Last verified:** 2026-12-23

## Usage

**Intent:** show a set of records as rows the user can scan, compare, select in bulk and act on one at a time.

**Use when**
- The screen is "rows of records" with shared columns: people, courses, roles, enrolments, records, uploads.
- Users need to select several rows for a bulk action, sort by a column, or page through a long list.

**Don't use when**
- The items are rich visual content (thumbnails first, few fields) → use cards ([doc](cards.md))
- It is a short picker list inside a menu or dropdown → use Listbox ([doc](listbox.md))
- There are no rows yet → keep the header and show an empty state in place of the rows, and hide pagination ([doc](empty-state.md))

**Do**
- Use `src/components/Table` for every data table; don't hand-roll one.
- Keep the card-row structure: filled header bar, then a stack of separate bordered rounded rows with a 12px gap. No gridlines, no outer border.
- Pass `pagination` and let the table render the "1-10 of 28" footer; it hides itself when everything fits on one page.
- Return plain text from `render` when a cell holds only text: the table ends it in "…" if it does not fit. Set a column width that fits the usual value.
- Give fixed-width columns (actions, status) a `width` flex value such as `'0 0 56px'`; the header cell takes the same width automatically.
- Equal `flex: 1` columns are the default. An action-icon column takes a fixed `flex: 0 0 56px` (`.tbl-col-action`); match it in the header so columns line up.
- For selection, pass `selectable`, `isSelected`, `onToggleRow`, `onToggleAll` and `allSelected`, and pair it with the BulkActionBar for the bulk actions. Lead with a checkbox header (select-all) and checkbox cells; apply the selected row state when checked.
- Put row actions in a trailing column with `RowActionsMenu` and an `ariaLabel` prop naming the row.
- Mark sortable columns with `sortable: true` and a 16px `ArrowDown` trailing the label: shown on the active column (rotated 180° for descending), revealed on hover for the others.
- Use a Toggle, Checkbox, Badge or Button component inside cells, not a restyled native control.
- For read-only rows (e.g. archived records), return `'disabled'` from `getRowState`, which styles the whole row, not individual cells.
- A progress-bar cell sets the row height to 56px; check vertical rhythm when mixing it with short cells.
- Colours from semantic tokens only; rows sit on the page ground, so the row border is `--border`. The same holds inside drawers and modals, whose panels are `--page-background`.

**Don't**
- Don't build a gridlined `<table>` or a custom div table with its own classes.
- Don't write your own pagination row under a table.
- Don't hand-roll a switch in a cell; use Toggle.
- Don't wrap the table in your own horizontal scroll container; the table owns its scroll and pins the first column.
- Don't show the pagination footer for a single page of results.
- Don't turn cell text `--primary-button-background-hover` on hover unless the cell is actually clickable (a name that links to a profile, not a plain status cell).
- Don't copy styles out of `Table.tsx` / `Table.css`; use the component.

**Canonical spec:** header bar `var(--input-background)`, `var(--radius-sm)` (12px); row `1px solid var(--border)`, radius 12px; row gap `var(--space-sm)` (12px); cell padding `var(--space-s) var(--space-sm)` (8px 12px); Poppins Regular 14px/1.5, header `--text-secondary`, cells `--text-primary`; row hover `--input-background`; selected row `var(--selected-row)` / `var(--selected-row-hover)`; checkbox column 36px (12px padding + a 24px checkbox), so the text starts 12px after the checkbox; a two-line cell is 60px high; single-line cell text Regular 400, primary line of a two-line cell Medium 500; hovered cell text `--primary-button-background-hover`.

## Figma to code

The Figma table is four component sets; code is one data-driven `Table` whose cells are free-form `render` functions styled with helper classes.

**Table** (`7896:2624`)

| Figma property | Figma values | React prop | Prop values | Notes |
|---|---|---|---|---|
| Table header (slot) | header row | `columns[].header` | ReactNode per column | |
| Table row1 ... Table row10 (slots) | 10 fixed rows | `rows` + `columns[].render` | `T[]`, one render per column | code renders any number of rows; `getRowKey` required |
| Pagination (nested instance) | footer | `pagination` | `{ from, to, total, onPrev, onNext }` | hidden when everything fits on one page |

**Table row** (`7896:2804`)

| Figma property | Figma values | React prop | Prop values | Notes |
|---|---|---|---|---|
| State | Enabled / Hover / n/a | `getRowState` | `'enabled'` / `'hover'` | hover is also CSS `:hover`; `n/a` has no code value |
| Selected | false / true | `getRowState` or `isSelected` | `'selected'` | Selected + Hover is CSS `:hover` on a selected row |
| Disabled | false / true | `getRowState` | `'disabled'` | read-only rows |
| State | Focus | n/a | CSS `:focus-visible` | clickable rows (`onRowClick`) only: `tabIndex={0}`, Enter/Space open the row, 2px `--focus-ring` ring, `var(--radius-m)`, 2px offset (Figma `12496:15053`) |

**Table header** (`11872:3077`)

| Figma property | Figma values | React prop | Prop values | Notes |
|---|---|---|---|---|
| Type | Text | `columns[].header` | ReactNode | single value |
| Show checkbox (switch) | off / on | `selectable` | `true` | select-all; `onToggleAll`, `allSelected`, `selectAllIndeterminate`, `selectAllDisabled` |
| Show icon (switch) + Icon glyph | off / on, glyph | `columns[].sortable` + `onSort` | `true` | the sort arrow itself is rendered by the caller inside `header`; if both switches are on, Figma shows checkbox and arrow together |
| Disabled | false / true | n/a | CSS `.tbl-head-cell.is-disabled` | no prop sets it |
| Label (text) | "Text" | `columns[].header` | ReactNode | |
| Icon glyph (instance swap) | arrow-down | sort arrow inside `header` | 16px `ArrowDown` | shown when Icon=true |

**Table data** (`11766:619`)

| Figma property | Figma values | React prop | Prop values | Notes |
|---|---|---|---|---|
| Text | false / true | `columns[].render` | plain text | |
| Supporting text | false / true | `columns[].render` | `.tbl-stack` with `.primary` / `.supporting` | |
| date | false / true | `columns[].render` | `.tbl-date` with `.day` / `.year` | |
| Checkbox | false / true | `selectable`, `isSelected`, `onToggleRow`, `isRowSelectable` | | rendered by the table |
| Avatar | false / true | `columns[].render` | `<Avatar>` / `<AvatarGroup>` in `.tbl-media` | |
| Thumbnail | false / true | `columns[].render` | `.tbl-thumb` | |
| Icon | false / true | `columns[].render` | text + trailing 20px icon | |
| Progress bar | false / true | `columns[].render` | `<ProgressBar width={72} showValue />` | [progress-bar.md](progress-bar.md) |
| Illustration | false / true | `columns[].render` | 24px illustration in `.tbl-media` | |
| Button | false / true | `columns[].render` | `<Button>` | |
| Badge | false / true | `columns[].render` | `<Badge>` | |
| Dropdown | false / true | `columns[].render` | `<Dropdown>` | |
| Disabled | false / true | `getRowState` | `'disabled'` | |
| State | Enabled / Hover / Selected / Read-only | `getRowState`, `cellClassName` | `is-link` / `is-hover` for hover text | Read-only = `'disabled'` |
| Label (text) | "Text" | `columns[].render` | cell text | |
| Supporting label (text) | "Supporting text" | `columns[].render` | `.supporting` line | Supporting text=true |
| Date label (text) | "Jan 1, 2025" | `columns[].render` | `.tbl-date` | date=true |
| Percentage (text) | "100%" | `columns[].render` | `ProgressBar` `showValue` | Progress bar=true |
| Icon glyph (instance swap) | Danger | `columns[].render` | trailing 20px Iconsax icon | Text + Icon cell |
| Info icon (instance swap) | info | `columns[].render` | trailing icon | Illustration cells |
| Action icon (instance swap) | More | `RowActionsMenu` | kebab in `.tbl-action` | action-icon cell |

- **Figma only:** the fixed 10-row slot model; Table row `State=n/a`; Table header `Disabled` (CSS class only); Thumbnail type set (`9537:7400`, Course / Your content / Lesson) has no code component.
- **Code only:** `getRowKey`, `onRowClick`, `columns[].key`, `width`, `align`, `cellClassName`, `isRowSelectable`, `selectAllIndeterminate`, `footerStart`; the action-icon cell `.tbl-action` (kebab via `RowActionsMenu`).
- **Figma vs code drift (flagged, not changed):** the Avatar group cell in Figma table data overlaps its 32px avatars by `-8px` with an 11px "+N" on `Page-background-hover` in `--text-secondary`, while the Avatar Group component (`avatars.md`, `AvatarGroup.css`) uses `-12px` and a `--border` bubble with `--text-tertiary` text. The table keeps using `<AvatarGroup>` until the two are reconciled. The checkbox + avatar single-line Enabled variant also uses a 40px avatar where its Hover, Selected and Read-only siblings use 32px; the table follows 32px. Row hover uses `--input-background`, the same fill as the header bar, which matches the Figma row-state variable `Input-background`; selected rows use `--selected-row` / `--selected-row-hover`, matching the Figma variables.

**Prototype API** (`src/components/Table/Table.tsx`)
- `columns: Column<T>[]` with `key`, `header`, `render`, optional `sortable`, `width` (CSS flex shorthand), `align` (`left` | `right` | `center`), `cellClassName`.
- `rows`, `getRowKey` (required), `getRowState` (`enabled` | `hover` | `selected` | `disabled`), `onRowClick`.
- Selection: `selectable`, `isSelected`, `isRowSelectable`, `onToggleRow`, `onToggleAll`, `allSelected`, `selectAllIndeterminate`, `selectAllDisabled`.
- `onSort(key)`; the sort arrow itself is rendered by the caller inside `header`.
- `pagination: { from, to, total, onPrev, onNext }`.
- `footerStart`: content for the left of the footer line, level with the pagination and 20px under the last row (e.g. a step's commit button). Without it the footer is the right-aligned pagination alone.

**Production:**

| Design system | `@web/ui` component | Props mapping | Known drift |
|---|---|---|---|
| Table | _to be mapped by engineering_ | | |

## Anatomy

This is **not** a traditional gridlined table. The defining structure is:

- The table is a vertical flex column with a `12px` gap between elements.
- The header is a **filled bar**: `background: var(--input-background)`, `border-radius: var(--radius-sm)` (12px), header cells padded `8px 12px` (`--space-s --space-sm`), text in `--text-secondary`.
- Each data row is its own self-contained card: a `1px` border, `12px` corner radius, with the 12px gap showing the page background between rows.
- There are no vertical column dividers and no single outer table border.
- A pagination footer sits below, right-aligned.

If you render a classic bordered grid with shared cell lines, it is wrong. Think "stack of rounded row-cards under a filled header bar".

```
   Header    Header    Header    Header          <- filled bar, text-secondary
 (12px gap)
┌─────────────────────────────────────────────┐
│  Cell      Cell      Cell      Cell          │  <- bordered rounded card
└─────────────────────────────────────────────┘
 (12px gap)
┌─────────────────────────────────────────────┐
│  Cell      Cell      Cell      Cell          │  <- bordered rounded card
└─────────────────────────────────────────────┘
                              1-10 of 28  <  >     <- pagination, right-aligned
```

| Part | What it is |
|---|---|
| Table | flex column, `gap: 12px`, `align-items: flex-end` (so pagination right-aligns) |
| Header row | flex row, `background: --input-background`, `border-radius: 12px`, cells share the same column widths as data rows |
| Header cell | `flex: 1`, `padding: 8px 12px`, text in `--text-secondary` |
| Data row | flex row, `border: 1px solid --border`, `border-radius: 12px` |
| Data cell | `flex: 1`, `padding: 8px 12px`, text in `--text-primary` |
| Pagination | flex row, `gap: 16px`, "x-y of N" label + prev/next 16px icons |

Columns size by `flex: 1` and `min-width: 0` by default (equal width, long text cut by `TruncatedText`, see [text-overflow.md](text-overflow.md)). For fixed-width columns (e.g. an action-icon column), override `flex` on that single cell in both header and rows so they stay aligned.

### Pagination footer

Label format: `"1-10 of 28"`. The footer right-aligns because the table container uses `align-items: flex-end`. Prev/next are 16px icons; disabled nav uses `opacity: 0.4`.

## Variants

### Header types

Header cells carry the same `flex` widths as the row below. Text is `--text-secondary` (or `--text-disabled` when disabled).

| Type | Composition |
|---|---|
| Text | label only |
| Checkbox + text | 24px select-all checkbox + label, `gap: 12px`; the empty box outline is `--text-secondary`, as the label |
| Text + sort | label + trailing 16px `ArrowDown`, `gap: 4px` (sortable column); hidden until hover except on the active column, rotated 180° for descending |
| Checkbox + text + sort | all three |

### Cell content types

Every cell is `flex: 1; display: flex; align-items: center; padding: 8px 12px; min-width: 0;`. The inner gap is `12px` when the cell holds an icon, avatar, thumbnail, or checkbox beside text, otherwise `0`.

| Type | Composition |
|---|---|
| Text | single line, `--text-primary` |
| No value | a dash (`–`) or a "No X" label ("No expiry", "No CPD", "No pass score") in `--text-disabled`, via `.tbl-novalue` |
| Text + supporting | two lines: **Medium (500)** primary + Regular secondary, `2px` gap |
| Date | two lines: "Jan 1," (14px) over "2025" (12px `--text-tertiary`) |
| Text + icon | text + trailing 20px icon, `gap: 12px` |
| Checkbox | leading 24px checkbox + text, `gap: 12px` (checked fill per `selection-controls.md`); hover is a circular `--cards-background-hover` disc |
| Avatar | `<Avatar size={32}>` + text, `gap: 12px` |
| Avatar + supporting | `<Avatar size={40}>` + two-line info |
| Avatar group | `<AvatarGroup size={32}>`: overlapping 32px avatars (`-12px` overlap, 1px `--page-background` ring); "+N" is a same-size 32px circle via `remaining` ([avatars.md](avatars.md)) |
| Illustration | 24px skill / gamification icon + text |
| Thumbnail | 72×44 rounded (`8px`) image + text (`.tbl-thumb`) |
| Progress bar | `<ProgressBar value={n} width={72} showValue />`: 72px x 8px, 8 segments, % label 8px after it; row height 56px. Green at 100% is built in ([progress-bar.md](progress-bar.md)) |
| Action icon | centred 20px kebab in a 28px circular button; hover fills it with `--input-background-hover` |
| Badge | status pill (e.g. success: tick + label on `rgba(24,169,87,0.16)`) |
| Button | small outlined button (`12px` Bold label, `8px` radius) |
| Dropdown | bordered input + chevron (`12px` radius) |

Checkboxes, radios and toggles in cells follow `selection-controls.md`. The 24px box with the amber checked fill comes from that spec; do not reinvent it here.

Helper classes `Table.css` provides for cell content: `.tbl-media` (media + text, 12px gap), `.tbl-stack` with `.primary` / `.supporting` (two-line stack, 2px gap), `.tbl-novalue` (no value, `--text-disabled`), `.tbl-date` with `.day` / `.year`, `.tbl-thumb` (72×44), `.tbl-action`, `.tbl-col-action` (`flex: 0 0 56px`), and `is-link` / `is-overflow` via `cellClassName`.

## States

### Row states

| State | Background | Border | Cell text |
|---|---|---|---|
| Enabled | transparent | `--border` | `--text-primary` |
| Hover | `--input-background` | `--border` | `--text-primary` (interactive cells go to `--primary-button-background-hover`) |
| Selected | `--selected-row` | `--selected-row` | `--text-primary` |
| Selected + Hover | `--selected-row-hover` | `--selected-row-hover` | `--text-primary` |
| Disabled (read-only) | transparent | `--border` | `--text-disabled` |
| Focus (clickable rows) | unchanged | unchanged, plus a 2px `--focus-ring` outline, 2px offset, radius `var(--radius-m)` | unchanged |

Selected rows use `var(--selected-row)` when enabled and `var(--selected-row-hover)` on hover, applied to both background and border (`Table.css`). They mirror the Figma variables `Selected-row` / `Selected-row-hover`: Secondary-500 `#FFBB38` at 16% / 24% in both modes, so there is no dark override. Do not use the solid amber for the row fill. Checkboxes take their checked fill from `selection-controls.md` (`--control-selected`).

### Cell states (apply within any content type)

- Enabled: base styling.
- Hover: interactive text turns `--primary-button-background-hover` (`#005862` light / `#33E2F7` dark); with a two-line stack, the whole cluster turns (built in for `is-link` cells that use `.tbl-stack`); action icons gain a circular `--input-background-hover` fill; row checkboxes gain a circular `--cards-background-hover` fill.
- Selected: checkbox shows the amber tick.
- No value (rule, 2026-12-11): a cell with no value shows a dash or a "No X" label ("No expiry", "No CPD", "No pass score") in `--text-disabled`. Never `--text-tertiary` and never `--text-primary`. Use `.tbl-novalue`.
- Read-only / disabled: all text goes to `--text-disabled`, two-line stacks and dates included; avatars and thumbnails get `mix-blend-mode: luminosity`; action icons turn `--text-disabled`.
- Focus-visible: every interactive cell element needs a visible `:focus-visible` indicator.

## Tokens

Use the semantic token names, not raw hex. Cross-reference `colors.md`, `layout.md`.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--space-sm` | `12px` | `12px` | cell padding-x, row gap, row radius |
| `--space-s` | `8px` | `8px` | cell padding-y |
| `--space-xs` | `4px` | `4px` | tight gaps |
| `--border` | `#DFE1E6` | `#2D313D` | row border, progress track |
| `--input-background` | `rgba(191,194,204,0.16)` | `rgba(69,76,94,0.16)` | header bar fill, row hover background, action-icon hover pill |
| `--text-primary` | `#20222A` | `#F9F9FA` | cell content |
| `--text-secondary` | `#454C5E` | `#BFC2CC` | header text, supporting text |
| `--text-tertiary` | `#656B7C` | `#9EA4B3` | date year line |
| `--text-disabled` | `#9EA4B3` | `#656B7C` | read-only / disabled cell text |
| `--primary-button-background-hover` | `#005862` | `#33E2F7` | hovered link-cell text (Figma `Primary-button-background-hover`) |
| `--input-background-hover` | `#DFE1E6` | `#383D4C` | action-icon hover disc |
| `--cards-background-hover` | `#EFF0F2` | `#383D4C` | row checkbox hover disc |
| `--text-success` | `#11763D` | `#18A957` | success badge text |
| `--primary-button-background` | `#008393` | `#00CEE6` | progress bar fill |
| `--success-500` | `#18A957` | `#18A957` | progress bar fill at 100% |
| `--focus-ring` | per colors.md | per colors.md | clickable row focus ring |
| `--selected-row` / `--selected-row-hover` | Secondary-500 at 16% / 24% | same | selected row background and border |

### Typography

All table text is Poppins, `14px`, `line-height: 1.5`.

| Element | Weight | Colour |
|---|---|---|
| Header cell | Regular (400) | `--text-secondary` |
| Data cell (single line) | Regular (400) | `--text-primary` |
| Primary line of a two-line cell | **Medium (500)** (Regular when the stack has no supporting line) | `--text-primary` |
| Supporting text line | Regular (400) | `--text-secondary` |
| Date day line | Regular (400), 14px | `--text-primary` |
| Date year line | Regular (400), 12px | `--text-tertiary` |
| Badge label | Medium (500), 14px, line-height 1.2 | semantic |
| Button label | Bold (700), 12px | semantic |

## Accessibility

- Every interactive cell element needs a visible `:focus-visible` indicator and an `aria-label` where there is no text (action icons, pagination nav).
- A clickable row (`onRowClick`) is in the Tab order and opens on Enter or Space; keys pressed inside its own controls (checkbox, buttons, inputs) stay with those controls.
- Pagination nav buttons are named "Previous page" / "Next page" and set `aria-disabled` at the ends.
- `RowActionsMenu` takes an `ariaLabel` naming the row.

## Examples

```tsx
import { ArrowDown } from 'iconsax-react'
import Table from '@/components/Table/Table'
import Avatar from '@/components/Avatar/Avatar'
import RowActionsMenu from '@/components/RowActionsMenu/RowActionsMenu'

<Table
  columns={[
    { key: 'name', header: 'Name', render: (u) => (
      <span className="tbl-media">
        <Avatar size={40} src={u.avatar} />
        <span className="tbl-stack">
          <span className="primary">{u.name}</span>
          <span className="supporting">{u.email}</span>
        </span>
      </span>
    )},
    { key: 'role', sortable: true, render: (u) => u.role, header: (
      <>Role <ArrowDown size={16} color="currentColor" className={sortArrowClass('role')} /></>
    )},
    { key: 'actions', header: '', width: '0 0 56px', align: 'center', cellClassName: 'is-overflow',
      render: (u) => <RowActionsMenu ariaLabel={`Actions for ${u.name}`} items={actionsFor(u)} /> },
  ]}
  rows={people}
  getRowKey={(u) => u.id}
  selectable
  isSelected={(u) => selectedIds.has(u.id)}
  onToggleRow={(u) => toggle(u.id)}
  onToggleAll={toggleAll}
  allSelected={allSelected}
  onSort={handleSort}
  pagination={{ from: 1, to: 10, total: 28, onPrev, onNext }}
/>
```

The sort arrow class (`sortArrowClass` above) is the caller's: show it on the active column, rotate 180° for descending, reveal it on hover for the others (see `.up-sort` in `UserProfile.css`).

## Related

- `colors.md` - row border, hover, and selected backgrounds, plus the raw palette behind the tokens
- `typography.md` - the Poppins type scale
- `iconography.md` - sort, kebab, and status icons
- `selection-controls.md` - the checkbox used in selectable tables
- `badges.md` - the badge cell type
- `buttons.md` - the button cell type
- `avatars.md` - avatar and avatar group cells
- `bulk-action-bar.md` - bulk actions for selected rows
- `row-actions-menu.md` - the trailing row actions
