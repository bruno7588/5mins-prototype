/**
 * Courses created in the builder, persisted so they survive a reload — same
 * localStorage + fail-soft-on-bad-JSON shape as `programStore.ts`.
 *
 * Seed rows stay hardcoded in the list page; this store holds only what the
 * admin authored, and the list concatenates the two (newest first).
 */

export interface StoredCourse {
  id: number
  title: string
  description: string
  /** Data URL or bundled asset path — whatever the thumbnail picker returned. */
  thumbnail: string
  status: 'published' | 'draft'
  /** Outline size, used for the list's "lessons" column and the success card. */
  lessons: number
  createdAt: string
}

const STORAGE_KEY = '5mins-courses'

export function loadCourses(): StoredCourse[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as StoredCourse[]) : []
  } catch {
    return []
  }
}

export function saveCourse(course: StoredCourse): void {
  const all = loadCourses()
  const idx = all.findIndex((c) => c.id === course.id)
  if (idx >= 0) all[idx] = course
  else all.push(course)
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all))
  } catch {
    /* storage full / unavailable — non-fatal for the prototype */
  }
}

export function getCourseById(id: number): StoredCourse | undefined {
  return loadCourses().find((c) => c.id === id)
}

/** "Jul 19, 2025" — matches the format the seed rows are written in. */
export const formatCourseDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

/** The seeded mock rows of Your Courses. Exported so other pages (the tenant CPD
    switch) can act on every course of the tenant. */
export interface SeedCourse {
  id: number
  title: string
  status: 'published' | 'draft'
  lessons: number
  createdBy: string
  updatedAt: string
}

export const SEED_COURSES: SeedCourse[] = [
  { id: 1, title: 'Marketing Tools and Resources that Everyone Should know Tools and Resources for Everyone', status: 'published', lessons: 20, createdBy: 'Name of the Admin', updatedAt: 'Jul 19, 2025' },
  { id: 2, title: 'Mastering Customer Discovery: Interviews, Surveys and Insights', status: 'published', lessons: 14, createdBy: 'Sophia Carter', updatedAt: 'Jul 18, 2025' },
  { id: 3, title: 'Foundations of Data Privacy and Compliance for Teams', status: 'draft', lessons: 8, createdBy: 'Oliver Bennett', updatedAt: 'Jul 17, 2025' },
  { id: 4, title: 'Leadership Essentials: Coaching, Feedback and Difficult Conversations', status: 'published', lessons: 22, createdBy: 'Emma Thompson', updatedAt: 'Jul 15, 2025' },
  { id: 5, title: 'Designing Effective Onboarding Journeys for New Hires', status: 'published', lessons: 11, createdBy: 'Liam Johnson', updatedAt: 'Jul 14, 2025' },
  { id: 6, title: 'Introduction to Financial Modelling for Non-Finance Managers', status: 'draft', lessons: 16, createdBy: 'Name of the Admin', updatedAt: 'Jul 12, 2025' },
  { id: 7, title: 'Cybersecurity Awareness: Spotting Phishing and Social Engineering', status: 'published', lessons: 9, createdBy: 'Noah Davis', updatedAt: 'Jul 11, 2025' },
  { id: 8, title: 'Agile Delivery in Practice: Sprints, Standups and Retrospectives', status: 'published', lessons: 18, createdBy: 'Sophia Carter', updatedAt: 'Jul 09, 2025' },
  { id: 9, title: 'Writing for the Web: Clarity, Tone and Accessibility', status: 'published', lessons: 7, createdBy: 'Emma Thompson', updatedAt: 'Jul 08, 2025' },
  { id: 10, title: 'Managing Remote Teams Across Time Zones and Cultures', status: 'published', lessons: 13, createdBy: 'Oliver Bennett', updatedAt: 'Jul 05, 2025' },
]
