import { useState } from 'react'
import Alert from '@/components/Alert/Alert'
import Button from '@/components/Button/Button'
import ConfirmModal from '@/components/ConfirmModal/ConfirmModal'
import Radio from '@/components/Radio/Radio'
import Collapse from '@/components/Collapse/Collapse'
import Dropdown from '@/components/Dropdown/Dropdown'
import Toggle from '@/components/Toggle/Toggle'
import ToastContainer, { useToast } from '@/components/Toast/Toast'
import { formatDay, todayIso } from '@/data/externalTraining'
import { getAllCourseRules, useCourseRules } from '@/data/courseValidity'
import {
  CPD_MONTHS,
  cpdYear,
  learnersOnCpdCourses,
  monthName,
  setCpdEnabled,
  setCpdStartMonth,
  useCpdEnabled,
  useCpdStartMonth,
  type CourseDuration,
} from '@/data/cpd'
import { loadCourses, SEED_COURSES } from '@/pages/your-courses/courseStore'
import spiralCalendar from '@/assets/emoji/spiral-calendar.svg'
import './CpdSettings.css'

/* The mock courses have no duration; Course settings uses 20 minutes the same way. */
const PROTOTYPE_DURATION_MINUTES = 20

/** Every 5Mins course of the tenant: Your Courses plus the courses learners take. */
const tenantCourses = (): CourseDuration[] => {
  const titles = new Set([...loadCourses(), ...SEED_COURSES].map((c) => c.title))
  Object.keys(getAllCourseRules()).forEach((t) => titles.add(t))
  return [...titles].map((title) => ({ title, durationMinutes: PROTOTYPE_DURATION_MINUTES }))
}

/* DES-364: Account & Settings > CPD, for every tenant (full admins). The switch and
   the month save at once; there is no Save button (Bruno, 2026-12-14). On gives
   every course CPD hours from its duration; off removes them. Earned hours stay.
   Prefix: accpd- */
function CpdSettings() {
  const enabled = useCpdEnabled()
  const month = useCpdStartMonth()
  const { toasts, show } = useToast()
  const current = cpdYear(todayIso(), month)
  const rules = useCourseRules()
  const learners = enabled ? learnersOnCpdCourses(rules) : 0
  /* The banner keeps its last count while it closes, so it never reads "0 learners". */
  const [shown, setShown] = useState(learners)
  if (learners > 0 && learners !== shown) setShown(learners)

  /* On asks which courses award CPD (radio cards, then Cancel or Save); nothing
     changes until Save. Off saves at once (Bruno, 2026-12-14). */
  const [asking, setAsking] = useState(false)
  const [scope, setScope] = useState<'per-course' | 'all'>('per-course')
  const toggle = (on: boolean) => {
    if (on) {
      setScope('per-course')
      setAsking(true)
      return
    }
    setCpdEnabled(false, tenantCourses())
    show('success', 'CPD hours turned off for all courses')
  }
  const saveScope = () => {
    setCpdEnabled(true, tenantCourses(), undefined, scope)
    setAsking(false)
    show('success', scope === 'all' ? 'CPD hours turned on for all courses' : 'CPD hours turned on')
  }

  const pickMonth = (m: number) => {
    if (m === month) return
    setCpdStartMonth(m)
    show('success', `CPD year now starts in ${monthName(m)}`)
  }

  return (
    <div className="accpd-body">
      <section className="accpd-card">
        <div className="accpd-top">
          <div className="accpd-head">
            <h3 className="accpd-title">Enable CPD hours</h3>
            <p className="accpd-text">
              Assign CPD hours to courses and award them to learners automatically when they complete a course.
            </p>
          </div>
          <Toggle checked={enabled} onChange={(e) => toggle(e.target.checked)} aria-label="Enable CPD hours" />
        </div>
        {/* While on, warn before the off step: off saves at once, with no dialog
            (Bruno, 2026-12-14). Hidden when no learner would lose hours. */}
        <Collapse open={learners > 0} className="accpd-collapse">
          <Alert
            type="Alert"
            illustration
            title={`${shown} ${shown === 1 ? 'learner is' : 'learners are'} in progress on courses with CPD hours`}
            message="If you turn off, they will not earn CPD hours when they complete. Hours already earned do not change."
            className="accpd-warning"
          />
        </Collapse>
        {/* While CPD is off, the month is read-only (dropdown.md) and the current year
            Callout is hidden (Bruno, 2026-12-14). */}
        <div className="accpd-field">
          <Dropdown
            label="CPD year starts in"
            options={CPD_MONTHS.map((m) => ({ value: String(m.value), label: m.label }))}
            value={String(month)}
            onChange={(v) => pickMonth(Number(v))}
            readOnly={!enabled}
            className="accpd-month"
          />
          {/* Below the field, not its helper: the text runs the card width, not the 200px field. */}
          <p className={`accpd-helper${enabled ? '' : ' accpd-helper--disabled'}`}>
            Learners see the CPD hours they earned in this period on My Learning page. It repeats every 12 months.
          </p>
        </div>
        <Collapse open={enabled} className="accpd-collapse">
          <Alert
            type="Callout"
            customIcon={<img src={spiralCalendar} width={20} height={21} alt="" className="alert__icon" />}
            title="Current CPD year"
            message={`${formatDay(current.start)} to ${formatDay(current.end)}`}
            className="accpd-current"
          />
        </Collapse>
      </section>
      <ConfirmModal open={asking} onClose={() => setAsking(false)} ariaLabel="Turn on CPD hours">
        <div className="confirm-modal-header">
          <h2 className="confirm-modal-title">Turn on CPD hours</h2>
          <p className="confirm-modal-body">
            Choose the courses that award CPD hours. Learners earn the hours when they complete a course from today.
          </p>
        </div>
        <div className="confirm-modal-radio-cards">
          {([
            ['per-course', 'Selected courses', 'No course changes now. Turn on Award CPD in the settings of each course.'],
            [
              'all',
              'All courses',
              'All courses award CPD hours from their duration. You can change the hours in the course settings.',
            ],
          ] as const).map(([value, title, desc]) => (
            <label key={value} className={`confirm-modal-radio-card accpd-scope-card${scope === value ? ' accpd-scope-card--selected' : ''}`}>
              <Radio name="accpd-scope" checked={scope === value} onChange={() => setScope(value)} />
              <div className="confirm-modal-radio-card-text">
                <span className="confirm-modal-radio-card-title">{title}</span>
                <span className="confirm-modal-radio-card-desc">{desc}</span>
              </div>
            </label>
          ))}
        </div>
        <div className="confirm-modal-actions">
          <Button hierarchy="tertiary" onClick={() => setAsking(false)}>
            Cancel
          </Button>
          <Button onClick={saveScope}>Turn On CPD Hours</Button>
        </div>
      </ConfirmModal>
      <ToastContainer toasts={toasts} />
    </div>
  )
}

export default CpdSettings
