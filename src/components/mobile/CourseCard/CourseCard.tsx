import type { KeyboardEvent } from 'react'
import { Clock, PlayCircle, Timer1 } from 'iconsax-react'
import ProgressBar from '@/components/ProgressBar/ProgressBar'
import { getCourseRule, useCourseRules } from '@/data/courseValidity'
import { formatCpdHours } from '@/data/cpd'
import './CourseCard.css'

export interface MobileCourseCardProps {
  title: string
  lessonCount: number
  durationMinutes: number
  image?: string
  /** CSS background fallback when there is no image */
  thumbnailGradient?: string
  /** 0–100 */
  progress?: number
  isNew?: boolean
  dueLabel?: string
  onClick?: () => void
}

function MobileCourseCard({
  title,
  lessonCount,
  durationMinutes,
  image,
  thumbnailGradient,
  progress = 0,
  isNew = false,
  dueLabel,
  onClick,
}: MobileCourseCardProps) {
  const interactive = Boolean(onClick)
  // DES-364: CPD hours show while the course awards CPD (Library Card/Courses, CPD on).
  const cpdHours = (useCourseRules()[title] ?? getCourseRule(title)).cpdHours

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onClick?.()
    }
  }

  return (
    <article
      className="m-course-card"
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      onClick={interactive ? onClick : undefined}
      onKeyDown={interactive ? handleKeyDown : undefined}
    >
      <div
        className="m-course-card__image"
        style={
          image
            ? { backgroundImage: `url(${image})`, backgroundSize: 'cover', backgroundPosition: 'center' }
            : { background: thumbnailGradient }
        }
      >
        {isNew ? <span className="m-course-card__newbadge">New</span> : null}
        {dueLabel ? <span className="m-course-card__duepill">{dueLabel}</span> : null}
        <ProgressBar
          className="m-course-card__progress"
          value={progress}
          tone="selected"
          height={2}
          label="Course progress"
        />
      </div>
      <div className="m-course-card__body">
        <h3 className="m-course-card__title">{title}</h3>
        <div className="m-course-card__meta">
          <span className="m-course-card__metaitem">
            <PlayCircle size={16} color="var(--text-secondary)" variant="Linear" />
            <span>{lessonCount} lessons</span>
          </span>
          <span className="m-course-card__metaitem">
            <Clock size={16} color="var(--text-secondary)" variant="Linear" />
            <span>{durationMinutes} min</span>
          </span>
          {cpdHours != null && (
            <span className="m-course-card__metaitem">
              <Timer1 size={16} color="var(--text-secondary)" variant="Linear" />
              <span>{formatCpdHours(cpdHours)} CPD</span>
            </span>
          )}
        </div>
      </div>
    </article>
  )
}

export default MobileCourseCard
