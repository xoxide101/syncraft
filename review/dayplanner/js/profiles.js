// Saved dashboard layout profiles for work, study, evening and the launch pad.

import { LAUNCH_WIDGETS, defaultDashLayout, normalizeDashLayout } from './dashboard.js?v=20261217za';

export const PROFILES_KEY = 'studyplanner.mock.profiles.v1';
export const PROFILE_IDS = ['work', 'study', 'evening', 'launch'];
export const PROFILE_LABELS = { work: 'Work', study: 'Study', evening: 'Evening', launch: 'Launch pad' };

function withSizes(base, pages, sizes) {
  const layout = defaultDashLayout();
  layout.slides = 1;
  layout.pages = [pages.slice()];
  layout.sizes = { ...base.sizes, ...sizes };
  return normalizeDashLayout(layout);
}

export function defaultProfiles() {
  const base = defaultDashLayout();
  return {
    work: withSizes(base, ['timeDate', 'timer', 'plan', 'due', 'ideas', 'calendarMini'], {
      timeDate: { w: 6, h: 0, x: 0 },
      timer: { w: 6, h: 0, x: 6 },
      plan: { w: 12, h: 0, x: 12 },
      due: { w: 12, h: 0, x: 0 },
      ideas: { w: 12, h: 0, x: 12 },
      calendarMini: { w: 6, h: 0, x: 0 },
    }),
    study: withSizes(base, ['timeDate', 'timer', 'plan', 'cards', 'calendarMini', 'ideas', 'todos'], {
      timeDate: { w: 6, h: 0, x: 0 },
      timer: { w: 6, h: 0, x: 6 },
      plan: { w: 12, h: 0, x: 12 },
      cards: { w: 12, h: 0, x: 0 },
      calendarMini: { w: 6, h: 0, x: 0 },
      ideas: { w: 12, h: 0, x: 12 },
      todos: { w: 12, h: 0, x: 0 },
    }),
    evening: withSizes(base, ['timeDate', 'weather', 'due', 'ideas', 'loose', 'checklists', 'needed'], {
      timeDate: { w: 6, h: 0, x: 0 },
      weather: { w: 6, h: 0, x: 6 },
      due: { w: 12, h: 0, x: 0 },
      ideas: { w: 12, h: 0, x: 12 },
      loose: { w: 8, h: 0, x: 0 },
      checklists: { w: 8, h: 0, x: 8 },
      needed: { w: 8, h: 0, x: 16 },
    }),
    // One screen that holds every launch tile for the pages added today.
    launch: withSizes(base, LAUNCH_WIDGETS, {}),
  };
}

export function normalizeProfiles(raw) {
  const base = defaultProfiles();
  const out = {};
  for (const id of PROFILE_IDS) {
    const saved = raw && typeof raw === 'object' && raw[id] && typeof raw[id] === 'object' ? raw[id] : null;
    out[id] = saved ? normalizeDashLayout(saved) : base[id];
  }
  return out;
}

export function loadProfiles(storage) {
  try {
    const store = storage || globalThis.localStorage;
    const raw = store ? JSON.parse(store.getItem(PROFILES_KEY) || 'null') : null;
    return normalizeProfiles(raw);
  } catch (err) {
    return defaultProfiles();
  }
}

export function saveProfiles(raw, storage) {
  const profiles = normalizeProfiles(raw);
  try {
    const store = storage || globalThis.localStorage;
    if (store) store.setItem(PROFILES_KEY, JSON.stringify(profiles));
  } catch (err) {
    // Keep the profiles in memory if storage is blocked.
  }
  return profiles;
}

export function saveProfile(id, layout, storage) {
  if (!PROFILE_IDS.includes(id)) return loadProfiles(storage);
  const profiles = loadProfiles(storage);
  profiles[id] = normalizeDashLayout(layout);
  return saveProfiles(profiles, storage);
}
