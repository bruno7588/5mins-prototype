// 5Mins "My progress" illustrations — Figma "Illustrations/ Progress" (frame 10157:9081,
// downloaded 2026-07-13). Seven 32×32 stat icons (40×40 viewBox) for the learner progress surfaces:
// streak, points, jewels, certificates, plus the quiz-outcome trio.
// certificates.svg: new star medal, Library Type=Certificates 12933:7064 (2026-12-11), 32×32 viewBox.
// cpd.svg: cyan timer (Iconsax Timer1 shape, time passed shaded), Library Type=CPD 12938:8212 (2026-12-11), 32×32 viewBox.

import streak from './streak.svg'
import points from './points.svg'
import jewels from './jewels.svg'
import certificates from './certificates.svg'
import cpd from './cpd.svg'
import passed from './passed.svg'
import nearlyThere from './nearly-there.svg'
import notPassed from './not-passed.svg'

export type ProgressIllustrationType =
  | 'streak'
  | 'points'
  | 'jewels'
  | 'certificates'
  | 'cpd'
  | 'passed'
  | 'nearly-there'
  | 'not-passed'

export const progressIllustrations: Record<ProgressIllustrationType, string> = {
  streak,
  points,
  jewels,
  certificates,
  cpd,
  passed,
  'nearly-there': nearlyThere,
  'not-passed': notPassed,
}

/** All artwork renders at 32×32 by default (Figma size). */
export function getProgressIllustration(type: ProgressIllustrationType): string {
  return progressIllustrations[type]
}
