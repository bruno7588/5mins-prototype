// figma-conventions audit. Run with use_figma after replacing SECTION_ID.
// Read-only: it changes nothing. Walks frames you built (skips instance internals).
const SECTION_ID = 'SECTION_ID';

const sec = await figma.getNodeByIdAsync(SECTION_ID);
if (!sec) throw new Error('Section not found: ' + SECTION_ID);
let page = sec; while (page.type !== 'PAGE') page = page.parent;
await figma.setCurrentPageAsync(page);

const SCREEN_NAME = /^.+ · \d{2} · .+$/;
const DEFAULT_NAME = /^(Frame|Group|Rectangle|Modal\/Full screen)( \d+)?$/;
// A non-instance layer named like a DS control is a hand-drawn copy of a Library component.
const CONTROL_NAME = /^(radio|checkbox|check box|toggle|switch|button|btn|input|text ?field|badge|tooltip|tabs?|close( button)?|file uploader|dropdown|chip)\b/i;
// Vector artwork may skip auto-layout.
const ARTWORK = /illustration|icon|confetti|tick|logo|vuesax|io5|bs\//i;
const MAX = 40;

const out = {
  noAutoLayout: [], spacers: [], defaultNames: [], unboundGap: [], unboundPadding: [], unboundRadius: [],
  rawFills: [], rawStrokes: [], unstyledText: [], nonPoppins: [], localNonProposed: [], handDrawnControls: [],
  badScreenNames: [], badScreenWidth: [], duplicateScreens: [], controlLabelSize: [], chipInForm: [], counts: { frames: 0, autoLayout: 0, instances: 0, texts: 0 },
};
const push = (list, v) => { if (list.length < MAX) list.push(v); };
const label = n => `${n.name} (${n.id})`;

// The Library component a node instantiates (set name, or component name).
async function compName(n) {
  const mc = await n.getMainComponentAsync();
  return mc ? (mc.parent && mc.parent.type === 'COMPONENT_SET' ? mc.parent.name : mc.name) : '';
}
// Slots inside an instance (drawer Form, modal Content) hold layers you built: audit them.
// Only the slots whose nearest instance ancestor is this instance, so nested ones are not walked twice.
function ownSlots(inst) {
  return inst.findAll(x => {
    if (x.type !== 'SLOT') return false;
    let q = x.parent; while (q && q.type !== 'INSTANCE') q = q.parent;
    return q && q.id === inst.id;
  });
}

async function walk(n, inForm = false) {
  if (n.type === 'INSTANCE') {
    out.counts.instances++;
    const mc = await n.getMainComponentAsync();
    const name = await compName(n);
    if (mc && !mc.remote && !/\(proposed\)/.test(name)) push(out.localNonProposed, `${label(n)} -> ${name}`);
    // Picks a person removes from a set are Badges (Icon right), never Chips (badges.md, "Badge ✕ or Chip ✕?").
    if (inForm && /^chips?$/i.test(name.trim())) push(out.chipInForm, `${label(n)} -> use Library Badge, Icon right=true`);
    for (const sl of ownSlots(n)) for (const c of sl.children) await walk(c, inForm || /form|content|body/i.test(sl.name));
    return; // never audit instance internals other than slots
  }
  // A text beside a Radio or Checkbox instance is its label: Paragraph M regular (14), as the code renders it.
  if (n.type === 'TEXT' && n.parent && 'children' in n.parent && n.fontSize !== 14) {
    for (const sib of n.parent.children) {
      if (sib.type === 'INSTANCE' && /radio|checkbox/i.test(await compName(sib) + ' ' + sib.name)) { push(out.controlLabelSize, `${label(n)} "${n.characters.slice(0, 30)}" ${String(n.fontSize)}px`); break; }
    }
  }
  if (n.type !== 'TEXT' && n.type !== 'SECTION' && CONTROL_NAME.test(n.name)) push(out.handDrawnControls, `${label(n)} ${n.type}`);
  const bv = n.boundVariables || {};
  if (n.type === 'FRAME' || n.type === 'COMPONENT') {
    out.counts.frames++;
    if (n.name === 'Spacer' || (n.children.length === 0 && /spacer/i.test(n.name))) push(out.spacers, label(n));
    if (DEFAULT_NAME.test(n.name)) push(out.defaultNames, label(n));
    if (n.layoutMode === 'NONE') {
      if (!ARTWORK.test(n.name) && n.children.length > 0) push(out.noAutoLayout, label(n));
    } else {
      out.counts.autoLayout++;
      if (n.itemSpacing && !bv.itemSpacing && n.primaryAxisAlignItems !== 'SPACE_BETWEEN') push(out.unboundGap, `${label(n)} gap=${n.itemSpacing}`);
      for (const p of ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft']) {
        if (n[p] && !bv[p]) { push(out.unboundPadding, `${label(n)} ${p}=${n[p]}`); break; }
      }
    }
    if (typeof n.cornerRadius === 'number' && n.cornerRadius > 0 && !bv.topLeftRadius) push(out.unboundRadius, `${label(n)} r=${n.cornerRadius}`);
  }
  if ('fills' in n && Array.isArray(n.fills)) {
    for (const f of n.fills) if (f.type === 'SOLID' && f.visible !== false && !(f.boundVariables && f.boundVariables.color)) { push(out.rawFills, label(n)); break; }
  }
  if ('strokes' in n && Array.isArray(n.strokes)) {
    for (const f of n.strokes) if (f.type === 'SOLID' && f.visible !== false && !(f.boundVariables && f.boundVariables.color)) { push(out.rawStrokes, label(n)); break; }
  }
  if (n.type === 'TEXT') {
    out.counts.texts++;
    if (!n.textStyleId || n.textStyleId === figma.mixed) push(out.unstyledText, `${label(n)} "${n.characters.slice(0, 30)}"`);
    if (n.fontName !== figma.mixed && n.fontName.family !== 'Poppins') push(out.nonPoppins, `${label(n)} ${n.fontName.family}`);
  }
  if ('children' in n) for (const c of n.children) await walk(c, inForm);
}

// Screens: 1536-ish frames directly in the section (or a nested section).
const screens = [];
function collectScreens(parent) {
  for (const c of parent.children) {
    if (c.type === 'SECTION') collectScreens(c);
    else if (c.type === 'FRAME' && c.name !== 'Proposed components' && c.width >= 1200 && c.height >= 700) screens.push(c);
  }
}
collectScreens(sec);
for (const s of screens) {
  if (!SCREEN_NAME.test(s.name)) push(out.badScreenNames, label(s));
  if (Math.round(s.width) !== 1536) push(out.badScreenWidth, `${label(s)} w=${Math.round(s.width)}`);
}
// Identical neighbours in a row: same y, consecutive x, same visible layers and same text.
const sig = s => {
  const all = s.findAll(n => n.visible);
  return all.length + '|' + all.filter(n => n.type === 'TEXT').map(t => t.characters).join('|');
};
const rows = {};
for (const s of screens) (rows[Math.round(s.y)] = rows[Math.round(s.y)] || []).push(s);
for (const row of Object.values(rows)) {
  row.sort((a, b) => a.x - b.x);
  for (let i = 1; i < row.length; i++) if (sig(row[i]) === sig(row[i - 1])) push(out.duplicateScreens, `${label(row[i])} looks like ${label(row[i - 1])}`);
}

for (const c of sec.children) await walk(c);

const summary = Object.fromEntries(Object.entries(out).filter(([k]) => k !== 'counts').map(([k, v]) => [k, v.length]));
return { section: label(sec), screens: screens.length, counts: out.counts, summary, findings: out };
