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

## Skill routing

Load the matching skills yourself. Do not wait for a slash command. If a task covers more than one job, load all the matching skills. The design system always wins over other guidance.

| Job | Skills to load |
|---|---|
| Any UI code (TSX or CSS) | `5mins-design-system`, `find-icon`, `design-foundations`, `apple-design`, `ui-polish` |
| Polish an existing screen or component | `ui-polish`, `5mins-design-system` |
| Mobile app screens and components (`/mobile`, `src/pages/mobile`, `src/components/mobile`) | `mobile-native`, with the UI code skills above |
| Motion, screen swaps, expand and collapse | `animate` |
| UI copy or email copy | `5mins-copy-review` |
| Build or edit a screen in Figma | `figma-conventions`, `figma:figma-use`, `figma:figma-generate-design` |
| Implement a Figma design in code | `figma:figma-design-to-code` |
| Send a feature to Figma | `figma-ship`, then `figma-eval`, then `ticket-sync` (if there is a ticket), then `figma-learn` (snapshot) |
| Check Figma coverage | `figma-eval` |
| Learn from edits made in Figma after a delivery | `figma-learn` |
| Check a Jira ticket against the design | `ticket-sync` |
| PRD or spec for a Jira ticket | `jira-prd` |
| Discuss an idea or compare options in words | `thinking-partner` |
| Explore a new look or a new UI that has no design yet (labs, UI variants) | `get-creative` (it sends UI variants to `prototype`) |
| Tune a design by eye with live controls (DialKit), or match a reference that keeps missing | `build-a-tool` |
| Review a plan or journey before build | `ux-auditor` agent |
| Test a built feature | `test-feature` |
| Name a motion effect | `animation-vocabulary` |
| Charts and dashboards | `dataviz` |
| Git commits | `commit` |

Only the user can start `/ship` and `/steward`. If the user asks for them in other words, tell the user to type the command.
