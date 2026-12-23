import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import TruncatedText from './TruncatedText'

const TITLE = 'Fire safety awareness for hospitality managers'

/** jsdom has no layout: say whether the text is taller than its visible lines. */
function mockHeights(full: number) {
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(21)
  vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(full)
  // jsdom never reports :focus-visible; treat every focus as keyboard focus.
  const matches = Element.prototype.matches
  vi.spyOn(Element.prototype, 'matches').mockImplementation(function (this: Element, selector: string) {
    return selector === ':focus-visible' ? this === document.activeElement : matches.call(this, selector)
  })
  Range.prototype.getClientRects = () => [] as unknown as DOMRectList
}

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('TruncatedText', () => {
  it('keeps the full text in the page and sets the number of lines', () => {
    render(<TruncatedText lines={2}>{TITLE}</TruncatedText>)
    expect(screen.getByText(TITLE).style.getPropertyValue('--truncated-lines')).toBe('2')
  })

  it('shows the full text when the link around cut text gets focus', async () => {
    mockHeights(42)
    render(<a href="/course"><TruncatedText>{TITLE}</TruncatedText></a>)
    screen.getByRole('link').focus()
    expect((await screen.findByRole('tooltip')).textContent).toBe(TITLE)
  })

  it('shows no tooltip when the text fits', () => {
    mockHeights(21)
    render(<a href="/course"><TruncatedText>{TITLE}</TruncatedText></a>)
    screen.getByRole('link').focus()
    expect(screen.queryByRole('tooltip')).toBeNull()
  })
})
