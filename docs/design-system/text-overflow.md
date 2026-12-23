---
name: 5mins-text-overflow
description: What happens when text is longer than its container - make room first, then cut after a whole word with one "…" character, and show the full text on hover and keyboard focus. TruncatedText component, lines per surface, and what is never cut. Use for any title, name, description, email or table cell that holds user content.
---

# Text overflow

What happens when text is longer than its container.

**Code:** `import TruncatedText from '@/components/TruncatedText/TruncatedText'`
**Figma:** no component. Use the text layer's Truncate text setting with the same number of lines. Figma can cut inside a word; the code does not.
**Last verified:** 2026-12-23

## Usage

**Intent:** a person can always tell two items apart, and can always read the full text.

**In this order:**
1. **Make room.** Give the text the free width, or let it wrap.
2. **Cut it** with `TruncatedText`, when more lines would break the layout.
3. **Show the full text** on hover and keyboard focus. `TruncatedText` does this.

**Use when:** the text comes from a person or a customer (course and program titles, names, emails, descriptions) and its space is limited.

**Don't use when:** the text must be read in full. Let it wrap.

**Never cut:**
- Buttons, tabs, chips that are labels, field labels and menu items. Write shorter copy.
- Errors, warnings, alerts, dialogs and helper text.
- Numbers, dates, scores, prices and status badges. A cut number is a wrong number.
- The title of the page, drawer or dialog that a person has opened.

**Do:**
- Cut after a whole word: "Fire safety…", not "Fire safety aw…".
- Use the single character `…`, with no space before it. Never type three periods. This also applies to placeholders and loading text ("Uploading file…").
- Put the words that differ first: "Fire safety: kitchen", not "Course about fire safety: kitchen".
- Test with a long title, a short column and the 1024px width.

**Don't:**
- Write `text-overflow: ellipsis` or `-webkit-line-clamp` in new CSS. Both can cut inside a word, and neither shows the full text.
- Cut text in JavaScript with a fixed number of characters.
- Add a native `title` attribute. It does not show on keyboard focus.

**Canonical spec:**

```tsx
<h3 className="course-card__title">
  <TruncatedText lines={2}>{course.title}</TruncatedText>
</h3>
```

## Figma to code

| Figma property | Figma values | React prop | Prop values | Notes |
|---|---|---|---|---|
| Truncate text, max lines | 1, 2, 3 | `lines` | `1` (default), `2`, `3` | Put it inside the element that has the text style |

- **Code only:** the Tooltip with the full text. It uses the Tooltip component (`alerts-toast.md`).

## Lines for each surface

The component doc wins if it gives a number.

| Surface | Lines |
|---|---|
| Table: a name, in a row with a thumbnail or a two-line cell | 2 (the row does not get taller) |
| Table: other text, emails | 1 |
| Card title | 2, or 3 on lesson and course cards |
| Card description | 2 |
| Banner title | 2 |

## Behaviour

- **One word longer than the line** (an email, a link): there is no word end, so it is cut where the space ends. If this happens to normal words, the container is too narrow: make room.
- **Tooltip:** shows only when the text is cut. It opens on hover, and when the link, button or row around the text has keyboard focus.
- **Mobile app:** no tooltip. The full text must be on the screen that the item opens.
- **Screen readers, search and copy** always get the full text, because it stays in the page.
- **Resize:** the cut updates when the container changes width.
