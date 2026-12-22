import { useState } from 'react'
import { Slack, Sms } from 'iconsax-react'
import logoUrl from '@/assets/certificate/5mins-logo.svg'
import ConfirmModal from '@/components/ConfirmModal/ConfirmModal'
import ContentSwitcher from '@/components/ContentSwitcher/ContentSwitcher'
import Tabs from '@/components/Tabs/Tabs'
import TeamsIcon from '@/components/icons/TeamsIcon'
import SectionHeader from '@/pages/your-courses/components/SectionHeader/SectionHeader'
import LiveEmail from '../WorkflowsTab/email/LiveEmail'
import { INTEGRATIONS, ORG_NAME } from '../WorkflowsTab/email/emailContent'
import '../WorkflowsTab/email/EmailPreview.css'
import './PassScoreNotifications.css'

/* DES-382 (DEV-5686): the notification a learner gets when a Pass Score change changes
   their result. One version for each group; each learner gets one notification, on email,
   Slack and Microsoft Teams. Copy: PRD "Recommended copy" (draft, still open).
   Reuses the DES-348 preview frames (epv-). Prefix: psn-
   Prototype only: opens from ?notifications=1 on the course page. */

type Version = 'lost' | 'failed' | 'reset' | 'passed'
type Channel = 'email' | 'slack' | 'teams'

interface VersionCopy {
  label: string
  subject: string
  preheader: string
  /** Email paragraphs above and below the button. */
  above: string[]
  below: string[]
  cta: string
  chat: string
}

const copyFor = (course: string): Record<Version, VersionCopy> => ({
  lost: {
    label: 'Lost Completion',
    subject: `Complete ${course} again`,
    preheader: 'The course changed after you completed it.',
    above: [
      `${ORG_NAME} changed ${course} after you completed it. Your completion and certificate are removed.`,
      'Open the course to see what you need to do.',
    ],
    below: ['Complete it by Friday 30 May.'],
    cta: 'Open Course',
    chat: `${ORG_NAME} changed ${course} after you completed it. Open the course to see what you need to do.`,
  },
  failed: {
    label: 'Failed',
    subject: `Your result for ${course} changed`,
    preheader: 'The pass score is now 90%.',
    above: [
      `${ORG_NAME} changed the pass score of ${course} to 90%. Your score is 78%, so your result is now Failed and your certificate is removed.`,
      'You have 2 attempts left. Retake the quizzes to pass.',
    ],
    below: [],
    cta: 'Retake Quizzes',
    chat: `Your result for ${course} is now Failed. The pass score is now 90%, and your score is 78%.`,
  },
  reset: {
    label: 'Progress Reset',
    subject: `Start ${course} again`,
    preheader: 'Your progress was reset after a pass score change.',
    above: [
      `${ORG_NAME} changed the pass score of ${course} to 90%. Your score is 78%, so your result is Failed.`,
      'Your progress is reset to 0%. Start the course again to pass.',
    ],
    below: [],
    cta: 'Start Course',
    chat: `Your progress in ${course} is reset to 0%. The pass score is now 90%, and your score is 78%.`,
  },
  passed: {
    label: 'Passed',
    subject: `You passed ${course}!`,
    preheader: 'Your certificate is ready.',
    above: [
      `${ORG_NAME} changed the pass score of ${course} to 70%. Your score of 78% now passes. Your certificate is ready.`,
    ],
    below: ['You do not need to retake the quizzes.'],
    cta: 'View Certificate',
    chat: `You passed ${course}! The pass score is now 70%, and your score is 78%.`,
  },
})

const VERSIONS: Version[] = ['lost', 'failed', 'reset', 'passed']

const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const paragraphs = (lines: string[]) => lines.map((l) => `<p>${escapeHtml(l)}</p>`).join('')

interface Props {
  open: boolean
  onClose: () => void
  courseTitle: string
}

function PassScoreNotifications({ open, onClose, courseTitle }: Props) {
  const [version, setVersion] = useState<Version>('lost')
  const [channel, setChannel] = useState<Channel>('email')
  const copy = copyFor(courseTitle)[version]

  const channels: { id: Channel; label: string; icon: React.ReactNode }[] = [
    { id: 'email', label: 'Email', icon: <Sms size={16} color="currentColor" variant="Linear" /> },
    ...(INTEGRATIONS.slack
      ? [{ id: 'slack' as const, label: 'Slack', icon: <Slack size={16} color="currentColor" variant="Linear" /> }]
      : []),
    ...(INTEGRATIONS.teams ? [{ id: 'teams' as const, label: 'Microsoft Teams', icon: <TeamsIcon size={16} /> }] : []),
  ]

  const panel =
    channel === 'email' ? (
      <div className="epv-mail">
        <dl className="epv-inbox">
          <dt>From</dt>
          <dd>5Mins</dd>
          <dt>Subject</dt>
          <dd className="epv-inbox__subject">{copy.subject}</dd>
          <dt>Preview</dt>
          <dd>{copy.preheader}</dd>
        </dl>
        <div className="epv-frame epv-frame--email">
          <LiveEmail locked="button" buttonLabel={copy.cta} above={paragraphs(copy.above)} below={paragraphs(copy.below)} />
        </div>
      </div>
    ) : (
      <div className="epv-frame">
        <div className={`epv-chat epv-chat--${channel}`}>
          <span className="epv-app-icon" aria-hidden="true">
            <img src={logoUrl} alt="" />
          </span>
          <div className="epv-chat__main">
            <div className="epv-chat__meta">
              <strong>5Mins</strong>
              {channel === 'slack' && <span className="epv-chat__tag">APP</span>}
              <span className="epv-chat__time">10:00</span>
            </div>
            <p className="epv-chat__text">{copy.chat}</p>
            <span className="psn-chat-btn">{copy.cta}</span>
          </div>
        </div>
      </div>
    )

  return (
    <ConfirmModal open={open} onClose={onClose} closable className="epv psn" ariaLabel="Preview Pass Score change notifications">
      <SectionHeader title="Preview" description="Notifications after a Pass Score change" divider />
      <ContentSwitcher
        className="psn-versions"
        ariaLabel="Notification version"
        items={VERSIONS.map((v) => ({ key: v, label: copyFor(courseTitle)[v].label }))}
        activeKey={version}
        onChange={(key) => setVersion(key as Version)}
      />
      <Tabs
        className="epv-tabs"
        ariaLabel="Where it shows"
        items={channels.map((c) => ({ key: c.id, label: <>{c.icon}{c.label}</> }))}
        activeKey={channel}
        onChange={(key) => setChannel(key as Channel)}
      />
      <div className="epv-panel psn-panel" role="tabpanel">
        {panel}
      </div>
    </ConfirmModal>
  )
}

export default PassScoreNotifications
