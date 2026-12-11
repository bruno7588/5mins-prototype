import { useState } from 'react'
import Alert from '@/components/Alert/Alert'
import Button from '@/components/Button/Button'
import Dropdown from '@/components/Dropdown/Dropdown'
import Toggle from '@/components/Toggle/Toggle'
import ToastContainer, { useToast } from '@/components/Toast/Toast'
import { formatDay, todayIso } from '@/data/externalTraining'
import { CPD_MONTHS, cpdYear, monthName, setCpdStartMonth, useCpdStartMonth } from '@/data/cpd'
import spiralCalendar from '@/assets/emoji/spiral-calendar.svg'
import './CpdSettings.css'

/* DES-364: Account & Settings > CPD. The month the tenant's CPD year starts. Shown
   to full admins only once the tenant uses CPD. Prefix: accpd- */
function CpdSettings() {
  const saved = useCpdStartMonth()
  const [month, setMonth] = useState(saved)
  // Prototype only: the switch is not yet wired to the CPD data.
  const [enabled, setEnabled] = useState(true)
  const { toasts, show } = useToast()
  // The saved setting, not the month picked: it changes only after Save Changes.
  const current = cpdYear(todayIso(), saved)

  const save = () => {
    setCpdStartMonth(month)
    show('success', `CPD year now starts in ${monthName(month)}`)
  }

  return (
    <div className="accpd-body">
      <section className="accpd-card">
        <div className="accpd-top">
          <div className="accpd-head">
            <h3 className="accpd-title">Enable CPD hours</h3>
            <p className="accpd-text">
              Assign CPD hours to courses and award them to learners automatically when they complete a course.
            </p>
          </div>
          <Toggle
            checked={enabled}
            onChange={(e) => {
              setEnabled(e.target.checked)
              show('success', e.target.checked ? 'CPD hours turned on' : 'CPD hours turned off')
            }}
            aria-label="Enable CPD hours"
          />
        </div>
        <div className="accpd-field">
          <Dropdown
            label="CPD year starts in"
            options={CPD_MONTHS.map((m) => ({ value: String(m.value), label: m.label }))}
            value={String(month)}
            onChange={(v) => setMonth(Number(v))}
            className="accpd-month"
          />
          {/* Below the field, not its helper: the text runs the card width, not the 200px field. */}
          <p className="accpd-helper">
            Learners see the CPD hours they earned in this period on My Progress. It repeats every 12 months.
          </p>
        </div>
        <Alert
          type="Callout"
          customIcon={
            <img src={spiralCalendar} width={20} height={21} alt="" className="alert__icon" />
          }
          title="Current CPD year"
          message={`${formatDay(current.start)} to ${formatDay(current.end)}`}
          className="accpd-current"
        />
        <Button disabled={month === saved} onClick={save}>
          Save Changes
        </Button>
      </section>
      <ToastContainer toasts={toasts} />
    </div>
  )
}

export default CpdSettings
