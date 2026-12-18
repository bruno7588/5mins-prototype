import { useEffect, useState } from 'react'
import Button from '@/components/Button/Button'
import ConfirmModal from '@/components/ConfirmModal/ConfirmModal'
import LanguageRadioList from '@/components/LanguageRadioList/LanguageRadioList'
import SectionHeader from '@/pages/your-courses/components/SectionHeader/SectionHeader'
import { languageByCode, languageOptions, learnerLanguage, setLearnerLanguage, useContentLanguageState } from '@/data/contentLanguage'
import './ContentLanguageModal.css'

interface ContentLanguageModalProps {
  open: boolean
  onClose: () => void
  /** Called after a new language is saved, with its native name (for the toast). */
  onSaved: (nativeName: string) => void
}

/* DES-383 (D2): the learner changes their content language here, from the account
   menu and from the More menu under 600px. The text says what changes and what does
   not, so the language does not read as the platform language.
   Prefix: clm- */
function ContentLanguageModal({ open, onClose, onSaved }: ContentLanguageModalProps) {
  const state = useContentLanguageState()
  const saved = learnerLanguage(state).code
  const [draft, setDraft] = useState(saved)

  // Each time it opens, the list starts on the saved language.
  useEffect(() => {
    if (open) setDraft(saved)
  }, [open, saved])

  /* Save always confirms with a toast, also when the language did not change. */
  const save = () => {
    if (draft !== saved) setLearnerLanguage(draft)
    onSaved(languageByCode(draft).native)
    onClose()
  }

  return (
    <ConfirmModal open={open} onClose={onClose} ariaLabel="Content language" className="clm" closable>
      <SectionHeader
        title="Content language"
        description="This language is for lesson subtitles, quizzes and course assessments. Menus and buttons stay in English. Your progress and scores stay the same."
      />
      <LanguageRadioList
        className="clm__list"
        options={languageOptions(state)}
        value={draft}
        onChange={setDraft}
        ariaLabel="Content language"
      />
      <div className="confirm-modal-actions">
        <Button hierarchy="tertiary" onClick={onClose}>
          Cancel
        </Button>
        <Button onClick={save}>Save</Button>
      </div>
    </ConfirmModal>
  )
}

export default ContentLanguageModal
