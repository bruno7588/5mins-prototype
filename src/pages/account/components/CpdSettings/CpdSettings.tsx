import { useState } from 'react'
import Alert from '@/components/Alert/Alert'
import Button from '@/components/Button/Button'
import Dropdown from '@/components/Dropdown/Dropdown'
import Toggle from '@/components/Toggle/Toggle'
import ToastContainer, { useToast } from '@/components/Toast/Toast'
import { formatDay, todayIso } from '@/data/externalTraining'
import ConfirmModal from '@/components/ConfirmModal/ConfirmModal'
import Radio from '@/components/Radio/Radio'
import { useCourseRules } from '@/data/courseValidity'
import {
  awardCpdOnAllCourses,
  CPD_MONTHS,
  cpdHoursFromDuration,
  cpdYear,
  monthName,
  setCpdStartMonth,
  useCpdStartMonth,
  type CourseDuration,
} from '@/data/cpd'
import { loadCourses, SEED_COURSES } from '@/pages/your-courses/courseStore'

/* The mock courses have no duration; Course settings uses 20 minutes the same way. */
const PROTOTYPE_DURATION_MINUTES = 20
import spiralCalendar from '@/assets/emoji/spiral-calendar.svg'
import './CpdSettings.css'

/* DES-364: Account & Settings > CPD. The month the tenant's CPD year starts. Shown
   to full admins only once the tenant uses CPD. Prefix: accpd- */
function CpdSettings() {
  const saved = useCpdStartMonth()
  const [month, setMonth] = useState(saved)
  // Off keeps earned hours and the hours set on each course (PRD: evidence never disappears).
  const [enabled, setEnabled] = useState(true)
  const { toasts, show } = useToast()
  // The saved setting, not the month picked: it changes only after Save Changes.
  const current = cpdYear(todayIso(), saved)

  const save = () => {
    setCpdStartMonth(month)
    show('success', `CPD year now starts in ${monthName(month)}`)
  }

  /* Turning CPD on asks once which courses award CPD (Bruno, 2026-12-14): never on
     every course in silence, because hours are fixed when earned. */
  const [asking, setAsking] = useState(false)
  const rules = useCourseRules()
  const tenantCourses = (): CourseDuration[] =>
    [...loadCourses(), ...SEED_COURSES].map((c) => ({ title: c.title, durationMinutes: PROTOTYPE_DURATION_MINUTES }))
  const needHours = tenantCourses().filter(
    (c) => rules[c.title]?.cpdHours == null && (!c.durationMinutes || cpdHoursFromDuration(c.durationMinutes, 'minutes') == null),
  ).length

  // Radio choice, as the People Remove dialog: the admin picks, then Save or Cancel.
  const [scope, setScope] = useState<'per-course' | 'all'>('per-course')
  const openAsk = () => {
    setScope('per-course')
    setAsking(true)
  }
  const saveScope = () => {
    const set = scope === 'all' ? awardCpdOnAllCourses(tenantCourses(), rules).set : 0
    setAsking(false)
    setEnabled(true)
    show('success', set ? `CPD hours set on ${set} course${set === 1 ? '' : 's'}` : 'CPD hours turned on')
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
          <Toggle
            checked={enabled}
            onChange={(e) => {
              // On asks which courses award CPD; nothing changes until the admin picks.
              if (e.target.checked) {
                openAsk()
                return
              }
              setEnabled(false)
              show('success', 'CPD hours turned off')
            }}
            aria-label="Enable CPD hours"
          />
        </div>
        <div className="accpd-field">
          <Dropdown
            label="CPD year starts in"
            options={CPD_MONTHS.map((m) => ({ value: String(m.value), label: m.label }))}
            value={String(month)}
            onChange={(v) => setMonth(Number(v))}
            className="accpd-month"
          />
          {/* Below the field, not its helper: the text runs the card width, not the 200px field. */}
          <p className="accpd-helper">
            Learners see the CPD hours they earned in this period on My Progress. It repeats every 12 months.
          </p>
        </div>
        <Alert
          type="Callout"
          customIcon={
            <img src={spiralCalendar} width={20} height={21} alt="" className="alert__icon" />
          }
          title="Current CPD year"
          message={`${formatDay(current.start)} to ${formatDay(current.end)}`}
          className="accpd-current"
        />
        <Button disabled={month === saved} onClick={save}>
          Save Changes
        </Button>
      </section>
      <ConfirmModal open={asking} onClose={() => setAsking(false)} ariaLabel="Turn on CPD hours">
        <div className="confirm-modal-header">
          <h2 className="confirm-modal-title">Turn on CPD hours</h2>
        </div>
        <div className="confirm-modal-radio-cards">
          {([
            ['per-course', 'Choose per course', 'Turn on Award CPD in the settings of each course.'],
            [
              'all',
              'All courses',
              `Each course gets CPD hours from its duration. You can change the hours in the settings of each course.${
                needHours > 0 ? ` ${needHours} course${needHours === 1 ? ' has' : 's have'} no duration and ${needHours === 1 ? 'needs' : 'need'} hours.` : ''
              }`,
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
          <Button onClick={saveScope}>Save</Button>
        </div>
      </ConfirmModal>
      <ToastContainer toasts={toasts} />
    </div>
  )
}

export default CpdSettings
