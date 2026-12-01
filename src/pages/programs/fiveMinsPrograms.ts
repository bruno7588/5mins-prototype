/**
 * DES-374: the programs 5Mins authors and opens to every tenant's admins. Each one
 * is packaged around learning outcomes; every step (course or activity) belongs to
 * exactly one outcome. Content is locked: an admin enrols people in it as it is, or
 * duplicates it into their own program and edits the copy.
 *
 * Activities are the existing course assessments: a situational test, an Exercise
 * (file upload) or a Short Text question.
 */
import type {
  ActivityStep,
  ActivityType,
  CourseStep,
  ProgramDraft,
  ProgramOutcome,
  ProgramStep,
} from './programStore'
import { CATALOG_COURSES } from './coursesCatalog'
import type { SituationalTestData } from '../your-courses/components/SituationalTestDrawer/SituationalTestDrawer'
import type { AssessmentData } from '../your-courses/components/AssessmentModal/AssessmentModal'
import aiBanner from '../../assets/programs/banner.jpg'
import leadershipBanner from '../../assets/programs/unsplash_GP5EziJ_Cdo.jpg'
import careBanner from '../../assets/programs/program-banner-default.png'
import avatar1 from '../../assets/avatars/avatar-1.jpg'
import avatar2 from '../../assets/avatars/avatar-2.jpg'
import avatar3 from '../../assets/avatars/avatar-3.jpg'
import avatar4 from '../../assets/avatars/avatar-4.jpg'
import introVideo from '../../assets/gemini_generated_video_e0ecc952.mp4'

const thumb = (i: number) => CATALOG_COURSES[i % CATALOG_COURSES.length].thumb

interface CourseSeed {
  kind: 'course'
  title: string
  lessons: number
  minutes: number
}
interface ActivitySeed {
  kind: 'activity'
  type: ActivityType
  title: string
  data: SituationalTestData | AssessmentData
}
interface OutcomeSeed {
  title: string
  detail: string
  steps: (CourseSeed | ActivitySeed)[]
}

const course = (title: string, lessons: number, minutes: number): CourseSeed => ({ kind: 'course', title, lessons, minutes })

let testId = 9000
const situational = (
  title: string,
  brief: string,
  questions: { text: string; options: string[]; correctIndex: number; explanation: string }[],
): ActivitySeed => ({
  kind: 'activity',
  type: 'situational-test',
  title,
  data: {
    id: testId++,
    title,
    brief,
    questions: questions.map((q, i) => ({ id: `fmq-${testId}-${i}`, ...q })),
  },
})

const exercise = (question: string): ActivitySeed => ({
  kind: 'activity',
  type: 'exercise',
  title: question,
  data: { type: 'exercise', question, options: [], correctIndex: 0 },
})

const shortText = (question: string): ActivitySeed => ({
  kind: 'activity',
  type: 'short-text',
  title: question,
  data: { type: 'short-text', question, options: [], correctIndex: 0 },
})

/** Flatten outcome seeds into ordered steps plus the outcome → step mapping. */
function build(prefix: string, seeds: OutcomeSeed[]): { steps: ProgramStep[]; outcomes: ProgramOutcome[] } {
  const steps: ProgramStep[] = []
  const outcomes: ProgramOutcome[] = seeds.map((o, oi) => {
    const stepIds = o.steps.map((s) => {
      const n = steps.length
      const id = `${prefix}-s${n + 1}`
      // The first step opens with the program; the rest drip, with two weeks to complete.
      const schedule =
        n === 0
          ? { release: { kind: 'on-start' as const } }
          : { release: { kind: 'after-days' as const, days: s.kind === 'course' ? 3 : 1 }, dueDays: 14 }
      if (s.kind === 'course') {
        const step: CourseStep = {
          id,
          type: 'course',
          title: s.title,
          courseId: `${prefix}-c${n + 1}`,
          lessonCount: s.lessons,
          durationMinutes: s.minutes,
          thumbnail: thumb(n + prefix.length),
          ...schedule,
        }
        steps.push(step)
      } else {
        const step: ActivityStep = {
          id,
          type: 'activity',
          title: s.title,
          assessmentType: s.type,
          data: s.data,
          ...schedule,
        }
        steps.push(step)
      }
      return id
    })
    return { id: `${prefix}-o${oi + 1}`, title: o.title, detail: o.detail, stepIds }
  })
  return { steps, outcomes }
}

const aiFluency = build('fm-ai', [
  {
    title: 'Write prompts that get a useful answer first time',
    detail: 'Give an AI tool the role, context and format it needs, and refine a weak answer in one follow-up.',
    steps: [
      course('Prompting AI Tools Effectively', 4, 17),
      course('Giving AI the Right Context', 5, 14),
      exercise('Upload a prompt you rewrote this week, with the answer it gave before and after.'),
    ],
  },
  {
    title: 'Summarise a contract or policy with AI',
    detail: 'Turn a long document into a summary a colleague can act on, and know which clauses still need a human read.',
    steps: [
      course('Summarising Documents with AI', 5, 16),
      situational(
        'The supplier contract',
        'A supplier sends a 40-page renewal contract the day before sign-off. Your manager asks for the key changes by the end of the day.',
        [
          {
            text: 'What do you ask the AI tool for first?',
            options: [
              'A summary of what changed against last year’s contract, with clause numbers',
              'A one-line verdict on whether to sign',
              'A rewrite of the contract in plain English',
            ],
            correctIndex: 0,
            explanation: 'Changes with clause numbers can be checked against the source. A verdict cannot.',
          },
          {
            text: 'The summary says the notice period is unchanged. What do you do before sending it on?',
            options: [
              'Send it; the tool read the whole document',
              'Open the notice clause and check it yourself',
              'Ask the tool whether it is sure',
            ],
            correctIndex: 1,
            explanation: 'Anything a decision rests on gets checked against the original clause.',
          },
        ],
      ),
    ],
  },
  {
    title: 'Check AI output before you rely on it',
    detail: 'Spot invented facts, missing sources and biased wording, and decide when an answer is good enough to use.',
    steps: [
      course('Spotting AI Mistakes and Bias', 6, 19),
      shortText('Describe a time an AI answer looked right but was wrong. How did you find out?'),
    ],
  },
  {
    title: 'Use AI safely with company and customer data',
    detail: 'Know what can and cannot go into an AI tool, and what to do when you are not sure.',
    steps: [
      course('AI and Data Privacy at Work', 5, 15),
      situational(
        'The customer spreadsheet',
        'A colleague wants to paste a spreadsheet of customer names, emails and order history into a free AI chatbot to find trends.',
        [
          {
            text: 'What is the right first step?',
            options: [
              'Paste it; the chatbot does not keep the data',
              'Remove the names and emails, or use the company-approved tool',
              'Paste half of it to lower the risk',
            ],
            correctIndex: 1,
            explanation: 'Personal data only goes into approved tools. Removing it keeps the analysis and drops the risk.',
          },
        ],
      ),
    ],
  },
])

const leadership = build('fm-lead', [
  {
    title: 'Give feedback people act on',
    detail: 'Prepare and deliver specific feedback, and agree what happens next.',
    steps: [
      course('Coaching for Performance', 7, 30),
      course('Mastering Feedback: Practical Models and Techniques', 9, 21),
      exercise('Upload a short recording or written plan of feedback you gave this week.'),
    ],
  },
  {
    title: 'Handle a difficult conversation calmly',
    detail: 'Open a hard conversation, stay on the facts and close with a clear agreement.',
    steps: [
      course('Difficult Conversations for Managers', 5, 22),
      situational(
        'The missed deadline',
        'A reliable team member has missed three deadlines this month. Others have started to cover for them, and one has complained to you.',
        [
          {
            text: 'How do you open the conversation?',
            options: [
              'Name the three deadlines and ask what is getting in the way',
              'Say the team is unhappy with them',
              'Wait for the next missed deadline so the pattern is clearer',
            ],
            correctIndex: 0,
            explanation: 'Facts plus an open question keeps the conversation about the work, not the person.',
          },
          {
            text: 'They say their workload doubled after a colleague left. What next?',
            options: [
              'Tell them everyone is busy',
              'Agree what can move or stop, and when you will check in',
              'Take the work back yourself',
            ],
            correctIndex: 1,
            explanation: 'A shared plan with a check-in date turns the conversation into an agreement.',
          },
        ],
      ),
    ],
  },
  {
    title: 'Set a clear direction for your team',
    detail: 'Turn a company goal into priorities your team can explain in their own words.',
    steps: [
      course('Setting Team Direction: From Vision to Victory', 9, 46),
      shortText('Write your team’s top priority for this quarter in one sentence a new starter would understand.'),
    ],
  },
  {
    title: 'Build a team people want to stay in',
    detail: 'Run one-to-ones that surface problems early and recognise good work in a way that lands.',
    steps: [course("Creating a Positive Working Environment: A Leader's Guide", 10, 43)],
  },
])

const care = build('fm-care', [
  {
    title: 'Recognise and report a safeguarding concern',
    detail: 'Spot the signs of abuse or neglect and follow the reporting route without delay.',
    steps: [
      course('Safeguarding Adults: Recognise and Respond', 6, 24),
      situational(
        'The unexplained bruise',
        'During a morning visit you notice a bruise on a resident’s upper arm. They say they fell, but look away when a relative enters the room.',
        [
          {
            text: 'What do you do first?',
            options: [
              'Ask the relative what happened',
              'Record what you saw and heard, and tell your safeguarding lead today',
              'Wait to see whether it happens again',
            ],
            correctIndex: 1,
            explanation: 'You record and report a concern. You do not investigate it or wait for proof.',
          },
        ],
      ),
    ],
  },
  {
    title: 'Communicate with dignity and respect',
    detail: 'Adapt how you speak and listen to each person, including people living with dementia.',
    steps: [
      course('Dignity and Respect in Care', 5, 18),
      course('Communicating with People Living with Dementia', 6, 22),
      shortText('Describe one change you made to how you spoke with someone this week, and what difference it made.'),
    ],
  },
  {
    title: 'Keep records that protect the people you care for',
    detail: 'Write notes that are factual, timely and complete, so the next shift can rely on them.',
    steps: [
      course('Record Keeping in Health and Social Care', 4, 15),
      exercise('Upload an anonymised care note you wrote, with anything you would now change.'),
    ],
  },
])

const INTRO_MEDIA = { kind: 'video' as const, src: introVideo, name: 'Program introduction' }

export const FIVE_MINS_PROGRAMS: ProgramDraft[] = [
  {
    id: 'fm-ai-fluency',
    title: 'AI Fluency for Every Team',
    description:
      'Your team learns to get useful work out of AI tools, check what comes back and keep company data safe.',
    thumbnailGradient: 'linear-gradient(135deg, #00afc4, #6368db)',
    image: aiBanner,
    steps: aiFluency.steps,
    outcomes: aiFluency.outcomes,
    certificate: { enabled: true, rule: 'pass-score', passScore: 80 },
    introVideo: { title: 'What your team will gain', durationLabel: '10 sec', media: INTRO_MEDIA },
    audience: [
      { title: 'Teams new to AI tools', detail: 'Start using AI at work with clear habits, without needing a technical background.' },
      { title: 'Everyday AI users', detail: 'Get better answers faster, and learn to check them before relying on them.' },
      { title: 'Managers rolling out AI', detail: 'Give your team one shared standard for safe use of company and customer data.' },
    ],
    instructors: [
      { name: 'Priya Nair', bio: 'Helps teams turn raw numbers into decisions people act on.', photo: avatar2, skills: ['Data Analysis & Reporting', 'Commercial Acumen'] },
      { name: 'Liam Walsh', bio: 'Product leader showing teams how to put AI tools to work safely.', photo: avatar1, skills: ['Product Strategy', 'People Management'] },
    ],
    status: 'published',
    source: '5mins',
    addedAt: '2026-11-18T00:00:00.000Z',
    lastModified: '2026-11-18T00:00:00.000Z',
  },
  {
    id: 'fm-leadership-essentials',
    title: 'Leadership Essentials for New Managers',
    description:
      'First-time managers learn to give feedback, handle hard conversations and set a direction their team can follow.',
    thumbnailGradient: 'linear-gradient(135deg, #6368db, #8158ec)',
    image: leadershipBanner,
    steps: leadership.steps,
    outcomes: leadership.outcomes,
    certificate: { enabled: true, rule: 'pass-score', passScore: 80 },
    introVideo: { title: 'What new managers will gain', durationLabel: '10 sec', media: INTRO_MEDIA },
    audience: [
      { title: 'First-time managers', detail: 'Build the core habits of managing people in your first months in the role.' },
      { title: 'Team leads stepping up', detail: 'Move from doing the work to guiding others, with feedback and direction that land.' },
      { title: 'Experienced managers', detail: 'Refresh how you handle hard conversations and keep your team wanting to stay.' },
    ],
    instructors: [
      { name: 'Noor Haddad', bio: 'Occupational psychologist writing about stress, focus and wellbeing at work.', photo: avatar3, skills: ['People Management', 'Storytelling'] },
      { name: 'Marco Rossi', bio: 'Facilitator who has coached more than 200 new managers through their first year.', photo: avatar4, skills: ['People Management', 'Product Strategy'] },
    ],
    status: 'published',
    source: '5mins',
    addedAt: '2026-10-02T00:00:00.000Z',
    lastModified: '2026-10-02T00:00:00.000Z',
  },
  {
    id: 'fm-care-fundamentals',
    title: 'Care Fundamentals',
    description:
      'Care staff learn to safeguard the people they support, communicate with dignity and keep records others can rely on.',
    thumbnailGradient: 'linear-gradient(135deg, #18a957, #00afc4)',
    image: careBanner,
    steps: care.steps,
    outcomes: care.outcomes,
    certificate: { enabled: true, rule: 'completion' },
    introVideo: { title: 'What care staff will gain', durationLabel: '10 sec', media: INTRO_MEDIA },
    audience: [
      { title: 'New care staff', detail: 'Learn the essentials of safe, respectful care before working with residents alone.' },
      { title: 'Experienced carers', detail: 'Refresh safeguarding and record keeping against current good practice.' },
      { title: 'Agency and bank staff', detail: 'Reach the same standard as the permanent team from the first shift.' },
    ],
    instructors: [
      { name: 'Noor Haddad', bio: 'Occupational psychologist with ten years of training care teams.', photo: avatar3, skills: ['People Management', 'Storytelling'] },
      { name: 'Priya Nair', bio: 'Registered care manager who teaches record keeping that stands up to inspection.', photo: avatar2, skills: ['Data Analysis & Reporting'] },
    ],
    status: 'published',
    source: '5mins',
    addedAt: '2026-08-20T00:00:00.000Z',
    lastModified: '2026-08-20T00:00:00.000Z',
  },
]
