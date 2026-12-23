#!/usr/bin/env node
// figma-learn, local half. Reads snapshot.js output from the Claude Code session files, so nobody retypes it.
//   node learn.mjs baseline <sectionId>   save the latest snapshot as the delivered version
//   node learn.mjs diff <sectionId>       compare the latest snapshot with the delivered version
//   node learn.mjs status                 list the sections that have a baseline
// Data stays in .figma-learn/ (git-ignored: the repo is public).
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')
const STORE = process.env.FIGMA_LEARN_STORE ?? path.join(ROOT, '.figma-learn')
const LOGS = process.env.FIGMA_LEARN_LOGS ?? path.join(os.homedir(), '.claude/projects', ROOT.replace(/[^a-zA-Z0-9]/g, '-'))
const MARK = 'FIGMA_SNAPSHOT_V2'
const MAX_AGE_MS = 6 * 60 * 60 * 1000

// Same order as KEYS in snapshot.js.
const KEYS = ['name', 'type', 'w', 'h', 'x', 'y', 'hidden', 'text', 'style', 'comp', 'props', 'inner', 'dir', 'gap', 'pad', 'align', 'radius', 'fill', 'stroke']

export function decode(data) {
  const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
  const dict = Array.from({ length: 128 }, (_, i) => String.fromCharCode(i))
  const out = []
  let acc = 0, bits = 0, pos = 0, prev = null
  for (;;) {
    // The encoder is one entry ahead of us, except at the start of an item.
    const width = 32 - Math.clz32(Math.min(65536, dict.length + (prev === null ? 0 : 1)))
    while (bits < width && pos < data.length) { acc = (acc << 6) | B64.indexOf(data[pos++]); bits += 6 }
    if (bits < width) break
    bits -= width
    const c = acc >> bits
    acc &= (1 << bits) - 1
    if (prev === null && pos >= data.length && bits === 0 && c === 0) break
    const cur = dict[c] ?? prev + prev[0]
    if (prev !== null && dict.length < 65536) dict.push(prev + cur[0])
    out.push(cur)
    prev = cur.endsWith('\n') ? null : cur
  }
  return out.join('').split('\n').filter((l) => l.startsWith('[')).map((l) => {
    const [id, name, x, y, kind, rows] = JSON.parse(l)
    const nodes = []
    const order = new Map()
    for (const [k, [p, rest, up, ...vals]] of rows.entries()) {
      const n = { id: (k ? nodes[k - 1].id : '').slice(0, p) + rest, in: up ? nodes[k - up].id : null }
      n.at = order.get(n.in) ?? 0
      order.set(n.in, n.at + 1)
      KEYS.forEach((f, i) => { if (vals[i] != null) n[f] = vals[i] })
      if (n.comp) { n.type = 'INSTANCE'; n.name ??= n.comp }
      nodes.push(n)
    }
    return { id, name, x, y, kind, nodes }
  })
}

/** Every snapshot part in the recent session files, newest last. */
function readParts(sectionId) {
  const files = []
  const scan = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name)
      if (e.isDirectory()) { if (e.name !== 'memory') scan(p) }
      else if (/\.(jsonl|txt|json)$/.test(e.name) && Date.now() - fs.statSync(p).mtimeMs < MAX_AGE_MS) files.push(p)
    }
  }
  scan(LOGS)
  const parts = []
  const take = (value, time) => {
    if (typeof value === 'string') {
      if (!value.includes(MARK)) return
      const s = value.trimStart()
      if (s[0] === '{' || s[0] === '[' || s[0] === '"') { try { take(JSON.parse(s), time) } catch { /* a preview or our own source */ } }
    } else if (Array.isArray(value)) value.forEach((v) => take(v, time))
    else if (value && typeof value === 'object') {
      if (value.marker === MARK && typeof value.data === 'string') { if (value.sectionId === sectionId) parts.push({ ...value, time }) }
      else for (const v of Object.values(value)) take(v, time)
    }
  }
  for (const f of files) {
    const raw = fs.readFileSync(f, 'utf8')
    if (!raw.includes(MARK)) continue
    if (!f.endsWith('.jsonl')) { take(raw, fs.statSync(f).mtimeMs); continue }
    for (const line of raw.split('\n')) {
      if (!line.includes(MARK)) continue
      try { const j = JSON.parse(line); take(j.message?.content, Date.parse(j.timestamp)) } catch { /* a line still being written */ }
    }
  }
  return parts.sort((a, b) => a.time - b.time)
}

/** The newest complete run: part 0, then each next part, each taken after the one before. */
function latestSnapshot(sectionId) {
  const parts = readParts(sectionId)
  const starts = parts.filter((p) => p.from === 0)
  if (!starts.length) throw new Error(`No snapshot of ${sectionId} in the last 6 hours. Run snapshot.js with use_figma first.`)
  const start = starts.at(-1)
  const items = decode(start.data)
  let last = start
  while (last.next !== null) {
    const next = parts.filter((p) => p.from === last.next && p.time >= start.time).at(-1)
    if (!next) throw new Error(`The snapshot is not complete: run snapshot.js again with FROM = ${last.next}.`)
    items.push(...decode(next.data)); last = next
  }
  return { file: start.file, sectionId, section: start.section, takenAt: new Date(start.time).toISOString(), items }
}

const dirFor = (file) => path.join(STORE, file)
const fileFor = (s) => path.join(dirFor(s.file), `${s.sectionId.replace(/\W/g, '-')}.json`)

const FIELDS = ['text', 'comp', 'props', 'inner', 'name', 'hidden', 'style', 'fill', 'stroke', 'radius', 'gap', 'pad', 'dir', 'align', 'x', 'y']
const LABEL = { comp: 'component', props: 'variant', inner: 'variant inside the component', style: 'text style', fill: 'colour', stroke: 'border', pad: 'padding', dir: 'direction', align: 'alignment', x: 'x position', y: 'y position', at: 'order', w: 'width', h: 'height' }
const show = (v) => (v === undefined ? 'none' : JSON.stringify(v))

export function diff(before, after) {
  const lines = []
  const repeated = new Map()
  const A = new Map(before.items.map((i) => [i.id, i]))
  const B = new Map(after.items.map((i) => [i.id, i]))
  const callouts = [], screens = []
  for (const i of before.items) if (!B.has(i.id)) lines.push(`- Deleted ${i.kind}: ${i.name} (${i.id})`)
  for (const i of after.items) if (!A.has(i.id)) lines.push(`- New ${i.kind}: ${i.name} (${i.id})${i.kind === 'callout' ? `\n  text: ${show(i.nodes[0].text)}` : ''}`)
  for (const b of after.items) {
    const a = A.get(b.id)
    if (!a) continue
    const found = []
    if (a.x !== b.x || a.y !== b.y) found.push({ what: `moved on the canvas from ${a.x}, ${a.y} to ${b.x}, ${b.y}` })
    const na = new Map(a.nodes.map((n) => [n.id, n]))
    const nb = new Map(b.nodes.map((n) => [n.id, n]))
    const gone = (m, n) => !m.has(n.id)
    // Only the top of a removed or added group: its layers go with it.
    for (const n of a.nodes) if (gone(nb, n) && !(n.in && na.has(n.in) && gone(nb, na.get(n.in)))) found.push({ what: `removed ${n.comp ?? n.type} "${n.name}"${n.text ? ` ${show(n.text)}` : ''}`, group: true })
    for (const n of b.nodes) if (gone(na, n) && !(n.in && nb.has(n.in) && gone(na, nb.get(n.in)))) found.push({ what: `added ${n.comp ?? n.type} "${n.name}"${n.props ? ` {${n.props}}` : ''}${n.text ? ` ${show(n.text)}` : ''}`, group: true })
    for (const n of b.nodes) {
      const o = na.get(n.id)
      if (!o) continue
      const changed = FIELDS.filter((f) => o[f] !== n[f])
      // An order change counts only when the same siblings changed places.
      if (o.in === n.in && o.at !== n.at && siblings(a, o.in) === siblings(b, n.in)) changed.push('at')
      if (o.in !== n.in) found.push({ what: `"${n.name}" moved into another layer`, group: true })
      for (const f of changed) found.push({ what: `"${n.name}" ${LABEL[f] ?? f}: ${show(o[f])} → ${show(n[f])}`, group: true })
    }
    // Size follows from other edits (text, padding), so report it only when nothing else changed.
    if (!found.length) for (const n of b.nodes) {
      const o = na.get(n.id)
      if (o && (o.w !== n.w || o.h !== n.h)) { found.push({ what: `"${n.name}" size: ${o.w}×${o.h} → ${n.w}×${n.h}`, group: true }); break }
    }
    if (!found.length) continue
    for (const f of found) if (f.group) repeated.set(f.what, [...(repeated.get(f.what) ?? []), b.name])
    ;(b.kind === 'callout' ? callouts : screens).push({ item: b, found })
  }
  const many = [...repeated].filter(([, where]) => where.length > 1)
  const single = (f) => !(f.group && repeated.get(f.what).length > 1)
  const total = lines.length + callouts.length + screens.length
  const md = [`# Changes in Figma: ${after.section}`, '', `File ${after.file}, section ${after.sectionId}. Delivered ${before.takenAt}, checked ${after.takenAt}.`, '']
  if (!total) md.push('No changes since delivery.')
  if (lines.length) md.push('## Added and deleted', '', ...lines, '')
  if (many.length) md.push('## Same change in more than one place', '', ...many.map(([w, where]) => `- ${w}\n  in ${where.length}: ${where.join('; ')}`), '')
  for (const [title, set] of [['Callouts', callouts], ['Screens', screens]]) {
    const rows = set.map(({ item, found }) => [item, found.filter(single)]).filter(([, f]) => f.length)
    if (rows.length) md.push(`## ${title}`, '', ...rows.flatMap(([item, f]) => [`### ${item.name} (${item.id})`, ...f.map((x) => `- ${x.what}`), '']))
  }
  return { total, md: md.join('\n').trimEnd() + '\n' }
}
const siblings = (item, parent) => item.nodes.filter((n) => n.in === parent).map((n) => n.id).sort().join()

function main([cmd, sectionId]) {
  if (cmd === 'status') {
    if (!fs.existsSync(STORE)) return console.log('No baselines yet.')
    for (const d of fs.readdirSync(STORE)) for (const f of fs.readdirSync(path.join(STORE, d))) if (f.endsWith('.json')) {
      const s = JSON.parse(fs.readFileSync(path.join(STORE, d, f), 'utf8'))
      console.log(`${s.section}: file ${s.file}, section ${s.sectionId}, ${s.items.length} items, delivered ${s.takenAt}`)
    }
    return
  }
  if (!['baseline', 'diff'].includes(cmd) || !/^\d+:\d+$/.test(sectionId ?? '')) throw new Error('Usage: learn.mjs baseline|diff <sectionId> | status')
  const now = latestSnapshot(sectionId)
  const f = fileFor(now)
  if (cmd === 'baseline') {
    fs.mkdirSync(path.dirname(f), { recursive: true })
    fs.writeFileSync(f, JSON.stringify(now))
    return console.log(`Saved the delivered version of ${now.section}: ${now.items.length} items, taken ${now.takenAt}.`)
  }
  if (!fs.existsSync(f)) return console.log(`No baseline for ${now.section}. It was not shipped with figma-learn, so there is nothing to compare.`)
  const before = JSON.parse(fs.readFileSync(f, 'utf8'))
  if (before.takenAt === now.takenAt) throw new Error('The latest snapshot is the baseline itself. Run snapshot.js again first.')
  const { total, md } = diff(before, now)
  if (total) {
    const report = f.replace(/\.json$/, `.changes-${now.takenAt.slice(0, 16).replace(/\D/g, '')}.md`)
    fs.writeFileSync(report, md)
    console.log(`Report: ${report}\n`)
  }
  console.log(md)
}
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { main(process.argv.slice(2)) } catch (e) { console.error(e.message); process.exit(1) }
}
