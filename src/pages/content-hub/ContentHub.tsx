import { useMemo, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Box,
  Chart,
  Code1,
  Coin1,
  Colorfilter,
  Convert3DCube,
  Convertshape2,
  DeviceMessage,
  Headphone,
  Judge,
  Like1,
  Link21,
  MagicStar,
  Mobile,
  MoneyRecive,
  People,
  Profile2User,
  SecuritySafe,
  ShoppingCart,
} from 'iconsax-react'
import LeftSidebar from '@/components/LeftSidebar/LeftSidebar'
import Search from '@/components/Search/Search'
import Button from '@/components/Button/Button'
import Carousel from '@/components/Carousel/Carousel'
import CategoryCard from '@/components/CategoryCard/CategoryCard'
import EmptyState from '@/components/EmptyState/EmptyState'
import noResults from '@/assets/empty-state-illustrations/no-results.svg'
import programsArt from '@/assets/empty-state-illustrations/programs.svg'
import SectionHeader from '../your-courses/components/SectionHeader/SectionHeader'
import { durationLabel, getFiveMinsPrograms } from '../programs/programStore'
import { fiveMinsCourses, type CatalogCourse } from '../programs/coursesCatalog'
import ProgramCard from './components/ProgramCard'
import { FunctionCard, SkillTypeCard } from './components/HubCards'
import { HUB_CATEGORIES, HUB_FUNCTIONS, HUB_SKILL_TYPES, type FunctionIconKey } from './hubData'
import '../programs/ProgramsAdmin.css' // .programs-layout shell
import './ContentHub.css'

/* Function icons (Figma 3649:70426): 40px, Blaze purple, Linear. */
const ICON = { size: 40, color: 'var(--blaze-quiz)', variant: 'Linear' as const }
const FUNCTION_ICONS: Record<FunctionIconKey, ReactNode> = {
  leadership: <Profile2User {...ICON} />,
  compliance: <Judge {...ICON} />,
  'contact-centre': <Headphone {...ICON} />,
  creative: <MagicStar {...ICON} />,
  'customer-service': <DeviceMessage {...ICON} />,
  'customer-success': <Like1 {...ICON} />,
  dynamic: <Colorfilter {...ICON} />,
  engineering: <Code1 {...ICON} />,
  finance: <Coin1 {...ICON} />,
  'general-admin': <Box {...ICON} />,
  'it-security': <SecuritySafe {...ICON} />,
  logistics: <Convert3DCube {...ICON} />,
  marketing: <ShoppingCart {...ICON} />,
  operations: <Convertshape2 {...ICON} />,
  partnerships: <Link21 {...ICON} />,
  people: <People {...ICON} />,
  product: <Mobile {...ICON} />,
  revops: <MoneyRecive {...ICON} />,
  sales: <Chart {...ICON} />,
}

function CourseRow({ course }: { course: CatalogCourse }) {
  return (
    <li className="hub-course-row">
      <span className="hub-course-row__thumb" style={{ backgroundImage: `url(${course.thumb})` }} aria-hidden="true" />
      <div className="hub-course-row__body">
        <p className="hub-course-row__title">{course.title}</p>
        <p className="hub-course-row__meta">
          {course.lessonCount} lessons · {durationLabel(course.durationMinutes)}
        </p>
      </div>
    </li>
  )
}

function ContentHub() {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')

  const programs = useMemo(() => getFiveMinsPrograms(), [])
  const q = query.trim().toLowerCase()
  const matchedPrograms = q
    ? programs.filter((p) => `${p.title} ${p.description}`.toLowerCase().includes(q))
    : programs
  const matchedCourses = q ? fiveMinsCourses().filter((c) => c.title.toLowerCase().includes(q)) : []

  return (
    <div className="programs-layout">
      <LeftSidebar />
      <main className="hub-main">
        <header className="hub-header">
          <h2 className="hub-title">5Mins Content Hub</h2>
          <div className="hub-divider" aria-hidden="true" />
        </header>

        <div className="hub-body">
          <Search size="L" value={query} onChange={setQuery} placeholder="Find programs and courses for your team" />

          {q ? (
            /* ── Search results: programs first, then courses ── */
            matchedPrograms.length + matchedCourses.length === 0 ? (
              <EmptyState
                illustration={<img src={noResults} alt="" width={72} height={72} />}
                title="No programs or courses found"
                description={`Nothing matches "${query.trim()}". Check the spelling or try a broader term.`}
                secondaryAction={{ label: 'Clear Search', onClick: () => setQuery('') }}
              />
            ) : (
              <div className="hub-sections" aria-live="polite">
                {matchedPrograms.length > 0 && (
                  <section className="hub-section">
                    <SectionHeader
                      title="Programs"
                      description={`${matchedPrograms.length} ${matchedPrograms.length === 1 ? 'program' : 'programs'} found`}
                      divider={false}
                    />
                    <div className="hub-grid">
                      {matchedPrograms.map((p) => (
                        <ProgramCard key={p.id} program={p} />
                      ))}
                    </div>
                  </section>
                )}
                {matchedCourses.length > 0 && (
                  <section className="hub-section">
                    <SectionHeader
                      title="Courses"
                      description={`${matchedCourses.length} ${matchedCourses.length === 1 ? 'course' : 'courses'} found`}
                      divider={false}
                    />
                    <ul className="hub-course-list">
                      {matchedCourses.map((c) => (
                        <CourseRow key={c.courseId} course={c} />
                      ))}
                    </ul>
                  </section>
                )}
              </div>
            )
          ) : (
            <div className="hub-sections">
              {/* ── Programs: above courses, newest first (DES-374) ── */}
              <section className="hub-section">
                <SectionHeader
                  title="Programs"
                  description="Courses and activities built around what your team will be able to do, ending in a certificate"
                  divider={false}
                  ctas={
                    programs.length > 0 ? (
                      <Button hierarchy="text" onClick={() => navigate('/content-hub/programs')}>
                        View All
                      </Button>
                    ) : undefined
                  }
                />
                {programs.length === 0 ? (
                  <EmptyState
                    illustration={<img src={programsArt} alt="" width={72} height={72} />}
                    title="No programs yet"
                    description="5Mins programs will appear here as they launch."
                  />
                ) : (
                  <Carousel trackClassName="hub-track" ariaLabel="5Mins programs">
                    {programs.map((p) => (
                      <ProgramCard key={p.id} program={p} />
                    ))}
                  </Carousel>
                )}
              </section>

              {/* ── Course catalogue (production 5Mins Courses) ── */}
              <section className="hub-section">
                <SectionHeader
                  title="Course catalogue"
                  description="Browse and enrol your teams in the best courses"
                  divider={false}
                  ctas={
                    <Button hierarchy="text" className="ui-disabled" disabled>
                      View All
                    </Button>
                  }
                />
                <Carousel trackClassName="hub-track" ariaLabel="Course categories">
                  {HUB_CATEGORIES.map((c) => (
                    <CategoryCard
                      key={c.id}
                      name={c.name}
                      courseCount={c.courseCount}
                      lessonCount={c.lessonCount}
                      image={c.image}
                    />
                  ))}
                </Carousel>
              </section>

              <section className="hub-section">
                <SectionHeader
                  title="Business function essentials"
                  description="Courses tailored to job functions and departments"
                  divider={false}
                  ctas={
                    <Button hierarchy="text" className="ui-disabled" disabled>
                      View All
                    </Button>
                  }
                />
                <Carousel trackClassName="hub-track" ariaLabel="Business functions">
                  {HUB_FUNCTIONS.map((f) => (
                    <FunctionCard key={f.id} icon={FUNCTION_ICONS[f.id]} name={f.name} courseCount={f.courseCount} />
                  ))}
                </Carousel>
              </section>

              <section className="hub-section">
                <SectionHeader
                  title="Essential professional skills"
                  description="Build the core competencies that drive career success across all industries and roles"
                  divider={false}
                />
                <div className="hub-skills">
                  {HUB_SKILL_TYPES.map((s) => (
                    <SkillTypeCard key={s.id} {...s} />
                  ))}
                </div>
              </section>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

export default ContentHub
