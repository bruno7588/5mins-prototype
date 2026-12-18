import { useLayoutEffect, useRef, useState } from 'react'
import LanguageRadioList from '@/components/LanguageRadioList/LanguageRadioList'
import PhoneFrame from '@/components/mobile/PhoneFrame/PhoneFrame'
import MobileTopNav from '@/components/mobile/TopNav/TopNav'
import Button from '@/components/Button/Button'
import Chip from '@/components/Chip/Chip'
import Search from '@/components/Search/Search'
import { COMPANY } from '@/data/people'
import {
  ENGLISH,
  asksLanguageInOnboarding,
  languageOptions,
  setLearnerLanguage,
  useContentLanguageState,
} from '@/data/contentLanguage'
import RadioList, { type RadioListOption } from './RadioList'
import './OnboardingScreens.css'

/* A short list is enough for the static step: the company's roles, then popular roles.
   Same names and tags as the web step (RoleSearch). */
const ROLES: RadioListOption[] = [
  { value: 'Accelerate Cohort', title: 'Accelerate Cohort', support: `${COMPANY} role` },
  { value: 'Software Engineer', title: 'Software Engineer', support: `${COMPANY} role` },
  { value: 'Account Executive', title: 'Account Executive', support: '5Mins role' },
  { value: 'Customer Success Manager', title: 'Customer Success Manager', support: '5Mins role' },
  { value: 'Marketing Manager', title: 'Marketing Manager', support: '5Mins role' },
  { value: 'Product Manager', title: 'Product Manager', support: '5Mins role' },
]

const EXPERIENCE = ['Entry', 'Intermediate', 'Senior']

interface MobileOnboardingProps {
  /** The learner completed the last step: enter the app home. */
  onDone: () => void
  onExit: () => void
}

/* App onboarding (DES-383, D15): "Your role", then "Content language" when the tenant asks
   for the language in onboarding. "Your role" is a static stand-in for the production
   step, so its choices are not saved and "Continue" does not wait for them.
   Prefix: m-onb- */
function MobileOnboarding({ onDone, onExit }: MobileOnboardingProps) {
  const state = useContentLanguageState()
  const [step, setStep] = useState<'role' | 'language'>('role')
  const [query, setQuery] = useState('')
  const [role, setRole] = useState<string | null>(null)
  const [experience, setExperience] = useState<string | null>(null)
  /* English is the default: a learner who does not choose counts as English. */
  const [language, setLanguage] = useState(ENGLISH.code)

  /* The phone's content area keeps its scroll position between steps. Start each step at the top. */
  const bodyRef = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    bodyRef.current?.closest('.m-phone__content')?.scrollTo(0, 0)
  }, [step])

  const q = query.trim().toLowerCase()
  const roles = ROLES.filter((r) => r.title.toLowerCase().includes(q))

  const onContinue = () => {
    if (step === 'role' && asksLanguageInOnboarding(state)) {
      setStep('language')
      return
    }
    if (step === 'language') setLearnerLanguage(language)
    onDone()
  }

  return (
    <PhoneFrame
      header={
        <MobileTopNav
          variant="detail"
          title={step === 'role' ? 'Your role' : 'Content language'}
          onBack={step === 'language' ? () => setStep('role') : undefined}
        />
      }
      footer={
        <div className="m-onb__footer">
          <Button size="lg" className="m-onb__continue" onClick={onContinue}>
            Continue
          </Button>
        </div>
      }
      onExit={onExit}
    >
      {step === 'role' ? (
        <div className="m-onb" key="role" ref={bodyRef}>
          <p className="m-onb__helper">
            Tell us about your role and we&rsquo;ll show the lessons most relevant to you
          </p>
          <Search value={query} placeholder="Search for a role" ariaLabel="Search for a role" onChange={setQuery} />
          {roles.length > 0 ? (
            <RadioList label="Your role" name="m-onb-role" options={roles} value={role} onChange={setRole} />
          ) : (
            <p className="m-onb__helper">No role matches your search.</p>
          )}
          <div className="m-onb__group" role="group" aria-labelledby="m-onb-experience">
            <h2 className="m-onb__label" id="m-onb-experience">
              How experienced are you?
            </h2>
            <div className="m-onb__chips">
              {EXPERIENCE.map((level) => (
                <Chip key={level} label={level} selected={experience === level} onClick={() => setExperience(level)} />
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="m-onb" key="language" ref={bodyRef}>
          <p className="m-onb__helper">
            Choose the language for your lesson subtitles, quizzes and course assessments. Interface content, like menus and buttons, stays in English. You can change it later.
          </p>
          <LanguageRadioList
            ariaLabel="Content language"
            className="lang-list--app"
            options={languageOptions(state)}
            value={language}
            onChange={setLanguage}
          />
        </div>
      )}
    </PhoneFrame>
  )
}

export default MobileOnboarding
