import { useNavigate } from 'react-router-dom'
import { Clock, PlayCircle } from 'iconsax-react'
import { workspaceCourses, workspacePrograms } from '@/pages/workspace/mockItems'
import type { EventItem } from '@/data/events'

/** The courses a course event belongs to, on the Overview tab (Figma 10113:207792). */
/** A course's card details, found by title (the key events use for courses). */
export function courseSummary(title: string) {
  const ws = workspaceCourses.find((c) => c.title === title)
  if (ws) return { id: title, title, image: ws.image, lessons: ws.lessonCount, minutes: ws.durationMinutes }
  const pc = workspacePrograms.flatMap((p) => p.outline).find((c) => c.title === title)
  if (pc) return { id: title, title, image: pc.thumbnail, lessons: pc.lessonCount, minutes: pc.durationMinutes }
  return { id: title, title, image: undefined, lessons: 0, minutes: 0 }
}

function LinkedCourses({ event }: { event: EventItem }) {
  const navigate = useNavigate()
  const courses = event.courseIds.map(courseSummary).filter((c) => c !== null)
  return (
    <div className="eva-overview__block">
      <h3 className="eva-section-title">Courses with this event</h3>
      {courses.length === 0 ? (
        <p className="eva-overview__text eva-overview__text--empty">
          This event is not in a course yet. Add it from a course's content.
        </p>
      ) : (
        <div className="eva-linked">
          {courses.map((c) => (
            <button key={c.id} type="button" className="eva-linked__card" onClick={() => navigate('/your-courses/course', { state: { courseTitle: c.title } })}>
              <span className="eva-linked__thumb" style={{ backgroundImage: c.image ? `url(${c.image})` : undefined }} />
              <span className="eva-linked__text">
                <span className="eva-linked__title">{c.title}</span>
                <span className="eva-linked__meta">
                  <PlayCircle size={16} color="var(--text-secondary)" variant="Linear" />
                  {c.lessons} lessons
                  <Clock size={16} color="var(--text-secondary)" variant="Linear" />
                  {c.minutes} min
                </span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default LinkedCourses
