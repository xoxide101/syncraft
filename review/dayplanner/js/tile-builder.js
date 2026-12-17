// Tile builder: one registry for built-in tile definitions and custom tiles.
// Built-in specs keep the exact current titles, widths and options. Custom
// tiles are data documents with content blocks and per-size variants.

import { icon } from './icons.js?v=20261217za';
import { esc } from './logic.js?v=20261217za';
import {
  tileCard, tileDensity, normalizeTemplateId, getTileTemplateDef, normalizeTemplateVars, normalizeTemplateSample, renderTemplateBody, shortcutListHtml,
} from './tile-templates.js?v=20261217za';
import {
  TILE_CONTENT_MODES, TILE_SIZES, TILE_SIZE_LABELS, normalizeTileVariant, resolveTileVariant, parseShortcutLines, shortcutsToLines,
} from './tile-language.js?v=20261217za';

export const BUILDER_KEY = 'studyplanner.mock.builder.v1';
export const BUILDER_VERSION = 1;
export const BUILDER_SIZES = TILE_SIZES;
export const BUILDER_SIZE_LABELS = TILE_SIZE_LABELS;
export const BUILDER_BLOCK_TYPES = ['text', 'list', 'checklist', 'stat', 'progress', 'links', 'note', 'divider'];
export const BUILDER_BLOCK_LABELS = {
  text: 'Text', list: 'List', checklist: 'Checklist', stat: 'Stat', progress: 'Progress bar', links: 'Links / buttons', note: 'Note box', divider: 'Divider',
};
export const BUILDER_WIDTHS = [3, 4, 5, 6, 8, 9, 10, 12, 15, 16, 18, 20, 24];
const BUILDER_HEIGHTS = [-8, -4, 0, 2, 4, 6, 8, 12, 16, 24];

// Built-in tile definitions in dashboard order. These are the same titles,
// widths and minimum widths as the original dashboard widgets.
export const BUILTIN_TILE_SPECS = [
  { id: 'ideas', title: 'Thought inbox', icon: 'spark', span: 6, minW: 5, defaultH: 0, options: [] },
  { id: 'plan', title: 'Today’s plan', icon: 'tasks', span: 12, minW: 6, defaultH: 0, options: [] },
  { id: 'due', title: 'Due next', icon: 'flag', span: 12, minW: 6, defaultH: 0, options: [] },
  { id: 'calendarMini', title: 'Mini calendar', icon: 'calendar', span: 6, minW: 5, defaultH: 0, options: ['Month / Week / Day view'] },
  { id: 'timer', title: 'Focus timer', icon: 'timer', span: 6, minW: 3, defaultH: 0, options: ['Focus / short / long mode', 'Editable lengths'] },
  { id: 'capture', title: 'Add a thought', icon: 'spark', span: 6, minW: 3, defaultH: 0, options: [] },
  { id: 'calculator', title: 'Calculator', icon: 'calculator', span: 6, minW: 3, defaultH: 0, options: ['Compact and large popup'] },
  { id: 'library', title: 'Syncraft library', icon: 'book', span: 24, minW: 8, defaultH: 0, options: [] },
  { id: 'calendarMonth', title: 'Month calendar', icon: 'calendar', span: 16, minW: 8, defaultH: 0, options: [] },
  { id: 'history', title: 'Today’s history', icon: 'clock', span: 8, minW: 4, defaultH: 0, options: [] },
  { id: 'cards', title: 'Flashcards ready', icon: 'cards', span: 8, minW: 4, defaultH: 0, options: [] },
  { id: 'pulse', title: 'Subject pulse', icon: 'progress', span: 8, minW: 3, defaultH: 0, options: [] },
  { id: 'todos', title: 'To-dos', icon: 'check', span: 8, minW: 3, defaultH: 0, options: [] },
  { id: 'loose', title: 'Loose notes & scraps', icon: 'spark', span: 8, minW: 3, defaultH: 0, options: [] },
  { id: 'checklists', title: 'Checklists', icon: 'notes', span: 8, minW: 3, defaultH: 0, options: [] },
  { id: 'needed', title: 'Needed list', icon: 'check', span: 8, minW: 3, defaultH: 0, options: ['Categories, item types, notes, filter, print and share'] },
  { id: 'emails', title: 'Emails', icon: 'mail', span: 24, minW: 8, defaultH: 0, options: ['5 / 10 / 15 / 20 / 30 emails'] },
  { id: 'timeDate', title: 'Time & date', icon: 'clock', span: 12, minW: 3, defaultH: 0, options: ['Clock style', 'Font', '12 / 24 hour', 'Date format', 'Seconds'] },
  { id: 'weather', title: 'Weather', icon: 'cloud', span: 12, minW: 6, defaultH: 0, options: ['Outlook range', '°F / °C', 'Place'] },
  { id: 'yearlyGoals', title: 'Yearly goals', icon: 'target', span: 6, minW: 4, defaultH: 0, options: ['Opens Yearly goals'] },
  { id: 'yearlyReview', title: 'Yearly review', icon: 'star', span: 6, minW: 4, defaultH: 0, options: ['Opens Yearly review'] },
  { id: 'letter', title: 'Letter to myself', icon: 'mail', span: 6, minW: 4, defaultH: 0, options: ['Opens Letter to myself'] },
  { id: 'readingList', title: 'Reading list', icon: 'book', span: 6, minW: 4, defaultH: 0, options: ['Opens Reading list'] },
  { id: 'bucketList', title: 'Bucket list', icon: 'flag', span: 6, minW: 4, defaultH: 0, options: ['Opens Bucket list'] },
  { id: 'birthdays', title: 'Birthdays & dates', icon: 'calendar', span: 6, minW: 4, defaultH: 0, options: ['Opens Birthdays & dates'] },
  { id: 'selfCare', title: 'Self-care', icon: 'heart', span: 6, minW: 4, defaultH: 0, options: ['Opens Self-care'] },
  { id: 'cleaning', title: 'Cleaning planner', icon: 'spark', span: 6, minW: 4, defaultH: 0, options: ['Opens Cleaning planner'] },
  { id: 'grocery', title: 'Grocery list', icon: 'check', span: 6, minW: 4, defaultH: 0, options: ['Opens Grocery list'] },
  { id: 'bills', title: 'Bill tracker', icon: 'doc', span: 6, minW: 4, defaultH: 0, options: ['Opens Bill tracker'] },
  { id: 'customPages', title: 'Custom pages', icon: 'edit', span: 6, minW: 4, defaultH: 0, options: ['Opens Custom pages'] },
  { id: 'noteTemplates', title: 'Note templates', icon: 'doc', span: 6, minW: 4, defaultH: 0, options: ['Opens Notes templates'] },
  { id: 'notes', title: 'Notes', icon: 'notes', span: 6, minW: 4, defaultH: 0, options: ['Opens Notes'] },
  { id: 'healthTrackers', title: 'Health trackers', icon: 'heart', span: 6, minW: 4, defaultH: 0, options: ['Opens Health trackers'] },
];
const BUILTIN_MAP = new Map(BUILTIN_TILE_SPECS.map((s) => [s.id, s]));

export function builtinTileSpec(id) {
  return BUILTIN_MAP.get(id) || null;
}

const TEXT_LIMIT = 2000;
const BLOCK_LIMIT = 24;

function text(value, max = TEXT_LIMIT) {
  return String(value == null ? '' : value).trim().slice(0, max);
}

function slug(value, fallback) {
  const base = text(value, 60).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return base || fallback;
}

export function normalizeBuilderId(raw) {
  const s = slug(raw, '');
  if (!s) return '';
  return s.startsWith('tile-') ? s.slice(0, 48) : `tile-${s}`.slice(0, 48);
}

function defaultVariants() {
  const out = {};
  for (const size of BUILDER_SIZES) out[size] = normalizeTileVariant(null, []);
  return out;
}

function normalizeLines(raw) {
  if (Array.isArray(raw)) return raw.map((v) => text(v, 240)).filter(Boolean).slice(0, 30);
  return String(raw == null ? '' : raw).split(/\r?\n/).map((line) => text(line, 240)).filter(Boolean).slice(0, 30);
}

export function parseChecklistLines(raw) {
  const lines = Array.isArray(raw) ? raw : String(raw == null ? '' : raw).split(/\r?\n/);
  const items = [];
  for (const line of lines) {
    const rawLine = typeof line === 'string' ? line : '';
    const s = rawLine.trim();
    if (!s) continue;
    const m = s.match(/^\[(x|X| )\]\s*(.+)$/);
    if (m) items.push({ text: text(m[2], 160), done: m[1].toLowerCase() === 'x' });
    else items.push({ text: text(s.replace(/^[-*]\s*/, ''), 160), done: false });
  }
  return items.filter((i) => i.text).slice(0, 30);
}

export function checklistToLines(items) {
  return (Array.isArray(items) ? items : []).map((i) => `${i.done ? '[x]' : '[ ]'} ${i.text || ''}`).join('\n');
}

export function parseLinkLines(raw) {
  return parseShortcutLines(raw);
}

export function linksToLines(links) {
  return shortcutsToLines(links);
}

function normalizeBlock(raw, index) {
  if (!raw || typeof raw !== 'object') return null;
  const type = BUILDER_BLOCK_TYPES.includes(raw.type) ? raw.type : 'text';
  const id = text(raw.id, 40) || `b${index + 1}`;
  const heading = text(raw.heading, 80);
  if (type === 'text' || type === 'note') return { id, type, heading, text: text(raw.text, 2000) };
  if (type === 'list') return { id, type, heading, lines: normalizeLines(raw.lines ?? raw.text) };
  if (type === 'checklist') return { id, type, heading, items: Array.isArray(raw.items) ? parseChecklistLines(raw.items.map((i) => `${i && i.done ? '[x]' : '[ ]'} ${(i && i.text) || ''}`)) : parseChecklistLines(raw.lines ?? raw.text) };
  if (type === 'stat') return { id, type, label: text(raw.label, 60), value: text(raw.value, 40), note: text(raw.note, 120) };
  if (type === 'progress') return { id, type, label: text(raw.label, 60), value: Number(raw.value) || 0, max: Math.max(1, Number(raw.max) || 100), note: text(raw.note, 120) };
  if (type === 'links') return { id, type, heading, links: Array.isArray(raw.links) && !raw.text ? raw.links.map((l) => ({ label: text(l && l.label, 60), ...(l && l.href ? { href: text(l.href, 200) } : {}), ...(l && l.act ? { act: text(l.act, 60) } : {}), ...(l && l.nav ? { nav: text(l.nav, 60) } : {}) })).filter((l) => l.label) : parseLinkLines(raw.lines ?? raw.text) };
  return { id, type: 'divider' };
}

function normalizeVariant(raw, blockIds) {
  return normalizeTileVariant(raw, blockIds);
}

export function normalizeBuilderTile(raw) {
  if (!raw || typeof raw !== 'object') return null;
  let id = normalizeBuilderId(raw.id);
  if (!id) id = 'tile-custom';
  if (BUILTIN_MAP.has(id)) id = `tile-${id}`;
  const blocks = [];
  const seenBlocks = new Set();
  for (const item of Array.isArray(raw.blocks) ? raw.blocks : []) {
    const b = normalizeBlock(item, blocks.length);
    if (!b) continue;
    let bid = b.id;
    while (seenBlocks.has(bid)) bid = `${bid}-${blocks.length + 1}`;
    b.id = bid;
    seenBlocks.add(bid);
    blocks.push(b);
    if (blocks.length >= BLOCK_LIMIT) break;
  }
  const blockIds = blocks.map((b) => b.id);
  const rawVariants = raw.variants && typeof raw.variants === 'object' ? raw.variants : {};
  const variants = {};
  for (const size of BUILDER_SIZES) variants[size] = normalizeVariant(rawVariants[size], blockIds);
  const width = BUILDER_WIDTHS.includes(Number(raw.width)) ? Number(raw.width) : 8;
  const minW = Math.min(width, Math.max(3, Math.min(24, Math.round(Number(raw.minW) || 3))));
  const defaultH = BUILDER_HEIGHTS.includes(Number(raw.defaultH)) ? Number(raw.defaultH) : 0;
  const templateId = normalizeTemplateId(raw.templateId);
  const requestedMode = TILE_CONTENT_MODES.includes(raw.contentMode) ? raw.contentMode : 'blocks';
  const contentMode = requestedMode === 'template' && !templateId ? 'blocks' : requestedMode;
  return {
    id,
    title: text(raw.title, 60) || 'Custom tile',
    icon: text(raw.icon, 40) || 'spark',
    tools: ['head', 'corner', 'none'].includes(raw.tools) ? raw.tools : 'head',
    head: raw.head !== false && raw.head !== 'false' && raw.head !== 0,
    cardClass: text(raw.cardClass, 120),
    meta: text(raw.meta, 160),
    width,
    minW,
    defaultH,
    templateId,
    contentMode,
    source: text(raw.source, 500),
    vars: normalizeTemplateVars(raw.vars),
    sample: normalizeTemplateSample(raw.sample),
    body: text(raw.body, 20000),
    shortcuts: text(raw.shortcuts, 2000),
    blocks,
    variants,
  };
}

export function defaultBuilderTile(overrides = {}) {
  return normalizeBuilderTile({
    id: 'tile-custom',
    title: 'Custom tile',
    icon: 'spark',
    tools: 'head',
    head: true,
    width: 8,
    minW: 3,
    defaultH: 0,
    shortcuts: '',
    blocks: [
      { id: 'b1', type: 'text', heading: '', text: 'Add your own text, lists, checklists, stats or links.' },
    ],
    variants: defaultVariants(),
    ...overrides,
  });
}

export function newBuilderBlock(type, index = 0) {
  const base = { id: `b${Date.now().toString(36)}${index}` };
  if (type === 'list' || type === 'checklist') return { ...base, type, heading: '', ...(type === 'list' ? { lines: [] } : { items: [] }) };
  if (type === 'stat') return { ...base, type, label: '', value: '', note: '' };
  if (type === 'progress') return { ...base, type, label: '', value: 0, max: 100, note: '' };
  if (type === 'links') return { ...base, type, heading: '', links: [] };
  if (type === 'divider') return { ...base, type: 'divider' };
  if (type === 'note') return { ...base, type: 'note', heading: '', text: '' };
  return { ...base, type: 'text', heading: '', text: '' };
}

export function normalizeBuilderStore(raw) {
  const out = { v: BUILDER_VERSION, tiles: {} };
  if (!raw || typeof raw !== 'object') return out;
  const tiles = raw.tiles && typeof raw.tiles === 'object' ? raw.tiles : {};
  for (const [rawId, def] of Object.entries(tiles)) {
    const doc = normalizeBuilderTile({ ...(def && typeof def === 'object' ? def : {}), id: rawId });
    if (doc) out.tiles[doc.id] = doc;
  }
  return out;
}

function defaultStorage() {
  try {
    return typeof globalThis !== 'undefined' && globalThis.localStorage ? globalThis.localStorage : null;
  } catch (err) {
    return null;
  }
}

export function loadBuilderStore(storage) {
  const target = storage || defaultStorage();
  if (!target) return normalizeBuilderStore(null);
  try {
    return normalizeBuilderStore(JSON.parse(target.getItem(BUILDER_KEY) || 'null'));
  } catch (err) {
    return normalizeBuilderStore(null);
  }
}

let builderStore = null;

function sharedStore() {
  try {
    return globalThis.__dayplannerBuilderStore || null;
  } catch (err) {
    return null;
  }
}

function store() {
  const shared = sharedStore();
  if (shared) {
    builderStore = normalizeBuilderStore(shared);
    return builderStore;
  }
  if (!builderStore) builderStore = loadBuilderStore();
  return builderStore;
}

export function saveBuilderStore(next, storage) {
  const clean = normalizeBuilderStore(next);
  builderStore = clean;
  try { globalThis.__dayplannerBuilderStore = clean; } catch (err) { /* ignore */ }
  const target = storage || defaultStorage();
  if (target) {
    try { target.setItem(BUILDER_KEY, JSON.stringify(clean)); } catch (err) { /* keep in memory */ }
  }
  return clean;
}

export function reloadBuilderStore(storage) {
  builderStore = loadBuilderStore(storage);
  try { globalThis.__dayplannerBuilderStore = builderStore; } catch (err) { /* ignore */ }
  return builderStore;
}

export function getBuilderStore() {
  return normalizeBuilderStore(store());
}

export function listBuilderTiles() {
  return Object.values(normalizeBuilderStore(store()).tiles);
}

export function getBuilderTile(id) {
  const key = normalizeBuilderId(id);
  return normalizeBuilderStore(store()).tiles[key] || null;
}

export function getCustomTileWidgets() {
  return listBuilderTiles().map((doc) => ({
    id: doc.id,
    title: doc.title,
    span: doc.width,
    minW: doc.minW,
    defaultH: doc.defaultH,
    custom: true,
    icon: doc.icon,
  }));
}

function nextBuilderId(tiles) {
  let n = 1;
  while (tiles[`tile-${n}`]) n += 1;
  return `tile-${n}`;
}

export function saveBuilderTile(raw, storage) {
  const st = normalizeBuilderStore(store());
  const rawId = normalizeBuilderId(raw && raw.id);
  const id = rawId && rawId !== 'tile-custom' ? rawId : nextBuilderId(st.tiles);
  let doc = normalizeBuilderTile({ ...raw, id });
  if (!doc) doc = defaultBuilderTile({ id });
  if (!rawId || rawId === 'tile-custom') doc.id = id;
  st.tiles[id] = doc;
  saveBuilderStore(st, storage);
  return doc;
}

export function deleteBuilderTile(id, storage) {
  const key = normalizeBuilderId(id);
  const st = normalizeBuilderStore(store());
  if (!key || !st.tiles[key]) return false;
  delete st.tiles[key];
  saveBuilderStore(st, storage);
  return true;
}

export function duplicateBuilderTile(id, storage) {
  const source = getBuilderTile(id);
  if (!source) return null;
  const st = normalizeBuilderStore(store());
  const nextId = nextBuilderId(st.tiles);
  const copy = normalizeBuilderTile({ ...source, id: nextId, title: `${source.title} copy` });
  st.tiles[nextId] = copy;
  saveBuilderStore(st, storage);
  return copy;
}

export function toggleBuilderCheck(tileId, blockId, index, storage) {
  const doc = getBuilderTile(tileId);
  if (!doc) return null;
  const block = doc.blocks.find((b) => b.id === blockId && b.type === 'checklist');
  const item = block && block.items[Number(index)];
  if (!item) return doc;
  item.done = !item.done;
  const st = normalizeBuilderStore(store());
  st.tiles[doc.id] = doc;
  saveBuilderStore(st, storage);
  return doc;
}

export function moveBuilderBlock(doc, blockId, dir) {
  const t = normalizeBuilderTile(doc);
  if (!t) return doc;
  const from = t.blocks.findIndex((b) => b.id === blockId);
  const to = from + (Number(dir) < 0 ? -1 : 1);
  if (from < 0 || to < 0 || to >= t.blocks.length) return t;
  const next = t.blocks.slice();
  const [block] = next.splice(from, 1);
  next.splice(to, 0, block);
  t.blocks = next;
  return t;
}

export function duplicateBuilderBlock(doc, blockId) {
  const t = normalizeBuilderTile(doc);
  if (!t) return doc;
  const index = t.blocks.findIndex((b) => b.id === blockId);
  if (index < 0 || t.blocks.length >= BLOCK_LIMIT) return t;
  const source = t.blocks[index];
  const used = new Set(t.blocks.map((b) => b.id));
  const base = `${source.id}-copy`.slice(0, 32);
  let id = base;
  let n = 2;
  while (used.has(id)) id = `${base}-${n++}`.slice(0, 40);
  const copy = JSON.parse(JSON.stringify(source));
  copy.id = id;
  t.blocks.splice(index + 1, 0, copy);
  for (const size of BUILDER_SIZES) {
    const variant = t.variants[size];
    if (variant && Array.isArray(variant.hide) && variant.hide.includes(source.id)) variant.hide.push(id);
  }
  return t;
}

export function resetBuilderStore(storage) {
  builderStore = normalizeBuilderStore(null);
  try { globalThis.__dayplannerBuilderStore = builderStore; } catch (err) { /* ignore */ }
  const target = storage || defaultStorage();
  if (target) {
    try { target.removeItem(BUILDER_KEY); } catch (err) { /* ignore */ }
  }
  return builderStore;
}

function multiline(value) {
  return esc(value).replace(/\n/g, '<br>');
}

function builderLinkHtml(link) {
  if (!link || !link.label) return '';
  const label = esc(link.label);
  if (link.href) {
    const external = link.external ? ' target="_blank" rel="noopener noreferrer"' : '';
    return `<a class="card-link tb-link" href="${esc(link.href)}"${external}>${label}</a>`;
  }
  const attrs = link.act ? ` data-act="${esc(link.act)}"` : link.nav ? ` data-nav="${esc(link.nav)}"` : '';
  return `<button type="button" class="card-link tb-link"${attrs}>${label}</button>`;
}

function inlineEditAttrs(block, field, opts, index) {
  if (!opts || !opts.editable) return '';
  const idx = index === undefined ? '' : ` data-builder-inline-index="${index}"`;
  return ` contenteditable="true" spellcheck="false" data-builder-inline="${esc(block.id)}" data-builder-inline-field="${esc(field)}"${idx}`;
}

function builderBlockHtml(doc, block, opts = {}) {
  const editable = Boolean(opts && opts.editable);
  const heading = block.heading
    ? `<b class="tb-heading"${inlineEditAttrs(block, 'heading', opts)}>${esc(block.heading)}</b>`
    : '';
  if (block.type === 'text' || block.type === 'note') {
    const cls = `tb-block ${block.type === 'note' ? 'tb-note' : 'tb-text'}`;
    return `<div class="${cls}">${heading}<p class="${editable && !block.text ? 'tb-inline-empty' : ''}"${inlineEditAttrs(block, 'text', opts)}>${multiline(block.text || '')}</p></div>`;
  }
  if (block.type === 'divider') return '<hr class="tb-divider" />';
  if (block.type === 'list') {
    const items = Array.isArray(block.lines) ? block.lines : [];
    return `<div class="tb-block tb-list">${heading}<ul>${items.length ? items.map((line, i) => `<li${inlineEditAttrs(block, 'lines', opts, i)}>${esc(line)}</li>`).join('') : '<li class="tb-empty">No items yet</li>'}</ul></div>`;
  }
  if (block.type === 'checklist') {
    const items = Array.isArray(block.items) ? block.items : [];
    return `<div class="tb-block tb-checklist">${heading}${items.length ? items.map((item, i) => `<div class="tb-check-item${item.done ? ' done' : ''}"><button type="button" class="needed-check" data-act="builder-check" data-tile="${esc(doc.id)}" data-block="${esc(block.id)}" data-index="${i}" aria-pressed="${item.done ? 'true' : 'false'}" aria-label="${item.done ? 'Mark open' : 'Mark done'}">${item.done ? icon('check', 11) : ''}</button><span${inlineEditAttrs(block, 'itemText', opts, i)}>${esc(item.text)}</span></div>`).join('') : '<div class="hint">No items yet</div>'}</div>`;
  }
  if (block.type === 'stat') {
    const label = block.label || (editable ? '' : 'Stat');
    const value = block.value || (editable ? '' : '—');
    return `<div class="tb-block tb-stat"><span class="tb-stat-label${editable && !block.label ? ' tb-inline-empty' : ''}"${inlineEditAttrs(block, 'label', opts)}>${esc(label)}</span><b class="tb-stat-value${editable && !block.value ? ' tb-inline-empty' : ''}"${inlineEditAttrs(block, 'value', opts)}>${esc(value)}</b>${block.note || editable ? `<small class="${editable && !block.note ? 'tb-inline-empty' : ''}"${inlineEditAttrs(block, 'note', opts)}>${esc(block.note || '')}</small>` : ''}</div>`;
  }
  if (block.type === 'progress') {
    const max = Math.max(1, Number(block.max) || 100);
    const val = Math.max(0, Number(block.value) || 0);
    const pct = Math.min(100, Math.round((val / max) * 100));
    const label = block.label || (editable ? '' : 'Progress');
    return `<div class="tb-block tb-progress"><div class="tb-progress-head"><span class="${editable && !block.label ? 'tb-inline-empty' : ''}"${inlineEditAttrs(block, 'label', opts)}>${esc(label)}</span><b>${val}/${max}</b></div><div class="tb-bar"><i style="width:${pct}%"></i></div>${block.note || editable ? `<small class="${editable && !block.note ? 'tb-inline-empty' : ''}"${inlineEditAttrs(block, 'note', opts)}>${esc(block.note || '')}</small>` : ''}</div>`;
  }
  if (block.type === 'links') {
    const links = Array.isArray(block.links) ? block.links : [];
    return `<div class="tb-block tb-links">${heading}<div class="tb-link-row">${links.length ? links.map(builderLinkHtml).join('') : '<span class="hint">No links yet</span>'}</div></div>`;
  }
  return '';
}

// Resolve the content source for a custom tile: blocks, its own layout, or a linked template.
function builderContent(t, opts = {}) {
  const tpl = opts.templateDef !== undefined ? opts.templateDef : (t.templateId ? getTileTemplateDef(t.templateId) : null);
  const mode = t.contentMode === 'template' && tpl ? 'template' : t.contentMode === 'layout' ? 'layout' : 'blocks';
  const layout = mode === 'template' ? (tpl.body || '') : mode === 'layout' ? (t.body || (tpl && tpl.body) || '') : '';
  const vars = t.vars && Object.keys(t.vars).length ? t.vars : (tpl && tpl.vars) || {};
  const sample = t.sample || (tpl && tpl.sample) || '';
  const source = t.source || (tpl && tpl.source) || '';
  const shortcuts = t.shortcuts || (tpl && tpl.shortcuts) || '';
  return { mode, tpl, layout, vars, sample, source, shortcuts };
}

function builderShortcuts(t, content) {
  const list = [];
  const seen = new Set();
  const add = (link) => {
    if (!link || !link.label) return;
    const key = `${link.label}|${link.href || ''}|${link.act || ''}|${link.nav || ''}`;
    if (seen.has(key)) return;
    seen.add(key);
    list.push(link);
  };
  for (const link of parseShortcutLines(content.shortcuts)) add(link);
  for (const block of t.blocks) {
    if (block.type !== 'links' || !Array.isArray(block.links)) continue;
    for (const link of block.links) add(link);
  }
  return list.slice(0, 8);
}

export function builderBodyHtml(doc, density = 'regular', opts = {}) {
  const t = normalizeBuilderTile(doc);
  if (!t) return '';
  const d = BUILDER_SIZES.includes(density) ? density : 'regular';
  const content = builderContent(t, opts);
  const baseVariant = content.tpl && content.tpl.variants ? content.tpl.variants[d] : null;
  const variant = resolveTileVariant(t.variants[d], baseVariant);
  const parts = [];
  if (variant.showShortcuts) {
    const shortcutsHtml = shortcutListHtml(builderShortcuts(t, content));
    if (shortcutsHtml) parts.push(shortcutsHtml);
  }
  if (variant.showContent) {
    if (content.mode !== 'blocks' && content.layout) {
      parts.push(renderTemplateBody({ body: content.layout, vars: content.vars, sample: content.sample, source: content.source }));
    } else {
      const hide = new Set(variant.hide || []);
      const blocks = t.blocks.filter((b) => !hide.has(b.id));
      parts.push(blocks.map((b) => builderBlockHtml(t, b, opts)).join(''));
    }
  }
  const html = parts.join('');
  return `<div class="tb-body tb-cols-${variant.columns === 2 ? 2 : 1}" data-builder-density="${d}" data-builder-mode="${content.mode}" data-show-shortcuts="${variant.showShortcuts ? 'true' : 'false'}" data-show-content="${variant.showContent ? 'true' : 'false'}">${html || '<div class="hint tb-empty">Nothing shows at this size.</div>'}</div>`;
}

export function builderDocCard(docOrId, density = 'regular', opts = {}) {
  const raw = typeof docOrId === 'string' ? getBuilderTile(docOrId) : docOrId;
  const t = normalizeBuilderTile(raw);
  if (!t) return '';
  const d = BUILDER_SIZES.includes(density) ? density : 'regular';
  const tpl = opts.templateDef !== undefined ? opts.templateDef : (t.templateId ? getTileTemplateDef(t.templateId) : null);
  const baseVariant = tpl && tpl.variants ? tpl.variants[d] : null;
  const variant = resolveTileVariant(t.variants[d], baseVariant);
  const cardClass = ['builder-card', t.cardClass].filter(Boolean).join(' ');
  return tileCard(t.id, {
    title: t.title,
    icon: t.icon,
    head: t.head,
    tools: t.tools,
    cardClass,
    meta: t.meta || '',
    attrs: `data-builder-tile="${esc(t.id)}" data-tile-clickable="${variant.clickable ? 'true' : 'false'}" data-tile-density="${d}"`,
    body: builderBodyHtml(t, d, opts),
  });
}

export function builderDocAtWidth(doc, width) {
  return builderDocCard(doc, tileDensity(width));
}
