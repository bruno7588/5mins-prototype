import { useState } from 'react'
import { Calendar, Danger, Profile2User, TaskSquare } from 'iconsax-react'
import Button from '@/components/Button/Button'
import Collapse from '@/components/Collapse/Collapse'
import ConfirmModal from '@/components/ConfirmModal/ConfirmModal'
import Tooltip from '@/components/Tooltip/Tooltip'
import WorkspaceCourseCard from '@/components/WorkspaceCourseCard/WorkspaceCourseCard'
import { COURSE_DETAILS_ID, recordEnrolments } from '@/data/enrolments'
import courseThumb from '@/assets/programs/course-thumbs/course-thumb-1.jpg'
import WizardShell, { type WizardStep } from '../WizardShell/WizardShell'
import WizardSuccess from '../WizardShell/WizardSuccess'
import PeoplePicker from '../PeoplePicker/PeoplePicker'
import ExistingEnrolmentsCallout from '../AssignCoursesWizard/ExistingEnrolmentsCallout'
import { outcomeFor, reviewCounts, type ExistingChoice } from '../AssignCoursesWizard/ReviewStep'
import { plural, type AssignCourse } from '../AssignCoursesWizard/schedule'
import EnrolTimingStep, { defaultTiming, dueIso, fmtIso, fmtShortIso, timingSummary, type EnrolTiming } from './EnrolTimingStep'
import EnrolSponsorStep, { type Sponsor, sponsorLine, sponsorNameMissing } from './EnrolSponsorStep'
import '../AssignCoursesWizard/AssignCoursesWizard.css'
import { inviteToCourseEvents } from '@/data/events'
import './EnrolCourseModal.css'

/* Enrol people to one course, from Course details: People → Dates → Review (sponsor is an
   optional row on Review) →
   success. Same shell, footer, stepper and success screen as Assign courses. */

type Step = 'people' | 'dates' | 'review'
// The Course details header's figures for this course (17 lessons, 20 min).
const COURSE_LESSONS = 17
const COURSE_MINUTES = 20
const ORDER: Step[] = ['people', 'dates', 'review']

interface Props {
  open: boolean
  onClose: () => void
  /** Success: View Enrolments, with the number of people enrolled. */
  onEnrol: (count: number) => void
  courseTitle?: string
}

function EnrolCourseModal({ open, onClose, onEnrol, courseTitle = 'This course' }: Props) {
  const [step, setStep] = useState<Step>('people')
  // The furthest step reached; earlier steps count as done once they've been passed.
  const [reached, setReached] = useState(0)
  const [committed, setCommitted] = useState<string[]>([])
  // The ticked people on the People step; the footer button commits them.
  const [draftIds, setDraftIds] = useState<string[]>([])
  const [timing, setTiming] = useState<EnrolTiming>(defaultTiming)
  const [sponsor, setSponsor] = useState<Sponsor>({ name: '', role: '' })
  // Review: Add Sponsor or Edit opens the fields on a draft; Save commits it and folds the row back.
  const [sponsorOpen, setSponsorOpen] = useState(false)
  const [sponsorDraft, setSponsorDraft] = useState<Sponsor>({ name: '', role: '' })
  // Clear removes the sponsor in one step, whether it is saved or still being typed.
  const clearSponsor = () => {
    setSponsor({ name: '', role: '' })
    setSponsorDraft({ name: '', role: '' })
    setSponsorOpen(false)
  }
  const draftHasText = sponsorDraft.name.trim() !== '' || sponsorDraft.role.trim() !== ''
  // Both off by default, so a straight Enrol leaves existing enrolments alone.
  const [choice, setChoice] = useState<ExistingChoice>({ restart: false, again: false })
  const [confirmDiscard, setConfirmDiscard] = useState(false)
  const [launched, setLaunched] = useState<number | null>(null)

  // reviewCounts works on Assign's course shape; this wizard has the one course.
  const course: AssignCourse = {
    id: COURSE_DETAILS_ID,
    name: courseTitle,
    thumb: courseThumb,
    source: 'tenant',
    enrolment: { kind: 'immediate' },
    due: { kind: 'none' },
    repeat: { enabled: false },
  }
  const counts = reviewCounts([course], committed, choice)

  const go = (next: Step) => {
    setStep(next)
    setReached((r) => Math.max(r, ORDER.indexOf(next)))
  }

  const hasWork = committed.length > 0 || draftIds.length > 0 || sponsor.name.trim() !== ''
  const requestClose = () => {
    if (launched !== null) return onEnrol(launched)
    if (hasWork) setConfirmDiscard(true)
    else onClose()
  }

  // The people who will actually get the enrolment: the picked people minus anyone skipped.
  const enrolIds = committed.filter((id) => outcomeFor(id, COURSE_DETAILS_ID, choice) !== 'skip')

  const launch = () => {
    const pairs = enrolIds
      .map((personId) => ({ personId, courseId: COURSE_DETAILS_ID }))
    recordEnrolments(pairs)
    // Course events: enrolling invites the same people to the course's events.
    inviteToCourseEvents(courseTitle, enrolIds)
    setLaunched(counts.people)
  }

  const noPeople = committed.length === 0
  const lockedState = (id: Step): WizardStep['state'] => (step === id ? 'current' : noPeople ? 'locked' : 'reachable')
  const passed = (id: Step) => !noPeople && ORDER.indexOf(id) < reached

  const steps: WizardStep[] = [
    {
      id: 'people',
      title: 'People',
      sub: noPeople ? 'No people yet' : plural(committed.length, 'person', 'people'),
      Icon: Profile2User,
      state: step === 'people' ? 'current' : 'reachable',
      done: !noPeople,
      count: committed.length,
    },
    {
      id: 'dates',
      title: 'Dates',
      sub: noPeople ? 'Select people first' : timingSummary(timing),
      Icon: Calendar,
      state: lockedState('dates'),
      done: passed('dates'),
    },
    {
      id: 'review',
      title: 'Review',
      sub: noPeople ? 'Select people first' : 'Check and enrol',
      Icon: TaskSquare,
      state: lockedState('review'),
    },
  ]

  const nextBlocked =
    step === 'people'
      ? draftIds.length === 0 && 'Select people to continue'
      : step === 'dates'
        ? timing.due.kind === 'date' && !timing.due.date && 'Choose a due date to continue'
        : false

  const launchBlocked =
    counts.perCourse[0].enrol === 0
      ? 'No one to enrol. Tick an option above to include people who already have it'
      : sponsorOpen && 'Save the sponsor to continue'

  const action =
    step === 'review' ? (
      /* The last step says what happens; every step before it just says Continue. Everyone
         picked already has the course and nothing is ticked: nothing to enrol (as Assign Courses). */
      <Tooltip text={launchBlocked || ''} position="Top" icon={false} disabled={!launchBlocked}>
        <Button size="md" disabled={!!launchBlocked} onClick={launch}>
          {counts.perCourse[0].enrol > 0
            ? `Enrol ${counts.perCourse[0].enrol} ${counts.perCourse[0].enrol === 1 ? 'Person' : 'People'}`
            : 'Enrol People'}
        </Button>
      </Tooltip>
    ) : (
      /* People step: the running count sits beside Continue, so the label stays the same
         on every step and the number is in view where the choice is committed. */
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
              } else go(ORDER[ORDER.indexOf(step) + 1])
            }}
          >
            Continue
          </Button>
        </Tooltip>
      </div>
    )

  const due = dueIso(timing)
  // People who will actually get the enrolment: the picked people minus any skipped.
  const enrolCount = counts.perCourse[0].enrol

  const success = launched !== null && (
    <WizardSuccess
      title="Success"
      message={
        <>
          {plural(launched, 'person', 'people')} {launched === 1 ? 'is' : 'are'} now enrolled in <strong>{courseTitle}</strong>.
          {/* Confirms the sponsor was saved. */}
          {sponsorLine(sponsor) && <> {sponsorLine(sponsor)}.</>}
        </>
      }
      actionLabel="View Enrolments"
      onAction={() => onEnrol(launched)}
    />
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
        takeover={success || undefined}
        layout="top"
      >
        {/* Every step stays mounted so going back keeps the draft. */}
        <div hidden={step !== 'people'}>
          <h3 className="wzs-section-title acw-step-title">Select people to enrol</h3>
          <PeoplePicker
            courseIds={[COURSE_DETAILS_ID]}
            courseNames={{ [COURSE_DETAILS_ID]: courseTitle }}
            modes={['all', 'people', 'cohorts']}
            // Production opens with "Enrolment is Not enrolled" already applied.
            initialFilters={{ enrolment: 'not-enrolled' }}
            committedIds={committed}
            onCommit={(ids) => setCommitted(ids)}
            includeEnrolled
            onDraftChange={(_, ids) => setDraftIds(ids)}
            commitInFooter
          />
        </div>
        <div className="ecm-dates-step" hidden={step !== 'dates'}>
          <h3 className="wzs-section-title acw-step-title">Set a start and due date</h3>
          <EnrolTimingStep timing={timing} onChange={setTiming} />
        </div>
        <div hidden={step !== 'review'}>
          <h3 className="wzs-section-title acw-step-title">Your course is ready to launch 🙌</h3>
          {step === 'review' && (
            <div className="acw-review ecm-review">
              <div className="acw-review-section ecm-review-layout">
                {/* Review panel on the left (who is skipped, then every choice with Edit back to its
                    step); the course as learners will see it on the right, top-aligned. */}
                <div className="ecm-review-details">
                  {/* Above the summary: its options change the People count. */}
                  <ExistingEnrolmentsCallout
                    counts={counts}
                    choice={choice}
                    onChoiceChange={setChoice}
                    title="Some people already have this course and will be skipped"
                    drawerTitle="People who already have this course"
                  />
                  <dl className="ecm-summary">
                    <div className="ecm-summary-row">
                      <dt>People</dt>
                      <dd className="ecm-summary-value">{plural(enrolCount, 'person', 'people')}</dd>
                      {/* Edit goes back to the step that sets the value. */}
                      <dd className="ecm-summary-action">
                        <Button hierarchy="text" size="md" onClick={() => go('people')}>
                          Edit
                        </Button>
                      </dd>
                    </div>
                    <div className="ecm-summary-row">
                      <dt>Dates</dt>
                      <dd className="ecm-summary-value">
                        {due ? `${fmtIso(timing.start)} to ${fmtIso(due)}` : `${fmtIso(timing.start)}, no due date`}
                      </dd>
                      <dd className="ecm-summary-action">
                        <Button hierarchy="text" size="md" onClick={() => go('dates')}>
                          Edit
                        </Button>
                      </dd>
                    </div>
                    <div className="ecm-summary-row">
                      <dt>Frequency</dt>
                      <dd className="ecm-summary-value">
                        {timing.repeat.enabled
                          ? `Repeats every ${timing.repeat.interval} ${timing.repeat.unit} from the start date`
                          : "One-time enrolment, doesn’t repeat"}
                      </dd>
                      <dd className="ecm-summary-action">
                        <Button hierarchy="text" size="md" onClick={() => go('dates')}>
                          Edit
                        </Button>
                      </dd>
                    </div>
                    <div className="ecm-summary-row ecm-sponsor-row">
                      <dt>
                        Sponsor <span className="ecm-optional">(optional)</span>
                      </dt>
                      <dd className="ecm-summary-value">
                        {/* The saved sponsor stays on top; only Save changes it. */}
                        {sponsorLine(sponsor) || <span className="ecm-summary-empty">No sponsor</span>}
                      </dd>
                      <dd className="ecm-summary-action">
                        {sponsorOpen ? (
                          <div className="ecm-sponsor-actions">
                            {draftHasText && (
                              <Button hierarchy="text-2" size="md" className="ecm-sponsor-clear" onClick={clearSponsor}>
                                Clear
                              </Button>
                            )}
                            <Button
                              hierarchy="text"
                              size="md"
                              disabled={sponsorNameMissing(sponsorDraft)}
                              onClick={() => {
                                // Saving empty fields means no sponsor; trimmed so the line reads cleanly.
                                const name = sponsorDraft.name.trim()
                                setSponsor(name ? { name, role: sponsorDraft.role.trim() } : { name: '', role: '' })
                                setSponsorOpen(false)
                              }}
                            >
                              Save
                            </Button>
                          </div>
                        ) : (
                          <div className="ecm-sponsor-actions">
                            {/* Saved sponsor: Clear takes it off; Edit reopens the fields. */}
                            {sponsorLine(sponsor) && (
                              <Button hierarchy="text-2" size="md" className="ecm-sponsor-clear" onClick={clearSponsor}>
                                Clear
                              </Button>
                            )}
                            <Button
                              hierarchy="text"
                              size="md"
                              onClick={() => {
                                setSponsorDraft(sponsor)
                                setSponsorOpen(true)
                              }}
                            >
                              {sponsorLine(sponsor) ? 'Edit' : 'Add Sponsor'}
                            </Button>
                          </div>
                        )}
                      </dd>
                      {/* The fields ease open below, across the value and button columns (Collapse, motion.md). */}
                      <dd className="ecm-sponsor-fields">
                        <Collapse open={sponsorOpen}>
                          <EnrolSponsorStep sponsor={sponsorDraft} onChange={setSponsorDraft} />
                        </Collapse>
                      </dd>
                    </div>
                  </dl>
                </div>
                <div className="ecm-review-card">
                  <WorkspaceCourseCard
                    course={{
                      id: COURSE_DETAILS_ID,
                      title: courseTitle,
                      image: courseThumb,
                      // The photo is always set, so the gradient fallback never shows.
                      thumbnailGradient: '',
                      progress: 0,
                      lessonCount: COURSE_LESSONS,
                      durationMinutes: COURSE_MINUTES,
                      // Library Card/Courses "Due date" (10276:13252): due pill when dated, no New badge.
                      dueLabel: due ? `Due on ${fmtShortIso(due)}` : undefined,
                    }}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </WizardShell>

      {/* Warning, not Error: work is lost, nothing is destroyed (as Assign courses). */}
      <ConfirmModal open={confirmDiscard} onClose={() => setConfirmDiscard(false)} ariaLabel="Discard enrolment">
        <div className="confirm-modal-header confirm-modal-header--center">
          <Danger size={72} color="var(--warning-500)" variant="Linear" />
          <h3 className="confirm-modal-title">Discard this enrolment?</h3>
          <p className="confirm-modal-body">The people, dates and sponsor you've chosen will be lost if you exit now.</p>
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

export default EnrolCourseModal
