import { useState } from 'react'
import Button from '@/components/Button/Button'
import Toggle from '@/components/Toggle/Toggle'
import ToastContainer, { useToast } from '@/components/Toast/Toast'
import { ENGLISH, TENANT_LANGUAGES, useContentLanguageState } from '@/data/contentLanguage'
import './ContentSettings.css'

/* DES-383 phase 9: Account & Settings > Content. The "Content access" card has no
   Figma, so it follows the CPD card. "Content languages" is read-only: Super Admins
   add and remove languages in Backoffice (D11, DEV-5535 AC7).
   Prefix: accon- */
function ContentSettings() {
  const { enabled } = useContentLanguageState()
  const { toasts, show } = useToast()
  /* Local only: the prototype has no content download to turn off. */
  const [allowDownload, setAllowDownload] = useState(true)

  const toggleDownload = (on: boolean) => {
    setAllowDownload(on)
    show('success', on ? 'Content download turned on' : 'Content download turned off')
  }

  return (
    <div className="accon-body">
      <section className="accon-card" aria-labelledby="accon-access-title">
        <div className="accon-row">
          <div className="accon-head">
            <h3 id="accon-access-title" className="accon-title">
              Allow content download
            </h3>
            <p id="accon-access-text" className="accon-text">Let learners download lessons your organisation uploaded, as the original PDF or video file. This applies to your internal content only - lessons from the 5Mins curated library can never be downloaded.</p>
          </div>
          <Toggle
            checked={allowDownload}
            onChange={(e) => toggleDownload(e.target.checked)}
            aria-labelledby="accon-access-title"
            aria-describedby="accon-access-text"
          />
        </div>
      </section>
      {/* Only for a tenant with content languages. No control here on purpose. */}
      {enabled && (
        <section className="accon-card" aria-labelledby="accon-languages-title" aria-describedby="accon-languages-text">
          <div className="accon-head">
            <h3 id="accon-languages-title" className="accon-title">
              Content languages
            </h3>
            <p id="accon-languages-text" className="accon-text">
              Learners choose one of these for lesson subtitles, quizzes and course assessments.
            </p>
          </div>
          <ul className="accon-languages">
            {[{ ...ENGLISH, english: 'Original' }, ...TENANT_LANGUAGES].map((l) => (
              <li key={l.code} className="accon-language">
                <span className="accon-language__name" lang={l.code}>
                  {l.native}
                </span>
                <span className="accon-language__english" aria-hidden="true">
                  -
                </span>
                <span className="accon-language__english">{l.english}</span>
              </li>
            ))}
          </ul>
          <p className="accon-text">
            To add a language, contact{' '}
            {/* Opens the Featurebase chat in production. The chat is out of scope here, so the
                prototype opens the 5Mins help centre in a new tab. */}
            <Button hierarchy="link" onClick={() => window.open('https://5mins.featurebase.app', '_blank', 'noreferrer')}>
              5Mins support
            </Button>
            .
          </p>
        </section>
      )}
      <ToastContainer toasts={toasts} />
    </div>
  )
}

export default ContentSettings
