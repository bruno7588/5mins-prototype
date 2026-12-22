import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import Alert from '@/components/Alert/Alert'
import Button from '@/components/Button/Button'
import Collapse from '@/components/Collapse/Collapse'
import { SPRING } from '@/styles/motion'
import Dropdown from '@/components/Dropdown/Dropdown'
import ToastContainer, { useToast } from '@/components/Toast/Toast'
import {
  ENGLISH,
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

/** The "Preview language" dropdown. Renders nothing for a tenant with no content languages.
    A successful change, also from Try Again, shows a toast with the new language.
    A failed change shows the warning only. */
export function PreviewLanguageDropdown() {
  const state = useContentLanguageState()
  const preview = usePreview()
  const { toasts, show } = useToast()
  // The language when the dropdown mounts gets no toast (course page to player).
  const shown = useRef(preview.language)
  useEffect(() => {
    if (preview.language === shown.current) return
    shown.current = preview.language
    if (!preview.failed) show('success', `Preview language changed to ${languageByCode(preview.language).native}`)
  }, [preview.language, preview.failed, show])
  if (!state.enabled) return null
  return (
    <>
      <Dropdown
        className="pvl-dropdown"
        menuClassName="pvl-menu dropdown-menu--inline-desc"
        size="sm"
        ariaLabel="Preview language"
        menuNote="Changes the lesson subtitles, quizzes and course assessments. Interface content, like menus and buttons, stays in English."
        fitOptions
        menuAlign="end"
        value={preview.language}
        options={languageOptions(state).map((l) => ({
          value: l.code,
          label: l.native,
          description: l.code === ENGLISH.code ? 'Original' : l.english,
        }))}
        onChange={selectPreviewLanguage}
      />
      <ToastContainer toasts={toasts} />
    </>
  )
}

/** The warning when a change of language fails. The preview falls back to English.
    It opens with Collapse (the content below glides) and slides 8px down as it fades in. */
export function PreviewLanguageNotices() {
  const state = useContentLanguageState()
  const preview = usePreview()
  const reduce = useReducedMotion()
  const open = state.enabled && !!preview.failed
  // Keep the last target on screen while the warning closes.
  const [target, setTarget] = useState(preview.failed?.target ?? null)
  if (preview.failed && preview.failed.target !== target) setTarget(preview.failed.target)
  const name = target ? languageByCode(target).native : ''
  return (
    <Collapse open={open} className="pvl-collapse">
      <motion.div
        className="pvl-notice"
        role="alert"
        initial={false}
        animate={{ y: open || reduce ? 0 : -8 }}
        transition={reduce ? { duration: 0 } : SPRING}
      >
        {target && (
          <Alert
            type="Warning"
            title={`The preview did not change to ${name}`}
            message={
              <>
                Something went wrong. The preview shows in English. Try again, or contact{' '}
                {/* As on the Content tab: the Featurebase chat in production, the help centre here. */}
                <Button hierarchy="link" onClick={() => window.open('https://5mins.featurebase.app', '_blank', 'noreferrer')}>
                  5Mins support
                </Button>
                .
              </>
            }
            button
            buttonLabel="Try Again"
            onButtonClick={() => selectPreviewLanguage(target)}
            onClose={dismissPreviewFailure}
          />
        )}
      </motion.div>
    </Collapse>
  )
}
