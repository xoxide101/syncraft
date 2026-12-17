// Tile template system for dashboard widgets.
//
// Every tile card is built from a named template with shell and content fields:
//   title, titleHtml, tip, icon, meta, links, headExtra, body, body layout,
//   head, tools, cardClass, headClass, className, attrs,
//   source (script command), vars (variable map), sample (JSON data).
//
// Built-in defaults live in TILE_TEMPLATES. Custom templates and per-tile
// template choices live in localStorage under TILE_TEMPLATE_KEY. A tile can
// call any template with tileCard(widgetId, { template: 'my-template', ... })
// or by assigning a template to the widget in its setup panel.
//
// Content layout placeholders:
//   {{name}}                    insert an escaped value
//   {{#name}}...{{/name}}       repeat for each item in a list
// `vars` maps a placeholder name to a path in the JSON data (for example
// `title -> data.title`). `sample` is the JSON the script prints. The browser
// mock stores the script command in `source`; it does not run shell or Python.

import { icon } from './icons.js?v=20261217za';
import { esc } from './logic.js?v=20261217za';
import {
  TILE_LANGUAGE_FIELDS, TILE_SIZES, normalizeTileVariant, resolveTileVariant, tileSizeForWidth, parseShortcutLines,
} from './tile-language.js?v=20261217za';

export const TILE_TEMPLATE_KEY = 'studyplanner.mock.tiles.v1';
export const TILE_TEMPLATE_VERSION = 1;

export const TILE_TEMPLATE_VARIABLES = [
  'title', 'titleHtml', 'tip', 'icon', 'meta', 'links', 'headExtra', 'body',
  'head', 'tools', 'cardClass', 'headClass', 'className', 'attrs',
];

// Shared with the Tile builder through js/tile-language.js.
export const TILE_TEMPLATE_FIELDS = TILE_LANGUAGE_FIELDS;

const TEMPLATE_TOOLS = ['head', 'corner', 'none'];
const TEXT_FIELDS = ['title', 'titleHtml', 'tip', 'icon', 'meta', 'headExtra', 'cardClass', 'headClass', 'className', 'attrs', 'source', 'body', 'shortcuts'];
const TEMPLATE_VAR_NAME = /^[A-Za-z_][\w.-]*$/;

// Default variables for each dashboard widget. Change a value here to change
// the tile everywhere, or pass the same name in the tileCard() call to change
// one tile. `tools: 'corner'` moves the setup gear into the tile corner and
// `head: false` hides the title row for content-first tiles.
export const TILE_TEMPLATES = {
  ideas: { title: 'Thought inbox', icon: 'spark', cardClass: 'idea-inbox-card', tools: 'head' },
  plan: { title: 'Today’s plan', icon: 'tasks', tools: 'head' },
  due: { title: 'Due next', icon: 'flag', tools: 'head' },
  calendarMini: { title: 'Mini calendar', icon: 'calendar', tools: 'head' },
  timer: { title: 'Focus timer', icon: 'timer', head: false, tools: 'corner' },
  capture: { title: 'Add a thought', icon: 'spark', tools: 'head' },
  calculator: { title: 'Calculator', icon: 'calculator', tools: 'head' },
  library: { title: 'Syncraft library', icon: 'book', cardClass: 'lib-card', headClass: 'lib-head', tools: 'head' },
  calendarMonth: { title: 'Month calendar', icon: 'calendar', cardClass: 'dash-cal-month', tools: 'head' },
  history: { title: 'Today’s history', icon: 'clock', tools: 'head' },
  cards: { title: 'Flashcards ready', icon: 'cards', tools: 'head' },
  pulse: { title: 'Subject pulse', icon: 'progress', tools: 'head' },
  todos: { title: 'To-dos', icon: 'check', cardClass: 'dash-todos-card', tools: 'head' },
  loose: { title: 'Loose notes & scraps', icon: 'spark', cardClass: 'dash-loose-card', tools: 'head' },
  checklists: { title: 'Checklists', icon: 'notes', cardClass: 'dash-checklists-card', tools: 'head' },
  needed: { title: 'Needed list', icon: 'check', cardClass: 'dash-needed-card', tools: 'head' },
  emails: { title: 'Emails', icon: 'mail', cardClass: 'dash-emails-card', tools: 'head' },
  timeDate: { title: 'Time & date', icon: 'clock', cardClass: 'dash-clock-card', head: false, tools: 'corner' },
  weather: { title: 'Weather', icon: 'cloud', cardClass: 'dash-weather-card', head: false, tools: 'corner' },
  yearlyGoals: { title: 'Yearly goals', icon: 'target', cardClass: 'dash-launch-card', tools: 'head' },
  yearlyReview: { title: 'Yearly review', icon: 'star', cardClass: 'dash-launch-card', tools: 'head' },
  letter: { title: 'Letter to myself', icon: 'mail', cardClass: 'dash-launch-card', tools: 'head' },
  readingList: { title: 'Reading list', icon: 'book', cardClass: 'dash-launch-card', tools: 'head' },
  bucketList: { title: 'Bucket list', icon: 'flag', cardClass: 'dash-launch-card', tools: 'head' },
  birthdays: { title: 'Birthdays & dates', icon: 'calendar', cardClass: 'dash-launch-card', tools: 'head' },
  selfCare: { title: 'Self-care', icon: 'heart', cardClass: 'dash-launch-card', tools: 'head' },
  cleaning: { title: 'Cleaning planner', icon: 'spark', cardClass: 'dash-launch-card', tools: 'head' },
  grocery: { title: 'Grocery list', icon: 'check', cardClass: 'dash-launch-card', tools: 'head' },
  bills: { title: 'Bill tracker', icon: 'doc', cardClass: 'dash-launch-card', tools: 'head' },
  customPages: { title: 'Custom pages', icon: 'edit', cardClass: 'dash-launch-card', tools: 'head' },
  noteTemplates: { title: 'Note templates', icon: 'doc', cardClass: 'dash-launch-card', tools: 'head' },
  notes: { title: 'Notes', icon: 'notes', cardClass: 'dash-launch-card', tools: 'head' },
  healthTrackers: { title: 'Health trackers', icon: 'heart', cardClass: 'dash-launch-card', tools: 'head' },
};

// Tile density comes from the tile width in 24-column units.
export function tileDensity(columns) {
  return tileSizeForWidth(columns);
}

function defaultStorage() {
  try {
    return typeof globalThis !== 'undefined' && globalThis.localStorage ? globalThis.localStorage : null;
  } catch (err) {
    return null;
  }
}

// Built-in ids keep their camelCase name. New custom ids become short slugs.
export function normalizeTemplateId(raw) {
  const text = String(raw == null ? '' : raw).trim().slice(0, 60);
  if (!text) return '';
  if (TILE_TEMPLATES[text]) return text;
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
}

function cleanText(value, max) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function normalizeLinks(raw) {
  if (raw === undefined || raw === null) return undefined;
  if (typeof raw === 'string') {
    const text = raw.trim().slice(0, 2000);
    return text || undefined;
  }
  const list = Array.isArray(raw) ? raw : [raw];
  const out = [];
  for (const item of list) {
    if (typeof item === 'string') {
      const text = item.trim().slice(0, 300);
      if (text) out.push(text);
      continue;
    }
    if (!item || typeof item !== 'object') continue;
    const link = {};
    for (const key of ['label', 'title', 'icon', 'href', 'act', 'nav', 'attrs']) {
      const value = cleanText(item[key], 300);
      if (value) link[key] = value;
    }
    if (item.iconSize !== undefined && Number.isFinite(Number(item.iconSize))) {
      link.iconSize = Math.max(8, Math.min(32, Math.round(Number(item.iconSize))));
    }
    if (item.external) link.external = true;
    if (Object.keys(link).length) out.push(link);
  }
  return out.length ? out.slice(0, 8) : undefined;
}

// Variable map: placeholder name -> JSON path. Accepts an object or JSON text.
export function normalizeTemplateVars(raw) {
  let value = raw;
  if (typeof value === 'string') {
    const text = value.trim();
    if (!text) return {};
    try { value = JSON.parse(text); } catch (err) { return {}; }
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const out = {};
  for (const [rawName, rawPath] of Object.entries(value).slice(0, 40)) {
    const name = String(rawName == null ? '' : rawName).trim().slice(0, 40);
    const path = typeof rawPath === 'string' ? rawPath.trim().slice(0, 160) : '';
    if (TEMPLATE_VAR_NAME.test(name) && path) out[name] = path;
  }
  return out;
}

// Sample data stays as JSON text so a half-written edit does not break the form.
export function normalizeTemplateSample(raw) {
  if (raw === undefined || raw === null) return '';
  if (typeof raw === 'string') return raw.trim().slice(0, 20000);
  try { return JSON.stringify(raw, null, 2).slice(0, 20000); } catch (err) { return ''; }
}

// Parse sample JSON text. Invalid or empty data becomes an empty object.
export function parseTemplateData(sample) {
  if (sample === undefined || sample === null || sample === '') return {};
  if (typeof sample === 'string') {
    try { return JSON.parse(sample); } catch (err) { return {}; }
  }
  return sample;
}

// Return an error message for invalid JSON in a template field, or ''.
export function templateJsonError(field, raw) {
  const value = typeof raw === 'string' ? raw.trim() : raw;
  if (value === '' || value === undefined || value === null) return '';
  if (field === 'vars') {
    if (typeof value === 'object' && !Array.isArray(value)) return '';
    try {
      const parsed = JSON.parse(value);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return 'Variables must be a JSON object.';
      return '';
    } catch (err) {
      return 'Variables must be valid JSON.';
    }
  }
  if (typeof value !== 'string') return '';
  try { JSON.parse(value); return ''; } catch (err) { return 'Sample data must be valid JSON.'; }
}

// Keep only known template fields and clean their values.
export function normalizeTileTemplate(raw) {
  if (!raw || typeof raw !== 'object') return {};
  const out = {};
  for (const key of TEXT_FIELDS) {
    const value = cleanText(raw[key], key === 'body' ? 20000 : key === 'source' ? 500 : key === 'shortcuts' ? 2000 : 400);
    if (value) out[key] = value;
  }
  if (raw.head !== undefined) out.head = raw.head !== false && raw.head !== 'false' && raw.head !== 0;
  if (raw.tools !== undefined) out.tools = TEMPLATE_TOOLS.includes(raw.tools) ? raw.tools : 'head';
  if (raw.links !== undefined) {
    const links = normalizeLinks(raw.links);
    if (links !== undefined) out.links = links;
  }
  const vars = normalizeTemplateVars(raw.vars);
  if (Object.keys(vars).length) out.vars = vars;
  const sample = normalizeTemplateSample(raw.sample);
  if (sample) out.sample = sample;
  if (raw.variants && typeof raw.variants === 'object') {
    const variants = {};
    for (const size of TILE_SIZES) {
      const v = normalizeTileVariant(raw.variants[size], []);
      if (v.columns !== null || v.showShortcuts !== null || v.showContent !== null || v.clickable !== null) variants[size] = v;
    }
    if (Object.keys(variants).length) out.variants = variants;
  }
  return out;
}

export function normalizeTileTemplateStore(raw) {
  const out = { v: TILE_TEMPLATE_VERSION, templates: {}, assignments: {} };
  if (!raw || typeof raw !== 'object') return out;
  const templates = raw.templates && typeof raw.templates === 'object' ? raw.templates : {};
  for (const [rawId, def] of Object.entries(templates)) {
    const id = normalizeTemplateId(rawId);
    if (!id) continue;
    const clean = normalizeTileTemplate(def);
    if (Object.keys(clean).length) out.templates[id] = clean;
  }
  const assignments = raw.assignments && typeof raw.assignments === 'object' ? raw.assignments : {};
  for (const [widgetId, rawTpl] of Object.entries(assignments)) {
    const wid = String(widgetId || '').trim();
    const tid = normalizeTemplateId(rawTpl);
    if (!wid || !tid || tid === wid) continue;
    out.assignments[wid] = tid;
  }
  return out;
}

export function loadTileTemplateStore(storage) {
  const target = storage || defaultStorage();
  if (!target) return normalizeTileTemplateStore(null);
  try {
    return normalizeTileTemplateStore(JSON.parse(target.getItem(TILE_TEMPLATE_KEY) || 'null'));
  } catch (err) {
    return normalizeTileTemplateStore(null);
  }
}

let templateStore = null;

function store() {
  if (!templateStore) templateStore = loadTileTemplateStore();
  return templateStore;
}

export function saveTileTemplateStore(next, storage) {
  const clean = normalizeTileTemplateStore(next);
  templateStore = clean;
  const target = storage || defaultStorage();
  if (target) {
    try {
      target.setItem(TILE_TEMPLATE_KEY, JSON.stringify(clean));
    } catch (err) {
      // Storage may be full or blocked. Keep the templates in memory.
    }
  }
  return clean;
}

export function reloadTileTemplates(storage) {
  templateStore = loadTileTemplateStore(storage);
  return templateStore;
}

export function getTileTemplateStore() {
  return normalizeTileTemplateStore(store());
}

function nextCustomId(st) {
  let n = 1;
  while (TILE_TEMPLATES[`custom-${n}`] || st.templates[`custom-${n}`]) n += 1;
  return `custom-${n}`;
}

// Create a new custom template. Returns its id.
export function createTileTemplate(def = {}, storage) {
  const st = normalizeTileTemplateStore(store());
  const id = normalizeTemplateId(def.id) || nextCustomId(st);
  const clean = normalizeTileTemplate(def);
  if (!clean.title) clean.title = 'Custom tile';
  if (!clean.icon) clean.icon = 'spark';
  st.templates[id] = clean;
  saveTileTemplateStore(st, storage);
  return id;
}

// Save a custom template, or override a built-in template with the same id.
export function saveTileTemplate(id, def, storage) {
  const st = normalizeTileTemplateStore(store());
  const tid = normalizeTemplateId(id) || nextCustomId(st);
  const clean = normalizeTileTemplate(def);
  if (!clean.title && TILE_TEMPLATES[tid]) clean.title = TILE_TEMPLATES[tid].title;
  if (!clean.icon && TILE_TEMPLATES[tid]) clean.icon = TILE_TEMPLATES[tid].icon;
  st.templates[tid] = clean;
  saveTileTemplateStore(st, storage);
  return tid;
}

// Make a custom copy of any built-in or custom template. Returns the new id.
export function duplicateTileTemplate(sourceId, storage) {
  const st = normalizeTileTemplateStore(store());
  const source = normalizeTemplateId(sourceId);
  const base = resolveTileTemplate(source);
  const baseId = normalizeTemplateId(`${source}-copy`) || 'custom-copy';
  let id = baseId;
  let n = 2;
  while (TILE_TEMPLATES[id] || st.templates[id]) {
    id = `${baseId}-${n}`;
    n += 1;
  }
  const def = normalizeTileTemplate({ ...base, title: `${base.title || source} copy` });
  st.templates[id] = def;
  saveTileTemplateStore(st, storage);
  return id;
}

// Delete a custom template or remove a built-in override.
export function deleteTileTemplate(id, storage) {
  const tid = normalizeTemplateId(id);
  const st = normalizeTileTemplateStore(store());
  if (!tid || !st.templates[tid]) return false;
  delete st.templates[tid];
  for (const [widgetId, assigned] of Object.entries(st.assignments)) {
    if (assigned === tid) delete st.assignments[widgetId];
  }
  saveTileTemplateStore(st, storage);
  return true;
}

export function resetTileTemplates(storage) {
  templateStore = normalizeTileTemplateStore(null);
  const target = storage || defaultStorage();
  if (target) {
    try {
      target.removeItem(TILE_TEMPLATE_KEY);
    } catch (err) {
      // ignore
    }
  }
  return templateStore;
}

// List every built-in and custom template for pickers and the manager dialog.
export function listTileTemplates() {
  const st = store();
  const ids = [...Object.keys(TILE_TEMPLATES)];
  for (const id of Object.keys(st.templates)) {
    if (!ids.includes(id)) ids.push(id);
  }
  return ids.map((id) => {
    const builtin = Boolean(TILE_TEMPLATES[id]);
    const custom = Boolean(st.templates[id]);
    const merged = { ...(TILE_TEMPLATES[id] || {}), ...(st.templates[id] || {}) };
    return {
      id,
      title: merged.title || id,
      icon: merged.icon || 'info',
      builtin,
      custom,
      overridden: builtin && custom,
      head: merged.head !== false,
      tools: merged.tools || 'head',
    };
  });
}

export function getAssignedTemplate(widgetId) {
  const wid = String(widgetId || '').trim();
  if (!wid) return '';
  return store().assignments[wid] || '';
}

// Assign a template to one widget. An empty id or the widget's own id resets it.
export function assignTileTemplate(widgetId, templateId, storage) {
  const st = normalizeTileTemplateStore(store());
  const wid = String(widgetId || '').trim();
  const tid = normalizeTemplateId(templateId);
  if (!wid) return st;
  if (!tid || tid === wid) delete st.assignments[wid];
  else st.assignments[wid] = tid;
  return saveTileTemplateStore(st, storage);
}

// Return the stored template definition (built-in plus custom override), or null.
export function getTileTemplateDef(id) {
  const st = store();
  const key = normalizeTemplateId(id);
  const builtin = TILE_TEMPLATES[key];
  const custom = st.templates[key];
  if (!builtin && !custom) return null;
  return builtin ? { ...builtin, ...(custom || {}) } : { ...custom };
}

// Merge a template's defaults with per-render variables.
export function resolveTileTemplate(id, vars = {}) {
  const base = getTileTemplateDef(id) || { title: String(id || 'Tile'), icon: 'info', tools: 'head' };
  const out = { ...base };
  for (const name of TILE_TEMPLATE_VARIABLES) {
    if (vars[name] !== undefined) out[name] = vars[name];
  }
  return out;
}

function tileLinkHtml(link) {
  if (typeof link === 'string') return link;
  if (!link || typeof link !== 'object') return '';
  const label = link.label || '';
  const title = esc(link.title || label);
  const iconName = link.icon || 'right';
  const iconSize = Number(link.iconSize) || 13;
  const text = `<span class="tile-link-label">${esc(label)}</span>${icon(iconName, iconSize)}`;
  if (link.href) {
    const external = link.external ? ' target="_blank" rel="noopener noreferrer"' : '';
    return `<a class="card-link" href="${esc(link.href)}"${external} title="${title}" aria-label="${title}">${text}</a>`;
  }
  const attrs = link.attrs || (link.act ? `data-act="${esc(link.act)}"` : link.nav ? `data-nav="${esc(link.nav)}"` : '');
  return `<button type="button" class="card-link"${attrs ? ` ${attrs}` : ''} title="${title}" aria-label="${title}">${text}</button>`;
}

function tileLinksHtml(links) {
  if (!links) return '';
  if (typeof links === 'string') return links;
  const list = Array.isArray(links) ? links : [links];
  const html = list.map(tileLinkHtml).join('');
  return html ? `<div class="tile-head-links">${html}</div>` : '';
}

// Clickable shortcut buttons shown inside a tile when a size turns shortcuts on.
export function shortcutLinkHtml(link) {
  if (!link || !link.label) return '';
  const label = esc(link.label);
  if (link.href) {
    const external = link.external ? ' target="_blank" rel="noopener noreferrer"' : '';
    return `<a class="card-link tb-shortcut" href="${esc(link.href)}"${external}>${label}</a>`;
  }
  const attrs = link.act ? ` data-act="${esc(link.act)}"` : link.nav ? ` data-nav="${esc(link.nav)}"` : '';
  return `<button type="button" class="card-link tb-shortcut"${attrs}>${label}</button>`;
}

export function shortcutListHtml(links) {
  const list = Array.isArray(links) ? links.filter((l) => l && l.label) : [];
  if (!list.length) return '';
  return `<div class="tb-shortcuts">${list.map(shortcutLinkHtml).join('')}</div>`;
}

function pathValue(data, rawPath) {
  const path = String(rawPath || '').trim();
  if (!path) return undefined;
  const walk = (root, parts) => {
    let cur = root;
    for (const part of parts) {
      if (cur === null || cur === undefined) return undefined;
      cur = cur[part];
    }
    return cur;
  };
  const parts = path.split('.').filter(Boolean);
  let value = walk(data, parts);
  if (value === undefined && parts[0] === 'data') value = walk(data, parts.slice(1));
  return value;
}

// Build the placeholder context from a template's sample data and variable map.
export function templateContext(def) {
  const t = def && typeof def === 'object' ? def : {};
  const data = parseTemplateData(t.sample);
  const vars = normalizeTemplateVars(t.vars);
  const ctx = {};
  if (data && typeof data === 'object' && !Array.isArray(data)) Object.assign(ctx, data);
  else if (data !== undefined && data !== null && data !== '') ctx.value = data;
  if (t.title !== undefined && ctx.title === undefined) ctx.title = t.title;
  if (t.icon !== undefined && ctx.icon === undefined) ctx.icon = t.icon;
  if (t.meta !== undefined && ctx.meta === undefined) ctx.meta = t.meta;
  for (const [name, path] of Object.entries(vars)) {
    const value = pathValue(data, path);
    if (value !== undefined) ctx[name] = value;
  }
  return ctx;
}

// Fill {{name}} and {{#name}}...{{/name}} placeholders in a content layout.
// Values are HTML-escaped. Unresolved placeholders stay as written.
export function interpolateTemplate(html, context = {}) {
  let out = String(html == null ? '' : html);
  if (!out.includes('{{')) return out;
  const ctx = context && typeof context === 'object' ? context : {};
  const loop = /\{\{\#\s*([A-Za-z0-9_.-]+)\s*\}\}([\s\S]*?)\{\{\/\s*\1\s*\}\}/g;
  out = out.replace(loop, (match, name, inner) => {
    if (!(name in ctx)) return match;
    const value = ctx[name];
    const list = Array.isArray(value) ? value : value && typeof value === 'object' ? [value] : value ? [value] : [];
    return list.map((item) => {
      const innerCtx = { ...ctx };
      if (item && typeof item === 'object' && !Array.isArray(item)) Object.assign(innerCtx, item);
      innerCtx['.'] = item;
      return interpolateTemplate(inner, innerCtx);
    }).join('');
  });
  return out.replace(/\{\{\s*([A-Za-z0-9_.-]+)\s*\}\}/g, (match, name) => {
    let value;
    if (name in ctx) value = ctx[name];
    else if (name.includes('.')) value = pathValue(ctx, name);
    if (value === undefined) return match;
    if (value === null) return '';
    if (typeof value === 'object') return esc(JSON.stringify(value));
    return esc(String(value));
  });
}

// Render a template body with its own sample data and variable map.
export function renderTemplateBody(def) {
  const t = def && typeof def === 'object' ? def : {};
  const body = typeof t.body === 'string' ? t.body : '';
  if (!body || !body.includes('{{')) return body;
  return interpolateTemplate(body, templateContext(t));
}

// Build one tile card from its named template and variables.
export function tileCard(widgetId, vars = {}) {
  const st = store();
  const wid = normalizeTemplateId(widgetId);
  const templateId = normalizeTemplateId(vars.template) || st.assignments[wid] || wid;
  const widgetBuiltin = TILE_TEMPLATES[wid];
  const widgetBase = widgetBuiltin
    ? { ...widgetBuiltin, ...(st.templates[wid] || {}) }
    : { title: String(widgetId || 'Tile'), icon: 'info', tools: 'head' };
  let base = widgetBase;
  if (templateId !== wid) {
    const otherBuiltin = TILE_TEMPLATES[templateId];
    const otherCustom = st.templates[templateId];
    if (otherBuiltin) base = { ...widgetBase, ...otherBuiltin, ...(otherCustom || {}) };
    else if (otherCustom) base = { ...widgetBase, ...otherCustom };
  }
  const t = { ...base };
  for (const name of TILE_TEMPLATE_VARIABLES) {
    if (vars[name] !== undefined) t[name] = vars[name];
  }
  for (const name of ['source', 'vars', 'sample']) {
    if (vars[name] !== undefined) t[name] = vars[name];
  }
  const density = TILE_SIZES.includes(vars.density) ? vars.density : '';
  const baseVariant = density && t.variants && typeof t.variants === 'object' ? t.variants[density] : null;
  const variant = density ? resolveTileVariant(vars.variant, baseVariant) : null;
  const classes = ['card', t.cardClass, t.className].filter(Boolean).join(' ');
  const extraAttrs = [];
  if (t.attrs) extraAttrs.push(String(t.attrs).trim());
  if (variant) {
    extraAttrs.push(`data-tile-density="${esc(density)}"`);
    extraAttrs.push(`data-tile-clickable="${variant.clickable ? 'true' : 'false'}"`);
  }
  const attrs = extraAttrs.length ? ` ${extraAttrs.join(' ')}` : '';
  const tools = t.tools === 'none'
    ? ''
    : t.tools === 'corner'
      ? '<div class="tile-corner-tools" data-tile-tools></div>'
      : '';
  const hasHead = t.head !== false;
  const head = hasHead
    ? `<div class="card-head${t.headClass ? ` ${t.headClass}` : ''}">
      <span class="card-title" title="${esc(t.tip || t.title)}">${icon(t.icon || 'info', 15)}<span class="tile-title-text">${t.titleHtml || esc(t.title)}</span></span>
      ${t.meta || ''}
      ${tileLinksHtml(t.links)}
      ${t.headExtra || ''}
    </div>`
    : '';
  const templateAttrs = templateId !== wid
    ? ` data-tile-template="${esc(templateId)}" data-tile-widget="${esc(wid)}"`
    : ` data-tile-template="${esc(wid)}"`;
  let body = renderTemplateBody(t);
  if (variant) {
    const shortcuts = parseShortcutLines(vars.shortcuts !== undefined ? vars.shortcuts : t.shortcuts);
    const parts = [];
    if (variant.showShortcuts) parts.push(shortcutListHtml(shortcuts));
    if (variant.showContent) parts.push(body);
    body = `<div class="tb-body tb-cols-${variant.columns === 2 ? 2 : 1}" data-show-shortcuts="${variant.showShortcuts ? 'true' : 'false'}" data-show-content="${variant.showContent ? 'true' : 'false'}">${parts.join('') || '<div class="hint tb-empty">Nothing shows at this size.</div>'}</div>`;
  }
  return `<section class="${classes}"${templateAttrs}${attrs}>${head}${tools}${body}</section>`;
}
