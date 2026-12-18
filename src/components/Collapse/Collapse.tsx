import { useState, type ReactNode } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { REDUCED_FADE, SPRING } from '@/styles/motion'

interface CollapseProps {
  /** When true the content is expanded; when false it collapses to height 0. */
  open: boolean
  children: ReactNode
  /** Spring settle time in seconds. Defaults to the house spring (0.35s). */
  duration?: number
  className?: string
}

/**
 * Animated expand/collapse container (collapse.md, motion.md).
 *
 * Height and opacity move on the house spring (/apple-design): no overshoot, and a
 * toggle mid-flight reverses from where the section is on screen. The first render
 * shows the right state with no animation. Content stays mounted so the height can
 * be measured; it is clipped while it moves or is closed. Reduced motion: the height
 * changes at once and the content fades.
 */
function Collapse({ open, children, duration, className }: CollapseProps) {
  const reduce = useReducedMotion()
  const [moving, setMoving] = useState(false)
  const spring = duration ? { ...SPRING, duration } : SPRING
  const transition = reduce ? { height: { duration: 0 }, opacity: REDUCED_FADE } : spring

  // `inert` alongside aria-hidden: the content stays mounted while collapsed, so
  // without it any buttons/inputs inside would still take keyboard focus.
  return (
    <motion.div
      className={className}
      initial={false}
      animate={open ? { height: 'auto', opacity: 1 } : { height: 0, opacity: 0 }}
      transition={transition}
      onAnimationStart={() => setMoving(true)}
      onAnimationComplete={() => setMoving(false)}
      // Unclipped once open, so nested focus rings and menus are not cut off.
      style={{ overflow: open && !moving ? undefined : 'hidden' }}
      aria-hidden={!open}
      inert={!open}
    >
      {children}
    </motion.div>
  )
}

export default Collapse
