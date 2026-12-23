import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import Tooltip from '../Tooltip/Tooltip'
import './TruncatedText.css'

interface TruncatedTextProps {
  /** The full text. It stays whole in the page, so screen readers, search and copy still get all of it. */
  children: ReactNode
  /** Lines to show before the cut. Default 1. */
  lines?: number
}

/** The element a keyboard user lands on when this text is part of a link, button or clickable row. */
const FOCUSABLE = 'a[href], button, [tabindex="0"]'
const MAX_PASSES = 12

/** The last word on the visible lines: its right edge, whether it is alone on its line, and which line that is. */
function lastVisibleWord(text: HTMLElement, bottom: number) {
  const walker = document.createTreeWalker(text, NodeFilter.SHOW_TEXT)
  const range = document.createRange()
  let last: DOMRect | null = null
  let alone = true
  let line = 0
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    for (const word of (node.nodeValue ?? '').matchAll(/\S+/g)) {
      range.setStart(node, word.index)
      range.setEnd(node, word.index + word[0].length)
      const rect = range.getClientRects()[0]
      if (!rect) continue
      if (rect.top + rect.height / 2 > bottom) return last && { right: last.right, alone, line }
      alone = !last || Math.abs(rect.top - last.top) > rect.height / 2
      if (alone) line++
      last = rect
    }
  }
  return last && { right: last.right, alone, line }
}

/**
 * Text that ends in "…" after a whole word when it is longer than its box
 * (docs/design-system/text-overflow.md). When it is cut, hover or keyboard focus
 * shows the full text in a Tooltip; the mobile app has no tooltips.
 *
 * CSS alone puts the "…" wherever the space runs out, often inside a word. So
 * when the last visible word and the "…" do not both fit, the text box narrows
 * until that word moves to the hidden line. A single word longer than the line
 * (an email, a link) has no word end to cut at, so it is cut where it must be.
 */
function TruncatedText({ children, lines = 1 }: TruncatedTextProps) {
  const textRef = useRef<HTMLSpanElement>(null)
  const [cut, setCut] = useState(false)
  const [focused, setFocused] = useState(false)

  useLayoutEffect(() => {
    const text = textRef.current
    const box = text?.parentElement
    if (!text || !box) return
    const measure = () => {
      text.style.width = ''
      text.style.marginRight = ''
      text.style.setProperty('--truncated-lines', String(lines))
      const isCut = text.clientHeight > 0 && text.scrollHeight > text.clientHeight + 1
      if (isCut) {
        const context = document.createElement('canvas').getContext('2d')
        if (context) context.font = getComputedStyle(text).font
        const ellipsis = Math.ceil(context?.measureText('…').width ?? 0)
        text.style.width = 'max-content'
        const naturalWidth = text.offsetWidth
        text.style.width = ''
        for (let pass = 0; pass < MAX_PASSES; pass++) {
          const rect = text.getBoundingClientRect()
          // Rects are on-screen pixels; a scaled parent (the phone frame) makes them differ from CSS pixels.
          const scale = rect.width / text.offsetWidth || 1
          const word = lastVisibleWord(text, rect.bottom)
          if (!word || word.right + ellipsis * scale <= rect.right) break
          if (word.alone) {
            // Nothing before it on this line to end at: end on the line above.
            if (word.line === 1) break
            text.style.setProperty('--truncated-lines', String(word.line - 1))
          } else text.style.width = `${Math.floor((word.right - rect.left) / scale) - 1}px`
        }
        // A column sized by its content must not move when its text narrows: the margin keeps the natural width.
        if (text.style.width) text.style.marginRight = `${naturalWidth - parseFloat(text.style.width)}px`
      }
      const hasTooltips = !box.closest('.m-phone') && !window.matchMedia?.('(hover: none)').matches
      setCut(isCut && hasTooltips)
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(box)
    // Poppins arrives after the first paint and has different widths from the fallback.
    let mounted = true
    void document.fonts?.ready.then(() => mounted && measure())
    return () => {
      mounted = false
      observer.disconnect()
    }
  }, [children, lines])

  // The focus lands on the link or button around the text, not on the text itself.
  useEffect(() => {
    const host = cut ? textRef.current?.closest<HTMLElement>(FOCUSABLE) : null
    if (!host) return setFocused(false)
    const onFocus = () => setFocused(document.activeElement === host && host.matches(':focus-visible'))
    const onBlur = () => setFocused(false)
    host.addEventListener('focus', onFocus)
    host.addEventListener('blur', onBlur)
    return () => {
      host.removeEventListener('focus', onFocus)
      host.removeEventListener('blur', onBlur)
    }
  }, [cut])

  return (
    <Tooltip text={children} icon={false} disabled={!cut} open={focused} className="truncated-text">
      <span ref={textRef} className="truncated-text__text" style={{ '--truncated-lines': lines } as CSSProperties}>
        {children}
      </span>
    </Tooltip>
  )
}

export default TruncatedText
