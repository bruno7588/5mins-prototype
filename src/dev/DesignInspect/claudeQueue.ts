import { useSyncExternalStore } from 'react'
import type { InspectRequest } from './inspect'

/**
 * The Claude queue (dev only in effect): every change handed to Claude Code from the
 * Edit overlay or a comment thread, in one list.
 *
 *  - Each request goes to Claude on its own (Send); its item follows Claude's progress. The dev server reports "queued"; Claude then
 *    reports working, question and done with tools/design-inspect/status.mjs, which the
 *    dev server relays as `design-inspect:status`.
 *  - A done item can be undone: the dev server reverses the git checkpoint Claude
 *    recorded for that request (typed text uses the existing text undo).
 *
 * Items persist in localStorage, so statuses survive a reload. The comment layer also ships to Vercel, where nothing
 * is ever added, so the store stays empty there.
 */

export type ItemState =
  | 'sending'
  | 'sent'
  | 'unheard'
  | 'working'
  | 'question'
  | 'done'
  | 'skipped'
  | 'undoing'
  | 'undone'
  | 'failed'

export interface QueueItem {
  /** The request id (`di-…`), shared with the dev server and Claude. */
  id: string
  kind: 'edit' | 'comment' | 'style' | 'text'
  /** What it points at: "Comment 4", or the element label. */
  label: string
  /** What should change, as typed (or the comment's first line). */
  instruction: string
  commentId?: string
  state: ItemState
  /** Claude's one-line summary, or why something failed. */
  note?: string
  files?: string[]
  /** How Undo works for this item: a git checkpoint, the text undo, or none. */
  undo?: 'git' | 'text'
  at: number
}

/** A request on its way to the dev server, with the element's picture as a data URL. */
export type OutgoingRequest = InspectRequest & {
  screenshot?: string
  source?: string
  commentId?: string
  route?: string
}

const ITEMS_KEY = 'di-queue'
const MAX_ITEMS = 40

interface Store {
  items: QueueItem[]
  listeners: Set<() => void>
}

const read = <T,>(storage: Storage, key: string, fallback: T): T => {
  try {
    return (JSON.parse(storage.getItem(key) ?? 'null') as T) ?? fallback
  } catch {
    return fallback
  }
}

declare global {
  interface Window {
    __diQueue?: Store
  }
}

// On window, so a hot reload of this module keeps the list and its subscribers.
const store: Store = (window.__diQueue ??= (() => {
  // Items left as drafts by the removed Add to Batch (before 2026-12-15) can never be sent.
  const items = read<QueueItem[]>(localStorage, ITEMS_KEY, []).filter((i) => (i.state as string) !== 'draft')
  return { items, listeners: new Set<() => void>() }
})())

function commit(items: QueueItem[]) {
  // The newest finished items are kept; work in progress always stays.
  const live = items.filter((i) => !isFinished(i))
  const finished = items.filter(isFinished).slice(-Math.max(0, MAX_ITEMS - live.length))
  store.items = items.filter((i) => live.includes(i) || finished.includes(i))
  try {
    localStorage.setItem(ITEMS_KEY, JSON.stringify(store.items))
  } catch {
    // Storage full or blocked: the list still works until the page reloads.
  }
  store.listeners.forEach((l) => l())
}

const update = (id: string, patch: Partial<QueueItem>) =>
  commit(store.items.map((i) => (i.id === id ? { ...i, ...patch } : i)))

export const isFinished = (i: QueueItem) => i.state === 'done' || i.state === 'undone' || i.state === 'skipped' || i.state === 'failed'

const subscribe = (l: () => void) => {
  store.listeners.add(l)
  return () => store.listeners.delete(l)
}

export function useQueue(): QueueItem[] {
  return useSyncExternalStore(subscribe, () => store.items)
}

/** The latest item sent for a comment thread, for its pin and popover. */
export function latestForComment(items: QueueItem[], commentId: string): QueueItem | undefined {
  for (let i = items.length - 1; i >= 0; i--) if (items[i].commentId === commentId) return items[i]
  return undefined
}

const hot = import.meta.hot

type NewItem = Omit<QueueItem, 'state' | 'at'>
/** The element's picture, still being drawn when the item is added. */
type Shot = Promise<string | undefined>

/** Sends one request to Claude as soon as its picture is ready. Without the dev server, it fails at once. */
export async function sendNow(item: NewItem, req: OutgoingRequest, shot?: Shot) {
  commit([...store.items, { ...item, state: hot ? 'sending' : 'failed', note: hot ? undefined : 'Only works on the local dev server.', at: Date.now() }])
  if (!hot) return
  const screenshot = await shot
  hot.send('design-inspect:send', screenshot ? { ...req, screenshot } : req)
}

/** Tracks a change sent some other way (typed text goes through `design-inspect:text`). */
export function track(item: Omit<QueueItem, 'state' | 'at'>) {
  commit([...store.items, { ...item, state: 'sending', at: Date.now() }])
}

export function remove(id: string) {
  commit(store.items.filter((i) => i.id !== id))
}

export function clearFinished() {
  commit(store.items.filter((i) => !isFinished(i)))
}

export function undo(id: string) {
  const item = store.items.find((i) => i.id === id)
  if (!item?.undo || !hot) return
  update(id, { state: 'undoing', note: undefined })
  hot.send(item.undo === 'text' ? 'design-inspect:text-undo' : 'design-inspect:undo', { id })
}

// Dev-server events. A hot reload of this module drops these listeners and adds them again.
if (hot) {
  const known = (id?: string) => !!id && store.items.some((i) => i.id === id)
  hot.on('design-inspect:queued', (d: { id?: string; listening?: boolean }) => {
    const item = store.items.find((i) => i.id === d?.id)
    // Claude may report back before the queued ack arrives; never step backwards.
    if (item && (item.state === 'sending' || item.state === 'sent' || item.state === 'unheard')) {
      update(item.id, { state: d.listening === false ? 'unheard' : 'sent' })
    }
  })
  hot.on('design-inspect:refused', (d: { id?: string }) => {
    const note = 'The dev server is open to the network, so sending is off.'
    if (d?.id) {
      if (known(d.id)) update(d.id, { state: 'failed', note })
    } else commit(store.items.map((i) => (i.state === 'sending' ? { ...i, state: 'failed', note } : i)))
  })
  hot.on(
    'design-inspect:status',
    (d: { id?: string; state?: string; note?: string; files?: string[]; undoable?: boolean }) => {
      if (!d?.id) return
      /* `/inspect comments` works on threads nobody sent from the page. Their ids are
         "c-<comment id>" (tools/design-inspect/comments.mjs); the first status adds them,
         so the tray and the comment pin show the progress. */
      if (!known(d.id)) {
        if (!d.id.startsWith('c-') || d.state === 'undone' || d.state === 'undo-failed') return
        commit([
          ...store.items,
          { id: d.id, kind: 'comment', label: 'Comment', instruction: 'Picked up by /inspect comments', commentId: d.id.slice(2), state: 'sent', at: Date.now() },
        ])
      }
      switch (d.state) {
        case 'working':
        case 'question':
        case 'skipped':
          update(d.id, { state: d.state, note: d.note })
          break
        case 'done':
          update(d.id, { state: 'done', note: d.note, files: d.files, undo: d.undoable ? 'git' : undefined })
          break
        case 'undone':
          update(d.id, { state: 'undone', note: undefined })
          break
        case 'undo-failed':
          update(d.id, { state: 'done', note: d.note ?? 'Could not undo. Ask Claude in chat.' })
          break
      }
    },
  )
  hot.on('design-inspect:text-saved', (d: { id: string; source: string }) => {
    if (known(d.id)) update(d.id, { state: 'done', undo: 'text', note: `Saved to ${d.source.split('/').pop()}`, files: [d.source] })
  })
  hot.on('design-inspect:text-undone', (d: { id: string }) => {
    if (known(d.id)) update(d.id, { state: 'undone', note: undefined })
  })
  hot.on('design-inspect:text-undo-failed', (d: { id: string }) => {
    if (known(d.id)) update(d.id, { state: 'done', note: 'That text changed since. Undo it in the file.' })
  })
}
