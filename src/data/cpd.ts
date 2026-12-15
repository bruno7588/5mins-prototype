import { useSyncExternalStore } from 'react'
import { isActivelyEnrolled } from '@/data/enrolments'
import { PEOPLE } from '@/data/people'
import { earnedCpdHours, getAllCourseRules, setCourseRule, useCourseRules, type CourseCompletionRule } from '@/data/courseValidity'
import {
  addMonthsClamped,
  getExternalTraining,
  saveCourse,
  recordTrainingName,
  useExternalTraining,
  type DurationUnit,
  type ExternalTrainingState,
} from '@/data/externalTraining'

/* DES-364: CPD hours on courses and a learner CPD record.

   Hours are fixed when earned. A 5Mins completion keeps the hours that were set on
   its completion date (courseValidity `cpdHistory`). An external record stores its
   hours when it is saved (externalTraining `stampCpdHours`). Turning CPD on does
   not back-fill; turning it off keeps earned hours. */

/* ── Hours ── */

export const CPD_STEP = 0.25
export const CPD_MIN = 0

/** A valid CPD hours value: any number more than 0 (0.31 is fine). The − / + buttons
    still move in quarter hours (CPD_STEP); typed values are not snapped (Bruno, 2026-12-15). */
export const isValidCpdHours = (n: number | null | undefined): n is number =>
  n != null && Number.isFinite(n) && n > CPD_MIN

/** The filled-in CPD hours for a duration: the nearest quarter hour. Null when the
    duration is in days (the admin enters the hours) or rounds to 0. */
export function cpdHoursFromDuration(value: number, unit: DurationUnit): number | null {
  if (unit === 'days') return null
  const minutes = unit === 'hours' ? value * 60 : value
  const hours = Math.round(minutes / 15) / 4
  return hours > 0 ? hours : null
}

/** "0.25", "1.5", "2" (no trailing zeros). */
export const formatCpdHours = (n: number) => String(Number(n.toFixed(2)))

/** "1 CPD hour" / "1.5 CPD hours". */
export const cpdHoursLabel = (n: number) => `${formatCpdHours(n)} CPD hour${n === 1 ? '' : 's'}`

/** "0.25 CPD": the short label on course cards, without "hours" (Bruno, 2026-12-15). */
export const cpdCardLabel = (n: number) => `${formatCpdHours(n)} CPD`

/* ── CPD year ── */

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]
export const monthName = (month: number) => MONTHS[month - 1]
export const CPD_MONTHS = MONTHS.map((label, i) => ({ value: i + 1, label }))

export interface CpdYear {
  /** ISO day, first day of the CPD year. */
  start: string
  /** ISO day, last day of the CPD year. */
  end: string
}

/** The CPD year that holds `date`, for a year that starts on day 1 of `startMonth`
    (1 = January). `offset` -1 gives the previous CPD year. */
export function cpdYear(date: string, startMonth: number, offset = 0): CpdYear {
  const [y, m] = date.split('-').map(Number)
  const startYear = (m >= startMonth ? y : y - 1) + offset
  const start = `${startYear}-${String(startMonth).padStart(2, '0')}-01`
  const nextStart = addMonthsClamped(start, 12)
  const [ny, nm, nd] = nextStart.split('-').map(Number)
  const last = new Date(ny, nm - 1, nd - 1)
  const end = `${last.getFullYear()}-${String(last.getMonth() + 1).padStart(2, '0')}-${String(last.getDate()).padStart(2, '0')}`
  return { start, end }
}

export const inCpdYear = (date: string, year: CpdYear) => date >= year.start && date <= year.end

/* ── Tenant setting: the month the CPD year starts ── */

let startMonth = 1
const listeners = new Set<() => void>()
const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

export const getCpdStartMonth = () => startMonth
export function setCpdStartMonth(month: number) {
  startMonth = month
  listeners.forEach((l) => l())
}
export const useCpdStartMonth = () => useSyncExternalStore(subscribe, getCpdStartMonth)

/* ── Tenant setting: CPD hours target per learner (Bruno, 2026-12-15) ──
   Optional. Each save starts from the current CPD year; earlier years keep the
   target they had. A year takes the last entry that starts on or before it. */

export interface CpdTargetEntry {
  /** ISO day: the start of the CPD year the target applies from. */
  from: string
  /** Hours each learner should earn in a CPD year; null = no target. */
  hours: number | null
}

/* Demo seed: the previous CPD year had a 6-hour target, so its tab shows a result; the
   current year starts with no target (Bruno, 2026-12-15). */
let targets: CpdTargetEntry[] = [
  { from: '2025-01-01', hours: 4 },
  { from: '2026-01-01', hours: null },
]
const targetListeners = new Set<() => void>()
const subscribeTargets = (l: () => void) => {
  targetListeners.add(l)
  return () => {
    targetListeners.delete(l)
  }
}
const getTargets = () => targets

/** The target for a CPD year, or null when the year has none. */
export function cpdTargetFor(year: CpdYear, list: CpdTargetEntry[] = targets): number | null {
  let hours: number | null = null
  for (const t of list) if (t.from <= year.start) hours = t.hours
  return hours
}

/** Progress towards a target: met, hours left (0 when met) and percent (max 100). */
export function cpdTargetStatus(total: number, target: number) {
  const met = total >= target
  return { met, left: met ? 0 : Number((target - total).toFixed(2)), percent: Math.min(100, (total / target) * 100) }
}

/** Saves the target for the current CPD year (and later years). Null or 0 = no target. */
export function setCpdTarget(hours: number | null, year: CpdYear) {
  const value = hours != null && hours > 0 ? hours : null
  targets = [...targets.filter((t) => t.from < year.start), { from: year.start, hours: value }]
  targetListeners.forEach((l) => l())
}

/** The target for a CPD year, re-rendering when it changes. */
export function useCpdTarget(year: CpdYear): number | null {
  const list = useSyncExternalStore(subscribeTargets, getTargets)
  return cpdTargetFor(year, list)
}

/* ── Does the tenant use CPD? ── */

/** True when any course or approved course awards CPD, or any hours are stored. */
export function tenantUsesCpd(
  rules: Record<string, CourseCompletionRule>,
  training: ExternalTrainingState = getExternalTraining(),
): boolean {
  const ruleList = Object.values(rules)
  return (
    ruleList.some((r) => r.cpdHours != null || (r.cpdHistory ?? []).some((h) => h.hours != null)) ||
    training.courses.some((c) => c.cpdHours != null) ||
    training.records.some((r) => r.cpdHours != null)
  )
}

/** The same, re-rendering when a course rule or the approved list changes. */
export function useTenantUsesCpd(): boolean {
  const rules = useCourseRules()
  const training = useExternalTraining()
  return tenantUsesCpd(rules, training)
}

/* ── Tenant switch: Enable CPD hours (Bruno, 2026-12-14) ──
   The CPD tab shows for every tenant. A new tenant starts with CPD off; the demo
   tenant starts on because its courses already award CPD. On asks the admin: "All
   courses" gives every course CPD hours from its duration; "Choose per course"
   changes no course. Off removes the hours from every course and approved course.
   Earned hours never change (each completion keeps its stamped hours). */

let cpdEnabled: boolean | null = null
const enabledListeners = new Set<() => void>()
const subscribeEnabled = (l: () => void) => {
  enabledListeners.add(l)
  return () => {
    enabledListeners.delete(l)
  }
}
export function getCpdEnabled(): boolean {
  if (cpdEnabled == null) {
    const training = getExternalTraining()
    cpdEnabled =
      Object.values(getAllCourseRules()).some((r) => r.cpdHours != null) ||
      training.courses.some((c) => c.cpdHours != null)
  }
  return cpdEnabled
}
export const useCpdEnabled = () => useSyncExternalStore(subscribeEnabled, getCpdEnabled)

/** Turns CPD on or off for the tenant and saves at once. `courses` are the 5Mins
    courses to give hours when it goes on for all courses. Returns how many courses changed. */
export function setCpdEnabled(
  on: boolean,
  courses: CourseDuration[],
  today?: string,
  scope: 'all' | 'per-course' = 'all',
): number {
  const rules = getAllCourseRules()
  const training = getExternalTraining()
  let changed = 0
  if (on && scope === 'all') {
    changed += awardCpdOnAllCourses(courses, rules, today).set
    for (const c of training.courses) {
      if (c.archived || c.cpdHours != null) continue
      const hours = cpdHoursFromDuration(c.duration.value, c.duration.unit)
      if (hours == null) continue
      saveCourse({ ...c, cpdHours: hours })
      changed++
    }
  } else if (!on) {
    for (const [title, rule] of Object.entries(rules)) {
      if (rule.cpdHours == null) continue
      setCourseRule(title, { cpdHours: null }, today)
      changed++
    }
    for (const c of training.courses) {
      if (c.cpdHours == null) continue
      saveCourse({ ...c, cpdHours: null })
      changed++
    }
  }
  cpdEnabled = on
  enabledListeners.forEach((l) => l())
  return changed
}

/* ── Award CPD on all courses ── */

export interface CourseDuration {
  title: string
  /** Null when the course has no duration. */
  durationMinutes: number | null
}

/** Used when the admin turns on Enable CPD hours and selects "Award on All Courses".
    A course that already awards CPD keeps its hours. A course with a duration gets
    hours from it. A course with no duration (or one that rounds to 0) stays off and
    is counted in `needHours`. Hours apply to completions from today (no back-fill). */
export function awardCpdOnAllCourses(
  courses: CourseDuration[],
  rules: Record<string, CourseCompletionRule>,
  today?: string,
): { set: number; needHours: number } {
  let set = 0
  let needHours = 0
  for (const c of courses) {
    if (rules[c.title]?.cpdHours != null) continue
    const hours = c.durationMinutes ? cpdHoursFromDuration(c.durationMinutes, 'minutes') : null
    if (hours == null) {
      needHours++
      continue
    }
    setCourseRule(c.title, { cpdHours: hours }, today)
    set++
  }
  return { set, needHours }
}

/* ── The learner CPD record ── */

export interface CourseCompletionInput {
  course: string
  completionDate: string | null
  /** False for a completion below the pass score. */
  passed?: boolean
}

export interface CpdItem {
  id: string
  name: string
  type: 'Course' | 'External training'
  completionDate: string
  hours: number
}

/** Every course completion and Passed external record of one learner that earned
    CPD hours in the CPD year, newest first. */
export function cpdItems(
  personId: string,
  year: CpdYear,
  completions: CourseCompletionInput[],
  training: ExternalTrainingState = getExternalTraining(),
): CpdItem[] {
  const items: CpdItem[] = []
  completions.forEach((c, i) => {
    const hours = earnedCpdHours(c.course, c.completionDate, c.passed !== false)
    if (hours != null && c.completionDate && inCpdYear(c.completionDate, year)) {
      items.push({ id: `course-${i}`, name: c.course, type: 'Course', completionDate: c.completionDate, hours })
    }
  })
  for (const r of training.records) {
    if (r.personId !== personId || r.result !== 'Passed' || r.cpdHours == null) continue
    if (!inCpdYear(r.completionDate, year)) continue
    items.push({ id: r.id, name: recordTrainingName(r), type: 'External training', completionDate: r.completionDate, hours: r.cpdHours })
  }
  return items.sort((a, b) => b.completionDate.localeCompare(a.completionDate))
}

export const cpdTotal = (items: CpdItem[]) => items.reduce((sum, i) => sum + i.hours, 0)

/* ── Course page ── */

/** The demo completion date of a completed program course (the mock has none). */
export const DEMO_COMPLETION_DATE = '2026-03-02'

export type CourseCpdLine =
  | { kind: 'earn'; hours: number }
  | { kind: 'earned'; hours: number }

/** The course page CPD line, only while Award CPD is on. Not complete: "1.5 CPD
    hours". Passed: the stored hours, also "1.5 CPD hours". Below the pass score: the
    hours the course awards now. A pass before CPD was on shows nothing. */
export function courseCpdLine(
  rule: CourseCompletionRule,
  course: string,
  status: string | undefined,
  completionDate = DEMO_COMPLETION_DATE,
): CourseCpdLine | null {
  if (status === 'completed') {
    const hours = earnedCpdHours(course, completionDate)
    return hours != null ? { kind: 'earned', hours } : null
  }
  if (rule.cpdHours == null) return null
  return { kind: 'earn', hours: rule.cpdHours }
}

// One CPD line, no "earned" or "pass to earn" states (Bruno, 2026-12-15, "keep things simple").
export const courseCpdText = (line: CourseCpdLine) => cpdHoursLabel(line.hours)

/* ── CPD record PDF (DES-364 phase 8) ──
   The final layout waits on Figma (PRD blocker 3). This stand-in is a real one-page
   A4 PDF with the same rows, total and dates as the screen, plus the generated date
   and the "what counts" line. */

export const CPD_WHAT_COUNTS =
  'You earn CPD hours when you pass a course or external training. Your organisation sets the hours.'

export const cpdRecordFileName = (year: CpdYear) => `CPD_record_${year.start}_to_${year.end}.pdf`

const pdfText = (t: string) => t.replace(/[\\()]/g, (c) => `\\${c}`).replace(/[^\x20-\x7e]/g, '-')

export function cpdRecordPdf(opts: {
  learnerName: string
  learnerEmail: string
  year: CpdYear
  items: CpdItem[]
  formatDay: (iso: string) => string
  generatedOn: string
  /** The target that applies to this CPD year; null = no target. */
  target?: number | null
  /** The CPD year is not over yet, so an unmet target shows the hours left. */
  current?: boolean
}): Blob {
  const { learnerName, learnerEmail, year, items, formatDay, generatedOn, target = null, current = false } = opts
  const lines: { x: number; y: number; size: number; text: string; bold?: boolean }[] = []
  let y = 790
  const add = (text: string, size = 10, bold = false, x = 56) => {
    lines.push({ x, y, size, text, bold })
  }
  add('CPD record', 18, true); y -= 28
  add(learnerName, 11, true); y -= 15
  add(learnerEmail); y -= 22
  add(`CPD year: ${formatDay(year.start)} to ${formatDay(year.end)}`); y -= 15
  add(`Total: ${cpdHoursLabel(cpdTotal(items))}`, 11, true); y -= 15
  if (target != null) {
    const s = cpdTargetStatus(cpdTotal(items), target)
    const result = s.met ? 'Target achieved' : current ? `${cpdHoursLabel(s.left)} left` : 'Target not achieved'
    add(`Target: ${cpdHoursLabel(target)}. ${result}.`); y -= 15
  }
  y -= 13
  add('Name', 10, true); add('Type', 10, true, 300); add('Completion date', 10, true, 410); add('CPD hours', 10, true, 500); y -= 16
  for (const i of items) {
    add(i.name.length > 48 ? `${i.name.slice(0, 47)}...` : i.name)
    add(i.type, 10, false, 300); add(formatDay(i.completionDate), 10, false, 410); add(formatCpdHours(i.hours), 10, false, 500)
    y -= 16
  }
  y -= 16
  add(CPD_WHAT_COUNTS, 9); y -= 14
  add(`Generated on ${formatDay(generatedOn)}`, 9)

  const content = lines
    .map((l) => `BT /${l.bold ? 'F2' : 'F1'} ${l.size} Tf ${l.x} ${l.y} Td (${pdfText(l.text)}) Tj ET`)
    .join('\n')
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>',
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
  ]
  let pdf = '%PDF-1.4\n'
  const offsets: number[] = []
  objects.forEach((o, i) => {
    offsets.push(pdf.length)
    pdf += `${i + 1} 0 obj\n${o}\nendobj\n`
  })
  const xref = pdf.length
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
  pdf += offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`
  return new Blob([pdf], { type: 'application/pdf' })
}

export function saveBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  a.click()
  URL.revokeObjectURL(url)
}

/** Learners with a live enrolment (not started, in progress or overdue) on a course
    that awards CPD hours. If CPD is turned off, they do not earn hours when they
    complete, so the CPD settings card warns with this count before the switch. */
export function learnersOnCpdCourses(rules: Record<string, CourseCompletionRule> = getAllCourseRules()): number {
  const courses = Object.entries(rules)
    .filter(([, r]) => r.cpdHours != null)
    .map(([title]) => title)
  if (courses.length === 0) return 0
  return PEOPLE.filter((p) => courses.some((c) => isActivelyEnrolled(p, c))).length
}
