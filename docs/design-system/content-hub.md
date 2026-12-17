---
name: 5mins-content-hub
description: 5Mins Content Hub and 5Mins program page pieces (DES-374) - program card, function card, skill type card, the numbered outcome list, intro video card and certificate card. Use when building or changing the hub, a 5Mins program page, or any list of programs for admins.
---

# Content Hub and program page

The admin's shop window for 5Mins content: the hub lists programs above the course sections, and a program page sells what learners will be able to do.

**Code:** page-local, no shared components yet.
- `src/pages/content-hub/components/ProgramCard.tsx` (`.hub-program-card`)
- `src/pages/content-hub/components/HubCards.tsx`: `FunctionCard` (`.hub-function-card`), `SkillTypeCard` (`.hub-skill-card`)
- `src/pages/content-hub/FiveMinsProgramPage.tsx`: outcome list (`.pgp-outcome*`), step rows (`.pgp-step*`), intro video card (`.pgp-video*`), certificate card (`.pgp-cert*`)

**Figma:** Function card `3649:70426` and skill type cards `3649:70180`, `3649:70262`, `3649:70344` in the 5Mins Courses file `IAYebmfOrNlrqtnW6hjsdE`. The program card, outcome list, intro video card and certificate card have **no Figma design**: they were built from DS tokens after the Programs moodboard (file `vZnrpDkWeiDM259uLeY396`, section `4256:75546`). Treat the code as the reference until they are drawn.
**Last verified:** 2026-11-30

## Usage

**Intent:** let an admin find a 5Mins program, judge it by its outcomes, and enrol people or duplicate it.

**Use when**
- Listing 5Mins programs for admins → Program card (in a Carousel on the hub; a Table behind View All).
- Showing what a program teaches → the numbered outcome list.

**Don't use when**
- A learner-facing program or course → the learner cards ([doc](cards.md)) and `ProgramDetails`
- A course category → `CategoryCard` ([doc](cards.md))
- The admin's own programs → the Your Programs table ([doc](table.md))

**Do**
- Keep programs in their own section above the course sections, newest first; never mix them into category pages.
- Label the section "Programs". Never call them "public" on screen.
- Lead a program page with outcomes; courses and activities sit inside the outcome they serve.
- Show the size of the commitment in one meta line: courses, activities, duration, certificate.
- Make the whole program card the link; badges sit outside the link text.

**Don't**
- Don't add ratings, learner counts or testimonials (unproven social proof).
- Don't put progress bars on these cards; the admin is choosing, not learning.
- Don't add edit, reorder or remove controls to a 5Mins program; its content is locked.

## Anatomy

**Program card** (300px wide): 16:9 thumbnail (`var(--radius-s)`), "Program" label (12px Medium `--text-tertiary`), title (16px Bold, 2 lines), description (14px, 2 lines), meta (12px `--text-secondary`). Badges do not change the card height: Certificate and New sit on the thumbnail, and a program in Your Programs shows its status badge (Ready to Launch, Scheduled or Live) 8px after the "Program" label.

**Function card** (300px, Figma `3649:70426`): 40px Linear icon in `var(--accent-violet)` over a blurred glow, name (16px Bold, centred), course count (14px). 24px padding, 16px gap, `var(--radius-s)`.

**Skill type card** (262px tall, Figma `3649:70180`): the image over a blurred copy of itself at 32%, a Neutral-900 scrim at 50%, then the name (24px Bold) with a Tooltip info icon and the count (16px). Text stays light in both themes because it sits on the photo.

**Outcome list:** an ordered list on a numbered rail. Each outcome is a card whose header is one button: title (16px Bold), one-line detail, a count summary ("2 courses · 1 activity · 31 mins") and a chevron. Open, it lists its steps: a course row (48px thumbnail, title, lessons and duration) or an activity row (48px assessment illustration, title, "Activity · type"). The rail doubles as the timeline; there is no separate timeline view.

**Intro video card:** `ScenarioMedia` (video) beside a title and "Intro video · length".

**Certificate card:** title, `ProgramCertificate` (unlocked, no CTA) and the rule in one sentence.

## States

| Element | State | Treatment |
|---|---|---|
| Program card | Hover | `var(--cards-background-hover)` |
| Program card | Focus | 2px `var(--focus-ring)` around the whole card, 2px offset |
| Outcome header | Hover | `var(--cards-background-hover)` |
| Outcome header | Open | chevron rotates 180°, body opens with `Collapse` |
| Function and skill cards | n/a | static in the prototype: their pages are not built, so they carry no hover or pointer |

## Tokens

Cards: `var(--cards-background)`, no border, `var(--shadow-card)` (light only), `var(--radius-sm)`. Rail number: `var(--primary-tint)` fill, `var(--text-progress)` text, `var(--icon-size-xl)` circle; rail line `var(--border-hover)`. Row dividers inside a card: `var(--border-elevated)`.

## Accessibility

- Program card: an `<article>` holding one link named by the program; the focus ring is drawn on the card.
- Outcome header: a `<button>` inside an `<h4>`, with `aria-expanded` and `aria-controls`; Enter and Space toggle it. `Collapse` makes closed content inert.
- Outcomes are an `<ol>`; steps are a `<ul>` labelled with the outcome.
- Skill type info icon: the DS Tooltip, reachable by keyboard.
- Reduced motion: the chevron and hover transitions are switched off.

## Content

- Outcomes are written as what the learner can do, starting with a verb ("Summarise a contract or policy with AI").
- 3 to 5 outcomes per program.
- Locked note: "5Mins keeps this program up to date, so its content can't be changed. You can still set release and due dates. Duplicate it to make your own version; your copy won't get 5Mins updates."
- Buttons: "Enrol People", "Duplicate Program", "View All", "Expand All" / "Collapse All".

## Related

[carousel.md](carousel.md), [cards.md](cards.md), [collapse.md](collapse.md), [program-certificate.md](program-certificate.md), [badges.md](badges.md), [headers.md](headers.md)
