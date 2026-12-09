# 5Mins.ai — Claude Code Instructions

## Project Overview

5Mins.ai is a B2B micro-learning platform for enterprise customers in compliance-heavy industries (hospitality, finance, healthcare).

## Commands

- `pnpm build` — type-check (`tsc -b`) + production build; run this to verify changes compile
- `pnpm test` - Vitest unit tests (`src/**/*.test.tsx`); `pnpm test:e2e` - Playwright specs in `tests/` (pinned to 1.56 for macOS 13)
- `pnpm lint:css` - Stylelint token check on `src/**/*.css` (`stylelint.config.mjs`): errors on raw colours and raw font sizes, warns on raw palette tokens. Runs first in `pnpm build`, so any raw value fails the build; a deliberate exception needs a `/* stylelint-disable-next-line -- reason */` comment

## Project Structure

- `src/pages/<feature>/` — one folder per route/feature; page-local components live in `<feature>/components/`
- `src/components/` — shared reusable components, one folder per component (`Name/Name.tsx` + `Name.css`). Check here AND `docs/design-system/*.md` before building anything new — never improvise a custom component.
- `src/data/` — mock data stores
- `src/styles/` — global `tokens.css`, `reset.css`, `typography.css`
- `docs/design-system/` — design system documentation (see below)
- Routes are declared in `src/App.tsx`
- Import shared code via the `@/` alias (e.g. `@/components/Toast/Toast`), never deep relative paths like `../../../../components/...`
- **CSS is globally bundled** — class names collide across pages. Prefix page-level classes with the page name (e.g. `.roles-`, `.people-`) and grep for a class name before adding or restyling it.

## Design System

All design system guidance lives in the **5mins-design-system skill** (`.claude/skills/5mins-design-system/SKILL.md`), which indexes the Figma-verified component docs in `docs/design-system/`. The skill loads automatically for any UI work.

Non-negotiables that apply even outside the skill:

- **Never improvise design values.** Use only tokens from `src/styles/tokens.css`.
- Check `src/components/` and the design system docs before building any new component.
- If a needed component has no doc, say which one is missing and ask for the Figma link; do not adapt a "close enough" pattern silently.

## Code Style

- CSS custom properties (design tokens) for all styling values
- All interactive elements must have visible `:focus-visible` indicators
