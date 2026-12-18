import { useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { ImportCurve } from 'iconsax-react'
import Button from '@/components/Button/Button'
import ContentSwitcher from '@/components/ContentSwitcher/ContentSwitcher'
import EmptyState from '@/components/EmptyState/EmptyState'
import InfoIcon from '@/components/icons/InfoIcon'
import type { ProgressStat } from '@/pages/my-progress/myProgressData'
import { ARRIVE, arriveTransition } from '@/components/AIWorkingCard/arrive'
import noCpdIllustration from '@/assets/empty-state-illustrations/no-cpd.svg'
import { formatDay, personById, SIGNED_IN_LEARNER_ID, todayIso } from '@/data/externalTraining'
import { CPD_WHAT_COUNTS, cpdRecordFileName, cpdRecordPdf, formatCpdHours, saveBlob } from '@/data/cpd'
import { useDownload } from '@/hooks/useDownload'
import { COURSES } from '@/pages/user-profile/UserProfile'
import { CpdSummaryTile, useCpdRecord } from '@/pages/user-profile/components/CpdTab/CpdTab'
import './CpdScreen.css'

/* DES-364: My Learning > CPD in the app. Same record as the web tab: the year switcher, the CPD
   hours card, one card per item, Download CPD Record full width under the total.
   Cards reuse the External Training card styles (m-xt-). Prefix: m-cpdrec- */

const completions = COURSES.filter((c) => c.status === 'Completed').map((c) => ({
  course: c.course,
  completionDate: c.completionDate,
}))

/* The "what counts" line sits behind the tile's info icon, in the same bottom sheet as
   the Engagement tiles (Bruno, 2026-12-15). */
function CpdScreen({ onToast, onInfo }: { onToast: (message: string) => void; onInfo?: (stat: ProgressStat) => void }) {
  const reduce = useReducedMotion()
  const [offset, setOffset] = useState<0 | -1>(0)
  const { year, items, total, target, current } = useCpdRecord(SIGNED_IN_LEARNER_ID, completions, offset)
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
        target,
        current,
      }),
      cpdRecordFileName(year),
    )

  return (
    <motion.div key="cpd" className="m-cpdrec" {...ARRIVE(reduce)} transition={arriveTransition(reduce)}>
      {/* The Content Switcher, as the web tab (Bruno, 2026-12-16). */}
      <div className="m-cpdrec__switch">
        <ContentSwitcher
          ariaLabel="CPD year"
          items={[
            { key: 'this', label: 'This CPD Year' },
            { key: 'previous', label: 'Previous CPD Year' },
          ]}
          activeKey={offset === 0 ? 'this' : 'previous'}
          onChange={(key) => setOffset(key === 'this' ? 0 : -1)}
        />
      </div>

      {/* A year with a target shows the card at zero hours too. */}
      {(items.length > 0 || target != null) && (
        <div className="m-cpdrec__summary">
          {/* The CPD hours card, as the web tab: the hours, one bar split by type and the
              legend, with a target and without a target (Bruno, 2026-12-16).
              The info icon sits at the far right of the header (Bruno, 2026-12-15). */}
          <CpdSummaryTile
            key={year.start}
            device="mobile"
            year={year}
            items={items}
            total={total}
            target={target}
            current={current}
            trailing={
              <button
                type="button"
                className="mp-stat__info m-cpdrec__info"
                aria-label="About CPD hours"
                onClick={() =>
                  onInfo?.({ key: 'cpd', label: 'CPD hours', value: formatCpdHours(total), info: { lines: [CPD_WHAT_COUNTS] } })
                }
              >
                <InfoIcon size={24} color="var(--text-secondary)" />
              </button>
            }
          />
        </div>
      )}
      {items.length ? (
        <>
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
          {/* Pinned to the bottom of the screen, above the menu (Bruno, 2026-12-15). */}
          <div className="m-cpdrec__footer">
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
        </>
      ) : (
        <EmptyState
          device="mobile"
          illustration={<img src={noCpdIllustration} alt="" width={72} height={72} />}
          title="No CPD hours earned"
          description="Courses and external training that award CPD hours show here after you complete them."
        />
      )}
    </motion.div>
  )
}

export default CpdScreen
