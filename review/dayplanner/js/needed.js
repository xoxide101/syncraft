// Needed list: reusable categories for groceries, toiletries, paper goods,
// computer gear, school and gym items, and anything else the user adds.

export const NEEDED_DEFAULT = [
  { id: 'groceries', name: 'Groceries', items: [
    { id: 'g1', text: 'Milk', done: false },
    { id: 'g2', text: 'Eggs', done: false },
    { id: 'g3', text: 'Oats', done: true },
  ] },
  { id: 'toiletries', name: 'Toiletries', items: [
    { id: 't1', text: 'Toothpaste', done: false },
    { id: 't2', text: 'Shampoo', done: false },
  ] },
  { id: 'papergoods', name: 'Paper goods', items: [
    { id: 'p1', text: 'Toilet paper', done: false },
    { id: 'p2', text: 'Printer paper', done: false },
  ] },
  { id: 'computers', name: 'Computers', items: [
    { id: 'c1', text: 'USB-C cable', done: false },
    { id: 'c2', text: 'Laptop stand', done: false },
  ] },
  { id: 'schoolgym', name: 'School & gym', items: [
    { id: 's1', text: 'Notebook refill', done: false },
    { id: 's2', text: 'Gym towel', done: false },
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
      items.push({ id: itemId, text, done: item.done === true });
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
  return { categories: norm.categories.length, open, done, total: open + done };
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

export function addNeededItem(needed, categoryId, text) {
  const norm = normalizeNeeded(needed);
  const cat = norm.categories.find((c) => c.id === categoryId);
  const label = cleanText(text, 120);
  if (!cat || !label) return norm;
  let id = `item-${Date.now().toString(36)}-${cat.items.length + 1}`;
  while (cat.items.some((i) => i.id === id)) id = `${id}-${cat.items.length + 1}`;
  cat.items.push({ id, text: label, done: false });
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

export function neededText(needed) {
  const norm = normalizeNeeded(needed);
  const lines = ['NEEDED LIST'];
  for (const cat of norm.categories) {
    lines.push('', cat.name.toUpperCase());
    if (!cat.items.length) lines.push('  (empty)');
    for (const item of cat.items) lines.push(`  [${item.done ? 'x' : ' '}] ${item.text}`);
  }
  return lines.join('\n');
}

export function neededPrintHtml(needed) {
  const norm = normalizeNeeded(needed);
  const sections = norm.categories.map((cat) => {
    const items = cat.items.length
      ? cat.items.map((item) => `<li class="${item.done ? 'done' : ''}"><span class="box">${item.done ? '✓' : ''}</span>${escapeHtml(item.text)}</li>`).join('')
      : '<li class="empty">No items yet</li>';
    return `<section><h2>${escapeHtml(cat.name)}</h2><ul>${items}</ul></section>`;
  }).join('');
  return `<!doctype html><html><head><meta charset="utf-8"><title>Needed list</title>
<style>
body{font-family:system-ui,-apple-system,Segoe UI,sans-serif;margin:28px;color:#1d1b16;background:#fff}
h1{font-size:22px;margin:0 0 4px}p.meta{margin:0 0 18px;color:#6b6458;font-size:12px}
section{break-inside:avoid;margin:0 0 16px}h2{font-size:13px;letter-spacing:.08em;text-transform:uppercase;border-bottom:1px solid #d8d2c4;padding-bottom:4px;margin:0 0 6px}
ul{list-style:none;margin:0;padding:0}li{display:flex;gap:8px;align-items:center;padding:4px 0;font-size:14px;border-bottom:1px dotted #e6e0d2}
li.done{color:#8a8377;text-decoration:line-through}.box{display:inline-flex;width:14px;height:14px;border:1.5px solid #6b6458;border-radius:3px;align-items:center;justify-content:center;font-size:10px;line-height:1}
li.empty{color:#8a8377;font-style:italic}@media print{body{margin:12mm}}
</style></head><body><h1>Needed list</h1><p class="meta">${new Date().toLocaleString()}</p>${sections}</body></html>`;
}

function escapeHtml(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}
