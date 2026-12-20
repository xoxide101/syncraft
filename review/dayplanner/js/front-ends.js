// Front ends, themes and styles for the Dayplanner mockup.
// The front end list is ordered: Mini Map, Map, Glance, Core. Each front end
// can use the same theme and style as the others (match) or its own.
// Saved in localStorage under FRONT_ENDS_KEY. Pure data: no DOM here.

import { THEMES, normalizeTheme } from './theme.js?v=20261219e';

export const FRONT_ENDS_KEY = 'studyplanner.mock.frontends.v1';
export const FRONT_ENDS_VERSION = 1;
export const CORE_DEFAULT_VIEW = 'index';

export const FRONT_ENDS = [
  { id: 'mini-map', name: 'Mini Map', hint: 'Phone-size mini map with live tiles', icon: 'board', view: 'minimap', mode: 'mini' },
  { id: 'map', name: 'Map', hint: 'Every dashboard screen side by side on one map', icon: 'expand', view: 'minimap', mode: 'map' },
  { id: 'glance', name: 'Glance', hint: 'At a glance dashboard', icon: 'glance', view: 'today', mode: '' },
  { id: 'core', name: 'Core', hint: 'The full planner: every page in the sidebar', icon: 'doc', view: CORE_DEFAULT_VIEW, mode: '' },
];

export const FRONT_STYLES = [
  { id: 'classic', name: 'Classic', hint: 'Rounded cards, soft shadows, dotted paper' },
  { id: 'flat', name: 'Flat', hint: 'Square corners, no shadows, plain paper' },
  { id: 'bold', name: 'Bold', hint: 'Bigger corners, stronger lines, bold title bar' },
];

export const FRONT_IDS = FRONT_ENDS.map((f) => f.id);
const BY_ID = new Map(FRONT_ENDS.map((f) => [f.id, f]));
const STYLE_IDS = FRONT_STYLES.map((s) => s.id);
const THEME_IDS = THEMES.map((t) => t.id);

export function frontEndDef(id) {
  return BY_ID.get(String(id || '')) || BY_ID.get('glance');
}

export function normalizeFrontEnd(id) {
  return BY_ID.has(String(id || '')) ? String(id) : 'glance';
}

export function frontStyleDef(id) {
  return FRONT_STYLES.find((s) => s.id === id) || FRONT_STYLES[0];
}

export function normalizeFrontStyle(id) {
  return STYLE_IDS.includes(String(id || '')) ? String(id) : 'classic';
}

// Next front end in the list order, and the last one back to the first.
export function frontEndNext(id) {
  const at = FRONT_IDS.indexOf(normalizeFrontEnd(id));
  return FRONT_IDS[(at + 1 + FRONT_IDS.length) % FRONT_IDS.length];
}

// The front end that a page belongs to. Mini Map and Map share the Mini map
// page and differ by mode. Glance is the Dashboard. Every other page is Core.
export function frontEndForView(view, mode = '') {
  if (view === 'today') return 'glance';
  if (view === 'minimap') return mode === 'map' ? 'map' : 'mini-map';
  return 'core';
}

export function defaultFrontEndState(theme = 'light') {
  const t = normalizeTheme(theme);
  const themes = {};
  const styles = {};
  for (const id of FRONT_IDS) {
    themes[id] = t;
    styles[id] = 'classic';
  }
  return { v: FRONT_ENDS_VERSION, active: 'glance', match: true, themes, styles, coreView: CORE_DEFAULT_VIEW };
}

function isCoreView(view) {
  return typeof view === 'string' && view.length > 0 && view.length <= 40 && view !== 'today' && view !== 'minimap';
}

export function normalizeFrontEndState(raw, fallbackTheme = 'light') {
  const base = defaultFrontEndState(fallbackTheme);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
  const out = { ...base, active: normalizeFrontEnd(raw.active), match: raw.match !== false };
  if (isCoreView(raw.coreView)) out.coreView = raw.coreView;
  const themes = raw.themes && typeof raw.themes === 'object' && !Array.isArray(raw.themes) ? raw.themes : {};
  const styles = raw.styles && typeof raw.styles === 'object' && !Array.isArray(raw.styles) ? raw.styles : {};
  for (const id of FRONT_IDS) {
    out.themes[id] = normalizeTheme(themes[id] || base.themes[id]);
    out.styles[id] = normalizeFrontStyle(styles[id] || base.styles[id]);
  }
  // Match on: one shared theme and style for every front end.
  if (out.match) {
    const tPick = FRONT_IDS.find((id) => THEME_IDS.includes(String(themes[id] || ''))) || out.active;
    const sPick = FRONT_IDS.find((id) => STYLE_IDS.includes(String(styles[id] || ''))) || out.active;
    const theme = normalizeTheme(themes[tPick] || out.themes[out.active]);
    const style = normalizeFrontStyle(styles[sPick] || out.styles[out.active]);
    for (const id of FRONT_IDS) {
      out.themes[id] = theme;
      out.styles[id] = style;
    }
  }
  return out;
}

export function loadFrontEnds(storage, fallbackTheme = 'light') {
  try {
    const store = storage || globalThis.localStorage;
    if (!store) return defaultFrontEndState(fallbackTheme);
    const raw = store.getItem(FRONT_ENDS_KEY);
    if (!raw) return defaultFrontEndState(fallbackTheme);
    return normalizeFrontEndState(JSON.parse(raw), fallbackTheme);
  } catch (err) {
    return defaultFrontEndState(fallbackTheme);
  }
}

export function saveFrontEnds(state, storage) {
  const clean = normalizeFrontEndState(state);
  try {
    const store = storage || globalThis.localStorage;
    if (store) store.setItem(FRONT_ENDS_KEY, JSON.stringify(clean));
  } catch (err) {
    // Keep the choice in memory when storage is blocked.
  }
  return clean;
}

export function frontEndTheme(state, id) {
  const clean = normalizeFrontEndState(state);
  return clean.themes[normalizeFrontEnd(id)];
}

export function frontEndStyle(state, id) {
  const clean = normalizeFrontEndState(state);
  return clean.styles[normalizeFrontEnd(id)];
}

// Match on: every front end takes the new theme. Match off: only this one.
export function setFrontEndTheme(state, id, themeId) {
  const clean = normalizeFrontEndState(state);
  const target = normalizeFrontEnd(id);
  const theme = normalizeTheme(themeId);
  if (clean.match) {
    for (const key of FRONT_IDS) clean.themes[key] = theme;
  } else {
    clean.themes[target] = theme;
  }
  return clean;
}

// Match on: every front end takes the new style. Match off: only this one.
export function setFrontEndStyle(state, id, styleId) {
  const clean = normalizeFrontEndState(state);
  const target = normalizeFrontEnd(id);
  const style = normalizeFrontStyle(styleId);
  if (clean.match) {
    for (const key of FRONT_IDS) clean.styles[key] = style;
  } else {
    clean.styles[target] = style;
  }
  return clean;
}

// Turn match on: the active front end's theme and style go to all four.
// Turn it off: each front end keeps its current theme and style and can change alone.
export function setFrontEndMatch(state, on, activeId) {
  const clean = normalizeFrontEndState(state);
  clean.match = !!on;
  if (clean.match) {
    const target = normalizeFrontEnd(activeId || (state && state.active));
    const theme = clean.themes[target];
    const style = clean.styles[target];
    for (const id of FRONT_IDS) {
      clean.themes[id] = theme;
      clean.styles[id] = style;
    }
  }
  return clean;
}

// Put the active front end's look on the page: theme, front end and style.
export function applyFrontEndLook(state, activeId, root) {
  const clean = normalizeFrontEndState(state);
  const active = normalizeFrontEnd(activeId);
  const theme = clean.themes[active];
  const style = clean.styles[active];
  try {
    const el = root || (typeof document !== 'undefined' ? document.documentElement : null);
    if (el && el.setAttribute) {
      el.setAttribute('data-theme', theme);
      el.setAttribute('data-front', active);
      el.setAttribute('data-front-style', style);
    }
  } catch (err) {
    /* ignore */
  }
  return { front: active, theme, style };
}
