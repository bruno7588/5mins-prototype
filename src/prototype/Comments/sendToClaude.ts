import { locate, textLeaf } from './commentAnchor'
import { captureElement } from './capturePage'
import type { PrototypeComment } from './useComments'

/* Hands a comment thread to the running Claude Code session through the Design Inspect
   bridge (tools/design-inspect): the same request the Inspect overlay sends, built from
   the element the comment is pinned to, with the thread as the instruction. It goes
   through the Claude queue (src/dev/DesignInspect/claudeQueue), and the pin shows its
   progress. Dev only, since the bridge lives on the local dev server. */

export const canSendToClaude = import.meta.env.DEV && !!import.meta.hot

/** "Change the text …" for a comment's suggestion, in the words Edit Text uses. */
const suggestionLine = (c: PrototypeComment) =>
  c.suggestion
    ? `Change the text "${c.suggestion.before}" to "${c.suggestion.after}". Use this exact wording; the reviewer typed it as a suggestion.`
    : null

export async function sendToClaude(root: PrototypeComment, replies: PrototypeComment[], number: number) {
  if (!canSendToClaude) return
  const [{ buildRequest }, queue] = await Promise.all([
    import('@/dev/DesignInspect/inspect'),
    import('@/dev/DesignInspect/claudeQueue'),
  ])
  // The pinned element, or the page itself when the anchor no longer resolves.
  const at = locate(root.anchor, root.suggestion?.after)
  const el = at?.el ?? document.querySelector('main') ?? document.body
  const thread = [root, ...replies]
    .filter((c) => c.text)
    .map((c) => `${c.author} (${new Date(c.createdAt).toLocaleString('en-GB')}): ${c.text}`)
  const outdated = at?.outdated ? 'The element changed after this comment; the pin may point at the wrong element.' : null
  const instruction = ['Feedback from a prototype comment, forwarded by Bruno.', suggestionLine(root), outdated, ...thread]
    .filter(Boolean)
    .join('\n')
  const req = { ...buildRequest(el, instruction), source: 'comment', commentId: root.id, route: root.route }
  const label = `Comment ${number}`
  const item = { id: req.id, kind: 'comment' as const, label, instruction: root.text || `"${root.suggestion?.before}" → "${root.suggestion?.after}"`, commentId: root.id }
  const shot = at ? captureElement(at.el, { x: at.x, y: at.y }) : undefined
  await queue.sendNow(item, req, shot)
}

/**
 * Applies a comment's suggested text to the source file at once, as Edit Text does: the
 * dev server writes the exact text when it can place it, otherwise Claude gets the
 * request. Returns false when the text on the page is no longer the "before" text.
 */
export async function applySuggestion(root: PrototypeComment, number: number): Promise<boolean> {
  const s = root.suggestion
  const hot = import.meta.hot
  if (!canSendToClaude || !s || !hot) return false
  const at = locate(root.anchor, s.after)
  const leaf = at ? textLeaf(at.el) : null
  if (!leaf || leaf.textContent?.replace(/\s+/g, ' ').trim() !== s.before) return false
  const [{ buildRequest }, queue] = await Promise.all([
    import('@/dev/DesignInspect/inspect'),
    import('@/dev/DesignInspect/claudeQueue'),
  ])
  const req = { ...buildRequest(leaf, suggestionLine(root)!), source: 'comment', commentId: root.id, route: root.route }
  queue.track({ id: req.id, kind: 'text', label: `Comment ${number}`, instruction: `"${s.before}" → "${s.after}"`, commentId: root.id })
  hot.send('design-inspect:text', {
    id: req.id,
    source: req.target.source,
    tag: req.target.tag,
    ancestry: req.target.ancestry.map((a) => a.source),
    before: s.before,
    after: s.after,
    request: req,
  })
  return true
}
