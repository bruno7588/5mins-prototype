import { useState } from 'react'
import { useCurrentUser } from '../../../../hooks/useCurrentUser'
import ToastContainer, { useToast } from '@/components/Toast/Toast'
import WorkflowCard from './WorkflowCard'
import EmailPreviewModal from './EmailPreviewModal'
import CourseRemindersCard, { type Reminder } from './CourseRemindersCard'
import WelcomeEmailsCard, { JOIN_DEFAULTS, type JoinEmails } from './WelcomeEmailsCard'
import { reminderDefault } from './email/emailContent'
import './WorkflowsTab.css'

// Built-in reminders start with today's 5Mins text (DES-348 1.3). The 14-day reminder
// is DES-359: on by default, alongside the 7-day and 1-day ones.
const SEED_REMINDERS: Reminder[] = [
  { id: 'r_seed_14', days: 14, ...reminderDefault(14), system: true },
  { id: 'r_seed_7', days: 7, ...reminderDefault(7), system: true },
  { id: 'r_seed_1', days: 1, ...reminderDefault(1), system: true },
]

function WorkflowsTab() {
  const user = useCurrentUser()
  const { toasts, show: showToast } = useToast()
  // Turning a workflow on or off confirms with a success toast.
  const confirmToggle = (name: string, verb: 'is' | 'are', on: boolean) =>
    showToast('success', `${name} ${verb} now ${on ? 'active' : 'inactive'}`)
  const [enabled, setEnabled] = useState(false)
  const [frequency, setFrequency] = useState('week')
  const [excluded, setExcluded] = useState<string[]>([])
  const [previewOpen, setPreviewOpen] = useState(false)
  const [remindersEnabled, setRemindersEnabled] = useState(true)
  const [reminders, setReminders] = useState<Reminder[]>(SEED_REMINDERS)
  const [joinEmails, setJoinEmails] = useState<JoinEmails>({
    invite: { ...JOIN_DEFAULTS.invite, custom: false },
    inviteReminder3: { ...JOIN_DEFAULTS.inviteReminder3, custom: false, on: true },
    inviteReminder5: { ...JOIN_DEFAULTS.inviteReminder5, custom: false, on: true },
    inviteReminder7: { ...JOIN_DEFAULTS.inviteReminder7, custom: false, on: true },
    welcome: { ...JOIN_DEFAULTS.welcome, custom: false },
  })

  if (user.role !== 'admin') {
    return (
      <div className="workflows-tab">
        <div className="workflows-empty">
          <p className="workflows-empty__title">Workflows are admin-only</p>
          <p className="workflows-empty__sub">Ask an admin to enable workflows for your team.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="workflows-tab">
      <WorkflowCard
        enabled={enabled}
        frequency={frequency}
        excluded={excluded}
        lastSent="Apr 27 to 4 managers"
        onToggle={() => {
          confirmToggle('Team progress update', 'is', !enabled)
          setEnabled(!enabled)
        }}
        onFrequencyChange={setFrequency}
        onExcludedChange={setExcluded}
        onPreview={() => setPreviewOpen(true)}
      />
      <CourseRemindersCard
        enabled={remindersEnabled}
        reminders={reminders}
        onToggle={() => {
          confirmToggle('Course reminders', 'are', !remindersEnabled)
          setRemindersEnabled(!remindersEnabled)
        }}
        onChange={setReminders}
      />
      <WelcomeEmailsCard
        emails={joinEmails}
        onChange={(key, email) => setJoinEmails((all) => ({ ...all, [key]: email }))}
      />
      <EmailPreviewModal open={previewOpen} onClose={() => setPreviewOpen(false)} />
      <ToastContainer toasts={toasts} />
    </div>
  )
}

export default WorkflowsTab
