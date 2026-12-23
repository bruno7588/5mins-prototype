// figma-learn snapshot. Run with use_figma after replacing SECTION_ID (and FROM, for the next part).
// Read-only: changes nothing. Records what a designer can change on each screen and callout:
// text, component variants, spacing, radius, fills, size, order and visibility.
const SECTION_ID = 'SECTION_ID';
const FROM = 0; // index of the first item; use the returned `next` when it is not null
const LIMIT = 60000; // use_figma returns at most 64,000 bytes

const sec = await figma.getNodeByIdAsync(SECTION_ID);
if (!sec) throw new Error('Section not found: ' + SECTION_ID);
let page = sec; while (page.type !== 'PAGE') page = page.parent;
await figma.setCurrentPageAsync(page);
figma.skipInvisibleInstanceChildren = true;

const varNames = {};
async function varName(alias) {
  if (!alias) return null;
  if (!(alias.id in varNames)) {
    const v = await figma.variables.getVariableByIdAsync(alias.id);
    varNames[alias.id] = v ? v.name : alias.id;
  }
  return '$' + varNames[alias.id];
}
const styleNames = {};
async function styleName(id) {
  if (!id || id === figma.mixed) return id ? 'mixed' : null;
  if (!(id in styleNames)) { const s = await figma.getStyleByIdAsync(id); styleNames[id] = s ? s.name : id; }
  return styleNames[id];
}
async function paint(paints) {
  if (paints === figma.mixed) return 'mixed';
  const p = Array.isArray(paints) && paints.find(f => f.visible !== false);
  if (!p) return null;
  if (p.type !== 'SOLID') return p.type;
  const v = await varName(p.boundVariables && p.boundVariables.color);
  const hex = '#' + ['r', 'g', 'b'].map(k => Math.round(p.color[k] * 255).toString(16).padStart(2, '0')).join('');
  return v || hex;
}
const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h.toString(36); };
const variants = inst => Object.entries(inst.componentProperties || {})
  .filter(([, v]) => v.type === 'VARIANT' || v.type === 'BOOLEAN')
  .map(([k, v]) => k.split('#')[0] + '=' + v.value).sort().join(', ');
const nearestInstance = n => { let p = n.parent; while (p && p.type !== 'INSTANCE') p = p.parent; return p; };

async function walk(n, parent, out) {
  const e = { id: n.id, in: parent, name: n.name, type: n.type };
  if (n.visible === false) { e.hidden = true; out.push(e); return; }
  e.w = Math.round(n.width); e.h = Math.round(n.height);
  // Position matters only where auto-layout does not set it (overlays, cursors).
  if (parent && (n.layoutPositioning === 'ABSOLUTE' || !n.parent.layoutMode || n.parent.layoutMode === 'NONE')) { e.x = Math.round(n.x); e.y = Math.round(n.y); }
  if (n.type === 'TEXT') {
    e.text = n.characters;
    e.style = await styleName(n.textStyleId);
    e.fill = await paint(n.fills);
    out.push(e); return;
  }
  if (n.type === 'INSTANCE') {
    const main = await n.getMainComponentAsync();
    e.comp = main ? (main.parent && main.parent.type === 'COMPONENT_SET' ? main.parent.name : main.name) : '?';
    e.props = variants(n);
    const slots = n.findAll(x => x.type === 'SLOT' && nearestInstance(x)?.id === n.id);
    const inSlot = x => { for (let p = x.parent; p && p.id !== n.id; p = p.parent) if (p.type === 'SLOT') return true; return false; };
    const inner = n.findAll(x => (x.type === 'TEXT' || x.type === 'INSTANCE') && !inSlot(x));
    e.text = inner.filter(x => x.type === 'TEXT').map(t => t.characters).join(' | ');
    e.inner = hash(inner.filter(x => x.type === 'INSTANCE').map(x => x.name + variants(x)).join(';'));
    out.push(e);
    for (const s of slots) for (const c of s.children) await walk(c, n.id, out);
    return;
  }
  const b = n.boundVariables || {};
  if ('layoutMode' in n && n.layoutMode !== 'NONE') {
    e.dir = n.layoutMode;
    e.gap = (await varName(b.itemSpacing)) || n.itemSpacing;
    const pad = [];
    for (const k of ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft']) pad.push((await varName(b[k])) || n[k]);
    e.pad = pad.join(' ');
    e.align = n.primaryAxisAlignItems + '/' + n.counterAxisAlignItems;
  }
  if ('cornerRadius' in n && n.cornerRadius) e.radius = (await varName(b.topLeftRadius)) || (n.cornerRadius === figma.mixed ? 'mixed' : n.cornerRadius);
  if ('fills' in n) e.fill = await paint(n.fills);
  if ('strokes' in n) e.stroke = await paint(n.strokes);
  for (const k of Object.keys(e)) if (e[k] === null || e[k] === 0) delete e[k];
  out.push(e);
  if ('children' in n && !/illustration|vuesax|logo|confetti/i.test(n.name)) {
    for (const c of n.children) await walk(c, n.id, out);
  }
}

// Screens, callouts, cursors and anything else placed directly in the section or a nested section.
const items = [];
(function collect(p) { for (const c of p.children) c.type === 'SECTION' ? collect(c) : items.push(c); })(sec);
// Compact rows (KEYS order, same list in learn.mjs), then LZW into base64, so a big section fits in few calls.
const KEYS = ['name', 'type', 'w', 'h', 'x', 'y', 'hidden', 'text', 'style', 'comp', 'props', 'inner', 'dir', 'gap', 'pad', 'align', 'radius', 'fill', 'stroke'];
function row(n, k, nodes, at) {
  const last = k ? nodes[k - 1].id : '';
  let p = 0; while (p < last.length && p < n.id.length && last[p] === n.id[p]) p++;
  const r = [p, n.id.slice(p), n.in ? k - at.get(n.in) : 0];
  for (const f of KEYS) r.push((f === 'type' && n.comp) || (f === 'name' && n.name === n.comp) ? null : n[f] ?? null);
  while (r[r.length - 1] === null) r.pop();
  return r;
}
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const dict = new Map(); for (let c = 0; c < 128; c++) dict.set(String.fromCharCode(c), c);
let w = ''; const codes = []; let used = 0;
const emit = grow => { const width = 32 - Math.clz32(dict.size); codes.push([dict.get(w), width]); used += width; if (grow && dict.size < 65536) dict.set(grow, dict.size); };
const feed = str => { for (const c of str) { if (dict.has(w + c)) w += c; else { emit(w + c); w = c; } } };
let count = 0; let i = FROM; let keep = 0;
for (; i < items.length; i++) {
  const n = items[i];
  if (n.name === 'Proposed components' || n.type === 'VECTOR' || n.type === 'CONNECTOR') continue;
  const nodes = []; await walk(n, null, nodes);
  const at = new Map(nodes.map((e, k) => [e.id, k]));
  const kind = /^(Flow|Why|Note)\b/i.test(n.name) || /callout/i.test(nodes[0].comp || '') ? 'callout' : 'screen';
  const item = [n.id, n.name, Math.round(n.x), Math.round(n.y), kind, nodes.map((e, k) => row(e, k, nodes, at))];
  feed(JSON.stringify(item).replace(/[\u0080-\uffff]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')) + '\n');
  emit(null); w = ''; // close the item, so a part can end here
  if (count && used / 6 > LIMIT) break; // this item goes in the next part
  keep = codes.length; count++;
}
let data = ''; let bits = 0; let acc = 0;
for (const [c, width] of codes.slice(0, keep)) { acc = (acc << width) | c; bits += width; while (bits >= 6) { bits -= 6; data += B64[(acc >> bits) & 63]; } acc &= (1 << bits) - 1; }
if (bits) data += B64[(acc << (6 - bits)) & 63];
return { marker: 'FIGMA_SNAPSHOT_V2', file: figma.fileKey, sectionId: SECTION_ID, section: sec.name, from: FROM, next: i < items.length ? i : null, count, data };
