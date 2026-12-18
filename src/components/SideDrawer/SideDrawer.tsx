import { useId, useRef, type ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { REDUCED_FADE, SPRING } from '@/styles/motion'
import CloseButton from '@/components/CloseButton/CloseButton'
import SectionHeader from '@/pages/your-courses/components/SectionHeader/SectionHeader'
import { useOverlayA11y } from '@/hooks/useOverlayA11y'
import './SideDrawer.css'

/* Motion per /apple-design (motion.md): a critically damped spring, so the drawer
   has no overshoot and can be reversed mid-flight from where it is on screen. It
   leaves along the path it came in. Reduced motion swaps the slide for a short fade. */

interface SideDrawerProps {
  /** Controls visibility. Set it to false to close: the drawer plays its exit
      slide, then unmounts. Keep the drawer mounted so the exit can play. */
  open: boolean
  /** The X and a press on the backdrop call this. Escape does not (overlays.md).
      Set `open` to false here, or open a discard confirmation first. */
  onClose: () => void
  /** Drawer title (H3). Also names the dialog. */
  title?: ReactNode
  /** Supporting line under the title. */
  subtitle?: ReactNode
  /** Replaces the title block when the headline is not plain text, e.g. a person
      with an avatar. The close button and divider are still drawn. Pass
      `ariaLabel` to name the dialog. */
  header?: ReactNode
  /** Content between the divider and the scrolling body that should not scroll,
      e.g. a stepper or a search and filter row. */
  subheader?: ReactNode
  /** Pinned footer row (buttons). A divider is drawn above it. Omit for no footer. */
  footer?: ReactNode
  /** Names the dialog when there is no plain `title`. */
  ariaLabel?: string
  /** Start below the course builder's page header (`--page-header-offset`) so
      its title and CTAs stay visible. */
  belowPageHeader?: boolean
  /** Set false so a press on the backdrop does nothing; only the X and the footer close it.
      Use it when the drawer holds unsaved work that a stray click would lose. */
  closeOnBackdrop?: boolean
  /** Mount without the slide and fade, when one drawer hands off to another in place. */
  instant?: boolean
  /** Panel width: default 720px; wide 900px for drawers that hold a wide table (Events attendance, invite picker). */
  size?: 'default' | 'wide'
  /** Extra class on the panel, for page-level layout of the body. */
  className?: string
  /** Extra class on the scrolling body. */
  bodyClassName?: string
  children?: ReactNode
}

/* Side Drawer - overlays.md (Figma 10871:12768). 720px, right-anchored, full
   height, --page-background, no radius or shadow. Header (title + close, then a
   divider), a scrolling body, and an optional pinned footer. Closes on the X and
   the backdrop, never on Escape; focus is trapped and restored. */
function SideDrawer({
  open,
  onClose,
  title,
  subtitle,
  header,
  subheader,
  footer,
  ariaLabel,
  belowPageHeader = false,
  instant = false,
  size = 'default',
  closeOnBackdrop = true,
  className,
  bodyClassName,
  children,
}: SideDrawerProps) {
  const panelRef = useRef<HTMLElement>(null)
  const titleId = useId()
  const reduce = useReducedMotion()
  const transition = reduce ? REDUCED_FADE : SPRING
  const hiddenPanel = reduce ? { opacity: 0 } : { x: '100%' }

  useOverlayA11y(panelRef, open)

  const labelledBy = title && !header ? titleId : undefined

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="ds-drawer"
          className={['ds-drawer-backdrop', belowPageHeader && 'ds-drawer--below-header'].filter(Boolean).join(' ')}
          initial={instant ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={transition}
          /* Only a press on the backdrop itself closes. Stopping propagation on the
             panel instead would also stop the document listeners that close a
             portalled menu when you click outside it. */
          onMouseDown={(e) => {
            if (closeOnBackdrop && e.target === e.currentTarget) onClose()
          }}
        >
          <motion.aside
            ref={panelRef}
            initial={instant ? false : hiddenPanel}
            animate={{ x: 0, opacity: 1 }}
            exit={hiddenPanel}
            transition={transition}
            className={['ds-drawer', size === 'wide' && 'ds-drawer--wide', className].filter(Boolean).join(' ')}
            role="dialog"
            aria-modal="true"
            aria-labelledby={labelledBy}
            aria-label={labelledBy ? undefined : ariaLabel}
            tabIndex={-1}
          >
            {header ? (
              <header className="ds-drawer__header">
                <div className="ds-drawer__headline">
                  {header}
                  <CloseButton onClick={onClose} className="ds-drawer__close" />
                </div>
                <div className="ds-drawer__divider" />
              </header>
            ) : (
              /* Title, supporting text and divider: the DS Section Header (overlays.md). */
              <div className="ds-drawer__header">
                <SectionHeader
                  title={title ?? ''}
                  titleId={titleId}
                  description={subtitle}
                  ctas={<CloseButton onClick={onClose} className="ds-drawer__close" />}
                />
              </div>
            )}

            {subheader && <div className="ds-drawer__subheader">{subheader}</div>}

            <div className={['ds-drawer__body', bodyClassName].filter(Boolean).join(' ')}>{children}</div>

            {footer && (
              <footer className="ds-drawer__footer">
                <div className="ds-drawer__divider" />
                <div className="ds-drawer__actions">{footer}</div>
              </footer>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export default SideDrawer
