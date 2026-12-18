import { useLayoutEffect, useRef } from 'react'
import LanguageRadioList from '@/components/LanguageRadioList/LanguageRadioList'
import { motion, useReducedMotion } from 'framer-motion'
import { ARRIVE, arriveTransition } from '@/components/AIWorkingCard/arrive'
import {
  languageByCode,
  languageOptions,
  learnerLanguage,
  setLearnerLanguage,
  useContentLanguageState,
} from '@/data/contentLanguage'
import './ContentLanguageScreen.css'

/* App "Content Language" screen (DES-383), opened from the Settings row. A tap on a
   language saves it at once, so the screen has no Save button.
   Prefix: m-clang- */
function ContentLanguageScreen({ onChanged }: { onChanged: (nativeName: string) => void }) {
  const state = useContentLanguageState()
  const reduce = useReducedMotion()
  /* The phone's content area keeps the previous screen's scroll position. Start at the top. */
  const rootRef = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    rootRef.current?.closest('.m-phone__content')?.scrollTo(0, 0)
  }, [])

  return (
    <motion.div ref={rootRef} className="m-clang" {...ARRIVE(reduce)} transition={arriveTransition(reduce)}>
      <p className="m-clang__text">
        This language is for lesson subtitles, quizzes and course assessments. Interface content, like menus and buttons, stays in English.
      </p>
      <LanguageRadioList
        ariaLabel="Content language"
        className="lang-list--app"
        options={languageOptions(state)}
        value={learnerLanguage(state).code}
        onChange={(code) => {
          setLearnerLanguage(code)
          onChanged(languageByCode(code).native)
        }}
      />
    </motion.div>
  )
}

export default ContentLanguageScreen
