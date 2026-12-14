import { useEffect, type RefObject } from 'react'

/** Movement in px before a press becomes a drag, so a normal click still clicks. */
const DRAG_THRESHOLD = 5
/** Fields keep their own mouse behaviour: selecting text, moving the caret. */
const SKIP = 'input, textarea, select, [contenteditable="true"], [data-no-drag-scroll]'

function scrollableOn(el: HTMLElement, axis: 'x' | 'y') {
  const style = getComputedStyle(el)
  const overflow = axis === 'x' ? style.overflowX : style.overflowY
  if (overflow !== 'auto' && overflow !== 'scroll') return false
  return axis === 'x' ? el.scrollWidth > el.clientWidth : el.scrollHeight > el.clientHeight
}

/** The nearest ancestor of `from`, inside `root`, that scrolls on this axis. */
function scrollerFor(from: HTMLElement, root: HTMLElement, axis: 'x' | 'y') {
  for (let el: HTMLElement | null = from; el && root.contains(el); el = el.parentElement) {
    if (scrollableOn(el, axis)) return el
  }
  return null
}

/**
 * Desktop demo aid: drag the phone screen with the mouse to scroll it, as a
 * finger would on a phone. A drag picks its axis from the first movement, then
 * scrolls the nearest area that scrolls on that axis (a card row sideways, the
 * page up and down).
 *
 * Mouse only (`pointerType === 'mouse'`): touch and pen keep the browser's own
 * scrolling. Scroll snap is paused during the drag and restored on release, so
 * carousels settle on a card. A drag never ends in a click on what was under it.
 */
export function useDragScroll(rootRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const root = rootRef.current
    if (!root) return

    let start: { x: number; y: number; target: HTMLElement } | null = null
    let scroller: HTMLElement | null = null
    let axis: 'x' | 'y' | null = null
    let last = { x: 0, y: 0 }
    let savedSnap = ''

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return
      const target = e.target as HTMLElement
      if (target.closest(SKIP)) return
      start = { x: e.clientX, y: e.clientY, target }
      last = { x: e.clientX, y: e.clientY }
    }

    const onPointerMove = (e: PointerEvent) => {
      if (!start) return
      if (!axis) {
        const dx = e.clientX - start.x
        const dy = e.clientY - start.y
        if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return
        axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'
        scroller = scrollerFor(start.target, root, axis)
        if (!scroller) {
          start = null
          axis = null
          return
        }
        savedSnap = scroller.style.scrollSnapType
        scroller.style.scrollSnapType = 'none'
        root.classList.add('m-phone__screen--dragging')
      }
      if (!scroller) return
      if (axis === 'x') scroller.scrollLeft -= e.clientX - last.x
      else scroller.scrollTop -= e.clientY - last.y
      last = { x: e.clientX, y: e.clientY }
    }

    const end = () => {
      if (scroller) {
        const el = scroller
        el.style.scrollSnapType = savedSnap
        // Swallow the click the release would fire on the card under the mouse.
        const swallow = (ev: MouseEvent) => {
          ev.stopPropagation()
          ev.preventDefault()
        }
        window.addEventListener('click', swallow, { capture: true, once: true })
        setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 0)
      }
      root.classList.remove('m-phone__screen--dragging')
      start = null
      scroller = null
      axis = null
    }

    // Images and links would start the browser's own drag-and-drop instead.
    const onDragStart = (e: DragEvent) => {
      if (!(e.target as HTMLElement).closest(SKIP)) e.preventDefault()
    }

    root.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
    root.addEventListener('dragstart', onDragStart)
    return () => {
      root.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', end)
      root.removeEventListener('dragstart', onDragStart)
    }
  }, [rootRef])
}
