import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import {
  ROOT_ID,
  ancestorsOf,
  buildRequest,
  friendlyName,
  inspectable,
  isInspectorNode,
  measure,
  shortLabel,
  shortSource,
  toMarkdown,
  type InspectRequest,
  type Measure,
} from './inspect'
import { captureElement } from '@/prototype/Comments/capturePage'
import { isFinished, sendNow, track, useQueue } from './claudeQueue'
import StylePanel, { NO_PICKS, hasPicks, type StylePicks } from './StylePanel'
import { canPreviewVariants, previewProp, restoreProps, variantTarget, type VariantTarget } from './variants'
import './DesignInspect.css'

/**
 * Design Inspect overlay (dev only, mounted from main.tsx).
 *
 * The Edit button in the Demos switcher (TOGGLE_EVENT), E, or Alt+I enters inspect mode: hover highlights, click selects and
 * opens an inline prompt on the element (the box label carries the source line). Send posts the request to the dev server over
 * the HMR socket (the /inspect skill picks it up); Copy puts the same context on the
 * clipboard. Esc steps out, ArrowUp climbs to the parent.
 *
 * Each request goes to Claude on its own, with a cropped picture of its element. The
 * pin of a sent comment shows its progress.
 *
 * Edit Style opens token dropdowns (spacing, gap, radius, fill, border) and, for a shared
 * component, its variant props. Picks preview live and go to Claude as exact values.
 *
 * Double-click text (or "Edit text" in the panel) to type over it in place. Enter
 * saves: the dev server writes the exact wording into the source when it can find
 * it, otherwise the edit goes to Claude as a request. Esc puts the old text back.
 * While editing, a Text style panel lists the design-system type scale and text colours;
 * a pick previews live and, on save, goes to Claude as a token-exact restyle request.
 */

type Status =
  | { kind: 'idle' }
  | { kind: 'sending' }
  | { kind: 'queued' }
  | { kind: 'unheard' }
  | { kind: 'updated' }
  | { kind: 'reloading' }
  | { kind: 'copied' }
  | { kind: 'saved'; id: string; source: string }
  | { kind: 'undone' }
  | { kind: 'error'; message: string }

const PANEL_W = 380
const PANEL_H = 200
/** The prompt panel with the style controls open. */
const STYLE_PANEL_H = 480
const TYPE_W = 340
const TYPE_H = 220
const GAP = 8

declare global {
  interface Window {
    __designInspect?: { lastRequest?: InspectRequest; lastMarkdown?: string }
    __designInspectBus?: EventTarget
  }
}

// Dev-server events reach the component through a window-level bus: a hot reload of this
// module prunes its import.meta.hot listeners, while the bus and the mounted component survive.
type BusEvent = {
  kind: 'queued' | 'refused' | 'updated' | 'reloading' | 'text-saved' | 'text-undone' | 'text-undo-failed'
  id?: string
  listening?: boolean
  source?: string
}
const BUS_EVENT = 'design-inspect'
const TOGGLE_EVENT = 'design-inspect:toggle'
const bus: EventTarget = (window.__designInspectBus ??= new EventTarget())
const emit = (detail: BusEvent) => bus.dispatchEvent(new CustomEvent(BUS_EVENT, { detail }))
if (import.meta.hot) {
  import.meta.hot.on('design-inspect:queued', (d: { id?: string; listening?: boolean }) =>
    emit({ kind: 'queued', id: d?.id, listening: d?.listening !== false }),
  )
  import.meta.hot.on('design-inspect:refused', () => emit({ kind: 'refused' }))
  import.meta.hot.on('vite:afterUpdate', () => emit({ kind: 'updated' }))
  import.meta.hot.on('vite:beforeFullReload', () => emit({ kind: 'reloading' }))
  import.meta.hot.on('design-inspect:text-saved', (d: { id: string; source: string }) =>
    emit({ kind: 'text-saved', id: d.id, source: d.source }),
  )
  import.meta.hot.on('design-inspect:text-undone', (d: { id: string }) => emit({ kind: 'text-undone', id: d.id }))
  import.meta.hot.on('design-inspect:text-undo-failed', (d: { id: string }) => emit({ kind: 'text-undo-failed', id: d.id }))
}

const isText = (n: Node): n is Text => n.nodeType === Node.TEXT_NODE

/**
 * The text that can be typed over: every text node of a text-only element, or the one
 * labelled text node beside icons (a button or dropdown trigger). Null when there is
 * no text, or several labels would make "the text" ambiguous.
 */
function editableText(el: Element): { texts: Text[]; wrap: boolean } | null {
  if (!(el instanceof HTMLElement) || el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) return null
  const nodes = Array.from(el.childNodes)
  if (nodes.length > 0 && nodes.every(isText)) return el.textContent?.trim() ? { texts: nodes, wrap: false } : null
  const labels = nodes.filter(isText).filter((n) => n.data.trim())
  return labels.length === 1 ? { texts: labels, wrap: true } : null
}

/* The design-system type scale (docs/design-system/typography.md, src/styles/typography.css)
   and the semantic text colours, offered while editing text so a style is picked, never typed. */
interface TextStyle {
  name: string
  size: string
  weight: number
  lineHeight: number
}
const para = (label: string, size: string, lh: number): TextStyle[] => [
  { name: `Paragraph ${label} regular`, size, weight: 400, lineHeight: lh },
  { name: `Paragraph ${label} medium`, size, weight: 500, lineHeight: lh },
  { name: `Paragraph ${label} semibold`, size, weight: 600, lineHeight: lh },
]
const TEXT_STYLES: TextStyle[] = [
  { name: 'Display', size: '--font-size-display', weight: 700, lineHeight: 1.5 },
  { name: 'H1', size: '--font-size-h1', weight: 700, lineHeight: 1.5 },
  { name: 'H2', size: '--font-size-h2', weight: 700, lineHeight: 1.5 },
  { name: 'H3', size: '--font-size-h3', weight: 700, lineHeight: 1.5 },
  { name: 'H4', size: '--font-size-h4', weight: 700, lineHeight: 1.5 },
  { name: 'H5', size: '--font-size-h5', weight: 700, lineHeight: 1.5 },
  { name: 'H6', size: '--font-size-h6', weight: 700, lineHeight: 1.2 },
  ...para('L', '--font-size-lg', 1.5),
  ...para('M', '--font-size-md', 1.5),
  ...para('S', '--font-size-sm', 1.2),
]
const TEXT_COLOURS = [
  '--text-primary',
  '--text-secondary',
  '--text-tertiary',
  '--text-disabled',
  '--text-success',
  '--text-warning',
  '--text-error',
  '--text-selected',
]
const tokenPx = (token: string) => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(token))

/** The scale entry the element already uses, matched on size, weight and line height. */
function currentStyle(el: HTMLElement): TextStyle | null {
  const cs = getComputedStyle(el)
  const size = parseFloat(cs.fontSize)
  const weight = Number(cs.fontWeight)
  const lh = cs.lineHeight === 'normal' ? NaN : Math.round((parseFloat(cs.lineHeight) / size) * 10) / 10
  const same = TEXT_STYLES.filter((s) => tokenPx(s.size) === size && s.weight === weight)
  return same.find((s) => s.lineHeight === lh) ?? same[0] ?? null
}

/** The colour token the element's text resolves to, read through a probe in the overlay root. */
function currentColour(el: HTMLElement, root: HTMLElement): string | null {
  const now = getComputedStyle(el).color
  const probe = document.createElement('span')
  root.appendChild(probe)
  const hit = TEXT_COLOURS.find((t) => {
    probe.style.color = `var(${t})`
    return getComputedStyle(probe).color === now
  })
  probe.remove()
  return hit ?? null
}

interface TextEditSession {
  /** The inspected element; its source line and request describe the edit. */
  el: HTMLElement
  /** The element's style attribute before any preview, put back on cancel or once the source updates. */
  styleAttr: string | null
  /** When a style is picked with only some words selected: a temporary span around them, previewed alone. */
  part?: { span: HTMLElement; text: string }
  /** What the caret lives in: the element itself, or a temporary span around its label. */
  field: HTMLElement
  /** React owns these nodes; exactly these go back into the element when editing ends. */
  nodes: ChildNode[]
  texts: Text[]
  data: string[]
  wrap: boolean
}

export default function DesignInspect() {
  const [active, setActive] = useState(false)
  /** A mousedown outside the edited text saved it; the click that follows exits the inspector. */
  const exitOnClick = useRef(false)
  const [hover, setHover] = useState<Element | null>(null)
  const [selected, setSelected] = useState<Element | null>(null)
  const [instruction, setInstruction] = useState('')
  const [status, setStatus] = useState<Status>({ kind: 'idle' })
  const [, setTick] = useState(0)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const pendingId = useRef<string | null>(null)
  const [editing, setEditing] = useState<HTMLElement | null>(null)
  const editRef = useRef<TextEditSession | null>(null)
  // Picked in the Text style panel while editing; ref too, so finishEdit reads the latest.
  const [pick, setPick] = useState<{ style?: TextStyle; colour?: string }>({})
  const pickRef = useRef(pick)
  const [now, setNow] = useState<{ style: TextStyle | null; colour: string | null }>({ style: null, colour: null })
  const nowRef = useRef(now)
  /* Edit Style: whether the controls are open (kept across elements), the picks for the
     selected element, and what it looked like before them, so a preview can be undone. */
  const [styleOpen, setStyleOpen] = useState(false)
  const [picks, setPicks] = useState<StylePicks>(NO_PICKS)
  const draft = useRef<{ el: HTMLElement; styleAttr: string | null; variant: VariantTarget | null } | null>(null)
  /** Previews handed to Claude, by request id: they stay until the request is finished. */
  const kept = useRef(new Map<string, NonNullable<typeof draft.current>>())
  const queue = useQueue()
  // A saved style preview stays on the element until Claude's edit hot-reloads, then goes.
  const previewRef = useRef<{ el: HTMLElement; styleAttr: string | null } | null>(null)

  // Own container so app CSS and the app's portals never interleave with the overlay.
  const root = useMemo(() => {
    let el = document.getElementById(ROOT_ID)
    if (!el) {
      el = document.createElement('div')
      el.id = ROOT_ID
      document.body.appendChild(el)
    }
    return el
  }, [])

  const startEdit = useCallback((el: Element) => {
    const target = editableText(el)
    if (!target || !(el instanceof HTMLElement)) return
    const { texts, wrap } = target
    const nodes = Array.from(el.childNodes)
    // Beside icons, only the label is typed in, so the icons can't be deleted.
    let field = el
    if (wrap) {
      field = document.createElement('span')
      field.textContent = texts[0].data.trim()
      texts[0].replaceWith(field)
    }
    editRef.current = { el, styleAttr: el.getAttribute('style'), field, nodes, texts, data: texts.map((n) => n.data), wrap }
    pickRef.current = {}
    setPick({})
    nowRef.current = { style: currentStyle(el), colour: currentColour(el, root) }
    setNow(nowRef.current)
    setSelected(el)
    setHover(null)
    setEditing(field)
    field.contentEditable = 'plaintext-only'
    field.focus()
    const range = document.createRange()
    range.selectNodeContents(field)
    const sel = window.getSelection()
    sel?.removeAllRanges()
    sel?.addRange(range)
  }, [root])

  /* Some words selected (not all of them): wrap them once, so every pick styles only that part. */
  const capturePart = useCallback(() => {
    const session = editRef.current
    if (!session || session.part) return
    const sel = window.getSelection()
    const range = sel && sel.rangeCount ? sel.getRangeAt(0) : null
    const text = range?.toString().trim() ?? ''
    const whole = (session.field.textContent ?? '').trim()
    if (!range || range.collapsed || !session.field.contains(range.commonAncestorContainer) || !text || text === whole) return
    const span = document.createElement('span')
    try {
      range.surroundContents(span)
      session.part = { span, text }
    } catch {
      // The selection crosses an element boundary; fall back to styling the whole text.
    }
  }, [])

  /* Live preview: the pick goes on the element as inline tokens; nothing is saved until Enter. */
  const choose = useCallback((next: { style?: TextStyle; colour?: string }) => {
    const session = editRef.current
    if (!session) return
    capturePart()
    const merged = { ...pickRef.current, ...next }
    pickRef.current = merged
    setPick(merged)
    const s = (session.part?.span ?? session.el).style
    if (merged.style) {
      s.fontSize = `var(${merged.style.size})`
      s.fontWeight = String(merged.style.weight)
      s.lineHeight = String(merged.style.lineHeight)
    }
    if (merged.colour) s.color = `var(${merged.colour})`
  }, [])

  const finishEdit = useCallback((save: boolean) => {
    const session = editRef.current
    if (!session) return
    editRef.current = null
    setEditing(null)
    const { el, styleAttr, field, nodes, texts, data, wrap, part } = session
    const typed = (field.textContent ?? '').replace(/\u00a0/g, ' ')
    field.removeAttribute('contenteditable')
    window.getSelection()?.removeAllRanges()
    // Hand React back its own nodes. Until the source change hot-reloads, they carry
    // the new wording so the page doesn't flash the old text.
    el.replaceChildren(...nodes)
    const original = data.join('')
    const before = original.trim()
    const after = typed.trim()
    texts.forEach((n, i) => (n.data = data[i]))
    // A pick that matches what the text already has is not a change.
    const picked = {
      style: pickRef.current.style?.name === nowRef.current.style?.name ? undefined : pickRef.current.style,
      colour: pickRef.current.colour === nowRef.current.colour ? undefined : pickRef.current.colour,
    }
    pickRef.current = {}
    setPick({})
    const restyle = save && (picked.style || picked.colour)
    if (!restyle) {
      if (styleAttr === null) el.removeAttribute('style')
      else el.setAttribute('style', styleAttr)
    }
    if (save && after !== before && after) saveText(el, wrap, texts, original, before, after, typed)
    else if (!restyle) setStatus({ kind: 'idle' })
    if (restyle) sendStyle(el, styleAttr, picked, part?.text, before)
  }, [])

  /* A style pick changes a CSS rule, so it goes to Claude with the exact tokens. A whole-text
     preview stays on the element until that edit hot-reloads; a part preview leaves with the
     temporary span. */
  const sendStyle = (
    el: HTMLElement,
    styleAttr: string | null,
    picked: { style?: TextStyle; colour?: string },
    partText: string | undefined,
    whole: string,
  ) => {
    const parts: string[] = []
    if (picked.style) {
      const { name, size, weight, lineHeight } = picked.style
      parts.push(`the design-system text style "${name}" (font-size: var(${size}); font-weight: ${weight}; line-height: ${lineHeight})`)
    }
    if (picked.colour) parts.push(`the text colour var(${picked.colour})`)
    const req = buildRequest(
      el,
      partText
        ? `Give only the words "${partText}" in "${whole}" ${parts.join(' and ')}. Picked from the Edit Text style list with just those words selected: wrap them in their own element (a span with a page-prefixed class), style that class with these exact tokens, and leave the rest of the text as it is.`
        : `Give this text ${parts.join(' and ')}. Picked from the Edit Text style list: apply these exact tokens to the rule that styles this element (or the matching typography class), and change nothing else.`,
    )
    if (!partText) previewRef.current = { el, styleAttr }
    if (!import.meta.hot) {
      void navigator.clipboard.writeText(toMarkdown(req))
      setStatus({ kind: 'copied' })
      return
    }
    pendingId.current = req.id
    setStatus({ kind: 'sending' })
    void sendNow(
      { id: req.id, kind: 'style', label: labelFor(el), instruction: `Text style: ${[picked.style?.name, picked.colour].filter(Boolean).join(', ')}` },
      req,
      captureElement(el),
    )
  }

  const saveText = (el: HTMLElement, wrap: boolean, texts: Text[], original: string, before: string, after: string, typed: string) => {
    if (wrap) texts[0].data = original.replace(before, after)
    else texts.forEach((n, i) => (n.data = i === 0 ? typed : ''))
    const req = buildRequest(
      el,
      `Change the text "${before}" to "${after}". Use this exact wording; it was typed directly on the page.`,
    )
    const hot = import.meta.hot
    if (!hot) {
      void navigator.clipboard.writeText(toMarkdown(req))
      setStatus({ kind: 'copied' })
      return
    }
    pendingId.current = req.id
    setStatus({ kind: 'sending' })
    track({ id: req.id, kind: 'text', label: labelFor(el), instruction: `"${before}" → "${after}"` })
    hot.send('design-inspect:text', {
      id: req.id,
      source: req.target.source,
      tag: req.target.tag,
      ancestry: req.target.ancestry.map((a) => a.source),
      before,
      after,
      request: req,
    })
  }

  /* Puts an element back as it was before its Edit Style preview. Props too, unless Claude
     has already made the change for real (`keepProps`). */
  const revert = (d: NonNullable<typeof draft.current>, keepProps = false) => {
    if (d.styleAttr === null) d.el.removeAttribute('style')
    else d.el.setAttribute('style', d.styleAttr)
    if (d.variant && !keepProps) restoreProps(d.variant)
  }

  /* Hands the current preview to a request, so it stays on the page until Claude is done. */
  const keepPreview = (id: string) => {
    if (draft.current) kept.current.set(id, draft.current)
    draft.current = null
    setPicks(NO_PICKS)
  }

  const exit = useCallback(() => {
    finishEdit(true)
    setActive(false)
    setHover(null)
    setSelected(null)
    setStatus({ kind: 'idle' })
  }, [finishEdit])

  /* Save an Edit Text change and leave the inspector, as the comment box does after Post. */
  const saveAndExit = useCallback(() => {
    finishEdit(true)
    exit()
  }, [finishEdit, exit])

  const select = useCallback((el: Element) => {
    setSelected(el)
    setHover(null)
    setInstruction('')
    setStatus({ kind: 'idle' })
    pendingId.current = null
  }, [])

  // A preview that was never sent goes when its element is no longer selected.
  useEffect(() => {
    const d = draft.current
    if (d && d.el !== selected) {
      revert(d)
      draft.current = null
      setPicks(NO_PICKS)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected])

  // A sent preview goes once Claude is finished: the real CSS has landed (done), or nothing
  // will (no change, undone, not sent, or removed from the list).
  useEffect(() => {
    for (const [id, d] of kept.current) {
      const item = queue.find((i) => i.id === id)
      if (item && !isFinished(item)) continue
      revert(d, item?.state === 'done')
      kept.current.delete(id)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queue])

  const pickStyle = (next: StylePicks) => {
    if (!(selected instanceof HTMLElement)) return
    let d = draft.current
    if (!d) d = draft.current = { el: selected, styleAttr: selected.getAttribute('style'), variant: variantTarget(selected) }
    if (d.styleAttr === null) d.el.removeAttribute('style')
    else d.el.setAttribute('style', d.styleAttr)
    for (const [prop, value] of Object.entries(next.css)) d.el.style.setProperty(prop, value)
    if (d.variant) {
      for (const prop of new Set([...Object.keys(picks.props), ...Object.keys(next.props)])) {
        if (picks.props[prop] !== next.props[prop]) previewProp(d.variant, prop, next.props[prop] ?? d.variant.passed[prop])
      }
    }
    setPicks(next)
  }

  /** The request text: what was typed, then the picks as exact values. */
  const instructionFor = (el: Element) => {
    const lines = instruction.trim() ? [instruction.trim()] : []
    const css = Object.entries(picks.css)
    if (css.length) {
      lines.push(
        `Apply these exact design tokens to this element, picked in the Edit panel's style controls and previewed live: ${css.map(([p, v]) => `${p}: ${v}`).join('; ')}. Put them on the rule that styles this element (see cssRules) and change nothing else.`,
      )
    }
    const variant = draft.current?.el === el ? draft.current.variant : null
    const props = Object.entries(picks.props)
    if (variant && props.length) {
      lines.push(
        `Change this <${variant.component}> to ${props.map(([p, v]) => `${p}="${v}"`).join(' ')} (now ${props.map(([p]) => `${p}="${variant.current[p]}"`).join(' ')}). Edit the props where this <${variant.component}> is rendered (see ancestry and components), not ${variant.file}.`,
      )
    }
    return lines.join('\n')
  }

  /** The short line the Claude queue shows for a request. */
  const summaryFor = () =>
    instruction.trim() ||
    `Style: ${[...Object.entries(picks.props).map(([p, v]) => `${p} ${v}`), ...Object.entries(picks.css).map(([p, v]) => `${p} ${v.replace(/var\((--[\w-]+)\)/g, '$1')}`)].join(', ')}`

  // The Demos switcher's Inspect button (src/prototype/DemoSwitcher) toggles through a window event.
  useEffect(() => {
    const onToggle = () => (active ? exit() : setActive(true))
    window.addEventListener(TOGGLE_EVENT, onToggle)
    return () => window.removeEventListener(TOGGLE_EVENT, onToggle)
  }, [active, exit])

  // Global keys: Alt+I toggles, Esc steps out, ArrowUp climbs to the parent.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (editRef.current) {
        // Enter saves (not mid-IME composition, not Shift+Enter); Esc restores.
        if (e.key === 'Escape' || (e.key === 'Enter' && !e.shiftKey && !e.isComposing)) {
          e.preventDefault()
          e.stopPropagation()
          if (e.key === 'Enter') saveAndExit()
          else finishEdit(false)
        }
        // Inside a <button>, Space would press the button instead of typing a space.
        if (e.key === ' ' && !e.isComposing) {
          e.preventDefault()
          document.execCommand('insertText', false, ' ')
        }
        return
      }
      if (e.altKey && e.code === 'KeyI') {
        e.preventDefault()
        if (active) exit()
        else setActive(true)
        return
      }
      if (!active) return
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        if (selected) setSelected(null)
        else exit()
        return
      }
      const inField = (e.target as HTMLElement | null)?.closest?.('textarea, input, select')
      if (e.key === 'ArrowUp' && selected && !inField) {
        const parent = ancestorsOf(selected, 1)[0]
        if (parent) {
          e.preventDefault()
          select(parent)
        }
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [active, selected, exit, select, finishEdit, saveAndExit])

  // While active, own the pointer: highlight on hover, swallow clicks so the app never sees them.
  useEffect(() => {
    if (!active) return
    document.documentElement.classList.add('di-active')
    const pick = (e: Event): Element | null => {
      const t = e.target as Element | null
      if (!t || isInspectorNode(t) || t === document.body || t === document.documentElement) return null
      return inspectable(t)
    }
    const onMove = (e: MouseEvent) => setHover(pick(e))
    const swallow = (e: Event) => {
      if (isInspectorNode(e.target as Element)) return
      // Let the caret land and move inside the text being edited, but never press it.
      if (editRef.current?.field.contains(e.target as Node)) {
        if (e.type === 'click' || e.type === 'dblclick') {
          e.preventDefault()
          e.stopPropagation()
        }
        return
      }
      e.preventDefault()
      e.stopPropagation()
      // A click outside the text being edited saves it and leaves the inspector. The exit
      // waits for the click itself, so no part of the gesture reaches the page.
      if (editRef.current && e.type === 'mousedown') {
        finishEdit(true)
        exitOnClick.current = true
      } else if (e.type === 'mousedown') exitOnClick.current = false // a drag ended elsewhere
      if (e.type === 'click' && exitOnClick.current) {
        exitOnClick.current = false
        exit()
        return
      }
      if (e.type === 'click') {
        const el = pick(e)
        if (el) select(el)
      }
      if (e.type === 'dblclick') {
        const el = pick(e)
        if (el) startEdit(el)
      }
    }
    const blocked = ['pointerdown', 'mousedown', 'mouseup', 'click', 'dblclick']
    document.addEventListener('mousemove', onMove, true)
    blocked.forEach((ev) => document.addEventListener(ev, swallow, true))
    return () => {
      document.documentElement.classList.remove('di-active')
      document.removeEventListener('mousemove', onMove, true)
      blocked.forEach((ev) => document.removeEventListener(ev, swallow, true))
    }
  }, [active, select, startEdit, finishEdit, exit])

  // Re-measure on scroll/resize so the boxes and panel stay glued to their elements.
  useEffect(() => {
    if (!active) return
    const bump = () => setTick((n) => n + 1)
    window.addEventListener('scroll', bump, true)
    window.addEventListener('resize', bump)
    return () => {
      window.removeEventListener('scroll', bump, true)
      window.removeEventListener('resize', bump)
    }
  }, [active])

  // Dev-server round trip: the queued ack, then the HMR update Claude's edit triggers.
  useEffect(() => {
    const onBus = (e: Event) => {
      const { kind, id, listening, source } = (e as CustomEvent<BusEvent>).detail
      // The dev server says whether /inspect is running; without it the line just sits in the queue.
      if (kind === 'queued' && id === pendingId.current) setStatus(listening ? { kind: 'queued' } : { kind: 'unheard' })
      if (kind === 'refused') {
        setStatus({ kind: 'error', message: 'Dev server is exposed to the network; Send is off. Use Copy.' })
      }
      if (kind === 'updated' && pendingId.current) {
        setStatus({ kind: 'updated' })
        pendingId.current = null
      }
      // Claude's restyle has landed in the source: drop the inline preview so the real rule shows.
      if ((kind === 'updated' || kind === 'reloading') && previewRef.current) {
        const { el, styleAttr } = previewRef.current
        previewRef.current = null
        if (styleAttr === null) el.removeAttribute('style')
        else el.setAttribute('style', styleAttr)
      }
      if (kind === 'reloading' && pendingId.current) setStatus({ kind: 'reloading' })
      if (kind === 'text-saved' && id) {
        pendingId.current = null
        setStatus({ kind: 'saved', id, source: source ?? '' })
      }
      if (kind === 'text-undone') setStatus({ kind: 'undone' })
      if (kind === 'text-undo-failed') setStatus({ kind: 'error', message: 'That text changed since; undo it in the file.' })
    }
    bus.addEventListener(BUS_EVENT, onBus)
    return () => bus.removeEventListener(BUS_EVENT, onBus)
  }, [])

  useLayoutEffect(() => {
    if (selected && !editRef.current) textareaRef.current?.focus()
  }, [selected])

  const copy = async (text: string) => {
    window.__designInspect = { ...window.__designInspect, lastMarkdown: text }
    try {
      await navigator.clipboard.writeText(text)
      setStatus({ kind: 'copied' })
    } catch {
      setStatus({ kind: 'error', message: 'Clipboard blocked by the browser.' })
    }
  }

  const ready = !!instruction.trim() || hasPicks(picks)

  const send = () => {
    if (!selected || !ready) return
    const req = buildRequest(selected, instructionFor(selected))
    const md = toMarkdown(req)
    window.__designInspect = { lastRequest: req, lastMarkdown: md }
    if (!import.meta.hot) {
      void copy(md)
      return
    }
    pendingId.current = req.id
    // The picture is drawn without the overlay, so the inspector can close at once.
    void sendNow({ id: req.id, kind: 'edit', label: labelFor(selected), instruction: summaryFor() }, req, captureElement(selected))
    keepPreview(req.id)
    /* Close the inspector once the request is on its way. The Claude queue shows its progress. */
    exit()
  }

  const hoverRect = hover && hover !== selected ? hover.getBoundingClientRect() : null
  const selRect = selected ? selected.getBoundingClientRect() : null

  return createPortal(
    <>
      {active && editing && (
        /* Text style panel. mousedown is cancelled so the caret stays in the text being edited. */
        <div
          className="di-panel di-type"
          style={placeType(editing.getBoundingClientRect())}
          role="dialog"
          aria-label="Text style"
          onMouseDown={(e) => {
            // Keep the caret in the text, except where a dropdown has to open.
            if (!(e.target instanceof HTMLSelectElement)) e.preventDefault()
          }}
        >
          {/* Opening a dropdown takes focus from the text, so the selected words are wrapped first. */}
          <label className="di-type-field">
            <span className="di-type-head">Text style</span>
            <select
              className="di-select"
              value={(pick.style ?? now.style)?.name ?? ''}
              onMouseDown={capturePart}
              onFocus={capturePart}
              onChange={(e) => {
                const s = TEXT_STYLES.find((t) => t.name === e.target.value)
                if (s) choose({ style: s })
              }}
            >
              {!(pick.style ?? now.style) && <option value="">Not a design-system style</option>}
              {TEXT_STYLES.map((s) => (
                <option key={s.name} value={s.name}>
                  {s.name} · {tokenPx(s.size)}px · {s.weight} · {s.lineHeight}
                </option>
              ))}
            </select>
          </label>
          <label className="di-type-field">
            <span className="di-type-head">Colour</span>
            <span className="di-type-colour-row">
              <span className="di-swatch" style={{ background: `var(${pick.colour ?? now.colour ?? '--text-primary'})` }} aria-hidden="true" />
              <select
                className="di-select"
                value={pick.colour ?? now.colour ?? ''}
                onMouseDown={capturePart}
                onFocus={capturePart}
                onChange={(e) => e.target.value && choose({ colour: e.target.value })}
              >
                {!(pick.colour ?? now.colour) && <option value="">Not a design-system colour</option>}
                {TEXT_COLOURS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </span>
          </label>
          <div className="di-actions">
            <button type="button" className="di-btn di-btn--primary" onClick={saveAndExit}>
              Save
            </button>
            <button type="button" className="di-btn" onClick={() => finishEdit(false)}>
              Cancel
            </button>
            <span className="di-status">
              {pick.style || pick.colour ? 'Style goes to Claude' : 'Enter to save · Esc to cancel'}
            </span>
          </div>
        </div>
      )}
      {active && hover && hoverRect && (
        <Box rect={hoverRect} label={friendlyName(hover)} info={withSource(hover)} />
      )}
      {active && selected && selRect && (
        <Box rect={selRect} label={friendlyName(selected)} selected />
      )}

      {active && selected && selRect && !editing && (
        <div
          className="di-panel"
          style={placePanel(selRect, PANEL_W, styleOpen ? STYLE_PANEL_H : PANEL_H)}
          role="dialog"
          aria-label="Design Inspect"
        >
          {styleOpen && selected instanceof HTMLElement && (
            <StylePanel
              key={shortSource(selected) + shortLabel(selected)}
              el={selected}
              variant={draft.current?.el === selected ? draft.current.variant : variantTarget(selected)}
              canPreviewVariant={canPreviewVariants()}
              picks={picks}
              onPick={pickStyle}
            />
          )}
          <textarea
            ref={textareaRef}
            className="di-textarea"
            rows={2}
            placeholder={styleOpen ? 'Anything else? (optional)' : 'What should change? e.g. make this green'}
            value={instruction}
            onChange={(e) => setInstruction(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                send()
              }
            }}
          />
          <div className="di-actions">
            <button
              type="button"
              className="di-btn di-btn--primary"
              onClick={send}
              disabled={!ready || status.kind === 'sending'}
            >
              Send to Claude
            </button>
            <button
              type="button"
              className="di-btn"
              onClick={() => void copy(toMarkdown(buildRequest(selected, instruction.trim())))}
            >
              Copy
            </button>
            <button
              type="button"
              className={`di-btn${styleOpen ? ' di-btn--on' : ''}`}
              aria-pressed={styleOpen}
              onClick={() => setStyleOpen((o) => !o)}
            >
              Edit Style
            </button>
            {editableText(selected) && (
              <button type="button" className="di-btn" onClick={() => startEdit(selected)}>
                Edit Text
              </button>
            )}
            {status.kind === 'saved' && (
              <button
                type="button"
                className="di-btn"
                onClick={() => import.meta.hot?.send('design-inspect:text-undo', { id: status.id })}
              >
                Undo
              </button>
            )}
            <button type="button" className="di-close" onClick={() => setSelected(null)} aria-label="Close">
              ×
            </button>
          </div>
          {status.kind !== 'idle' && (
            <span className={`di-status${statusClass(status)}`} role="status">
              {statusText(status)}
            </span>
          )}
        </div>
      )}
    </>,
    root,
  )
}

/** "Button · Save Changes", the element label the queue shows. */
const labelFor = (el: Element) => friendlyName(el)

/** The hover readout, ending with the source line (it left the label for a readable name). */
const withSource = (el: Element): Measure => {
  const m = measure(el)
  return { ...m, rows: [...m.rows, { label: 'Source', value: shortSource(el) }] }
}

function Box({ rect, label, selected, info }: { rect: DOMRect; label: string; selected?: boolean; info?: Measure }) {
  const [pt, pr, pb, pl] = info?.padding ?? [0, 0, 0, 0]
  return (
    <>
      <div
        className={`di-box${selected ? ' di-box--selected' : ''}`}
        style={{ top: rect.top, left: rect.left, width: rect.width, height: rect.height }}
      >
        {info && (pt || pr || pb || pl) ? (
          /* Padding shaded like the browser's box model; the content area stays clear. */
          <span className="di-pad" style={{ borderWidth: `${pt}px ${pr}px ${pb}px ${pl}px` }} aria-hidden="true" />
        ) : null}
        <span className={`di-box-label${rect.top > 24 ? '' : ' di-box-label--inside'}`}>{label}</span>
      </div>
      {info && (
        <dl className="di-measure" style={placeMeasure(rect, info.rows.length)}>
          {info.rows.map((r) => (
            <div key={r.label} className="di-measure__row">
              <dt>{r.label}</dt>
              <dd>{r.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </>
  )
}

const MEASURE_W = 300
/** Below the hovered element if it fits, else above, else top-right of it; always inside the viewport. */
function placeMeasure(r: DOMRect, rows: number): CSSProperties {
  const h = 16 + rows * 20
  const left = Math.min(Math.max(GAP, r.left), window.innerWidth - MEASURE_W - GAP)
  if (r.bottom + GAP + h <= window.innerHeight) return { top: r.bottom + GAP, left, width: MEASURE_W }
  if (r.top - 28 - h >= 0) return { top: r.top - 28 - h, left, width: MEASURE_W }
  return { top: Math.max(GAP, r.top + GAP), left: Math.max(GAP, r.right - MEASURE_W - GAP), width: MEASURE_W }
}

/** Below the element if it fits, else above; inside it when the element fills the viewport. */
/** The Text style panel must never cover the text it previews: below or above it, else
    pinned to the far side of the viewport. */
function placeType(r: DOMRect): CSSProperties {
  const h = Math.min(TYPE_H, window.innerHeight - 2 * GAP)
  if (r.bottom + GAP + h <= window.innerHeight || r.top - GAP - h >= 0) return placePanel(r, TYPE_W, h)
  const left = r.left + r.width / 2 < window.innerWidth / 2 ? window.innerWidth - TYPE_W - GAP : GAP
  return { top: GAP, left, width: TYPE_W, maxHeight: h }
}

function placePanel(r: DOMRect, w = PANEL_W, h = PANEL_H): CSSProperties {
  const left = Math.min(Math.max(GAP, r.left), Math.max(GAP, window.innerWidth - w - GAP))
  if (r.bottom + GAP + h <= window.innerHeight) return { top: r.bottom + GAP, left, width: w }
  if (r.top - GAP - h >= 0) return { bottom: window.innerHeight - r.top + GAP, left, width: w }
  const top = Math.min(Math.max(GAP, r.top + GAP), Math.max(GAP, window.innerHeight - h - GAP))
  return { top, left, width: w }
}

function statusText(s: Status): string {
  switch (s.kind) {
    case 'idle':
      return ''
    case 'sending':
      return 'Sending…'
    case 'queued':
      return 'Sent to Claude, waiting for the edit…'
    case 'unheard':
      return 'Queued. Run /inspect in Claude Code to apply it.'
    case 'updated':
      return 'Updated'
    case 'reloading':
      return 'Reloading…'
    case 'copied':
      return 'Copied'
    case 'saved':
      return `Saved to ${s.source.slice(s.source.lastIndexOf('/') + 1)}`
    case 'undone':
      return 'Undone'
    case 'error':
      return s.message
  }
}

function statusClass(s: Status): string {
  if (s.kind === 'queued' || s.kind === 'updated' || s.kind === 'copied' || s.kind === 'saved' || s.kind === 'undone') {
    return ' di-status--ok'
  }
  if (s.kind === 'error') return ' di-status--error'
  return ''
}
