import { useSyncExternalStore } from 'react'

/* DES-383: content languages.

   A tenant can have content languages (lesson subtitles and course questions in
   languages other than English). Each learner has one content language, which only
   the learner sets: in onboarding (when the tenant asks for it) or from the account
   menu. An Admin can preview a course in each content language.

   Same store pattern as homeSections.ts. The two tenant switches and the learner's
   language are kept in localStorage. The course preview and the translations made in
   it are kept in memory only, so a reload starts the demo again. */

export interface ContentLanguage {
  code: string
  /** The name in the language itself, shown first in each list. */
  native: string
  /** The English name, shown as support text. */
  english: string
}

export const ENGLISH: ContentLanguage = { code: 'en', native: 'English', english: 'English' }

/** The demo tenant's content languages, A to Z by English name. */
export const TENANT_LANGUAGES: ContentLanguage[] = [
  { code: 'fr', native: 'Français', english: 'French' },
  { code: 'pl', native: 'Polski', english: 'Polish' },
  { code: 'pt', native: 'Português', english: 'Portuguese' },
  { code: 'es', native: 'Español', english: 'Spanish' },
]

/** Languages each demo course has a translation for. Polski is translated on demand. */
const TRANSLATED_BY_DEFAULT = ['fr', 'pt', 'es']

/** How long a translation takes in the demo. */
export const TRANSLATION_MS = 3000

export const languageByCode = (code: string): ContentLanguage =>
  code === ENGLISH.code ? ENGLISH : (TENANT_LANGUAGES.find((l) => l.code === code) ?? ENGLISH)

/* ── Tenant switches and the learner's language ── */

export interface ContentLanguageState {
  /** The tenant has content languages turned on. */
  enabled: boolean
  /** "Ask learners for their language during onboarding" (Backoffice). */
  askInOnboarding: boolean
  /** The signed-in learner's language. A person with no language counts as English. */
  learnerLanguage: string
  /** Demo switch: the next translation started in the preview fails. */
  failNextTranslation: boolean
}

export const defaultContentLanguageState = (): ContentLanguageState => ({
  enabled: true,
  askInOnboarding: true,
  learnerLanguage: ENGLISH.code,
  failNextTranslation: false,
})

/** Whatever was stored, made safe: an unknown language counts as English. */
export function normaliseContentLanguageState(stored: unknown): ContentLanguageState {
  const base = defaultContentLanguageState()
  if (typeof stored !== 'object' || stored === null) return base
  const s = stored as Partial<ContentLanguageState>
  return {
    enabled: s.enabled === true,
    askInOnboarding: s.askInOnboarding === true,
    learnerLanguage:
      typeof s.learnerLanguage === 'string' && TENANT_LANGUAGES.some((l) => l.code === s.learnerLanguage)
        ? s.learnerLanguage
        : ENGLISH.code,
    failNextTranslation: s.failNextTranslation === true,
  }
}

const STORAGE_KEY = '5mins-content-language-v2'
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

function load(): ContentLanguageState {
  try {
    return normaliseContentLanguageState(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null'))
  } catch {
    /* storage unavailable or corrupt: the defaults */
    return defaultContentLanguageState()
  }
}

let current = load()

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const getContentLanguageState = () => current

function update(patch: Partial<ContentLanguageState>) {
  current = normaliseContentLanguageState({ ...current, ...patch })
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(current))
  } catch {
    /* storage unavailable: the change lasts for this visit */
  }
  emit()
}

export const setContentLanguagesEnabled = (enabled: boolean) => update({ enabled })
export const setAskLanguageInOnboarding = (askInOnboarding: boolean) => update({ askInOnboarding })
export const setLearnerLanguage = (code: string) => update({ learnerLanguage: code })
export const setFailNextTranslation = (failNextTranslation: boolean) => update({ failNextTranslation })

export const useContentLanguageState = () => useSyncExternalStore(subscribe, getContentLanguageState)

/** The options in each picker: English first, then the tenant's languages. English
    only when the tenant has no content languages. */
export const languageOptions = (state: ContentLanguageState = current): ContentLanguage[] =>
  state.enabled ? [ENGLISH, ...TENANT_LANGUAGES] : [ENGLISH]

/** The language a learner's content shows in. English when the tenant has no content languages. */
export const learnerLanguage = (state: ContentLanguageState = current): ContentLanguage =>
  state.enabled ? languageByCode(state.learnerLanguage) : ENGLISH

/** The onboarding step shows only when both tenant switches are on. */
export const asksLanguageInOnboarding = (state: ContentLanguageState = current) => state.enabled && state.askInOnboarding

/* ── Course translations ── */

const translatedLater = new Map<string, Set<string>>()

export function isCourseTranslated(courseId: string, code: string): boolean {
  if (code === ENGLISH.code || TRANSLATED_BY_DEFAULT.includes(code)) return true
  return translatedLater.get(courseId)?.has(code) ?? false
}

function markTranslated(courseId: string, code: string) {
  const set = translatedLater.get(courseId) ?? new Set<string>()
  set.add(code)
  translatedLater.set(courseId, set)
}

/* ── Admin course preview ──
   The preview language belongs to the preview, not to the Admin: a change here never
   changes `learnerLanguage`. The state is shared by the course page banner and the
   player, so the dropdown and any notice stay on screen when a lesson opens. */

export interface PreviewState {
  courseId: string | null
  /** The language the subtitles show in. */
  language: string
  /** The language the questions show in. It follows `language` once that is translated. */
  questionLanguage: string
  /** A translation into `language` is in progress. */
  translating: boolean
  /** The last change failed: the language asked for, and the one the preview went back to. */
  failed: { target: string; keptLanguage: string } | null
  /** Set for a moment when a translation becomes ready, so a toast can say so. */
  readyLanguage: string | null
}

const idlePreview = (courseId: string | null = null): PreviewState => ({
  courseId,
  language: ENGLISH.code,
  questionLanguage: ENGLISH.code,
  translating: false,
  failed: null,
  readyLanguage: null,
})

let preview = idlePreview()
let timer: ReturnType<typeof setTimeout> | undefined
const previewListeners = new Set<() => void>()
const emitPreview = () => previewListeners.forEach((l) => l())

function subscribePreview(listener: () => void) {
  previewListeners.add(listener)
  return () => {
    previewListeners.delete(listener)
  }
}

export const getPreview = () => preview
export const usePreview = () => useSyncExternalStore(subscribePreview, getPreview)

/** Start a preview of a course. The same course keeps its language (course page to player and back). */
export function openPreview(courseId: string) {
  if (preview.courseId === courseId) return
  clearTimeout(timer)
  preview = idlePreview(courseId)
  emitPreview()
}

export function closePreview() {
  clearTimeout(timer)
  preview = idlePreview()
  emitPreview()
}

/** The Admin selects a preview language. A translated language shows at once. Any other
    language is translated first: subtitles change at once and questions stay in English
    until the translation is ready. A failed translation puts the earlier language back. */
export function selectPreviewLanguage(code: string) {
  const courseId = preview.courseId
  if (!courseId) return
  clearTimeout(timer)
  if (isCourseTranslated(courseId, code)) {
    preview = { ...preview, language: code, questionLanguage: code, translating: false, failed: null, readyLanguage: null }
    emitPreview()
    return
  }
  const earlier = preview.translating ? preview.questionLanguage : preview.language
  preview = { ...preview, language: code, questionLanguage: ENGLISH.code, translating: true, failed: null, readyLanguage: null }
  emitPreview()
  timer = setTimeout(() => {
    if (current.failNextTranslation) {
      // The demo switch is for one failure, so "Try Again" can succeed.
      update({ failNextTranslation: false })
      preview = {
        ...preview,
        language: earlier,
        questionLanguage: earlier,
        translating: false,
        failed: { target: code, keptLanguage: earlier },
      }
    } else {
      markTranslated(courseId, code)
      preview = { ...preview, questionLanguage: code, translating: false, readyLanguage: code }
    }
    emitPreview()
  }, TRANSLATION_MS)
}

export function dismissPreviewFailure() {
  if (!preview.failed) return
  preview = { ...preview, failed: null }
  emitPreview()
}

/** The "ready" toast was shown. */
export function clearPreviewReady() {
  if (!preview.readyLanguage) return
  preview = { ...preview, readyLanguage: null }
  emitPreview()
}

/* ── Demo content ──
   The prototype has no real translations. A caption line and a marker on question
   text are enough to show which language a screen is in. */

const CAPTIONS: Record<string, string> = {
  en: 'In this lesson, you will learn the key steps.',
  fr: 'Dans cette leçon, vous apprendrez les étapes clés.',
  pl: 'W tej lekcji poznasz najważniejsze kroki.',
  pt: 'Nesta lição, vai aprender os passos principais.',
  es: 'En esta lección, aprenderá los pasos clave.',
}

/** The demo subtitle line for a language. */
export const captionFor = (code: string) => CAPTIONS[code] ?? CAPTIONS.en

const QUESTION_LEADS: Record<string, string> = {
  fr: 'Question en français',
  pl: 'Pytanie po polsku',
  pt: 'Pergunta em português',
  es: 'Pregunta en español',
}

/** The demo line shown above a question that is in a language other than English. Null for English. */
export const questionLanguageLead = (code: string): string | null => QUESTION_LEADS[code] ?? null
