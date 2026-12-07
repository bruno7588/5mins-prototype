import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { ExportSquare, Google, VideoCircle } from 'iconsax-react'
import CloseButton from '@/components/CloseButton/CloseButton'
import TeamsIcon from '@/components/icons/TeamsIcon'
import { MEETING_TOOL_LABEL, setMeetingTool, type MeetingTool } from '@/data/events'
import './EventAdmin.css'

const TOOLS: { key: MeetingTool; icon: ReactNode }[] = [
  { key: 'zoom', icon: <VideoCircle size={32} color="var(--text-primary)" variant="Linear" /> },
  { key: 'google_meet', icon: <Google size={32} color="var(--text-primary)" variant="Linear" /> },
  { key: 'teams', icon: <TeamsIcon size={32} color="var(--text-primary)" /> },
]

/** First online event: pick the organisation's conferencing tool (Figma 10113:204511). */
function ConnectMeetingTool() {
  const navigate = useNavigate()
  const choose = (tool: MeetingTool) => {
    setMeetingTool(tool)
    navigate('/manage/events', { replace: true, state: { toast: `Connected with ${MEETING_TOOL_LABEL[tool]}` } })
  }
  return (
    <div className="eva-create">
      <div className="eva-create__close">
        <CloseButton variant="fullscreen" ariaLabel="Close" onClick={() => navigate('/manage/events')} />
      </div>
      <div className="eva-create__column eva-connect">
        <div className="eva-connect__head">
          <h2 className="eva-title">Choose your organisation's conferencing tool</h2>
          <p className="eva-connect__sub">
            Once selected, this will become the default for your organisation. Choose carefully, as this cannot be reversed.
          </p>
        </div>
        <div className="eva-connect__grid">
          {TOOLS.map((t) => (
            <div key={t.key} className="eva-connect__card">
              <button type="button" className="eva-connect__pick" onClick={() => choose(t.key)}>
                {t.icon}
                <span className="eva-connect__name">{MEETING_TOOL_LABEL[t.key]}</span>
              </button>
              <span className="eva-connect__learn ui-disabled" aria-disabled="true">
                Learn more
                <ExportSquare size={16} color="currentColor" variant="Linear" />
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default ConnectMeetingTool
