---
name: 5mins-motion
description: 5Mins.ai motion rules that add to the /apple-design skill - what the prototype must and must not animate, the values the components already use, and which helper to use (Collapse, ARRIVE, AnimatePresence, layoutId). Run /apple-design first for any animation; it is the rule.
---

# Motion

**The `/apple-design` skill is the rule for motion.** Run it first for any animation, transition, hover effect, enter or exit, expand or collapse, or screen swap. Use `/animate` for build details that `/apple-design` does not cover.

This doc holds only the 5Mins rules that agree with `/apple-design`. If a rule here does not agree with `/apple-design`, `/apple-design` wins.

**Code:** CSS tokens `--spring` (`--spring-duration` 400ms + `--spring-ease`, a critically damped curve) and `--reduced-fade` in `tokens.css`; Framer `SPRING`, `SPRING_FLICK`, `REDUCED_FADE` and the GSAP `springEase` in `src/styles/motion.ts`. Helpers: `src/components/Collapse/Collapse.tsx`, `src/components/AIWorkingCard/arrive.ts`, `src/components/ContentSwitcher/ContentSwitcher.tsx` (sliding pill)
**Figma:** none (motion is behaviour; Figma shows start and end frames)
**Last verified:** 2026-12-18

## Always animate

- **Screen, phase and step swaps:** wizard steps, drawer phases, the next question. Never hard-swap by conditional mount.
- **Expand and collapse:** any section that opens or closes in place.
- **Items added or removed from a list:** the item enters or leaves and the siblings below glide to their new place.
- **Sliding indicators:** the Content Switcher pill and tab underline move to the new selection.

## Never animate

- Content under a Content Switcher or filter (the same list, filtered): it swaps instantly; only the pill slides.
- A state change faked with opacity (disabled, read-only). States use their tokens; fading is only for elements entering or leaving.

## House values

Use these values, so the same kind of movement looks the same everywhere. Anything that moves and is not in this table uses a `/apple-design` spring.

| Movement | Value |
|---|---|
| Anything that moves (position, scale, rotation, height) | The house spring: `SPRING` in Framer, `transition: transform var(--spring)` in CSS, `springEase` in GSAP |
| Hover fills, icon colour changes | 150ms colour transition |
| Presses | Scale to 0.99, shown on pointer-down |
| Card thumbnail hover zoom | 1.12x, 300ms (see `cards.md`) |
| Sliding indicator | Framer spring, stiffness 480, damping 38 |
| AI wait arrival (`ARRIVE`) | 420ms (see `arrive.ts`) |
| Answer chart bars growing | 520ms, staggered 45ms |
| Workspace banner slide | `springEase`, 0.8s (a full-width surface) |

## Which helper to use

| What changes | Tool | Pattern to copy |
|---|---|---|
| One screen replaces another | Framer `AnimatePresence mode="wait"` keyed by the screen; children use `ARRIVE(reduce)` and `arriveTransition(reduce)` | `src/pages/your-courses/components/GenerateAssessmentsDrawer/GenerateAssessmentsDrawer.tsx` |
| A section opens or closes | `<Collapse open={...}>`, content kept mounted. Animate height only through `Collapse`. | `collapse.md` |
| Items added or removed | `AnimatePresence mode="popLayout"` + `layout` on the items and the siblings below | No example in the prototype yet |
| An indicator slides between options | Framer shared `layoutId` with the house spring | `ContentSwitcher.tsx` |
| A screen leaves | `DEPART(reduce)` from `arrive.ts`: back down the 8px it rose on | `GenerateAssessmentsDrawer.tsx` |
| An overlay opens | The overlay's own spec (Side Drawer and Bottom Sheet are springs) | `overlays.md` |

## Reduced motion

Every animation respects `prefers-reduced-motion: reduce`, as `/apple-design` describes: replace slides and springs with a short opacity cross-fade. `Collapse` already checks the media query.
