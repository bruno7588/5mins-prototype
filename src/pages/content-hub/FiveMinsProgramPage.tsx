import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowUp2, Book1, Clock, MedalStar, TaskSquare, User } from 'iconsax-react'
import LeftSidebar from '@/components/LeftSidebar/LeftSidebar'
import Breadcrumb from '@/components/Breadcrumb/Breadcrumb'
import Button from '@/components/Button/Button'
import Badge from '@/components/Badge/Badge'
import StatTile from '@/components/StatTile/StatTile'
import InstructorCard from '@/components/InstructorCard/InstructorCard'
import { getSkillIllustrationByName } from '@/assets/skill-icons'
import Collapse from '@/components/Collapse/Collapse'
import EmptyState from '@/components/EmptyState/EmptyState'
import noResults from '@/assets/empty-state-illustrations/no-results.svg'
import ScenarioMedia from '@/components/ScenarioMedia/ScenarioMedia'
import ToastContainer, { useToast } from '@/components/Toast/Toast'
import { getAssessmentIllustration } from '@/assets/assessment-illustrations'
import EnrolPeopleDrawer from '../programs/components/EnrolPeopleDrawer/EnrolPeopleDrawer'
import LaunchSuccessModal from '../programs/components/LaunchSuccessModal/LaunchSuccessModal'
import ProgramCertificate from '../programs/components/ProgramCertificate/ProgramCertificate'
import {
  ACTIVITY_LABEL,
  certificateRuleText,
  durationLabel,
  enrolFiveMinsProgram,
  getFiveMinsEnrolment,
  getFiveMinsProgram,
  isNewProgram,
  parseStartDate,
  programCounts,
  type ActivityStep,
  type CourseStep,
  type ProgramOutcome,
  type ProgramStep,
} from '../programs/programStore'
import type { SituationalTestData } from '../your-courses/components/SituationalTestDrawer/SituationalTestDrawer'
import '../programs/ProgramsAdmin.css' // .programs-layout shell
import '../courses/ProgramCourseDetails.css' // .pcd-section / .pcd-lesson: the course page's sections UI
import './FiveMinsProgramPage.css'

/** Mock headcount a first enrolment brings in (the overview's seeded learner table). */
const ENROLLED_HEADCOUNT = 28

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

const longDate = (iso: string) =>
  parseStartDate(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })

const isFuture = (iso: string) => parseStartDate(iso).getTime() > Date.now()

function activityMeta(step: ActivityStep): string {
  const label = ACTIVITY_LABEL[step.assessmentType]
  if (step.assessmentType === 'situational-test') {
    const n = (step.data as SituationalTestData).questions.length
    return `Activity · ${label} · ${plural(n, 'question')}`
  }
  return `Activity · ${label}`
}

/** One course or activity inside an open outcome, as a course-page lesson card
 *  (ProgramCourseDetails .pcd-lesson). Read-only: 5Mins content is locked. */
function StepRow({ step }: { step: ProgramStep }) {
  if (step.type === 'activity') {
    return (
      <article className="pcd-lesson">
        <img
          className="pcd-sit__art pgp-step__art"
          src={getAssessmentIllustration(step.assessmentType, 'desktop')}
          alt=""
        />
        <div className="pcd-lesson__info">
          <h5 className="pcd-lesson__title">{step.title}</h5>
          <span className="pcd-lesson__metatext">{activityMeta(step)}</span>
        </div>
      </article>
    )
  }
  const course = step as CourseStep
  return (
    <article className="pcd-lesson">
      <div className="pcd-lesson__thumb pgp-step__thumb">{course.thumbnail && <img src={course.thumbnail} alt="" />}</div>
      <div className="pcd-lesson__info">
        <h5 className="pcd-lesson__title">{course.title}</h5>
        <span className="pcd-lesson__metatext">
          {plural(course.lessonCount, 'lesson')} · {durationLabel(course.durationMinutes)}
        </span>
      </div>
    </article>
  )
}

/** One outcome, in the course page's section UI (ProgramCourseDetails .pcd-section):
 *  a plain header that opens to its cards. Outcomes are in the order learners meet them. */
function OutcomeRow({
  outcome,
  steps,
  open,
  onToggle,
}: {
  outcome: ProgramOutcome
  steps: ProgramStep[]
  open: boolean
  onToggle: () => void
}) {
  const panelId = `pgp-outcome-${outcome.id}`
  return (
    <div className="pcd-section">
      <h4 className="pgp-outcome__heading">
        <button
          type="button"
          className="pcd-section__header pgp-outcome__trigger"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
        >
          <span className="pcd-section__headline">
            <span className="pcd-section__name">{outcome.title}</span>
            <span className="pcd-section__summary">{outcome.detail}</span>
          </span>
          <span className={`pcd-section__chevron${open ? '' : ' pcd-section__chevron--closed'}`}>
            <ArrowUp2 size={20} color="var(--text-secondary)" variant="Linear" />
          </span>
        </button>
      </h4>
      <Collapse open={open}>
        <div className="pcd-section__lessons" id={panelId}>
          {steps.map((st) => (
            <StepRow key={st.id} step={st} />
          ))}
        </div>
      </Collapse>
    </div>
  )
}

function FiveMinsProgramPage() {
  const navigate = useNavigate()
  const { id } = useParams<{ id: string }>()
  const { toasts, show } = useToast()
  const program = getFiveMinsProgram(id)

  const [enrolment, setEnrolment] = useState(() => (id ? getFiveMinsEnrolment(id) : undefined))
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [successOpen, setSuccessOpen] = useState(false)
  // The first outcome starts open so the page shows what is inside one.
  const [openIds, setOpenIds] = useState<Set<string>>(() => new Set(program?.outcomes?.[0] ? [program.outcomes[0].id] : []))

  if (!program) {
    return (
      <div className="programs-layout">
        <LeftSidebar />
        <main className="pgp-main">
          <EmptyState
            illustration={<img src={noResults} alt="" width={72} height={72} />}
            title="Program not found"
            description="This program is no longer in the 5Mins Content Hub."
            primaryAction={{ label: 'Back to Content Hub', onClick: () => navigate('/content-hub') }}
          />
        </main>
      </div>
    )
  }

  const counts = programCounts(program)
  const outcomes = program.outcomes ?? []
  const audience = program.audience ?? []
  const stepsById = new Map(program.steps.map((s) => [s.id, s]))
  const allOpen = outcomes.length > 0 && outcomes.every((o) => openIds.has(o.id))

  const toggle = (outcomeId: string) =>
    setOpenIds((cur) => {
      const next = new Set(cur)
      if (next.has(outcomeId)) next.delete(outcomeId)
      else next.add(outcomeId)
      return next
    })

  const handleEnrol = (summary: string, startDate: string) => {
    const first = !enrolment
    setEnrolment(enrolFiveMinsProgram(program.id, startDate, first ? ENROLLED_HEADCOUNT : 0))
    setDrawerOpen(false)
    if (first) setSuccessOpen(true)
    else show('success', `${summary} enrolled in this program`)
  }

  const scheduled = enrolment ? isFuture(enrolment.startsAt) : false

  return (
    <div className="programs-layout">
      <LeftSidebar />
      <main className="pgp-main">
        <div className="pgp">
          <Breadcrumb
            items={[
              { label: '5Mins Content Hub', onClick: () => navigate('/content-hub') },
              { label: 'Programs', onClick: () => navigate('/content-hub/programs') },
              { label: program.title },
            ]}
          />

          <header className="pgp-header">
            <div className="pgp-headline">
              {isNewProgram(program) && (
                <div className="pgp-badges">
                  <Badge type="new" />
                </div>
              )}
              <h2 className="pgp-title">{program.title}</h2>
              <p className="pgp-desc">{program.description}</p>
            </div>

            <div className="pgp-cta">
              {enrolment && (
                <Button variant="link" onClick={() => navigate(`/programs/${program.id}/overview`)}>
                  In Your Programs
                </Button>
              )}
              <Button onClick={() => setDrawerOpen(true)}>Enrol People</Button>
            </div>
          </header>

          <div className="pgp-stats">
            <StatTile
              icon={<Book1 color="var(--course-assessments)" variant="Linear" />}
              label="Courses"
              value={counts.courses}
            />
            <StatTile
              icon={<TaskSquare color="var(--lesson-quiz)" variant="Linear" />}
              label="Activities"
              value={counts.activities}
            />
            <StatTile
              icon={<Clock color="var(--text-warning)" variant="Linear" />}
              label="Time to complete"
              value={durationLabel(counts.minutes)}
            />
            {program.certificate.enabled && (
              <StatTile
                icon={<MedalStar color="var(--primary-600)" variant="Linear" />}
                label="Credentials"
                value={program.certificate.rule === 'pass-score' ? 'Certificate' : 'On completion'}
              />
            )}
          </div>

          <div className="pgp-columns">
            <div className="pgp-content">
              {/* Intro video and audience share one band: both answer "is this for my team?".
                  The video is a contained preview beside the audience, not a full-width banner. */}
              {(program.introVideo || audience.length > 0) && (
                <section className="pgp-outcomes" aria-labelledby="pgp-audience-title">
                  <h3 className="pgp-section-title" id="pgp-audience-title">
                    {audience.length > 0 ? 'Who this program is for' : 'About this program'}
                  </h3>
                  <div className="pgp-about">
                    {program.introVideo && (
                      <div className="pgp-video" role="group" aria-label={program.introVideo.title}>
                        <ScenarioMedia media={program.introVideo.media} />
                      </div>
                    )}
                    {audience.length > 0 && (
                      <ul className={`pgp-audience${program.introVideo ? ' pgp-audience--stacked' : ''}`}>
                        {audience.map((a) => (
                          <li key={a.title} className="pgp-audience__card">
                            <User size={24} color="var(--certificate-quiz)" variant="Linear" />
                            <div className="pgp-audience__text">
                              <h4 className="pgp-audience__title">{a.title}</h4>
                              <p className="pgp-audience__detail">{a.detail}</p>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </section>
              )}

              <section className="pgp-outcomes" aria-labelledby="pgp-outcomes-title">
                <div className="pgp-section-head">
                  <div>
                    <h3 className="pgp-section-title" id="pgp-outcomes-title">
                      Syllabus
                    </h3>
                    <p className="pgp-section-desc">
                      {[
                        plural(outcomes.length, 'outcome'),
                        plural(counts.courses, 'course'),
                        plural(counts.activities, 'activity', 'activities'),
                        program.certificate.enabled ? '1 certificate' : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                  <Button
                    variant="text"
                    onClick={() => setOpenIds(allOpen ? new Set() : new Set(outcomes.map((o) => o.id)))}
                  >
                    {allOpen ? 'Collapse All' : 'Expand All'}
                  </Button>
                </div>
                <ol className="pgp-outcome-list">
                  {outcomes.map((o, i) => (
                    <li key={o.id} className="pgp-outcome">
                      {/* The numbered rail doubles as the timeline: outcomes in the order learners meet them. */}
                      <span className="pgp-outcome__number" aria-hidden="true">
                        {i + 1}
                      </span>
                      <div className="pgp-outcome__main">
                        <OutcomeRow
                          outcome={o}
                          steps={o.stepIds.map((sid) => stepsById.get(sid)).filter((s): s is ProgramStep => !!s)}
                          open={openIds.has(o.id)}
                          onToggle={() => toggle(o.id)}
                        />
                        {i < outcomes.length - 1 ? <div className="pcd-divider" /> : null}
                      </div>
                    </li>
                  ))}
                </ol>
              </section>

              {program.instructors && program.instructors.length > 0 && (
                <section className="pgp-outcomes" aria-labelledby="pgp-instructors-title">
                  <h3 className="pgp-section-title" id="pgp-instructors-title">
                    Meet the instructors
                  </h3>
                  <div className="pgp-instructors">
                    {program.instructors.map((ins) => (
                      <InstructorCard
                        key={ins.name}
                        name={ins.name}
                        bio={ins.bio}
                        photo={ins.photo}
                        skills={ins.skills?.map((label) => ({ label, icon: getSkillIllustrationByName(label) }))}
                      />
                    ))}
                  </div>
                </section>
              )}

              {program.certificate.enabled && (
                <section className="pgp-outcomes" aria-labelledby="pgp-cert-title">
                  <div>
                    <h3 className="pgp-section-title" id="pgp-cert-title">
                      Certification
                    </h3>
                    <p className="pgp-section-desc">{certificateRuleText(program.certificate)}</p>
                  </div>
                  <ProgramCertificate unlocked={false} lockedTitle="Program certificate" />
                </section>
              )}
            </div>
          </div>
        </div>
      </main>

      <EnrolPeopleDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        launched={!!enrolment}
        onEnrol={handleEnrol}
      />

      <LaunchSuccessModal
        open={successOpen}
        onClose={() => setSuccessOpen(false)}
        title={`${program.title} is ${scheduled ? 'scheduled' : 'live'}`}
        sub={
          enrolment && scheduled
            ? `It starts on ${longDate(enrolment.startsAt)}. You can change release and due dates in Your Programs.`
            : 'Learners can start now. You can change release and due dates in Your Programs.'
        }
        onTrackProgress={() => navigate(`/programs/${program.id}/overview`, { state: { tab: 'Enrolments' } })}
      />

      <ToastContainer toasts={toasts} />
    </div>
  )
}

export default FiveMinsProgramPage
