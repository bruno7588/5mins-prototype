import { useEffect, type RefObject } from 'react'

/* A drawer opened over a wizard: the wizard behind traps Tab and treats Escape as
   "discard". Catch both first, on window capture, so they only ever act on the drawer.
   Side drawers ignore Escape, so it is swallowed and does nothing. `ref` is any node
   inside the drawer; the panel is found from it. */
export function useDrawerKeyGuard(open: boolean, ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' && e.key !== 'Tab') return
      e.stopPropagation()
      if (e.key === 'Escape') return
      const panel = ref.current?.closest<HTMLElement>('[role="dialog"]')
      const items = Array.from(
        panel?.querySelectorAll<HTMLElement>('button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])') ?? [],
      )
      if (items.length === 0) return
      const first = items[0]
      const last = items[items.length - 1]
      const inside = panel?.contains(document.activeElement)
      if (e.shiftKey && (document.activeElement === first || !inside)) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && (document.activeElement === last || !inside)) {
        e.preventDefault()
        first.focus()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [open, ref])
}
