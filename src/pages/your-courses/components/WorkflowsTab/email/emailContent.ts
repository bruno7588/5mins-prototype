import coachesImg from '@/assets/email/welcome-coaches.png'
import appImg from '@/assets/email/welcome-app.gif'
import avatar1 from '@/assets/avatars/avatar-1.jpg'
import avatar2 from '@/assets/avatars/avatar-2.jpg'
import avatar3 from '@/assets/avatars/avatar-3.jpg'
import avatar4 from '@/assets/avatars/avatar-4.jpg'
import googleLogo from '@/assets/email/google.svg'
import microsoftLogo from '@/assets/email/microsoft.svg'

/* Content for the customisable emails (DES-348): personal fields, today's 5Mins
   text for each email, starter text for new reminders, and the sample values the
   preview fills in. Subjects and messages are stored as editor HTML: a field is
   <span data-field="first_name"></span>, the locked button or course card is
   <div data-locked-block="button|course"></div>. */

export const ORG_NAME = 'Acme Corp'
export const ORG_INITIALS = 'AC'

// Demo organisation (D12): Slack and Microsoft Teams connected, AI writing on.
export const INTEGRATIONS = { slack: true, teams: true, ai: true }

export const SUBJECT_MAX = 200
export const MESSAGE_MAX = 4000

export type FieldKey =
  | 'first_name'
  | 'last_name'
  | 'full_name'
  | 'email'
  | 'org'
  | 'invited_by'
  | 'course_name'
  | 'due_date'
  | 'days_left'
  | 'lessons'
  | 'duration'

export type FieldGroup = 'Person' | 'Organisation' | 'Invite' | 'Course'

interface FieldDef {
  label: string
  group: FieldGroup
  sample: string
  /** What people see when the value is missing. */
  fallback?: string
}

export const FIELDS: Record<FieldKey, FieldDef> = {
  first_name: { label: 'First name', group: 'Person', sample: 'Alex', fallback: 'there' },
  last_name: { label: 'Last name', group: 'Person', sample: 'Morgan', fallback: 'left out' },
  full_name: { label: 'Full name', group: 'Person', sample: 'Alex Morgan', fallback: 'there' },
  email: { label: 'Email', group: 'Person', sample: 'alex.morgan@acme.example' },
  org: { label: 'Organisation name', group: 'Organisation', sample: ORG_NAME },
  invited_by: { label: 'Invited by', group: 'Invite', sample: 'Jordan Lee', fallback: 'organisation name' },
  course_name: { label: 'Course name', group: 'Course', sample: 'Giving Great Feedback' },
  due_date: { label: 'Due date', group: 'Course', sample: 'November 20, 2026' },
  days_left: { label: 'Days left', group: 'Course', sample: '7 days' },
  lessons: { label: 'Number of lessons', group: 'Course', sample: '8 lessons' },
  duration: { label: 'Course duration', group: 'Course', sample: '40 mins' },
}

const PERSON_FIELDS: FieldKey[] = ['first_name', 'last_name', 'full_name', 'email', 'org']
const COURSE_FIELDS: FieldKey[] = ['course_name', 'due_date', 'days_left', 'lessons', 'duration']

/** reminder: course reminders; invite: the invitation email; inviteReminder: invite reminders. */
export type EmailType = 'reminder' | 'welcome' | 'invite' | 'inviteReminder'

export const fieldsFor = (type: EmailType): FieldKey[] =>
  type === 'reminder'
    ? [...PERSON_FIELDS, ...COURSE_FIELDS]
    : type === 'invite'
      ? [...PERSON_FIELDS, 'invited_by']
      : PERSON_FIELDS

export interface EmailText {
  subject: string
  body: string
}

const f = (key: FieldKey) => `<span data-field="${key}"></span>`
const plural = (days: number) => `${days} ${days === 1 ? 'day' : 'days'}`

export const LOCKED_BUTTON = '<div data-locked-block="button"></div>'
export const LOCKED_COURSE = '<div data-locked-block="course"></div>'
export const LOCKED_ACTIVATE = '<div data-locked-block="activate"></div>'

/** Images in the welcome email. Admins can delete them, not add new ones. */
export const EMAIL_IMAGES = {
  coaches: { src: coachesImg, alt: 'Some of our coaches and partners, with the skills they teach' },
  app: { src: appImg, alt: 'The progress page in the 5Mins app' },
} as const
export type EmailImageKey = keyof typeof EMAIL_IMAGES
const img = (key: EmailImageKey) =>
  `<img data-email-image="${key}" src="${EMAIL_IMAGES[key].src}" alt="${EMAIL_IMAGES[key].alt}">`

/** Sign-in logos in the invitation email, next to the sign-up options. Admins can
    delete them, not replace them. */
export const EMAIL_LOGOS = {
  google: { src: googleLogo, alt: 'Google' },
  microsoft: { src: microsoftLogo, alt: 'Microsoft' },
} as const
export type EmailLogoKey = keyof typeof EMAIL_LOGOS
const logo = (key: EmailLogoKey) =>
  `<img data-email-logo="${key}" src="${EMAIL_LOGOS[key].src}" alt="${EMAIL_LOGOS[key].alt}">`

/** The locked block's button label, by kind. */
export const LOCKED_LABEL = { button: 'Download Now', activate: 'Activate Your Account' } as const

const SIGN_OFF = "<p>That's it! See you in 5Mins! 🚀</p><p><strong>Team 5Mins</strong></p>"

/** Today's 5Mins text for the built-in reminders. The 14-day reminder has its own
    wording (DES-359); the 7-day and 1-day ones share theirs. */
export const reminderDefault = (days: number): EmailText =>
  days === 14
    ? {
        subject: '<p>On your radar: Complete your course</p>',
        body:
          `<p>Hi ${f('first_name')} 👋</p>` +
          '<p>Your course is waiting for you - 14 days left to complete it.</p>' +
          '<p>It only takes a few minutes a day to finish on time.</p>' +
          LOCKED_COURSE +
          SIGN_OFF,
      }
    : {
        subject: `<p>${plural(days)} left to complete your course</p>`,
        body:
          `<p>Hi ${f('first_name')} 👋</p>` +
          `<p>Your course is waiting for you - just ${plural(days)} remaining to complete it.</p>` +
          '<p>Take a moment today to start your learning journey.</p>' +
          LOCKED_COURSE +
          SIGN_OFF,
      }

/** The 5Mins text a built-in reminder uses on Slack, Microsoft Teams and the phone when
    that text is not simply its email subject. Only the 14-day reminder has one (DES-359). */
export const reminderChannelDefault = (days: number): { phoneTitle: string; chatLine: string } | null =>
  days === 14
    ? {
        phoneTitle: 'On your radar 📡 14 days left',
        chatLine: '📡 On your radar: Complete your assigned course. Start here',
      }
    : null

/** Starter text for reminders admins add, so they don't begin from a blank page. */
export const REMINDER_STARTER: EmailText = {
  subject: `<p>${f('days_left')} to complete your course</p>`,
  body:
    `<p>Hi ${f('first_name')} 👋</p>` +
    `<p>You have ${f('days_left')} left to complete <strong>${f('course_name')}</strong>. It's due on ${f('due_date')}.</p>` +
    '<p>Most lessons take about 5 minutes, so you can make good progress today.</p>' +
    LOCKED_COURSE +
    `<p>See you there,</p><p>${f('org')}</p>`,
}

/** Today's 5Mins welcome email, as editable text (D13 template). */
export const WELCOME_DEFAULT: EmailText = {
  subject: '<p>Welcome to 5Mins 🎉</p>',
  body:
    `<p><strong>Hey ${f('first_name')} 👋,</strong></p>` +
    '<p>Thanks for signing up to 5Mins! Before you start learning, there are a few things you should know.</p>' +
    '<h3>Our library</h3>' +
    "<p>🍿 We've got over 10,000 video lessons (we call them Shorts) covering 100+ sought after skills.</p>" +
    '<p>🔥 We partner with over 150 coaches, high-growth companies and professors to bring you bite-sized lessons that pack a punch!</p>' +
    img('coaches') +
    "<h3>Track your team's progress</h3>" +
    '<p>📈 Invite your team and watch them grow their skills on the progress page.</p>' +
    "<p>🏅 View your team's leaderboard and how they stack up against other teams.</p>" +
    img('app') +
    '<h3>The 5Mins app</h3>' +
    "<p>📱 To track your progress you'll need the 5Mins app, download it below.</p>" +
    LOCKED_BUTTON +
    "<p>That's it! See you in 5Mins! 🚀</p><p>Team 5Mins</p>",
}

/** Today's 5Mins invitation email, as editable text (phase 2, 2.1). */
export const INVITE_DEFAULT: EmailText = {
  subject: `<p>${f('invited_by')} has invited you to 5Mins</p>`,
  body:
    `<p><strong>Hey ${f('first_name')} 👋,</strong></p>` +
    `<p>5Mins has launched with ${f('org')} and you're invited!</p>` +
    '<p>Your account is ready to go, you just need to activate it below!</p>' +
    "<h3>With 5Mins you'll discover:</h3>" +
    '<ul><li><p>🚀 Engaging micro-lessons tailored to your interests</p></li>' +
    '<li><p>🏆 Interactive quizzes and courses that make learning fun</p></li>' +
    '<li><p>🔥 A personalised journey to help you achieve your goals</p></li></ul>' +
    "<p>Here's a tip, you can sign up in minutes with:</p>" +
    `<ul><li><p>${logo('google')} Your work Google or Gmail account</p></li>` +
    `<li><p>${logo('microsoft')} Your work Microsoft or Outlook account</p></li></ul>` +
    '<p><strong>Are you ready for lift-off? 🚀</strong></p>' +
    LOCKED_ACTIVATE,
}

/** Sample photos of colleagues who've joined, in the 3-day invite reminder (DES-380).
    Each person gets photos and the real number from their own organisation. Admins
    can delete the block, not change it. */
export const JOINED_PHOTOS = [avatar1, avatar2, avatar3, avatar4]
export const JOINED_LINE = `+12 joined ${ORG_NAME}`
const joinedPhotos =
  '<div data-email-image="joined" class="email-joined"><span class="email-joined__photos">' +
  JOINED_PHOTOS.map((src) => `<img src="${src}" alt="">`).join('') +
  `</span><span class="email-joined__line">${JOINED_LINE}</span></div>`

const MADDIE_SIGN_OFF = '<p>See you in 5Mins! 🚀</p><p>Maddie, Head of Community at 5Mins</p>'

export type InviteReminderDay = 3 | 5 | 7
export const INVITE_REMINDER_DAYS: InviteReminderDay[] = [3, 5, 7]

/** Today's 5Mins text for each invite reminder (DEV-5468). Day 3 has a different line
    for Managers; a custom Day 3 is one text for everyone, so it starts with the Users' line. */
export const inviteReminderDefault = (day: InviteReminderDay): EmailText => {
  const hey = `<p>Hey ${f('first_name')} 👋,</p>`
  if (day === 3)
    return {
      subject: '<p>Your team is missing you on 5Mins! ☹️</p>',
      body:
        hey +
        '<p>This is Maddie, Head of Community from 5Mins. Very excited to have you here!</p>' +
        '<p>Your teammates have already started learning and growing!</p>' +
        joinedPhotos +
        '<p>Your team is all set up, activate your account below to get going!</p>' +
        LOCKED_ACTIVATE +
        MADDIE_SIGN_OFF,
    }
  if (day === 5)
    return {
      subject: '<p>5 minutes a day is all it takes ⏱️</p>',
      body:
        hey +
        '<p>Lessons on 5Mins take about 5 minutes, so you can learn on your phone or computer whenever it suits you.</p>' +
        `<p>Activate your account to see what ${f('org')} has lined up for you.</p>` +
        LOCKED_ACTIVATE +
        MADDIE_SIGN_OFF,
    }
  return {
    subject: '<p>Activate your 5Mins account</p>',
    body:
      hey +
      `<p>Just a quick reminder that your ${f('org')} account on 5Mins isn't active yet. It only takes a minute to activate.</p>` +
      "<p>This is the last reminder we'll send you.</p>" +
      LOCKED_ACTIVATE +
      MADDIE_SIGN_OFF,
  }
}

/** Sender name (D19): customised emails come from the organisation via 5Mins. */
export function senderFor(type: EmailType, customised: boolean) {
  if (customised) return `${ORG_NAME} via 5Mins`
  if (type === 'welcome') return '5Mins Team'
  if (type === 'inviteReminder') return 'Maddie from 5Mins'
  return '5Mins'
}

const parse = (html: string) => new DOMParser().parseFromString(html, 'text/html').body

/** Replaces fields with sample values. `days` sets the Days left sample. */
export function fillFields(html: string, days?: number): string {
  const body = parse(html)
  body.querySelectorAll<HTMLElement>('[data-field]').forEach((el) => {
    const key = el.dataset.field as FieldKey
    const value = key === 'days_left' && days ? plural(days) : FIELDS[key]?.sample ?? ''
    el.replaceWith(document.createTextNode(value))
  })
  return body.innerHTML
}

/** The subject as people read it, with sample values. */
export const subjectText = (html: string, days?: number) =>
  parse(fillFields(html, days)).textContent?.trim() ?? ''

/** Splits a message around its locked block, for the live email. */
export function splitBody(html: string): { above: string; below: string } {
  const [above, below = ''] = html.split(/<div data-locked-block="[a-z]+"[^>]*><\/div>/)
  return { above, below }
}
