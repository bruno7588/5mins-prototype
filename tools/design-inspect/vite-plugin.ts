import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import type * as Babel from '@babel/core'
import type { PluginObj, PluginPass } from '@babel/core'
import type { Plugin, ViteDevServer } from 'vite'

/**
 * Design Inspect, dev only. Two halves:
 *
 *  - `inspectBabel(root)` stamps every host JSX element (`<div>`, `<button>`, ...)
 *    with `data-inspect="src/…/File.tsx:LINE:COL"` so the browser overlay can point
 *    at the exact line that rendered it. Component elements are left alone: they
 *    would receive an unknown prop and most DS components don't spread props anyway.
 *
 *  - `designInspect(root)` receives requests from the overlay over the HMR WebSocket
 *    and appends them, one JSON line each, to `.design-inspect/queue.jsonl`, which
 *    the `/inspect` skill tails from Claude Code. Text typed directly on the page is
 *    written straight into the source when it maps to exactly one place (see
 *    `applyText`); anything else goes to the queue for Claude, wording verbatim.
 *
 *  A request can carry a picture of its element (a JPEG data URL). The picture is saved to
 *  `.design-inspect/shots/<id>.jpg`, and the queued line carries that path. Claude reports
 *  progress with `tools/design-inspect/status.mjs`, which appends to
 *  `.design-inspect/status.jsonl`; new lines go to the browser as `design-inspect:status`.
 *  Undo reverses the git checkpoint that script recorded for the request.
 */

export const ATTR = 'data-inspect'
export const QUEUE_FILE = '.design-inspect/queue.jsonl'
/** Heartbeat touched every second by tools/design-inspect/wait.sh while Claude waits for requests. */
export const LISTENING_FILE = '.design-inspect/listening'
const SHOTS_DIR = '.design-inspect/shots'
const STATUS_FILE = '.design-inspect/status.jsonl'
const CHECKPOINTS_DIR = '.design-inspect/checkpoints'
const JPEG = 'data:image/jpeg;base64,'
const SAFE_ID = /^[\w-]+$/
/* The waiter exits while Claude applies a batch and is relaunched afterwards, so the
   heartbeat can pause for a few minutes without anyone having stopped listening. */
const LISTENING_GRACE_MS = 5 * 60 * 1000

function isListening(root: string): boolean {
  try {
    return Date.now() - fs.statSync(path.join(root, LISTENING_FILE)).mtimeMs < LISTENING_GRACE_MS
  } catch {
    return false
  }
}

export function inspectBabel(root: string) {
  return function inspectBabelPlugin({ types: t }: typeof Babel): PluginObj<PluginPass> {
    return {
      name: 'design-inspect-source',
      visitor: {
        JSXOpeningElement(p, state) {
          const name = p.node.name
          if (!t.isJSXIdentifier(name) || !/^[a-z]/.test(name.name)) return
          if (p.node.attributes.some((a) => t.isJSXAttribute(a) && t.isJSXIdentifier(a.name) && a.name.name === ATTR)) return
          const filename = state.filename
          if (!filename || !p.node.loc) return
          const rel = path.relative(root, filename).split(path.sep).join('/')
          if (!rel.startsWith('src/') || rel.startsWith('src/dev/')) return
          const { line, column } = p.node.loc.start
          p.node.attributes.push(
            t.jsxAttribute(t.jsxIdentifier(ATTR), t.stringLiteral(`${rel}:${line}:${column + 1}`)),
          )
        },
      },
    }
  }
}

interface TextEdit {
  id?: string
  /** `src/…/File.tsx:LINE:COL` of the edited element. */
  source?: string
  tag?: string
  /** Sources of the stamped ancestors, for text passed in as children from another file. */
  ancestry?: string[]
  before: string
  after: string
  /** Full inspect request, queued for Claude when the text can't be written directly. */
  request: Record<string, unknown>
}

interface AppliedEdit {
  file: string
  index: number
  before: string
  after: string
}

const QUOTES = `'"\``

/**
 * Where `len` chars at `i` sit: inside a string literal (returns the quote) or as
 * whole JSX text between tags/expressions (`jsx`). Anything else (part of a longer
 * string, an identifier, a comment) is not a safe place to write.
 */
function contextAt(code: string, i: number, len: number): string | null {
  const prev = code[i - 1]
  if (QUOTES.includes(prev) && code[i + len] === prev) return prev
  const b = code.slice(Math.max(0, i - 200), i).trimEnd().slice(-1)
  const a = code.slice(i + len, i + len + 200).trimStart()[0]
  if ((b === '>' || b === '}') && (a === '<' || a === '{')) return 'jsx'
  return null
}

/** Whether `after` can go in that context without breaking the syntax. */
function fits(ctx: string, after: string): boolean {
  if (ctx === 'jsx') return !/[{}<>]/.test(after)
  if (after.includes('\\') || after.includes(ctx)) return false
  return ctx === '`' ? !after.includes('${') : !after.includes('\n')
}

/** A `src/…:LINE:COL` stamp resolved to its file, contents and the tag's offset. */
function readSource(root: string, source: string | undefined) {
  const [rel, lineStr, colStr] = (source ?? '').split(':')
  const file = path.resolve(root, rel ?? '')
  if (!rel || !file.startsWith(path.join(root, 'src') + path.sep) || !fs.existsSync(file)) return null
  const code = fs.readFileSync(file, 'utf8')
  const lines = code.split('\n')
  const line = Math.min(Math.max(1, Number(lineStr) || 1), lines.length)
  const open = lines.slice(0, line - 1).reduce((n, l) => n + l.length + 1, 0) + Math.max(0, Number(colStr) - 1)
  return { file, code, open }
}

function hitsIn(code: string, text: string) {
  const hits: { i: number; ctx: string }[] = []
  for (let i = code.indexOf(text); i !== -1; i = code.indexOf(text, i + 1)) {
    const ctx = contextAt(code, i, text.length)
    if (ctx) hits.push({ i, ctx })
  }
  return hits
}

/**
 * Write a text edit into the source. In the element's own file: the match between
 * its opening and closing tag, or else the file's only match that reads like copy
 * (a space or a capital), so a key like 'completed' shown through a lookup is never
 * rewritten by mistake. Failing that, text handed down as children (a DS Button's
 * label, a dropdown trigger's content) is looked for as JSX text in the ancestors'
 * files, again only when it's the one match there. Returns null when unsure.
 */
function applyText(root: string, edit: TextEdit): AppliedEdit | null {
  if (!edit.before) return null
  const looksLikeCopy = /\s|[A-Z]/.test(edit.before)
  let target: { file: string; code: string; i: number; ctx: string } | null = null

  const own = readSource(root, edit.source)
  if (own) {
    const hits = hitsIn(own.code, edit.before)
    const close = edit.tag ? own.code.indexOf(`</${edit.tag}`, own.open) : -1
    const inside = hits.filter((h) => h.i > own.open && close !== -1 && h.i < close)
    const pick = inside.length === 1 ? inside[0] : hits.length === 1 && looksLikeCopy ? hits[0] : null
    if (pick) target = { file: own.file, code: own.code, ...pick }
  }
  for (const source of target || !looksLikeCopy ? [] : edit.ancestry ?? []) {
    const up = readSource(root, source)
    if (!up || up.file === own?.file) continue
    const jsx = hitsIn(up.code, edit.before).filter((h) => h.ctx === 'jsx')
    if (jsx.length === 1) {
      target = { file: up.file, code: up.code, ...jsx[0] }
      break
    }
  }
  if (!target || !fits(target.ctx, edit.after)) return null

  const { file, code, i } = target
  fs.writeFileSync(file, code.slice(0, i) + edit.after + code.slice(i + edit.before.length))
  return { file, index: i, before: edit.before, after: edit.after }
}

/* Runs before React loads. React hands its dev-only DevTools functions (overrideProps,
   used by the Edit panel's variant switcher) to `__REACT_DEVTOOLS_GLOBAL_HOOK__`; this
   keeps a copy in `__designInspectRenderers`. It creates a minimal hook when neither
   React DevTools nor React Refresh has made one yet, and wraps `inject` either way. */
const RENDERER_HOOK = `(() => {
  const found = (window.__designInspectRenderers = [])
  let hook = window.__REACT_DEVTOOLS_GLOBAL_HOOK__
  if (!hook) {
    let id = 0
    hook = window.__REACT_DEVTOOLS_GLOBAL_HOOK__ = {
      renderers: new Map(), supportsFiber: true,
      inject(r) { this.renderers.set(++id, r); return id },
      onCommitFiberRoot() {}, onCommitFiberUnmount() {}, onPostCommitFiberRoot() {}, checkDCE() {},
    }
  }
  const inject = hook.inject
  hook.inject = function (r) { found.push(r); return inject.apply(this, arguments) }
})()`

export function designInspect(root: string): Plugin {
  return {
    name: 'design-inspect',
    apply: 'serve',
    transformIndexHtml: () => [{ tag: 'script', children: RENDERER_HOOK, injectTo: 'head-prepend' }],
    configureServer(server: ViteDevServer) {
      // Anyone on the network could inject instructions into a LAN-exposed dev server,
      // so Send is refused (Copy still works) whenever --host opens it up.
      const host = server.config.server.host
      const exposed = host !== undefined && host !== false && host !== 'localhost' && host !== '127.0.0.1'
      if (exposed) {
        server.config.logger.warn(
          '[design-inspect] Dev server is exposed to the network (--host); "Send to Claude" is disabled, Copy still works.',
        )
      }
      const file = path.join(root, QUEUE_FILE)
      /* One JSON line per request. A picture goes to its own file, so the queue stays
         readable and Claude opens the image only when it needs it. */
      const toLine = (payload: { id?: string; screenshot?: unknown }) => {
        const { screenshot, ...rest } = payload
        let shot: string | undefined
        if (typeof screenshot === 'string' && screenshot.startsWith(JPEG) && SAFE_ID.test(payload.id ?? '')) {
          shot = `${SHOTS_DIR}/${payload.id}.jpg`
          fs.mkdirSync(path.join(root, SHOTS_DIR), { recursive: true })
          fs.writeFileSync(path.join(root, shot), Buffer.from(screenshot.slice(JPEG.length), 'base64'))
        }
        return JSON.stringify({ ...rest, ...(shot && { screenshot: shot }), ts: new Date().toISOString() }) + '\n'
      }
      const enqueue = (payloads: { id?: string }[], client: { send: (event: string, data: unknown) => void }) => {
        if (exposed) {
          for (const p of payloads) client.send('design-inspect:refused', { id: p?.id, reason: 'network-exposed' })
          return
        }
        fs.mkdirSync(path.dirname(file), { recursive: true })
        // One append, so the waiter takes the whole batch in one go.
        fs.appendFileSync(file, payloads.map(toLine).join(''))
        const listening = isListening(root)
        for (const p of payloads) client.send('design-inspect:queued', { id: p?.id, listening })
      }
      server.ws.on('design-inspect:send', (payload: { id?: string }, client) => enqueue([payload], client))

      // Claude's progress (status.mjs): relay each new line to every open tab.
      const statusFile = path.join(root, STATUS_FILE)
      let statusRead = fs.existsSync(statusFile) ? fs.statSync(statusFile).size : 0
      fs.watchFile(statusFile, { interval: 300 }, (cur) => {
        if (cur.size < statusRead) statusRead = 0 // the file was cleared
        if (cur.size === statusRead) return
        const fd = fs.openSync(statusFile, 'r')
        const buf = Buffer.alloc(cur.size - statusRead)
        fs.readSync(fd, buf, 0, buf.length, statusRead)
        fs.closeSync(fd)
        // Keep a half-written last line for the next read.
        const complete = buf.subarray(0, buf.lastIndexOf(0x0a) + 1)
        statusRead += complete.length
        for (const l of complete.toString('utf8').split('\n').filter(Boolean)) {
          try {
            server.ws.send('design-inspect:status', JSON.parse(l))
          } catch {
            // A malformed line is skipped.
          }
        }
      })
      server.httpServer?.on('close', () => fs.unwatchFile(statusFile))

      // Undo a request Claude completed: reverse exactly the diff between its two checkpoints.
      server.ws.on('design-inspect:undo', ({ id }: { id?: string }, client) => {
        const fail = (note: string) => client.send('design-inspect:status', { id, state: 'undo-failed', note })
        if (exposed || !id || !SAFE_ID.test(id)) return fail('Undo is not available.')
        let cp: { before?: string; after?: string } = {}
        try {
          cp = JSON.parse(fs.readFileSync(path.join(root, CHECKPOINTS_DIR, `${id}.json`), 'utf8'))
        } catch {
          // No checkpoint file: handled below.
        }
        if (!cp.before || !cp.after) return fail('No checkpoint for this change. Ask Claude in chat.')
        try {
          const patch = execFileSync('git', ['diff', '--binary', cp.before, cp.after], { cwd: root })
          if (!patch.length) return fail('Nothing to undo.')
          const quiet = { cwd: root, input: patch, stdio: ['pipe', 'ignore', 'ignore'] as ('pipe' | 'ignore')[] }
          execFileSync('git', ['apply', '-R', '--check'], quiet)
          execFileSync('git', ['apply', '-R'], quiet)
          client.send('design-inspect:status', { id, state: 'undone' })
        } catch {
          fail('Those lines changed since. Ask Claude in chat.')
        }
      })

      // Direct text edits, kept per id so the overlay's Undo can put the old wording back.
      const applied = new Map<string, AppliedEdit>()
      server.ws.on('design-inspect:text', (edit: TextEdit, client) => {
        if (exposed) {
          client.send('design-inspect:refused', { id: edit?.id, reason: 'network-exposed' })
          return
        }
        const done = applyText(root, edit)
        if (done && edit.id) {
          applied.set(edit.id, done)
          client.send('design-inspect:text-saved', { id: edit.id, source: path.relative(root, done.file) })
          return
        }
        fs.mkdirSync(path.dirname(file), { recursive: true })
        fs.appendFileSync(file, JSON.stringify({ ...edit.request, ts: new Date().toISOString() }) + '\n')
        const listening = isListening(root)
        client.send('design-inspect:queued', { id: edit?.id, listening })
      })

      server.ws.on('design-inspect:text-undo', ({ id }: { id: string }, client) => {
        const done = applied.get(id)
        if (!done) return
        const code = fs.readFileSync(done.file, 'utf8')
        // Only if the file still holds our wording at that spot; a later edit wins.
        if (code.slice(done.index, done.index + done.after.length) !== done.after) {
          client.send('design-inspect:text-undo-failed', { id })
          return
        }
        fs.writeFileSync(done.file, code.slice(0, done.index) + done.before + code.slice(done.index + done.after.length))
        applied.delete(id)
        client.send('design-inspect:text-undone', { id })
      })
    },
  }
}
