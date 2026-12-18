import { useEffect, useRef, type ReactNode } from 'react'
import { ArrowLeft } from 'iconsax-react'
import { PinnedMode } from '@/hooks/useTheme'
import Tooltip from '@/components/Tooltip/Tooltip'
import { useDragScroll } from './useDragScroll'
import './PhoneFrame.css'

export interface PhoneFrameProps {
  /** Sticky top chrome — usually MobileTopNav */
  header?: ReactNode
  /** Sticky bottom chrome — usually MobileTabNav */
  footer?: ReactNode
  children?: ReactNode
  /** Float the header over the content (Lesson-feed style transparent header) */
  overlayHeader?: boolean
  /** Layer over the whole screen, footer included (e.g. a bottom sheet). */
  overlay?: ReactNode
  /**
   * Prototype-scaffolding control: renders a "Back to desktop" pill on the stage,
   * outside the phone bezel, so it never appears to be part of the mobile app.
   */
  onExit?: () => void
}

/**
 * Desktop-viewed phone frame for the mobile app prototype: a 375x812 screen in a
 * dark bezel, centered on the page. Mobile-only features render inside it.
 *
 * The mobile app ships dark-mode only, so the bezel pins `data-theme="dark"`
 * over everything on the screen whichever mode the desktop around it is in
 * (and PinnedMode, so mode-dependent images such as the company image follow).
 * The stage outside the bezel is desktop chrome and follows the desktop theme.
 */
function PhoneFrame({ header, footer, children, overlayHeader = false, overlay, onExit }: PhoneFrameProps) {
  const screenRef = useRef<HTMLDivElement>(null)
  // Desktop demos: drag with the mouse to scroll, as a finger would.
  useDragScroll(screenRef)

  /* The footer (tab bar) height, as --m-footer-height on the screen, so toasts sit above it. */
  const footerRef = useRef<HTMLDivElement>(null)
  const hasFooter = Boolean(footer)
  useEffect(() => {
    const screen = screenRef.current
    const el = footerRef.current
    if (!screen) return
    if (!el) {
      screen.style.removeProperty('--m-footer-height')
      return
    }
    const sync = () => screen.style.setProperty('--m-footer-height', `${el.offsetHeight}px`)
    sync()
    const ro = new ResizeObserver(sync)
    ro.observe(el)
    return () => ro.disconnect()
  }, [hasFooter])

  return (
    <div className="m-phone-stage">
      {onExit ? (
        <div className="m-phone-stage__exit-wrap">
          <Tooltip text="Back to Desktop" position="Bottom" alignment="Start" icon={false}>
            <button type="button" className="m-phone-stage__exit" aria-label="Back to Desktop" onClick={onExit}>
              <ArrowLeft size={20} color="var(--text-primary)" variant="Linear" />
            </button>
          </Tooltip>
        </div>
      ) : null}
      <PinnedMode.Provider value="dark">
      <div className="m-phone" data-theme="dark">
        <div className="m-phone__screen" ref={screenRef}>
          {header ? (
            <div className={`m-phone__header${overlayHeader ? ' m-phone__header--overlay' : ''}`}>{header}</div>
          ) : null}
          <div className="m-phone__content">{children}</div>
          {footer ? <div className="m-phone__footer" ref={footerRef}>{footer}</div> : null}
          {overlay}
        </div>
      </div>
      </PinnedMode.Provider>
    </div>
  )
}

export default PhoneFrame
