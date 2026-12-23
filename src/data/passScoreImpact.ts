/* DES-382: whose result changes when a course's Pass Score changes.

   The check stands in for the backend count (DEV-5517). The demo rows below are
   the only source of the numbers the popup shows: the group lines, the "Show
   Learners" count and the notified count all come from them, so they always add up.

   Demo scenarios (prototype only), set with ?impact= on the page URL:
   - (none)      the result depends on the change: a higher score (or Pass Score turned on)
                 shows reset (only when Auto-reset on failure is on), fail and lost completion; a lower score (or turned off) shows
                 lost completion and pass
   - one         one learner loses their completion
   - passed      only learners who go from failed to passed
   - nobody      no learner's result changes
   - slow        the check takes 4 seconds, so the working line shows
   - timeout     the check passes the 10 second limit
   - fails       the check fails */

/** Groups in order of severity (D8). */
export type ImpactGroup = 'reset' | 'failed' | 'lostCompletion' | 'passed'
export const IMPACT_GROUP_ORDER: ImpactGroup[] = ['reset', 'failed', 'lostCompletion', 'passed']

export type ImpactScenario = 'auto' | 'one' | 'passed' | 'nobody' | 'slow' | 'timeout' | 'fails'
const SCENARIOS: ImpactScenario[] = ['auto', 'one', 'passed', 'nobody', 'slow', 'timeout', 'fails']
export const toScenario = (value: string | null): ImpactScenario =>
  SCENARIOS.includes(value as ImpactScenario) ? (value as ImpactScenario) : 'auto'

export interface ImpactRow {
  name: string
  /** "2 Mar 2026". */
  completedOn: string
  /** What changes for the learner, as the list shows it. */
  change: string
  /** Null: only the completion date changes (marked by hand with every item done, AC17). */
  group: ImpactGroup | null
}

export interface PassScoreImpact {
  rows: ImpactRow[]
  /** Groups with learners, in D8 order. */
  groups: { group: ImpactGroup; count: number }[]
  /** Learners in "Show Learners": the groups plus the date-change rows. */
  listCount: number
  /** Learners we notify: every group, failed to passed included (D6). Not the date-change rows. */
  notifiedCount: number
}

/** The working line shows after 1 second (D12). */
export const CHECK_SLOW_AFTER_MS = 1000
/** After 10 seconds the popup falls back to today's popup (D2, D12). */
export const CHECK_LIMIT_MS = 10000

const NAMES = [
  'Grace Hughes', 'Daniel Price', 'Chloe Edwards', 'Samuel Turner', 'Lily Cooper',
  'Harry Morgan', 'Ella Richardson', 'Jack Foster', 'Amelia Ward', 'Thomas Kelly',
  'Ruby Bailey', 'George Hayes', 'Sofia Russell', 'Oscar Bell', 'Evie Murphy',
  'Leo Griffiths', 'Freya Collins', 'Alfie Stewart', 'Isla Patel', 'Arthur Reid',
  'Poppy Shaw', 'Henry Mills',
]
const DATES = ['2 Mar 2026', '14 Apr 2026', '28 May 2026', '9 Jun 2026', '21 Jul 2026', '3 Sep 2026', '16 Oct 2026']

const CHANGE: Record<ImpactGroup, (i: number) => string> = {
  reset: () => 'Progress reset',
  failed: () => 'Completed to Failed',
  lostCompletion: (i) => `100% to ${[81, 88, 92, 76, 85][i % 5]}%`,
  passed: () => 'Failed to Completed',
}

/** Builds the rows: `counts` learners per group, then `dateChanges` date-change rows. */
function buildRows(counts: Partial<Record<ImpactGroup, number>>, dateChanges = 0): ImpactRow[] {
  const rows: ImpactRow[] = []
  let n = 0
  const next = () => {
    const i = n++
    return { name: NAMES[i % NAMES.length], completedOn: DATES[i % DATES.length], i }
  }
  IMPACT_GROUP_ORDER.forEach((group) => {
    for (let k = 0; k < (counts[group] ?? 0); k++) {
      const { name, completedOn, i } = next()
      rows.push({ name, completedOn, change: CHANGE[group](i), group })
    }
  })
  for (let k = 0; k < dateChanges; k++) {
    const { name, completedOn } = next()
    rows.push({ name, completedOn, change: `Completion date ${completedOn} to 18 Feb 2026`, group: null })
  }
  return rows
}

export function summarise(rows: ImpactRow[]): PassScoreImpact {
  const groups = IMPACT_GROUP_ORDER.map((group) => ({ group, count: rows.filter((r) => r.group === group).length }))
    .filter((g) => g.count > 0)
  return {
    rows,
    groups,
    listCount: rows.length,
    notifiedCount: rows.filter((r) => r.group != null).length,
  }
}

/** A Pass Score: a number, or null when Pass Score is off. */
export type PassScoreValue = number | null

/** The demo result for a change from `from` to `to`. Progress resets only when Auto-reset
    on failure is on; when it is off, the same learners fail and keep their progress. */
export function impactFor(
  from: PassScoreValue,
  to: PassScoreValue,
  scenario: ImpactScenario,
  autoReset: boolean,
): PassScoreImpact {
  if (scenario === 'nobody') return summarise([])
  if (scenario === 'one') return summarise(buildRows({ lostCompletion: 1 }))
  if (scenario === 'passed') return summarise(buildRows({ passed: 4 }))
  // Turned on counts as stricter; turned off as more lenient.
  const stricter = to != null && (from == null || to > from)
  return summarise(
    stricter
      ? buildRows({ ...(autoReset ? { reset: 2, failed: 3 } : { failed: 5 }), lostCompletion: 14 }, 1)
      : buildRows({ lostCompletion: 14, passed: 4 }, 1),
  )
}

const DELAY: Record<ImpactScenario, number> = {
  auto: 600,
  one: 600,
  passed: 600,
  nobody: 600,
  slow: 4000,
  timeout: CHECK_LIMIT_MS + 5000,
  fails: 2000,
}

/** Stands in for the backend check. Rejects for the "fails" scenario. */
export function checkPassScoreImpact(
  from: PassScoreValue,
  to: PassScoreValue,
  scenario: ImpactScenario,
  autoReset: boolean,
): Promise<PassScoreImpact> {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (scenario === 'fails') reject(new Error('Check failed'))
      else resolve(impactFor(from, to, scenario, autoReset))
    }, DELAY[scenario])
  })
}

const learnersText = (n: number) => `${n} ${n === 1 ? 'learner' : 'learners'}`

/** One warning line per group (recommended copy, PRD section 3). A course with no
    certificate leaves the certificate out. */
export function groupLine(group: ImpactGroup, count: number, certificate: boolean): string {
  const who = learnersText(count)
  switch (group) {
    case 'reset':
      return certificate
        ? `${who} will fail and lose their certificate, and their progress will reset to 0%`
        : `${who} will fail, and their progress will reset to 0%`
    case 'failed':
      return certificate ? `${who} will fail and lose their certificate` : `${who} will fail`
    case 'lostCompletion':
      return certificate ? `${who} will lose their completion and certificate` : `${who} will lose their completion`
    case 'passed':
      return certificate ? `${who} will pass and get their certificate` : `${who} will pass`
  }
}

export const notifiedLine = (n: number) => `We will notify ${learnersText(n)} after update.`

export const savedToast = (n: number) => (n > 0 ? `Pass Score updated. We notified ${learnersText(n)}.` : 'Pass Score updated')
