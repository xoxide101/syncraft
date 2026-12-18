// Needed list: reusable categories for groceries, toiletries, paper goods,
// computer gear, school and gym items, and anything else the user adds.

export const NEEDED_KINDS = ['buy', 'get', 'lookinto', 'do', 'ask', 'check'];
export const NEEDED_KIND_LABELS = { buy: 'Buy', get: 'Get', lookinto: 'Look into', do: 'Do', ask: 'Ask', check: 'Check' };

export function neededKindLabel(kind) {
  return NEEDED_KIND_LABELS[kind] || 'Buy';
}

export function normalizeNeededKind(kind) {
  return NEEDED_KINDS.includes(kind) ? kind : 'buy';
}

export const NEEDED_DEFAULT = [
  { id: 'groceries', name: 'Groceries', items: [
    { id: 'g1', text: 'Milk', kind: 'buy', note: '2% if in stock', done: false },
    { id: 'g2', text: 'Eggs', kind: 'buy', done: false },
    { id: 'g3', text: 'Oats', kind: 'buy', done: true },
  ] },
  { id: 'toiletries', name: 'Toiletries', items: [
    { id: 't1', text: 'Toothpaste', kind: 'buy', done: false },
    { id: 't2', text: 'Shampoo', kind: 'get', done: false },
  ] },
  { id: 'papergoods', name: 'Paper goods', items: [
    { id: 'p1', text: 'Toilet paper', kind: 'buy', done: false },
    { id: 'p2', text: 'Printer paper', kind: 'buy', done: false },
  ] },
  { id: 'computers', name: 'Computers', items: [
    { id: 'c1', text: 'USB-C cable', kind: 'get', done: false },
    { id: 'c2', text: 'Laptop stand', kind: 'lookinto', note: 'Check second-hand shops', done: false },
  ] },
  { id: 'schoolgym', name: 'School & gym', items: [
    { id: 's1', text: 'Notebook refill', kind: 'buy', done: false },
    { id: 's2', text: 'Gym towel', kind: 'get', done: false },
  ] },
];

function cleanText(value, max = 120) {
  return String(value == null ? '' : value).trim().slice(0, max);
}

function slug(value, fallback) {
  const text = cleanText(value, 60).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return text || fallback;
}

export function normalizeNeeded(raw, base = NEEDED_DEFAULT) {
  const source = raw && typeof raw === 'object' && Array.isArray(raw.categories) ? raw : { categories: base };
  const seen = new Set();
  const categories = [];
  for (const cat of source.categories) {
    if (!cat || typeof cat !== 'object') continue;
    const name = cleanText(cat.name, 60);
    if (!name) continue;
    let id = slug(cat.id || name, `cat-${categories.length + 1}`);
    while (seen.has(id)) id = `${id}-${categories.length + 1}`;
    seen.add(id);
    const items = [];
    const itemSeen = new Set();
    for (const item of Array.isArray(cat.items) ? cat.items : []) {
      if (!item || typeof item !== 'object') continue;
      const text = cleanText(item.text, 120);
      if (!text) continue;
      let itemId = cleanText(item.id, 60) || `item-${items.length + 1}`;
      while (itemSeen.has(itemId)) itemId = `${itemId}-${items.length + 1}`;
      itemSeen.add(itemId);
      items.push({ id: itemId, text, kind: normalizeNeededKind(item.kind), note: cleanText(item.note, 240), done: item.done === true });
    }
    categories.push({ id, name, items });
  }
  return { categories };
}

export function neededSummary(needed) {
  const norm = normalizeNeeded(needed);
  let open = 0;
  let done = 0;
  for (const cat of norm.categories) {
    for (const item of cat.items) {
      if (item.done) done += 1;
      else open += 1;
    }
  }
  const kinds = {};
  for (const kind of NEEDED_KINDS) kinds[kind] = { open: 0, total: 0 };
  for (const cat of norm.categories) {
    for (const item of cat.items) {
      const k = normalizeNeededKind(item.kind);
      kinds[k].total += 1;
      if (!item.done) kinds[k].open += 1;
    }
  }
  return { categories: norm.categories.length, open, done, total: open + done, kinds };
}

export function renameNeededCategory(needed, categoryId, name) {
  const norm = normalizeNeeded(needed);
  const cat = norm.categories.find((c) => c.id === categoryId);
  const label = cleanText(name, 60);
  if (cat && label) cat.name = label;
  return norm;
}

export function moveNeededCategory(needed, categoryId, dir) {
  const norm = normalizeNeeded(needed);
  const at = norm.categories.findIndex((c) => c.id === categoryId);
  const next = at + (Number(dir) < 0 ? -1 : 1);
  if (at < 0 || next < 0 || next >= norm.categories.length) return norm;
  const [cat] = norm.categories.splice(at, 1);
  norm.categories.splice(next, 0, cat);
  return norm;
}

export function addNeededCategory(needed, name) {
  const norm = normalizeNeeded(needed);
  const label = cleanText(name, 60);
  if (!label) return norm;
  let id = slug(label, `cat-${norm.categories.length + 1}`);
  while (norm.categories.some((c) => c.id === id)) id = `${id}-${norm.categories.length + 1}`;
  norm.categories.push({ id, name: label, items: [] });
  return norm;
}

export function removeNeededCategory(needed, categoryId) {
  const norm = normalizeNeeded(needed);
  norm.categories = norm.categories.filter((c) => c.id !== categoryId);
  return norm;
}

export function addNeededItem(needed, categoryId, text, kind = 'buy', note = '') {
  const norm = normalizeNeeded(needed);
  const cat = norm.categories.find((c) => c.id === categoryId);
  const label = cleanText(text, 120);
  if (!cat || !label) return norm;
  let id = `item-${Date.now().toString(36)}-${cat.items.length + 1}`;
  while (cat.items.some((i) => i.id === id)) id = `${id}-${cat.items.length + 1}`;
  cat.items.push({ id, text: label, kind: normalizeNeededKind(kind), note: cleanText(note, 240), done: false });
  return norm;
}

export function updateNeededItem(needed, categoryId, itemId, patch = {}) {
  const norm = normalizeNeeded(needed);
  const cat = norm.categories.find((c) => c.id === categoryId);
  const item = cat && cat.items.find((i) => i.id === itemId);
  if (!item) return norm;
  const label = cleanText(patch.text, 120);
  if (label) item.text = label;
  if (patch.kind !== undefined) item.kind = normalizeNeededKind(patch.kind);
  if (patch.note !== undefined) item.note = cleanText(patch.note, 240);
  return norm;
}

export function moveNeededItem(needed, categoryId, itemId, dir) {
  const norm = normalizeNeeded(needed);
  const cat = norm.categories.find((c) => c.id === categoryId);
  if (!cat) return norm;
  const at = cat.items.findIndex((i) => i.id === itemId);
  const next = at + (Number(dir) < 0 ? -1 : 1);
  if (at < 0 || next < 0 || next >= cat.items.length) return norm;
  const [item] = cat.items.splice(at, 1);
  cat.items.splice(next, 0, item);
  return norm;
}

// Move one item to another category and keep its text, kind, note and done state.
export function moveNeededItemToCategory(needed, categoryId, itemId, targetCategoryId) {
  const norm = normalizeNeeded(needed);
  const from = norm.categories.find((c) => c.id === categoryId);
  const to = norm.categories.find((c) => c.id === targetCategoryId);
  if (!from || !to || from.id === to.id) return norm;
  const at = from.items.findIndex((i) => i.id === itemId);
  if (at < 0) return norm;
  const [item] = from.items.splice(at, 1);
  let id = item.id;
  while (to.items.some((i) => i.id === id)) id = `${id}-${to.items.length + 1}`;
  item.id = id;
  to.items.push(item);
  return norm;
}

// One flat list of every needed item, with its group name. Open items come first, then done ones.
export function neededFlatItems(needed, kind = 'all') {
  const norm = normalizeNeeded(needed);
  const k = NEEDED_KINDS.includes(kind) ? kind : 'all';
  const rows = [];
  for (const cat of norm.categories) {
    for (const item of cat.items) {
      if (k !== 'all' && item.kind !== k) continue;
      rows.push({ categoryId: cat.id, categoryName: cat.name, id: item.id, text: item.text, kind: item.kind, note: item.note, done: item.done });
    }
  }
  return rows.filter((r) => !r.done).concat(rows.filter((r) => r.done));
}

export function filterNeededByKind(needed, kind = 'all') {
  const norm = normalizeNeeded(needed);
  if (!NEEDED_KINDS.includes(kind)) return norm;
  for (const cat of norm.categories) cat.items = cat.items.filter((item) => item.kind === kind);
  return norm;
}

export function toggleNeededItem(needed, categoryId, itemId) {
  const norm = normalizeNeeded(needed);
  const cat = norm.categories.find((c) => c.id === categoryId);
  const item = cat && cat.items.find((i) => i.id === itemId);
  if (item) item.done = !item.done;
  return norm;
}

export function removeNeededItem(needed, categoryId, itemId) {
  const norm = normalizeNeeded(needed);
  const cat = norm.categories.find((c) => c.id === categoryId);
  if (cat) cat.items = cat.items.filter((i) => i.id !== itemId);
  return norm;
}

export function clearDoneNeeded(needed, categoryId = '') {
  const norm = normalizeNeeded(needed);
  for (const cat of norm.categories) {
    if (categoryId && cat.id !== categoryId) continue;
    cat.items = cat.items.filter((i) => !i.done);
  }
  return norm;
}

export function neededForView(needed, opts = {}) {
  const norm = normalizeNeeded(needed);
  const cats = Array.isArray(opts.cats) ? opts.cats.filter(Boolean) : [];
  const scoped = cats.length ? filterNeededByCategories(norm, cats) : norm;
  const kind = NEEDED_KINDS.includes(opts.kind) ? opts.kind : 'all';
  if (kind === 'all') return scoped;
  const out = filterNeededByKind(scoped, kind);
  out.categories = out.categories.filter((cat) => cat.items.length);
  return out;
}

export function neededText(needed, opts = {}) {
  const norm = normalizeNeeded(needed);
  const title = String(opts.title || 'Needed list').trim().toUpperCase();
  const lines = [title || 'NEEDED LIST'];
  if (opts.subtitle) lines.push(String(opts.subtitle));
  for (const cat of norm.categories) {
    lines.push('', cat.name.toUpperCase());
    if (!cat.items.length) lines.push('  (empty)');
    for (const item of cat.items) {
      const tag = neededKindLabel(item.kind);
      lines.push(`  [${item.done ? 'x' : ' '}] ${item.text} (${tag})${item.note ? ` — ${item.note}` : ''}`);
    }
  }
  return lines.join('\n');
}

export const NEEDED_PRINT_LAYOUTS = ['full', 'compact', 'checklist'];
export const NEEDED_PRINT_LAYOUT_LABELS = { full: 'Full', compact: 'Compact', checklist: 'Checklist' };

export function normalizeNeededPrintLayout(layout) {
  return NEEDED_PRINT_LAYOUTS.includes(layout) ? layout : 'full';
}

export function neededPrintHtml(needed, opts = {}) {
  const norm = normalizeNeeded(needed);
  const title = String(opts.title || 'Needed list').trim() || 'Needed list';
  const subtitle = String(opts.subtitle || '').trim();
  const layout = normalizeNeededPrintLayout(opts.layout);
  const sections = norm.categories.length ? norm.categories.map((cat) => {
    const items = cat.items.length
      ? cat.items.map((item) => {
        const box = `<span class="box">${item.done ? '✓' : ''}</span>`;
        const text = `<b>${escapeHtml(item.text)}</b>`;
        if (layout === 'checklist') {
          return `<li class="${item.done ? 'done' : ''}">${box}<span class="item-main">${text}</span></li>`;
        }
        const kind = layout === 'compact' ? `<em>${escapeHtml(neededKindLabel(item.kind))}</em>` : `<em>${escapeHtml(neededKindLabel(item.kind))}</em>`;
        const note = item.note ? `<small>${escapeHtml(item.note)}</small>` : '';
        return `<li class="${item.done ? 'done' : ''}">${box}<span class="item-main">${text}${kind}${note}</span></li>`;
      }).join('')
      : '<li class="empty">No items yet</li>';
    return `<section><h2>${escapeHtml(cat.name)}</h2><ul>${items}</ul></section>`;
  }).join('') : '<p class="empty">No items in this view.</p>';
  const base = `body{font-family:system-ui,-apple-system,Segoe UI,sans-serif;margin:28px;color:#1d1b16;background:#fff}
h1{font-size:22px;margin:0 0 4px}p.meta{margin:0 0 18px;color:#6b6458;font-size:12px}
section{break-inside:avoid;margin:0 0 16px}h2{font-size:13px;letter-spacing:.08em;text-transform:uppercase;border-bottom:1px solid #d8d2c4;padding-bottom:4px;margin:0 0 6px}
ul{list-style:none;margin:0;padding:0}li{display:flex;gap:8px;align-items:center;padding:4px 0;font-size:14px;border-bottom:1px dotted #e6e0d2}
li.done{color:#8a8377;text-decoration:line-through}.box{display:inline-flex;width:14px;height:14px;border:1.5px solid #6b6458;border-radius:3px;align-items:center;justify-content:center;font-size:10px;line-height:1;flex:none}
li.empty{color:#8a8377;font-style:italic}.item-main{display:flex;flex-wrap:wrap;align-items:center;gap:6px}.item-main em{font-style:normal;font-size:10px;text-transform:uppercase;letter-spacing:.04em;border:1px solid #b9b09f;border-radius:999px;padding:1px 5px;color:#6b6458}.item-main small{width:100%;color:#6b6458;font-size:11px}@media print{body{margin:12mm}}`;
  const compact = `body{font-family:system-ui,-apple-system,Segoe UI,sans-serif;margin:18px;color:#1d1b16;background:#fff}
h1{font-size:18px;margin:0 0 2px}p.meta{margin:0 0 10px;color:#6b6458;font-size:11px}
.sections{column-count:2;column-gap:16px}
section{break-inside:avoid;display:inline-block;width:100%;margin:0 0 9px}h2{font-size:11px;letter-spacing:.06em;text-transform:uppercase;border-bottom:1px solid #d8d2c4;padding-bottom:2px;margin:0 0 3px}
ul{list-style:none;margin:0;padding:0}li{display:flex;gap:5px;align-items:flex-start;padding:2px 0;font-size:11.5px;line-height:1.3;border-bottom:1px dotted #e6e0d2}
li.done{color:#8a8377;text-decoration:line-through}.box{display:inline-flex;width:11px;height:11px;border:1.2px solid #6b6458;border-radius:2px;align-items:center;justify-content:center;font-size:8px;line-height:1;flex:none;margin-top:2px}
li.empty{color:#8a8377;font-style:italic}.item-main{display:flex;flex-wrap:wrap;align-items:center;gap:3px}.item-main em{font-style:normal;font-size:8.5px;text-transform:uppercase;letter-spacing:.03em;border:1px solid #b9b09f;border-radius:999px;padding:0 3px;color:#6b6458}.item-main small{width:100%;color:#6b6458;font-size:9.5px}@media print{body{margin:10mm}.sections{column-count:2}}`;
  const checklist = `body{font-family:system-ui,-apple-system,Segoe UI,sans-serif;margin:18px;color:#1d1b16;background:#fff}
h1{font-size:17px;margin:0 0 2px}p.meta{margin:0 0 10px;color:#6b6458;font-size:11px}
section{break-inside:avoid;margin:0 0 10px}h2{font-size:11px;letter-spacing:.06em;text-transform:uppercase;border-bottom:1px solid #d8d2c4;padding-bottom:2px;margin:0 0 3px}
ul{list-style:none;margin:0;padding:0}li{display:flex;gap:6px;align-items:center;padding:1.5px 0;font-size:12px;line-height:1.25}
li.done{color:#8a8377;text-decoration:line-through}.box{display:inline-flex;width:12px;height:12px;border:1.2px solid #6b6458;border-radius:2px;align-items:center;justify-content:center;font-size:9px;line-height:1;flex:none}
li.empty{color:#8a8377;font-style:italic}.item-main{display:inline}.item-main em{display:none}.item-main small{display:none}@media print{body{margin:10mm}}`;
  const css = layout === 'compact' ? compact : layout === 'checklist' ? checklist : base;
  const cssClass = layout === 'compact' ? ' class="layout-compact"' : layout === 'checklist' ? ' class="layout-checklist"' : '';
  const body = layout === 'full' ? sections : `<div class="sections">${sections}</div>`;
  return `<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(title)}</title>
<style>
${css}
</style></head><body${cssClass}><h1>${escapeHtml(title)}</h1><p class="meta">${subtitle ? `${escapeHtml(subtitle)} · ` : ''}${new Date().toLocaleString()}</p>${body}</body></html>`;
}

// Parse bulk lines for the Needed list. Accepts "Milk", "- Milk", or "buy: Milk" / "get Milk".
export function parseNeededBulk(text, defaultKind = 'buy') {
  const fallback = normalizeNeededKind(defaultKind);
  const labels = new Map();
  for (const kind of NEEDED_KINDS) {
    labels.set(kind, kind);
    labels.set(NEEDED_KIND_LABELS[kind].toLowerCase().replace(/\s+/g, ''), kind);
  }
  const out = [];
  for (const raw of String(text == null ? '' : text).split(/\r?\n/)) {
    let line = raw.trim().replace(/^[-*•]\s*/, '');
    if (!line || line.startsWith('#')) continue;
    let kind = fallback;
    let label = line;
    const m = /^([A-Za-z]{2,10}(?:\s+[A-Za-z]{2,8})?)\s*(?::|\s-)\s*(.+)$/.exec(line);
    if (m) {
      const key = m[1].toLowerCase().replace(/\s+/g, '');
      if (labels.has(key) && m[2].trim()) {
        kind = labels.get(key);
        label = m[2].trim();
      }
    }
    label = cleanText(label, 120);
    if (!label) continue;
    out.push({ text: label, kind });
    if (out.length >= 50) break;
  }
  return out;
}

// Add several parsed items to one category in a single pass.
export function bulkAddNeededItems(needed, categoryId, text, defaultKind = 'buy') {
  let next = normalizeNeeded(needed);
  const cat = next.categories.find((c) => c.id === categoryId);
  const parsed = parseNeededBulk(text, defaultKind);
  if (!cat || !parsed.length) return { needed: next, added: 0 };
  let added = 0;
  for (const item of parsed) {
    const before = next.categories.find((c) => c.id === categoryId);
    const count = before ? before.items.length : 0;
    next = addNeededItem(next, categoryId, item.text, item.kind);
    const after = next.categories.find((c) => c.id === categoryId);
    if (after && after.items.length > count) added += 1;
  }
  return { needed: next, added };
}

function escapeHtml(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

// Saved Needed tile UI state: which groups are open and the reminder-type filter.
export const NEEDED_UI_KEY = 'studyplanner.mock.needed.v1';

export function normalizeNeededUi(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const open = {};
  if (src.open && typeof src.open === 'object' && !Array.isArray(src.open)) {
    for (const [key, value] of Object.entries(src.open)) {
      if (typeof value === 'boolean' && key && key.length <= 80) open[key] = value;
    }
  }
  return {
    open,
    kind: NEEDED_KINDS.includes(src.kind) ? src.kind : 'all',
    layout: normalizeNeededPrintLayout(src.layout),
  };
}

export function loadNeededUi(storage) {
  try {
    const store = storage || globalThis.localStorage;
    const raw = store ? JSON.parse(store.getItem(NEEDED_UI_KEY) || '{}') : {};
    return normalizeNeededUi(raw);
  } catch (err) {
    return normalizeNeededUi({});
  }
}

export function saveNeededUi(raw, storage) {
  const state = normalizeNeededUi(raw);
  try {
    const store = storage || globalThis.localStorage;
    if (store) store.setItem(NEEDED_UI_KEY, JSON.stringify(state));
  } catch (err) {
    // Keep the state in memory if storage is blocked.
  }
  return state;
}

// Named Needed views such as Shopping (groceries, toiletries, paper goods)
// or Errands (get/do items in school and computer groups).
export const NEEDED_VIEWS_KEY = 'studyplanner.mock.neededviews.v1';
export const NEEDED_VIEW_LIMIT = 8;

export function normalizeNeededViews(raw) {
  const src = Array.isArray(raw) ? { views: raw } : raw && typeof raw === 'object' ? raw : {};
  const views = [];
  const seenIds = new Set();
  const seenNames = new Set();
  for (const item of Array.isArray(src.views) ? src.views : []) {
    if (!item || typeof item !== 'object') continue;
    const name = cleanText(item.name, 40);
    if (!name) continue;
    const nameKey = name.toLowerCase();
    if (seenNames.has(nameKey)) continue;
    let id = slug(item.id || name, `view-${views.length + 1}`);
    while (seenIds.has(id)) id = `${id}-${views.length + 1}`;
    const cats = [];
    for (const cat of Array.isArray(item.cats) ? item.cats : []) {
      const catId = cleanText(cat, 60);
      if (catId && !cats.includes(catId)) cats.push(catId);
    }
    const open = {};
    if (item.open && typeof item.open === 'object' && !Array.isArray(item.open)) {
      for (const [key, value] of Object.entries(item.open)) {
        if (typeof value === 'boolean' && key && key.length <= 80) open[key] = value;
      }
    }
    seenNames.add(nameKey);
    seenIds.add(id);
    views.push({
      id,
      name,
      kind: NEEDED_KINDS.includes(item.kind) ? item.kind : 'all',
      cats,
      open,
    });
    if (views.length >= NEEDED_VIEW_LIMIT) break;
  }
  const activeId = typeof src.activeId === 'string' && views.some((view) => view.id === src.activeId) ? src.activeId : '';
  return { views, activeId };
}

export function loadNeededViews(storage) {
  try {
    const store = storage || globalThis.localStorage;
    const raw = store ? JSON.parse(store.getItem(NEEDED_VIEWS_KEY) || '{}') : {};
    return normalizeNeededViews(raw);
  } catch (err) {
    return normalizeNeededViews({});
  }
}

export function saveNeededViews(raw, storage) {
  const state = normalizeNeededViews(raw);
  try {
    const store = storage || globalThis.localStorage;
    if (store) store.setItem(NEEDED_VIEWS_KEY, JSON.stringify(state));
  } catch (err) {
    // Keep the state in memory if storage is blocked.
  }
  return state;
}

export function filterNeededByCategories(needed, catIds) {
  const norm = normalizeNeeded(needed);
  const ids = Array.isArray(catIds) ? catIds.filter(Boolean) : [];
  if (!ids.length) return norm;
  const set = new Set(ids);
  return { categories: norm.categories.filter((cat) => set.has(cat.id)) };
}

export function upsertNeededView(views, view) {
  const list = normalizeNeededViews({ views }).views;
  const clean = normalizeNeededViews({ views: [view] }).views[0];
  if (!clean) return list;
  const at = list.findIndex((item) => item.name.toLowerCase() === clean.name.toLowerCase());
  if (at >= 0) {
    clean.id = list[at].id;
    list[at] = clean;
    return list;
  }
  if (list.length >= NEEDED_VIEW_LIMIT) return list;
  list.push(clean);
  return list;
}

export function removeNeededView(views, id) {
  return normalizeNeededViews({ views }).views.filter((view) => view.id !== id);
}
