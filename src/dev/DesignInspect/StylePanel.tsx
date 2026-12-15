import { useMemo } from 'react'
import { tokenOf, tokens } from './inspect'
import { VARIANTS, type VariantTarget } from './variants'

/* Style controls in the Edit panel (dev only): the component's variant props, then spacing,
   gap, radius, fill, colour and border, each a dropdown of design tokens. A pick previews on the
   page at once; nothing changes in the code until Send hands the exact
   values to Claude. Only what differs from the element as it is now counts as a pick. */

export interface StylePicks {
  /** CSS property → value, e.g. `padding-block` → `var(--space-m)`. */
  css: Record<string, string>
  /** Variant prop → value, e.g. `hierarchy` → `secondary`. */
  props: Record<string, string>
}

export const NO_PICKS: StylePicks = { css: {}, props: {} }
export const hasPicks = (p: StylePicks) => Object.keys(p.css).length + Object.keys(p.props).length > 0

/** A size token in px, for ordering (tokens are written in rem or px). */
const px = (token: string) => {
  const v = getComputedStyle(document.documentElement).getPropertyValue(token).trim()
  return parseFloat(v) * (v.endsWith('rem') ? 16 : 1)
}

/** Token names by family: spacing and radius in size order, colours as they come. */
function families() {
  const names = tokens().map((t) => t.name)
  const bySize = (list: string[]) => list.sort((a, b) => px(a) - px(b))
  return {
    space: bySize(names.filter((n) => /^--space-/.test(n))),
    radius: bySize(names.filter((n) => /^--radius-/.test(n))),
    fill: names.filter((n) => /(background|fill)(-elevated)?$/.test(n) && !/^--(button|primary-button|badge)-/.test(n)),
    border: names.filter((n) => /^--border(-[a-z]+)?$/.test(n) && !/width|radius/.test(n)),
    /* Text and icon colour: the text tokens, the decorative accents and the 500 step of
       each palette (status icons use raw palette tokens, colors.md). */
    color: names.filter((n) => /^--text-/.test(n) || /^--accent-/.test(n) || /^--(primary|secondary|success|warning|danger)-500$/.test(n)),
  }
}

interface Field {
  prop: string
  label: string
  options: string[]
  /** The token the element uses now, or null (a raw value, or sides that differ). */
  now: string | null
  /** The raw value now, shown when it is not a token. */
  raw: string
  /** Turns a picked token into the CSS value to set. */
  value: (token: string) => string
}

function fieldsFor(el: HTMLElement): Field[] {
  const cs = getComputedStyle(el)
  const f = families()
  const isSpace = (n: string) => /^--space-/.test(n)
  const isRadius = (n: string) => /^--radius-/.test(n)
  const isFill = (n: string) => /(background|fill)(-elevated)?$/.test(n)
  const isColor = (n: string) => /^--text-/.test(n) || /^--accent-/.test(n) || /^--(primary|secondary|success|warning|danger)-500$/.test(n)
  const isBorder = (n: string) => /^--border/.test(n) || /border$/.test(n)
  const pair = (a: string, b: string) => (a === b ? a : `${a} ${b}`)
  const same = (a: string, b: string) => (a === b ? tokenOf(el, a, isSpace) : null)
  const hasBorder = parseFloat(cs.borderTopWidth) > 0 && cs.borderTopStyle !== 'none'
  const out: Field[] = [
    { prop: 'padding-block', label: 'Padding top and bottom', options: f.space, now: same(cs.paddingTop, cs.paddingBottom), raw: pair(cs.paddingTop, cs.paddingBottom), value: (t) => `var(${t})` },
    { prop: 'padding-inline', label: 'Padding left and right', options: f.space, now: same(cs.paddingLeft, cs.paddingRight), raw: pair(cs.paddingLeft, cs.paddingRight), value: (t) => `var(${t})` },
  ]
  if (/flex|grid/.test(cs.display)) {
    out.push({ prop: 'gap', label: 'Gap', options: f.space, now: tokenOf(el, cs.rowGap, isSpace), raw: cs.rowGap === 'normal' ? 'none' : cs.rowGap, value: (t) => `var(${t})` })
  }
  out.push(
    { prop: 'border-radius', label: 'Radius', options: f.radius, now: tokenOf(el, cs.borderTopLeftRadius, isRadius), raw: cs.borderTopLeftRadius, value: (t) => `var(${t})` },
    { prop: 'background-color', label: 'Fill', options: f.fill, now: tokenOf(el, cs.backgroundColor, isFill), raw: cs.backgroundColor, value: (t) => `var(${t})` },
    // Text colour, and the colour of an icon drawn with currentColor.
    { prop: 'color', label: 'Colour', options: f.color, now: tokenOf(el, cs.color, isColor), raw: cs.color, value: (t) => `var(${t})` },
    {
      // Without a border, a colour alone shows nothing, so the pick adds a 1px solid one.
      prop: hasBorder ? 'border-color' : 'border',
      label: 'Border',
      options: f.border,
      now: hasBorder ? tokenOf(el, cs.borderTopColor, isBorder) : null,
      raw: hasBorder ? cs.borderTopColor : 'none',
      value: (t) => (hasBorder ? `var(${t})` : `1px solid var(${t})`),
    },
  )
  return out
}

interface Props {
  el: HTMLElement
  variant: VariantTarget | null
  canPreviewVariant: boolean
  picks: StylePicks
  onPick: (next: StylePicks) => void
}

export default function StylePanel({ el, variant, canPreviewVariant, picks, onPick }: Props) {
  // Read once per element: previews change the computed values, the "now" must not move.
  const fields = useMemo(() => fieldsFor(el), [el])

  const setCss = (field: Field, token: string) => {
    const css = { ...picks.css }
    if (!token || token === field.now) delete css[field.prop]
    else css[field.prop] = field.value(token)
    onPick({ ...picks, css })
  }
  const setProp = (prop: string, value: string) => {
    const props = { ...picks.props }
    if (variant && value === variant.current[prop]) delete props[prop]
    else props[prop] = value
    onPick({ ...picks, props })
  }
  const pickedToken = (field: Field) => picks.css[field.prop]?.match(/var\((--[\w-]+)\)/)?.[1]

  return (
    <div className="di-style" aria-label="Style">
      {variant && (
        <fieldset className="di-style__group">
          <legend className="di-type-head">
            {variant.component}
            {!canPreviewVariant && ' · reload the page to preview'}
          </legend>
          {Object.entries(variant.current).map(([prop, now]) => (
            <label key={prop} className="di-style__row">
              <span className="di-style__label">{prop}</span>
              <select className="di-select" value={picks.props[prop] ?? now} onChange={(e) => setProp(prop, e.target.value)}>
                {VARIANTS[variant.component].props[prop].values.map((v) => (
                  <option key={v} value={v}>
                    {v}
                    {v === now ? ' (now)' : ''}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </fieldset>
      )}
      <fieldset className="di-style__group">
        <legend className="di-type-head">Tokens</legend>
        {fields.map((f) => (
          <label key={f.prop} className="di-style__row">
            <span className="di-style__label">{f.label}</span>
            <select className="di-select" value={pickedToken(f) ?? f.now ?? ''} onChange={(e) => setCss(f, e.target.value)}>
              {!f.now && <option value="">{f.raw === 'none' ? 'None' : `Not a token (${f.raw})`}</option>}
              {/* The token in use may sit outside the family list (e.g. a Button's own token). */}
              {(f.now && !f.options.includes(f.now) ? [f.now, ...f.options] : f.options).map((t) => (
                <option key={t} value={t}>
                  {/* Size tokens lead with their px value: "12px · --space-sm". */}
                  {/^--(space|radius)-/.test(t) && Number.isFinite(px(t)) ? `${px(t)}px · ` : ''}
                  {t}
                  {t === f.now ? ' (now)' : ''}
                </option>
              ))}
            </select>
          </label>
        ))}
      </fieldset>
    </div>
  )
}
