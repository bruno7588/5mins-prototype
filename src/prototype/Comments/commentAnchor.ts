/* Where a comment is pinned: a CSS path to the clicked element plus the click point as a
   percentage of that element's box. The Design Inspect source stamps are dev-only, so the
   path is built from tags and positions, which also exist on the deployed site.

   The anchor also keeps the element's tag and text when it was posted. A path breaks when
   the page structure changes, so `locate` checks them: the same text found elsewhere moves
   the pin there; if it is not found, the pin stays at the path and shows as outdated. */

export interface Anchor {
  selector: string
  xPct: number
  yPct: number
  /** The element's text when posted (anchors from before 2026-12-15 have none). */
  text?: string
  tag?: string
}

const ANCHOR_TEXT = 120

/** An element's text as an anchor keeps it: spaces collapsed, capped. */
export const textOf = (el: Element) => (el.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, ANCHOR_TEXT)

/** Numbers change on their own (dates, counts, "3 days"), so they do not count as a change. */
const sameText = (a: string, b: string) => a.replace(/\d+/g, '#') === b.replace(/\d+/g, '#')

// React's useId values (":r1:", "«r1»", "_r_1_") change between renders, so they never anchor anything.
const stableId = (el: Element) => (el.id && !/[:«»]|_r_/.test(el.id) ? el.id : null)

export function selectorFor(el: Element): string {
  const parts: string[] = []
  let node: Element | null = el
  while (node && node !== document.body && node !== document.documentElement) {
    const id = stableId(node)
    if (id) {
      parts.unshift(`#${CSS.escape(id)}`)
      break
    }
    const tag = node.tagName.toLowerCase()
    const parent: Element | null = node.parentElement
    const sameTag = parent ? Array.from(parent.children).filter((c) => c.tagName === node!.tagName) : []
    parts.unshift(sameTag.length > 1 ? `${tag}:nth-of-type(${sameTag.indexOf(node) + 1})` : tag)
    node = parent
  }
  return parts.join(' > ')
}

/* A path either starts at an id (#root) or at a direct child of <body>: a portalled modal or
   drawer. Body's children differ between builds (the dev-only Inspect root, the comment layer),
   so the first step's position is ignored and the rest of the path is tried in each portal. */
const isPortal = (el: Element) =>
  el.tagName !== 'SCRIPT' && !el.id && !el.matches('[data-inspect-ignore]')

/** The element a saved path points at, or null. */
export function find(selector: string): Element | null {
  try {
    if (selector.startsWith('#')) return document.querySelector(selector)
    const [first, ...rest] = selector.replace(/^body > /, '').split(' > ')
    const tag = first.replace(/:nth-of-type\(\d+\)$/, '')
    for (const top of Array.from(document.body.children)) {
      if (!isPortal(top) || !top.matches(tag)) continue
      const el = rest.length ? top.querySelector(`:scope > ${rest.join(' > ')}`) : top
      if (el) return el
    }
  } catch {
    // A malformed saved path matches nothing.
  }
  return null
}

export function anchorFor(el: Element, clientX: number, clientY: number): Anchor {
  const r = el.getBoundingClientRect()
  const pct = (v: number) => Math.round(Math.min(Math.max(v, 0), 100) * 10) / 10
  return {
    selector: selectorFor(el),
    xPct: pct(r.width ? ((clientX - r.left) / r.width) * 100 : 50),
    yPct: pct(r.height ? ((clientY - r.top) / r.height) * 100 : 50),
    text: textOf(el),
    tag: el.tagName.toLowerCase(),
  }
}

/** Matches the anchor's element: its tag, and its text (or the text a suggestion put there). */
function matches(el: Element, anchor: Anchor, alsoText?: string): boolean {
  if (anchor.tag && el.tagName.toLowerCase() !== anchor.tag) return false
  if (anchor.text === undefined) return true
  const now = textOf(el)
  return sameText(now, anchor.text) || (alsoText !== undefined && sameText(now, alsoText.slice(0, ANCHOR_TEXT)))
}

/** The element with the anchor's tag and text, when it is the only one on the page. */
function search(anchor: Anchor, alsoText?: string): Element | null {
  if (!anchor.tag || !anchor.text) return null
  let found: Element | null = null
  for (const el of Array.from(document.body.querySelectorAll(anchor.tag))) {
    if (el.closest('[data-inspect-ignore]') || !matches(el, anchor, alsoText)) continue
    if (found) return null // more than one: guessing would put the pin in the wrong place
    found = el
  }
  return found
}

/* `locate` runs every frame for every pin, so a result is kept for a short time. */
const RECHECK_MS = 800
const cache = new Map<string, { el: Element | null; outdated: boolean; at: number }>()

function resolve(anchor: Anchor, alsoText?: string): { el: Element | null; outdated: boolean } {
  const key = `${anchor.selector}|${anchor.text ?? ''}|${alsoText ?? ''}`
  const hit = cache.get(key)
  if (hit && (!hit.el || hit.el.isConnected) && performance.now() - hit.at < RECHECK_MS) return hit
  const atPath = find(anchor.selector)
  let result: { el: Element | null; outdated: boolean }
  if (atPath && matches(atPath, anchor, alsoText)) result = { el: atPath, outdated: false }
  else {
    const moved = search(anchor, alsoText)
    result = moved ? { el: moved, outdated: false } : { el: atPath, outdated: !!atPath }
  }
  cache.set(key, { ...result, at: performance.now() })
  return result
}

/**
 * The pin's viewport position, or null when the element is not on the page right now.
 * `outdated`: the element at the saved path no longer matches the one commented on.
 * `alsoText` is the text a suggestion put in, so an applied suggestion still matches.
 */
export function locate(anchor: Anchor | null, alsoText?: string): { x: number; y: number; el: Element; outdated: boolean } | null {
  if (!anchor?.selector) return null
  const { el, outdated } = resolve(anchor, alsoText)
  if (!el) return null
  const r = el.getBoundingClientRect()
  if (!r.width && !r.height) return null
  return { x: r.left + (r.width * anchor.xPct) / 100, y: r.top + (r.height * anchor.yPct) / 100, el, outdated }
}

const isTextNode = (n: Node): n is Text => n.nodeType === Node.TEXT_NODE

/**
 * The element whose own text a reviewer can rewrite: the clicked element when it holds
 * only text, or the one text-only element inside it (a Button's label). Null otherwise.
 */
export function textLeaf(el: Element): HTMLElement | null {
  const pure = (e: Element) =>
    e instanceof HTMLElement &&
    !(e instanceof HTMLInputElement || e instanceof HTMLTextAreaElement) &&
    e.childNodes.length > 0 &&
    Array.from(e.childNodes).every(isTextNode) &&
    !!e.textContent?.trim()
  if (pure(el)) return el as HTMLElement
  const inside = Array.from(el.querySelectorAll('*')).filter(pure)
  return inside.length === 1 ? (inside[0] as HTMLElement) : null
}

/**
 * Shows other text in an element for a preview, and returns how to put it back. It
 * changes React's own text nodes in place (never replaces them), so React keeps control.
 */
export function previewText(el: HTMLElement, text: string): () => void {
  const nodes = Array.from(el.childNodes).filter(isTextNode)
  const saved = nodes.map((n) => n.data)
  nodes.forEach((n, i) => (n.data = i === 0 ? text : ''))
  return () => nodes.forEach((n, i) => (n.data = saved[i]))
}

const headingIn = (el: Element) =>
  el.querySelector('h1, h2, h3, h4')?.textContent?.trim().replace(/\s+/g, ' ').slice(0, 60) || null

/** A readable "where": the drawer or modal the element sits in, then its nearest section heading. */
export function placeFor(el: Element): string {
  const overlay = el.closest('[role="dialog"], [aria-modal="true"]')
  const overlayName = overlay ? overlay.getAttribute('aria-label') || headingIn(overlay) : null
  let section: string | null = null
  for (let node = el.parentElement; node && node !== overlay && node !== document.body; node = node.parentElement) {
    section = headingIn(node)
    if (section) break
  }
  return [...new Set([overlayName, section].filter(Boolean))].join(', ')
}
