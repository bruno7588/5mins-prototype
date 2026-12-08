import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Calendar, Danger } from 'iconsax-react'
import MiniCalendar from '@/pages/programs/components/CourseOutline/MiniCalendar'
import './DatePickerField.css'

const GAP = 6
const EDGE = 8

interface DatePickerFieldProps {
  /** ISO yyyy-mm-dd, or '' when empty. */
  value: string
  onChange: (iso: string) => void
  placeholder?: string
  className?: string
  ariaLabel?: string
  /** ISO yyyy-mm-dd. Later days are disabled in the grid. */
  maxDate?: string
  /** ISO yyyy-mm-dd. Earlier days are disabled in the grid. */
  minDate?: string
  /** Shows the DS Error state (calendar.md): error border, warning icon before
      the calendar icon, and this text as the helper line below the field. */
  error?: string
  /** Outlined-input Disabled look (input.md): muted value and icon, not clickable. */
  disabled?: boolean
}

const formatDisplay = (iso: string) => {
  if (!iso) return ''
  const [y, m, d] = iso.split('-')
  return `${d}/${m}/${y}`
}

const toISO = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

const todayISO = () => toISO(new Date())

const parseISO = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, (m || 1) - 1, d || 1)
}

/* The first cell of MiniCalendar's grid for a month: the Monday on or before the 1st. */
const gridStart = (y: number, m: number) => new Date(y, m, 1 - ((new Date(y, m, 1).getDay() + 6) % 7))

const DAY_MS = 86400000

/**
 * Date field + DS month-grid popover (MiniCalendar). Replaces the native
 * <input type="date"> browser picker so date entry matches the design system.
 */
function DatePickerField({
  value,
  onChange,
  placeholder = 'dd/mm/yyyy',
  className = '',
  ariaLabel = 'Choose a date',
  maxDate,
  minDate,
  error,
  disabled = false,
}: DatePickerFieldProps) {
  const helperId = useId()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const popRef = useRef<HTMLDivElement>(null)
  const [rect, setRect] = useState<DOMRect | null>(null)
  const [size, setSize] = useState<{ w: number; h: number } | null>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  /* Keyboard support (WAI-ARIA date picker dialog). MiniCalendar owns the month on
     show, so this field keeps its own copy (`view`), changes it only through the
     calendar's own month buttons, and finds a day's button by its grid position. */
  const [view, setView] = useState({ y: 0, m: 0 })
  /* The day that takes part in the Tab order and gets focus. */
  const [focusISO, setFocusISO] = useState('')
  /* Move focus to `focusISO` after the next render (keyboard open or month change). */
  const moveFocus = useRef(false)
  /* A month button pressed by the keyboard code, which sets the day itself. */
  const navByKey = useRef(false)

  const clamp = (iso: string) => (minDate && iso < minDate ? minDate : maxDate && iso > maxDate ? maxDate : iso)

  const openPicker = (fromKeyboard: boolean) => {
    const start = parseISO(value || todayISO())
    setView({ y: start.getFullYear(), m: start.getMonth() })
    setFocusISO(toISO(start))
    moveFocus.current = fromKeyboard
    setOpen(true)
  }

  const closePicker = () => {
    setOpen(false)
    triggerRef.current?.focus()
  }

  const dayButtons = () => Array.from(popRef.current?.querySelectorAll<HTMLButtonElement>('.mc__day') ?? [])

  /* Give `focusISO` the single Tab stop in the grid, and focus it when asked. If
     it is disabled, the first enabled day of the month stands in. */
  useEffect(() => {
    if (!open || !size) return
    const days = dayButtons()
    const index = Math.round((parseISO(focusISO).getTime() - gridStart(view.y, view.m).getTime()) / DAY_MS)
    let target: HTMLButtonElement | undefined = days[index]
    if (!target || target.disabled)
      target = days.find((b) => !b.disabled && !b.classList.contains('mc__day--muted')) ?? days.find((b) => !b.disabled)
    days.forEach((b) => (b.tabIndex = b === target ? 0 : -1))
    if (moveFocus.current) {
      moveFocus.current = false
      target?.focus()
    }
  }, [open, size, view, focusISO])

  /* Track the month the calendar shows: its month buttons are the only way it changes. */
  const onPopClickCapture = (e: React.MouseEvent) => {
    const nav = (e.target as Element).closest<HTMLButtonElement>('.mc__nav-btn')
    if (!nav || nav.disabled) return
    const delta = nav === popRef.current?.querySelector('.mc__nav-btn') ? -1 : 1
    const next = new Date(view.y, view.m + delta, 1)
    setView({ y: next.getFullYear(), m: next.getMonth() })
    if (navByKey.current) {
      navByKey.current = false
      return
    }
    /* A pointer or Tab user changed month: the Tab stop follows to the same day. */
    const day = Math.min(parseISO(focusISO).getDate(), new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate())
    setFocusISO(clamp(toISO(new Date(next.getFullYear(), next.getMonth(), day))))
  }

  const onPopKeyDown = (e: React.KeyboardEvent) => {
    const pop = popRef.current
    if (!pop) return
    if (e.key === 'Tab') {
      // Modal dialog: Tab cycles through the month buttons and the day Tab stop.
      const stops = Array.from(pop.querySelectorAll<HTMLButtonElement>('button')).filter((b) => !b.disabled && b.tabIndex >= 0)
      if (stops.length === 0) return
      e.preventDefault()
      const i = stops.indexOf(document.activeElement as HTMLButtonElement)
      stops[(i + (e.shiftKey ? -1 : 1) + stops.length) % stops.length].focus()
      return
    }
    const days = dayButtons()
    const index = days.indexOf(e.target as HTMLButtonElement)
    if (index < 0) return
    const cur = new Date(gridStart(view.y, view.m).getTime() + index * DAY_MS + DAY_MS / 2)
    const at = (days: number) => new Date(cur.getFullYear(), cur.getMonth(), cur.getDate() + days)
    const inMonth = (months: number) => {
      const last = new Date(cur.getFullYear(), cur.getMonth() + months + 1, 0).getDate()
      return new Date(cur.getFullYear(), cur.getMonth() + months, Math.min(cur.getDate(), last))
    }
    const weekday = (cur.getDay() + 6) % 7
    const targets: Record<string, () => Date> = {
      ArrowLeft: () => at(-1),
      ArrowRight: () => at(1),
      ArrowUp: () => at(-7),
      ArrowDown: () => at(7),
      Home: () => at(-weekday),
      End: () => at(6 - weekday),
      PageUp: () => inMonth(-1),
      PageDown: () => inMonth(1),
    }
    if (!targets[e.key]) return
    e.preventDefault()
    // Disabled days are never reached: a move past minDate or maxDate stops there.
    const iso = clamp(toISO(targets[e.key]()))
    if (iso === toISO(cur)) return
    const next = parseISO(iso)
    const delta = next.getFullYear() * 12 + next.getMonth() - (view.y * 12 + view.m)
    if (delta === 0) {
      setFocusISO(iso)
      const target = days[Math.round((next.getTime() - gridStart(view.y, view.m).getTime()) / DAY_MS)]
      days.forEach((b) => (b.tabIndex = b === target ? 0 : -1))
      target?.focus()
      return
    }
    if (Math.abs(delta) !== 1) return
    const nav = pop.querySelectorAll<HTMLButtonElement>('.mc__nav-btn')[delta < 0 ? 0 : 1]
    if (!nav || nav.disabled) return
    navByKey.current = true
    nav.click()
    setFocusISO(iso)
    moveFocus.current = true
  }

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node
      // The popover is portalled out, so it isn't inside `ref` — check it too,
      // otherwise every click on a day would close the picker before it lands.
      const inField = ref.current?.contains(t)
      const inPopover = popRef.current?.contains(t)
      if (!inField && !inPopover) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      // Close the calendar only, not the modal, drawer or wizard it sits in.
      e.stopPropagation()
      closePicker()
    }
    // Capture phase: a host that stops mousedown from bubbling (a modal panel
    // guarding its scrim) would otherwise hide every click inside it from us.
    document.addEventListener('mousedown', onDown, true)
    document.addEventListener('keydown', onKey, true)
    return () => {
      document.removeEventListener('mousedown', onDown, true)
      document.removeEventListener('keydown', onKey, true)
    }
  }, [open])

  // Anchor to the field's viewport rect, and keep it glued while open.
  useLayoutEffect(() => {
    if (!open) {
      setSize(null)
      return
    }
    const measure = () => {
      if (ref.current) setRect(ref.current.getBoundingClientRect())
    }
    measure()
    window.addEventListener('scroll', measure, true)
    window.addEventListener('resize', measure)
    return () => {
      window.removeEventListener('scroll', measure, true)
      window.removeEventListener('resize', measure)
    }
  }, [open])

  // Measure the popover so it can flip above the field when it would spill.
  useLayoutEffect(() => {
    if (!open || !popRef.current) return
    const { offsetWidth: w, offsetHeight: h } = popRef.current
    setSize((prev) => (prev?.w === w && prev?.h === h ? prev : { w, h }))
  }, [open, rect])

  const display = formatDisplay(value)

  const placement = (): React.CSSProperties => {
    if (!rect) return {}
    if (!size) return { top: rect.bottom + GAP, left: rect.left, visibility: 'hidden' }
    const room = window.innerHeight - rect.bottom - GAP
    const flip = room < size.h && rect.top - GAP - size.h > 0
    const top = flip ? rect.top - GAP - size.h : rect.bottom + GAP
    return {
      // Clamp both axes: on a viewport too short for either side, overlapping
      // the field beats rendering the grid off-screen where it can't be used.
      top: Math.max(EDGE, Math.min(top, window.innerHeight - size.h - EDGE)),
      left: Math.max(EDGE, Math.min(rect.left, window.innerWidth - size.w - EDGE)),
    }
  }

  return (
    <div className={`dpf ${className}`.trim()} ref={ref}>
      <button
        ref={triggerRef}
        type="button"
        className={`dpf-field${open ? ' dpf-field--active' : ''}${error ? ' dpf-field--error' : ''}`}
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={ariaLabel}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? helperId : undefined}
        /* `detail` is 0 for a click made by Enter or Space: only then does focus
           move into the grid, so a mouse user sees the picker open as before. */
        onClick={(e) => (open ? setOpen(false) : openPicker(e.detail === 0))}
        onKeyDown={(e) => {
          if (!open || e.key !== 'ArrowDown') return
          // Opened with the mouse: ArrowDown takes focus into the grid.
          e.preventDefault()
          dayButtons()
            .find((b) => b.tabIndex === 0)
            ?.focus()
        }}
      >
        <span className={`dpf-value${display ? '' : ' dpf-value--placeholder'}`}>{display || placeholder}</span>
        <span className="dpf-icons">
          {error && <Danger size={20} color="var(--text-error)" variant="Linear" />}
          <Calendar size={20} color={disabled ? 'var(--text-disabled)' : 'var(--text-primary)'} variant="Linear" />
        </span>
      </button>
      {error && (
        <span id={helperId} className="dpf-helper dpf-helper--error">
          {error}
        </span>
      )}
      {open && rect &&
        createPortal(
          <div
            ref={popRef}
            className="dpf-popover"
            style={placement()}
            onKeyDown={onPopKeyDown}
            onClickCapture={onPopClickCapture}
          >
            <MiniCalendar
              value={value || todayISO()}
              maxDate={maxDate}
              minDate={minDate}
              onSelect={(iso) => {
                onChange(iso)
                // Back to the field, for a pick by mouse or keyboard alike.
                closePicker()
              }}
            />
          </div>,
          document.body,
        )}
    </div>
  )
}

export default DatePickerField
