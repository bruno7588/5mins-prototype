import { Extension, Node, mergeAttributes, ReactNodeViewRenderer } from '@tiptap/react'
import { Plugin, PluginKey } from '@tiptap/pm/state'
import type { Node as PMNode } from '@tiptap/pm/model'
import { EMAIL_IMAGES, EMAIL_LOGOS, FIELDS, JOINED_LINE, JOINED_PHOTOS, type EmailImageKey, type EmailLogoKey, type FieldKey } from './emailContent'
import LockedBlockView from './LockedBlockView'

/* Tiptap pieces for the email editor (D5): personal fields as one-unit inline
   tokens, the locked button or course card, and the single-line subject. */

/** A personal field. Counts as its visible label (D4) and deletes as one unit. */
export const FieldNode = Node.create({
  name: 'field',
  group: 'inline',
  inline: true,
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      key: {
        default: 'first_name',
        parseHTML: (el) => el.getAttribute('data-field'),
        renderHTML: (attrs) => ({ 'data-field': attrs.key }),
      },
    }
  },

  parseHTML() {
    return [{ tag: 'span[data-field]' }]
  },

  renderHTML({ node, HTMLAttributes }) {
    return ['span', mergeAttributes(HTMLAttributes, { class: 'eed-field' }), labelOf(node)]
  },

  renderText({ node }) {
    return labelOf(node)
  },
})

const labelOf = (node: PMNode) => FIELDS[node.attrs.key as FieldKey]?.label ?? ''

const countLocked = (doc: PMNode) => {
  let n = 0
  doc.descendants((node) => {
    if (node.type.name === 'lockedBlock') n++
    return node.isBlock
  })
  return n
}

/** The button (welcome) or course card (reminders) 5Mins always sends. Admins
    write above and below it; no edit, cut, paste or select-all can remove or
    duplicate it. */
export const LockedBlockNode = Node.create({
  name: 'lockedBlock',
  group: 'block',
  atom: true,
  selectable: false,
  draggable: false,

  addAttributes() {
    return {
      kind: {
        default: 'button',
        parseHTML: (el) => el.getAttribute('data-locked-block'),
        renderHTML: (attrs) => ({ 'data-locked-block': attrs.kind }),
      },
    }
  },

  parseHTML() {
    return [{ tag: 'div[data-locked-block]' }]
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', HTMLAttributes]
  },

  renderText() {
    return ''
  },

  addNodeView() {
    return ReactNodeViewRenderer(LockedBlockView)
  },

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey('lockedBlockGuard'),
        // Pasting can't add a second block.
        filterTransaction: (tr, state) =>
          !tr.docChanged || countLocked(tr.doc) <= countLocked(state.doc),
        // Deleting text around it (select-all, cut) puts the block back where it was.
        appendTransaction: (trs, oldState, newState) => {
          if (countLocked(newState.doc) >= countLocked(oldState.doc)) return null
          let oldPos = -1
          let block: PMNode | null = null
          oldState.doc.forEach((node, offset) => {
            if (node.type.name === 'lockedBlock') {
              oldPos = offset
              block = node
            }
          })
          const lost = block as PMNode | null
          if (!lost) return null
          let pos = oldPos
          trs.forEach((t) => {
            pos = t.mapping.map(pos)
          })
          const $pos = newState.doc.resolve(Math.min(pos, newState.doc.content.size))
          const at = $pos.depth > 0 ? $pos.before(1) : $pos.pos
          const tr = newState.tr.insert(at, lost)
          if (at === 0) tr.insert(0, newState.schema.nodes.paragraph.create())
          return tr
        },
      }),
    ]
  },
})

/** A 5Mins image in the message (welcome email). Moves and deletes as one unit;
    its picture and alt text come from EMAIL_IMAGES, not the admin. */
export const EmailImageNode = Node.create({
  name: 'emailImage',
  group: 'block',
  atom: true,
  selectable: true,
  draggable: false,

  addAttributes() {
    return {
      key: {
        default: 'coaches',
        parseHTML: (el) => el.getAttribute('data-email-image'),
        renderHTML: (attrs) => ({ 'data-email-image': attrs.key }),
      },
    }
  },

  parseHTML() {
    return [{ tag: 'img[data-email-image]' }, { tag: 'div[data-email-image="joined"]' }]
  },

  renderHTML({ node, HTMLAttributes }) {
    // Colleagues' photos (3-day invite reminder): sample photos and the joined line.
    if (node.attrs.key === 'joined')
      return [
        'div',
        mergeAttributes(HTMLAttributes, { class: 'email-joined' }),
        ['span', { class: 'email-joined__photos' }, ...JOINED_PHOTOS.map((src) => ['img', { src, alt: '' }])],
        ['span', { class: 'email-joined__line' }, JOINED_LINE],
      ]
    const image = EMAIL_IMAGES[node.attrs.key as EmailImageKey]
    return ['img', mergeAttributes(HTMLAttributes, { src: image?.src, alt: image?.alt ?? '' })]
  },

  renderText() {
    return ''
  },
})

/** A sign-in logo inside a line of text (invitation email). Deletes as one unit; its
    picture comes from EMAIL_LOGOS, so admins can remove it but can't replace it. */
export const EmailLogoNode = Node.create({
  name: 'emailLogo',
  group: 'inline',
  inline: true,
  atom: true,
  selectable: true,
  draggable: false,

  addAttributes() {
    return {
      key: {
        default: 'google',
        parseHTML: (el) => el.getAttribute('data-email-logo'),
        renderHTML: (attrs) => ({ 'data-email-logo': attrs.key }),
      },
    }
  },

  parseHTML() {
    return [{ tag: 'img[data-email-logo]' }]
  },

  renderHTML({ node, HTMLAttributes }) {
    const logo = EMAIL_LOGOS[node.attrs.key as EmailLogoKey]
    return ['img', mergeAttributes(HTMLAttributes, { src: logo?.src, alt: logo?.alt ?? '' })]
  },

  renderText() {
    return ''
  },
})

/** The subject is one plain line: text, emoji and fields only. */
export const SubjectDocument = Node.create({
  name: 'doc',
  topNode: true,
  content: 'paragraph',
})

export const SingleLine = Extension.create({
  name: 'singleLine',
  addKeyboardShortcuts() {
    return { Enter: () => true, 'Shift-Enter': () => true }
  },
})

/** Visible characters, with each field counted as its label (D4). */
export const visibleLength = (text: string) => text.replace(/\n/g, '').length
