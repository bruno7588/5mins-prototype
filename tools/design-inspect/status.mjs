#!/usr/bin/env node
/*
 * Design Inspect status, run by Claude Code while it handles a request from the overlay:
 *
 *   node tools/design-inspect/status.mjs working  <id>
 *   node tools/design-inspect/status.mjs done     <id> "What changed, in one line"
 *   node tools/design-inspect/status.mjs question <id> "What Claude asked in chat"
 *   node tools/design-inspect/status.mjs skipped  <id> "Why nothing changed"
 *
 * Each call appends a line to .design-inspect/status.jsonl; the dev server relays it to
 * the browser, where the Claude queue and the comment pins show it.
 *
 * `working` and `done` also take a git checkpoint of the working tree (a tree object made
 * with a temporary index, so the real index, the branch and the files are untouched).
 * The difference between the two is exactly what this request changed, which is what
 * the overlay's Undo reverses (see vite-plugin.ts, design-inspect:undo).
 */
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const dir = path.join(root, '.design-inspect')
const STATES = ['working', 'done', 'question', 'skipped']

const [state, id, ...rest] = process.argv.slice(2)
if (!STATES.includes(state) || !/^[\w-]+$/.test(id ?? '')) {
  console.error(`Usage: node tools/design-inspect/status.mjs <${STATES.join('|')}> <request id> [note]`)
  process.exit(1)
}
const note = rest.join(' ').trim() || undefined

const git = (args, env) => execFileSync('git', args, { cwd: root, env, encoding: 'utf8' }).trim()

/** The whole working tree (tracked and untracked, minus ignored files) as a git tree id. */
function snapshot() {
  const index = path.join(dir, `index-${process.pid}`)
  // Start from a copy of the real index, so only files changed since are hashed again.
  try {
    fs.copyFileSync(path.resolve(root, git(['rev-parse', '--git-path', 'index'])), index)
  } catch {
    // No index yet: git builds one from scratch.
  }
  const env = { ...process.env, GIT_INDEX_FILE: index }
  try {
    git(['add', '-A', '--', '.'], env)
    return git(['write-tree'], env)
  } finally {
    fs.rmSync(index, { force: true })
  }
}

fs.mkdirSync(path.join(dir, 'checkpoints'), { recursive: true })
const checkpoint = path.join(dir, 'checkpoints', `${id}.json`)
const line = { id, state, note, ts: new Date().toISOString() }

if (state === 'working') {
  fs.writeFileSync(checkpoint, JSON.stringify({ before: snapshot() }))
}
if (state === 'done') {
  let before
  try {
    before = JSON.parse(fs.readFileSync(checkpoint, 'utf8')).before
  } catch {
    // `working` was never reported: the status still shows, without Undo.
  }
  const after = snapshot()
  const files = before ? git(['diff', '--name-only', before, after]).split('\n').filter(Boolean) : []
  fs.writeFileSync(checkpoint, JSON.stringify({ before, after }))
  Object.assign(line, { files, undoable: files.length > 0 })
}

fs.appendFileSync(path.join(dir, 'status.jsonl'), JSON.stringify(line) + '\n')
console.log(`Design Inspect: ${id} is ${state}${line.files ? ` (${line.files.length} file${line.files.length === 1 ? '' : 's'} changed)` : ''}`)
