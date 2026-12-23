import { describe, expect, it } from 'vitest'
import { groupLine, impactFor, notifiedLine, savedToast } from './passScoreImpact'

describe('passScoreImpact totals', () => {
  it('a higher Pass Score: reset, fail and lost completion, in order of severity', () => {
    const impact = impactFor(80, 90, 'auto', true)
    expect(impact.groups).toEqual([
      { group: 'reset', count: 2 },
      { group: 'failed', count: 3 },
      { group: 'lostCompletion', count: 14 },
    ])
    // The list adds the one date-change row; that row is not notified (AC17).
    expect(impact.listCount).toBe(20)
    expect(impact.notifiedCount).toBe(19)
  })

  it('Auto-reset off: no reset line; the same learners fail', () => {
    const impact = impactFor(80, 90, 'auto', false)
    expect(impact.groups).toEqual([
      { group: 'failed', count: 5 },
      { group: 'lostCompletion', count: 14 },
    ])
    expect(impact.notifiedCount).toBe(19)
  })

  it('a lower Pass Score: lost completion and pass; pass is notified (D6)', () => {
    const impact = impactFor(80, 70, 'auto', true)
    expect(impact.groups.map((g) => g.group)).toEqual(['lostCompletion', 'passed'])
    expect(impact.notifiedCount).toBe(18)
    expect(impact.listCount).toBe(19)
  })

  it('turning Pass Score on counts as stricter, turning it off as more lenient (AC15)', () => {
    expect(impactFor(null, 80, 'auto', true).groups[0].group).toBe('reset')
    expect(impactFor(80, null, 'auto', true).groups.map((g) => g.group)).toContain('passed')
  })

  it('the group counts add up to the notified count', () => {
    for (const scenario of ['auto', 'one', 'passed', 'nobody'] as const) {
      const impact = impactFor(80, 90, scenario, true)
      expect(impact.groups.reduce((sum, g) => sum + g.count, 0)).toBe(impact.notifiedCount)
    }
  })

  it('nobody affected has no groups (AC7)', () => {
    const impact = impactFor(80, 90, 'nobody', true)
    expect(impact.groups).toEqual([])
    expect(impact.notifiedCount).toBe(0)
  })

  it('each learner shows once', () => {
    const names = impactFor(80, 90, 'auto', true).rows.map((r) => r.name)
    expect(new Set(names).size).toBe(names.length)
  })

  it('a course with no certificate leaves the certificate out', () => {
    expect(groupLine('reset', 2, false)).toBe('2 learners will fail, and their progress will reset to 0%')
    expect(groupLine('failed', 3, false)).toBe('3 learners will fail')
    expect(groupLine('lostCompletion', 14, false)).toBe('14 learners will lose their completion')
    expect(groupLine('passed', 4, false)).toBe('4 learners will pass')
  })

  it('copy has singular forms', () => {
    expect(groupLine('lostCompletion', 1, true)).toBe('1 learner will lose their completion and certificate')
    expect(notifiedLine(1)).toBe('We will notify 1 learner after update.')
    expect(savedToast(0)).toBe('Pass Score updated')
    expect(savedToast(23)).toBe('Pass Score updated. We notified 23 learners.')
  })
})
