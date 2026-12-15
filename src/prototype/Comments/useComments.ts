import { useCallback, useEffect, useState } from 'react'
import type { Anchor } from './commentAnchor'

export interface PrototypeComment {
  id: string
  route: string
  anchor: Anchor | null
  viewport: { w: number; h: number }
  theme: 'light' | 'dark'
  text: string
  author: string
  createdAt: string
  resolved: boolean
  parentId: string | null
  /** When the text was last edited; absent if never. */
  editedAt?: string
  /** The clicks on the page that led to the anchor (clickTrail.ts); older comments have none. */
  steps?: string[]
  /** Where the anchor was when posted, e.g. "Assign courses, Select people to enrol". */
  place?: string
  /** Names of the people a comment was sent to with an @mention; each got it as a Slack DM. */
  to?: string[]
  /** Only on the comment `add` returns: @names Slack could not place, so nobody was told. */
  unresolved?: string[]
  /** The page picture it was posted with is stored; `loadImage` fetches it. */
  hasImage?: boolean
  /** Text the reviewer typed in place of the element's text. */
  suggestion?: Suggestion
}

export interface Suggestion {
  before: string
  after: string
}

/** Someone a comment can be @mentioned to: their name and handle (work email prefix). */
export interface MentionPerson {
  name: string
  handle: string
}

export interface NewComment {
  text: string
  author: string
  /** Work email; the API turns it into the Slack name shown on the comment. */
  email?: string
  anchor?: Anchor | null
  parentId?: string | null
  steps?: string[]
  place?: string
  /** JPEG data URL of the page when the comment was placed; sent to Slack and kept with a new comment. */
  image?: string
  suggestion?: Suggestion
  /** Honeypot; always empty from real people. */
  website?: string
}

// Locally there is no Vercel function, so the dev build reads and writes the live comments.
// VITE_COMMENTS_API points a dev build at another copy (a local test server).
const API =
  (import.meta.env.VITE_COMMENTS_API as string | undefined) ??
  (import.meta.env.DEV ? 'https://5mins-prototype.vercel.app/api/comments' : '/api/comments')

/** A comment's stored page picture as a data URL, or undefined. */
export async function loadImage(id: string): Promise<string | undefined> {
  try {
    const res = await fetch(`${API}?image=${encodeURIComponent(id)}`)
    if (!res.ok) return undefined
    return ((await res.json()) as { image?: string }).image
  } catch {
    return undefined
  }
}

async function request<T>(init: RequestInit & { query?: string }): Promise<T> {
  const res = await fetch(`${API}${init.query ?? ''}`, {
    ...init,
    headers: { 'Content-Type': 'application/json' },
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error((data as { error?: string }).error ?? `Request failed (${res.status})`)
  return data as T
}

export function useComments(route: string, enabled: boolean) {
  const [comments, setComments] = useState<PrototypeComment[]>([])
  const [people, setPeople] = useState<MentionPerson[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const { comments, people } = await request<{ comments: PrototypeComment[]; people?: MentionPerson[] }>({
        method: 'GET',
        query: '?all=1',
      })
      // Until the API is deployed the URL serves the app's HTML, so there is no list.
      if (!Array.isArray(comments)) throw new Error('Comments are not available yet.')
      setComments(comments)
      if (Array.isArray(people)) setPeople(people)
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [])

  // Fetch on every page; the switcher shows the count even before comment mode is on.
  // Comments posted elsewhere (Vercel, another reviewer) arrive on a 30s refresh and
  // whenever the tab comes back into focus.
  useEffect(() => {
    if (!enabled) return
    void load()
    const refresh = () => {
      if (document.visibilityState === 'visible') void load()
    }
    const timer = window.setInterval(refresh, 30000)
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [enabled, load])

  const add = useCallback(
    async (c: NewComment) => {
      const { comment, unresolved } = await request<{ comment: PrototypeComment; unresolved?: string[] }>({
        method: 'POST',
        body: JSON.stringify({
          ...c,
          route,
          viewport: { w: window.innerWidth, h: window.innerHeight },
          theme: document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light',
        }),
      })
      if (comment) {
        setComments((prev) => [...prev, comment])
        setError(null)
      }
      return comment && unresolved?.length ? { ...comment, unresolved } : comment
    },
    [route],
  )

  // Comments live per page in storage, so resolving uses the comment's own page.
  const setResolved = useCallback(
    async (id: string, resolved: boolean) => {
      const target = comments.find((c) => c.id === id)
      if (!target) return
      setComments((prev) => prev.map((c) => (c.id === id ? { ...c, resolved } : c)))
      try {
        await request({ method: 'PATCH', body: JSON.stringify({ route: target.route, id, resolved }) })
      } catch (e) {
        setComments((prev) => prev.map((c) => (c.id === id ? { ...c, resolved: !resolved } : c)))
        setError((e as Error).message)
      }
    },
    [comments],
  )

  // Deleting a top-level comment removes its replies too (the API does the same).
  const remove = useCallback(
    async (id: string) => {
      const target = comments.find((c) => c.id === id)
      if (!target) return
      await request({ method: 'DELETE', body: JSON.stringify({ route: target.route, id }) })
      setComments((prev) => prev.filter((c) => c.id !== id && c.parentId !== id))
    },
    [comments],
  )

  // Edit a comment's text. Shows at once; rolls back if the save fails.
  const edit = useCallback(
    async (id: string, text: string) => {
      const target = comments.find((c) => c.id === id)
      if (!target) return
      setComments((prev) => prev.map((c) => (c.id === id ? { ...c, text, editedAt: new Date().toISOString() } : c)))
      try {
        await request({ method: 'PATCH', body: JSON.stringify({ route: target.route, id, text }) })
      } catch (e) {
        setComments((prev) => prev.map((c) => (c.id === id ? target : c)))
        setError((e as Error).message)
      }
    },
    [comments],
  )

  return { comments, people, error, loading, add, setResolved, remove, edit, reload: load }
}
