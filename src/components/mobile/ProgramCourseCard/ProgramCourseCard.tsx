import { Clock, Lock, PlayCircle, Timer1 } from 'iconsax-react'
import Badge from '@/components/Badge/Badge'
import Button from '@/components/Button/Button'
import ProgressBar from '@/components/ProgressBar/ProgressBar'
import { getCourseRule, useCourseRules } from '@/data/courseValidity'
import { formatCpdHours } from '@/data/cpd'
import type { CourseStatus, ProgramCourse } from '@/pages/workspace/mockItems'
import './ProgramCourseCard.css'

/**
 * DS Badge variant + default label per course status. `completed` never renders
 * here — a full success-coloured track already says the course is passed
 * (Figma 3716:83289), so the badge would only repeat it.
 */
const STATUS_BADGE: Record<CourseStatus, { type: 'success' | 'warning' | 'error' | 'informative'; label: string }> = {
  completed: { type: 'success', label: 'Completed' },
  overdue: { type: 'error', label: 'Overdue' },
  scheduled: { type: 'informative', label: 'Scheduled' },
  due: { type: 'warning', label: 'Due' },
  failed: { type: 'error', label: 'Not Passed' },
}

export interface MobileProgramCourseCardProps {
  course: ProgramCourse
  /**
   * Floating "Start" marker above the card — points at where a learner who has
   * not begun the program should start (Figma 3716:83255).
   */
  startMarker?: boolean
  /** Opens the course (DES-335). Ignored on a locked course, which has nothing to open. */
  onClick?: () => void
}

/**
 * One course row in the mobile program outline (Figma 3716:83150 available,
 * 3716:83166 locked, 3716:83304 failed/retake).
 *
 * The card carries its own state: a locked course dims to disabled text and
 * shows a padlock instead of a progress track; every released course gets the
 * 2px track along its bottom edge, filled primary while in progress and success
 * green once passed.
 */
function MobileProgramCourseCard({ course, startMarker = false, onClick }: MobileProgramCourseCardProps) {
  const locked = course.state === 'locked'
  const passed = course.state === 'review' && course.status === 'completed'
  const metaColor = locked ? 'var(--text-disabled)' : 'var(--text-tertiary)'

  // The success track is the completion signal, so its badge would be noise.
  const badge = course.status && course.status !== 'completed' ? STATUS_BADGE[course.status] : undefined
  const retake = course.state === 'retake'
  const tappable = !!onClick && !locked
  // DES-364: CPD hours show while the course awards CPD, as on the course card.
  const cpdHours = (useCourseRules()[course.title] ?? getCourseRule(course.title)).cpdHours

  return (
    /* The marker sits outside the card so the card can clip its own progress
       track to its rounded corners without also clipping the marker. */
    <div className="m-pcourse">
      {startMarker ? (
        <span className="m-pcourse__marker" aria-hidden="true">
          Start
        </span>
      ) : null}

      <article
        className={`m-pcourse__card${locked ? ' m-pcourse__card--locked' : ''}${tappable ? ' m-pcourse__card--tappable' : ''}`}
        role={tappable ? 'button' : undefined}
        tabIndex={tappable ? 0 : undefined}
        onClick={tappable ? onClick : undefined}
        onKeyDown={
          tappable
            ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  onClick?.()
                }
              }
            : undefined
        }
      >
        <div className="m-pcourse__row">
          <span
            className="m-pcourse__thumb"
            style={{ backgroundImage: `url(${course.thumbnail})` }}
            aria-hidden="true"
          />

          <div className="m-pcourse__body">
            <div className="m-pcourse__head">
              <h3 className="m-pcourse__title">{course.title}</h3>
              <div className="m-pcourse__info">
                <span className="m-pcourse__metaitem">
                  <PlayCircle size={14} color={metaColor} variant="Linear" />
                  <span>{course.lessonCount} lessons</span>
                </span>
                <span className="m-pcourse__metaitem">
                  <Clock size={14} color={metaColor} variant="Linear" />
                  <span>{course.durationMinutes} min</span>
                </span>
                {cpdHours != null && (
                  <span className="m-pcourse__metaitem">
                    <Timer1 size={14} color={metaColor} variant="Linear" />
                    <span>{formatCpdHours(cpdHours)} CPD</span>
                  </span>
                )}
              </div>
            </div>

            {badge || retake ? (
              <div className="m-pcourse__actions">
                {badge ? <Badge type={badge.type} label={course.statusLabel ?? badge.label} /> : null}
                {/* No mobile course player yet, so the CTA is shown inert rather than as a
                    decoy. `.ui-disabled` dims it and blocks the pointer; tabIndex keeps it
                    off the keyboard path without repainting it in the disabled palette. */}
                {retake ? (
                  <Button hierarchy="secondary" size="md" className="ui-disabled" tabIndex={-1} aria-disabled>
                    Retake
                  </Button>
                ) : null}
              </div>
            ) : null}
          </div>

          {locked ? (
            <span className="m-pcourse__lock" aria-label="Locked">
              <Lock size={20} color="var(--text-primary)" variant="Bold" />
            </span>
          ) : null}
        </div>

        {!locked ? (
          <ProgressBar
            className="m-pcourse__track"
            value={course.progress ?? 0}
            complete={passed}
            surface="card"
            height={2}
            label={`${course.title} progress`}
          />
        ) : null}
      </article>
    </div>
  )
}

export default MobileProgramCourseCard
