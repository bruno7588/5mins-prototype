#!/usr/bin/env node
/*
 * Open prototype comments, for Claude Code to work on (`/inspect comments`):
 *
 *   node tools/design-inspect/comments.mjs            every page
 *   node tools/design-inspect/comments.mjs /people    one page (its route)
 *
 * Reads the live comments API (COMMENTS_API overrides it, for a local test copy), keeps
 * the unresolved threads, saves each stored page picture to .design-inspect/shots/ and
 * prints one Markdown block per thread. The number is the one on the pin.
 *
 * Report progress on a thread with its status id, so its pin shows it on the local dev
 * server:  node tools/design-inspect/status.mjs working c-<comment id> "Comment 12: …"
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const API = process.env.COMMENTS_API ?? 'https://5mins-prototype.vercel.app/api/comments'
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const shots = path.join(root, '.design-inspect', 'shots')
const route = process.argv[2]

const res = await fetch(`${API}?all=1`)
if (!res.ok) {
  console.error(`Could not read comments: ${res.status} ${res.statusText}`)
  process.exit(1)
}
const { comments } = await res.json()
// The page numbers pins the same way: every top-level comment, oldest first, across pages.
const roots = comments.filter((c) => !c.parentId)
const open = roots
  .map((c, i) => ({ c, number: i + 1 }))
  .filter(({ c }) => !c.resolved && (!route || c.route === route))

if (!open.length) {
  console.log(route ? `No open comments on ${route}.` : 'No open comments.')
  process.exit(0)
}

fs.mkdirSync(shots, { recursive: true })
const out = [`# ${open.length} open comment${open.length === 1 ? '' : 's'}${route ? ` on ${route}` : ''}`]
for (const { c, number } of open) {
  let shot = null
  if (c.hasImage) {
    const r = await fetch(`${API}?image=${encodeURIComponent(c.id)}`)
    const image = r.ok ? (await r.json()).image : null
    if (image?.startsWith('data:image/jpeg;base64,')) {
      shot = path.join(shots, `comment-${c.id}.jpg`)
      fs.writeFileSync(shot, Buffer.from(image.slice(23), 'base64'))
    }
  }
  const replies = comments.filter((r) => r.parentId === c.id)
  const lines = [
    `## Comment ${number} · ${c.route}`,
    `- Status id: \`c-${c.id}\``,
    `- By ${c.author}, ${new Date(c.createdAt).toLocaleString('en-GB')}${c.place ? ` · in ${c.place}` : ''}`,
    c.anchor && `- Pinned to: \`${c.anchor.selector}\`${c.anchor.text ? ` (text then: "${c.anchor.text}")` : ''}`,
    c.steps?.length && `- Reached by ${c.steps.length} click${c.steps.length === 1 ? '' : 's'} (a drawer, modal or step): ${c.steps.map((s) => `\`${s}\``).join(' → ')}`,
    `- Window ${c.viewport.w}×${c.viewport.h}, ${c.theme} mode`,
    shot && `- Picture when posted: ${path.relative(root, shot)}`,
    c.suggestion && `- Suggested text: "${c.suggestion.before}" → "${c.suggestion.after}"`,
    c.text && `- Comment: ${c.text}`,
    ...replies.map((r) => `- Reply by ${r.author}: ${r.text}`),
  ]
  out.push(`\n${lines.filter(Boolean).join('\n')}`)
}
console.log(out.join('\n'))
