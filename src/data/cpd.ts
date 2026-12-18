import { useSyncExternalStore } from 'react'
import { isActivelyEnrolled } from '@/data/enrolments'
import { PEOPLE } from '@/data/people'
import { earnedCpdHours, getAllCourseRules, setCourseRule, useCourseRules, type CourseCompletionRule } from '@/data/courseValidity'
import {
  addMonthsClamped,
  getExternalTraining,
  saveCourse,
  recordTrainingName,
  todayIso,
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

/* ── Tenant setting: the month the CPD year starts ──
   A new start month does not cut the current CPD year (Bruno, 2026-12-16). It takes
   effect the next time that month comes round after the current year has its 12 months.
   The current year runs until the day before, so one change-over year is longer than
   12 months and no CPD year is shorter. Hours stay in the year they were earned in. */

export interface CpdStartEntry {
  /** ISO day: the first day the month applies from. */
  from: string
  /** 1 = January. */
  month: number
}

const dayBefore = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number)
  const day = new Date(y, m - 1, d - 1)
  return `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`
}

/** The first day 1 of `month` on or after `iso`. */
const monthStartOnOrAfter = (iso: string, month: number) => {
  const year = Number(iso.slice(0, 4))
  const sameYear = `${year}-${String(month).padStart(2, '0')}-01`
  return sameYear >= iso ? sameYear : `${year + 1}-${String(month).padStart(2, '0')}-01`
}

/** The CPD year that holds `date`, for a list of start months. `offset` -1 gives the
    previous CPD year. The year before a new start month runs until that month starts. */
export function cpdYearOn(date: string, list: CpdStartEntry[], offset = 0): CpdYear {
  let i = 0
  list.forEach((e, k) => {
    if (e.from <= date) i = k
  })
  const next = list[i + 1]
  let year = cpdYear(date, list[i].month)
  if (next) {
    // The date is in the added months before the new start: it belongs to the year before.
    if (addMonthsClamped(year.start, 12) > next.from) year = cpdYear(dayBefore(year.start), list[i].month)
    if (next.from < addMonthsClamped(year.start, 24)) year = { start: year.start, end: dayBefore(next.from) }
  }
  return offset < 0 ? cpdYearOn(dayBefore(year.start), list, offset + 1) : year
}

/** The list after an admin picks `month` on `today`. The month of the current year again
    removes a change that has not started. */
export function withCpdStartMonth(list: CpdStartEntry[], month: number, today: string): CpdStartEntry[] {
  const kept = list.filter((e) => e.from <= today)
  if (kept[kept.length - 1].month === month) return kept
  const current = cpdYearOn(today, list)
  const earliest = addMonthsClamped(current.start, 12)
  return [...kept, { from: monthStartOnOrAfter(earliest > today ? earliest : today, month), month }]
}

let schedule: CpdStartEntry[] = [{ from: '0001-01-01', month: 1 }]
const listeners = new Set<() => void>()
const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

const getCpdSchedule = () => schedule
/** The month the admin picked last (it can start later). */
export const getCpdStartMonth = () => schedule[schedule.length - 1].month
export function setCpdStartMonth(month: number, today: string = todayIso()) {
  schedule = withCpdStartMonth(schedule, month, today)
  listeners.forEach((l) => l())
}
export const useCpdStartMonth = () => useSyncExternalStore(subscribe, getCpdStartMonth)
export const useCpdSchedule = () => useSyncExternalStore(subscribe, getCpdSchedule)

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
   An A4 PDF drawn by hand (no library): the learner, a summary panel with the same
   hours bar as the CPD hours card, the records table with a total row, and a footer.
   Long records continue on more pages. The type is Helvetica, a font each PDF reader
   has, so the file stays small (Bruno, 2026-12-16: "a better looking PDF"). */

export const CPD_WHAT_COUNTS =
  'You earn CPD hours when you complete a 5Mins course or an external training. Your organisation sets the hours.'

export const cpdRecordFileName = (year: CpdYear) => `CPD_record_${year.start}_to_${year.end}.pdf`

/* Helvetica and Helvetica-Bold glyph widths (1/1000 em) for the characters 32 to 126.
   The PDF needs them to align numbers to the right and to cut long names. */
const TEN = [556, 556, 556, 556, 556, 556, 556, 556, 556, 556]
const HELVETICA = [
  278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, ...TEN,
  278, 278, 584, 584, 584, 556, 1015,
  667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611,
  278, 278, 278, 469, 556, 333,
  556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500,
  334, 260, 334, 584,
]
const HELVETICA_BOLD = [
  278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, ...TEN,
  333, 333, 584, 584, 584, 611, 975,
  722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611,
  333, 278, 333, 584, 556, 333,
  556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500,
  389, 280, 389, 584,
]
/* Typographic characters that WinAnsi holds outside Latin-1. */
const WIN_ANSI: Record<string, number> = { '…': 0x85, '‘': 0x91, '’': 0x92, '“': 0x93, '”': 0x94, '–': 0x96, '—': 0x97 }

const pdfCharCode = (c: string) => {
  const code = c.charCodeAt(0)
  if ((code >= 32 && code <= 126) || (code >= 0xa0 && code <= 0xff)) return code
  return WIN_ANSI[c] ?? 63 // "?"
}
const pdfText = (t: string) =>
  [...t]
    .map((c) => {
      const code = pdfCharCode(c)
      if (code > 126) return `\\${code.toString(8)}`
      const ch = String.fromCharCode(code)
      return ch === '\\' || ch === '(' || ch === ')' ? `\\${ch}` : ch
    })
    .join('')
const pdfTextWidth = (t: string, size: number, bold = false) => {
  const table = bold ? HELVETICA_BOLD : HELVETICA
  let units = 0
  for (const c of t) {
    const code = pdfCharCode(c)
    units += code === 0x85 ? 1000 : (table[code - 32] ?? 556)
  }
  return (units / 1000) * size
}
/** Cuts the text with an ellipsis when it is wider than the column. */
const pdfFit = (t: string, max: number, size: number, bold = false) => {
  if (pdfTextWidth(t, size, bold) <= max) return t
  let cut = t
  while (cut.length > 1 && pdfTextWidth(`${cut.trimEnd()}…`, size, bold) > max) cut = cut.slice(0, -1)
  return `${cut.trimEnd()}…`
}

/* The light-mode tokens of tokens.css. A PDF cannot read CSS variables. */
const PDF_COLOUR = {
  text: '#20222A', // --text-primary (neutral-800)
  secondary: '#454C5E', // --text-secondary (neutral-500)
  tertiary: '#656B7C', // --text-tertiary (neutral-400)
  border: '#DFE1E6', // --border (neutral-100)
  panel: '#F9F9FA', // --page-background (neutral-25)
  courses: '#00AFC4', // --primary-600, the Courses segment
  external: '#EDA30D', // --text-selected (secondary-600), the External training segment
  success: '#11763D', // --text-success (success-600)
}
const pdfRgb = (hex: string) =>
  [1, 3, 5].map((i) => Number((parseInt(hex.slice(i, i + 2), 16) / 255).toFixed(3))).join(' ')
const pdfNum = (n: number) => String(Number(n.toFixed(2)))

export function cpdRecordPdf(opts: {
  learnerName: string
  learnerEmail: string
  year: CpdYear
  items: CpdItem[]
  formatDay: (iso: string) => string
  generatedOn: string
  /** The target that applies to this CPD year; null = no target. */
  target?: number | null
  /** The CPD year is not over yet, so an unmet target is not "not achieved". */
  current?: boolean
}): Blob {
  const { learnerName, learnerEmail, year, items, formatDay, generatedOn, target = null, current = false } = opts
  const C = PDF_COLOUR
  const PAGE_W = 595
  const MARGIN = 48
  const RIGHT = PAGE_W - MARGIN
  const WIDTH = RIGHT - MARGIN
  const ROW = 24
  const FOOT_LINE = 70

  let ops: string[] = []
  const text = (
    str: string,
    x: number,
    y: number,
    o: { size?: number; bold?: boolean; colour?: string; align?: 'left' | 'right' } = {},
  ) => {
    const { size = 10, bold = false, colour = C.text, align = 'left' } = o
    const w = pdfTextWidth(str, size, bold)
    const tx = align === 'right' ? x - w : x
    ops.push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${pdfRgb(colour)} rg ${pdfNum(tx)} ${pdfNum(y)} Td (${pdfText(str)}) Tj ET`)
    return w
  }
  const rule = (y: number, colour = C.border) =>
    ops.push(`0.5 w ${pdfRgb(colour)} RG ${MARGIN} ${pdfNum(y)} m ${RIGHT} ${pdfNum(y)} l S`)
  /** A filled rectangle with round corners; x and y are the bottom left corner. */
  const box = (x: number, y: number, w: number, h: number, r: number, colour: string) => {
    const k = r * 0.5523
    const n = pdfNum
    ops.push(
      [
        `${pdfRgb(colour)} rg`,
        `${n(x + r)} ${n(y)} m ${n(x + w - r)} ${n(y)} l`,
        `${n(x + w - r + k)} ${n(y)} ${n(x + w)} ${n(y + r - k)} ${n(x + w)} ${n(y + r)} c`,
        `${n(x + w)} ${n(y + h - r)} l`,
        `${n(x + w)} ${n(y + h - r + k)} ${n(x + w - r + k)} ${n(y + h)} ${n(x + w - r)} ${n(y + h)} c`,
        `${n(x + r)} ${n(y + h)} l`,
        `${n(x + r - k)} ${n(y + h)} ${n(x)} ${n(y + h - r + k)} ${n(x)} ${n(y + h - r)} c`,
        `${n(x)} ${n(y + r)} l`,
        `${n(x)} ${n(y + r - k)} ${n(x + r - k)} ${n(y)} ${n(x + r)} ${n(y)} c f`,
      ].join(' '),
    )
  }

  const total = cpdTotal(items)
  const byType = (type: CpdItem['type']) => cpdTotal(items.filter((i) => i.type === type))
  const split = [
    { label: 'Courses', hours: byType('Course'), colour: C.courses },
    { label: 'External training', hours: byType('External training'), colour: C.external },
  ]

  /* ── Page 1: title, learner, summary panel ── */
  text('CPD record', MARGIN, 772, { size: 22, bold: true })
  text(`Generated on ${formatDay(generatedOn)}`, RIGHT, 772, { size: 9, colour: C.tertiary, align: 'right' })
  text(learnerName, MARGIN, 748, { size: 12, bold: true })
  text(learnerEmail, MARGIN, 733, { colour: C.secondary })

  const PANEL_TOP = 713
  const PANEL_H = 112
  const PAD = 16
  const inL = MARGIN + PAD
  const inR = RIGHT - PAD
  box(MARGIN, PANEL_TOP - PANEL_H, WIDTH, PANEL_H, 8, C.panel)
  text('CPD hours', inL, PANEL_TOP - 26, { size: 11, bold: true })
  text(`${formatDay(year.start)} to ${formatDay(year.end)}`, inR, PANEL_TOP - 26, { size: 9, colour: C.secondary, align: 'right' })
  const numW = text(formatCpdHours(total), inL, PANEL_TOP - 58, { size: 26, bold: true })
  // A closed year shows its target in the target line only, as the card does.
  if (target != null && current) text(`of ${formatCpdHours(target)}`, inL + numW + 6, PANEL_TOP - 58, { size: 11, colour: C.secondary })

  /* The bar, with the rules of the card: the target (or the total, without a target)
     is the full width; one segment for each type that has hours. */
  const BAR_W = inR - inL
  const barY = PANEL_TOP - 78
  const scale = target == null ? total : Math.max(target, total)
  const filled = split.filter((s) => s.hours > 0)
  // The track shows only the hours left to the target, never behind the segments (Bruno, 2026-12-16).
  let x = inL
  if (scale > 0 && filled.length) {
    const gaps = 2 * (filled.length - 1)
    const span = BAR_W * (total / scale) - gaps
    for (const s of filled) {
      const w = Math.max(4, (s.hours / total) * span)
      box(x, barY, w, 8, Math.min(4, w / 2), s.colour)
      x += w + 2
    }
  }
  if (inR - x >= 4) box(x, barY, inR - x, 8, 4, C.border)
  const legendY = PANEL_TOP - 98
  let lx = inL
  for (const s of split) {
    box(lx, legendY, 7, 7, 3.5, s.colour)
    lx += 12
    lx += text(s.label, lx, legendY, { colour: C.tertiary }) + 4
    lx += text(formatCpdHours(s.hours), lx, legendY, { bold: true }) + 20
  }
  if (target != null) {
    const s = cpdTargetStatus(total, target)
    // A closed year that missed the target: "Target not met: 2.5 of 8 CPD hours".
    const missed = !s.met && !current
    // A met target reads "Target", as on the card; the green colour shows it (Bruno, 2026-12-16).
    const label = missed ? 'Target not met:' : 'Target'
    const value = missed ? `${formatCpdHours(total)} of ${cpdHoursLabel(target)}` : cpdHoursLabel(target)
    const valueW = pdfTextWidth(value, 10, true)
    text(value, inR, legendY, { bold: true, colour: s.met ? C.success : C.text, align: 'right' })
    text(label, inR - valueW - 4, legendY, { colour: s.met ? C.success : C.tertiary, align: 'right' })
  }

  /* ── Records table, on as many pages as it needs ── */
  const COL_TYPE = 322
  const COL_DATE = 422
  const NAME_W = COL_TYPE - MARGIN - 12
  const tableHead = (y: number) => {
    text('Name', MARGIN, y, { size: 9, colour: C.tertiary })
    text('Type', COL_TYPE, y, { size: 9, colour: C.tertiary })
    text('Completion date', COL_DATE, y, { size: 9, colour: C.tertiary })
    text('CPD hours', RIGHT, y, { size: 9, colour: C.tertiary, align: 'right' })
    rule(y - 8)
    return y - 8
  }
  type Row = { item: CpdItem } | { total: true }
  const rows: Row[] = [...items.map((item) => ({ item })), { total: true }]
  const pages: string[][] = []
  let top = tableHead(PANEL_TOP - PANEL_H - 34)
  for (const row of rows) {
    if (top - ROW < FOOT_LINE + 12) {
      pages.push(ops)
      ops = []
      const w = text('CPD record', MARGIN, 784, { bold: true })
      text(learnerName, MARGIN + w + 8, 784, { colour: C.secondary })
      top = tableHead(760)
    }
    const base = top - 16
    if ('item' in row) {
      const i = row.item
      text(pdfFit(i.name, NAME_W, 10), MARGIN, base)
      text(i.type, COL_TYPE, base, { colour: C.secondary })
      text(formatDay(i.completionDate), COL_DATE, base, { colour: C.secondary })
      text(formatCpdHours(i.hours), RIGHT, base, { align: 'right' })
      rule(top - ROW)
    } else {
      text('Total', MARGIN, base, { bold: true })
      text(cpdHoursLabel(total), RIGHT, base, { bold: true, align: 'right' })
    }
    top -= ROW
  }
  pages.push(ops)

  /* ── Footer on each page ── */
  pages.forEach((page, n) => {
    ops = page
    rule(FOOT_LINE)
    text(CPD_WHAT_COUNTS, MARGIN, FOOT_LINE - 16, { size: 8, colour: C.tertiary })
    text(`Page ${n + 1} of ${pages.length}`, RIGHT, FOOT_LINE - 16, { size: 8, colour: C.tertiary, align: 'right' })
  })

  const font = (name: string) => `<< /Type /Font /Subtype /Type1 /BaseFont /${name} /Encoding /WinAnsiEncoding >>`
  const kids = pages.map((_, n) => `${6 + n * 2} 0 R`).join(' ')
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    `<< /Type /Pages /Kids [${kids}] /Count ${pages.length} >>`,
    font('Helvetica'),
    font('Helvetica-Bold'),
    `<< /Title (${pdfText(`CPD record, ${learnerName}`)}) >>`,
  ]
  pages.forEach((page, n) => {
    const content = page.join('\n')
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${7 + n * 2} 0 R >>`,
      `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    )
  })
  let pdf = '%PDF-1.4\n'
  const offsets: number[] = []
  objects.forEach((o, i) => {
    offsets.push(pdf.length)
    pdf += `${i + 1} 0 obj\n${o}\nendobj\n`
  })
  const xref = pdf.length
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
  pdf += offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${xref}\n%%EOF`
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
