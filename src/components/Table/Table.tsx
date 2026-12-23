import { useCallback, useRef, useState, type ReactNode } from 'react'
import { ArrowLeft2, ArrowRight2 } from 'iconsax-react'
import TruncatedText from '@/components/TruncatedText/TruncatedText'
import Checkbox from '../Checkbox/Checkbox'
import './Table.css'

/**
 * Data table — 5Mins design system (docs/design-system/table.md).
 *
 * NOT a gridlined table: a borderless header over a vertical stack of
 * self-contained bordered row-cards, with a 12px gap between them. Columns are
 * column-driven — each column supplies its own cell renderer, so any DS cell
 * content type (text, thumbnail, badge, action icon, …) can be dropped in.
 *
 * The table owns its horizontal scroll (`.tbl-scroll`) and pins the first
 * column (checkbox + first data column when selectable) while scrolled, same
 * frozen-panel treatment as the Learning Records table.
 */
export type RowState = 'enabled' | 'hover' | 'selected' | 'disabled'

export interface Column<T> {
  key: string
  header: ReactNode
  sortable?: boolean
  /** CSS `flex` shorthand for fixed/uneven widths, e.g. "0 0 52px". Default: equal columns. */
  width?: string
  /** Horizontal alignment of the header + cell content. Default: left. */
  align?: 'left' | 'right' | 'center'
  /** Extra class on this column's data cells — e.g. `is-overflow` to let an
      anchored tooltip escape the cell's text-ellipsis clip. A function gets the
      row, for a cell whose treatment depends on its value (a validation tint). */
  cellClassName?: string | ((row: T) => string | undefined)
  render: (row: T) => ReactNode
}

const justifyFor = (align?: Column<unknown>['align']) =>
  align === 'right' ? 'flex-end' : align === 'center' ? 'center' : undefined

const cellExtraClass = <T,>(col: Column<T>, row: T) =>
  typeof col.cellClassName === 'function' ? col.cellClassName(row) : col.cellClassName

const cellStyle = (col: { width?: string; align?: Column<unknown>['align'] }) =>
  col.width || col.align ? { flex: col.width, justifyContent: justifyFor(col.align) } : undefined

export interface TablePagination {
  from: number
  to: number
  total: number
  onPrev?: () => void
  onNext?: () => void
}

interface TableProps<T> {
  columns: Column<T>[]
  rows: T[]
  getRowKey: (row: T, index: number) => string
  getRowState?: (row: T) => RowState
  onRowClick?: (row: T) => void
  selectable?: boolean
  isSelected?: (row: T) => boolean
  /** Rows that can't be selected get a disabled checkbox. Default: every row. */
  isRowSelectable?: (row: T) => boolean
  onToggleRow?: (row: T) => void
  onToggleAll?: () => void
  allSelected?: boolean
  /** Select-all shows the mixed mark when only some rows are selected. */
  selectAllIndeterminate?: boolean
  selectAllDisabled?: boolean
  onSort?: (key: string) => void
  pagination?: TablePagination
  /** Content on the left of the footer line, level with the pagination (e.g. a
      step's commit button). The footer sits 20px under the last row. */
  footerStart?: ReactNode
}

/* The cell is a flex box, where text-overflow does nothing: bare text needs its own box to
   end in "…" instead of a cut letter. */
function cellContent(content: ReactNode) {
  return typeof content === 'string' || typeof content === 'number' ? (
    <span className="tbl-text">
      <TruncatedText>{content}</TruncatedText>
    </span>
  ) : (
    content
  )
}

export function Table<T>({
  columns,
  rows,
  getRowKey,
  getRowState,
  onRowClick,
  selectable,
  isSelected,
  isRowSelectable,
  onToggleRow,
  onToggleAll,
  allSelected,
  selectAllIndeterminate,
  selectAllDisabled,
  onSort,
  pagination,
  footerStart,
}: TableProps<T>) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const [scrolled, setScrolled] = useState(false)
  const handleScroll = useCallback(() => {
    if (scrollRef.current) setScrolled(scrollRef.current.scrollLeft > 0)
  }, [])

  // Checkbox column: 12px padding + the 24px box. The text column's own 12px padding is
  // the gap to the text (Figma 11766:663). The first data column pins after it.
  const stickyLeft = selectable ? 36 : 0
  const stickyClass = (i: number, base: string) =>
    i === 0 ? `${base} is-sticky is-sticky-last` : base
  const stickyStyle = (i: number, style?: React.CSSProperties) =>
    i === 0 ? { ...style, left: stickyLeft } : style

  // Single page: the footer would be a count that restates the visible rows
  // plus two arrows that can never fire.
  const pager = pagination && (pagination.from > 1 || pagination.to < pagination.total) && (
    <div className="tbl-pagination">
      <span className="count">
        {pagination.from}-{pagination.to} of {pagination.total}
      </span>
      <button
        type="button"
        className="nav"
        aria-label="Previous page"
        aria-disabled={pagination.from <= 1}
        onClick={pagination.from <= 1 ? undefined : pagination.onPrev}
      >
        <ArrowLeft2 size={16} color="currentColor" variant="Linear" />
      </button>
      <button
        type="button"
        className="nav"
        aria-label="Next page"
        aria-disabled={pagination.to >= pagination.total}
        onClick={pagination.to >= pagination.total ? undefined : pagination.onNext}
      >
        <ArrowRight2 size={16} color="currentColor" variant="Linear" />
      </button>
    </div>
  )

  return (
    <div
      ref={scrollRef}
      onScroll={handleScroll}
      className={`tbl-scroll${scrolled ? ' tbl-scroll--scrolled' : ''}`}
    >
    <div className="tbl">
      <div className="tbl-head">
        {selectable && (
          <div className="tbl-head-cell is-checkbox is-sticky" style={{ flex: '0 0 36px', left: 0 }}>
            <Checkbox
              checked={!!allSelected}
              indeterminate={!!selectAllIndeterminate}
              onChange={onToggleAll}
              disabled={selectAllDisabled}
            />
          </div>
        )}
        {columns.map((col, ci) => (
          <div
            key={col.key}
            className={stickyClass(ci, `tbl-head-cell${col.sortable ? ' is-sortable' : ''}`)}
            style={stickyStyle(ci, cellStyle(col))}
            onClick={col.sortable ? () => onSort?.(col.key) : undefined}
          >
            <span>{col.header}</span>
          </div>
        ))}
      </div>

      {rows.map((row, i) => {
        const state = getRowState?.(row) ?? 'enabled'
        const selected = isSelected?.(row)
        return (
          <div
            key={getRowKey(row, i)}
            className={[
              'tbl-row',
              state === 'hover' && 'is-hover',
              (state === 'selected' || selected) && 'is-selected',
              state === 'disabled' && 'is-disabled',
              onRowClick && 'is-clickable',
            ]
              .filter(Boolean)
              .join(' ')}
            onClick={onRowClick ? () => onRowClick(row) : undefined}
            tabIndex={onRowClick ? 0 : undefined}
            onKeyDown={
              onRowClick
                ? (e) => {
                    // Only the row itself: keys pressed in an inner control stay with that control.
                    if (e.target !== e.currentTarget) return
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      onRowClick(row)
                    }
                  }
                : undefined
            }
          >
            {selectable && (
              <div
                className="tbl-cell is-checkbox is-sticky"
                style={{ flex: '0 0 36px', left: 0 }}
                onClick={(e) => e.stopPropagation()}
              >
                <Checkbox
                  checked={!!selected}
                  onChange={() => onToggleRow?.(row)}
                  disabled={isRowSelectable ? !isRowSelectable(row) : false}
                />
              </div>
            )}
            {columns.map((col, ci) => (
              <div
                key={col.key}
                className={stickyClass(ci, `tbl-cell${cellExtraClass(col, row) ? ` ${cellExtraClass(col, row)}` : ''}`)}
                style={stickyStyle(ci, cellStyle(col))}
              >
                {cellContent(col.render(row))}
              </div>
            ))}
          </div>
        )
      })}

      {footerStart ? (
        <div className="tbl-footer">
          <div className="tbl-footer-start">{footerStart}</div>
          {pager}
        </div>
      ) : (
        pager
      )}
    </div>
    </div>
  )
}

export default Table
