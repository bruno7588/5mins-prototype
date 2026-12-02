import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import LeftSidebar from '@/components/LeftSidebar/LeftSidebar'
import Search from '@/components/Search/Search'
import Button from '@/components/Button/Button'
import Carousel from '@/components/Carousel/Carousel'
import CategoryCard from '@/components/CategoryCard/CategoryCard'
import SectionHeader from '../../your-courses/components/SectionHeader/SectionHeader'
import { getFiveMinsPrograms } from '../../programs/programStore'
import { HUB_CATEGORIES } from '../../content-hub/hubData'
import VariantPitch from './VariantPitch'
import VariantBanner from './VariantBanner'
import VariantTile from './VariantTile'
import '../../programs/ProgramsAdmin.css' // .programs-layout shell
import '../../content-hub/ContentHub.css'
import './variants.css'
import './picker.css'

/* Prototype surface for the Content Hub program card. Nothing in the product imports from here. */
const VARIANTS = [
  { name: 'Pitch', Component: VariantPitch },
  { name: 'Banner', Component: VariantBanner },
  { name: 'Tile', Component: VariantTile },
]

function ProgramCardsPrototype() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const requested = parseInt(params.get('v') ?? '', 10)
  const current = requested >= 1 && requested <= VARIANTS.length ? requested - 1 : 0
  const [query, setQuery] = useState('')
  const pickerRef = useRef<HTMLElement>(null)
  const highlightRef = useRef<HTMLSpanElement>(null)
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([])
  const programs = getFiveMinsPrograms()

  const setActive = (i: number) => {
    if (i < 0 || i >= VARIANTS.length) return
    setParams({ v: String(i + 1) }, { replace: true })
  }

  useLayoutEffect(() => {
    const move = () => {
      const el = itemRefs.current[current]
      const hl = highlightRef.current
      if (!el || !hl) return
      hl.style.width = `${el.offsetWidth}px`
      hl.style.transform = `translateX(${el.offsetLeft}px)`
    }
    move()
    window.addEventListener('resize', move)
    return () => window.removeEventListener('resize', move)
  }, [current])

  // Enable the highlight slide only after first paint, so load doesn't animate.
  useEffect(() => {
    const id = requestAnimationFrame(() =>
      requestAnimationFrame(() => pickerRef.current?.setAttribute('data-ready', '')),
    )
    return () => cancelAnimationFrame(id)
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable) return
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const num = parseInt(e.key, 10)
      if (num >= 1 && num <= VARIANTS.length) setActive(num - 1)
      else if (e.key === 'ArrowRight') setActive((current + 1) % VARIANTS.length)
      else if (e.key === 'ArrowLeft') setActive((current - 1 + VARIANTS.length) % VARIANTS.length)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  })

  const { Component } = VARIANTS[current]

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
          <div className="hub-sections">
            <section className="hub-section">
              <SectionHeader
                title="Programs"
                description="Courses and activities built around what your team will be able to do, ending in a certificate"
                divider={false}
                ctas={
                  <Button hierarchy="text" onClick={() => navigate('/content-hub/programs')}>
                    View All
                  </Button>
                }
              />
              <Component key={current} programs={programs} />
            </section>
            <section className="hub-section">
              <SectionHeader
                title="Course catalogue"
                description="Browse and enrol your teams in the best courses"
                divider={false}
              />
              <Carousel trackClassName="hub-track" ariaLabel="Course categories">
                {HUB_CATEGORIES.map((c) => (
                  <CategoryCard key={c.id} name={c.name} courseCount={c.courseCount} lessonCount={c.lessonCount} image={c.image} />
                ))}
              </Carousel>
            </section>
          </div>
        </div>
      </main>

      <nav className="proto-picker" aria-label="Prototype variants" ref={pickerRef}>
        <span className="proto-picker-highlight" aria-hidden="true" ref={highlightRef} />
        {VARIANTS.map((v, i) => (
          <button
            key={v.name}
            ref={(el) => {
              itemRefs.current[i] = el
            }}
            className="proto-picker-item"
            data-active={i === current ? '' : undefined}
            aria-current={i === current ? 'true' : undefined}
            onClick={() => setActive(i)}
          >
            {v.name}
          </button>
        ))}
      </nav>
    </div>
  )
}

export default ProgramCardsPrototype
