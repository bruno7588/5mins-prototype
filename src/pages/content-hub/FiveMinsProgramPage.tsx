import { useState, type CSSProperties, type ReactNode } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowUp2, Award, Clock, Eye, Link21, MedalStar, PlayCircle } from 'iconsax-react'
import CollectionPlayIcon from '@/components/icons/CollectionPlayIcon'
import AssessmentIcon from '@/components/icons/AssessmentIcon'
import LeftSidebar from '@/components/LeftSidebar/LeftSidebar'
import Breadcrumb from '@/components/Breadcrumb/Breadcrumb'
import Button from '@/components/Button/Button'
import Collapse from '@/components/Collapse/Collapse'
import Tooltip from '@/components/Tooltip/Tooltip'
import EmptyState from '@/components/EmptyState/EmptyState'
import noResults from '@/assets/empty-state-illustrations/no-results.svg'
import ScenarioMedia from '@/components/ScenarioMedia/ScenarioMedia'
import { DEFAULT_PROGRAM_THEME, PROGRAM_THEMES } from '../programs/programThemes'
import ToastContainer, { useToast } from '@/components/Toast/Toast'
import { getAssessmentIllustration } from '@/assets/assessment-illustrations'
import EnrolProgramModal, { enrolledToast } from '../programs/components/EnrolProgramModal/EnrolProgramModal'
import LaunchSuccessModal from '../programs/components/LaunchSuccessModal/LaunchSuccessModal'
import ProgramStatusBadge from '../programs/components/ProgramStatusBadge/ProgramStatusBadge'
import {
  ACTIVITY_LABEL,
  durationLabel,
  enrolFiveMinsProgram,
  getFiveMinsEnrolment,
  getFiveMinsProgram,
  programCounts,
  programLifecycle,
  type ActivityStep,
  type CourseStep,
  type ProgramOutcome,
  type ProgramStep,
} from '../programs/programStore'
import type { SituationalTestData } from '../your-courses/components/SituationalTestDrawer/SituationalTestDrawer'
import '../programs/ProgramsAdmin.css' // .programs-layout shell
import '../courses/ProgramCourseDetails.css' // .pcd-section / .pcd-lesson: the course page's sections UI
import '@/components/CourseOutlineList/CourseOutlineList.css' // .cfo- lesson rows
import './FiveMinsProgramPage.css'

/** Mock headcount a first enrolment brings in (the overview's seeded learner table). */
const ENROLLED_HEADCOUNT = 28

/** Sample learner and date on the certificate preview (the signed-in learner, today). */
const CERT_LEARNER = 'Anthonny Wallace'
const CERT_DATE = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

function activityMeta(step: ActivityStep): string {
  const label = ACTIVITY_LABEL[step.assessmentType]
  if (step.assessmentType === 'situational-test') {
    const n = (step.data as SituationalTestData).questions.length
    return `${label} · ${plural(n, 'question')}`
  }
  return label
}

/** One course or activity inside an open outcome, as a course-page lesson card
 *  (ProgramCourseDetails .pcd-lesson). Read-only: 5Mins content is locked. */
function StepRow({ step }: { step: ProgramStep }) {
  // A situational test opens, like a course card, to show its brief.
  if (step.type === 'activity' && step.assessmentType === 'situational-test') {
    return (
      <ExpandableCard
        id={step.id}
        media={<img className="pcd-sit__art pgp-step__art" src={getAssessmentIllustration(step.assessmentType, 'desktop')} alt="" />}
        title={step.title}
        meta={activityMeta(step)}
        showLabel="Show brief"
        hideLabel="Hide brief"
      >
        <div className="pgp-brief">
          <span className="pgp-brief__label">Brief</span>
          <p className="pgp-brief__text">{(step.data as SituationalTestData).brief}</p>
        </div>
      </ExpandableCard>
    )
  }
  if (step.type === 'activity') {
    return (
      <article className="pcd-lesson pgp-activity">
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
  return <CourseRow course={step as CourseStep} />
}

/** Placeholder outline: course steps carry a lesson count and total time, not lesson titles.
 *  An assessment follows every third lesson, as in a course outline. */
function courseOutline(course: CourseStep) {
  const minutes = Math.max(1, Math.round(course.durationMinutes / course.lessonCount))
  const items: { id: string; kind: 'lesson' | 'assessment'; title: string; meta: string }[] = []
  for (let i = 1; i <= course.lessonCount; i++) {
    items.push({ id: `${course.id}-l${i}`, kind: 'lesson', title: `${course.title}: part ${i}`, meta: `Lesson · ${durationLabel(minutes)}` })
    if (i % 3 === 0 && i < course.lessonCount) {
      items.push({ id: `${course.id}-a${i / 3}`, kind: 'assessment', title: `Check your understanding ${i / 3}`, meta: 'Assessment · 5 questions' })
    }
  }
  return items
}

/** A card that opens, inside itself, to more detail: a course's lessons, a situational test's brief.
 *  The whole card hovers and opens; the title and chevron are the keyboard controls, and their
 *  clicks bubble up to the card, so they have no handler of their own. Read-only: 5Mins content is locked. */
function ExpandableCard({
  id,
  media,
  title,
  meta,
  showLabel,
  hideLabel,
  children,
}: {
  id: string
  media: ReactNode
  title: string
  meta: ReactNode
  showLabel: string
  hideLabel: string
  children: ReactNode
}) {
  const [open, setOpen] = useState(false)
  const panelId = `pgp-card-${id}`
  const chevronLabel = open ? hideLabel : showLabel
  return (
    <article className="pcd-lesson pgp-course" onClick={() => setOpen((o) => !o)}>
      <div className="pgp-course__header">
        {media}
        <div className="pcd-lesson__info">
          <h5 className="pcd-lesson__title">
            <button type="button" className="pgp-course__title" aria-expanded={open} aria-controls={panelId}>
              {title}
            </button>
          </h5>
          <span className="pcd-lesson__metatext pgp-course__meta">{meta}</span>
        </div>
        <Tooltip text={chevronLabel} position="Top" icon={false}>
          <button type="button" className="pgp-course__chevron" aria-label={chevronLabel} aria-expanded={open} aria-controls={panelId}>
            <span className={`pcd-section__chevron${open ? '' : ' pcd-section__chevron--closed'}`}>
              <ArrowUp2 size={20} color="var(--text-secondary)" variant="Linear" />
            </span>
          </button>
        </Tooltip>
      </div>
      <Collapse open={open}>
        <div id={panelId}>{children}</div>
      </Collapse>
    </article>
  )
}

function CourseRow({ course }: { course: CourseStep }) {
  return (
    <ExpandableCard
      id={course.id}
      media={<div className="pcd-lesson__thumb pgp-step__thumb">{course.thumbnail && <img src={course.thumbnail} alt="" />}</div>}
      title={course.title}
      meta={
        // Learner course card metadata (WorkspaceCourseCard): play + lessons, clock + time.
        <>
          <span className="pgp-course__metaitem">
            <PlayCircle size={16} color="var(--text-secondary)" variant="Linear" />
            {plural(course.lessonCount, 'lesson')}
          </span>
          <span className="pgp-course__metaitem">
            <Clock size={16} color="var(--text-secondary)" variant="Linear" />
            {durationLabel(course.durationMinutes)}
          </span>
        </>
      }
      showLabel="Show lessons"
      hideLabel="Hide lessons"
    >
      {/* The Course Outline list (CourseOutlineList, .cfo-), read-only: no row opens. */}
      <ol className="cfo-list pgp-course__lessons">
          {courseOutline(course).map((l) => (
            <li key={l.id} className="cfo-item cfo-item--open">
              <div className="cfo-row">
                <span className="cfo-row__icon" aria-hidden="true">
                  {l.kind === 'lesson' ? (
                    <PlayCircle size={16} color="var(--text-primary)" variant="Bold" />
                  ) : (
                    <AssessmentIcon size={16} color="var(--text-primary)" variant="Bold" />
                  )}
                </span>
                <span className="cfo-row__info">
                  <span className="cfo-row__title">{l.title}</span>
                  <span className="cfo-row__meta">{l.meta}</span>
                </span>
              </div>
            </li>
          ))}
      </ol>
    </ExpandableCard>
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

  const outcomes = program.outcomes ?? []
  const stepsById = new Map(program.steps.map((s) => [s.id, s]))
  const allOpen = outcomes.length > 0 && outcomes.every((o) => openIds.has(o.id))

  const toggle = (outcomeId: string) =>
    setOpenIds((cur) => {
      const next = new Set(cur)
      if (next.has(outcomeId)) next.delete(outcomeId)
      else next.add(outcomeId)
      return next
    })

  const handleEnrol = (summary: string, startDate: string, personIds: string[]) => {
    const first = !enrolment
    setEnrolment(enrolFiveMinsProgram(program.id, startDate, first ? ENROLLED_HEADCOUNT : personIds.length))
    setDrawerOpen(false)
    if (first) setSuccessOpen(true)
    else show('success', enrolledToast(summary, startDate))
  }

  /** The page actions, shown in the header and again at the end of the page. */
  const counts = programCounts(program)
  // The program's onboarding gradient, read by the header and the certificate (CSS).
  const theme = PROGRAM_THEMES[program.theme ?? DEFAULT_PROGRAM_THEME]
  const themeVars = {
    '--pgp-theme-light': `url(${theme.light})`,
    '--pgp-theme-dark': `url(${theme.dark})`,
  } as CSSProperties
  const preview = () => navigate(`/programs/${program.id}`)
  const previewIcon = <Eye size={20} color="currentColor" variant="Linear" />
  /* The main button follows the state. Not enrolled: Enrol People. Enrolled (Live or Scheduled):
     Manage Program, which opens the program in Your Programs; more people are enrolled there. */
  const actions = (end = false) => (
    <div className={`pgp-cta${end ? ' pgp-cta--end' : ''}`}>
      {enrolment ? (
        <Button onClick={() => navigate(`/programs/${program.id}/overview`)}>Manage Program</Button>
      ) : (
        <Button onClick={() => setDrawerOpen(true)}>Enrol People</Button>
      )}
      <Button hierarchy="secondary" icon={previewIcon} onClick={preview}>
        Preview
      </Button>
    </div>
  )

  return (
    <div className="programs-layout">
      <LeftSidebar />
      <main className="pgp-main">
        <div className="pgp" style={themeVars}>
          <Breadcrumb
            items={[
              { label: '5Mins Content Hub', onClick: () => navigate('/content-hub') },
              { label: 'Programs', onClick: () => navigate('/content-hub/programs') },
              { label: program.title },
            ]}
          />

          {/* Hero (Figma 4301:175981): what the program is and the actions on the left, the intro video on the right. */}
          <header className="pgp-header">
            <div className="pgp-hero__main">
              <div className="pgp-hero__body">
                <div className="pgp-headline">
                  <div className="pgp-title-row">
                    <h2 className="pgp-title">{program.title}</h2>
                    {/* Enrolled: the same status badge as the Your Programs list (Scheduled or Live). */}
                    {enrolment && <ProgramStatusBadge status={programLifecycle(enrolment)} />}
                  </div>
                  <p className="pgp-desc">{program.description}</p>
                  <ul className="pgp-meta">
                    <li>
                      <span className="pgp-meta__icon" aria-hidden="true">
                        <CollectionPlayIcon size={18.43} />
                      </span>
                      {plural(counts.courses, 'course')}
                    </li>
                    <li>
                      <Clock size={16} variant="Linear" color="currentColor" aria-hidden="true" />
                      {durationLabel(counts.minutes)}
                    </li>
                    {program.certificate.enabled && (
                      <li>
                        <MedalStar size={16} variant="Linear" color="currentColor" aria-hidden="true" />
                        Certificate
                      </li>
                    )}
                  </ul>
                </div>
                {actions()}
              </div>
            </div>
            {program.introVideo && (
              <div className="pgp-video" role="group" aria-label={program.introVideo.title}>
                <ScenarioMedia media={program.introVideo.media} />
              </div>
            )}
          </header>

          <div className="pgp-columns">
            <div className="pgp-content">
              <section className="pgp-outcomes" aria-labelledby="pgp-outcomes-title">
                <div className="pgp-section-head">
                  <div>
                    <h3 className="pgp-section-title" id="pgp-outcomes-title">
                      What's inside
                    </h3>
                  </div>
                  <Button
                    hierarchy="text"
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
                      </div>
                    </li>
                  ))}
                </ol>
              </section>

              {/* Certificate preview (Figma 4297:172891): the program name on the certificate a learner earns. */}
              {program.certificate.enabled && (
                <section className="pgp-cert" aria-labelledby="pgp-cert-title">
                  <div className="pgp-cert__paper" role="img" aria-label={`Program certificate: ${program.title}`}>
                    <div className="pgp-cert__body" aria-hidden="true">
                      <p className="pgp-cert__label">Program Certificate</p>
                      <p className="pgp-cert__title">{program.title}</p>
                      <p className="pgp-cert__label">Issued to</p>
                      <p className="pgp-cert__name">{CERT_LEARNER}</p>
                    </div>
                    <dl className="pgp-cert__footer" aria-hidden="true">
                      <div>
                        <dt>Date of issue</dt>
                        <dd>{CERT_DATE}</dd>
                      </div>
                      <div>
                        <dt>Certificate ID</dt>
                        <dd>7897hkiyu79479hf</dd>
                      </div>
                    </dl>
                    <span className="pgp-cert__powered" aria-hidden="true">
                      Powered by
                    </span>
                  </div>
                  <div className="pgp-cert__intro">
                    <h3 className="pgp-section-title" id="pgp-cert-title">
                      A certificate worth sharing
                    </h3>
                    <ul className="pgp-cert__points">
                      <li className="pgp-cert__point">
                        <span className="pgp-cert__point-icon" aria-hidden="true">
                          <Award size={24} variant="Linear" color="currentColor" />
                        </span>
                        <span className="pgp-cert__point-text">
                          <span className="pgp-cert__point-title">Earned, not just completed</span>
                          <span className="pgp-cert__point-desc">
                            {program.certificate.rule === 'pass-score'
                              ? `Learners complete every course and score ${program.certificate.passScore ?? 80}% or more on each situational test.`
                              : 'Learners complete every course and activity.'}
                          </span>
                        </span>
                      </li>
                      <li className="pgp-cert__point">
                        <span className="pgp-cert__point-icon" aria-hidden="true">
                          <Link21 size={24} variant="Linear" color="currentColor" />
                        </span>
                        <span className="pgp-cert__point-text">
                          <span className="pgp-cert__point-title">Demonstrate your competency and help accelerate your career</span>
                          <span className="pgp-cert__point-desc">
                            A link for LinkedIn instead of a PDF
                          </span>
                        </span>
                      </li>
                    </ul>
                  </div>
                </section>
              )}
              {actions(true)}
            </div>
          </div>
        </div>
      </main>

      {/* Mounted only while open, so every Enrol People starts fresh (as on a course). */}
      {drawerOpen && (
        <EnrolProgramModal
          open
          onClose={() => setDrawerOpen(false)}
          programTitle={program.title}
          launched={!!enrolment}
          onEnrol={handleEnrol}
        />
      )}

      <LaunchSuccessModal
        open={successOpen}
        onClose={() => setSuccessOpen(false)}
        onTrackProgress={() => navigate(`/programs/${program.id}/overview`, { state: { tab: 'Enrolments' } })}
      />

      <ToastContainer toasts={toasts} />
    </div>
  )
}

export default FiveMinsProgramPage
