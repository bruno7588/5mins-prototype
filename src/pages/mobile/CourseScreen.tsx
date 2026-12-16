import { useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { getCourseRule, useCourseRules } from '@/data/courseValidity'
import { courseCpdLine, cpdCardLabel } from '@/data/cpd'
import { ArchiveAdd, ArrowLeft, Clock, InfoCircle, Lock, PlayCircle, Send2, TickCircle } from 'iconsax-react'
import { MobileStatusBar } from '@/components/mobile/TopNav/TopNav'
import MobileLessonCard from '@/components/mobile/LessonCard/LessonCard'
import MobileAssessmentCard from '@/components/mobile/AssessmentCard/AssessmentCard'
import ResourceCard from '@/components/ResourceCard/ResourceCard'
import Button from '@/components/Button/Button'
import Badge from '@/components/Badge/Badge'
import { ARRIVE, arriveTransition } from '@/components/AIWorkingCard/arrive'
import { getCourseDetail } from '@/pages/courses/mockCourse'
import { getCourseSituationalTests } from '@/data/courseFeed'
import {
  courseProgressWithSignOff,
  signOffState,
  useSignOff,
} from '@/data/trainerSignOff'
import jewelsIllustration from '@/assets/programs/jewels.svg'
import certificateIllustration from '@/assets/programs/certificate.svg'
import { getProgressIllustration } from '@/assets/progress-illustrations'
import penNib from '@/assets/sign-off/pen-nib.svg'
import courseMedallion from '@/assets/sign-off/certificate-medallion.svg'
import Tabs from '@/components/Tabs/Tabs'
import ProgressBar from '@/components/ProgressBar/ProgressBar'
import './CourseScreen.css'

/** "Lesson · Dr. Amara Okafor · 6 min" → ["Lesson", "Dr. Amara Okafor", "6 min"] */
const metaParts = (meta: string) => meta.split(' · ')

interface CourseScreenProps {
  courseId: string
  onBack: () => void
  onStartSignOff: () => void
  /** Opens the certificate view once the course is complete. */
  onGetCertificate: () => void
  /** Opens the course's situational test in the feed. */
  onOpenSituationalTest: (testIndex: number) => void
}

/**
 * Mobile course details (DES-335, D7), from Figma 13760:212196. The header with
 * its two-tone progress bar has no DS component, so it is built here from the
 * Figma with tokens (D13); the rest uses the mobile DS cards. Dark mode only.
 */
function CourseScreen({ courseId, onBack, onStartSignOff, onGetCertificate, onOpenSituationalTest }: CourseScreenProps) {
  const reduce = useReducedMotion()
  const course = getCourseDetail(courseId)
  const cpdLine = courseCpdLine(useCourseRules()[course.title] ?? getCourseRule(course.title), course.title, course.status)
  const signOff = useSignOff(course.id)
  const needsSignOff = !!course.requiresSignOff
  const [tab, setTab] = useState<'course' | 'about' | 'resources'>('course')

  const items = course.sections.flatMap((s) => s.lessons)
  const lessons = items.filter((l) => !l.meta.startsWith('Assessment'))
  const assessments = items.filter((l) => l.meta.startsWith('Assessment'))
  const resources = course.resources ?? []

  const progress = needsSignOff
    ? courseProgressWithSignOff(course.progress, items.length, !!signOff)
    : course.progress
  /* Two tones (Figma "Progress bar" 13760:212226): amber for steps completed,
     primary for the part still in progress, the rest the empty track. */
  const doneSteps = items.filter((l) => l.state === 'done').length + (signOff ? 1 : 0)
  const totalSteps = items.length + (needsSignOff ? 1 : 0)

  const state = signOffState(course.progress, signOff)
  const certUnlocked = needsSignOff ? !!signOff : course.progress >= 100

  return (
    <motion.div className="m-course" {...ARRIVE(reduce)} transition={arriveTransition(reduce)}>
      <header className="m-course__hero" style={{ backgroundImage: `url(${course.thumbnail})` }}>
        <MobileStatusBar transparent />
        <div className="m-course__hero-actions">
          <button type="button" className="m-course__iconbtn" aria-label="Back" onClick={onBack}>
            <ArrowLeft size={20} color="var(--neutral-25)" variant="Linear" />
          </button>
          {/* Save and share are not part of this prototype: shown inert, not as decoys. */}
          <span className="m-course__hero-cta">
            <button type="button" className="m-course__iconbtn ui-disabled" aria-label="Save" tabIndex={-1} aria-disabled>
              <ArchiveAdd size={20} color="var(--neutral-25)" variant="Bold" />
            </button>
            <button type="button" className="m-course__iconbtn ui-disabled" aria-label="Share" tabIndex={-1} aria-disabled>
              <Send2 size={20} color="var(--neutral-25)" variant="Bold" />
            </button>
          </span>
        </div>

        {/* Header card, Figma 9187:31168 (CPD hours file): the title group, then the rewards,
            the pass score and the progress bar. */}
        <div className="m-course__card">
          <div className="m-course__titlegroup">
            <div className="m-course__meta">
              <span className="m-course__metaitem">
                <PlayCircle size={16} color="var(--text-secondary)" variant="Linear" />
                {course.lessonCount} lessons
              </span>
              <span className="m-course__metaitem">
                <Clock size={16} color="var(--text-secondary)" variant="Linear" />
                {course.durationLabel}
              </span>
              {course.statusLabel?.startsWith('Due') && <Badge type="warning" label={course.statusLabel} />}
            </div>
            <h1 className="m-course__title">{course.title}</h1>
          </div>
          <div className="m-course__details">
            <div className="m-course__helpers">
              <div className="m-course__helper">
                <span className="m-course__helperitem">
                  <img src={jewelsIllustration} alt="" width={16} height={16} />
                  {course.jewels} jewels
                </span>
                <span className="m-course__helperitem">
                  <img src={certificateIllustration} alt="" width={16} height={16} />
                  Certificate
                </span>
                {cpdLine && (
                  <span className="m-course__helperitem m-course__helperitem--cpd">
                    <img src={getProgressIllustration('cpd')} alt="" width={16} height={16} />
                    {cpdCardLabel(cpdLine.hours)}
                  </span>
                )}
              </div>
              <span className="m-course__helperitem">
                <InfoCircle size={16} color="var(--text-tertiary)" variant="Linear" />
                Pass Score: {course.passScore}%
              </span>
            </div>
            <div className="m-course__progress">
              <ProgressBar
                value={progress}
                doneValue={(doneSteps / totalSteps) * 100}
                label="Course completion"
              />
              <span className="m-course__pct">{progress}%</span>
            </div>
          </div>
        </div>
      </header>

      <Tabs
        className="m-course__tabs"
        ariaLabel="Course sections"
        items={[
          { key: 'course', label: 'Course' },
          { key: 'about', label: 'About' },
          { key: 'resources', label: 'Resources', counter: resources.length > 0 ? resources.length : undefined },
        ]}
        activeKey={tab}
        onChange={(key) => setTab(key as typeof tab)}
      />

      {tab === 'course' ? (
        <div className="m-course__body">
          {/* The course opens with its situational test (Course feed Figma 17024:73953). */}
          <section className="m-course__section">
            <h2 className="m-course__sectiontitle">Warm-up</h2>
            {/* One card per test (video, audio, image); each opens the feed at that test. */}
            {getCourseSituationalTests(courseId).map((test, n) => (
              <MobileAssessmentCard
                key={test.id}
                title={test.title}
                assessmentType="Situational test"
                illustrationType="situational-test"
                onClick={() => onOpenSituationalTest(n)}
              />
            ))}
          </section>

          <section className="m-course__section">
            <h2 className="m-course__sectiontitle">Lessons</h2>
            {lessons.map((l) => {
              const [type, instructor, duration] = metaParts(l.meta)
              return (
                <MobileLessonCard
                  key={l.id}
                  title={l.title}
                  typeLabel={type}
                  instructor={instructor ?? ''}
                  durationLabel={duration ?? ''}
                  image={l.thumbnail}
                  progress={l.progress ?? 0}
                  completed={l.state === 'done'}
                  disabled={l.state === 'locked'}
                />
              )
            })}
          </section>

          {assessments.length > 0 ? (
            <section className="m-course__section">
              <h2 className="m-course__sectiontitle">Assessments</h2>
              {assessments.map((a) => (
                <MobileAssessmentCard
                  key={a.id}
                  title={a.title}
                  assessmentType={metaParts(a.meta)[1] ?? 'Assessment'}
                  /* Not marked completed: its Review action has no screen in this prototype. */
                  disabled={a.state === 'locked'}
                />
              ))}
            </section>
          ) : null}

          {needsSignOff ? (
            <section className="m-course__section">
              <h2 className="m-course__sectiontitle">Sign-off</h2>
              <AnimatePresence initial={false} mode="wait">
                {/* Laid out as the DS mobile Assessment card (cards.md): 56px art, info column,
                    the button stacked under the text, a 20px lock when locked. */}
                <motion.div
                  key={state}
                  className={`m-course__signoff m-course__signoff--${state}`}
                  {...ARRIVE(reduce)}
                  exit={{ opacity: 0 }}
                  transition={arriveTransition(reduce)}
                >
                  <img className="m-course__signoff-art" src={penNib} alt="" width={56} height={56} />
                  <div className="m-course__signoff-info">
                    {state === 'completed' && signOff ? (
                      <p className="m-course__signoff-title m-course__signoff-title--done">
                        Signed off
                        <TickCircle size={16} color="var(--success-500)" variant="Bold" aria-hidden="true" />
                      </p>
                    ) : (
                      <>
                        <p className="m-course__signoff-title">Licence holder sign-off</p>
                        <p className="m-course__signoff-body">
                          {state === 'locked'
                            ? 'Complete the course first. Then your personal licence holder signs off your training here.'
                            : 'Find your personal licence holder and hand them your device. They fill in their licence details.'}
                        </p>
                      </>
                    )}
                    {state === 'ready' ? (
                      <Button hierarchy="primary" size="sm" onClick={onStartSignOff} className="m-course__signoff-cta">
                        Sign-Off
                      </Button>
                    ) : null}
                  </div>
                  {state === 'locked' ? <Lock size={20} color="var(--text-disabled)" variant="Bold" aria-label="Locked" /> : null}
                </motion.div>
              </AnimatePresence>
            </section>
          ) : null}

          <section className="m-course__section">
            <h2 className="m-course__sectiontitle">Certification</h2>
            {/* Production's certificate row, the Sign-off card's sibling; once unlocked, Get Certificate
                sits under the text as the Assessment card places its button. */}
            <div className={`m-course__signoff${certUnlocked ? ' m-course__signoff--action' : ''}`}>
              <img
                className={`m-course__signoff-art${certUnlocked ? '' : ' m-course__cert-art--locked'}`}
                src={courseMedallion}
                alt=""
                width={56}
                height={56}
              />
              <div className="m-course__signoff-info">
                <p className="m-course__signoff-title">Certificate of completion</p>
                <p className="m-course__signoff-body">
                  {certUnlocked
                    ? 'Your certificate is ready.'
                    : needsSignOff
                      ? 'Complete all lessons and the sign-off to unlock your certificate.'
                      : 'Complete all lessons to unlock your certificate.'}
                </p>
                {certUnlocked ? (
                  <Button hierarchy="primary" size="sm" onClick={onGetCertificate} className="m-course__signoff-cta">
                    Get Certificate
                  </Button>
                ) : null}
              </div>
              {certUnlocked ? null : <Lock size={20} color="var(--text-tertiary)" variant="Bold" aria-label="Locked" />}
            </div>
          </section>
        </div>
      ) : tab === 'resources' && resources.length > 0 ? (
        <div className="m-course__body">
          {resources.map((r) => (
            <ResourceCard key={r.id} type={r.type} title={r.title} size={r.size} device="mobile" />
          ))}
        </div>
      ) : (
        <p className="m-course__empty">Nothing here yet.</p>
      )}
    </motion.div>
  )
}

export default CourseScreen
