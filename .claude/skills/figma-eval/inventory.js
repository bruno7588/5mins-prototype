// figma-eval inventory. Run with use_figma after replacing SECTION_ID.
// Read-only: changes nothing. Lists every screen in the section (nested sections included)
// with its visible text and the instances that mark a state (disabled, tooltip, cursor, toggle).
const SECTION_ID = 'SECTION_ID';
const MAX_TEXT = 60; // per screen

const sec = await figma.getNodeByIdAsync(SECTION_ID);
if (!sec) throw new Error('Section not found: ' + SECTION_ID);
let page = sec; while (page.type !== 'PAGE') page = page.parent;
await figma.setCurrentPageAsync(page);
figma.skipInvisibleInstanceChildren = true;

const isScreen = n => n.type === 'FRAME' && Math.round(n.width) === 1536;
const isCallout = n => n.type === 'INSTANCE' && /^(Flow|Why|Note)\b/.test(n.name);

const visible = n => { for (let p = n; p && p.type !== 'SECTION' && p.type !== 'PAGE'; p = p.parent) if (p.visible === false) return false; return true; };

function lum(paints) {
  const p = Array.isArray(paints) && paints.find(f => f.type === 'SOLID' && f.visible !== false);
  if (!p) return null;
  const { r, g, b } = p.color;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function theme(screen) {
  // The screen's own fill, else its first filled child (the page shell).
  let l = lum(screen.fills);
  if (l === null) for (const c of screen.children) { l = lum(c.fills); if (l !== null) break; }
  return l === null ? 'unknown' : l < 0.5 ? 'dark' : 'light';
}

function props(inst) {
  const o = {};
  for (const [k, v] of Object.entries(inst.componentProperties || {})) {
    if (v.type === 'VARIANT' || v.type === 'BOOLEAN') o[k.split('#')[0]] = v.value;
  }
  return o;
}

async function screenInfo(s) {
  const texts = [];
  const flags = { disabled: [], tooltips: [], cursors: [], toggles: [], toasts: [] };
  const nodes = s.findAll(n => visible(n) && (n.type === 'TEXT' || n.type === 'INSTANCE'));
  for (const n of nodes) {
    if (n.type === 'TEXT') {
      const t = n.characters.trim();
      if (t && texts.length < MAX_TEXT && !texts.includes(t)) texts.push(t);
      continue;
    }
    const p = props(n);
    const main = await n.getMainComponentAsync();
    const set = main && main.parent && main.parent.type === 'COMPONENT_SET' ? main.parent.name : main ? main.name : n.name;
    const label = () => (n.findOne(t => t.type === 'TEXT' && visible(t)) || {}).characters || n.name;
    if (p.State === 'Disabled' || p.Disabled === true || p.Disabled === 'true') flags.disabled.push(label());
    if (/tooltip/i.test(set) && !/icon/i.test(n.name)) flags.tooltips.push(label());
    if (/cursor/i.test(set)) flags.cursors.push(p.Type || n.name);
    if (/toggle|switch/i.test(set)) flags.toggles.push(`${label()}: ${p.Value ?? p.Toggle ?? p.Checked ?? p.State ?? '?'}`);
    if (/toast/i.test(set)) flags.toasts.push(label());
  }
  for (const k of Object.keys(flags)) if (!flags[k].length) delete flags[k];
  return { id: s.id, name: s.name, x: Math.round(s.absoluteTransform[0][2]), y: Math.round(s.absoluteTransform[1][2]), theme: theme(s), texts, ...flags };
}

const screens = [];
const callouts = [];
const queue = [sec];
while (queue.length) {
  const n = queue.shift();
  for (const c of n.children || []) {
    if (c.type === 'SECTION') queue.push(c);
    else if (isScreen(c)) screens.push(await screenInfo(c));
    else if (isCallout(c)) callouts.push({ id: c.id, name: c.name, text: c.findAll(t => t.type === 'TEXT').map(t => t.characters).join(' | ') });
  }
}
screens.sort((a, b) => a.y - b.y || a.x - b.x);
return { section: sec.name, screens: screens.length, callouts, list: screens };
