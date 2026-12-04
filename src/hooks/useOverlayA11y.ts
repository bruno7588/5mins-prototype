import { useEffect, useRef } from 'react'
import type { RefObject } from 'react'

/** Open overlays holding the body scroll lock. A count, not a saved value: when one
 *  overlay opens as another closes (a drawer handing over to a success modal), each
 *  restoring what it saw would leave the page locked for good. */
let scrollLocks = 0

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/** Overlay accessibility per overlays.md: moves focus into the panel on open,
 *  traps Tab inside it, restores focus to the trigger on close, locks body
 *  scroll while open, and (optionally) closes on Escape.
 *
 *  Usage: attach the ref to the overlay panel element (give it `tabIndex={-1}`
 *  so it can receive focus when it has no focusable children). Mark a child
 *  `data-autofocus` to focus it instead of the first focusable (React's
 *  `autoFocus` would steal focus before the trigger is recorded). */
export function useOverlayA11y(
  ref: RefObject<HTMLElement | null>,
  open: boolean,
  opts: { onEscape?: () => void } = {},
) {
  const onEscapeRef = useRef(opts.onEscape)
  onEscapeRef.current = opts.onEscape

  useEffect(() => {
    if (!open) return
    const panel = ref.current
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null

    const focusables = () => Array.from(panel?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])
    ;(panel?.querySelector<HTMLElement>('[data-autofocus]') ?? focusables()[0] ?? panel)?.focus()

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onEscapeRef.current?.()
        return
      }
      if (e.key !== 'Tab' || !panel) return
      /* A dialog stacked on top (e.g. a confirm over a drawer) owns Tab while
         focus is inside it; trapping here too would pull focus back. */
      const focused = document.activeElement
      const owner = focused instanceof HTMLElement ? focused.closest('[aria-modal="true"]') : null
      if (owner && owner !== panel) return
      const items = focusables()
      if (items.length === 0) {
        e.preventDefault()
        return
      }
      const first = items[0]
      const last = items[items.length - 1]
      const active = document.activeElement
      const inside = active instanceof HTMLElement && panel.contains(active)
      if (e.shiftKey && (active === first || !inside)) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && (active === last || !inside)) {
        e.preventDefault()
        first.focus()
      }
    }

    scrollLocks += 1
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      scrollLocks -= 1
      if (scrollLocks === 0) document.body.style.overflow = ''
      trigger?.focus()
    }
  }, [open, ref])
}
