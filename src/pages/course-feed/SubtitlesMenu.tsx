import { useEffect, useRef, useState } from 'react'
import { ArrowLeft2, ArrowRight2, Flag, Like1, PlayAdd } from 'iconsax-react'
import SubtitlesIcon from '@/components/icons/SubtitlesIcon'
import SpeedIcon from '@/components/icons/SpeedIcon'
import Radio from '@/components/Radio/Radio'
import Tooltip from '@/components/Tooltip/Tooltip'
import { MoreIcon } from '@/pages/for-you/components/LessonFeed'
import type { ContentLanguage } from '@/data/contentLanguage'

/** No subtitles on this lesson. */
export const SUBTITLES_OFF = 'off'

interface SubtitlesMenuProps {
  /** English and the tenant's subtitle languages. */
  languages: ContentLanguage[]
  /** A language code, or SUBTITLES_OFF. */
  value: string
  onChange: (value: string) => void
  /** Playback speed, 1 is normal. */
  speed: number
  onSpeedChange: (speed: number) => void
  liked: boolean
  onLikeChange: (liked: boolean) => void
}

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2]
const speedLabel = (s: number) => `${s}x`

/* DES-383 (D14): the lesson player's three-dot button opens this menu, as in production.
   It shows "Subtitles" with the current value; that item opens the list. A change here
   is for this lesson only (D16): it never changes the Content Language setting.
   The menu has the production items: Subtitles, Playback speed, Like, Add to Course and
   Flag. Add to Course and Flag are not built yet, so they are shown inert (.ui-disabled).
   Built to listbox.md. Prefix: cf-subs */
function SubtitlesMenu({ languages, value, onChange, speed, onSpeedChange, liked, onLikeChange }: SubtitlesMenuProps) {
  const [open, setOpen] = useState(false)
  const [view, setView] = useState<'root' | 'list' | 'speed'>('root')
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  const close = (refocus = false) => {
    setOpen(false)
    setView('root')
    if (refocus) triggerRef.current?.focus()
  }

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) close()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      // Escape goes back one level first, then closes.
      if (view !== 'root') setView('root')
      else close(true)
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, view])

  // Keyboard users land in the menu when it opens or changes level.
  useEffect(() => {
    if (!open) return
    const target =
      menuRef.current?.querySelector<HTMLElement>('[aria-checked="true"]') ??
      menuRef.current?.querySelector<HTMLElement>('button:not(:disabled)')
    target?.focus()
  }, [open, view])

  // Up and down arrows move between the items.
  const onMenuKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    e.preventDefault()
    const items = [...(menuRef.current?.querySelectorAll<HTMLElement>('button:not(:disabled)') ?? [])]
    const at = items.indexOf(document.activeElement as HTMLElement)
    const next = (at + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length
    items[next]?.focus()
  }

  const options = [{ code: SUBTITLES_OFF, native: 'Off', english: 'Off' }, ...languages]
  const current = options.find((o) => o.code === value) ?? options[0]

  return (
    <div className="cf-subs" ref={rootRef}>
      <Tooltip text="More" position="Left" icon={false} disabled={open}>
        <button
          ref={triggerRef}
          type="button"
          className="lf-icon-btn"
          aria-label="More"
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={() => (open ? close() : setOpen(true))}
        >
          <MoreIcon />
        </button>
      </Tooltip>
      {open && (
        <div
          ref={menuRef}
          className="cf-subs__menu"
          role="menu"
          aria-label={view === 'list' ? 'Subtitles' : view === 'speed' ? 'Playback speed' : 'More'}
          onKeyDown={onMenuKeyDown}
        >
          {view === 'root' ? (
            <>
              <button type="button" role="menuitem" className="cf-subs__item" aria-haspopup="menu" onClick={() => setView('list')}>
                <SubtitlesIcon size={24} color="var(--text-primary)" />
                <span className="cf-subs__label">Subtitles</span>
                <span className="cf-subs__value" lang={current.code === SUBTITLES_OFF ? undefined : current.code}>
                  {current.native}
                </span>
                <ArrowRight2 size={16} color="var(--text-secondary)" variant="Linear" />
              </button>
              <button type="button" role="menuitem" className="cf-subs__item" aria-haspopup="menu" onClick={() => setView('speed')}>
                <SpeedIcon size={24} color="var(--text-primary)" />
                <span className="cf-subs__label">Playback speed</span>
                <span className="cf-subs__value">{speedLabel(speed)}</span>
                <ArrowRight2 size={16} color="var(--text-secondary)" variant="Linear" />
              </button>
              <button
                type="button"
                role="menuitemcheckbox"
                aria-checked={liked}
                className="cf-subs__item"
                onClick={() => {
                  onLikeChange(!liked)
                  close(true)
                }}
              >
                <Like1 size={24} color="var(--text-primary)" variant={liked ? 'Bold' : 'Linear'} />
                <span className="cf-subs__label">Like</span>
              </button>
              <button type="button" role="menuitem" className="cf-subs__item ui-disabled" disabled aria-haspopup="menu">
                <PlayAdd size={24} color="var(--text-primary)" variant="Linear" />
                <span className="cf-subs__label">Add to Course</span>
                <ArrowRight2 size={16} color="var(--text-secondary)" variant="Linear" />
              </button>
              <button type="button" role="menuitem" className="cf-subs__item ui-disabled" disabled aria-haspopup="menu">
                <Flag size={24} color="var(--text-primary)" variant="Linear" />
                <span className="cf-subs__label">Flag</span>
                <ArrowRight2 size={16} color="var(--text-secondary)" variant="Linear" />
              </button>
            </>
          ) : view === 'speed' ? (
            <>
              <button type="button" role="menuitem" className="cf-subs__item cf-subs__item--back" onClick={() => setView('root')}>
                <ArrowLeft2 size={16} color="var(--text-primary)" variant="Linear" />
                <span className="cf-subs__label">Playback speed</span>
              </button>
              <div className="cf-subs__divider" role="separator" />
              {SPEEDS.map((sp) => (
                <button
                  key={sp}
                  type="button"
                  role="menuitemradio"
                  aria-checked={speed === sp}
                  className="cf-subs__item"
                  onClick={() => {
                    onSpeedChange(sp)
                    close(true)
                  }}
                >
                  <Radio checked={speed === sp} readOnly tabIndex={-1} aria-hidden="true" className="cf-subs__radio" />
                  <span className="cf-subs__label">{sp === 1 ? 'Normal' : speedLabel(sp)}</span>
                </button>
              ))}
            </>
          ) : (
            <>
              <button type="button" role="menuitem" className="cf-subs__item cf-subs__item--back" onClick={() => setView('root')}>
                <ArrowLeft2 size={16} color="var(--text-primary)" variant="Linear" />
                <span className="cf-subs__label">Subtitles</span>
              </button>
              <div className="cf-subs__divider" role="separator" />
              {options.map((o) => (
                <button
                  key={o.code}
                  type="button"
                  role="menuitemradio"
                  aria-checked={value === o.code}
                  className="cf-subs__item"
                  onClick={() => {
                    onChange(o.code)
                    close(true)
                  }}
                >
                  {/* The row is the control; the radio only shows the state. */}
                  <Radio checked={value === o.code} readOnly tabIndex={-1} aria-hidden="true" className="cf-subs__radio" />
                  <span className="cf-subs__label">
                    <span lang={o.code === SUBTITLES_OFF ? undefined : o.code}>{o.native}</span>
                    {/* The English name on the same line, as in the preview language menu. */}
                    {o.code !== SUBTITLES_OFF && (
                      <span className="cf-subs__desc">{o.code === 'en' ? 'Original' : o.english}</span>
                    )}
                  </span>
                </button>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  )
}

export default SubtitlesMenu
