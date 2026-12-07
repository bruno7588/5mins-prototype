import { useState } from 'react'
import { Calendar, Danger, Profile2User, TaskSquare } from 'iconsax-react'
import Button from '@/components/Button/Button'
import ConfirmModal from '@/components/ConfirmModal/ConfirmModal'
import DatePickerField from '@/components/DatePickerField/DatePickerField'
import Radio from '@/components/Radio/Radio'
import Tooltip from '@/components/Tooltip/Tooltip'
import WizardShell, { type WizardStep } from '@/pages/your-courses/components/WizardShell/WizardShell'
import PeoplePicker from '@/pages/your-courses/components/PeoplePicker/PeoplePicker'
import { plural } from '@/pages/your-courses/components/AssignCoursesWizard/schedule'
import { fmtIso, todayIso } from '@/pages/your-courses/components/EnrolCourseModal/EnrolTimingStep'
import '@/pages/your-courses/components/AssignCoursesWizard/AssignCoursesWizard.css'
import '@/pages/your-courses/components/EnrolCourseModal/EnrolCourseModal.css'
import './EnrolProgramModal.css'

/* Enrol people to a program: People → Dates → Review, in the same shell, stepper and footer
   as Enrol people on a course (EnrolCourseModal). Programs take a start date only; release and
   due dates per course are set later in Your Programs. Launching hands back to the page, which
   shows the program success modal. */

/** Toast after enrolling more people: names their start date when it is a later day. */
export const enrolledToast = (summary: string, startDate: string) =>
  startDate > todayIso() ? `${summary} enrolled, starting ${fmtIso(startDate)}` : `${summary} enrolled in this program`

type Step = 'people' | 'dates' | 'review'
const ORDER: Step[] = ['people', 'dates', 'review']

interface Props {
  open: boolean
  onClose: () => void
  programTitle: string
  /** Whether the program already has enrolments. The first enrolment launches (or schedules)
   *  the program; afterwards admins just enrol people. */
  launched: boolean
  /** `summary` describes who was enrolled (for the toast); `startDate` is ISO yyyy-mm-dd;
   *  `personIds` are the people picked, so the page can add them to its learners. */
  onEnrol: (summary: string, startDate: string, personIds: string[]) => void
}

function EnrolProgramModal({ open, onClose, programTitle, launched, onEnrol }: Props) {
  const [step, setStep] = useState<Step>('people')
  // The furthest step reached; earlier steps count as done once they've been passed.
  const [reached, setReached] = useState(0)
  const [committed, setCommitted] = useState<string[]>([])
  // The ticked people on the People step; Continue commits them.
  const [draftIds, setDraftIds] = useState<string[]>([])
  const [startMode, setStartMode] = useState<'immediately' | 'on-date'>('immediately')
  const [startDate, setStartDate] = useState(todayIso())
  const [confirmDiscard, setConfirmDiscard] = useState(false)

  const go = (next: Step) => {
    setStep(next)
    setReached((r) => Math.max(r, ORDER.indexOf(next)))
  }

  const requestClose = () => {
    if (committed.length > 0 || draftIds.length > 0) setConfirmDiscard(true)
    else onClose()
  }

  const people = committed.length
  const noPeople = people === 0
  const startLabel = startMode === 'on-date' ? `Starts ${fmtIso(startDate)}` : 'Starts immediately'
  const lockedState = (id: Step): WizardStep['state'] => (step === id ? 'current' : noPeople ? 'locked' : 'reachable')
  const passed = (id: Step) => !noPeople && ORDER.indexOf(id) < reached

  const steps: WizardStep[] = [
    {
      id: 'people',
      title: 'People',
      sub: noPeople ? 'No people yet' : plural(people, 'person', 'people'),
      Icon: Profile2User,
      state: step === 'people' ? 'current' : 'reachable',
      done: !noPeople,
      count: people,
    },
    {
      id: 'dates',
      title: 'Dates',
      sub: noPeople ? 'Select people first' : startLabel,
      Icon: Calendar,
      state: lockedState('dates'),
      done: passed('dates'),
    },
    {
      id: 'review',
      title: 'Review',
      sub: noPeople ? 'Select people first' : launched ? 'Check and enrol' : 'Check and launch',
      Icon: TaskSquare,
      state: lockedState('review'),
    },
  ]

  // The first enrolment launches the program (or schedules it for a later start); later ones enrol.
  const confirmLabel = launched
    ? `Enrol ${people} ${people === 1 ? 'Person' : 'People'}`
    : startMode === 'on-date' && startDate > todayIso()
      ? 'Schedule Program'
      : 'Launch Program'

  const launch = () => onEnrol(plural(people, 'person', 'people'), startMode === 'on-date' ? startDate : todayIso(), committed)

  const nextBlocked = step === 'people' && draftIds.length === 0 && 'Select people to continue'

  const action =
    step === 'review' ? (
      <Button size="md" onClick={launch}>
        {confirmLabel}
      </Button>
    ) : (
      <div className="ecm-footer-action">
        {step === 'people' && (
          <span className="ecm-selected-count" aria-live="polite">
            {draftIds.length} selected
          </span>
        )}
        <Tooltip text={nextBlocked || ''} position="Top" icon={false} disabled={!nextBlocked}>
          <Button
            size="md"
            disabled={!!nextBlocked}
            onClick={() => {
              if (step === 'people') {
                setCommitted(draftIds)
                go('dates')
              } else go('review')
            }}
          >
            Continue
          </Button>
        </Tooltip>
      </div>
    )

  return (
    <>
      <WizardShell
        open={open}
        className="ecm-wizard"
        title="Enrol people"
        closeLabel="Exit"
        onClose={requestClose}
        action={action}
        backAction={
          step !== 'people' && (
            <Button hierarchy="tertiary" size="md" onClick={() => setStep(ORDER[ORDER.indexOf(step) - 1])}>
              Back
            </Button>
          )
        }
        steps={steps}
        onStepSelect={(id) => go(id as Step)}
        layout="top"
      >
        {/* Every step stays mounted so going back keeps the draft. */}
        <div hidden={step !== 'people'}>
          <h3 className="wzs-section-title acw-step-title">Select people to enrol</h3>
          <PeoplePicker
            courseIds={[]}
            courseNames={{}}
            modes={['all', 'people', 'cohorts']}
            committedIds={committed}
            onCommit={(ids) => setCommitted(ids)}
            onDraftChange={(_, ids) => setDraftIds(ids)}
            commitInFooter
          />
        </div>
        <div className="ecm-dates-step" hidden={step !== 'dates'}>
          <div className="epm-step-header">
            <h3 className="wzs-section-title acw-step-title">Program start date</h3>
            <p className="epm-step-desc">Choose when learners can start the program.</p>
          </div>
          <div className="ecm-timing">
            <div className="ecm-field epm-start-field" role="radiogroup" aria-label="Program start date">
              <div className="epm-start-options">
                <Radio
                  name="epm-start"
                  label="Immediately"
                  checked={startMode === 'immediately'}
                  onChange={() => setStartMode('immediately')}
                />
                <Radio
                  name="epm-start"
                  label="On a specific date"
                  checked={startMode === 'on-date'}
                  onChange={() => setStartMode('on-date')}
                />
                {/* Disabled until a specific date is chosen. */}
                <DatePickerField
                  value={startDate}
                  minDate={todayIso()}
                  ariaLabel="Program start date"
                  onChange={setStartDate}
                  disabled={startMode !== 'on-date'}
                />
              </div>
            </div>
          </div>
        </div>
        <div hidden={step !== 'review'}>
          <h3 className="wzs-section-title acw-step-title">
            {launched ? 'Check who you are adding' : 'Your program is ready to launch 🙌'}
          </h3>
          <dl className="ecm-summary epm-summary">
            <div className="ecm-summary-row epm-summary-row--static">
              <dt>Program</dt>
              <dd className="ecm-summary-value">{programTitle}</dd>
              <dd className="ecm-summary-action" />
            </div>
            <div className="ecm-summary-row">
              <dt>People</dt>
              <dd className="ecm-summary-value">{plural(people, 'person', 'people')}</dd>
              {/* Edit goes back to the step that sets the value. */}
              <dd className="ecm-summary-action">
                <Button hierarchy="text" size="md" onClick={() => go('people')}>
                  Edit
                </Button>
              </dd>
            </div>
            <div className="ecm-summary-row">
              <dt>Start date</dt>
              <dd className="ecm-summary-value">{startMode === 'on-date' ? fmtIso(startDate) : 'Immediately'}</dd>
              <dd className="ecm-summary-action">
                <Button hierarchy="text" size="md" onClick={() => go('dates')}>
                  Edit
                </Button>
              </dd>
            </div>
          </dl>
        </div>
      </WizardShell>

      {/* Warning, not Error: work is lost, nothing is destroyed (as Enrol people on a course). */}
      <ConfirmModal open={confirmDiscard} onClose={() => setConfirmDiscard(false)} ariaLabel="Discard enrolment">
        <div className="confirm-modal-header confirm-modal-header--center">
          <Danger size={72} color="var(--warning-500)" variant="Linear" />
          <h3 className="confirm-modal-title">Discard this enrolment?</h3>
          <p className="confirm-modal-body">The people and start date you've chosen will be lost if you exit now.</p>
        </div>
        <div className="confirm-modal-actions confirm-modal-actions--center">
          <Button hierarchy="tertiary" onClick={() => setConfirmDiscard(false)}>
            Keep Editing
          </Button>
          <Button
            intent="warning"
            onClick={() => {
              setConfirmDiscard(false)
              onClose()
            }}
          >
            Discard
          </Button>
        </div>
      </ConfirmModal>
    </>
  )
}

export default EnrolProgramModal
