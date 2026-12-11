import { useState } from 'react'
import { ImportCurve, Timer1 } from 'iconsax-react'
import Badge from '@/components/Badge/Badge'
import Button from '@/components/Button/Button'
import ContentSwitcher from '@/components/ContentSwitcher/ContentSwitcher'
import EmptyState from '@/components/EmptyState/EmptyState'
import StatTile from '@/components/StatTile/StatTile'
import Table, { type Column } from '@/components/Table/Table'
import certificatesIllustration from '@/assets/empty-state-illustrations/certificates.svg'
import { useCourseRules } from '@/data/courseValidity'
import { formatDay, todayIso, useExternalTraining } from '@/data/externalTraining'
import {
  cpdItems,
  cpdRecordFileName,
  cpdRecordPdf,
  cpdTotal,
  cpdYear,
  formatCpdHours,
  saveBlob,
  useCpdStartMonth,
  type CourseCompletionInput,
  type CpdItem,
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
  return { year, items, total: cpdTotal(items) }
}

function CpdTab({ personId, personName, personEmail, completions, showToast }: Props) {
  const [offset, setOffset] = useState<0 | -1>(0)
  const { year, items, total } = useCpdRecord(personId, completions, offset)
  const download = useDownload((message) => showToast('success', message))

  const columns: Column<CpdItem>[] = [
    { key: 'name', header: 'Name', render: (i) => i.name },
    { key: 'type', header: 'Type', width: '0 0 160px', render: (i) => <Badge type={i.type === 'Course' ? 'in-progress' : 'informative'} label={i.type} /> },
    { key: 'date', header: 'Completion date', width: '0 0 140px', render: (i) => <DateCell iso={i.completionDate} /> },
    { key: 'hours', header: 'CPD hours', width: '0 0 112px', align: 'right', render: (i) => formatCpdHours(i.hours) },
  ]

  const save = () =>
    saveBlob(
      cpdRecordPdf({ learnerName: personName, learnerEmail: personEmail, year, items, formatDay, generatedOn: todayIso() }),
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
          <div className="cpdrec-summary">
            <StatTile
              className="cpdrec-stat"
              icon={<Timer1 color="var(--text-progress)" variant="Linear" />}
              label="CPD hours"
              value={formatCpdHours(total)}
              sub={`${formatDay(year.start)} - ${formatDay(year.end)}`}
            />
          </div>
          <Table columns={columns} rows={items} getRowKey={(i) => i.id} />
        </>
      ) : (
        <EmptyState
          illustration={<img src={certificatesIllustration} alt="" width={72} height={72} />}
          title="No CPD hours in this CPD year"
          description="Courses and external training that award CPD show here after you pass them."
        />
      )}
    </div>
  )
}

export default CpdTab
