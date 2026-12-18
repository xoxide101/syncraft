// Planner templates gallery: ready-made dashboard layouts plus templates
// people save from their own dashboard.
// Built-ins reuse the default layout and the saved layout profiles. Saved
// templates live in localStorage under USER_TEMPLATES_KEY.

import { defaultDashLayout, normalizeDashLayout } from './dashboard.js?v=20261217zf';
import { defaultProfiles } from './profiles.js?v=20261217zf';

export const PLANNER_TEMPLATE_IDS = ['starter', 'launch', 'study', 'work', 'evening', 'exam', 'holiday'];
export const USER_TEMPLATES_KEY = 'studyplanner.mock.plannertemplates.v1';
export const USER_TEMPLATE_LIMIT = 12;
export const USER_TEMPLATE_TITLE_MAX = 40;
export const USER_TEMPLATE_DESC_MAX = 160;

// One-screen layout from a widget list and optional size overrides.
function templateLayout(ids, sizes = {}) {
  const base = defaultDashLayout();
  base.slides = 1;
  base.pages = [ids.slice()];
  base.sizes = { ...base.sizes, ...sizes };
  return normalizeDashLayout(base);
}

export function defaultPlannerTemplates() {
  const profiles = defaultProfiles();
  return [
    {
      id: 'starter',
      title: 'Student starter',
      desc: 'Three screens: your day tools, your library and calendar, and the 14 launch tiles for every page.',
      layout: defaultDashLayout(),
    },
    {
      id: 'launch',
      title: 'Launch pad',
      desc: 'One screen with all 14 launch tiles. Best when you want every page in one place.',
      layout: profiles.launch,
    },
    {
      id: 'study',
      title: 'Study day',
      desc: 'One screen for classes: clock, timer, plan, flashcards, calendar, thoughts and to-dos.',
      layout: profiles.study,
    },
    {
      id: 'work',
      title: 'Work day',
      desc: 'One screen for work: clock, timer, plan, due tasks, thoughts and mini calendar.',
      layout: profiles.work,
    },
    {
      id: 'evening',
      title: 'Evening wind-down',
      desc: 'One screen for the evening: clock, weather, due tasks, thoughts, loose notes, checklists and needed list.',
      layout: profiles.evening,
    },
    {
      id: 'exam',
      title: 'Exam week',
      desc: 'One screen for revision: timer, plan, due tasks, flashcards, calendar, subject pulse, notes and health pages.',
      layout: templateLayout(
        ['timer', 'plan', 'due', 'cards', 'calendarMini', 'todos', 'pulse', 'yearlyGoals', 'notes', 'healthTrackers', 'selfCare', 'readingList'],
        {
          timer: { w: 6, h: 0, x: 0 }, plan: { w: 12, h: 0, x: 6 }, due: { w: 12, h: 0, x: 0 },
          cards: { w: 6, h: 0, x: 12 }, calendarMini: { w: 6, h: 0, x: 18 }, todos: { w: 8, h: 0, x: 0 },
          pulse: { w: 8, h: 0, x: 8 }, yearlyGoals: { w: 6, h: 0, x: 16 }, notes: { w: 6, h: 0, x: 0 },
          healthTrackers: { w: 6, h: 0, x: 6 }, selfCare: { w: 6, h: 0, x: 12 }, readingList: { w: 6, h: 0, x: 18 },
        },
      ),
    },
    {
      id: 'holiday',
      title: 'Holiday',
      desc: 'One screen for a break: month calendar, clock, weather, grocery and bills, plus bucket list, birthdays, reading and letter.',
      layout: templateLayout(
        ['calendarMonth', 'timeDate', 'weather', 'grocery', 'bills', 'birthdays', 'bucketList', 'readingList', 'letter', 'noteTemplates', 'yearlyReview'],
        {
          calendarMonth: { w: 16, h: 0, x: 0 }, timeDate: { w: 8, h: 0, x: 16 }, weather: { w: 12, h: 0, x: 12 },
          grocery: { w: 6, h: 0, x: 0 }, bills: { w: 6, h: 0, x: 6 }, birthdays: { w: 6, h: 0, x: 12 },
          bucketList: { w: 6, h: 0, x: 18 }, readingList: { w: 6, h: 0, x: 0 }, letter: { w: 6, h: 0, x: 6 },
          noteTemplates: { w: 6, h: 0, x: 12 }, yearlyReview: { w: 6, h: 0, x: 18 },
        },
      ),
    },
  ];
}

function defaultTemplateDesc(layout) {
  return `${layout && Array.isArray(layout.pages) ? layout.pages.length : 1} screen layout saved from your dashboard.`;
}

function normalizeUserTemplate(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const id = String(raw.id || '').trim().slice(0, 60);
  const title = String(raw.title || '').trim().slice(0, USER_TEMPLATE_TITLE_MAX);
  if (!id || !title || !raw.layout || typeof raw.layout !== 'object') return null;
  const desc = String(raw.desc || '').trim().slice(0, USER_TEMPLATE_DESC_MAX);
  return {
    id,
    title,
    desc,
    custom: true,
    layout: normalizeDashLayout(raw.layout),
    savedAt: String(raw.savedAt || ''),
  };
}

export function normalizeUserTemplates(raw) {
  if (!Array.isArray(raw)) return [];
  const seen = new Set();
  const out = [];
  for (const item of raw) {
    const tpl = normalizeUserTemplate(item);
    if (!tpl || seen.has(tpl.id)) continue;
    seen.add(tpl.id);
    out.push(tpl);
    if (out.length >= USER_TEMPLATE_LIMIT) break;
  }
  return out;
}

export function loadUserTemplates(storage) {
  try {
    const store = storage || globalThis.localStorage;
    const raw = store ? JSON.parse(store.getItem(USER_TEMPLATES_KEY) || '[]') : null;
    return normalizeUserTemplates(raw);
  } catch (err) {
    return [];
  }
}

export function saveUserTemplates(raw, storage) {
  const list = normalizeUserTemplates(raw);
  try {
    const store = storage || globalThis.localStorage;
    if (store) store.setItem(USER_TEMPLATES_KEY, JSON.stringify(list));
  } catch (err) {
    // Keep the list in memory if storage is blocked.
  }
  return list;
}

// Save the current dashboard layout as a template. Returns:
//   { ok: true, template, templates } or { ok: false, reason: 'name' | 'limit', templates }
export function saveUserTemplate({ title, desc = '', layout, id = '' }, storage) {
  const name = String(title || '').trim().slice(0, USER_TEMPLATE_TITLE_MAX);
  const list = loadUserTemplates(storage);
  if (!name) return { ok: false, reason: 'name', templates: list };
  const tid = String(id || '').trim().slice(0, 60) || `user-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const entry = normalizeUserTemplate({
    id: tid,
    title: name,
    desc: String(desc || '').trim().slice(0, USER_TEMPLATE_DESC_MAX) || defaultTemplateDesc(layout),
    layout: layout || defaultDashLayout(),
    savedAt: new Date().toISOString(),
  });
  const at = list.findIndex((t) => t.id === tid);
  if (at >= 0) list[at] = entry;
  else {
    if (list.length >= USER_TEMPLATE_LIMIT) return { ok: false, reason: 'limit', templates: list };
    list.push(entry);
  }
  return { ok: true, template: entry, templates: saveUserTemplates(list, storage) };
}

export function deleteUserTemplate(id, storage) {
  return saveUserTemplates(loadUserTemplates(storage).filter((t) => t.id !== id), storage);
}

export function renameUserTemplate(id, title, storage) {
  const name = String(title || '').trim().slice(0, USER_TEMPLATE_TITLE_MAX);
  const list = loadUserTemplates(storage);
  const at = list.findIndex((t) => t.id === id);
  if (at < 0) return { ok: false, reason: 'missing', templates: list };
  if (!name) return { ok: false, reason: 'name', templates: list };
  list[at] = { ...list[at], title: name };
  return { ok: true, template: list[at], templates: saveUserTemplates(list, storage) };
}

export function overwriteUserTemplate(id, layout, storage) {
  const list = loadUserTemplates(storage);
  const at = list.findIndex((t) => t.id === id);
  if (at < 0) return { ok: false, reason: 'missing', templates: list };
  const next = normalizeDashLayout(layout);
  list[at] = { ...list[at], layout: next, desc: defaultTemplateDesc(next), savedAt: new Date().toISOString() };
  return { ok: true, template: list[at], templates: saveUserTemplates(list, storage) };
}

/* ------------------------------------------------------- share and import */

export const SHARE_TYPE = 'dayplanner-template';
export const SHARE_VERSION = 1;
export const SHARE_MAX_CHARS = 24000;

function toBase64(text) {
  if (typeof btoa === 'function') {
    const bytes = new TextEncoder().encode(text);
    let bin = '';
    for (const b of bytes) bin += String.fromCharCode(b);
    return btoa(bin);
  }
  return Buffer.from(text, 'utf8').toString('base64');
}

function fromBase64(b64) {
  if (typeof atob === 'function') {
    const bin = atob(b64);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  }
  return Buffer.from(b64, 'base64').toString('utf8');
}

// One payload for both the share link and the exported file.
function sharePayload(template) {
  return {
    type: SHARE_TYPE,
    v: SHARE_VERSION,
    template: {
      title: String(template.title || '').trim().slice(0, USER_TEMPLATE_TITLE_MAX),
      desc: String(template.desc || '').trim().slice(0, USER_TEMPLATE_DESC_MAX),
      layout: normalizeDashLayout(template.layout || defaultDashLayout()),
    },
  };
}

function shareCode(template) {
  return toBase64(JSON.stringify(sharePayload(template))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

// A small link that carries one template in the ?t= part.
export function templateShareLink(template, baseUrl = '') {
  const base = String(baseUrl || '').replace(/[?#].*$/, '');
  return `${base}?t=${shareCode(template)}#templates`;
}

// The small file form of one template: { type, v, template: { title, desc, layout } }.
export function templateShareFile(template) {
  return sharePayload(template);
}

// Accepts a share link, a bare code, or the text of an exported file.
export function decodeTemplateShare(raw) {
  const text = String(raw || '').trim();
  if (!text) return { ok: false, reason: 'empty' };
  if (text.length > SHARE_MAX_CHARS) return { ok: false, reason: 'large' };
  let code = text;
  const m = text.match(/[?&]t=([^&#\s]+)/);
  if (m) {
    try { code = decodeURIComponent(m[1]); } catch (err) { return { ok: false, reason: 'format' }; }
  }
  let obj = null;
  if (code.startsWith('{')) {
    try { obj = JSON.parse(code); } catch (err) { return { ok: false, reason: 'format' }; }
  } else {
    try {
      const b64 = code.replace(/-/g, '+').replace(/_/g, '/');
      const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
      obj = JSON.parse(fromBase64(padded));
    } catch (err) {
      return { ok: false, reason: 'format' };
    }
  }
  if (!obj || obj.type !== SHARE_TYPE || !obj.template || typeof obj.template !== 'object') return { ok: false, reason: 'format' };
  const title = String(obj.template.title || '').trim().slice(0, USER_TEMPLATE_TITLE_MAX);
  const layoutRaw = obj.template.layout;
  if (!title || !layoutRaw || typeof layoutRaw !== 'object' || !Array.isArray(layoutRaw.pages)) return { ok: false, reason: 'format' };
  return {
    ok: true,
    template: {
      title,
      desc: String(obj.template.desc || '').trim().slice(0, USER_TEMPLATE_DESC_MAX),
      layout: normalizeDashLayout(layoutRaw),
    },
  };
}

// Decode and add a shared template to My templates.
export function importSharedTemplate(raw, storage) {
  const decoded = decodeTemplateShare(raw);
  if (!decoded.ok) return decoded;
  const res = saveUserTemplate({ title: decoded.template.title, desc: decoded.template.desc, layout: decoded.template.layout }, storage);
  return res.ok ? { ok: true, template: res.template, templates: res.templates } : res;
}

// Built-in templates first, then saved templates in the order they were saved.
export function allPlannerTemplates(storage) {
  return [...defaultPlannerTemplates(), ...loadUserTemplates(storage)];
}

export function plannerTemplate(id, storage) {
  return defaultPlannerTemplates().find((t) => t.id === id) || loadUserTemplates(storage).find((t) => t.id === id) || null;
}
