import { useRef } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { REDUCED_FADE, SPRING } from '@/styles/motion'
import { useOverlayA11y } from '../../hooks/useOverlayA11y'
import CloseButton from '@/components/CloseButton/CloseButton'
import './ConfirmModal.css'

interface ConfirmModalProps {
  open: boolean
  onClose: () => void
  children: React.ReactNode
  className?: string
  /** Accessible name for the dialog (falls back to a generic one). */
  ariaLabel?: string
  /** Makes it a modal: the close X in the top-right corner, and backdrop click and
      Escape close it. Off by default: a dialog has no close X and leaves only through
      its buttons (overlays.md); a modal to read or fill in turns it on. */
  closable?: boolean
}

function ConfirmModal({ open, onClose, children, className, ariaLabel, closable = false }: ConfirmModalProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  useOverlayA11y(panelRef, open, { onEscape: closable ? onClose : undefined })
  /* Motion per /apple-design (motion.md): the panel grows from 0.96 on the house
     spring and leaves the way it came. Reduced motion: a fade only. */
  const reduce = useReducedMotion()
  const transition = reduce ? REDUCED_FADE : SPRING
  const hidden = reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96 }

  /* Portalled to <body>: a confirm opened from inside a panel that sets its own
     z-index (the automations details modal is 90) would otherwise be trapped in
     that stacking context, and the topnav at 100 would paint over its top edge
     however high this overlay's z-index went. */
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          key="confirm-modal"
          className="confirm-modal-overlay"
          onMouseDown={closable ? onClose : undefined}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={transition}
        >
          <motion.div
            ref={panelRef}
            initial={hidden}
            animate={{ opacity: 1, scale: 1 }}
            exit={hidden}
            transition={transition}
            className={`confirm-modal${closable ? ' confirm-modal--modal' : ''}${className ? ` ${className}` : ''}`}
            role="alertdialog"
            aria-modal="true"
            aria-label={ariaLabel ?? 'Confirm action'}
            tabIndex={-1}
            onMouseDown={e => e.stopPropagation()}
          >
            {/* A modal's close, pinned to the panel's top-right corner as the Library
                Modal draws it (7479:4350), so every modal closes from the same place
                whatever its header holds. Confirm dialogs leave it off. */}
            {closable && (
              <CloseButton className="confirm-modal__close" onClick={onClose} ariaLabel="Close" />
            )}
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}

export default ConfirmModal
