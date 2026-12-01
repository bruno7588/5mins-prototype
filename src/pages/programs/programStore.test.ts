import { beforeEach, describe, expect, it } from 'vitest'
import {
  duplicateProgram,
  enrolFiveMinsProgram,
  getAdminProgramRows,
  getFiveMinsPrograms,
  getStoredProgramById,
  removeFiveMinsProgram,
  removeStepFromDraft,
} from './programStore'
import { FIVE_MINS_PROGRAMS } from './fiveMinsPrograms'

describe('5Mins programs (DES-374)', () => {
  beforeEach(() => localStorage.clear())

  it('every step of a seeded program belongs to exactly one outcome', () => {
    for (const p of FIVE_MINS_PROGRAMS) {
      const mapped = (p.outcomes ?? []).flatMap((o) => o.stepIds)
      expect(mapped.slice().sort()).toEqual(p.steps.map((s) => s.id).sort())
      expect(new Set(mapped).size).toBe(mapped.length)
      expect(p.outcomes!.length).toBeGreaterThanOrEqual(3)
      expect(p.outcomes!.length).toBeLessThanOrEqual(5)
    }
  })

  it('lists the catalogue newest first', () => {
    const dates = getFiveMinsPrograms().map((p) => p.addedAt!)
    expect(dates).toEqual(dates.slice().sort().reverse())
  })

  it('a duplicate keeps every step in order, activities included, and is tenant-owned', () => {
    const src = FIVE_MINS_PROGRAMS[0]
    const copy = getStoredProgramById(duplicateProgram(src.id))!
    expect(copy.source).toBe('tenant')
    expect(copy.status).toBe('draft')
    expect(copy.title).toBe(`${src.title} (Copy)`)
    expect(copy.steps.map((s) => [s.type, s.title])).toEqual(src.steps.map((s) => [s.type, s.title]))
    expect(copy.steps.some((s) => s.type === 'activity')).toBe(true)
    expect(copy.certificate).toEqual(src.certificate)
  })

  it('removing a step drops it from its outcome', () => {
    const src = FIVE_MINS_PROGRAMS[0]
    const removed = src.steps[0].id
    const next = removeStepFromDraft(src, removed)
    expect(next.steps.some((s) => s.id === removed)).toBe(false)
    expect(next.outcomes!.flatMap((o) => o.stepIds)).not.toContain(removed)
  })

  it('enrolling twice keeps one row in Your Programs; removing takes it out', () => {
    const id = FIVE_MINS_PROGRAMS[0].id
    expect(getAdminProgramRows().some((r) => r.id === id)).toBe(false)
    enrolFiveMinsProgram(id, '2026-12-01T00:00:00.000Z', 10)
    enrolFiveMinsProgram(id, '2027-01-01T00:00:00.000Z', 5)
    const rows = getAdminProgramRows().filter((r) => r.id === id)
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ source: '5mins', learnerCount: 15, startsAt: '2026-12-01T00:00:00.000Z' })
    removeFiveMinsProgram(id)
    expect(getAdminProgramRows().some((r) => r.id === id)).toBe(false)
    expect(getFiveMinsPrograms().some((p) => p.id === id)).toBe(true)
  })
})
