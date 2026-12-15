import { useEffect, useState, type ReactNode } from 'react'
import { ImportCurve, Medal, Timer1 } from 'iconsax-react'
import Badge from '@/components/Badge/Badge'
import Button from '@/components/Button/Button'
import ContentSwitcher from '@/components/ContentSwitcher/ContentSwitcher'
import EmptyState from '@/components/EmptyState/EmptyState'
import StatTile from '@/components/StatTile/StatTile'
import Table, { type Column } from '@/components/Table/Table'
import noCpdIllustration from '@/assets/empty-state-illustrations/no-cpd.svg'
import { useCourseRules } from '@/data/courseValidity'
import { formatDay, todayIso, useExternalTraining } from '@/data/externalTraining'
import {
  cpdItems,
  cpdRecordFileName,
  cpdRecordPdf,
  cpdTargetStatus,
  cpdTotal,
  cpdYear,
  formatCpdHours,
  saveBlob,
  useCpdStartMonth,
  useCpdTarget,
  type CourseCompletionInput,
  type CpdItem,
  type CpdYear,
} from '@/data/cpd'
import { useDownload } from '@/hooks/useDownload'
import { DateCell } from '@/pages/learning-records/components/ExternalTraining/ExternalRecordsTable'
import './CpdTab.css'

/* DES-364: My Learning > CPD, the signed-in learner's CPD record (web). Prefix: cpdrec- */

interface Props {
  personId: string
  personName: string
  personEmail: string
  /** The learner's 5Mins course completions. */
  completions: CourseCompletionInput[]
  showToast: (type: 'success', message: string) => void
}

/** The record for the selected CPD year; shared by the web tab and the app screen. */
export function useCpdRecord(personId: string, completions: CourseCompletionInput[], offset: 0 | -1) {
  useCourseRules()
  const training = useExternalTraining()
  const startMonth = useCpdStartMonth()
  const year = cpdYear(todayIso(), startMonth, offset)
  const items = cpdItems(personId, year, completions, training)
  /* The target that applied to this CPD year (Bruno, 2026-12-15); null = no target. */
  const target = useCpdTarget(year)
  return { year, items, total: cpdTotal(items), target, current: offset === 0 }
}

/* Ring chart for the CPD hours target: the hours from courses, then from external
   training, clockwise from 12 o'clock; the arcs draw in on mount. Complete turns it green. */
function CpdRing({ size, stroke, target, courses, external, complete, label, children }: {
  size: number
  stroke: number
  target: number
  courses: number
  external: number
  complete: boolean
  label: string
  children: ReactNode
}) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const [drawn, setDrawn] = useState(false)
  useEffect(() => {
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setDrawn(true)))
    return () => cancelAnimationFrame(id)
  }, [])
  const parts = [
    { tone: 'courses', from: 0, to: Math.min(courses, target) },
    { tone: 'external', from: Math.min(courses, target), to: Math.min(courses + external, target) },
  ]
  return (
    <div className={`cpdrec-ring${complete ? ' is-complete' : ''}`} style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle className="cpdrec-ring__track" cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} />
        {parts.map((p) =>
          p.to > p.from ? (
            <circle
              key={p.tone}
              className={`cpdrec-ring__arc cpdrec-ring__arc--${p.tone}`}
              cx={size / 2}
              cy={size / 2}
              r={r}
              strokeWidth={stroke}
              strokeDasharray={`${drawn ? (c * (p.to - p.from)) / target : 0} ${c}`}
              strokeDashoffset={(-c * p.from) / target}
            />
          ) : null,
        )}
      </svg>
      <div className="cpdrec-ring__center">{children}</div>
    </div>
  )
}

/* The summary (Bruno, 2026-12-15). Without a target: one CPD hours summary tile, the
   CPD year dates after the label. With a target ("Breakdown", picked from the ring
   prototype): a ring that splits the hours into courses and external training, the
   hours in its centre, and a legend with each part and the hours left. Met: the ring
   turns green and the hours left row goes. Shared by the web tab and the app. */
export function CpdSummaryTile({ year, items, total, target, current, device = 'desktop', trailing }: {
  year: CpdYear
  items: CpdItem[]
  total: number
  target: number | null
  current: boolean
  device?: 'desktop' | 'mobile'
  /** The app's info button, at the end of the header. */
  trailing?: ReactNode
}) {
  const dates = `${formatDay(year.start)} to ${formatDay(year.end)}`
  if (target == null) {
    // Summary stat icons: Iconsax Linear (summary-stat.md); Timer on the web, Medal in the app.
    const glyph = device === 'mobile' ? <Medal color="var(--primary-500)" variant="Linear" /> : <Timer1 color="var(--text-progress)" variant="Linear" />
    return <StatTile device={device} className="cpdrec-stat" icon={glyph} label="CPD hours" labelMeta={dates} value={formatCpdHours(total)} trailing={trailing} />
  }
  const s = cpdTargetStatus(total, target)
  const courses = items.filter((i) => i.type === 'Course').reduce((n, i) => n + i.hours, 0)
  const external = total - courses
  const mobile = device === 'mobile'
  const rows = [
    { key: 'courses', label: 'Courses', hours: courses },
    { key: 'external', label: 'External training', hours: external },
    ...(s.met ? [] : [{ key: 'left', label: 'Hours left', hours: s.left }]),
  ]
  const head = (
    <div className="cpdrec-target__head">
      <span className="cpdrec-target__label">CPD hours</span>
      <Badge type="informative" label={dates} />
      {trailing}
    </div>
  )
  return (
    <section className={`cpdrec-target${mobile ? ' cpdrec-target--mobile' : ''}`} aria-label="CPD hours">
      {mobile && head}
      <div className="cpdrec-target__main">
        <CpdRing
          size={mobile ? 112 : 128}
          stroke={mobile ? 12 : 14}
          target={target}
          courses={courses}
          external={external}
          complete={s.met}
          label={`${formatCpdHours(total)} of ${formatCpdHours(target)} CPD hours`}
        >
          <span className="cpdrec-ring__num">{formatCpdHours(total)}</span>
          <span className="cpdrec-ring__of">of {formatCpdHours(target)}</span>
        </CpdRing>
        <div className="cpdrec-target__body">
          {!mobile && head}
          <ul className="cpdrec-legend">
            {rows.map((r) => (
              <li key={r.key} className="cpdrec-legend__row">
                <span className={`cpdrec-legend__dot cpdrec-legend__dot--${r.key}`} aria-hidden="true" />
                <span>{r.label}</span>
                <span className="cpdrec-legend__hours">{formatCpdHours(r.hours)}</span>
              </li>
            ))}
          </ul>
          {!current && !s.met && <span className="cpdrec-target__result">Target not achieved</span>}
        </div>
      </div>
    </section>
  )
}

function CpdTab({ personId, personName, personEmail, completions, showToast }: Props) {
  const [offset, setOffset] = useState<0 | -1>(0)
  const { year, items, total, target, current } = useCpdRecord(personId, completions, offset)
  const download = useDownload((message) => showToast('success', message))

  const columns: Column<CpdItem>[] = [
    { key: 'name', header: 'Name', render: (i) => i.name },
    { key: 'type', header: 'Type', width: '0 0 160px', render: (i) => <Badge type={i.type === 'Course' ? 'in-progress' : 'informative'} label={i.type} /> },
    { key: 'date', header: 'Completion date', width: '0 0 140px', render: (i) => <DateCell iso={i.completionDate} /> },
    { key: 'hours', header: 'CPD hours', width: '0 0 112px', align: 'right', render: (i) => formatCpdHours(i.hours) },
  ]

  const save = () =>
    saveBlob(
      cpdRecordPdf({ learnerName: personName, learnerEmail: personEmail, year, items, formatDay, generatedOn: todayIso(), target, current }),
      cpdRecordFileName(year),
    )

  return (
    <div className="cpdrec">
      <div className="cpdrec-toolbar">
        <ContentSwitcher
          ariaLabel="CPD year"
          items={[
            { key: 'this', label: 'This CPD Year' },
            { key: 'previous', label: 'Previous CPD Year' },
          ]}
          activeKey={offset === 0 ? 'this' : 'previous'}
          onChange={(key) => setOffset(key === 'this' ? 0 : -1)}
        />
        {items.length > 0 && (
          <Button
            hierarchy="secondary"
            icon={<ImportCurve size={20} color="currentColor" variant="Linear" />}
            loading={download.isBusy('cpd')}
            onClick={() => download.start('cpd', 'CPD record downloaded', save)}
          >
            Download CPD Record
          </Button>
        )}
      </div>

      {items.length ? (
        <>
          <CpdSummaryTile year={year} items={items} total={total} target={target} current={current} />
          <Table columns={columns} rows={items} getRowKey={(i) => i.id} />
        </>
      ) : (
        <EmptyState
          illustration={<img src={noCpdIllustration} alt="" width={72} height={72} />}
          title="No CPD hours earned"
          description="Courses and external training that award CPD hours show here after you pass them."
        />
      )}
    </div>
  )
}

export default CpdTab
