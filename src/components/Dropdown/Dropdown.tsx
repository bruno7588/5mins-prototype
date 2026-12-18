import { type ReactNode, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ArrowDown2, Danger } from 'iconsax-react'
import Button from '../Button/Button'
import Checkbox from '../Checkbox/Checkbox'
import Radio from '../Radio/Radio'
import Search from '../Search/Search'
import Tooltip from '../Tooltip/Tooltip'
import './Dropdown.css'

export interface DropdownOption {
  value: string
  label: string
  description?: string
  disabled?: boolean
  /** Short note after the label in the error colour, in the menu row and the trigger, e.g. "(archived)". */
  suffix?: string
  /** Leading icon (listbox.md icon-left slot); the trigger shows the picked one. */
  icon?: ReactNode
  /** Leading 72x44 image in the menu row only (course pickers, as the Automations
      course search); the trigger stays text. */
  thumbnail?: string
  /** Trailing icon button (listbox.md icon-right slot), e.g. delete this option. Clicking
      it runs the action without picking the option. Single-select rows only. */
  action?: { icon: ReactNode; label: string; onClick: () => void }
}

type Size = 'sm' | 'md' | 'lg'

export interface DropdownProps {
  options: DropdownOption[]
  value?: string
  placeholder?: string
  label?: string
  /** Accessible name when there is no visible label. */
  ariaLabel?: string
  labelPlacement?: 'top' | 'start'
  /** Text, or text with an inline link button. */
  helperText?: ReactNode
  error?: string
  iconLeft?: ReactNode
  readOnly?: boolean
  /** The trigger is as wide as its longest option, so it does not resize when the
      value changes (e.g. a month picker sized to "September"). Set the field width to auto. */
  fitOptions?: boolean
  size?: Size
  onChange?: (value: string) => void
  /** Options carry a checkbox and the menu stays open across picks. */
  multiple?: boolean
  /** Chosen values in `multiple` mode; `value`/`onChange` are ignored there. */
  values?: string[]
  onChangeValues?: (values: string[]) => void
  /** `multiple` only: a first row that stands for "no filter", drawn as a selected
      list item (no checkbox). Selected while nothing is picked; picking it clears the rest. */
  allLabel?: string
  /** `multiple` only: read the selection back in the trigger, the option's label for
      one pick and "<summaryLabel>: N" for several. Without it the trigger keeps its
      placeholder (callers that show chips beneath the field rely on that). */
  summaryLabel?: string
  className?: string
  /** Class for the menu. It is portalled to <body>, so descendant selectors
      written against an ancestor of the field will not reach it. */
  menuClassName?: string
  /** Which edge the menu lines up with (default 'start' = the trigger's left). */
  menuAlign?: 'start' | 'end'
  /** Pins the listbox search item at the top of the menu; it filters options by label. */
  searchable?: boolean
  searchPlaceholder?: string
  /** Single-select rows carry the listbox radio item instead of the amber fill. */
  radio?: boolean
  /** Fixed trigger text that replaces the selection read-back, e.g. "Change program"
      when the pick is already shown elsewhere. The menu still marks the selection. */
  triggerText?: string
  /** `searchable` only: the text shown when the search matches nothing (default "No results"). */
  emptyText?: (query: string) => string
  /** One link pinned under the options after a divider, e.g. "Not on the list" (proposed,
      Revolut-style). Closes the menu and gets the current search text. */
  /** One short line at the top of the menu, above the options and a divider, that says
      what the choice changes. The listbox is described by it. */
  menuNote?: string
  footerLink?: { label: string; onClick: (query: string) => void; /** Leading icon: renders a primary Text button instead of a link. */ icon?: ReactNode }
}

function Dropdown({
  options,
  value,
  placeholder = 'Select',
  label,
  ariaLabel,
  labelPlacement = 'top',
  helperText,
  error,
  iconLeft,
  readOnly = false,
  fitOptions = false,
  size = 'md',
  onChange,
  multiple = false,
  values,
  onChangeValues,
  allLabel,
  summaryLabel,
  className = '',
  menuClassName = '',
  menuNote,
  menuAlign = 'start',
  searchable = false,
  searchPlaceholder = 'Search',
  radio = false,
  triggerText,
  emptyText,
  footerLink,
}: DropdownProps) {
  const [isActive, setIsActive] = useState(false)
  const [query, setQuery] = useState('')
  const ref = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLUListElement>(null)
  const [rect, setRect] = useState<DOMRect | null>(null)
  const [menuSize, setMenuSize] = useState<{ w: number; h: number } | null>(null)
  /* A searchable menu keeps the width it opened at, so filtering never makes it jump. */
  const openWidth = useRef<number | null>(null)
  const baseId = useId()
  const labelId = `${baseId}-label`
  const valueId = `${baseId}-value`
  const listId = `${baseId}-list`
  /* Keyboard position in the open list (index into `navItems`); -1 until the
     keyboard is used, so a mouse user never sees it. A searchable list keeps focus
     in its search field and shows this row through aria-activedescendant; any
     other list moves focus to the row itself. */
  const [activeIndex, setActiveIndex] = useState(-1)
  const navRef = useRef<{ id: string; select: () => void }[]>([])

  const close = () => {
    setIsActive(false)
    setActiveIndex(-1)
    triggerRef.current?.focus()
  }

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      const t = e.target as Node
      // The menu is portalled out of `ref`, so it needs its own containment check.
      if (ref.current && !ref.current.contains(t) && !menuRef.current?.contains(t)) setIsActive(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  // Anchor to the trigger's viewport rect and keep it glued while open.
  useLayoutEffect(() => {
    if (!isActive) {
      setMenuSize(null)
      setActiveIndex(-1)
      setQuery('')
      openWidth.current = null
      return
    }
    const measure = () => {
      if (triggerRef.current) setRect(triggerRef.current.getBoundingClientRect())
    }
    measure()
    window.addEventListener('scroll', measure, true)
    window.addEventListener('resize', measure)
    return () => {
      window.removeEventListener('scroll', measure, true)
      window.removeEventListener('resize', measure)
    }
  }, [isActive])

  useLayoutEffect(() => {
    if (!isActive || !menuRef.current) return
    const { offsetWidth: w, offsetHeight: h } = menuRef.current
    if (searchable && openWidth.current === null) openWidth.current = w
    setMenuSize((prev) => (prev?.w === w && prev?.h === h ? prev : { w, h }))
  }, [isActive, rect, options.length, query])

  const menuStyle = (): React.CSSProperties => {
    if (!rect) return {}
    if (searchable && openWidth.current !== null) return { ...menuStyleFor(rect), width: openWidth.current }
    return menuStyleFor(rect)
  }

  const menuStyleFor = (rect: DOMRect): React.CSSProperties => {
    // min-width: 100% would resolve against the viewport once fixed, so the
    // trigger's width has to be passed through explicitly.
    if (!menuSize) return { minWidth: rect.width, top: rect.bottom + 4, left: rect.left, visibility: 'hidden' }
    const wantLeft = menuAlign === 'end' ? rect.right - menuSize.w : rect.left
    const flip = window.innerHeight - rect.bottom - 4 < menuSize.h && rect.top - 4 - menuSize.h > 0
    const wantTop = flip ? rect.top - 4 - menuSize.h : rect.bottom + 4
    return {
      minWidth: rect.width,
      left: Math.max(8, Math.min(wantLeft, window.innerWidth - menuSize.w - 8)),
      top: Math.max(8, Math.min(wantTop, window.innerHeight - menuSize.h - 8)),
    }
  }

  const q = query.trim().toLowerCase()
  const visibleOptions = q ? options.filter((o) => o.label.toLowerCase().includes(q)) : options

  const picked = values ?? []
  const isPicked = (v: string) => picked.includes(v)
  const toggle = (v: string) =>
    onChangeValues?.(isPicked(v) ? picked.filter((x) => x !== v) : [...picked, v])

  const selected = options.find((o) => o.value === value)
  /* Multi keeps its placeholder unless `summaryLabel` asks for the selection to be
     read back: callers that show chips beneath the field would otherwise say the
     same thing twice and grow the control past the row. */
  const pickedOptions = options.filter((o) => picked.includes(o.value))
  /* With an "all" row, an empty pick is a real choice (every item), so the trigger
     reads it back filled rather than as a placeholder. */
  const allChosen = multiple && !!allLabel && pickedOptions.length === 0
  const multiLabel =
    allChosen
      ? allLabel
      : !summaryLabel || pickedOptions.length === 0
      ? placeholder
      : pickedOptions.length === 1
        ? pickedOptions[0].label
        : `${summaryLabel}: ${pickedOptions.length}`
  const triggerLabel = triggerText ?? (multiple ? multiLabel : (selected?.label ?? placeholder))
  const showsPlaceholder = triggerText
    ? false
    : multiple
      ? !allChosen && (!summaryLabel || pickedOptions.length === 0)
      : !selected

  /* The rows the arrow keys move through, in screen order; disabled rows are skipped. */
  const pickOne = (v: string) => {
    onChange?.(v)
    close()
  }
  const navItems: { id: string; value?: string; select: () => void }[] = [
    ...(multiple && allLabel ? [{ id: `${baseId}-all`, select: () => onChangeValues?.([]) }] : []),
    ...visibleOptions.flatMap((opt, i) =>
      opt.disabled
        ? []
        : [{ id: `${baseId}-o${i}`, value: opt.value, select: () => (multiple ? toggle(opt.value) : pickOne(opt.value)) }],
    ),
  ]
  navRef.current = navItems
  const activeId = activeIndex >= 0 ? navItems[activeIndex]?.id : undefined

  /* WAI-ARIA listbox: the keyboard opens the list on the selected row (else the first). */
  const openWithKeyboard = () => {
    const current = multiple ? (allChosen ? undefined : picked[0]) : value
    setActiveIndex(Math.max(0, navItems.findIndex((item) => item.value !== undefined && item.value === current)))
    setIsActive(true)
  }

  // A new search starts the keyboard position again at the first match.
  useEffect(() => {
    setActiveIndex((i) => (i >= 0 ? 0 : i))
  }, [query])

  /* Move focus (or, in a searchable list, the highlight) to the keyboard position
     once the menu is on screen; it renders hidden until it is measured. */
  useEffect(() => {
    if (!isActive || !menuSize || activeIndex < 0) return
    const id = navRef.current[activeIndex]?.id
    const row = id ? document.getElementById(id) : null
    if (searchable) {
      const input = menuRef.current?.querySelector('input')
      if (!input) return
      if (document.activeElement !== input) input.focus()
      input.setAttribute('aria-controls', listId)
      if (id) input.setAttribute('aria-activedescendant', id)
      else input.removeAttribute('aria-activedescendant')
      row?.scrollIntoView({ block: 'nearest' })
    } else {
      row?.focus()
    }
  }, [isActive, menuSize, activeIndex, query, searchable, listId])

  // Escape closes the list only, not the modal or drawer it sits in.
  useEffect(() => {
    if (!isActive) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      close()
    }
    document.addEventListener('keydown', onKey, true)
    return () => document.removeEventListener('keydown', onKey, true)
  }, [isActive])

  const onTriggerKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (readOnly || !['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) return
    e.preventDefault()
    openWithKeyboard()
  }

  const onMenuKeyDown = (e: React.KeyboardEvent<HTMLUListElement>) => {
    const inSearch = (e.target as HTMLElement).tagName === 'INPUT'
    const last = navItems.length - 1
    if (e.key === 'Tab') {
      /* Tab moves on to the footer link or a row's action button; past the last of
         them it closes the list. Focus goes back to the trigger first, so the browser
         then moves on from there (Shift+Tab stops on the trigger). */
      const menu = menuRef.current
      const here = document.activeElement
      if (!menu || !here) return
      const stops = Array.from(menu.querySelectorAll<HTMLElement>('button, input, [tabindex]')).filter(
        (el) => el.tabIndex >= 0 && !(el as HTMLButtonElement).disabled,
      )
      const more = e.shiftKey
        ? stops.some((el) => el.compareDocumentPosition(here) & Node.DOCUMENT_POSITION_FOLLOWING)
        : stops.some((el) => here.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING)
      if (more) return
      if (e.shiftKey) e.preventDefault()
      close()
      return
    }
    let next: number
    if (e.key === 'ArrowDown') next = Math.min(last, activeIndex + 1)
    else if (e.key === 'ArrowUp') next = Math.max(0, activeIndex - 1)
    else if (e.key === 'Home' && !inSearch) next = 0
    else if (e.key === 'End' && !inSearch) next = last
    else if (e.key === 'Enter' && inSearch && activeId) {
      e.preventDefault()
      navItems[activeIndex].select()
      return
    } else return
    e.preventDefault()
    e.stopPropagation()
    if (last < 0) return
    /* Set it even when it does not change, so focus comes back to the row after
       a Tab to the footer link. */
    if (next === activeIndex)
      (searchable ? menuRef.current?.querySelector('input') : document.getElementById(navItems[next].id))?.focus()
    setActiveIndex(next)
  }

  return (
    <div
      ref={ref}
      className={[
        'dropdown-field',
        `dropdown-${size}`,
        labelPlacement === 'start' && 'label-start',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {label && (
        <label id={labelId} className={`dropdown-label${readOnly ? ' is-disabled' : error ? ' is-error' : ''}`}>{label}</label>
      )}

      <button
        ref={triggerRef}
        type="button"
        className={['dropdown-trigger', isActive && 'is-active', error && 'has-error']
          .filter(Boolean)
          .join(' ')}
        aria-haspopup="listbox"
        aria-expanded={isActive}
        aria-controls={isActive ? listId : undefined}
        /* Named by the visible label, then the value it shows. */
        aria-labelledby={label ? `${labelId} ${valueId}` : undefined}
        aria-label={label ? undefined : ariaLabel}
        aria-multiselectable={multiple || undefined}
        aria-disabled={readOnly}
        disabled={readOnly}
        onClick={() => !readOnly && setIsActive((o) => !o)}
        onKeyDown={onTriggerKeyDown}
        /* Space clicks a button on key-up; the key-down above already opened the list. */
        onKeyUp={(e) => e.key === ' ' && e.preventDefault()}
      >
        {(iconLeft || (!multiple && !triggerText && selected?.icon)) && (
          <span className="dropdown-trigger-leading">{iconLeft ?? selected?.icon}</span>
        )}
        <span id={valueId} className={`dropdown-trigger-text${showsPlaceholder ? ' dropdown-trigger-text--placeholder' : ''}${fitOptions ? ' dropdown-trigger-text--fit' : ''}`}>{fitOptions ? <span>{triggerLabel}</span> : triggerLabel}{!multiple && !triggerText && selected?.suffix && <span className="dropdown-option__suffix"> {selected.suffix}</span>}{fitOptions && options.map((o) => <span key={o.value} className="dropdown-trigger-sizer" aria-hidden="true">{o.label}</span>)}</span>
        {error && (
          <Danger size={size === 'sm' ? 16 : 20} color="var(--text-error)" variant="Bold" className="dropdown-error-icon" aria-hidden="true" />
        )}
        <ArrowDown2
          size={size === 'sm' ? 16 : 20}
          color="currentColor"
          variant="Linear"
          className="dropdown-chevron"
        />
      </button>

      {isActive && rect && createPortal(
        <ul
          ref={menuRef}
          id={listId}
          className={`dropdown-menu ${menuClassName}`.trim()}
          role="listbox"
          aria-labelledby={label ? labelId : undefined}
          aria-multiselectable={multiple || undefined}
          aria-describedby={menuNote ? `${baseId}-note` : undefined}
          style={menuStyle()}
          onKeyDown={onMenuKeyDown}
        >
          {menuNote && (
            <li id={`${baseId}-note`} role="presentation" className="dropdown-menu__note">
              {menuNote}
            </li>
          )}
          {multiple && allLabel && (
            <li>
              <div
                id={`${baseId}-all`}
                role="option"
                aria-selected={picked.length === 0}
                tabIndex={-1}
                className={`dropdown-option dropdown-option--all${picked.length === 0 ? ' is-selected' : ''}${activeId === `${baseId}-all` && searchable ? ' is-highlighted' : ''}`}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => onChangeValues?.([])}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    onChangeValues?.([])
                  }
                }}
              >
                <span className="dropdown-option__text">
                  <span className="dropdown-option__label">{allLabel}</span>
                </span>
              </div>
            </li>
          )}
          {searchable && (
            <li className="dropdown-search">
              <Search
                value={query}
                placeholder={searchPlaceholder}
                onChange={setQuery}
                ariaLabel={searchPlaceholder}
                elevated
              />
            </li>
          )}
          {searchable && visibleOptions.length === 0 && (
            <li className="dropdown-empty">{emptyText ? emptyText(query.trim()) : 'No results'}</li>
          )}
          {visibleOptions.map((opt, i) => {
            const optionId = `${baseId}-o${i}`
            const isSelected = multiple ? isPicked(opt.value) : opt.value === value
            const optionClass = [
              'dropdown-option',
              isSelected && 'is-selected',
              opt.disabled && 'is-disabled',
              searchable && activeId === optionId && 'is-highlighted',
            ]
              .filter(Boolean)
              .join(' ')
            const text = (
              <>
              {opt.thumbnail && <img className="dropdown-option__thumb" src={opt.thumbnail} alt="" />}
              {opt.icon && <span className="dropdown-option__icon">{opt.icon}</span>}
              <span className={`dropdown-option__text${opt.description ? ' is-rich' : ''}`}>
                <span className="dropdown-option__label">{opt.label}{opt.suffix && <span className="dropdown-option__suffix"> {opt.suffix}</span>}</span>
                {opt.description && <span className="dropdown-option__desc">{opt.description}</span>}
              </span>
              </>
            )

            /* Multi rows are a div, not a button: the Checkbox is itself a
               button and cannot nest inside one. Same shape FilterMultiSelect
               uses — the row owns the click, the box just draws the state. */
            if (multiple) {
              return (
                <li key={opt.value}>
                  <div
                    id={optionId}
                    role="option"
                    aria-selected={isSelected}
                    aria-disabled={opt.disabled || undefined}
                    tabIndex={-1}
                    className={`${optionClass} dropdown-option--check`}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => !opt.disabled && toggle(opt.value)}
                    onKeyDown={(e) => {
                      if (opt.disabled) return
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        toggle(opt.value)
                      }
                    }}
                  >
                    <Checkbox checked={isSelected} disabled={opt.disabled} />
                    {text}
                  </div>
                </li>
              )
            }

            /* Radio rows follow the multi rows: a div that owns the click, since the
               Radio draws an input of its own. The ring states the pick, so no fill. */
            if (radio) {
              const pick = () => {
                if (opt.disabled) return
                pickOne(opt.value)
              }
              return (
                <li key={opt.value}>
                  <div
                    id={optionId}
                    role="option"
                    aria-selected={isSelected}
                    aria-disabled={opt.disabled || undefined}
                    tabIndex={-1}
                    className={`${optionClass} dropdown-option--check dropdown-option--radio`}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={pick}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        pick()
                      }
                    }}
                  >
                    <Radio checked={isSelected} disabled={opt.disabled} readOnly tabIndex={-1} aria-hidden="true" />
                    {text}
                  </div>
                </li>
              )
            }

            /* A row with a trailing action is a div that owns the click, like the
               radio rows: the action is a button and cannot nest inside one. */
            if (opt.action) {
              const { action } = opt
              const pick = () => {
                if (opt.disabled) return
                pickOne(opt.value)
              }
              return (
                <li key={opt.value}>
                  <div
                    id={optionId}
                    role="option"
                    aria-selected={isSelected}
                    aria-disabled={opt.disabled || undefined}
                    tabIndex={-1}
                    className={`${optionClass} dropdown-option--action`}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={pick}
                    onKeyDown={(e) => {
                      if (e.target !== e.currentTarget) return
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        pick()
                      }
                    }}
                  >
                    {text}
                    <Tooltip icon={false} text={action.label}>
                      <button
                        type="button"
                        className="dropdown-option__action"
                        aria-label={action.label}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={(e) => {
                          e.stopPropagation()
                          action.onClick()
                        }}
                      >
                        {action.icon}
                      </button>
                    </Tooltip>
                  </div>
                </li>
              )
            }

            return (
              <li key={opt.value}>
                <button
                  id={optionId}
                  type="button"
                  role="option"
                  tabIndex={-1}
                  aria-selected={isSelected}
                  disabled={opt.disabled}
                  className={optionClass}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    if (opt.disabled) return
                    pickOne(opt.value)
                  }}
                >
                  {text}
                </button>
              </li>
            )
          })}
          {footerLink && (
            <li className="dropdown-footer">
              <Button
                hierarchy={footerLink.icon ? 'text' : 'link'}
                icon={footerLink.icon}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  const q = query.trim()
                  setIsActive(false)
                  footerLink.onClick(q)
                }}
              >
                {footerLink.label}
              </Button>
            </li>
          )}
        </ul>,
        document.body,
      )}

      {(error || helperText) && (
        <span className={`dropdown-helper${error ? ' is-error' : readOnly ? ' is-disabled' : ''}`}>{error || helperText}</span>
      )}
    </div>
  )
}

export default Dropdown
