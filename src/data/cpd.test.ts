import { beforeEach, describe, expect, it } from 'vitest'
import { earnedCpdHours, getCourseRule, setCourseRule } from './courseValidity'
import {
  awardCpdOnAllCourses,
  getCpdEnabled,
  learnersOnCpdCourses,
  setCpdEnabled,
  setCpdTarget,
  cpdHoursFromDuration,
  cpdHoursLabel,
  cpdItems,
  cpdTargetFor,
  cpdTotal,
  cpdYear, cpdYearOn, withCpdStartMonth,
  formatCpdHours,
  isValidCpdHours,
  tenantUsesCpd,
} from './cpd'
import {
  getExternalTraining,
  resetExternalTraining,
  saveCourse,
  saveRecord,
  courseById,
  type ExternalRecord,
} from './externalTraining'

const record = (id: string, courseId: string, completionDate: string, result: ExternalRecord['result'] = 'Passed'): ExternalRecord => ({
  id, personId: 'x', courseId, providerId: 'p1', completionDate, retrainingDueDate: null,
  result, score: null, certificate: null, source: 'manual',
})

beforeEach(() => resetExternalTraining())

describe('filled-in CPD hours', () => {
  it('rounds the duration to the nearest quarter hour', () => {
    expect(cpdHoursFromDuration(7, 'minutes')).toBeNull()
    expect(cpdHoursFromDuration(8, 'minutes')).toBe(0.25)
    expect(cpdHoursFromDuration(20, 'minutes')).toBe(0.25)
    expect(cpdHoursFromDuration(45, 'minutes')).toBe(0.75)
    expect(cpdHoursFromDuration(90, 'minutes')).toBe(1.5)
    expect(cpdHoursFromDuration(6, 'hours')).toBe(6)
  })

  it('leaves the field empty for a duration in days', () => {
    expect(cpdHoursFromDuration(3, 'days')).toBeNull()
  })
})

describe('hours format and validity', () => {
  it('shows no trailing zeros', () => {
    expect(formatCpdHours(0.25)).toBe('0.25')
    expect(formatCpdHours(1.5)).toBe('1.5')
    expect(formatCpdHours(2)).toBe('2')
    expect(cpdHoursLabel(1)).toBe('1 CPD hour')
    expect(cpdHoursLabel(1.5)).toBe('1.5 CPD hours')
  })

  it('accepts any number more than 0', () => {
    expect(isValidCpdHours(0.25)).toBe(true)
    expect(isValidCpdHours(1.5)).toBe(true)
    expect(isValidCpdHours(0.31)).toBe(true)
    expect(isValidCpdHours(0)).toBe(false)
    expect(isValidCpdHours(-1)).toBe(false)
    expect(isValidCpdHours(null)).toBe(false)
  })
})

describe('5Mins course completions', () => {
  it('does not back-fill completions before CPD was turned on', () => {
    setCourseRule('CPD test A', { cpdHours: 1 }, '2026-06-01')
    expect(earnedCpdHours('CPD test A', '2026-05-31')).toBeNull()
    expect(earnedCpdHours('CPD test A', '2026-06-01')).toBe(1)
  })

  it('keeps earned hours after a change; the change applies to new completions', () => {
    setCourseRule('CPD test B', { cpdHours: 1 }, '2026-01-01')
    setCourseRule('CPD test B', { cpdHours: 2 }, '2026-07-01')
    expect(earnedCpdHours('CPD test B', '2026-03-01')).toBe(1)
    expect(earnedCpdHours('CPD test B', '2026-08-01')).toBe(2)
  })

  it('keeps earned hours when CPD is turned off', () => {
    setCourseRule('CPD test C', { cpdHours: 1 }, '2026-01-01')
    setCourseRule('CPD test C', { cpdHours: null }, '2026-07-01')
    expect(getCourseRule('CPD test C').cpdHours).toBeNull()
    expect(earnedCpdHours('CPD test C', '2026-03-01')).toBe(1)
    expect(earnedCpdHours('CPD test C', '2026-08-01')).toBeNull()
  })

  it('gives no hours below the pass score', () => {
    setCourseRule('CPD test D', { cpdHours: 1 }, '2026-01-01')
    expect(earnedCpdHours('CPD test D', '2026-03-01', false)).toBeNull()
  })
})

describe('external training records', () => {
  it('stores the course hours on a new Passed record, also with an old completion date', () => {
    saveRecord(record('n1', 'c2', '2020-01-01'))
    expect(getExternalTraining().records.find((r) => r.id === 'n1')?.cpdHours).toBe(6)
  })

  it('gives a Not Passed record no hours', () => {
    saveRecord(record('n2', 'c2', '2026-01-01', 'Not Passed'))
    expect(getExternalTraining().records.find((r) => r.id === 'n2')?.cpdHours).toBeNull()
  })

  it('keeps stored hours after the course hours change', () => {
    saveRecord(record('n3', 'c2', '2026-01-01'))
    saveCourse({ ...courseById('c2')!, cpdHours: 8 })
    saveRecord({ ...record('n3', 'c2', '2026-01-01'), score: 90 })
    expect(getExternalTraining().records.find((r) => r.id === 'n3')?.cpdHours).toBe(6)
  })

  it('takes the current hours when Not Passed changes to Passed', () => {
    saveRecord(record('n4', 'c3', '2026-01-01', 'Not Passed'))
    saveRecord(record('n4', 'c3', '2026-01-01', 'Passed'))
    expect(getExternalTraining().records.find((r) => r.id === 'n4')?.cpdHours).toBe(4)
  })

  it('does not give hours to records of a course without CPD', () => {
    saveRecord(record('n5', 'c9', '2026-01-01'))
    expect(getExternalTraining().records.find((r) => r.id === 'n5')?.cpdHours).toBeNull()
  })
})

describe('CPD year', () => {
  it('runs January to December by default', () => {
    expect(cpdYear('2026-12-11', 1)).toEqual({ start: '2026-01-01', end: '2026-12-31' })
    expect(cpdYear('2026-12-11', 1, -1)).toEqual({ start: '2025-01-01', end: '2025-12-31' })
  })

  it('runs November to October for an SRA start', () => {
    expect(cpdYear('2026-10-31', 11)).toEqual({ start: '2025-11-01', end: '2026-10-31' })
    expect(cpdYear('2026-11-01', 11)).toEqual({ start: '2026-11-01', end: '2027-10-31' })
  })

  it('keeps the current year until a new start month comes round', () => {
    const list = withCpdStartMonth([{ from: '0001-01-01', month: 1 }], 4, '2026-12-16')
    expect(list[1]).toEqual({ from: '2027-04-01', month: 4 })
    expect(cpdYearOn('2026-12-16', list)).toEqual({ start: '2026-01-01', end: '2027-03-31' })
    expect(cpdYearOn('2027-02-10', list)).toEqual({ start: '2026-01-01', end: '2027-03-31' })
    expect(cpdYearOn('2026-12-16', list, -1)).toEqual({ start: '2025-01-01', end: '2025-12-31' })
    expect(cpdYearOn('2027-04-01', list)).toEqual({ start: '2027-04-01', end: '2028-03-31' })
    expect(cpdYearOn('2027-04-01', list, -1)).toEqual({ start: '2026-01-01', end: '2027-03-31' })
  })

  it('never makes a CPD year shorter than 12 months', () => {
    const list = withCpdStartMonth([{ from: '0001-01-01', month: 1 }], 6, '2026-03-10')
    expect(list[1].from).toBe('2027-06-01')
    expect(cpdYearOn('2026-03-10', list)).toEqual({ start: '2026-01-01', end: '2027-05-31' })
  })

  it('removes a change that has not started when the admin picks the current month again', () => {
    const list = withCpdStartMonth([{ from: '0001-01-01', month: 1 }], 4, '2026-12-16')
    expect(withCpdStartMonth(list, 1, '2026-12-17')).toEqual([{ from: '0001-01-01', month: 1 }])
  })

  it('ends on Feb 29 in a leap year for a March start', () => {
    expect(cpdYear('2027-06-01', 3)).toEqual({ start: '2027-03-01', end: '2028-02-29' })
  })
})

describe('learner CPD record', () => {
  it('lists courses and external training of the CPD year, newest first', () => {
    const year = cpdYear('2026-12-11', 1)
    const items = cpdItems('1', year, [
      { course: 'Anti Money Laundering and Terrorist Financing', completionDate: '2026-02-02' },
      { course: 'Compliance Strategies for Financial Institutions', completionDate: '2026-04-01' },
    ])
    expect(items.map((i) => i.name)).toEqual(['First Aid at Work', 'Anti Money Laundering and Terrorist Financing'])
    expect(cpdTotal(items)).toBe(19.5)
  })

  it('knows when the tenant uses CPD', () => {
    expect(tenantUsesCpd({}, { providers: [], courses: [], records: [] })).toBe(false)
    expect(tenantUsesCpd({ a: { validityMonths: null, certificate: false, cpdHours: 1 } }, { providers: [], courses: [], records: [] })).toBe(true)
  })
})

describe('award CPD on all courses', () => {
  it('fills in hours from the duration, keeps set hours and counts courses with no duration', () => {
    const rules = { 'Set Course': { validityMonths: null, certificate: false, cpdHours: 2 } }
    setCourseRule('Set Course', { cpdHours: 2 }, '2026-01-01')
    const result = awardCpdOnAllCourses(
      [
        { title: 'Set Course', durationMinutes: 20 },
        { title: 'Ninety Minute Course', durationMinutes: 90 },
        { title: 'No Duration Course', durationMinutes: null },
        { title: 'Five Minute Course', durationMinutes: 5 },
      ],
      rules,
      '2026-12-14',
    )
    expect(result).toEqual({ set: 1, needHours: 2 })
    expect(getCourseRule('Set Course').cpdHours).toBe(2)
    expect(getCourseRule('Ninety Minute Course').cpdHours).toBe(1.5)
    expect(getCourseRule('No Duration Course').cpdHours ?? null).toBeNull()
    // No back-fill: a completion before today earns nothing.
    expect(earnedCpdHours('Ninety Minute Course', '2026-12-01')).toBeNull()
    expect(earnedCpdHours('Ninety Minute Course', '2026-12-14')).toBe(1.5)
  })
})

describe('tenant CPD switch', () => {
  it('off removes hours from every course and approved course; on gives them back from the duration', () => {
    expect(getCpdEnabled()).toBe(true) // the demo tenant already awards CPD
    setCpdEnabled(false, [], '2026-12-14')
    expect(getCpdEnabled()).toBe(false)
    expect(getCourseRule('Anti-Money Laundering').cpdHours ?? null).toBeNull()
    expect(getExternalTraining().courses.every((c) => c.cpdHours == null)).toBe(true)
    // Earned hours stay: a completion before today keeps its stamped hours.
    expect(earnedCpdHours('Anti-Money Laundering', '2026-03-01')).toBe(1)

    setCpdEnabled(true, [{ title: 'Anti-Money Laundering', durationMinutes: 20 }], '2026-12-15')
    expect(getCpdEnabled()).toBe(true)
    expect(getCourseRule('Anti-Money Laundering').cpdHours).toBe(0.25)
    expect(courseById('c2')?.cpdHours).toBe(6) // 6 hours
    expect(courseById('c1')?.cpdHours ?? null).toBeNull() // 3 days: the admin enters the hours
  })
})

describe('learners on CPD courses', () => {
  it('counts each learner with a live enrolment on a CPD course once, and none without CPD courses', () => {
    expect(learnersOnCpdCourses({})).toBe(0)
    const none = { validityMonths: null, certificate: false, cpdHours: null }
    expect(learnersOnCpdCourses({ 'Fire Safety': none })).toBe(0)
    const one = learnersOnCpdCourses({ 'Fire Safety': { ...none, cpdHours: 1 } })
    const two = learnersOnCpdCourses({ 'Fire Safety': { ...none, cpdHours: 1 }, 'Food Hygiene': { ...none, cpdHours: 2 } })
    expect(one).toBeGreaterThan(0)
    expect(two).toBeGreaterThanOrEqual(one)
  })
})

describe('CPD hours target', () => {
  it('applies from the current CPD year; earlier years keep their target', () => {
    const y2025 = cpdYear('2025-06-01', 1)
    const y2026 = cpdYear('2026-06-01', 1)
    const y2027 = cpdYear('2027-06-01', 1)
    setCpdTarget(10, y2025)
    setCpdTarget(20, y2026)
    expect(cpdTargetFor(y2025)).toBe(10)
    expect(cpdTargetFor(y2026)).toBe(20)
    expect(cpdTargetFor(y2027)).toBe(20)
    setCpdTarget(null, y2026)
    expect(cpdTargetFor(y2025)).toBe(10)
    expect(cpdTargetFor(y2026)).toBeNull()
    setCpdTarget(0, y2026)
    expect(cpdTargetFor(y2026)).toBeNull()
  })
})
