import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ArrowUp, Edit2, TickCircle, Trash } from 'iconsax-react'
import MoreIcon from '@/components/icons/MoreIcon'
import { anchorFor, locate, placeFor, previewText, textLeaf, type Anchor } from './commentAnchor'
import { currentTrail, isReplaying, recordClicks, replayTrail, resetTrail } from './clickTrail'
import { applySuggestion, canSendToClaude, sendToClaude } from './sendToClaude'
import { latestForComment, useQueue, type QueueItem } from '@/dev/DesignInspect/claudeQueue'
import { capturePage } from './capturePage'
import ClaudeIcon from './ClaudeIcon'
import { loadImage, type MentionPerson, type NewComment, type PrototypeComment, type Suggestion } from './useComments'
import './CommentLayer.css'

/* Prototype comment mode (Demos switcher → Comment). Click anything to pin a comment,
   numbered pins mark existing ones, the panel lists every comment on the page. Prototype
   chrome, so shadcn-style and off the 5Mins brand. Prefix: pcm- */

// The commenter's work email (was a typed name under `pcm-author` until 2026-11-11).
const AUTHOR_KEY = 'pcm-email'
const WORK_EMAIL = /^[a-z0-9._%+-]+@5mins\.ai$/i
const POP_W = 300

const readAuthor = () => {
  try {
    return localStorage.getItem(AUTHOR_KEY) ?? ''
  } catch {
    return ''
  }
}
const saveAuthor = (name: string) => {
  try {
    localStorage.setItem(AUTHOR_KEY, name)
  } catch {
    /* private window: ask again next time */
  }
}

const timeAgo = (iso: string) => {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.round(mins / 60)
  if (hours < 24) return `${hours}h ago`
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

// Keep a popover on screen next to the point it belongs to.
const place = (x: number, y: number) => ({
  left: Math.max(8, Math.min(x + 16, window.innerWidth - POP_W - 8)),
  top: Math.max(8, Math.min(y - 8, window.innerHeight - 280)),
})

const isChrome = (t: EventTarget | null) => !!(t as Element | null)?.closest?.('[data-inspect-ignore]')

/* Drag a box by its header so it can be moved off what it covers. The offset sits on top
   of the box's own position and goes back to zero when `resetKey` changes (another thread). */
function useDrag(resetKey: unknown) {
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const start = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null)
  useEffect(() => setOffset({ x: 0, y: 0 }), [resetKey])
  return {
    style: { transform: `translate(${offset.x}px, ${offset.y}px)` },
    handle: {
      onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
        // Buttons and fields in the header keep their own clicks.
        if ((e.target as Element).closest('button, input, label')) return
        e.currentTarget.setPointerCapture(e.pointerId)
        start.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y }
      },
      onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
        const s = start.current
        if (s) setOffset({ x: s.ox + e.clientX - s.x, y: s.oy + e.clientY - s.y })
      },
      onPointerUp: () => {
        start.current = null
      },
      onPointerCancel: () => {
        start.current = null
      },
    },
  }
}

/* Pins can be dragged off what they cover. The nudge is this viewer's own (kept in this
   browser), so the comment stays attached to the same element for everyone else. */
const PIN_OFFSETS_KEY = 'pcm-pin-offsets'
type Offsets = Record<string, { x: number; y: number }>
const readOffsets = (): Offsets => {
  try {
    return JSON.parse(localStorage.getItem(PIN_OFFSETS_KEY) ?? '{}') as Offsets
  } catch {
    return {}
  }
}
const saveOffsets = (o: Offsets) => {
  try {
    localStorage.setItem(PIN_OFFSETS_KEY, JSON.stringify(o))
  } catch {
    /* private window: the nudge lasts until reload */
  }
}
/** Pointer travel before a press on a pin counts as a drag rather than a click. */
const DRAG_SLOP = 4

interface Props {
  active: boolean
  /** The comments list panel (the arrow beside Comment); pins show either way. */
  showList: boolean
  onCloseList: () => void
  comments: PrototypeComment[]
  /** People a new comment can be @mentioned to (suggested in the comment box). */
  people: MentionPerson[]
  error: string | null
  onAdd: (c: NewComment) => Promise<PrototypeComment | undefined>
  onResolve: (id: string, resolved: boolean) => void
  onDelete: (id: string) => Promise<void>
  /** Save a reply's edited text. */
  onEdit: (id: string, text: string) => Promise<void>
  onExit: () => void
  /** The page on screen: its comments get pins; the list shows every page. */
  currentRoute: string
  /** Go to a comment on another page (navigates there with ?comment=<id>). */
  onGoTo: (c: PrototypeComment) => void
  /** Thread to open once loaded (?comment=<id> from the Slack link). */
  focusId?: string | null
}

function CommentLayer({ active, showList, onCloseList, comments, people, error, onAdd, onResolve, onDelete, onEdit, onExit, currentRoute, onGoTo, focusId }: Props) {
  const [, setTick] = useState(0)
  const [hover, setHover] = useState<DOMRect | null>(null)
  const [draft, setDraft] = useState<{ anchor: Anchor; where: string; x: number; y: number; leaf: HTMLElement | null } | null>(null)
  /* Suggest Text on a new comment: the text typed in place of the element's own, shown on
     the page as a preview until the comment is posted or closed. */
  const [suggest, setSuggest] = useState<Suggestion | null>(null)
  const restoreText = useRef<(() => void) | null>(null)
  const endPreview = () => {
    restoreText.current?.()
    restoreText.current = null
  }
  useEffect(() => {
    setSuggest(null)
    return endPreview
  }, [draft])
  /* The thread's stored page picture: loading, shown, or full screen. */
  const [picture, setPicture] = useState<{ id: string; src?: string; failed?: boolean; full?: boolean } | null>(null)
  /** Apply could not find the "before" text on the page, by comment id. */
  const [applyFailed, setApplyFailed] = useState<string | null>(null)
  const [openId, setOpenId] = useState<string | null>(null)
  const [showResolved, setShowResolved] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  /* A reply being edited (its draft text) or waiting on the delete confirm. One at a time. */
  const [editing, setEditing] = useState<{ id: string; text: string } | null>(null)
  const [deletingReply, setDeletingReply] = useState<string | null>(null)
  /** The reply whose ⋯ menu is open. */
  const [menuFor, setMenuFor] = useState<string | null>(null)
  // Close the ⋯ menu on any click outside it.
  useEffect(() => {
    if (!menuFor) return
    const close = (e: MouseEvent) => {
      if (!(e.target as Element).closest?.('.pcm-msg__actions')) setMenuFor(null)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [menuFor])
  // @names a just-posted comment mentioned that Slack could not place, by comment id.
  const [missed, setMissed] = useState<Record<string, string[]>>({})
  useEffect(() => {
    setConfirmDelete(false)
    setEditing(null)
    setDeletingReply(null)
    setMenuFor(null)
    setPicture(null)
    setApplyFailed(null)
  }, [openId])
  // Send to Claude Code (dev only): each thread's latest request in the Claude queue.
  const queue = useQueue()
  const threadDrag = useDrag(openId)
  const [pinOffsets, setPinOffsets] = useState<Offsets>(readOffsets)
  const pinDrag = useRef<{ id: string; x: number; y: number; ox: number; oy: number; moved: boolean } | null>(null)
  const offsetOf = (id: string) => pinOffsets[id] ?? { x: 0, y: 0 }
  useEffect(() => saveOffsets(pinOffsets), [pinOffsets])
  // The clicks that lead to each comment, so it can be reopened inside its drawer or step.
  useEffect(() => recordClicks(), [])
  useEffect(() => resetTrail(), [currentRoute])
  const listDrag = useDrag(showList)

  const roots = comments.filter((c) => !c.parentId)
  const repliesOf = (id: string) => comments.filter((c) => c.parentId === id)
  const numberOf = (id: string) => roots.findIndex((c) => c.id === id) + 1
  const visibleRoots = roots.filter((c) => showResolved || !c.resolved)
  const pageRoots = visibleRoots.filter((c) => c.route === currentRoute)
  // Outside comment mode the page keeps a pin on every open comment until it is resolved.
  const pins = active ? pageRoots : pageRoots.filter((c) => !c.resolved)
  // The list groups by page: this page first, then the others in order of first comment.
  const groups = [currentRoute, ...new Set(visibleRoots.map((c) => c.route))]
    .filter((r, i, all) => all.indexOf(r) === i)
    .map((route) => ({ route, items: visibleRoots.filter((c) => c.route === route) }))
    .filter((g) => g.items.length > 0)
  const open = roots.find((c) => c.id === openId) ?? null

  // Pins follow their elements through scroll, resize and route animations.
  const tracking = active || pins.length > 0
  useEffect(() => {
    if (!tracking) return
    let raf = 0
    const loop = () => {
      setTick((t) => t + 1)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [tracking])

  // Entering or leaving comment mode starts clean: no draft, hover or open thread.
  useEffect(() => {
    setHover(null)
    setDraft(null)
    setOpenId(null)
  }, [active])

  // Pick mode: the page underneath is inert; a click pins a new comment there.
  useEffect(() => {
    if (!active) return
    document.documentElement.classList.add('pcm-active')
    const swallow = (e: Event) => {
      if (isChrome(e.target) || isReplaying()) return
      e.preventDefault()
      e.stopPropagation()
    }
    const onClick = (e: MouseEvent) => {
      if (isChrome(e.target) || isReplaying()) return
      e.preventDefault()
      e.stopPropagation()
      // A click outside an open new-comment box closes it and leaves comment mode.
      if (draft) {
        setDraft(null)
        onExit()
        return
      }
      const el = e.target as Element
      setOpenId(null)
      setDraft({ anchor: anchorFor(el, e.clientX, e.clientY), where: placeFor(el), x: e.clientX, y: e.clientY, leaf: textLeaf(el) })
    }
    const onMove = (e: MouseEvent) => {
      setHover(isChrome(e.target) ? null : (e.target as Element).getBoundingClientRect())
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      // An open @mention menu takes Escape first (the comment box closes it itself).
      if ((e.target as Element | null)?.getAttribute?.('aria-expanded') === 'true') return
      e.preventDefault()
      if (picture?.full) setPicture({ ...picture, full: false })
      else if (draft || openId) {
        setDraft(null)
        setOpenId(null)
      } else onExit()
    }
    const opts = { capture: true }
    for (const type of ['pointerdown', 'mousedown', 'mouseup', 'dblclick', 'submit'] as const) {
      document.addEventListener(type, swallow, opts)
    }
    document.addEventListener('click', onClick, opts)
    document.addEventListener('mousemove', onMove, opts)
    document.addEventListener('keydown', onKey, opts)
    return () => {
      document.documentElement.classList.remove('pcm-active')
      for (const type of ['pointerdown', 'mousedown', 'mouseup', 'dblclick', 'submit'] as const) {
        document.removeEventListener(type, swallow, opts)
      }
      document.removeEventListener('click', onClick, opts)
      document.removeEventListener('mousemove', onMove, opts)
      document.removeEventListener('keydown', onKey, opts)
    }
  }, [active, draft, openId, onExit, picture])

  const openThread = async (c: PrototypeComment) => {
    setDraft(null)
    if (c.route !== currentRoute) return onGoTo(c)
    // Inside a drawer, modal or step that is closed now: click the way back there first.
    await replayTrail(c.steps, c.anchor)
    const at = locate(c.anchor, c.suggestion?.after)
    at?.el.scrollIntoView({ block: 'center', behavior: 'smooth' })
    setOpenId(c.id)
  }

  // Open the linked thread once, when its comment has loaded.
  const focusedRef = useRef<string | null>(null)
  useEffect(() => {
    if (!active || !focusId || focusedRef.current === focusId) return
    const target = roots.find((c) => c.id === focusId)
    if (!target) return
    focusedRef.current = focusId
    if (target.resolved) setShowResolved(true)
    void openThread(target)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, focusId, comments])

  if (!active && pins.length === 0 && !open) return null

  const openAnchor = open ? locate(open.anchor, open.suggestion?.after) : null
  const openAt = open && openAnchor ? { x: openAnchor.x + offsetOf(open.id).x, y: openAnchor.y + offsetOf(open.id).y } : null

  return createPortal(
    <div className="pcm-root" data-inspect-ignore>
      {hover && !draft && (
        <div
          className="pcm-hover"
          style={{ left: hover.left, top: hover.top, width: hover.width, height: hover.height }}
        />
      )}

      {pins.map((c) => {
        const at = locate(c.anchor, c.suggestion?.after)
        if (!at) return null
        const agent = agentState(latestForComment(queue, c.id))
        return (
          <button
            key={c.id}
            type="button"
            className={`pcm-pin${c.resolved ? ' pcm-pin--resolved' : ''}${openId === c.id ? ' pcm-pin--open' : ''}${at.outdated ? ' pcm-pin--outdated' : ''}`}
            style={{ left: at.x + offsetOf(c.id).x, top: at.y + offsetOf(c.id).y }}
            aria-label={`Comment ${numberOf(c.id)} by ${c.author}${at.outdated ? ', outdated' : ''}${agent ? `, Claude: ${agent.text}` : ''}`}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId)
              const o = offsetOf(c.id)
              pinDrag.current = { id: c.id, x: e.clientX, y: e.clientY, ox: o.x, oy: o.y, moved: false }
            }}
            onPointerMove={(e) => {
              const d = pinDrag.current
              if (!d || d.id !== c.id) return
              const dx = e.clientX - d.x
              const dy = e.clientY - d.y
              if (!d.moved && Math.hypot(dx, dy) < DRAG_SLOP) return
              d.moved = true
              setPinOffsets((prev) => ({ ...prev, [c.id]: { x: d.ox + dx, y: d.oy + dy } }))
            }}
            onClick={() => {
              // The release at the end of a drag is not a click on the pin.
              const dragged = pinDrag.current?.moved
              pinDrag.current = null
              if (dragged) return
              if (openId === c.id) setOpenId(null)
              else void openThread(c)
            }}
          >
            {numberOf(c.id)}
            {agent && <span className={`pcm-pin__agent pcm-pin__agent--${agent.tone}`} aria-hidden="true" />}
          </button>
        )
      })}

      {draft && (
        <div className="pcm-pop" style={place(draft.x, draft.y)} role="dialog" aria-label="New comment">
          {draft.leaf && !suggest && (
            <button
              type="button"
              className="pcm-btn pcm-suggest__open"
              onClick={() => {
                const before = draft.leaf!.textContent!.replace(/\s+/g, ' ').trim()
                setSuggest({ before, after: before })
              }}
            >
              <Edit2 size={16} color="currentColor" variant="Linear" />
              Suggest Text
            </button>
          )}
          {draft.leaf && suggest && (
            <div className="pcm-suggest">
              <label className="pcm-suggest__label" htmlFor="pcm-suggest-text">
                New text (shows on the page)
              </label>
              <textarea
                id="pcm-suggest-text"
                className="pcm-input pcm-textarea"
                rows={2}
                maxLength={500}
                autoFocus
                value={suggest.after}
                onFocus={(e) => e.currentTarget.select()}
                onChange={(e) => {
                  const after = e.target.value
                  setSuggest({ ...suggest, after })
                  endPreview()
                  if (after.trim() && after.trim() !== suggest.before) restoreText.current = previewText(draft.leaf!, after)
                }}
              />
              <button
                type="button"
                className="pcm-btn pcm-suggest__remove"
                onClick={() => {
                  endPreview()
                  setSuggest(null)
                }}
              >
                Remove Suggestion
              </button>
            </div>
          )}
          <Composer
            placeholder={suggest ? 'Add a note (optional)' : 'Add a comment. Type @ to send it to someone on Slack.'}
            people={people}
            submitLabel="Post comment"
            submitIcon
            allowEmpty={!!suggest && !!suggest.after.trim() && suggest.after.trim() !== suggest.before}
            onSubmit={async (text, author, website) => {
              // A picture of the page with a pin at the click (and any suggested text), for
              // Slack and the thread.
              const image = await capturePage(draft.x, draft.y)
              const after = suggest?.after.trim()
              const suggestion = suggest && after && after !== suggest.before ? { before: suggest.before, after } : undefined
              const created = await onAdd({ text, author, email: author, website, anchor: draft.anchor, place: draft.where, steps: currentTrail(), image, suggestion })
              setDraft(null)
              if (created) {
                const unresolved = created.unresolved
                if (unresolved?.length) setMissed((m) => ({ ...m, [created.id]: unresolved }))
              }
              // Posted: leave comment mode, so no Escape is needed.
              onExit()
            }}
          />
        </div>
      )}

      {open && (
        <div
          className="pcm-pop"
          style={{ ...(openAt ? place(openAt.x, openAt.y) : { right: 16, bottom: 420 }), ...threadDrag.style }}
          role="dialog"
          aria-label={`Comment ${numberOf(open.id)}`}
        >
          <div className="pcm-pop__head pcm-drag" {...threadDrag.handle}>
            <span className="pcm-pop__title">Comment {numberOf(open.id)}</span>
            <button
              type="button"
              className="pcm-icon-btn"
              aria-label={open.resolved ? 'Reopen' : 'Resolve'}
              data-tip={open.resolved ? 'Reopen' : 'Resolve'}
              onClick={() => onResolve(open.id, !open.resolved)}
            >
              <TickCircle size={18} color="currentColor" variant={open.resolved ? 'Bold' : 'Linear'} />
            </button>
            <button
              type="button"
              className="pcm-icon-btn"
              aria-label="Delete"
              data-tip="Delete"
              onClick={() => setConfirmDelete(true)}
            >
              <Trash size={18} color="currentColor" variant="Linear" />
            </button>
            <button type="button" className="pcm-icon-btn" aria-label="Close" data-tip="Close" onClick={() => setOpenId(null)}>
              <svg width={24} height={24} viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M17.25 17.25L6.75 6.75M17.25 6.75L6.75 17.25" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
          {confirmDelete && (
            <div className="pcm-confirm" role="alertdialog" aria-label="Delete this comment?">
              <p className="pcm-confirm__text">
                Delete this comment{repliesOf(open.id).length ? ' and its replies' : ''}? This can't be undone.
              </p>
              <div className="pcm-composer__actions">
                <button type="button" className="pcm-btn" onClick={() => setConfirmDelete(false)}>
                  Cancel
                </button>
                <button
                  type="button"
                  className="pcm-btn pcm-btn--danger"
                  onClick={async () => {
                    await onDelete(open.id)
                    setConfirmDelete(false)
                    setOpenId(null)
                  }}
                >
                  Delete
                </button>
              </div>
            </div>
          )}
          {openAnchor?.outdated && (
            <p className="pcm-outdated" role="status">
              This element changed after the comment. The pin can be in the wrong place.
            </p>
          )}
          <div className="pcm-thread">
            {[open, ...repliesOf(open.id)].map((c) => (
              <div key={c.id} className="pcm-msg">
                <div className="pcm-msg__meta">
                  <span className="pcm-msg__author">{c.author}</span>
                  <span className="pcm-msg__time">
                    {timeAgo(c.createdAt)}
                    {c.editedAt && ' · edited'}
                  </span>
                  {/* Every message can be edited; replies are deleted here, the first comment by the header's Delete. */}
                  {editing?.id !== c.id && (
                    <span className="pcm-msg__actions">
                      <button
                        type="button"
                        className="pcm-icon-btn"
                        aria-label={c.id === open.id ? 'Comment actions' : 'Reply actions'}
                        aria-haspopup="menu"
                        aria-expanded={menuFor === c.id}
                        onClick={() => setMenuFor((m) => (m === c.id ? null : c.id))}
                      >
                        <MoreIcon size={20} />
                      </button>
                      {menuFor === c.id && (
                        <span className="pcm-menu" role="menu" onKeyDown={(e) => e.key === 'Escape' && setMenuFor(null)}>
                          <button
                            type="button"
                            role="menuitem"
                            className="pcm-menu__item"
                            autoFocus
                            onClick={() => {
                              setMenuFor(null)
                              setDeletingReply(null)
                              setEditing({ id: c.id, text: c.text })
                            }}
                          >
                            <Edit2 size={16} color="currentColor" variant="Linear" />
                            Edit
                          </button>
                          {c.id !== open.id && (
                            <button
                              type="button"
                              role="menuitem"
                              className="pcm-menu__item pcm-menu__item--danger"
                              onClick={() => {
                                setMenuFor(null)
                                setEditing(null)
                                setDeletingReply(c.id)
                              }}
                            >
                              <Trash size={16} color="currentColor" variant="Linear" />
                              Delete
                            </button>
                          )}
                        </span>
                      )}
                    </span>
                  )}
                </div>
                {editing?.id === c.id ? (
                  <form
                    className="pcm-msg__edit"
                    onSubmit={async (e) => {
                      e.preventDefault()
                      const text = editing.text.trim()
                      if (!text) return
                      setEditing(null)
                      if (text !== c.text) await onEdit(c.id, text)
                    }}
                  >
                    <textarea
                      className="pcm-input pcm-textarea"
                      aria-label={c.id === open.id ? 'Edit comment' : 'Edit reply'}
                      rows={3}
                      autoFocus
                      value={editing.text}
                      onChange={(e) => setEditing({ id: c.id, text: e.target.value })}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') {
                          e.stopPropagation()
                          setEditing(null)
                        }
                      }}
                    />
                    <div className="pcm-composer__actions">
                      <button type="button" className="pcm-btn" onClick={() => setEditing(null)}>
                        Cancel
                      </button>
                      <button type="submit" className="pcm-btn pcm-btn--primary" disabled={!editing.text.trim()}>
                        Save
                      </button>
                    </div>
                  </form>
                ) : (
                  c.text && <p className="pcm-msg__text">{c.text}</p>
                )}
                {c.id === open.id && open.suggestion && (
                  <div className="pcm-suggestion">
                    <span className="pcm-suggest__label">Suggested text</span>
                    <del className="pcm-suggestion__before">{open.suggestion.before}</del>
                    <ins className="pcm-suggestion__after">{open.suggestion.after}</ins>
                    {canSendToClaude && (
                      <button
                        type="button"
                        className="pcm-btn pcm-btn--primary pcm-suggestion__apply"
                        // Off while a change is on its way, and once one is applied (Undo in the tray turns it on again).
                        disabled={['sending', 'sent', 'working', 'undoing', 'done'].includes(latestForComment(queue, open.id)?.state ?? '')}
                        onClick={async () => {
                          const ok = await applySuggestion(open, numberOf(open.id))
                          setApplyFailed(ok ? null : open.id)
                        }}
                      >
                        Apply
                      </button>
                    )}
                    {applyFailed === open.id && (
                      <p className="pcm-composer__error" role="status">
                        The text on the page is not the same now. Send the comment to Claude.
                      </p>
                    )}
                  </div>
                )}
                {c.id === open.id && open.hasImage && (
                  <div className="pcm-picture">
                    {picture?.id === open.id && picture.src ? (
                      <button
                        type="button"
                        className="pcm-picture__thumb"
                        aria-label="Show the picture full size"
                        onClick={() => setPicture({ ...picture, full: true })}
                      >
                        <img src={picture.src} alt={`The page when comment ${numberOf(open.id)} was posted`} />
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="pcm-btn"
                        disabled={picture?.id === open.id && !picture.failed}
                        onClick={async () => {
                          setPicture({ id: open.id })
                          const src = await loadImage(open.id)
                          setPicture((p) => (p?.id === open.id ? { id: open.id, src, failed: !src } : p))
                        }}
                      >
                        {picture?.id === open.id && !picture.failed ? 'Loading…' : 'Show Picture'}
                      </button>
                    )}
                    {picture?.id === open.id && picture.failed && (
                      <p className="pcm-composer__error" role="status">
                        The picture did not load.
                      </p>
                    )}
                  </div>
                )}
                {deletingReply === c.id && (
                  <div className="pcm-confirm" role="alertdialog" aria-label="Delete this reply?">
                    <p className="pcm-confirm__text">Delete this reply? This can't be undone.</p>
                    <div className="pcm-composer__actions">
                      <button type="button" className="pcm-btn" onClick={() => setDeletingReply(null)}>
                        Cancel
                      </button>
                      <button
                        type="button"
                        className="pcm-btn pcm-btn--danger"
                        onClick={async () => {
                          setDeletingReply(null)
                          await onDelete(c.id)
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                )}
                {/* Who an @mention sent the comment to, as a Slack DM. */}
                {!!c.to?.length && <p className="pcm-msg__time pcm-msg__to">To {c.to.join(', ')}</p>}
                {!!missed[c.id]?.length && (
                  <p className="pcm-composer__error" role="status">
                    Couldn't find {missed[c.id].map((n) => `@${n}`).join(', ')} on Slack, so they weren't notified.
                  </p>
                )}
              </div>
            ))}
          </div>
          {(() => {
            const item = latestForComment(queue, open.id)
            const agent = agentState(item)
            return agent ? (
              <p className={`pcm-msg__time pcm-sent pcm-sent--${agent.tone}`} role="status">
                Claude: {agent.text}
                {item?.note && ` · ${item.note}`}
              </p>
            ) : null
          })()}
          <Composer
            placeholder="Reply"
            submitLabel="Reply"
            extraAction={
              canSendToClaude && (
                <>
                  <button
                    type="button"
                    className="pcm-icon-btn pcm-icon-btn--claude"
                    aria-label="Send to Claude Code"
                    data-tip="Send to Claude Code"
                    disabled={latestForComment(queue, open.id)?.state === 'sending'}
                    onClick={() => void sendToClaude(open, repliesOf(open.id), numberOf(open.id))}
                  >
                    <ClaudeIcon size={18} />
                  </button>
                </>
              )
            }
            onSubmit={async (text, author, website) => {
              // The same page picture as a new comment, pinned where this thread sits, so the
              // Slack reply shows what it is about. No pin on screen → no picture.
              const image = openAt ? await capturePage(openAt.x, openAt.y) : undefined
              await onAdd({ text, author, email: author, website, parentId: open.id, image })
            }}
          />
        </div>
      )}

      {showList && (
      <section className="pcm-panel" aria-label="Comments" style={listDrag.style}>
        <div className="pcm-panel__head pcm-drag" {...listDrag.handle}>
          <span className="pcm-panel__title">Comments</span>
          <label className="pcm-panel__toggle">
            <input type="checkbox" checked={showResolved} onChange={(e) => setShowResolved(e.target.checked)} />
            Show resolved
          </label>
          <button type="button" className="pcm-icon-btn" aria-label="Close comments" data-tip="Close" onClick={onCloseList}>
            {/* The side drawer close (RolePanel), inside the chrome icon button. */}
            <svg width={24} height={24} viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M17.25 17.25L6.75 6.75M17.25 6.75L6.75 17.25" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
        {error && <p className="pcm-panel__error">{error}</p>}
        {visibleRoots.length === 0 ? (
          <p className="pcm-panel__empty">{roots.length ? 'All comments are resolved.' : 'Give feedback, ask a question, or leave a note'}</p>
        ) : (
          <div className="pcm-list">
            {groups.map((g) => (
              <section key={g.route} className="pcm-group" aria-label={g.route}>
                <h3 className="pcm-group__title">{g.route === currentRoute ? 'This page' : g.route}</h3>
                <ul className="pcm-group__items">
                  {g.items.map((c) => {
                    const replies = repliesOf(c.id).length
                    const onThisPage = c.route === currentRoute
                    return (
                      <li key={c.id}>
                        <button
                          type="button"
                          className={`pcm-list__item${openId === c.id ? ' pcm-list__item--open' : ''}`}
                          onClick={() => void openThread(c)}
                        >
                          <span className={`pcm-list__num${c.resolved ? ' pcm-list__num--resolved' : ''}`}>{numberOf(c.id)}</span>
                          <span className="pcm-list__body">
                            <span className="pcm-list__meta">
                              {c.author} · {timeAgo(c.createdAt)}
                              {replies > 0 && ` · ${replies} ${replies === 1 ? 'reply' : 'replies'}`}
                            </span>
                            <span className="pcm-list__text">{c.text || `Suggested text: "${c.suggestion?.after}"`}</span>
                            {onThisPage &&
                              (() => {
                                const at = locate(c.anchor, c.suggestion?.after)
                                if (at?.outdated) return <span className="pcm-list__tag">Outdated</span>
                                return at ? null : (
                                  <span className="pcm-list__tag">{c.place ? `Not on screen · in ${c.place}` : 'Not on screen'}</span>
                                )
                              })()}
                          </span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </section>
            ))}
          </div>
        )}
        <p className="pcm-panel__hint">Click anything to comment · Esc to exit</p>
      </section>
      )}

      {picture?.full && picture.src && (
        <button type="button" className="pcm-lightbox" aria-label="Close the picture" onClick={() => setPicture({ ...picture, full: false })}>
          <img src={picture.src} alt="The page when the comment was posted" />
        </button>
      )}
    </div>,
    document.body,
  )
}

/* Claude's progress on a thread, for its pin dot and popover line. A finished "no change"
   or an undone change shows nothing on the pin. */
function agentState(item: QueueItem | undefined): { text: string; tone: 'waiting' | 'working' | 'attention' | 'done' | 'error' } | null {
  switch (item?.state) {
    case 'sending':
    case 'sent':
      return { text: 'Sent', tone: 'waiting' }
    case 'unheard':
      return { text: 'Queued. Run /inspect in Claude Code', tone: 'attention' }
    case 'working':
    case 'undoing':
      return { text: item.state === 'working' ? 'Working' : 'Undoing', tone: 'working' }
    case 'question':
      return { text: 'Needs you in chat', tone: 'attention' }
    case 'done':
      return { text: 'Done. Check it', tone: 'done' }
    case 'failed':
      return { text: 'Not sent', tone: 'error' }
    default:
      return null
  }
}

interface ComposerProps {
  placeholder: string
  submitLabel: string
  onSubmit: (text: string, author: string, website: string) => Promise<void>
  onCancel?: () => void
  /** Shows the submit as an arrow icon button; submitLabel becomes its accessible name. */
  submitIcon?: boolean
  /** A control placed before the submit button (Send to Claude Code beside Reply). */
  extraAction?: ReactNode
  /** New comments only: the people an @mention can send the comment to. */
  people?: MentionPerson[]
  /** The text may be empty (a comment that is only a suggestion). */
  allowEmpty?: boolean
}

/* The same rule the API uses to read @mentions (api/comments.ts, mentionsIn). */
const MENTION = /(?:^|\s)@([a-z0-9][a-z0-9._-]{0,60})/gi
/* The "@partial" being typed just before the cursor, if any. */
const PARTIAL = /(?:^|\s)@([a-z0-9._-]*)$/i

function Composer({ placeholder, submitLabel, submitIcon = false, extraAction, onSubmit, onCancel, people = [], allowEmpty = false }: ComposerProps) {
  const [author, setAuthor] = useState(readAuthor)
  const [text, setText] = useState('')
  const [website, setWebsite] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const needsName = !readAuthor()
  const textRef = useRef<HTMLTextAreaElement>(null)
  const menuId = useId()
  // @mention menu: the partial name at the cursor, the highlighted row, and whether
  // Escape closed it for this partial.
  const [partial, setPartial] = useState<string | null>(null)
  const [active, setActive] = useState(0)
  const [dismissed, setDismissed] = useState(false)

  const matches =
    partial === null
      ? []
      : people.filter((p) => {
          const q = partial.toLowerCase()
          return p.handle.startsWith(q) || p.name.toLowerCase().split(/\s+/).some((w) => w.startsWith(q))
        })
  const menuOpen = matches.length > 0 && !dismissed
  const activeRow = Math.min(active, matches.length - 1)

  // Who the comment will be sent to, read from the text the same way the API reads it.
  const handles = new Set([...text.matchAll(MENTION)].map((m) => m[1].toLowerCase().replace(/[._-]+$/, '')))
  const recipients = people.filter((p) => handles.has(p.handle))

  const readPartial = (value: string, caret: number) => {
    const next = people.length ? (value.slice(0, caret).match(PARTIAL)?.[1] ?? null) : null
    if (next !== partial) {
      setPartial(next)
      setActive(0)
      setDismissed(false)
    }
  }

  const pick = (person: MentionPerson) => {
    const el = textRef.current
    if (!el || partial === null) return
    const caret = el.selectionStart
    const start = caret - partial.length - 1 // the "@"
    const inserted = `@${person.handle} `
    setText(text.slice(0, start) + inserted + text.slice(caret))
    setPartial(null)
    // After React has written the new text, put the cursor after the mention.
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(start + inserted.length, start + inserted.length)
    })
  }

  const onMenuKey = (e: ReactKeyboardEvent<HTMLTextAreaElement>): boolean => {
    if (!menuOpen || e.metaKey || e.ctrlKey) return false
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((activeRow + (e.key === 'ArrowDown' ? 1 : matches.length - 1)) % matches.length)
      return true
    }
    if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault()
      pick(matches[activeRow])
      return true
    }
    if (e.key === 'Escape') {
      e.preventDefault()
      setDismissed(true)
      return true
    }
    return false
  }

  useEffect(() => {
    // The Suggest Text field takes the focus when it is open.
    if (!needsName && !document.activeElement?.closest('.pcm-suggest')) textRef.current?.focus()
  }, [needsName])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if ((!text.trim() && !allowEmpty) || !WORK_EMAIL.test(author.trim()) || busy) return
    setBusy(true)
    setErr(null)
    try {
      saveAuthor(author.trim())
      await onSubmit(text.trim(), author.trim(), website)
      setText('')
    } catch (e2) {
      setErr((e2 as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="pcm-composer" onSubmit={submit}>
      {needsName && (
        <input
          className="pcm-input"
          type="email"
          placeholder="Work email (@5mins.ai)"
          aria-label="Work email"
          value={author}
          maxLength={120}
          autoFocus
          onChange={(e) => setAuthor(e.target.value)}
        />
      )}
      {/* Honeypot: hidden from people, filled in by bots; the API drops anything in it. */}
      <input
        className="pcm-honeypot"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        name="website"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
      />
      <textarea
        ref={textRef}
        className="pcm-input pcm-textarea"
        placeholder={placeholder}
        aria-label={placeholder}
        value={text}
        maxLength={2000}
        rows={3}
        role={people.length ? 'combobox' : undefined}
        aria-autocomplete={people.length ? 'list' : undefined}
        aria-expanded={people.length ? menuOpen : undefined}
        aria-controls={menuOpen ? menuId : undefined}
        aria-activedescendant={menuOpen ? `${menuId}-${activeRow}` : undefined}
        onChange={(e) => {
          setText(e.target.value)
          readPartial(e.target.value, e.target.selectionStart)
        }}
        onSelect={(e) => readPartial(e.currentTarget.value, e.currentTarget.selectionStart)}
        onBlur={() => setPartial(null)}
        onKeyDown={(e) => {
          if (onMenuKey(e)) return
          if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) void submit(e)
        }}
      />
      {menuOpen && (
        <ul className="pcm-mention" id={menuId} role="listbox" aria-label="People">
          {matches.map((p, i) => (
            <li
              key={p.handle}
              id={`${menuId}-${i}`}
              role="option"
              aria-selected={i === activeRow}
              className={`pcm-mention__item${i === activeRow ? ' is-active' : ''}`}
              // Keep the text box focused, so the pick lands at the cursor.
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => setActive(i)}
              onClick={() => pick(p)}
            >
              <span className="pcm-mention__name">{p.name}</span>
              <span className="pcm-mention__handle">@{p.handle}</span>
            </li>
          ))}
        </ul>
      )}
      {recipients.length > 0 && (
        <p className="pcm-mention__to" role="status">
          Sends to {recipients.map((p) => p.name).join(', ')} on Slack
        </p>
      )}
      {err && <p className="pcm-composer__error">{err}</p>}
      <div className="pcm-composer__actions">
        {extraAction}
        {onCancel && (
          <button type="button" className="pcm-btn" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button
          type="submit"
          className={`pcm-btn pcm-btn--primary${submitIcon ? ' pcm-btn--send' : ''}`}
          disabled={busy || (!text.trim() && !allowEmpty) || !WORK_EMAIL.test(author.trim())}
          aria-label={submitIcon ? (busy ? 'Posting' : submitLabel) : undefined}
          title={submitIcon ? submitLabel : undefined}
        >
          {submitIcon ? <ArrowUp size={16} color="currentColor" variant="Linear" /> : busy ? 'Posting…' : submitLabel}
        </button>
      </div>
    </form>
  )
}

export default CommentLayer
