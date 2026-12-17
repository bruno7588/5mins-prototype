import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import LeftSidebar from '@/components/LeftSidebar/LeftSidebar'
import Tabs from '@/components/Tabs/Tabs'
import AuditLog from './components/AuditLog/AuditLog'
import LayoutSettings from './components/LayoutSettings/LayoutSettings'
import CpdSettings from './components/CpdSettings/CpdSettings'
import ContentSettings from './components/ContentSettings/ContentSettings'

import { isFullAdmin } from '@/data/externalTraining'
import './Account.css'

type TabKey =
  | 'layout'
  | 'audit-log'
  | 'skill-lessons'
  | 'instructor-visibility'
  | 'skill-map'
  | 'skill-name'
  | 'categories'
  | 'authentication'
  | 'hugo-ai'
  | 'content-access'
  | 'cpd'

// "Audit log" sits second, right after "Layout" (per Figma).
const TABS: { key: TabKey; label: string }[] = [
  { key: 'layout', label: 'Layout' },
  { key: 'audit-log', label: 'Audit Log' },
  { key: 'skill-lessons', label: 'Skill Lessons Visibility' },
  { key: 'instructor-visibility', label: 'Instructor Visibility' },
  { key: 'skill-map', label: 'Skill Map' },
  { key: 'skill-name', label: 'Skill Name' },
  { key: 'categories', label: 'Categories' },
  { key: 'authentication', label: 'Authentication' },
  { key: 'hugo-ai', label: 'Hugo AI' },
  { key: 'content-access', label: 'Content' },
]

/* DES-364: the CPD tab sits after Audit Log, for full admins of every tenant (Bruno, 2026-12-14). */
const CPD_TAB = { key: 'cpd' as const, label: 'CPD' }

function Account() {
  // Deep link support: /account?tab=audit-log&course=<id> (from the Settings-history
  // button). The course id pre-selects the Target + Course settings filters.
  const [searchParams] = useSearchParams()
  const tabParam = searchParams.get('tab') as TabKey | null
  const courseParam = searchParams.get('course') ?? undefined
  const showCpd = isFullAdmin()
  const auditAt = TABS.findIndex((t) => t.key === 'audit-log')
  const tabs = showCpd ? [...TABS.slice(0, auditAt + 1), CPD_TAB, ...TABS.slice(auditAt + 1)] : TABS
  const [activeTab, setActiveTab] = useState<TabKey>(
    tabParam && tabs.some((t) => t.key === tabParam) ? tabParam : 'layout',
  )

  return (
    <div className="acs-layout">
      <LeftSidebar />
      <main className="acs-main">
        <header className="acs-header">
          <h2 className="acs-title">Account &amp; Settings</h2>
          <div className="acs-divider" aria-hidden="true" />
          <Tabs
            items={tabs}
            activeKey={activeTab}
            onChange={(key) => setActiveTab(key as TabKey)}
            ariaLabel="Settings sections"
            className="acs-tabs"
          />
        </header>

        <div className="acs-body">
          {activeTab === 'audit-log' ? (
            <AuditLog initialCourseId={courseParam} />
          ) : activeTab === 'layout' ? (
            <LayoutSettings />
          ) : activeTab === 'cpd' && showCpd ? (
            <CpdSettings />
          ) : activeTab === 'content-access' ? (
            <ContentSettings />
          ) : (
            <div className="acs-placeholder">
              This section isn’t part of this prototype yet.
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

export default Account
