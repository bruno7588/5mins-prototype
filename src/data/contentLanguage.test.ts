import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  ENGLISH,
  TENANT_LANGUAGES,
  TRANSLATION_MS,
  asksLanguageInOnboarding,
  closePreview,
  defaultContentLanguageState,
  getContentLanguageState,
  getPreview,
  languageOptions,
  learnerLanguage,
  normaliseContentLanguageState,
  openPreview,
  selectPreviewLanguage,
  setAskLanguageInOnboarding,
  setContentLanguagesEnabled,
  setFailNextTranslation,
  setLearnerLanguage,
} from './contentLanguage'

describe('content languages (DES-383)', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    setContentLanguagesEnabled(false)
    setAskLanguageInOnboarding(false)
    setLearnerLanguage(ENGLISH.code)
    setFailNextTranslation(false)
    closePreview()
  })
  afterEach(() => vi.useRealTimers())

  it('starts with both tenant settings on and the learner in English', () => {
    expect(defaultContentLanguageState()).toEqual({
      enabled: true,
      askInOnboarding: true,
      learnerLanguage: 'en',
      failNextTranslation: false,
    })
  })

  it('counts a person with no language, or an unknown one, as English', () => {
    expect(normaliseContentLanguageState(null).learnerLanguage).toBe('en')
    expect(normaliseContentLanguageState({ learnerLanguage: 'xx' }).learnerLanguage).toBe('en')
  })

  it('lists English only until the tenant has content languages', () => {
    expect(languageOptions()).toEqual([ENGLISH])
    setContentLanguagesEnabled(true)
    expect(languageOptions()).toEqual([ENGLISH, ...TENANT_LANGUAGES])
  })

  it('asks in onboarding only when both switches are on', () => {
    setAskLanguageInOnboarding(true)
    expect(asksLanguageInOnboarding()).toBe(false)
    setContentLanguagesEnabled(true)
    expect(asksLanguageInOnboarding()).toBe(true)
  })

  it('shows English content while the tenant switch is off, and keeps the choice', () => {
    setContentLanguagesEnabled(true)
    setLearnerLanguage('fr')
    expect(learnerLanguage().code).toBe('fr')
    setContentLanguagesEnabled(false)
    expect(learnerLanguage().code).toBe('en')
    expect(getContentLanguageState().learnerLanguage).toBe('fr')
  })

  it('previews a translated language at once, and never changes the learner language', () => {
    openPreview('c1')
    selectPreviewLanguage('fr')
    expect(getPreview()).toMatchObject({ language: 'fr', questionLanguage: 'fr', translating: false })
    expect(getContentLanguageState().learnerLanguage).toBe('en')
  })

  it('keeps questions in English until a translation is ready', () => {
    openPreview('c2')
    selectPreviewLanguage('pl')
    expect(getPreview()).toMatchObject({ language: 'pl', questionLanguage: 'en', translating: true })
    vi.advanceTimersByTime(TRANSLATION_MS)
    expect(getPreview()).toMatchObject({ language: 'pl', questionLanguage: 'pl', translating: false, readyLanguage: 'pl' })
    // Translated once: the next time it shows at once.
    selectPreviewLanguage('en')
    selectPreviewLanguage('pl')
    expect(getPreview().translating).toBe(false)
  })

  it('goes back to the earlier language when a translation fails, then succeeds on a retry', () => {
    openPreview('c3')
    selectPreviewLanguage('fr')
    setFailNextTranslation(true)
    selectPreviewLanguage('pl')
    vi.advanceTimersByTime(TRANSLATION_MS)
    expect(getPreview()).toMatchObject({
      language: 'fr',
      questionLanguage: 'fr',
      translating: false,
      failed: { target: 'pl', keptLanguage: 'fr' },
    })
    selectPreviewLanguage('pl')
    vi.advanceTimersByTime(TRANSLATION_MS)
    expect(getPreview()).toMatchObject({ language: 'pl', questionLanguage: 'pl', failed: null })
  })

  it('keeps the preview language for the same course and resets it for another', () => {
    openPreview('c4')
    selectPreviewLanguage('es')
    openPreview('c4')
    expect(getPreview().language).toBe('es')
    openPreview('c5')
    expect(getPreview().language).toBe('en')
  })
})
