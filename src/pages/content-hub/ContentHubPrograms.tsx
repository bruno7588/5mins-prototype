import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import LeftSidebar from '@/components/LeftSidebar/LeftSidebar'
import Breadcrumb from '@/components/Breadcrumb/Breadcrumb'
import Search from '@/components/Search/Search'
import EmptyState from '@/components/EmptyState/EmptyState'
import noResults from '@/assets/empty-state-illustrations/no-results.svg'
import { getFiveMinsPrograms } from '../programs/programStore'
import ProgramCard from './components/ProgramCard'
import '../programs/ProgramsAdmin.css' // .programs-layout shell
import './ContentHub.css'

/** DES-374: every 5Mins program as a card, newest first (View All from the Content Hub). */
function ContentHubPrograms() {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const programs = useMemo(() => getFiveMinsPrograms(), [])
  const q = query.trim().toLowerCase()
  const rows = q ? programs.filter((p) => `${p.title} ${p.description}`.toLowerCase().includes(q)) : programs

  return (
    <div className="programs-layout">
      <LeftSidebar />
      <main className="hub-main">
        <header className="hub-header hub-header--crumb">
          <Breadcrumb
            items={[{ label: '5Mins Content Hub', onClick: () => navigate('/content-hub') }, { label: 'Programs' }]}
          />
          <div className="hub-header-top">
            <h2 className="hub-title">Programs</h2>
            <Search size="M" value={query} onChange={setQuery} placeholder="Search programs" />
          </div>
          <div className="hub-divider" aria-hidden="true" />
        </header>

        <div className="hub-body">
          {rows.length === 0 ? (
            <EmptyState
              illustration={<img src={noResults} alt="" width={72} height={72} />}
              title="No programs found"
              description={`Nothing matches "${query.trim()}". Check the spelling or try a broader term.`}
              secondaryAction={{ label: 'Clear Search', onClick: () => setQuery('') }}
            />
          ) : (
            <div className="hub-grid">
              {rows.map((p) => (
                <ProgramCard key={p.id} program={p} />
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

export default ContentHubPrograms
