import type { Transition } from 'framer-motion'

/* Motion values for Framer code (motion.md, /apple-design). CSS uses the matching
   --spring and --reduced-fade tokens in tokens.css. */

/** The default for anything that moves: a critically damped spring, no overshoot.
    It starts from the current on-screen value, so it can be reversed mid-flight. */
export const SPRING: Transition = { type: 'spring', bounce: 0, duration: 0.35 }

/** Only after a gesture that carried momentum (a drag or a flick): a little bounce. */
export const SPRING_FLICK: Transition = { type: 'spring', bounce: 0.2, duration: 0.35 }

/** Reduced motion: a short fade replaces any movement. */
export const REDUCED_FADE: Transition = { duration: 0.2, ease: 'easeOut' }

/** The house spring as an ease for GSAP and other tweens: a critically damped curve
    from 0 to 1. Matches --spring-ease in tokens.css. */
export const springEase = (p: number) => (p >= 1 ? 1 : 1 - (1 + 8.5 * p) * Math.exp(-8.5 * p))
