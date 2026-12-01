---
name: 5mins-carousel
description: Carousel for 5Mins.ai - a single horizontally scrolling row of cards with previous and next arrows. Use for a row of cards that can run past the page width (enrolled courses, categories, programs, business functions).
---

# Carousel

One row of cards that scrolls sideways, with a round arrow at each end that moves the row by one viewport.

**Code:** `import Carousel from '@/components/Carousel/Carousel'` (code is the reference)
**Figma:** no Library component. The production 5Mins Courses frame draws a 32px `Chevron` over each end of the Functions row (Programs file `vZnrpDkWeiDM259uLeY396`, `4256:80938`).
**Last verified:** 2026-11-30 (written from the component, DES-374)

## Usage

**Intent:** show more cards than fit on one line without pushing the sections below down the page.

**Use when**
- A section holds one kind of card and the count can exceed one row (programs, functions, enrolled courses).

**Don't use when**
- The set is small and fixed (three or four cards) → lay them out in a grid or flex row
- The user needs to compare or scan everything → use a grid, or a Table behind a View All link ([doc](table.md))
- Paging through steps or screens → that is a wizard ([doc](stepper.md))

**Do**
- Give it an `ariaLabel` that names the row ("5Mins programs").
- Set the gap and any snap rules on `trackClassName`; cards in a row sit 24px apart (`var(--space-l)`).
- Give the track a few pixels of padding (with a matching negative margin) when cards have a shadow or a focus ring, so neither is clipped.
- Pair the section with a View All link when the full set matters.

**Don't**
- Don't put two rows in one Carousel, or nest one inside another.
- Don't auto-advance; it only moves when the user scrolls or presses an arrow.
- Don't rely on the arrows alone: the track scrolls by trackpad, touch and keyboard focus too.

**Canonical spec:** arrows 40px circles, `var(--page-background)` fill, `var(--shadow-s)`, 16px `ArrowLeft2` / `ArrowRight2`, centred vertically and hanging 20px outside each end of the track; scroll by one track width, smooth. Scrollbar hidden.

## Figma to code

| Figma property | Figma values | React prop | Prop values | Notes |
|---|---|---|---|---|
| n/a | n/a | `children` | cards | each card sets its own width |
| n/a | n/a | `trackClassName` | class | gap, padding, snap |
| n/a | n/a | `ariaLabel` | string | names the scrolling region |

- **Code only:** everything; there is no Library component.

## States

| State | Treatment |
|---|---|
| Arrow enabled | `var(--text-primary)` icon on `var(--page-background)` |
| Arrow hover | `var(--cards-background-hover)` fill |
| Arrow disabled (nothing more that way) | `var(--text-disabled)` icon, default cursor. A page may hide disabled arrows where a short row would show two dead ones (the Content Hub does, `.hub-section .carousel__chevron:disabled`) |

## Accessibility

The track is a `role="region"` with the `ariaLabel`. Arrows are real buttons labelled "Scroll left" and "Scroll right" and are `disabled` at each end. Cards keep their own focus order; focusing a card off-screen scrolls it into view.

## Related

[cards.md](cards.md), [content-hub.md](content-hub.md), [layout.md](layout.md)
