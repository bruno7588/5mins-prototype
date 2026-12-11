import { useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { ImportCurve, Medal } from 'iconsax-react'
import Button from '@/components/Button/Button'
import Chip from '@/components/Chip/Chip'
import EmptyState from '@/components/EmptyState/EmptyState'
import StatTile from '@/components/StatTile/StatTile'
import { ARRIVE, arriveTransition } from '@/components/AIWorkingCard/arrive'
import certificatesIllustration from '@/assets/empty-state-illustrations/certificates.svg'
import { formatDay, personById, SIGNED_IN_LEARNER_ID, todayIso } from '@/data/externalTraining'
import { CPD_WHAT_COUNTS, cpdRecordFileName, cpdRecordPdf, formatCpdHours, saveBlob } from '@/data/cpd'
import { useDownload } from '@/hooks/useDownload'
import { COURSES } from '@/pages/user-profile/UserProfile'
import { useCpdRecord } from '@/pages/user-profile/components/CpdTab/CpdTab'
import './CpdScreen.css'

/* DES-364: My Learning > CPD in the app. Same record as the web tab: chips, the total
   (mobile StatTile), one card per item, Download CPD Record full width under the total.
   Cards reuse the External Training card styles (m-xt-). Prefix: m-cpdrec- */

const completions = COURSES.filter((c) => c.status === 'Completed').map((c) => ({
  course: c.course,
  completionDate: c.completionDate,
}))

function CpdScreen({ onToast }: { onToast: (message: string) => void }) {
  const reduce = useReducedMotion()
  const [offset, setOffset] = useState<0 | -1>(0)
  const { year, items, total } = useCpdRecord(SIGNED_IN_LEARNER_ID, completions, offset)
  const download = useDownload(onToast)
  const person = personById(SIGNED_IN_LEARNER_ID)

  const save = () =>
    saveBlob(
      cpdRecordPdf({
        learnerName: person?.name ?? '',
        learnerEmail: person?.email ?? '',
        year,
        items,
        formatDay,
        generatedOn: todayIso(),
      }),
      cpdRecordFileName(year),
    )

  return (
    <motion.div key="cpd" className="m-cpdrec" {...ARRIVE(reduce)} transition={arriveTransition(reduce)}>
      <div className="m-cpdrec__chips" role="group" aria-label="CPD year">
        <Chip label="This CPD year" selected={offset === 0} onClick={() => setOffset(0)} />
        <Chip label="Previous CPD year" selected={offset === -1} onClick={() => setOffset(-1)} />
      </div>

      {items.length ? (
        <>
          <div className="m-cpdrec__summary">
            <StatTile
              device="mobile"
              icon={<Medal color="var(--primary-500)" variant="Linear" />}
              label="CPD hours"
              value={formatCpdHours(total)}
            />
            <p className="m-cpdrec__text">
              {formatDay(year.start)} - {formatDay(year.end)}
            </p>
            <p className="m-cpdrec__text">{CPD_WHAT_COUNTS}</p>
            <Button
              hierarchy="secondary"
              className="m-cpdrec__download"
              icon={<ImportCurve size={20} color="currentColor" variant="Linear" />}
              loading={download.isBusy('cpd')}
              onClick={() => download.start('cpd', 'CPD record downloaded', save)}
            >
              Download CPD Record
            </Button>
          </div>
          <ul className="m-xt-list">
            {items.map((i) => (
              <li key={i.id}>
                <div className="m-xt-card m-cpdrec__card">
                  <span className="m-xt-card__text">
                    <span className="m-xt-card__name">{i.name}</span>
                  </span>
                  <span className="m-xt-card__foot">
                    <span className="m-xt-card__stat">
                      <span className="m-xt-card__label">Type</span>
                      <span className="m-xt-card__value">{i.type}</span>
                    </span>
                    <span className="m-xt-card__stat">
                      <span className="m-xt-card__label">Completion date</span>
                      <span className="m-xt-card__value">{formatDay(i.completionDate)}</span>
                    </span>
                    <span className="m-xt-card__stat">
                      <span className="m-xt-card__label">CPD hours</span>
                      <span className="m-xt-card__value">{formatCpdHours(i.hours)}</span>
                    </span>
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <EmptyState
          device="mobile"
          illustration={<img src={certificatesIllustration} alt="" width={72} height={72} />}
          title="No CPD hours in this CPD year"
          description="Courses and external training that award CPD show here after you pass them."
        />
      )}
    </motion.div>
  )
}

export default CpdScreen
