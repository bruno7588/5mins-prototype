import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { REDUCED_FADE, SPRING } from '@/styles/motion'
import { Add } from 'iconsax-react'
import './BulkActionBar.css'

interface BulkActionBarProps {
  /** Selected row count. Drives visibility: the bar slides in above 0, out at 0. */
  count: number
  onClear: () => void
  /** Actions: shared `Button`s (filled primary or danger), and/or a RowActionsMenu "Actions" trigger. */
  children: ReactNode
  /** Word after the count, e.g. "selected". */
  label?: string
}

/**
 * Floating bulk-action pill shown when rows are selected in a table.
 * The surface uses --tooltip-background (Neutral-900 in both modes),
 * the same dark chip as the tooltip, so light text reads in both modes.
 * Anchored bottom-centre, offset for the 240px side panel.
 *
 * Mount it unconditionally and let `count` drive it — the bar owns its own
 * enter/exit, so a `count > 0 &&` guard at the call site would cut the exit off.
 * AnimatePresence keeps rendering the element from the last selected render, so
 * the count (and any count in a child label) holds its value on the way out
 * instead of flashing zero.
 */
function BulkActionBar({ count, onClear, children, label = 'selected' }: BulkActionBarProps) {
  const reduceMotion = useReducedMotion()
  /* The pill's width follows its content (count label, enabled actions), so it
     is measured and animated rather than jumping when the selection changes. */
  const contentRef = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState<number>()
  const visible = count > 0

  useLayoutEffect(() => {
    const el = contentRef.current
    if (!visible || !el) return
    setWidth(el.offsetWidth)
    const ro = new ResizeObserver(() => setWidth(el.offsetWidth))
    ro.observe(el)
    return () => ro.disconnect()
  }, [visible])

  /* The house spring (/apple-design, motion.md): it rises 16px and leaves down the
     same path, and a selection change mid-flight reverses it from where it is.
     Reduced motion: a fade, and width changes at once. */
  const motionProps = reduceMotion
    ? {
        initial: { opacity: 0 },
        exit: { opacity: 0 },
        transition: { ...REDUCED_FADE, width: { duration: 0 } },
      }
    : { transition: SPRING }

  return (
    <div className="bulk-bar-layer">
      <AnimatePresence>
        {visible && (
          <motion.div
            className="bulk-bar"
            role="region"
            aria-label="Bulk actions"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0, ...(width !== undefined && { width }) }}
            exit={{ opacity: 0, y: 16 }}
            {...motionProps}
          >
            <div ref={contentRef} className="bulk-bar-content" data-theme="dark">
              <button className="bulk-bar-close" aria-label="Clear selection" onClick={onClear}>
                <Add size={20} color="currentColor" style={{ transform: 'rotate(45deg)' }} />
              </button>
              <span className="bulk-bar-count">{count} {label}</span>
              <div className="bulk-bar-divider" />
              <div className="bulk-bar-actions">{children}</div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default BulkActionBar
