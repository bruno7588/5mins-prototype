import { useEffect, useState } from 'react'
import { setAdminMenuOpen, useAdminMenuOpen } from '@/components/TopNav/adminMenu'
import { useNavigate, useLocation } from 'react-router-dom'
import {
  Home,
  UserTick,
  Book,
  Profile2User,
  Flash,
  Diagram,
  Award,
  DocumentText,
  Calendar,
  Setting2,
  Teacher,
  MessageQuestion,
  ArrowDown2,
  ArrowUp2,
} from 'iconsax-react'
import { buildInitialMappings } from '../../pages/roles/data/mockHrisMappings'
import { initialCompanyRoles, fiveMinsRoles } from '../../pages/roles/data/mockRoles'
import Collapse from '@/components/Collapse/Collapse'
import { Logo } from '@/pages/my-team/MyTeam'
import './LeftSidebar.css'

const iconSize = 20
// The tenant's menu colours when a custom theme is set (brandTheme.ts), else the tokens.
const iconColor = 'var(--brand-nav, var(--text-secondary))'
const activeIconColor = 'var(--brand-selected, var(--text-selected))'

const unmappedRolesCount = buildInitialMappings(initialCompanyRoles, fiveMinsRoles)
  .filter(m => m.status !== 'mapped').length

function LeftSidebar() {
  const navigate = useNavigate()
  const location = useLocation()
  const activePage = location.pathname

  const isPeopleSection = activePage === '/people' || activePage === '/user-fields' || activePage === '/roles'
  const isContentHub = activePage.startsWith('/content-hub')
  const isContentSection =
    isContentHub || activePage.startsWith('/programs') || activePage === '/content-library' || activePage === '/your-courses'
  const isRecordsSection = activePage.startsWith('/learning-records')

  const [peopleOpen, setPeopleOpen] = useState(isPeopleSection)
  const [contentOpen, setContentOpen] = useState(true)
  const [recordsOpen, setRecordsOpen] = useState(isRecordsSection)
  const menuOpen = useAdminMenuOpen()
  // Picking a page closes the slide-in menu.
  useEffect(() => setAdminMenuOpen(false), [activePage])
  // An open group whose child is the current page: Bold label and Bold icon, both
  // --text-secondary, no row fill (Figma 10372:4045).
  const peopleParent = peopleOpen && isPeopleSection
  const contentParent = contentOpen && isContentSection
  const recordsParent = recordsOpen && isRecordsSection

  return (
    <>
    <aside className={`left-sidebar${menuOpen ? ' left-sidebar--open' : ''}`}>
      <nav className="left-sidebar-nav">
        {/* Home */}
        <button className="sidebar-item ui-disabled" disabled>
          <span className="sidebar-item-icon">
            <Home size={iconSize} color={iconColor} variant="Linear" />
          </span>
          <span className="sidebar-item-label">Home</span>
        </button>

        {/* People & Teams (expandable) */}
        <button className={`sidebar-item${peopleParent ? ' sidebar-item--parent' : ''}`} onClick={() => setPeopleOpen(!peopleOpen)}>
          <span className="sidebar-item-icon">
            <Profile2User size={iconSize} color={iconColor} variant={peopleParent ? 'Bold' : 'Linear'} />
          </span>
          <span className="sidebar-item-label">
            People &amp; Teams
            {!peopleOpen && unmappedRolesCount > 0 && (
              <span
                className="sidebar-item-label__dot"
                aria-label={`${unmappedRolesCount} unmapped role${unmappedRolesCount !== 1 ? 's' : ''}`}
              />
            )}
          </span>
          <span className="sidebar-item-chevron">
            {peopleOpen ? (
              <ArrowUp2 size={14} color="var(--text-tertiary)" />
            ) : (
              <ArrowDown2 size={14} color="var(--text-tertiary)" />
            )}
          </span>
        </button>
        <Collapse open={peopleOpen}>
          <div className="sidebar-sub-items">
            <button
              className={`sidebar-sub-item${activePage === '/people' ? ' sidebar-sub-item--active' : ''}`}
              onClick={() => navigate('/people')}
            >
              People
            </button>
            <button className="sidebar-sub-item ui-disabled" disabled>Teams</button>
            <button className="sidebar-sub-item ui-disabled" disabled>Cohorts</button>
            <button
              className={`sidebar-sub-item${activePage === '/user-fields' ? ' sidebar-sub-item--active' : ''}`}
              onClick={() => navigate('/user-fields')}
            >
              Custom Fields
            </button>
            <button
              className={`sidebar-sub-item${activePage === '/roles' ? ' sidebar-sub-item--active' : ''}`}
              onClick={() => navigate('/roles')}
            >
              <span>Roles</span>
              {unmappedRolesCount > 0 && (
                <span
                  className="sidebar-sub-item__badge"
                  aria-label={`${unmappedRolesCount} unmapped role${unmappedRolesCount !== 1 ? 's' : ''}`}
                >
                  {unmappedRolesCount}
                </span>
              )}
            </button>
          </div>
        </Collapse>

        {/* Content (expandable) */}
        <button className={`sidebar-item${contentParent ? ' sidebar-item--parent' : ''}`} onClick={() => setContentOpen(!contentOpen)}>
          <span className="sidebar-item-icon">
            <Book size={iconSize} color={iconColor} variant={contentParent ? 'Bold' : 'Linear'} />
          </span>
          <span className="sidebar-item-label">Content</span>
          <span className="sidebar-item-chevron">
            {contentOpen ? (
              <ArrowUp2 size={14} color="var(--text-tertiary)" />
            ) : (
              <ArrowDown2 size={14} color="var(--text-tertiary)" />
            )}
          </span>
        </button>
        <Collapse open={contentOpen}>
          <div className="sidebar-sub-items">
            {/* DES-374: smallest unit upward, 5Mins catalogue first. */}
            <button
              className={`sidebar-sub-item${isContentHub ? ' sidebar-sub-item--active' : ''}`}
              onClick={() => navigate('/content-hub')}
            >
              5Mins Content Hub
            </button>
            <button
              className={`sidebar-sub-item${activePage === '/content-library' ? ' sidebar-sub-item--active' : ''}`}
              onClick={() => navigate('/content-library')}
            >
              Your Content
            </button>
            <button
              className={`sidebar-sub-item${activePage === '/your-courses' ? ' sidebar-sub-item--active' : ''}`}
              onClick={() => navigate('/your-courses')}
            >
              Your Courses
            </button>
            <button
              className={`sidebar-sub-item${activePage.startsWith('/programs') ? ' sidebar-sub-item--active' : ''}`}
              onClick={() => navigate('/programs')}
            >
              Your Programs
            </button>
          </div>
        </Collapse>

        {/* Enrolments: tracking learners across every course (Active Enrolments and Dashboard
            tabs), apart from Content so tenants who never author courses still find it. */}
        <button
          className={`sidebar-item${activePage === '/enrolments' ? ' sidebar-item--active' : ''}`}
          onClick={() => navigate('/enrolments')}
        >
          <span className="sidebar-item-icon">
            <UserTick
              size={iconSize}
              color={activePage === '/enrolments' ? activeIconColor : iconColor}
              variant={activePage === '/enrolments' ? 'Bold' : 'Linear'}
            />
          </span>
          <span className="sidebar-item-label">Enrolments</span>
        </button>

        {/* Automations */}
        <button
          className={`sidebar-item${activePage === '/automations' ? ' sidebar-item--active' : ''}`}
          onClick={() => navigate('/automations')}
        >
          <span className="sidebar-item-icon">
            <Flash
              size={iconSize}
              color={activePage === '/automations' ? activeIconColor : iconColor}
              variant={activePage === '/automations' ? 'Bold' : 'Linear'}
            />
          </span>
          <span className="sidebar-item-label">Automations</span>
        </button>

        {/* Reports */}
        <button className="sidebar-item ui-disabled" disabled>
          <span className="sidebar-item-icon">
            <Diagram size={iconSize} color={iconColor} variant="Linear" />
          </span>
          <span className="sidebar-item-label">Reports</span>
        </button>

        {/* Skills */}
        <button className="sidebar-item ui-disabled" disabled>
          <span className="sidebar-item-icon">
            <Award size={iconSize} color={iconColor} variant="Linear" />
          </span>
          <span className="sidebar-item-label">Skills</span>
        </button>

        {/* Learning Records (expandable) */}
        <button className={`sidebar-item${recordsParent ? ' sidebar-item--parent' : ''}`} onClick={() => setRecordsOpen(!recordsOpen)}>
          <span className="sidebar-item-icon">
            <DocumentText size={iconSize} color={iconColor} variant={recordsParent ? 'Bold' : 'Linear'} />
          </span>
          <span className="sidebar-item-label">Learning Records</span>
          <span className="sidebar-item-chevron">
            {recordsOpen ? (
              <ArrowUp2 size={14} color="var(--text-tertiary)" />
            ) : (
              <ArrowDown2 size={14} color="var(--text-tertiary)" />
            )}
          </span>
        </button>
        <Collapse open={recordsOpen}>
          <div className="sidebar-sub-items">
            <button
              className={`sidebar-sub-item${activePage === '/learning-records' ? ' sidebar-sub-item--active' : ''}`}
              onClick={() => navigate('/learning-records')}
            >
              5Mins Courses
            </button>
            <button
              className={`sidebar-sub-item${activePage === '/learning-records/external' ? ' sidebar-sub-item--active' : ''}`}
              onClick={() => navigate('/learning-records/external')}
            >
              External Training
            </button>
          </div>
        </Collapse>

        {/* Events */}
        <button className="sidebar-item ui-disabled" disabled>
          <span className="sidebar-item-icon">
            <Calendar size={iconSize} color={iconColor} variant="Linear" />
          </span>
          <span className="sidebar-item-label">Events</span>
        </button>

        {/* Account & Settings */}
        <button
          className={`sidebar-item${activePage === '/account' ? ' sidebar-item--active' : ''}`}
          onClick={() => navigate('/account')}
        >
          <span className="sidebar-item-icon">
            <Setting2
              size={iconSize}
              color={activePage === '/account' ? activeIconColor : iconColor}
              variant={activePage === '/account' ? 'Bold' : 'Linear'}
            />
          </span>
          <span className="sidebar-item-label">Account &amp; Settings</span>
        </button>
      </nav>

      <div className="left-sidebar-footer">
        <button className="sidebar-item ui-disabled" disabled>
          <span className="sidebar-item-icon">
            <Teacher size={iconSize} color={iconColor} variant="Linear" />
          </span>
          <span className="sidebar-item-label">5Mins Academy</span>
        </button>
        <button className="sidebar-item ui-disabled" disabled>
          <span className="sidebar-item-icon">
            <MessageQuestion size={iconSize} color={iconColor} variant="Linear" />
          </span>
          <span className="sidebar-item-label">Help</span>
        </button>
        <div className="left-sidebar-powered">
          <span>Powered by</span>
          <Logo size={14} />
        </div>
      </div>
    </aside>
    {/* Below 768px the menu is a slide-in panel opened from the small Admin top nav;
        the scrim closes it. */}
    <div className="left-sidebar-scrim" aria-hidden="true" onClick={() => setAdminMenuOpen(false)} />
    </>
  )
}

export default LeftSidebar
