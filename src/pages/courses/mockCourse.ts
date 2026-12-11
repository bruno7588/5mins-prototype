import { workspaceCourses, workspacePrograms, type ProgramCourse } from '../workspace/mockItems'
import type { ResourceType } from '@/components/ResourceCard/ResourceCard'
import thumb3 from '../../assets/programs/course-3.png'

export interface CourseLesson {
  id: string
  title: string
  /** e.g. "Lesson · Dr. Amara Okafor · 6 min" */
  meta: string
  /** Optional: without one the lesson shows the company image. */
  thumbnail?: string
  /** `done` = completed (a course the learner has worked all the way through). */
  state: 'active' | 'locked' | 'done'
  /** 0..100 — inline progress shown for the active lesson */
  progress?: number
  /** Builder preview only: an authored interactive question this row opens. */
  questionId?: number
  /** Files and links attached to this lesson (DES-334), authored in the content library. */
  resources?: CourseResourceItem[]
}

export interface CourseSection {
  id: string
  name: string
  /** e.g. "7 lessons · 2 assessments" */
  summary: string
  lessons: CourseLesson[]
}

/** A file or link the admin attached to the course (Create Course → Resources). */
export interface CourseResourceItem {
  id: string
  type: ResourceType
  title: string
  /** Bytes; files only. */
  size?: number
  /** Links only. */
  url?: string
}

export interface CourseDetail {
  id: string
  title: string
  lessonCount: number
  durationLabel: string
  statusLabel: string
  jewels: number
  passScore: number
  /** 0..100 — overall course completion */
  progress: number
  thumbnail: string
  sections: CourseSection[]
  /** Empty when the admin added none (and in the builder preview). */
  resources?: CourseResourceItem[]
  /** DES-335: a Personal Licence Holder signs off the training after the last step. */
  requiresSignOff?: boolean
  /** The learner's status on the course; 'completed' = passed, 'failed' = below the pass score. */
  status?: string
}

/** Find a course across every program's outline by id. */
export function findProgramCourse(id: string | undefined): ProgramCourse | undefined {
  if (!id) return undefined
  for (const program of workspacePrograms) {
    const course = program.outline.find((c) => c.id === id)
    if (course) return course
  }
  // A standalone course from Your Workspace (Home) opens its own page, not the placeholder.
  const enrolled = workspaceCourses.find((c) => c.id === id)
  if (enrolled) {
    return {
      id: enrolled.id,
      title: enrolled.title,
      lessonCount: enrolled.lessonCount,
      durationMinutes: enrolled.durationMinutes,
      thumbnail: enrolled.image ?? thumb3,
      state: 'continue',
      progress: enrolled.progress,
      statusLabel: enrolled.dueLabel,
      requiresSignOff: enrolled.requiresSignOff,
    }
  }
  return undefined
}

/** Find the program a course belongs to (for the "part of a program" breadcrumb).
 *  Returns just the id + title; undefined for standalone courses. */
export function findProgramForCourse(
  id: string | undefined,
): { id: string; title: string } | undefined {
  if (!id) return undefined
  for (const program of workspacePrograms) {
    if (program.outline.some((c) => c.id === id)) {
      return { id: program.id, title: program.title }
    }
  }
  return undefined
}

/** Shared outline used for any course in the prototype. */
const sections: CourseSection[] = [
  {
    id: 's1',
    name: 'Foundations of Innovative Leadership',
    summary: '3 lessons · 1 assessment',
    lessons: [
      {
        id: 'l1',
        title: 'Why Innovation Starts with Leadership',
        meta: 'Lesson · Dr. Amara Okafor · 6 min',
        state: 'active',
        progress: 60,
        resources: [
          { id: 'l1r1', type: 'pdf', title: 'Innovation leadership primer', size: 1153434 },
          { id: 'l1r2', type: 'link', title: 'Harvard Business Review: the innovator\u2019s DNA', url: 'https://hbr.org/2009/12/the-innovators-dna' },
        ],
      },
      {
        id: 'l2',
        title: 'The Mindset of Innovative Leaders',
        meta: 'Lesson · Dr. Amara Okafor · 8 min',
        state: 'locked',
      },
    ],
  },
  {
    id: 's2',
    name: 'Building Teams That Innovate',
    summary: '4 lessons · 1 assessment',
    lessons: [
      {
        id: 'l3',
        title: 'Creating Psychological Safety',
        meta: 'Lesson · James Whitfield · 5 min',
        state: 'locked',
        resources: [
          { id: 'l3r1', type: 'powerpoint', title: 'Team safety workshop slides', size: 8493465 },
        ],
      },
      {
        id: 'l4',
        title: 'Assessment: Team Dynamics',
        meta: 'Assessment · 10 questions',
        state: 'locked',
      },
    ],
  },
  {
    id: 's3',
    name: 'Driving Change Across the Organisation',
    summary: '3 lessons · 2 assessments',
    lessons: [
      {
        id: 'l5',
        title: 'Leading Through Uncertainty',
        meta: 'Lesson · Priya Nair · 7 min',
        state: 'locked',
      },
      {
        id: 'l6',
        title: 'Measuring Innovation Impact',
        meta: 'Lesson · Priya Nair · 9 min',
        state: 'locked',
      },
    ],
  },
]

const resources: CourseResourceItem[] = [
  { id: 'r1', type: 'pdf', title: 'Resources that everyone should know', size: 1153434 },
  { id: 'r2', type: 'word', title: 'Team charter template', size: 819200 },
  { id: 'r3', type: 'excel', title: 'Innovation ideas tracker', size: 2097152 },
  { id: 'r4', type: 'powerpoint', title: 'Innovation workshop slides', size: 8493465 },
  { id: 'r5', type: 'image', title: 'Idea funnel diagram', size: 432128 },
  { id: 'r6', type: 'link', title: 'HSE leadership and worker involvement', url: 'https://www.hse.gov.uk/involvement/' },
]

/** Build a course-detail view model from a program course (falls back gracefully). */
export function getCourseDetail(id: string | undefined): CourseDetail {
  const course = findProgramCourse(id)
  const progress = course?.progress ?? 0
  // The active (current) lesson reflects the course's overall progress, so a
  // not-started course shows an empty 0% lesson bar.
  const courseSections = sections.map((section) => ({
    ...section,
    lessons: section.lessons.map((lesson) =>
      progress >= 100
        ? { ...lesson, state: 'done' as const, progress: 100 }
        : lesson.state === 'active'
          ? { ...lesson, progress }
          : lesson,
    ),
  }))
  return {
    id: course?.id ?? 'unknown',
    title: course?.title ?? 'Leadership That Drives Innovation',
    lessonCount: course?.lessonCount ?? 17,
    durationLabel: course ? `${course.durationMinutes} min` : '20 min',
    statusLabel: course?.statusLabel ?? 'Due on 15 Jun',
    jewels: 100,
    passScore: 80,
    progress,
    thumbnail: course?.thumbnail ?? thumb3,
    sections: courseSections,
    resources,
    requiresSignOff: course?.requiresSignOff ?? false,
    status: course?.status,
  }
}
