import WebAppTopNav from '@/components/WebAppTopNav/WebAppTopNav'
import { Fragment, useEffect, useState } from 'react'
import LearnerMobileNav from '@/components/LearnerMobileNav/LearnerMobileNav'
import { useNavigate, useLocation, useParams } from 'react-router-dom'
import { ENGLISH, languageByCode, openPreview, useContentLanguageState, usePreview } from '@/data/contentLanguage'
import { PreviewLanguageDropdown, PreviewLanguageNotices } from '@/components/PreviewLanguage/PreviewLanguage'
import {
  ArchiveAdd,
  ArrowLeft2,
  ArrowUp2,
  CalendarAdd,
  Clock,
  TickCircle,
  Lock,
  PlayCircle,
  Share,
  Eye,
} from 'iconsax-react'
import { Logo, learnerSideItems } from '../my-team/MyTeam'
import ProfileMenu from '../../components/ProfileMenu/ProfileMenu'
import Badge from '../../components/Badge/Badge'
import Breadcrumb from '../../components/Breadcrumb/Breadcrumb'
import Collapse from '../../components/Collapse/Collapse'
import ResourceCard from '@/components/ResourceCard/ResourceCard'
import ToastContainer, { useToast } from '@/components/Toast/Toast'
import '../my-team/MyTeam.css'
import '../workspace/Workspace.css'
import './ProgramCourseDetails.css'
import { getCourseSituationalTests } from '@/data/courseFeed'
import { getAssessmentIllustration } from '@/assets/assessment-illustrations'
import { getCourseDetail, findProgramForCourse, type CourseLesson, type CourseResourceItem } from './mockCourse'
import PhoneFrame from '../../components/mobile/PhoneFrame/PhoneFrame'
import QuizHeader from '../quiz-lab/components/QuizHeader'
import MatchPairsPartial from '../quiz-lab/formats/MatchPairsPartial'
import FillBlank from '../quiz-lab/formats/FillBlank'
import Categorization from '../quiz-lab/formats/Categorization'
import SequencingDnd from '../quiz-lab/formats/SequencingDnd'
import { TYPE_CONFIG } from '../../data/interactiveQuestions'
import type { CoursePreviewPayload } from '../your-courses/previewCourse'
import '../quiz-lab/quiz-lab.css'
import jewelsIllustration from '../../assets/programs/jewels.svg'
import certificateIllustration from '../../assets/programs/certificate.svg'
import { getProgressIllustration } from '@/assets/progress-illustrations'
import AdminMenuItem from '@/components/AdminMenuItem/AdminMenuItem'
import ConfirmModal from '@/components/ConfirmModal/ConfirmModal'
import Button from '@/components/Button/Button'
import Tabs from '@/components/Tabs/Tabs'
import ProgressBar from '@/components/ProgressBar/ProgressBar'
import CompanyImageMotion from '@/components/CompanyImageMotion/CompanyImageMotion'
import { useCompanyImage } from '@/data/companyImage'
import CourseCertificateCard from './components/CourseCertificateCard/CourseCertificateCard'
import CertificateReady from './components/CertificateReady/CertificateReady'
import SignOffCard from './components/SignOffCard/SignOffCard'
import SignOffModal from './components/SignOffModal/SignOffModal'
import { CERTIFICATE_COMPANY, FittedCourseCertificate } from './components/CourseCertificate/CourseCertificate'
import { earnedCpdHours, getCourseRule, useCourseRules, validUntil } from '@/data/courseValidity'
import { DEMO_COMPLETION_DATE, courseCpdLine, courseCpdText } from '@/data/cpd'
import {
  SIGN_OFF_LEARNER,
  courseProgressWithSignOff,
  signOffState,
  useSignOff,
} from '@/data/trainerSignOff'
import { useDownload } from '@/hooks/useDownload'
import { courseEvents, sortedSessions, sessionDayLabel, sessionTimeRange, moreSuffix, useEventsState } from '@/data/events'
import { DateTile } from '@/pages/event-admin/EventBits'
import { LearnerCardAction, myInvite } from '@/pages/events/learnerEvents'
import EventDetailsDrawer from '@/pages/workspace/EventDetailsDrawer'

function LessonCard({ lesson, started, onOpen }: { lesson: CourseLesson; started?: boolean; onOpen?: () => void }) {
  const isLocked = lesson.state === 'locked'
  const companyImage = useCompanyImage()
  const resourceCount = lesson.resources?.length ?? 0
  return (
    <article
      className={`pcd-lesson${isLocked ? ' pcd-lesson--locked' : ''}${onOpen ? ' pcd-lesson--openable' : ''}`}
      role={onOpen ? 'button' : undefined}
      tabIndex={onOpen ? 0 : undefined}
      onClick={onOpen}
      onKeyDown={
        onOpen
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                onOpen()
              }
            }
          : undefined
      }
    >
      {lesson.state === 'active' ? (
        <button type="button" className="pcd-tooltip">
          {started ? 'Continue Here!' : 'Start Here!'}
        </button>
      ) : null}
      <div className="pcd-lesson__thumb">
        <img src={lesson.thumbnail || companyImage.src} alt="" />
        {!lesson.thumbnail && <CompanyImageMotion />}
        <span className="pcd-lesson__tag">
          <PlayCircle size={20} color="var(--text-secondary)" variant="Bold" />
        </span>
      </div>
      <div className="pcd-lesson__info">
        <h4 className="pcd-lesson__title">{lesson.title}</h4>
        <div className="pcd-lesson__meta">
          <span className="pcd-lesson__metatext">{lesson.meta}</span>
          {resourceCount > 0 && (
            /* A marker only (DES-334): the learner opens the lesson to get the files. */
            <span className="pcd-lesson__resources-count">
              <span aria-hidden="true">·</span>
              {resourceCount} {resourceCount === 1 ? 'resource' : 'resources'}
            </span>
          )}
          {isLocked ? (
            <Lock size={24} color="var(--text-disabled)" variant="Bold" />
          ) : (
            <ProgressBar
              value={lesson.progress ?? 0}
              complete={lesson.state === 'done'}
              surface="card"
              height={4}
              width={96}
              label={`${lesson.title} progress`}
            />
          )}
        </div>
      </div>
    </article>
  )
}

function ProgramCourseDetails() {
  const navigate = useNavigate()
  const location = useLocation()
  const { id } = useParams<{ id: string }>()

  /* The course builder's Preview hands the draft over in router state rather
     than saving it — the admin may be previewing a course that doesn't exist
     yet. Everything below renders the same either way. */
  const preview = (location.state as { preview?: CoursePreviewPayload } | null)?.preview ?? null
  /* The admin course page's Preview: the published course as a learner sees it,
     not started, with a banner that says progress here does not count. */
  const adminPreview = (location.state as { adminPreview?: { title: string } } | null)?.adminPreview ?? null
  const course =
    preview?.course ??
    (adminPreview ? { ...getCourseDetail(id), title: adminPreview.title, progress: 0 } : getCourseDetail(id))
  /* The program breadcrumb only when the learner came from that program's page;
     the same course opened from Your Workspace is a standalone course. */
  const fromProgram = !!(location.state as { fromProgram?: boolean } | null)?.fromProgram
  const program = preview || !fromProgram ? undefined : findProgramForCourse(id)

  const [openQuizId, setOpenQuizId] = useState<number | null>(null)
  /* Course events: the learner's events for this course, after the lessons. */
  const eventsState = useEventsState()
  const [eventId, setEventId] = useState<string | null>(null)
  const openQuiz = openQuizId === null ? null : preview?.questions[openQuizId] ?? null

  const [tab, setTab] = useState<'course' | 'about' | 'resources'>('course')
  const resources = course.resources ?? []
  const { toasts, show: showToast } = useToast()
  const download = useDownload((message) => showToast('success', message))
  /* DES-383: the admin preview keeps one language for the course page and the player. */
  useEffect(() => {
    if (adminPreview && id) openPreview(id)
  }, [adminPreview, id])
  const contentLanguages = useContentLanguageState()
  const previewLanguage = usePreview()
  const previewLanguageNote =
    contentLanguages.enabled && !previewLanguage.failed && previewLanguage.language !== ENGLISH.code
      ? `${languageByCode(previewLanguage.language).english} is used in the lesson subtitles, quizzes and assessments. Menus and buttons stay in English.`
      : null
  /* In the admin preview each row opens in the player, as in production. */
  const feedPath = (query: string) => `/courses/${id}/feed?${query}${adminPreview ? '&preview=1' : ''}`
  /* The prototype has no files behind these cards, so a download is a toast; links open. */
  const openResource = (resource: CourseResourceItem) =>
    resource.url
      ? window.open(resource.url, '_blank', 'noopener,noreferrer')
      : showToast('success', `Downloading ${resource.title}`)
  const [open, setOpen] = useState<Record<string, boolean>>(
    () => Object.fromEntries(course.sections.map((s) => [s.id, true])),
  )
  const toggle = (sid: string) => setOpen((o) => ({ ...o, [sid]: !o[sid] }))

  /* DES-335: a course with a trainer sign-off ends with it. The sign-off is the
     last step, so the course reads under 100% and the certificate stays locked
     until the licence holder signs. */
  const signOff = useSignOff(course.id)
  const courseRules = useCourseRules()
  const cpdLine = courseCpdLine(courseRules[course.title] ?? getCourseRule(course.title), course.title, course.status)
  const needsSignOff = !!course.requiresSignOff
  const lessonTotal = course.sections.reduce((n, s) => n + s.lessons.length, 0)
  // Any lesson done: the next-lesson bubble says Continue rather than Start.
  const started = course.sections.some((s) => s.lessons.some((l) => l.state === 'done'))
  const progress = needsSignOff
    ? courseProgressWithSignOff(course.progress, lessonTotal, !!signOff)
    : course.progress
  const [signOffOpen, setSignOffOpen] = useState(false)
  /* The "Congratulations" takeover shown once the sign-off completes the course. */
  const [certReadyOpen, setCertReadyOpen] = useState(false)
  const [certificateOpen, setCertificateOpen] = useState(false)

  return (
    <div className="mt-app">
      {/* Preview mode needs its own way out — the learner chrome has no route
          back to the builder the admin came from. */}
      {preview && (
        <div className="pcd-previewbar">
          <span className="pcd-previewbar__label">
            <Badge type="informative" label="Preview" />
            <span>This is how learners will see the course</span>
          </span>
          <button type="button" className="pcd-previewbar__back" onClick={() => navigate(-1)}>
            <ArrowLeft2 size={16} color="currentColor" variant="Linear" />
            Back to Editing
          </button>
        </div>
      )}
      {openQuiz && (
        <div className="pcd-quizstage" role="dialog" aria-modal="true" aria-label="Assessment preview">
          <PhoneFrame>
            <div className="ql-quizview">
              <QuizHeader
                label={TYPE_CONFIG[openQuiz.type].label}
                used={1}
                total={3}
                onClose={() => setOpenQuizId(null)}
              />
              {openQuiz.type === 'match-pairs' ? (
                <MatchPairsPartial question={openQuiz} />
              ) : openQuiz.type === 'fill-blank' ? (
                <FillBlank question={openQuiz} formatKey="fill-blank" />
              ) : openQuiz.type === 'categorization' ? (
                <Categorization question={openQuiz} formatKey="categorization" />
              ) : (
                <SequencingDnd question={openQuiz} />
              )}
            </div>
          </PhoneFrame>
        </div>
      )}
      <WebAppTopNav live />

      <div className="mt-main">
        <aside className="mt-side">
          <nav className="mt-side__menu">
            {learnerSideItems.map(({ label, icon: Icon, path }) => {
              const isActive = !!path && location.pathname === path
              return (
                <button
                  key={label}
                  type="button"
                  className={`mt-side__item${isActive ? ' mt-side__item--active' : ''}`}
                  onClick={path ? () => navigate(path) : undefined}
                >
                  <Icon size={24} color={isActive ? 'var(--brand-selected, var(--selected))' : 'var(--brand-nav, var(--text-secondary))'} variant="Bold" />
                  <span>{label}</span>
                </button>
              )
            })}
            <AdminMenuItem />
          </nav>

          <ProfileMenu />

          <div className="mt-side__powered">
            <span>Powered by</span>
            <Logo size={12} />
          </div>
        </aside>

        <section className="mt-body pcd-body">
          <div className="pcd-cover" aria-hidden style={{ backgroundImage: `url(${course.thumbnail})` }} />

          <div className="pcd-content">
            {/* Header */}
            <header className="pcd-header">
              {adminPreview && (
                <div className="pcd-preview-banner" role="status">
                  <div className="pcd-preview-banner__row">
                    <span className="pcd-preview-banner__text">
                      <Eye size={16} color="currentColor" variant="Bold" />
                      <span className="pcd-preview-banner__copy">
                        <span>Preview mode - Your progress here won't affect your enrolment or analytics.</span>
                        {/* DES-383: tell the Admin why the page stays in English in another language. */}
                        {previewLanguageNote && <span>{previewLanguageNote}</span>}
                      </span>
                    </span>
                    {/* DES-383: the Admin sees the course in a content language. It never
                        changes the Admin's own Content Language setting. */}
                    <PreviewLanguageDropdown />
                  </div>
                </div>
              )}
              {/* The failed-change warning sits below the banner, in the header (Figma 9381:7941). */}
              {adminPreview && <PreviewLanguageNotices />}
              {program && (
                <Breadcrumb
                  items={[
                    { label: program.title, onClick: () => navigate(`/programs/${program.id}`) },
                    { label: course.title },
                  ]}
                />
              )}
              <div className="pcd-header__top">
                <div className="pcd-header__info">
                  <span className="pcd-meta__item">
                    <PlayCircle size={16} color="var(--text-tertiary)" variant="Linear" />
                    <span>{course.lessonCount} lessons</span>
                  </span>
                  <span className="pcd-meta__item">
                    <Clock size={16} color="var(--text-tertiary)" variant="Linear" />
                    <span>{course.durationLabel}</span>
                  </span>
                  {signOff ? (
                    <Badge type="success" icon label="Completed" />
                  ) : (
                    <Badge type="warning" icon label={course.statusLabel} />
                  )}
                </div>
                <div className="pcd-header__actions">
                  <button type="button" className="pcd-iconbtn" aria-label="Save">
                    <ArchiveAdd size={20} color="var(--text-primary)" variant="Linear" />
                  </button>
                  <button type="button" className="pcd-iconbtn" aria-label="Share">
                    <Share size={20} color="var(--text-primary)" variant="Linear" />
                  </button>
                  <button type="button" className="pcd-iconbtn" aria-label="Add to calendar">
                    <CalendarAdd size={20} color="var(--text-primary)" variant="Linear" />
                  </button>
                </div>
              </div>

              <div className="pcd-header__title">
                <h2 className="pcd-title">{course.title}</h2>
                <div className="pcd-helper">
                  <span className="pcd-helper__item">
                    <img className="pcd-helper__icon" src={jewelsIllustration} alt="" />
                    <span>Earn {course.jewels} jewels</span>
                  </span>
                  <span className="pcd-helper__item">
                    <img className="pcd-helper__icon" src={certificateIllustration} alt="" />
                    <span>Certificate of completion</span>
                  </span>
                  {cpdLine && (
                    <span className="pcd-helper__item">
                      <img className="pcd-helper__icon" src={getProgressIllustration('cpd')} alt="" />
                      <span>{courseCpdText(cpdLine)}</span>
                    </span>
                  )}
                  <span className="pcd-helper__item">
                    <TickCircle size={20} color="var(--text-tertiary)" variant="Linear" />
                    <span>
                      Pass score <strong className="pcd-helper__value">{course.passScore}%</strong>
                    </span>
                  </span>
                </div>
              </div>

              <div className="pcd-progress">
                <ProgressBar value={progress} surface="card" label="Course progress" />
                <span className="pcd-progress__pct">{progress}%</span>
              </div>
            </header>

            <Tabs
              items={[
                { key: 'course', label: 'Course' },
                { key: 'about', label: 'About' },
                { key: 'resources', label: 'Resources', counter: resources.length > 0 ? resources.length : undefined },
              ]}
              activeKey={tab}
              onChange={(key) => setTab(key as typeof tab)}
              ariaLabel="Course sections"
            />

            {/* Course outline */}
            {tab === 'course' ? (
              <div className="pcd-outline">
                {/* The course opens with its situational test (Course feed Figma
                    17024:78110); the row opens the feed. Not in the builder's preview,
                    which has no saved course to play. */}
                {!preview ? (
                  <>
                    <div className="pcd-section">
                      <h3 className="pcd-section__name pcd-sit__heading">Situational tests</h3>
                      {/* One row per test (video, audio, image); each opens the feed at
                          that test. */}
                      {getCourseSituationalTests(id).map((test, n) => (
                        <article
                          key={test.id}
                          className="pcd-lesson pcd-lesson--openable"
                          role="button"
                          tabIndex={0}
                          onClick={() => navigate(feedPath(`test=${n + 1}`))}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault()
                              navigate(feedPath(`test=${n + 1}`))
                            }
                          }}
                        >
                          <img
                            className="pcd-sit__art"
                            src={getAssessmentIllustration('situational-test', 'desktop')}
                            width={56}
                            height={56}
                            alt=""
                          />
                          <div className="pcd-lesson__info">
                            <h4 className="pcd-lesson__title">{test.title}</h4>
                            {/* Supporting text under the title; not the meta row, whose last
                                child is pushed to the far right for the progress track. */}
                            <span className="pcd-lesson__metatext">Situational test</span>
                          </div>
                        </article>
                      ))}
                    </div>
                    <div className="pcd-divider" />
                  </>
                ) : null}
                {course.sections.map((section, idx) => (
                  <Fragment key={section.id}>
                    <div className="pcd-section">
                      <button
                        type="button"
                        className="pcd-section__header"
                        onClick={() => toggle(section.id)}
                        aria-expanded={open[section.id]}
                      >
                        <span className="pcd-section__headline">
                          <span className="pcd-section__name">{section.name}</span>
                          <span className="pcd-section__summary">{section.summary}</span>
                        </span>
                        <span className={`pcd-section__chevron${open[section.id] ? '' : ' pcd-section__chevron--closed'}`}>
                          <ArrowUp2 size={20} color="var(--text-secondary)" variant="Linear" />
                        </span>
                      </button>
                      <Collapse open={open[section.id]}>
                        <div className="pcd-section__lessons">
                          {section.lessons.map((lesson) => (
                            <LessonCard
                              key={lesson.id}
                              lesson={lesson}
                              started={started}
                              onOpen={
                                lesson.questionId !== undefined
                                  ? () => setOpenQuizId(lesson.questionId!)
                                  : adminPreview
                                    ? () => navigate(feedPath(`lesson=${lesson.id}`))
                                    : undefined
                              }
                            />
                          ))}
                        </div>
                      </Collapse>
                    </div>
                    {idx < course.sections.length - 1 ? <div className="pcd-divider" /> : null}
                  </Fragment>
                ))}
{!preview && courseEvents(eventsState, course.title).length > 0 ? (
                  <>
                    <div className="pcd-divider" />
                    <div className="pcd-section">
                      <h3 className="pcd-section__name pcd-sit__heading">Events</h3>
                      {courseEvents(eventsState, course.title).map((ev) => {
                        const [first] = sortedSessions(ev)
                        return (
                          <article
                            key={ev.id}
                            className="pcd-lesson pcd-lesson--openable"
                            role="button"
                            tabIndex={0}
                            aria-label={ev.title}
                            onClick={() => setEventId(ev.id)}
                            onKeyDown={(e) => {
                              if (e.target !== e.currentTarget) return
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault()
                                setEventId(ev.id)
                              }
                            }}
                          >
                            {first && <DateTile session={first} image={ev.themeImage} />}
                            <div className="pcd-lesson__info">
                              <h4 className="pcd-lesson__title">{ev.title}</h4>
                              {first && (
                                <span className="pcd-lesson__metatext">
                                  {sessionDayLabel(first)}
                                  {moreSuffix(ev.sessions.length, 'session')} · {sessionTimeRange(first)}
                                </span>
                              )}
                            </div>
                            {/* Shows the learner's state; the click opens the event drawer. */}
                            <LearnerCardAction state={eventsState} event={ev} />
                          </article>
                        )
                      })}
                    </div>
                  </>
                ) : null}
                {needsSignOff ? (
                  <>
                    <div className="pcd-divider" />
                    <SignOffCard
                      state={signOffState(
                        course.progress,
                        signOff,
                        courseEvents(eventsState, course.title).every((ev) => myInvite(eventsState, ev.id)?.attendance === 'attended'),
                      )}
                      record={signOff}
                      onStart={() => setSignOffOpen(true)}
                    />
                    <section className="pcd-signoff" aria-labelledby="pcd-certification-title">
                      <h2 id="pcd-certification-title" className="pcd-signoff__title">
                        Certification
                      </h2>
                      <CourseCertificateCard unlocked={!!signOff} onGetCertificate={() => setCertificateOpen(true)} />
                    </section>
                  </>
                ) : null}
              </div>
            ) : tab === 'resources' && resources.length > 0 ? (
              /* The same ResourceCard the admin sees in Create Course → Resources. */
              <div className="pcd-resources">
                {resources.map((r) => (
                  <ResourceCard
                    key={r.id}
                    type={r.type}
                    title={r.title}
                    size={r.size}
                    onOpen={() => openResource(r)}
                  />
                ))}
              </div>
            ) : (
              <div className="pcd-empty">Nothing here yet.</div>
            )}
          </div>
        </section>
      </div>
      <LearnerMobileNav />
      {signOffOpen ? (
        <SignOffModal
          courseId={course.id}
          onClose={() => setSignOffOpen(false)}
          onSigned={() => {
            setSignOffOpen(false)
            setCertReadyOpen(true)
          }}
        />
      ) : null}
      <EventDetailsDrawer open={eventId !== null} eventId={eventId} onClose={() => setEventId(null)} />
      {certReadyOpen ? (
        <CertificateReady
          courseTitle={course.title}
          onClose={() => setCertReadyOpen(false)}
          onGetCertificate={() => {
            setCertReadyOpen(false)
            setCertificateOpen(true)
          }}
        />
      ) : null}
      <ConfirmModal
        open={certificateOpen && !!signOff}
        onClose={() => setCertificateOpen(false)}
        className="pcd-cert-modal"
        ariaLabel="Course certificate"
        closable
      >
        <h2 className="pcd-cert-modal__title">Your certificate</h2>
        {/* Scaled to fit the window. Reserved: overlay and panel padding (2 x 48px) across;
            the same plus the title, two 20px gaps and the button (208px) down. */}
        <FittedCourseCertificate
          reservedWidth={96}
          reservedHeight={208}
          companyName={CERTIFICATE_COMPANY}
          learnerName={SIGN_OFF_LEARNER.name}
          courseTitle={course.title}
          issuedOn={signOff?.signedAt ?? new Date().toISOString()}
          validUntil={validUntil((signOff?.signedAt ?? new Date().toISOString()).slice(0, 10), getCourseRule(course.title).validityMonths)}
          cpdHours={earnedCpdHours(course.title, signOff?.signedAt.slice(0, 10) ?? DEMO_COMPLETION_DATE)}
          signOff={signOff}
        />
        <Button
          hierarchy="primary"
          className="pcd-cert-modal__cta"
          data-autofocus
          loading={download.isBusy('certificate')}
          loadingLabel="Download Certificate"
          onClick={() => download.start('certificate', 'Certificate downloaded')}
        >
          Download Certificate
        </Button>
      </ConfirmModal>
      <ToastContainer toasts={toasts} />
    </div>
  )
}

export default ProgramCourseDetails
