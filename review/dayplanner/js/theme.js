// Theme helpers for the day planner mockup. Themes are stored per browser in
// localStorage and applied with a data-theme attribute on the html element.

export const THEME_KEY = 'studyplanner.mock.theme.v1';

export const THEMES = [
  {
    id: 'light',
    name: 'Light',
    hint: 'Warm paper, soft ink',
    swatches: ['#f3ecde', '#fffdf8', '#2b251d', '#ffd166'],
  },
  {
    id: 'dark',
    name: 'Dark',
    hint: 'Neutral graphite',
    swatches: ['#16181d', '#22262e', '#ebe8e0', '#ffd166'],
  },
  {
    id: 'grey-slate',
    name: 'Grey Slate',
    hint: 'Cool slate, soft blue accent',
    swatches: ['#2a323a', '#36414c', '#edf2f6', '#a9c8e4'],
  },
  {
    id: 'night-slate',
    name: 'Night Slate',
    hint: 'Deep night blue-grey',
    swatches: ['#111a25', '#1b2a3b', '#e3ebf3', '#9cb9d6'],
  },
  {
    id: 'blue-sapphire',
    name: 'Blue Sapphire',
    hint: 'Deep rich blue',
    swatches: ['#0f1f34', '#193557', '#e7f1fb', '#6fb3ff'],
  },
  {
    id: 'ruby-red-dark',
    name: 'Ruby Red Dark',
    hint: 'Deep wine red',
    swatches: ['#211013', '#341b20', '#f5e8e5', '#f2a79f'],
  },
];

const BY_ID = new Map(THEMES.map((t) => [t.id, t]));

export function themeDef(id) {
  return BY_ID.get(id) || THEMES[0];
}

export function normalizeTheme(id) {
  return themeDef(id).id;
}

export function loadTheme(storage) {
  try {
    const store = storage || globalThis.localStorage;
    if (!store) return 'light';
    return normalizeTheme(store.getItem(THEME_KEY));
  } catch (err) {
    return 'light';
  }
}

export function saveTheme(id, storage) {
  const theme = normalizeTheme(id);
  try {
    const store = storage || globalThis.localStorage;
    if (store) store.setItem(THEME_KEY, theme);
    return theme;
  } catch (err) {
    return theme;
  }
}

export function applyTheme(id, root) {
  const theme = normalizeTheme(id);
  try {
    const el = root || (typeof document !== 'undefined' ? document.documentElement : null);
    if (el && el.setAttribute) el.setAttribute('data-theme', theme);
  } catch (err) {
    /* ignore */
  }
  return theme;
}
