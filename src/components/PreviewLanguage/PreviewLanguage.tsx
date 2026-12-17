import { useEffect } from 'react'
import Alert from '@/components/Alert/Alert'
import Dropdown from '@/components/Dropdown/Dropdown'
import {
  ENGLISH,
  clearPreviewReady,
  dismissPreviewFailure,
  languageByCode,
  languageOptions,
  selectPreviewLanguage,
  useContentLanguageState,
  usePreview,
} from '@/data/contentLanguage'
import './PreviewLanguage.css'

/* DES-383: the Admin previews a course in a content language. The same two pieces
   show on the course page (in the preview banner) and in the player (below the top
   bar), so the dropdown and any notice stay on screen when a lesson opens.
   Prefix: pvl- */

/** The "Preview language" dropdown. Renders nothing for a tenant with no content languages. */
export function PreviewLanguageDropdown() {
  const state = useContentLanguageState()
  const preview = usePreview()
  if (!state.enabled) return null
  return (
    <Dropdown
      className="pvl-dropdown"
      size="sm"
      label="Preview language"
      labelPlacement="start"
      fitOptions
      menuAlign="end"
      value={preview.language}
      options={languageOptions(state).map((l) => ({
        value: l.code,
        label: l.native,
        description: l.code === ENGLISH.code ? undefined : l.english,
      }))}
      onChange={selectPreviewLanguage}
    />
  )
}

/** How to report a translation problem (D9). Only for a language other than English. */
export function PreviewLanguageReportLine() {
  const state = useContentLanguageState()
  const preview = usePreview()
  if (!state.enabled || preview.language === ENGLISH.code) return null
  return <p className="pvl-report">To report a translation problem, contact 5Mins support.</p>
}

/** The notice while a translation is in progress, and the warning when one fails.
    `onReady` is called once when a translation becomes ready, so the host can show a toast. */
export function PreviewLanguageNotices({ onReady }: { onReady?: (nativeName: string) => void }) {
  const state = useContentLanguageState()
  const preview = usePreview()

  useEffect(() => {
    if (!preview.readyLanguage) return
    onReady?.(languageByCode(preview.readyLanguage).native)
    clearPreviewReady()
  }, [preview.readyLanguage, onReady])

  if (!state.enabled) return null

  if (preview.failed) {
    const target = languageByCode(preview.failed.target).native
    const kept = languageByCode(preview.failed.keptLanguage).native
    return (
      <div className="pvl-notice" role="alert">
        <Alert
          type="Alert"
          title={`The preview did not change to ${target}`}
          message={`The translation failed. The preview is still in ${kept}. Try again, or contact 5Mins support.`}
          button
          buttonLabel="Try Again"
          onButtonClick={() => selectPreviewLanguage(preview.failed!.target)}
          onClose={dismissPreviewFailure}
        />
      </div>
    )
  }

  if (preview.translating) {
    return (
      <div className="pvl-notice" role="status">
        <Alert
          type="Callout"
          icon
          message={`The translation into ${languageByCode(preview.language).native} is in progress. Questions show in English until it is ready.`}
        />
      </div>
    )
  }

  return null
}
