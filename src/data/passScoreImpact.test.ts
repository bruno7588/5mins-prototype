import { describe, expect, it } from 'vitest'
import { groupLine, impactFor, notifiedLine, savedToast } from './passScoreImpact'

describe('passScoreImpact totals', () => {
  it('a higher Pass Score: reset, fail and lost completion, in order of severity', () => {
    const impact = impactFor(80, 90, 'auto')
    expect(impact.groups).toEqual([
      { group: 'reset', count: 2 },
      { group: 'failed', count: 3 },
      { group: 'lostCompletion', count: 14 },
    ])
    // The list adds the one date-change row; that row is not notified (AC17).
    expect(impact.listCount).toBe(20)
    expect(impact.notifiedCount).toBe(19)
  })

  it('a lower Pass Score: lost completion and pass; pass is notified (D6)', () => {
    const impact = impactFor(80, 70, 'auto')
    expect(impact.groups.map((g) => g.group)).toEqual(['lostCompletion', 'passed'])
    expect(impact.notifiedCount).toBe(18)
    expect(impact.listCount).toBe(19)
  })

  it('turning Pass Score on counts as stricter, turning it off as more lenient (AC15)', () => {
    expect(impactFor(null, 80, 'auto').groups[0].group).toBe('reset')
    expect(impactFor(80, null, 'auto').groups.map((g) => g.group)).toContain('passed')
  })

  it('the group counts add up to the notified count', () => {
    for (const scenario of ['auto', 'one', 'passed', 'nobody'] as const) {
      const impact = impactFor(80, 90, scenario)
      expect(impact.groups.reduce((sum, g) => sum + g.count, 0)).toBe(impact.notifiedCount)
    }
  })

  it('nobody affected has no groups (AC7)', () => {
    const impact = impactFor(80, 90, 'nobody')
    expect(impact.groups).toEqual([])
    expect(impact.notifiedCount).toBe(0)
  })

  it('each learner shows once', () => {
    const names = impactFor(80, 90, 'auto').rows.map((r) => r.name)
    expect(new Set(names).size).toBe(names.length)
  })

  it('copy has singular forms', () => {
    expect(groupLine('lostCompletion', 1)).toBe('1 learner will lose their completion and certificate')
    expect(notifiedLine(1)).toBe('We will notify 1 learner after you update.')
    expect(savedToast(0)).toBe('Pass Score updated')
    expect(savedToast(23)).toBe('Pass Score updated. We notified 23 learners.')
  })
})
