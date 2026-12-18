import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type AnimationPlaybackControls,
} from 'framer-motion'
import { REDUCED_FADE, SPRING, SPRING_FLICK } from '@/styles/motion'
import './BottomSheet.css'

/* Motion per /apple-design (motion.md). The sheet is a spring, so it can be grabbed
   and reversed mid-flight, and a drag hands its speed to the spring on release.
   Opening from a tap: critically damped, no overshoot. After a drag the gesture
   carried momentum, so the settle gets a little bounce. */

/** Where a flick would come to rest (Apple's momentum projection, px). */
const project = (velocity: number, rate = 0.998) => ((velocity / 1000) * rate) / (1 - rate)

/** Resistance when the sheet is dragged up past its open position. */
const rubberband = (over: number, size: number, c = 0.55) => (over * size * c) / (size + c * Math.abs(over))

interface BottomSheetProps {
  /** Called once the sheet has finished sliding out; unmount it then. */
  onClose: () => void
  /** Names the dialog for assistive tech. */
  ariaLabel: string
  /** Keeps the sheet open but out of sight (e.g. while a screen it opened sits on
      top), so it comes back exactly as it was: no replayed animation, same scroll. */
  hidden?: boolean
  children: ReactNode
  className?: string
}

/**
 * Bottom sheet - overlays.md, Figma Library 7479:106. The mobile overlay: a
 * `--page-background` sheet rising from the bottom edge over a `--scrim` overlay,
 * with a grab handle. Mount it to open; tapping the overlay, pressing Escape or
 * dragging the handle down closes it. It fills its nearest positioned ancestor
 * (the phone screen in the mobile prototype).
 */
function BottomSheet({ onClose, ariaLabel, hidden = false, children, className }: BottomSheetProps) {
  const reduce = useReducedMotion()
  const sheetRef = useRef<HTMLDivElement>(null)
  const height = useRef(1)
  const grab = useRef<number | null>(null)
  const closing = useRef(false)
  const running = useRef<AnimationPlaybackControls | null>(null)

  /* y: how far the sheet sits below its open position (px). fade: reduced motion only. */
  const y = useMotionValue(0)
  const fade = useMotionValue(1)
  /* The overlay follows the sheet, so a drag already shows where it is going. */
  const overlayOpacity = useTransform([y, fade], ([v, f]: number[]) => f * (1 - Math.min(1, Math.max(0, v / height.current))))

  const run = (controls: AnimationPlaybackControls) => {
    running.current?.stop()
    running.current = controls
    return controls
  }

  /* Start below the edge, then rise. preventScroll: focusing the still-offscreen sheet
     would otherwise scroll the screen behind it up to meet it. */
  useLayoutEffect(() => {
    height.current = sheetRef.current?.offsetHeight || 1
    if (reduce) {
      fade.set(0)
      run(animate(fade, 1, REDUCED_FADE))
    } else {
      y.set(height.current)
      run(animate(y, 0, SPRING))
    }
    sheetRef.current?.focus({ preventScroll: true })
    return () => running.current?.stop()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /* Leaves along the path it came in, at the speed it was flicked. */
  const close = (velocity = 0) => {
    if (closing.current) return
    closing.current = true
    const controls = reduce
      ? run(animate(fade, 0, REDUCED_FADE))
      : run(animate(y, height.current, { ...(velocity ? SPRING_FLICK : SPRING), velocity }))
    controls.finished.then(() => {
      if (closing.current) onClose()
    })
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !hidden) close()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  /* Grabbing the handle stops any running animation where it is on screen, even a
     close, and the sheet then tracks the finger 1:1 from where it was grabbed. */
  const onPointerDown = (e: React.PointerEvent) => {
    if (reduce) return
    running.current?.stop()
    closing.current = false
    grab.current = e.clientY - y.get()
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const onPointerMove = (e: React.PointerEvent) => {
    if (grab.current === null) return
    const raw = e.clientY - grab.current
    y.set(raw < 0 ? rubberband(raw, height.current) : raw)
  }
  /* On release, project where the flick would land and go to the nearer end. */
  const onPointerUp = () => {
    if (grab.current === null) return
    grab.current = null
    const velocity = y.getVelocity()
    if (y.get() + project(velocity) > height.current / 2) close(velocity)
    else run(animate(y, 0, { ...SPRING_FLICK, velocity }))
  }

  return (
    <div className={`bottom-sheet${className ? ` ${className}` : ''}`} hidden={hidden}>
      <motion.button
        type="button"
        className="bottom-sheet__overlay"
        aria-label="Close"
        tabIndex={-1}
        onClick={() => close()}
        style={{ opacity: overlayOpacity }}
      />
      <motion.div
        ref={sheetRef}
        className="bottom-sheet__panel"
        style={{ y, opacity: fade }}
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel}
        tabIndex={-1}
      >
        <div
          className="bottom-sheet__header"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <span className="bottom-sheet__handle" aria-hidden="true" />
        </div>
        <div className="bottom-sheet__content">{children}</div>
      </motion.div>
    </div>
  )
}

export default BottomSheet
