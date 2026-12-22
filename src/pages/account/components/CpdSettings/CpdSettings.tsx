import { useEffect, useRef, useState } from 'react'
import { Danger } from 'iconsax-react'
import Alert from '@/components/Alert/Alert'
import Button from '@/components/Button/Button'
import ConfirmModal from '@/components/ConfirmModal/ConfirmModal'
import Radio from '@/components/Radio/Radio'
import Collapse from '@/components/Collapse/Collapse'
import Dropdown from '@/components/Dropdown/Dropdown'
import InputInteger from '@/components/InputInteger/InputInteger'
import Toggle from '@/components/Toggle/Toggle'
import ToastContainer, { useToast } from '@/components/Toast/Toast'
import { formatDay, todayIso } from '@/data/externalTraining'
import { getAllCourseRules, useCourseRules } from '@/data/courseValidity'
import {
  CPD_MIN,
  CPD_MONTHS,
  CPD_STEP,
  cpdHoursLabel,
  cpdYearOn,
  learnersOnCpdCourses,
  monthName,
  setCpdEnabled,
  setCpdStartMonth,
  setCpdTarget,
  useCpdEnabled,
  useCpdSchedule,
  useCpdStartMonth,
  useCpdTarget,
  type CourseDuration,
} from '@/data/cpd'
import { loadCourses, SEED_COURSES } from '@/pages/your-courses/courseStore'
import { getProgressIllustration } from '@/assets/progress-illustrations'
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

/* DES-364: Account & Settings > CPD, for every tenant (full admins). On and off
   each ask in a dialog; the month saves at once; the target saves with Save. On gives
   every course CPD hours from its duration; off removes them. Earned hours stay.
   Prefix: accpd- */
function CpdSettings() {
  const enabled = useCpdEnabled()
  const month = useCpdStartMonth()
  const { toasts, show } = useToast()
  const schedule = useCpdSchedule()
  const current = cpdYearOn(todayIso(), schedule)
  /* A new start month that has not started yet (Bruno, 2026-12-16). */
  const pending = schedule.find((e) => e.from > todayIso())
  const rules = useCourseRules()
  const target = useCpdTarget(current)
  /* The typed target, saved only by Save (Bruno, 2026-12-15). 0 or empty = no target. */
  const [draftTarget, setDraftTarget] = useState<number | null>(target)
  useEffect(() => setDraftTarget(target), [target])
  const draftValue = draftTarget != null && draftTarget > 0 ? draftTarget : null
  const targetChanged = draftValue !== target
  /* Save becomes disabled after a save; focus goes back to the field, not the page. */
  const targetFieldRef = useRef<HTMLDivElement>(null)
  const saveTarget = () => {
    if (!targetChanged) return
    setCpdTarget(draftValue, current)
    targetFieldRef.current?.querySelector('input')?.focus()
    show('success', draftValue == null ? 'CPD hours target removed' : 'CPD hours target saved')
  }
  const learners = enabled ? learnersOnCpdCourses(rules) : 0

  /* On asks which courses award CPD (radio cards, then Cancel or Save); nothing
     changes until Save. Off removes the CPD hours from every course, so it asks first,
     with the learner count (Bruno, 2026-12-15, critique P0). */
  const [asking, setAsking] = useState(false)
  const [askingOff, setAskingOff] = useState(false)
  const [scope, setScope] = useState<'per-course' | 'all'>('per-course')
  const toggle = (on: boolean) => {
    if (on) {
      setScope('per-course')
      setAsking(true)
      return
    }
    setAskingOff(true)
  }
  /* Off also removes the target of the current CPD year, so on starts again at 0
     (Bruno, 2026-12-15). Earlier CPD years keep their target. */
  const turnOff = () => {
    setCpdEnabled(false, tenantCourses())
    setCpdTarget(null, current)
    setAskingOff(false)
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
    show('success', `CPD year start month saved: ${monthName(m)}`)
  }

  return (
    <div className="accpd-body">
      <section className="accpd-card">
        <div className="accpd-top">
          <div className="accpd-head">
            <h3 className="accpd-title">Turn on CPD hours</h3>
            <p className="accpd-text">
              Let courses award CPD hours. Learners earn the hours when they complete a course.
            </p>
          </div>
          <Toggle checked={enabled} onChange={(e) => toggle(e.target.checked)} aria-label="Turn on CPD hours" />
        </div>
        {/* While CPD is off, the settings are hidden; turning it on expands them
            (Bruno, 2026-12-15). The values stay saved while hidden. */}
        <Collapse open={enabled} className="accpd-collapse">
          <div className="accpd-settings">
            <div className="accpd-field">
              <Dropdown
                label="CPD year starts in"
                options={CPD_MONTHS.map((m) => ({ value: String(m.value), label: m.label }))}
                value={String(month)}
                onChange={(v) => pickMonth(Number(v))}
                className="accpd-month"
              />
              {/* Below the field, not its helper: the text runs the card width, not the 200px field. */}
              <p className="accpd-helper">
                Each CPD year lasts 12 months. Learners see their CPD hours for each year in the CPD tab of My Learning.
              </p>
              {/* The change-over, in one line: the current year runs until the new month starts. */}
              {pending && (
                <p className="accpd-helper" role="status">
                  The current CPD year ends on {formatDay(current.end)}. The next CPD year starts in {monthName(pending.month)}.
                </p>
              )}
            </div>
            {/* Optional target per learner. A typed number is not a finished choice, so
                it saves only with Save, unlike the month (Bruno, 2026-12-15). */}
            <div
              ref={targetFieldRef}
              className="accpd-field"
              onKeyDown={(e) => {
                if (e.key === 'Enter') saveTarget()
              }}
            >
              <InputInteger
                label={
                  <>
                    CPD hours target <span className="accpd-optional">(optional)</span>
                  </>
                }
                value={draftTarget}
                onChange={setDraftTarget}
                onClear={() => setDraftTarget(null)}
                min={CPD_MIN}
                step={CPD_STEP}
                unit="hours"
                placeholder="0"
                helperText="Enter the CPD hours each learner should earn in a CPD year."
                className="accpd-target"
              />
              <Button hierarchy="primary" disabled={!targetChanged} onClick={saveTarget} className="accpd-save">
                Save Target
              </Button>
            </div>
            {/* With a target: the year and the target side by side, and a note on how a
                change applies (Figma 9109:22696, Bruno 2026-12-15). Without one: the Callout. */}
            {target != null ? (
              <div className="accpd-current accpd-banner-info">
                <div className="accpd-banner">
                  <div className="accpd-banner__item">
                    <img src={spiralCalendar} width={20} height={20} alt="" className="accpd-banner__icon" />
                    <div className="accpd-banner__text">
                      <p className="accpd-banner__title">Current CPD year</p>
                      <p className="accpd-banner__body">
                        {formatDay(current.start)} to {formatDay(current.end)}
                      </p>
                    </div>
                  </div>
                  <div className="accpd-banner__item">
                    <img src={getProgressIllustration('cpd')} width={20} height={20} alt="" className="accpd-banner__icon" />
                    <div className="accpd-banner__text">
                      <p className="accpd-banner__title">Target for each learner</p>
                      <p className="accpd-banner__body">{cpdHoursLabel(target)}/year</p>
                    </div>
                  </div>
                </div>
                <p className="accpd-banner-helper">
                  A change applies to the current CPD year. Earlier CPD years keep the target they had.
                </p>
              </div>
            ) : (
              <Alert
                type="Informative"
                customIcon={<img src={spiralCalendar} width={20} height={21} alt="" className="alert__icon" />}
                title="Current CPD year"
                message={`${formatDay(current.start)} to ${formatDay(current.end)}`}
                className="accpd-current"
              />
            )}
          </div>
        </Collapse>
      </section>
      <ConfirmModal open={asking} onClose={() => setAsking(false)} ariaLabel="Turn on CPD hours">
        <div className="confirm-modal-header">
          <h2 className="confirm-modal-title">Turn on CPD hours</h2>
          <p className="confirm-modal-body">
            Choose the courses that award CPD hours. Learners earn the hours when they complete a course.
          </p>
        </div>
        <div className="confirm-modal-radio-cards">
          {([
            ['per-course', 'Choose per course', 'Courses do not change now. Turn on Award CPD in the settings of each course.'],
            [
              'all',
              'All courses',
              'Each course with a duration gets CPD hours. You can change the hours for each course later.',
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
      <ConfirmModal open={askingOff} onClose={() => setAskingOff(false)} ariaLabel="Turn off CPD hours">
        {/* DS Warning dialog: centred, 56px Danger triangle in warning colours, warning commit (Bruno, 2026-12-15). */}
        <div className="confirm-modal-header confirm-modal-header--center">
          <div className="confirm-modal-icon">
            <Danger size={56} color="var(--warning-500)" variant="Linear" />
          </div>
          <h2 className="confirm-modal-title">Turn off CPD hours?</h2>
          <p className="confirm-modal-body">
            {learners > 0 && (
              <>
                {learners} {learners === 1 ? 'learner' : 'learners'} can still earn CPD hours.{' '}
              </>
            )}
            This removes the CPD hours from all courses and the CPD hours target. Hours that learners earned before do not change.
          </p>
        </div>
        <div className="confirm-modal-actions">
          <Button hierarchy="tertiary" onClick={() => setAskingOff(false)}>
            Cancel
          </Button>
          <Button intent="warning" onClick={turnOff}>
            Turn Off CPD Hours
          </Button>
        </div>
      </ConfirmModal>
      <ToastContainer toasts={toasts} />
    </div>
  )
}

export default CpdSettings
