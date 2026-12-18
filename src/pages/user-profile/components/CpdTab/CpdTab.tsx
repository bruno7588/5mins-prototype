import { useEffect, useState, type ReactNode, useId } from 'react'
import { ImportCurve, TickCircle } from 'iconsax-react'
import Badge from '@/components/Badge/Badge'
import Button from '@/components/Button/Button'
import ContentSwitcher from '@/components/ContentSwitcher/ContentSwitcher'
import EmptyState from '@/components/EmptyState/EmptyState'
import Table, { type Column } from '@/components/Table/Table'
import noCpdIllustration from '@/assets/empty-state-illustrations/no-cpd.svg'
import { useCourseRules } from '@/data/courseValidity'
import { formatDay, todayIso, useExternalTraining } from '@/data/externalTraining'
import {
  cpdHoursLabel,
  cpdItems,
  cpdRecordFileName,
  cpdRecordPdf,
  cpdTargetStatus,
  cpdTotal,
  cpdYearOn,
  formatCpdHours,
  saveBlob,
  useCpdSchedule,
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
  const schedule = useCpdSchedule()
  const year = cpdYearOn(todayIso(), schedule, offset)
  const items = cpdItems(personId, year, completions, training)
  /* The target that applied to this CPD year (Bruno, 2026-12-15); null = no target. */
  const target = useCpdTarget(year)
  return { year, items, total: cpdTotal(items), target, current: offset === 0 }
}

/* The summary: one card for a CPD year with a target and without a target (Bar, picked
   from the chart prototype, Bruno 2026-12-16). The hours, then one bar split into courses
   and external training, then a legend of the two types. Without a target the bar is the
   total. With a target the bar is the target: "of 40" follows the hours, the empty part of
   the bar is the hours left and "Target 40 CPD hours" sits at the end of the legend row.
   Met: a Bold Success-500 tick sits before the target; the bar keeps its type colours.
   A closed year shows its own target one time, in that place and not after the hours.
   If it missed the target: "Target not met: 2.5 of 8 CPD hours" (Bruno, 2026-12-16).
   The bar draws in on mount; the callers key the card by CPD year, so it draws in again
   on a year switch. Shared by the web tab and the app. */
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
  const [drawn, setDrawn] = useState(false)
  useEffect(() => {
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setDrawn(true)))
    return () => cancelAnimationFrame(id)
  }, [])
  const s = target == null ? null : cpdTargetStatus(total, target)
  const met = s?.met ?? false
  const courses = items.filter((i) => i.type === 'Course').reduce((n, i) => n + i.hours, 0)
  const external = total - courses
  const scale = target == null ? total : Math.max(target, total)
  const rows = [
    { key: 'courses', label: 'Courses', hours: courses },
    { key: 'external', label: 'External training', hours: external },
  ]
  const missed = s != null && !current && !s.met
  const headingId = useId()
  return (
    <section
      className={`cpdrec-hours${device === 'mobile' ? ' cpdrec-hours--mobile' : ''}`}
      aria-labelledby={headingId}
    >
      <div className="cpdrec-hours__head">
        <h3 id={headingId} className="cpdrec-hours__label">CPD hours</h3>
        <Badge type="informative" label={`${formatDay(year.start)} to ${formatDay(year.end)}`} />
        {trailing}
      </div>
      {/* The hours, the bar and the legend are one group, 8px apart (Bruno, 2026-12-16). */}
      <div className="cpdrec-hours__chart">
        <div className="cpdrec-hours__value">
          <span className="cpdrec-hours__num">{formatCpdHours(total)}</span>
          {/* "of 50" follows the hours when the current year has a target. A closed year
              shows its target in the target line only (Bruno, 2026-12-16). */}
          {target != null && current && <span className="cpdrec-hours__of">of {formatCpdHours(target)}</span>}
        </div>
        {/* The text and the legend carry each value, so a screen reader skips the bar. */}
        <div className="cpdrec-bar" aria-hidden="true">
          <div className={`cpdrec-bar__fill${drawn ? ' is-drawn' : ''}`} style={{ width: `${scale > 0 ? (total / scale) * 100 : 0}%` }}>
            {courses > 0 && <span className="cpdrec-bar__seg cpdrec-bar__seg--courses" style={{ flexGrow: courses }} />}
            {external > 0 && <span className="cpdrec-bar__seg cpdrec-bar__seg--external" style={{ flexGrow: external }} />}
          </div>
          {/* The track: only the hours left to the target (Bruno, 2026-12-16). */}
          {total < scale || total === 0 ? <span className="cpdrec-bar__rest" /> : null}
        </div>
        <div className="cpdrec-hours__foot">
          <ul className="cpdrec-legend">
            {rows.map((r) => (
              <li key={r.key} className="cpdrec-legend__row">
                <span className={`cpdrec-legend__dot cpdrec-legend__dot--${r.key}`} aria-hidden="true" />
                <span>{r.label}</span>
                <span className="cpdrec-legend__hours">{formatCpdHours(r.hours)}</span>
              </li>
            ))}
          </ul>
          {/* At the far right of the legend row: the target. Met: a Bold tick in Success-500
              before it, no badge (Bruno, 2026-12-16). App: below the legend. */}
          {target != null && (
            <span className={`cpdrec-hours__target${met ? " is-met" : ""}`}>
              {missed ? (
                `Target not met: ${formatCpdHours(total)} of ${cpdHoursLabel(target)}`
              ) : (
                <>
                  {met && <TickCircle className="cpdrec-hours__tick" size={20} color="var(--success-500)" variant="Bold" role="img" aria-label="Target achieved" />}
                  {/* The wording Bruno typed on the page for each state (2026-12-16). The tick says
                      "Target achieved" to a screen reader. */}
                  Target <span className="cpdrec-hours__target-num">{cpdHoursLabel(target)}</span>
                </>
              )}
            </span>
          )}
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
    { key: 'type', header: 'Type', width: '0 0 160px', render: (i) => <Badge type={i.type === 'Course' ? 'in-progress' : 'selected'} label={i.type} /> },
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
            /* The label stays next to the spinner during the download (Bruno, 2026-12-16). */
            loadingLabel="Download CPD Record"
            onClick={() => download.start('cpd', 'CPD record downloaded', save)}
          >
            Download CPD Record
          </Button>
        )}
      </div>

      {/* A year with a target shows the card at zero hours too: "0 of 50" and an empty bar. */}
      {(items.length > 0 || target != null) && (
        <CpdSummaryTile key={year.start} year={year} items={items} total={total} target={target} current={current} />
      )}
      {items.length ? (
        <Table columns={columns} rows={items} getRowKey={(i) => i.id} />
      ) : (
        <EmptyState
          illustration={<img src={noCpdIllustration} alt="" width={72} height={72} />}
          title="No CPD hours earned"
          description="Courses and external training that award CPD hours show here after you complete them."
        />
      )}
    </div>
  )
}

export default CpdTab
