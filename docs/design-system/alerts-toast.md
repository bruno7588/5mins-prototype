---
name: 5mins-alerts-toast
description: Alert (Informative, Warning, Success) and Toast components for 5Mins.ai. Alert is the inline banner (neutral guidance, warning strips, success notes, CTA banners); Toast is the floating auto-dismissing feedback pill (Success/Warning/Error/Info) shown after an action. Trigger this skill whenever building any alert, callout, warning strip, info banner, success banner, notification box, toast, or snackbar in the 5Mins.ai admin or learner UI.
---

# Alert, Toast and Tooltip

Three informative components:

- **Alert:** inline banner in three types, with the same layouts on every type:
  - **Informative:** neutral surface, for guidance, tips and contextual help (was "Callout")
  - **Warning:** warning tint, for system warnings and attention-required messages (was "Alert")
  - **Success:** success tint, for a good outcome that must stay on screen
- **Toast:** floating, solid-colour feedback pill that confirms an action and auto-dismisses
- **Tooltip:** small dark floating label on hover or focus of a trigger, for nonessential context

Every colour is a semantic token that resolves per mode (see `colors.md`), except where a literal is called out.

## Choosing between them

Pick by persistence and placement:

| | Alert Informative | Alert Warning | Alert Success | Toast | Tooltip |
|---|---|---|---|---|---|
| Placement | inline with content | inline with content | inline with content | floating overlay | floating, anchored to a trigger |
| Trigger | always visible | always visible | always visible | after an action | hover / focus |
| Purpose | guidance / tips | warnings needing attention | a good outcome to keep on screen | action feedback | nonessential context |
| Dismissal | persistent | persistent | persistent | auto (~5s) | on leave/blur |
| Fill | translucent neutral (`--input-background`) | `--badge-warning-background` | `--badge-success-background` | solid semantic colour | `--tooltip-background` |
| Type scale | Regular 14 (title H5 Bold 14) | SemiBold 14 one line; title H5 Bold 14 + Regular 14 | as Warning | **Bold 16** | Regular 14 |

- Use **Informative** for tips, guidance, onboarding hints, feature announcements.
- Use **Warning** for system warnings, expiring content, required actions.
- Use **Success** when only good news follows from an action and the person must read it before they continue (for example "4 learners will pass"). After the action, use a Toast.

---

## Alert

Inline banner: one React component, `type="Informative"` (default), `type="Warning"` or `type="Success"`.

**Code:** `import Alert from '@/components/Alert/Alert'`
**Figma:** Library `EC26cSVe9KNTCWXvYovakw`, `3658:32304`. Both modes share identical structure.
**Last verified:** 2026-12-22 (Library rebuilt: three types with the same 24 layouts, Success without illustration; 64 variants)

### Quick pick (for agents)

Pick the row, copy the props. Every row is one Library variant. Swap `type` for the same layout on another type.

| Need | Props |
|---|---|
| Neutral tip, one line | `message` (+ `icon` for the info glyph, or `illustration` for the pin) |
| Neutral tip with a headline | `title` + `message` (or `bullets`) + `illustration` or nothing |
| Long guidance the admin can fold away | `icon` + `title` + `message`: opens and closes from its title row, action under the text (every type) |
| Tip with a feature illustration | `customIcon={<img ... className="alert__icon" />}` + `title` + `message` (never collapsible) |
| Warning, one line | `type="Warning"` + `message` (+ `icon` for the warning glyph, or `illustration` for the bell) |
| Warning with a headline | `type="Warning"` + `title` + `message` + `icon` or `illustration` |
| Warning with a fix | `type="Warning"` + `customIcon` or nothing + `title` + `message` + `button` + `buttonLabel` + `onButtonClick` |
| Good outcome, one line | `type="Success"` + `message` (+ `icon` for the tick) |
| Good outcome with a headline | `type="Success"` + `title` + `message` |

### Usage

#### Informative

**Intent:** persistent, neutral guidance inside the flow of a page, drawer or modal. It tells the admin what will happen or how something works before they act.

**Use when**
- Explaining the consequences of an action inside its modal, e.g. a "What happens:" title with bullets
- Saying why nothing can be done, or what will be skipped
- Giving guidance at the top of a create or configure drawer

**Don't use when**
- Something is at risk or needs attention → Warning
- Only good news follows from the action → Success
- Confirming an action that just happened → Toast (this doc)
- Adding nonessential context to one control → Tooltip (this doc)
- The admin must make a blocking decision → ConfirmModal ([doc](confirm-modal.md))

**Do**
- Use `<Alert>` (Informative is the default) or `<Alert type="Informative">`
- Use `title` + `bullets` for a list of consequences, only when the message genuinely needs a title + list structure
- Use `icon` for the platform `InfoIcon`, `illustration` for the Library pin, or `customIcon` for a feature illustration; pick one
- Keep the button label short (1-2 words) and in Title Case

**Don't**
- Don't hand-roll a grey guidance box with its own colours; use the Alert
- Don't use `supportingText`; it is not a prop in code
- Don't use both `illustration` and `icon` together; `icon` wins
- Don't add your own chevron or collapse; use `icon` + `title` + supporting text

#### Warning

**Intent:** persistent inline warning that something needs attention, or that an action will affect other people.

**Use when**
- Warning before an edit that changes things for others (e.g. learners who hold a role)
- Flagging a data problem the admin should fix, with a button that takes them to the fix
- Stating what an action will skip or cannot do

**Don't use when**
- The message is neutral guidance → Informative
- Confirming an action → Toast (this doc)
- The admin must decide before continuing → ConfirmModal ([doc](confirm-modal.md))

**Do**
- Use `<Alert type="Warning">`
- Use `icon` for the warning triangle (Iconsax `Danger` Bold, the Library default), or `illustration` for the Library bell
- Show the count of people the change affects in the title, e.g. "266 learners can still earn CPD hours", and hide the Warning when the count is 0
- Use `title` + `message` when the warning needs a headline and an explanation
- `message` takes a node when part of it needs weight, e.g. a SemiBold course name in running text
- Show one Warning at a time in a drawer or modal; when two apply, show the one the admin must fix first

**Don't**
- Don't pass `bullets`; only Informative renders them; use `title` + `message`
- Don't hardcode the warning colour; use `var(--text-warning)` (resolves per mode)

#### Success

**Intent:** persistent inline note that the result of an action is good, when the person must see it before they continue.

**Use when**
- A confirmation shows only good news, e.g. a Pass Score change where learners only go from failed to passed

**Don't use when**
- The action already happened → Toast (this doc)
- The news is mixed → Warning

**Do**
- Use `<Alert type="Success">`; `icon` shows the Iconsax `TickCircle` Bold
- Keep it short; one line is usually enough

**Don't**
- Don't use `illustration`; Success has no illustration in the Library
- Don't pass `bullets`; use `title` + `message`

### Figma to code

| Figma property | Figma values | React prop | Prop values | Notes |
|---|---|---|---|---|
| Type | Informative / Warning / Success | `type` | `'Informative'` (default) / `'Warning'` / `'Success'` | same casing. Renamed 2026-12-22 from Callout / Alert |
| Illustration | false / true | `illustration` | `false` (default) / `true` | the Library bell on Warning (12px to the text), the Library pin on Informative (8px to the text). Success has none. Assets: `src/assets/emoji/bell.svg`, `pin.svg`, `pin-tall.svg` (pin with supporting text, 2px down). Informative can swap the pin for its own illustration through `customIcon` |
| Icon | false / true | `icon` | `false` (default) / `true` | Informative: the platform `InfoIcon`. Warning: Iconsax `Danger` Bold. Success: Iconsax `TickCircle` Bold. 20px, 12px to the text. `customIcon` swaps the glyph. Icon wins over Illustration |
| Button | false / true | `button` | `false` (default) / `true` | a Text button in the type intent; label from `buttonLabel`, handler `onButtonClick` |
| Supporting text | false / true | n/a | `title` + `message` (every type) or `title` + `bullets` (Informative) | no 1:1 prop; these render the body |
| Close | false / true | `onClose` | handler | renders the 24px close × at the row end |
| Title | text | `title` | string | the title line of a Supporting text variant |
| Message | text | `message` | string | the single line without Supporting text |
| Body | text | `bullets` (Informative) or `message` | string[] / string | the body under the title in Supporting text variants |
| Icon glyph | instance swap (default info) | `customIcon` | ReactNode | Informative icon slot; the default info glyph is `icon` |
| Warning glyph | instance swap (default `Danger` Bold) | `customIcon` | ReactNode | Warning icon slot |
| Success glyph | instance swap (default `TickCircle` Bold) | `customIcon` | ReactNode | Success icon slot |

- **Figma only:** `Supporting text` as a boolean (code has no `supportingText` prop).
- **Behaviour in code only:** Icon + Supporting text opens and closes from its title row, on every type (Figma shows it open, with `ArrowUp2`; closed, the arrow turns down).
- **Code only:** `buttonLabel` (set on the nested Buttons instance in Figma), `onButtonClick`, `className`.

**Production:**

| Design system | `@web/ui` component | Props mapping | Known drift |
|---|---|---|---|
| Alert (Informative, Warning, Success) | _to be mapped by engineering_ | | |

### Shared spec

Every type follows common practice across mature design systems (Polaris Banner, Atlassian Section message, Carbon inline notification, Apple HIG): one padding, the icon on the first line, the title and supporting text read as one group, and one action. Informative is neutral (Text-secondary title and message); Warning and Success keep every line in their type colour on their tint. Every type uses a Text button in its intent.

```
One line:        [ icon ] [ message ...................... ] [ Action ] [ × ]
Supporting text: [ icon ] [ Title                          ] [ Action ] [ × ]
                          [ Supporting text                ]
```

| Part | Spec |
|---|---|
| Container | radius `var(--radius-sm)` (12px); padding `var(--space-sm) var(--space-m)` (12px 16px) in every variant; no border |
| Icon | 20px; centred on a one-line row, on the first line with supporting text; 12px (`--space-sm`) to the text, also after the Warning bell. With the Informative pin or no icon the row gap is 8px (`--space-s`) |
| Collapse (Icon + Supporting text, every type) | the title row is a button: title, then `ArrowUp2` 16px at the row end, 12px gap; the supporting text 4px under it; the action 8px under the text, left-aligned. Closed: only the title row shows, the arrow turns 180 degrees (200ms ease-out). Opens and closes with the shared `Collapse` |
| Title | Over supporting text: H5 (14 / 700). Informative `--text-secondary`, Warning `--text-warning`, Success `--text-success` |
| Supporting text | 14px, 4px (`--space-xs`) under the title; Paragraph M Regular; in the type colour; bullets (Informative) 21px indent, 4px apart |
| One-line message | Informative: Paragraph M Regular, `--text-secondary`. Warning and Success: Paragraph M SemiBold, in the type colour |
| Action | shared `Button hierarchy="text"` with `intent` default / warning / success. Always 24px from the text. One line: on the far right, centred. With supporting text: on the right, on the title line. Collapsible: under the text |
| Close × (`onClose`) | Optional; most banners have none. Use it only when the person can dismiss the banner. 24px round button at the row end, centred on the banner height. Informative: `--text-secondary`, `--text-primary` on hover. Warning and Success: the type colour at rest and on hover |

### States

The Alert is static, except Icon + Supporting text: its title row opens and closes the text (`aria-expanded`, `aria-controls`). The action has the Button states ([buttons.md](buttons.md)); the close × fills `--page-background-hover` on hover; the title row, the action and the close × show the 2px `--focus-ring` ring on focus-visible only.

### Tokens

| Token | Used for |
|---|---|
| `--input-background` | Informative surface (the Informative badge tint) |
| `--badge-warning-background` (Warning-500 @ 16%) | Warning surface (the Warning badge tint) |
| `--badge-success-background` (Success-500 @ 16%) | Success surface (the Success badge tint) |
| `--text-warning` | Warning glyph, title, message, close × |
| `--text-success` | Success glyph, title, message, close × |
| `--text-secondary` | Informative title, message, supporting text and icon; close × |
| `--text-primary` | Informative close × on hover |
| `--radius-sm`, `--space-sm`, `--space-m`, `--space-xs`, `--space-s` | radius, padding and icon gap, padding, title gap, row gap with an illustration or no icon |

### Accessibility

- Informative text is `--text-secondary`. Warning text is `--text-warning` on its tint, which measures about 2.4:1 in light mode, under the 4.5:1 AA minimum; keep Warning copy short and paired with the warning glyph. Success has the same limit; pair it with the tick.
- The glyph and the words carry the meaning together; colour is never the only signal.
- The close × is a button named "Dismiss". The bell and pin illustrations are decorative (`alt=""`). The collapse arrow is decorative; the title row button carries the state through `aria-expanded`.

### Examples

```tsx
import Alert from '@/components/Alert/Alert'

// Informative: one line with the info icon
<Alert icon message="Learners see this change the next time they open the course." />

// Collapsible Informative: icon + title + body, the text button under the text
<Alert
  icon
  title="What happens:"
  bullets={['Learners keep their progress', 'Reminders stop for this course']}
  button
  buttonLabel="View Course"
  onButtonClick={openCourse}
/>

// Informative with the Library pin, one line
<Alert illustration message="Learners see this change the next time they open the course." />

// Warning with the Library bell: a count of the people it affects
<Alert
  type="Warning"
  illustration
  title="266 learners can still earn CPD hours"
  message="If you turn off CPD hours, these learners do not earn hours for these courses. Hours that learners earned before do not change."
/>

// Warning: headline + explanation, Text button fix on the title line
<Alert
  type="Warning"
  title="3 roles have no courses"
  message="Learners in these roles won't be assigned anything."
  button
  buttonLabel="Assign Courses"
  onButtonClick={openRoles}
/>

// Success: one line with the tick
<Alert type="Success" icon message="4 learners will pass and get their certificate" />
```

---

## Toast

A floating feedback pill that appears after an action (save, delete, error) and auto-dismisses. Unlike the Alert it is not inline: it overlays the page, hugs its content, and uses solid semantic fills with a near-white Bold label in **both modes**.

**Code:** `import ToastContainer, { useToast } from '@/components/Toast/Toast'`
**Figma:** Library `EC26cSVe9KNTCWXvYovakw`, `5045:14119` (single node, no light/dark pair)
**Last verified:** 2026-09-29

### Usage

**Intent:** floating, auto-dismissing feedback that an action succeeded or failed. Label only: a toast has no action or Undo button.

**Use when**
- Confirming a save, add, remove or publish (most call sites are `success`)
- Reporting a failed save or a follow-up warning after an action
- Confirming a draft save, which does not earn the course-created modal

**Don't use when**
- The message must stay on screen or be read before acting → Alert (this doc)
- The admin must decide → ConfirmModal ([doc](confirm-modal.md))
- Celebrating a newly created course → the success modal on Your Courses
- Explaining a control on hover → Tooltip (this doc)

**Do**
- Call `useToast()` in the component that triggers the toast and render its `<ToastContainer toasts={toasts} />` there; trigger with `show(type, message)`. Several components on one page can each own a container (Course details composes five), and they all stack at the bottom centre
- Pick the type by outcome: `success`, `error`, `warning`, `info`
- Keep the message to one short line; the pill never wraps ("Saved", "Course published")

**Don't**
- Don't add more than one action, or any other button, to a toast; if the user must act, use a Dialog or Alert instead
- Don't shorten the 5s auto-dismiss; long messages need the reading time
- Don't hand-roll a toast or recolour the fills

**Canonical spec:** padding `var(--space-sm) var(--space-m)` (12px 16px); radius `var(--radius-sm)` (12px); gap `var(--space-s)` (8px); label 16px Bold `var(--neutral-25)` on every fill; icon 24px; fills `var(--success-500)`, `var(--danger-500)`, `var(--warning-600)`, `var(--neutral-700)` (info); stacked bottom centre, `var(--space-l)` (24px) from the bottom, above drawers; 5s; it rises 8px on the house spring (`--spring`) and leaves down the same path, a 200ms fade under reduced motion. **Mobile app:** full width with `var(--space-m)` (16px) sides, `var(--space-ml)` (20px) from the bottom edge, label wraps (Figma Lessons-Feed `10758:36883`); the phone frame scopes this, so pages call Toast as usual.

### Figma to code

| Figma property | Figma values | React prop | Prop values | Notes |
|---|---|---|---|---|
| Type | Success / Warning / Error / Info | `show(type, …)` | `'success'` / `'warning'` / `'error'` / `'info'` | lower case in code |
| Show icon | true / false (boolean) | `ToastContainer` `icon` | `true` (default) / `false` | the glyph follows Type |
| Message | text | `show(…, message)` | string | second `show` argument, one short line |

- **Figma only:** none.
- **Code only:** a custom icon (third `show` argument, an Iconsax icon that replaces the type icon when the action has its own glyph); for work under way, pass `ToastSpinner`, a 24px ring in `currentColor` that turns every 0.8s (1.6s under reduced motion), e.g. `show('success', 'Downloading plan.pdf', ToastSpinner)`; `ToastContainer` `className`; the `useToast()` hook (`{ toasts, show }`).
- **Figma vs code drift:** Figma's Info icon is io5 `IoInformationCircleOutline`; code uses Iconsax `InfoCircle`, because Iconsax is the project's only icon set. The single Figma node has no light pair.

**Production:**

| Design system | `@web/ui` component | Props mapping | Known drift |
|---|---|---|---|
| Toast | _to be mapped by engineering_ | | |

### Anatomy

```
Padding:   12px 16px   (--space-sm --space-m)
Radius:    12px        (--radius-sm)
Gap:       8px         (icon ↔ label)
Shadow:    Shadow L, var(--shadow-l)
Label:     Poppins Bold 16 (H4), var(--neutral-25) - near-white on every fill
Icon:      optional, 24px, same near-white
Width:     hugs content (no fixed width)
```

### Variants

| Type | Background | Icon (24px) |
|---|---|---|
| **Info** | `--neutral-700` `#2D313D`, a fixed dark neutral pill in both modes (Library `5812:115`) | Iconsax `InfoCircle` |
| **Success** | `--success-500` `#18A957` | Iconsax `TickCircle` |
| **Warning** | `--warning-600` `#E88206` | warning triangle (Iconsax `Danger`) |
| **Error** | `--danger-500` `#DF1642` | warning triangle (Iconsax `Danger`) |

### States

| State | Behaviour |
|---|---|
| Showing | appears on action feedback, stacked bottom centre (or per app convention) |
| Fading | auto-dismisses after ~5s, leaving down 8px on the house spring. Budget roughly 1s to notice the pill plus ~300ms per word (200wpm); raise the duration rather than let a long message time out before it can be read |
| Action focus-visible | `outline: 2px solid currentColor`, offset 3px, radius 2px |

**Info fill:** the Library binds Info to `Neutral-700` (`5812:115`). Code uses the raw `--neutral-700` (`#2D313D`), which does not change per mode, so the near-white label stays legible in light mode too.

### Tokens

```css
.toast {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-s);                    /* 8px */
  padding: var(--space-sm) var(--space-m); /* 12px 16px */
  border-radius: var(--radius-sm);        /* 12px */
  box-shadow: var(--shadow-l);
  font: 700 16px/1.5 'Poppins', sans-serif;
  color: var(--neutral-25);
  width: fit-content;
}

.toast--info    { background: var(--neutral-700); }  /* see the Info fill note */
.toast--success { background: var(--success-500); }
.toast--warning { background: var(--warning-600); }
.toast--error   { background: var(--danger-500); }
```

### Accessibility

- `role="status"` (Info/Success) or `role="alert"` (Warning/Error) so screen readers announce it.

### Content

- One line, no wrapping on desktop; keep messages short ("Saved", "Course published").

### Examples

```tsx
import ToastContainer, { useToast } from '@/components/Toast/Toast'

const { toasts, show } = useToast()

show('success', 'Course published')

<ToastContainer toasts={toasts} />
```

---

## Tooltip

A small dark floating label that appears on hover or focus of a trigger. The information must be contextual, useful, and **nonessential**; never put required content in a tooltip.

**Code:** `import Tooltip from '@/components/Tooltip/Tooltip'`
**Figma:** Library `EC26cSVe9KNTCWXvYovakw`, `2683:29027`
**Last verified:** 2026-11-16

### Usage

**Intent:** a short, nonessential label or explanation shown on hover or focus of a trigger.

**Use when**
- Naming an icon-only button
- Explaining why a button is disabled, naming the field that is actually missing
- Explaining a metric, column header or toggle through the info-icon anchor

**Don't use when**
- The content is needed to complete the task → inline text or an Informative Alert (this doc)
- The content needs links or buttons → a menu or listbox ([doc](listbox.md))
- Confirming an action → Toast (this doc)

**Do**
- Use the shared `Tooltip`: the default `icon` renders the info-icon anchor; pass `icon={false}` and wrap your own trigger as `children`
- Wrap a disabled button rather than rendering the tooltip conditionally; the hover handlers sit on Tooltip's own wrapper, so it still fires over the disabled button
- Keep the wrapper mounted and silence it with `disabled`, rather than swapping it in and out
- Hide it while a menu it would overlap is open
- Default to `position="Top"`; choose another side only when Top would clip. The component does not flip automatically
- Make the text specific to the current state

**Don't**
- Don't hand-roll tooltip bubbles; use `Tooltip`, not a native `title=` attribute
- Don't put bold text, links or buttons inside (interactive content belongs in a popover/listbox)
- Don't hardcode the background; use `var(--tooltip-background)`

**Canonical spec:** background `var(--tooltip-background)` (Neutral-900 `#0F1014` in both modes); text 14px Regular `var(--neutral-25)`; padding `var(--space-sm)` (12px all round); radius `var(--radius-sm)` (12px); max width 288px; caret 12×6px; 4px (`var(--space-xs)`) between the trigger and the bubble for Top and Bottom, 8px (`var(--space-s)`) for Left and Right; shadow Shadow L as `filter: drop-shadow(...)` so the caret is shadowed too; anchor icon 20px (16px in dense rows).

### Figma to code

| Figma property | Figma values | React prop | Prop values | Notes |
|---|---|---|---|---|
| Position | Top / Bottom / Left / Right | `position` | `'Top'` (default) / `'Bottom'` / `'Left'` / `'Right'` | which side of the trigger the tooltip appears on (caret points back at the trigger) |
| Alignment | Center / Start / End | `alignment` | `'Center'` (default) / `'Start'` / `'End'` | caret placement along the edge; Start/End apply to Top/Bottom only; Left/Right are always Center |
| Icon | True / False | `icon` | `true` (default) / `false` | renders the platform `InfoIcon` (20px, `iconSize` 16 for dense rows) as the anchor (info-icon-with-tooltip pattern), 4px gap to the body. Pass `icon={false}` to wrap your own trigger as `children`. Stays a variant in Figma: the bubble's sizing, radius and alignment differ between True and False |
| Text | text | `text` | string or node | |

- **Figma only:** none.
- **Code only:** `iconSize`, `iconColor`, `disabled` (silences it without unmounting), `children` (the trigger when `icon={false}`), `className`, `bodyClassName`. The bubble portals to `<body>` so overflow never clips it.

**Production:**

| Design system | `@web/ui` component | Props mapping | Known drift |
|---|---|---|---|
| Tooltip | _to be mapped by engineering_ | | |

### Anatomy

```
Background:  var(--tooltip-background)   /* #0F1014 (Neutral-900), both modes */
Padding:     12px       (--space-sm)
Gap:         4px        (--space-xs) between the trigger and the bubble, Top and Bottom
             8px        (--space-s) for Left and Right
Radius:      12px       (--radius-sm)
Text:        Poppins Regular 14 / 1.5, var(--neutral-25)
Max width:   288px - wrap, don't overflow
Shadow:      Shadow L as filter: drop-shadow(-4px 0 24px rgba(15, 16, 20, 0.24)),
             not box-shadow var(--shadow-l), so the caret gets the shadow too
Caret:       12×6px triangle pointing at the trigger;
             Start/End alignments inset it 16px from the body edge;
             rotated 90° for Left/Right positions
```

### States

| State | Behaviour / tokens |
|---|---|
| Hidden | default |
| Visible | on `mouseenter` and focus; bubble and caret `var(--tooltip-background)` |
| Hide | immediately on leave, blur or Esc (there is no hover-out delay) |
| Disabled | `disabled` keeps the wrapper mounted and never shows the bubble |
| Trigger focus-visible | `outline: 2px solid var(--focus-ring)`, offset 2px, radius 4px |

### Tokens

The tooltip background is always `var(--tooltip-background)` in the app. `tokens.css` resolves it to Neutral-900 `#0F1014` in both modes. The token is the rule, never a hex; the bubble and caret use it with no hex fallback. Text is `var(--neutral-25)`. The shadow is the Shadow L value applied as `filter: drop-shadow(...)` on the bubble wrapper rather than `box-shadow: var(--shadow-l)`, so the caret is shadowed along with the bubble.

### Accessibility

- The bubble has `role="tooltip"`. The component does not set `aria-describedby` on the trigger; the default info-icon trigger carries `aria-label="More information"`, and a custom trigger needs its own accessible name.
- Shows on focus as well as hover; Esc hides it.

### Content

- One short phrase or sentence, Regular weight only: no bold, no links, no buttons.

### Examples

```tsx
import Tooltip from '@/components/Tooltip/Tooltip'
import Button from '@/components/Button/Button'

// Info-icon anchor
<Tooltip text="Learners who completed every lesson." />

// Custom trigger, e.g. explaining a disabled button
<Tooltip text="Add a course title to continue" icon={false} disabled={!isDisabled}>
  <Button disabled={isDisabled}>Save</Button>
</Tooltip>
```

---

## Related

- `5mins-colors` (colors.md) - surface, text, and palette tokens
- `layout.md` - spacing and radius tokens, Shadow L
- `buttons.md` - for the full standalone button component (Alert uses inline patterns, not the button component)
- `confirm-modal.md` - ConfirmModal, for blocking feedback that needs user action

## Example: course preview language notices (DES-383)

`src/components/PreviewLanguage`: the notices an Admin sees in the course preview banner and in the player's preview bar.

| State | Component | Copy |
|---|---|---|
| Translation in progress | `Alert type="Informative"` with `icon` | "The translation into Polski is in progress. Questions show in English until it is ready." |
| Translation ready | Success toast | "The Polski translation is ready" |
| Translation failed | `Alert type="Warning"` with a title, a "Try Again" button and a close | Title "The preview did not change to Polski". Text "The translation failed. The preview is still in Français. Try again, or contact 5Mins support." |

The in-progress notice goes away by itself when the translation is ready. The failure warning stays until the Admin closes it or tries again.
