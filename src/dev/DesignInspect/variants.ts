/**
 * Variant switcher (dev only): the shared components whose look is chosen by a prop, the
 * values each prop takes, and a live preview that re-renders the real component.
 *
 * The preview uses React's own dev-only `overrideProps`, the function React DevTools uses
 * to edit props. React hands it to the DevTools hook when it starts; the dev server adds a
 * small script before the app (vite-plugin.ts, RENDERER_HOOK) that keeps a copy in
 * `window.__designInspectRenderers`. An override lasts until the parent renders again, so
 * the hot reload that follows Claude's edit replaces it with the real prop.
 *
 * Keep VARIANTS in step with the prop types in src/components. A component missing here
 * simply shows no switcher.
 */

export const VARIANTS: Record<string, { file: string; props: Record<string, { values: string[]; fallback: string }> }> = {
  Button: {
    file: 'src/components/Button/Button.tsx',
    props: {
      hierarchy: { values: ['primary', 'secondary', 'tertiary', 'text', 'text-2', 'link'], fallback: 'primary' },
      intent: { values: ['default', 'danger', 'warning', 'success', 'ai'], fallback: 'default' },
      size: { values: ['sm', 'md', 'lg'], fallback: 'md' },
    },
  },
  Search: { file: 'src/components/Search/Search.tsx', props: { size: { values: ['M', 'L'], fallback: 'M' } } },
  Alert: { file: 'src/components/Alert/Alert.tsx', props: { type: { values: ['Callout', 'Alert'], fallback: 'Callout' } } },
  Toast: {
    file: 'src/components/Toast/Toast.tsx',
    props: { type: { values: ['success', 'error', 'warning', 'info'], fallback: 'info' } },
  },
  ResourceCard: {
    file: 'src/components/ResourceCard/ResourceCard.tsx',
    props: { type: { values: ['pdf', 'word', 'excel', 'powerpoint', 'image', 'link'], fallback: 'link' } },
  },
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Fiber = any
interface Renderer {
  overrideProps?: (fiber: Fiber, path: (string | number)[], value: unknown) => void
}

declare global {
  interface Window {
    __designInspectRenderers?: Renderer[]
  }
}

const nameOf = (type: unknown): string | undefined => {
  if (typeof type === 'function') return (type as { displayName?: string; name: string }).displayName || type.name
  const t = type as { displayName?: string; render?: { name?: string }; type?: { name?: string } } | null
  return t && typeof t === 'object' ? t.displayName || t.render?.name || t.type?.name : undefined
}

export interface VariantTarget {
  component: string
  file: string
  fiber: Fiber
  /** The current value of each switchable prop (the default when the caller left it out). */
  current: Record<string, string>
  /** What the caller actually passed, so a preview can be put back exactly. */
  passed: Record<string, unknown>
}

/**
 * The nearest registered component that renders this element: the element itself or one
 * of its wrappers, within a few levels, so a click on a Button's label still finds the Button.
 */
export function variantTarget(el: Element): VariantTarget | null {
  const key = Object.keys(el).find((k) => k.startsWith('__reactFiber$'))
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let fiber: Fiber = key ? (el as any)[key] : null
  for (let depth = 0; fiber && depth < 8; depth++, fiber = fiber.return) {
    const name = nameOf(fiber.type)
    const entry = name ? VARIANTS[name] : undefined
    if (!entry) continue
    const props = fiber.memoizedProps ?? {}
    const current: Record<string, string> = {}
    const passed: Record<string, unknown> = {}
    for (const [prop, spec] of Object.entries(entry.props)) {
      passed[prop] = props[prop]
      current[prop] = typeof props[prop] === 'string' ? props[prop] : spec.fallback
    }
    return { component: name!, file: entry.file, fiber, current, passed }
  }
  return null
}

const renderer = () => window.__designInspectRenderers?.find((r) => typeof r.overrideProps === 'function')

/** True when the live preview can run (React handed over its DevTools functions). */
export const canPreviewVariants = () => !!renderer()

/** Re-renders the component with one prop changed. The change is not saved anywhere. */
export function previewProp(target: VariantTarget, prop: string, value: unknown) {
  try {
    renderer()?.overrideProps?.(target.fiber, [prop], value)
  } catch {
    // The component has unmounted since; nothing to preview.
  }
}

/** Puts every previewed prop back to what the caller passed. */
export function restoreProps(target: VariantTarget) {
  for (const [prop, value] of Object.entries(target.passed)) previewProp(target, prop, value)
}
