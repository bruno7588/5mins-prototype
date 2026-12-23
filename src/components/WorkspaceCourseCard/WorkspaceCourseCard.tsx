import { Clock, PlayCircle, Timer1 } from 'iconsax-react'
import TruncatedText from '@/components/TruncatedText/TruncatedText'
import type { WorkspaceCourse } from '../../pages/workspace/mockItems'
import ProgressBar from '@/components/ProgressBar/ProgressBar'
import { getCourseRule, useCourseRules } from '@/data/courseValidity'
import { cpdCardLabel } from '@/data/cpd'
import './WorkspaceCourseCard.css'

function WorkspaceCourseCard({ course, onOpen }: { course: WorkspaceCourse; onOpen?: () => void }) {
  const interactive = !!onOpen
  // DES-364: CPD hours show while the course awards CPD (Library Card/Courses, CPD on).
  const cpdHours = (useCourseRules()[course.title] ?? getCourseRule(course.title)).cpdHours
  return (
    <article
      className={`ws-course-card${interactive ? ' ws-course-card--interactive' : ''}`}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      aria-label={interactive ? `Open course: ${course.title}` : undefined}
      onClick={onOpen}
      onKeyDown={
        interactive
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                onOpen?.()
              }
            }
          : undefined
      }
    >
      <div className="ws-course-card__media">
        <div
          className="ws-course-card__image"
          style={course.image ? { backgroundImage: `url(${course.image})` } : { background: course.thumbnailGradient }}
        />
        {course.isNew ? <span className="ws-course-card__newbadge">New</span> : null}
        {course.dueLabel ? <span className="ws-course-card__duepill">{course.dueLabel}</span> : null}
        <ProgressBar
          className="ws-course-card__progress"
          value={course.progress}
          tone="selected"
          height={2}
          label="Course progress"
        />
      </div>
      <div className="ws-course-card__body">
        <h3 className="ws-course-card__title"><TruncatedText lines={3}>{course.title}</TruncatedText></h3>
        <div className="ws-course-card__meta">
          <span className="ws-course-card__metaitem">
            <PlayCircle size={16} color="var(--text-secondary)" variant="Linear" />
            <span>{course.lessonCount} lessons</span>
          </span>
          <span className="ws-course-card__metaitem">
            <Clock size={16} color="var(--text-secondary)" variant="Linear" />
            <span>{course.durationMinutes} min</span>
          </span>
          {cpdHours != null && (
            <span className="ws-course-card__metaitem">
              <Timer1 size={16} color="var(--text-secondary)" variant="Linear" />
              <span>{cpdCardLabel(cpdHours)}</span>
            </span>
          )}
        </div>
      </div>
    </article>
  )
}

export default WorkspaceCourseCard
