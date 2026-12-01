import { useEffect, useState } from 'react'
import Search from '@/components/Search/Search'
import EmptyState from '@/components/EmptyState/EmptyState'
import noResults from '@/assets/empty-state-illustrations/no-results.svg'
import { Calendar, Clock, ArrowRight } from 'iconsax-react'
import ConfirmModal from '../../../../components/ConfirmModal/ConfirmModal'
import Tooltip from '../../../../components/Tooltip/Tooltip'
import SideDrawer from '@/components/SideDrawer/SideDrawer'
import Avatar from '@/components/Avatar/Avatar'
import AvatarGroup from '@/components/AvatarGroup/AvatarGroup'
import CsvIcon from '../../../../components/icons/CsvIcon'
import { cadenceRecurrence, cadenceTime, type SavedReport } from '../../../../utils/lrSavedFilters'
import { orgUserByEmail } from '@/data/orgUsers'
import './ReportsListDrawer.css'

const MAX_AVATARS = 3

/** A single 24px avatar: the recipient's photo, or their initials. */
function AvatarCircle({ email }: { email: string }) {
  const user = orgUserByEmail(email)
  return <Avatar src={user?.avatar} name={user?.name ?? email} size={24} />
}

/**
 * Overlapping recipient avatars. Each shows the email on hover; a "+N" button
 * (when there are more than MAX_AVATARS) opens the full recipients modal. The
 * button is page-local because AvatarGroup's own "+N" bubble isn't clickable.
 */
function RecipientAvatars({ emails, onMore }: { emails: string[]; onMore?: () => void }) {
  const shown = emails.slice(0, MAX_AVATARS)
  const overflow = emails.length - shown.length
  return (
    <div className="rl-recipients" aria-label={`${emails.length} recipient${emails.length === 1 ? '' : 's'}`}>
      <AvatarGroup size={24} className="rl-avatars">
        {shown.map((email) => (
          <Tooltip key={email} text={email} position="Bottom" alignment="Start" icon={false} className="rl-avatar-tip">
            <AvatarCircle email={email} />
          </Tooltip>
        ))}
      </AvatarGroup>
      {overflow > 0 && (
        <button
          type="button"
          className="rl-avatar-more"
          onClick={onMore}
          aria-label={`Show all ${emails.length} recipients`}
        >
          +{overflow}
        </button>
      )}
    </div>
  )
}

interface ReportsListDrawerProps {
  open: boolean
  onClose: () => void
  reports: SavedReport[]
  /** Open the Save Report drawer in edit mode. */
  onEdit: (r: SavedReport) => void
  /** Download the report now. */
  onDownload: (r: SavedReport) => void
}

function ReportsListDrawer({
  open,
  onClose,
  reports,
  onEdit,
  onDownload,
}: ReportsListDrawerProps) {
  // Report whose full recipient list is shown in the "Recipients" modal.
  const [recipientsReport, setRecipientsReport] = useState<SavedReport | null>(null)
  // Search by report name; each opening starts from the full list.
  const [query, setQuery] = useState('')
  useEffect(() => {
    if (open) setQuery('')
  }, [open])
  const q = query.trim().toLowerCase()
  const shown = q ? reports.filter((r) => r.name.toLowerCase().includes(q)) : reports

  return (
    <>
      <SideDrawer
        open={open}
        onClose={onClose}
        title="Reports"
        subtitle="Saved views you can export as CSV or email on a schedule."
      >
        {reports.length === 0 ? (
          <p className="rl-empty">No saved reports yet. Build a filter view and choose “Save Report”.</p>
        ) : (
          <div className="rl-body">
          <Search
            value={query}
            onChange={setQuery}
            placeholder="Search reports"
            ariaLabel="Search reports"
            className="rl-search"
          />
          {shown.length === 0 ? (
            <EmptyState
              illustration={<img src={noResults} alt="" width={72} height={72} />}
              title="No results"
              description="Try a different report name."
            />
          ) : (
          <div className="rl-list">
            {shown.map((r) => (
              <div className="rl-item" key={r.id}>
                <div className="rl-item-header">
                  <button
                    type="button"
                    className="rl-item-title"
                    onClick={() => onEdit(r)}
                  >
                    {r.name}
                  </button>

                  {r.scheduled && (
                    <div className="rl-item-meta">
                      <span className="rl-meta">
                        <Calendar size={16} color="var(--text-secondary)" variant="Linear" />
                        {cadenceRecurrence(r)}
                      </span>
                      <span className="rl-meta">
                        <Clock size={16} color="var(--text-secondary)" variant="Linear" />
                        {cadenceTime(r)}
                      </span>
                    </div>
                  )}
                </div>

                <div className="rl-item-info">
                  <div className="rl-item-badges">
                    {r.scheduled ? (
                      r.recipients.length > 0 && (
                        <RecipientAvatars emails={r.recipients} onMore={() => setRecipientsReport(r)} />
                      )
                    ) : (
                      <span className="rl-no-schedule">
                        <Calendar size={16} color="currentColor" variant="Linear" />
                        No schedule
                      </span>
                    )}
                  </div>

                  <div className="rl-item-actions">
                    <Tooltip text="Download report" position="Top" icon={false}>
                      <button
                        type="button"
                        className="rl-icon-btn"
                        aria-label={`Download ${r.name}`}
                        onClick={() => onDownload(r)}
                      >
                        <CsvIcon size={20} color="var(--text-secondary)" />
                      </button>
                    </Tooltip>

                    <Tooltip text="Edit report" position="Top" alignment="End" icon={false}>
                      <button
                        type="button"
                        className="rl-open-btn"
                        aria-label={`Edit ${r.name}`}
                        onClick={() => onEdit(r)}
                      >
                        <ArrowRight size={16} color="var(--text-secondary)" variant="Linear" />
                      </button>
                    </Tooltip>
                  </div>
                </div>
              </div>
            ))}
          </div>
          )}
          </div>
        )}
      </SideDrawer>

      {/* Full recipient list — opened from the "+N" avatar (Figma 11643:136449). */}
      <ConfirmModal
        open={!!recipientsReport}
        onClose={() => setRecipientsReport(null)}
        className="recipients-modal"
        closable
      >
        {recipientsReport && (
          <>
            <div className="recipients-modal-header">
              <h2 className="recipients-modal-title">Recipients</h2>
              <div className="recipients-modal-divider" />
            </div>
            <div className="recipients-modal-list">
              {recipientsReport.recipients.map((email) => (
                <div className="recipients-modal-item" key={email}>
                  <AvatarCircle email={email} />
                  <span className="recipients-modal-email">{email}</span>
                </div>
              ))}
            </div>
          </>
        )}
      </ConfirmModal>
    </>
  )
}

export default ReportsListDrawer
