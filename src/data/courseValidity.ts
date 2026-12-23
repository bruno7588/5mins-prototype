import { useSyncExternalStore } from 'react'
import { addMonthsClamped } from '@/data/externalTraining'

/* DES-366: how long a course completion stays valid, set per course in Course
   settings and read by Learning Records, Course Progress and the certificate.
   The prototype has no shared course catalogue, so rules are keyed by course
   title. A course with no rule has No expiry and no certificate. */

export interface CourseCompletionRule {
  /** Months a completion stays valid; null = No expiry. Years are stored as months. */
  validityMonths: number | null
  /** Whether the course awards a certificate. */
  certificate: boolean
  /** DES-364: CPD hours a completion earns now; null = Award CPD is off. */
  cpdHours?: number | null
  /** DES-364: every CPD hours change, oldest first. A completion keeps the hours that
      were set on its completion date, so a change never moves earned hours. */
  cpdHistory?: { from: string; hours: number | null }[]
  /** DES-382: the Pass Score saved in Course settings; null = Pass Score is off.
      Not set = the demo default (DEFAULT_PASS_SCORE). */
  passScore?: number | null
}

const NO_RULE: CourseCompletionRule = { validityMonths: null, certificate: false, cpdHours: null }

/* DES-364 demo: CPD was turned on for these courses on the `from` date. HBR was
   turned on in mid June 2026, so its October 2025 completion has no CPD hours. */
const cpd = (from: string, hours: number) => ({ cpdHours: hours, cpdHistory: [{ from, hours }] })

let rules: Record<string, CourseCompletionRule> = {
  // The demo course page (COURSE_TITLE). Turn Certificate off in its settings for the no-certificate copy (DES-382).
  'Building Company Culture A Guide for HR Teams': { validityMonths: null, certificate: true },
  // Learning Records
  'HBR Guide to Communication Success': { validityMonths: 36, certificate: true, ...cpd('2026-06-15', 0.25) },
  'Food Safety Essentials': { validityMonths: 36, certificate: true },
  'Harassment Prevention': { validityMonths: 12, certificate: true },
  'Fire Safety': { validityMonths: 12, certificate: false },
  'Anti-Money Laundering': { validityMonths: 12, certificate: true, ...cpd('2025-01-01', 1) },
  // Course Progress
  'Anti Money Laundering and Terrorist Financing': { validityMonths: 12, certificate: true, ...cpd('2025-01-01', 1.5) },
  'Fraud Prevention and Risk Assessment': { validityMonths: null, certificate: true, ...cpd('2025-01-01', 0.75) },
  // Learner course page (DES-364 demo): completed, in progress and failed (below the pass score).
  'Foundations of People Leadership': { validityMonths: null, certificate: true, ...cpd('2025-01-01', 0.25) },
  'Difficult Coaching Conversations: Giving Feedback that Changes Performance Without Damaging Trust': { validityMonths: null, certificate: true, ...cpd('2025-01-01', 0.5) },
  'Using Fire Extinguishers Safely': { validityMonths: null, certificate: true, ...cpd('2025-01-01', 0.25) },
  'Compliance Strategies for Financial Institutions': { validityMonths: 24, certificate: false },
  // Course card demo (Home): CPD hours on a card.
  'GDPR Essentials (Global): Handling Personal Data, Consent and Breach Reporting': { validityMonths: null, certificate: false, ...cpd('2025-01-01', 1.5) },
  // Workspace banner demo (native): CPD hours on the "Continue learning" course.
  'My First Playlist as a Manager: Coaching Conversations, Feedback and the Difficult Calls': { validityMonths: null, certificate: false, ...cpd('2025-01-01', 0.25) },
  'Counteracting Financial Crimes and Corruption': { validityMonths: 12, certificate: true },
  // Certificate demo (web and native): the sign-off course awards CPD, so its certificate shows CPD hours.
  'Licensing (Scotland) Staff Training': { validityMonths: null, certificate: false, ...cpd('2025-01-01', 1) },
}

const listeners = new Set<() => void>()

export function getCourseRule(course: string): CourseCompletionRule {
  return rules[course] ?? NO_RULE
}

export function setCourseRule(course: string, patch: Partial<CourseCompletionRule>, today = isoToday()) {
  const prev = getCourseRule(course)
  const next = { ...prev, ...patch }
  // A CPD change is logged from today: completions before it keep their hours.
  if ('cpdHours' in patch && (patch.cpdHours ?? null) !== (prev.cpdHours ?? null)) {
    const history = (prev.cpdHistory ?? []).filter((h) => h.from !== today)
    next.cpdHistory = [...history, { from: today, hours: patch.cpdHours ?? null }]
  }
  rules = { ...rules, [course]: next }
  listeners.forEach((l) => l())
}

const isoToday = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** DES-364: the CPD hours a completion of this course earned on its completion date.
    Null when Award CPD was off that day, or for no completion. Pass `passed: false`
    for a completion below the pass score: it earns none. */
export function earnedCpdHours(course: string, completionDate: string | null, passed = true): number | null {
  if (!completionDate || !passed) return null
  let hours: number | null = null
  for (const h of getCourseRule(course).cpdHistory ?? []) {
    if (h.from <= completionDate) hours = h.hours
  }
  return hours
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** DES-382: the demo Pass Score every course starts with. */
export const DEFAULT_PASS_SCORE = 80

/** The course's Pass Score; null when Pass Score is off. */
export const passScoreOf = (rule: CourseCompletionRule | undefined): number | null =>
  rule?.passScore === undefined ? DEFAULT_PASS_SCORE : rule.passScore

/** Every rule, as it is now. */
export const getAllCourseRules = (): Record<string, CourseCompletionRule> => rules

/** Every rule, re-rendering when Course settings saves one. */
export function useCourseRules(): Record<string, CourseCompletionRule> {
  return useSyncExternalStore(subscribe, () => rules)
}

/** A completion's Valid until date (ISO), from the course's current period: a period
    change moves every date (DES-366 option A). Null when there is no completion or no period. */
export function validUntil(completionDate: string | null, validityMonths: number | null): string | null {
  if (!completionDate || validityMonths == null) return null
  return addMonthsClamped(completionDate, validityMonths)
}

/** "3 years" / "35 months", for toasts. */
export function formatValidity(months: number): string {
  if (months % 12 === 0) {
    const years = months / 12
    return `${years} year${years === 1 ? '' : 's'}`
  }
  return `${months} month${months === 1 ? '' : 's'}`
}
