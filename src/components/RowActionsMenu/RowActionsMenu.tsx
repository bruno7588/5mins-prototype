import { Fragment, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import MoreIcon from '@/components/icons/MoreIcon'
import Tooltip from '@/components/Tooltip/Tooltip'
import Button from '@/components/Button/Button'
import Search from '@/components/Search/Search'
import './RowActionsMenu.css'

export interface RowMenuItem {
  key: string
  label: string
  /** Optional: a list of plain choices carries no icons, and an empty slot in
      front of every row would indent them for nothing. */
  icon?: ReactNode
  /** Second line under the label. Use where the label alone doesn't separate
      one action from its neighbours (listbox.md supporting text). */
  description?: string
  danger?: boolean
  /** Render a divider above this item (section break). */
  dividerBefore?: boolean
  /** Not valid for this row — shown greyed, never hidden, so the action stays
      discoverable and the menu keeps a stable shape. */
  disabled?: boolean
  /** Says why a greyed item is unavailable: shown in the DS Tooltip beside a disabled
      item on hover and focus, and read out as its description. */
  title?: string
  /** Looks enabled but does nothing (e.g. an action not built yet). Only the
      arrow cursor signals it; use `disabled` when the grey carries meaning. */
  inert?: boolean
}

interface RowActionsMenuProps {
  items: RowMenuItem[]
  onSelect: (key: string) => void
  ariaLabel?: string
  /** 'bottom' opens below the trigger (default, kebab); 'top' opens above (toolbar). */
  placement?: 'bottom' | 'top'
  /** Override the trigger button's class + contents (default: kebab icon). */
  triggerClassName?: string
  triggerContent?: ReactNode
  /** Show the caret pointing at the trigger (default true; off for attached dropdowns). */
  caret?: boolean
  /** Extra class on the menu surface (it is portaled, so it can't be reached from the page). */
  menuClassName?: string
  /** Where the menu sits under its trigger: hanging from the trigger's right edge
   *  (default, for a kebab), centred under it (a wide trigger such as Attach Media), or
   *  from its left edge (a button at the start of a row, such as Change File). */
  align?: 'end' | 'center' | 'start'
  /** Actions that aren't a row (e.g. Save New Report, View All), shown as DS Text
   *  buttons under the items, after a divider when there are items: the first at the
   *  start, any second at the end. */
  footerActions?: { key: string; label: string; icon?: ReactNode }[]
  /** A long list: the embedded Search row pinned at the top (listbox.md). It filters
   *  every item by label, before `maxItems` cuts the list. */
  search?: { placeholder: string }
  /** Show at most this many items (after search); pair it with `moreAction`. */
  maxItems?: number
  /** "View all …": a plain row right after the items, never filtered or cut, that
   *  opens the full list elsewhere (a drawer or page). */
  moreAction?: { key: string; label: string }
  /** Disables the trigger, e.g. while the action it started is running (a download). */
  triggerDisabled?: boolean
}

/**
 * Row kebab → action menu. Implements the DS listbox (docs/design-system/listbox.md):
 * cards-background surface, 1px border, 12px radius, 8px padding, Shadow L, caret
 * pointing up at the top-right. Portaled to <body> so it escapes the Table cell's
 * `overflow: hidden`, and anchored to the trigger's rect (kept glued on scroll/resize).
 */
function RowActionsMenu({
  items,
  onSelect,
  ariaLabel = 'Row actions',
  placement = 'bottom',
  triggerClassName = 'ram-trigger',
  triggerContent,
  caret = true,
  menuClassName,
  align = 'end',
  footerActions,
  search,
  maxItems,
  moreAction,
  triggerDisabled,
}: RowActionsMenuProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  const matches = q ? items.filter((item) => item.label.toLowerCase().includes(q)) : items
  const shown = maxItems ? matches.slice(0, maxItems) : matches
  const btnRef = useRef<HTMLButtonElement>(null)
  const reasonId = useId()
  const menuRef = useRef<HTMLDivElement>(null)
  const [rect, setRect] = useState<DOMRect | null>(null)
  /* A tall menu on a low row would run past the bottom of the window, so it
     flips above the trigger when there is more room there. */
  const [flipped, setFlipped] = useState(false)
  /* The menu hangs left from the trigger's right edge; near the left edge of the
     window there is no room for that, so it hangs right from the left edge instead. */
  const [startAligned, setStartAligned] = useState(false)
  /* Measured, to centre the menu under its trigger when `align` asks for it. */
  const [menuWidth, setMenuWidth] = useState(0)

  useLayoutEffect(() => {
    if (!open) return
    const measure = () => {
      if (btnRef.current) setRect(btnRef.current.getBoundingClientRect())
    }
    measure()
    window.addEventListener('scroll', measure, true)
    window.addEventListener('resize', measure)
    return () => {
      window.removeEventListener('scroll', measure, true)
      window.removeEventListener('resize', measure)
    }
  }, [open])

  useLayoutEffect(() => {
    if (!open || !rect) return
    const menu = menuRef.current?.getBoundingClientRect()
    const roomBelow = window.innerHeight - rect.bottom
    setFlipped((menu?.height ?? 0) + 16 > roomBelow && rect.top > roomBelow)
    setStartAligned((menu?.width ?? 0) + 8 > rect.right)
    setMenuWidth(menu?.width ?? 0)
  }, [open, rect, items])

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node
      if (btnRef.current?.contains(t) || menuRef.current?.contains(t)) return
      setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const handleSelect = (key: string) => {
    setOpen(false)
    onSelect(key)
  }

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        className={triggerClassName}
        aria-label={ariaLabel}
        aria-haspopup="menu"
        aria-expanded={open}
        disabled={triggerDisabled}
        aria-busy={triggerDisabled || undefined}
        onClick={() => {
          setQuery('')
          setOpen((o) => !o)
        }}
      >
        {triggerContent ?? <MoreIcon size={20} color="var(--text-primary)" />}
      </button>

      {open && rect &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            className={`ram-menu${menuClassName ? ` ${menuClassName}` : ''}`}
            style={{
              position: 'fixed',
              ...(align === 'center'
                ? {
                    /* Kept inside the window with an 8px margin. */
                    left: Math.min(
                      Math.max(8, rect.left + rect.width / 2 - menuWidth / 2),
                      Math.max(8, window.innerWidth - menuWidth - 8),
                    ),
                  }
                : startAligned || align === 'start'
                  ? { left: rect.left }
                  : { right: Math.max(8, window.innerWidth - rect.right) }),
              zIndex: 2000,
              ...(placement === 'top' || flipped
                ? { bottom: window.innerHeight - rect.top + 8 }
                : { top: rect.bottom + 8 }),
            }}
          >
            {caret && <span className={`ram-caret ram-caret--${placement === 'top' || flipped ? 'bottom' : 'top'}${startAligned ? ' ram-caret--start' : ''}`} aria-hidden="true" />}
            {search && (
              <div className="ram-search">
                <Search value={query} onChange={setQuery} placeholder={search.placeholder} ariaLabel={search.placeholder} elevated />
              </div>
            )}
            {search && q && shown.length === 0 && <p className="ram-empty">No results for “{query.trim()}”</p>}
            {shown.map((item) => (
              <Fragment key={item.key}>
                {item.dividerBefore && <div className="ram-divider" role="separator" />}
                {item.disabled && item.title ? (
                  <Tooltip text={item.title} icon={false} position="Left" className="ram-item-tip">
                    {/* The reason, for screen readers (the bubble is visual). */}
                    <span id={`${reasonId}-${item.key}`} hidden>
                      {item.title}
                    </span>
                    <button
                      type="button"
                      role="menuitem"
                      className={`ram-item${item.description ? ' ram-item--stacked' : ''}${item.danger ? ' ram-item--danger' : ''}${item.disabled ? ' ram-item--disabled' : ''}${item.inert ? ' ram-item--inert' : ''}`}
                      /* aria-disabled only, not the native attribute: a natively disabled
                         item drops out of the tab order, so keyboard and screen-reader
                         users would never reach it or its reason. */
                      aria-disabled={item.disabled || item.inert || undefined}
                      /* A disabled item's reason is the DS Tooltip; other items keep a native title. */
                      title={item.disabled ? undefined : item.title}
                      aria-describedby={item.disabled && item.title ? `${reasonId}-${item.key}` : undefined}
                      onClick={item.disabled || item.inert ? undefined : () => handleSelect(item.key)}
                    >
                      {item.icon && <span className="ram-item-icon">{item.icon}</span>}
                      {item.description ? (
                        <span className="ram-item-body">
                          <span className="ram-item-label">{item.label}</span>
                          <span className="ram-item-description">{item.description}</span>
                        </span>
                      ) : (
                        <span className="ram-item-label">{item.label}</span>
                      )}
                    </button>
                  </Tooltip>
                ) : (
                  <button
                    type="button"
                    role="menuitem"
                    className={`ram-item${item.description ? ' ram-item--stacked' : ''}${item.danger ? ' ram-item--danger' : ''}${item.disabled ? ' ram-item--disabled' : ''}${item.inert ? ' ram-item--inert' : ''}`}
                    /* aria-disabled only, not the native attribute: a natively disabled
                       item drops out of the tab order, so keyboard and screen-reader
                       users would never reach it or its reason. */
                    aria-disabled={item.disabled || item.inert || undefined}
                    /* A disabled item's reason is the DS Tooltip; other items keep a native title. */
                    title={item.disabled ? undefined : item.title}
                    aria-describedby={item.disabled && item.title ? `${reasonId}-${item.key}` : undefined}
                    onClick={item.disabled || item.inert ? undefined : () => handleSelect(item.key)}
                  >
                    {item.icon && <span className="ram-item-icon">{item.icon}</span>}
                    {item.description ? (
                      <span className="ram-item-body">
                        <span className="ram-item-label">{item.label}</span>
                        <span className="ram-item-description">{item.description}</span>
                      </span>
                    ) : (
                      <span className="ram-item-label">{item.label}</span>
                    )}
                  </button>
                )}
              </Fragment>
            ))}
            {moreAction && (
              <button type="button" role="menuitem" className="ram-item" onClick={() => handleSelect(moreAction.key)}>
                <span className="ram-item-label">{moreAction.label}</span>
              </button>
            )}
            {footerActions && footerActions.length > 0 && (
              <>
                {items.length > 0 && <div className="ram-divider" role="separator" />}
                <div className="ram-footer">
                  {footerActions.map((action) => (
                    <Button key={action.key} hierarchy="text" role="menuitem" icon={action.icon} onClick={() => handleSelect(action.key)}>
                      {action.label}
                    </Button>
                  ))}
                </div>
              </>
            )}
          </div>,
          document.body,
        )}
    </>
  )
}

export default RowActionsMenu
