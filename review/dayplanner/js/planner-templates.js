// Planner templates gallery: ready-made dashboard layouts plus templates
// people save from their own dashboard.
// Built-ins reuse the default layout and the saved layout profiles. Saved
// templates live in localStorage under USER_TEMPLATES_KEY.

import { defaultDashLayout, normalizeDashLayout } from './dashboard.js?v=20261217zc';
import { defaultProfiles } from './profiles.js?v=20261217zc';

export const PLANNER_TEMPLATE_IDS = ['starter', 'launch', 'study', 'work', 'evening'];
export const USER_TEMPLATES_KEY = 'studyplanner.mock.plannertemplates.v1';
export const USER_TEMPLATE_LIMIT = 12;
export const USER_TEMPLATE_TITLE_MAX = 40;
export const USER_TEMPLATE_DESC_MAX = 160;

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
  ];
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
    desc: String(desc || '').trim().slice(0, USER_TEMPLATE_DESC_MAX) || `${layout && Array.isArray(layout.pages) ? layout.pages.length : 1} screen layout saved from your dashboard.`,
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

// Built-in templates first, then saved templates in the order they were saved.
export function allPlannerTemplates(storage) {
  return [...defaultPlannerTemplates(), ...loadUserTemplates(storage)];
}

export function plannerTemplate(id, storage) {
  return defaultPlannerTemplates().find((t) => t.id === id) || loadUserTemplates(storage).find((t) => t.id === id) || null;
}
