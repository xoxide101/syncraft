// Phone-size mini map: Windows 10 Mobile style live tiles for the Dayplanner
// mockup. The configuration holds the tile layout (4 x 7 grid, 8 tiles) and
// the component bound to each tile. The user can set the layout, header,
// component, label, tone and tile geometry. It saves in localStorage under
// PHONE_TILES_KEY. Pure data: no DOM here, so tests can check the layout.

import { miniMapModel } from './mini-map.js?v=20261220e';
import { WIDGET_REGISTRY } from './widget-registry.js?v=20261220e';

export const PHONE_TILES_KEY = 'studyplanner.mock.phonetiles.v1';
export const PHONE_TILE_VERSION = 1;
export const PHONE_TILE_LAYOUTS = ['tiles', 'map'];
export const PHONE_TILE_GRID = { cols: 4, rows: 7 };

export const PHONE_TILE_TONES = [
  { id: 'blue', label: 'Blue', color: '#0b84c2' },
  { id: 'orange', label: 'Orange', color: '#c96b00' },
  { id: 'green', label: 'Green', color: '#4f9a15' },
  { id: 'pink', label: 'Pink', color: '#d80073' },
  { id: 'indigo', label: 'Indigo', color: '#0050ef' },
  { id: 'purple', label: 'Purple', color: '#aa00ff' },
  { id: 'slate', label: 'Slate', color: '#647687' },
  { id: 'emerald', label: 'Emerald', color: '#008a00' },
  { id: 'red', label: 'Red', color: '#b3261e' },
  { id: 'teal', label: 'Teal', color: '#007c89' },
];
const TONE_MAP = new Map(PHONE_TILE_TONES.map((t) => [t.id, t]));

export function phoneTileToneColor(id) {
  return (TONE_MAP.get(String(id)) || PHONE_TILE_TONES[0]).color;
}

export function phoneTileTone(id) {
  return TONE_MAP.has(String(id)) ? String(id) : PHONE_TILE_TONES[0].id;
}

// Eight tiles fill one phone screen with no gaps: four 2 x 2 tiles on top,
// a 2 x 2 week tile and two 1 x 1 tiles beside a 2 x 3 calendar at the bottom.
export const PHONE_TILE_SLOTS = [
  { id: 'today', x: 1, y: 1, w: 2, h: 2, component: 'plan', label: 'today', tone: 'blue' },
  { id: 'tasks', x: 3, y: 1, w: 2, h: 2, component: 'due', label: 'tasks', tone: 'orange' },
  { id: 'habits', x: 1, y: 3, w: 2, h: 2, component: 'habits', label: 'habits', tone: 'green' },
  { id: 'notes', x: 3, y: 3, w: 2, h: 2, component: 'notes', label: 'notes', tone: 'pink' },
  { id: 'week', x: 1, y: 5, w: 2, h: 2, component: 'week', label: 'this week', tone: 'indigo' },
  { id: 'ideas', x: 1, y: 7, w: 1, h: 1, component: 'ideas', label: 'ideas', tone: 'purple' },
  { id: 'map', x: 2, y: 7, w: 1, h: 1, component: 'pageMap', label: 'map', tone: 'slate' },
  { id: 'calendar', x: 3, y: 5, w: 2, h: 3, component: 'calendarMonth', label: 'calendar', tone: 'emerald' },
];

// Phone tile parts that are not dashboard widgets. They read planner data
// that has no widget of its own (habits, the week strip and the page map).
const EXTRA_COMPONENTS = [
  { id: 'habits', title: 'Habit tracker', icon: 'flame', page: 'habits', kind: 'habits', extra: true },
  { id: 'week', title: 'Week strip', icon: 'calendar', page: 'weekly', kind: 'week', extra: true },
  { id: 'pageMap', title: 'Page map', icon: 'board', page: 'minimap', kind: 'map', extra: true },
];

// How each dashboard widget draws inside a phone tile.
const TILE_KINDS = {
  plan: 'agenda',
  due: 'tasks',
  todos: 'todos',
  checklists: 'checklists',
  loose: 'loose',
  ideas: 'ideas',
  capture: 'ideas',
  notes: 'notes',
  calendarMonth: 'calendar',
  calendarMini: 'calendar',
  timeDate: 'clock',
  timer: 'timer',
  pulse: 'pulse',
  cards: 'cards',
  library: 'library',
};

// All components a phone-size mini map tile can show: the three phone tile
// parts, then every dashboard widget from the unified registry.
export const PHONE_TILE_COMPONENTS = [
  ...EXTRA_COMPONENTS,
  ...WIDGET_REGISTRY.map((w) => ({
    id: w.id,
    title: w.title,
    icon: w.icon,
    page: (w.launch && w.nav) || w.page || 'today',
    kind: TILE_KINDS[w.id] || 'launch',
    launch: !!w.launch,
  })),
];
const COMPONENT_MAP = new Map(PHONE_TILE_COMPONENTS.map((c) => [c.id, c]));

export function phoneTileComponent(id) {
  return COMPONENT_MAP.get(String(id || '')) || null;
}

function intIn(value, fallback, lo, hi) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(hi, Math.max(lo, Math.round(n)));
}

function cleanLabel(value, fallback) {
  const text = String(value == null ? '' : value).trim().replace(/\s+/g, ' ').slice(0, 20);
  return text || fallback;
}

function shortLabel(title) {
  const words = String(title || '').toLowerCase().replace(/[’']/g, '').split(/\s+/).filter((w) => /[a-z0-9]/.test(w));
  const text = words.slice(0, 2).join(' ');
  return text.length > 16 ? `${text.slice(0, 15)}…` : text;
}

export function defaultPhoneTileConfig() {
  return {
    v: PHONE_TILE_VERSION,
    layout: 'tiles',
    header: true,
    tiles: PHONE_TILE_SLOTS.map((slot) => ({ ...slot })),
  };
}

// Keep a saved or pasted config valid: known components, tones and labels,
// and geometry inside the 4 x 7 grid. Missing tiles come back as defaults.
export function normalizePhoneTileConfig(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const base = defaultPhoneTileConfig();
  const byId = new Map();
  if (Array.isArray(src.tiles)) {
    for (const item of src.tiles) {
      if (item && typeof item === 'object' && item.id && !byId.has(item.id)) byId.set(String(item.id), item);
    }
  } else if (src.tiles && typeof src.tiles === 'object') {
    for (const [id, item] of Object.entries(src.tiles)) {
      if (item && typeof item === 'object') byId.set(id, item);
    }
  }
  return {
    v: PHONE_TILE_VERSION,
    layout: src.layout === 'map' ? 'map' : 'tiles',
    header: src.header !== false,
    tiles: base.tiles.map((def) => {
      const t = byId.get(def.id) || {};
      const w = intIn(t.w, def.w, 1, PHONE_TILE_GRID.cols);
      const h = intIn(t.h, def.h, 1, PHONE_TILE_GRID.rows);
      const x = intIn(t.x, def.x, 1, PHONE_TILE_GRID.cols - w + 1);
      const y = intIn(t.y, def.y, 1, PHONE_TILE_GRID.rows - h + 1);
      const comp = phoneTileComponent(t.component) || phoneTileComponent(def.component);
      return {
        id: def.id,
        x,
        y,
        w,
        h,
        component: comp.id,
        label: cleanLabel(t.label, def.label),
        tone: phoneTileTone(t.tone || def.tone),
      };
    }),
  };
}

export function loadPhoneTileConfig(storage) {
  try {
    const store = storage || globalThis.localStorage;
    const raw = store ? store.getItem(PHONE_TILES_KEY) : null;
    if (!raw) return defaultPhoneTileConfig();
    return normalizePhoneTileConfig(JSON.parse(raw));
  } catch (err) {
    return defaultPhoneTileConfig();
  }
}

export function savePhoneTileConfig(config, storage) {
  const norm = normalizePhoneTileConfig(config);
  try {
    const store = storage || globalThis.localStorage;
    if (store) store.setItem(PHONE_TILES_KEY, JSON.stringify(norm));
  } catch (err) {
    // Keep the choice in memory if storage is blocked.
  }
  return norm;
}

export function resetPhoneTileConfig(storage) {
  try {
    const store = storage || globalThis.localStorage;
    if (store) store.removeItem(PHONE_TILES_KEY);
  } catch (err) {
    // ignore
  }
  return defaultPhoneTileConfig();
}

// Fill the tiles from the current dashboard layout: keep each slot's default
// component when the layout has it, then fill the rest in screen order.
const STACK_FALLBACK = { stackPlanDue: 'plan', stackClockTimer: 'timeDate' };

export function phoneTilesFromLayout(layout, base) {
  const cfg = normalizePhoneTileConfig(base);
  const pool = [];
  for (const screen of miniMapModel(layout)) {
    for (const t of screen.tiles) {
      const comp = phoneTileComponent(t.id) || phoneTileComponent(STACK_FALLBACK[t.id]);
      if (comp && !pool.includes(comp.id)) pool.push(comp.id);
    }
  }
  cfg.layout = 'tiles';
  cfg.tiles = cfg.tiles.map((tile) => {
    const def = PHONE_TILE_SLOTS.find((slot) => slot.id === tile.id) || tile;
    const at = pool.indexOf(def.component);
    let compId = def.component;
    if (at >= 0) {
      pool.splice(at, 1);
    } else if (pool.length) {
      compId = pool.shift();
    }
    const comp = phoneTileComponent(compId) || phoneTileComponent(def.component);
    return { ...tile, component: comp.id, label: shortLabel(comp.title) };
  });
  return normalizePhoneTileConfig(cfg);
}

// The settable configuration with the current dashboard layout and every
// phone tile component as data. Read-only keys are ignored when applied.
// How long a press on a tile, or a held Select key, must last to configure it.
export const PHONE_TILE_HOLD_MS = 600;
export const PHONE_TILE_DIRECTIONS = ['left', 'right', 'up', 'down'];

// Which tile the directional keys move to on the 4 x 7 phone grid. Tiles are
// blocks (x, y, w, h in grid cells). The nearest tile in that direction wins,
// with a small cost for side-to-side offset. A tile that shares rows (for
// left and right) or columns (for up and down) comes first, so focus moves
// like the eye does.
export function phoneTileNeighbor(tiles, fromId, dir) {
  const list = Array.isArray(tiles) ? tiles.filter((t) => t && t.id) : [];
  const from = list.find((t) => t.id === fromId);
  if (!from || !PHONE_TILE_DIRECTIONS.includes(dir)) return null;
  const box = (t) => {
    const w = Number(t.w) || 1;
    const h = Number(t.h) || 1;
    const x = Number(t.x) || 0;
    const y = Number(t.y) || 0;
    return { x0: x, x1: x + w, y0: y, y1: y + h, cx: x + w / 2, cy: y + h / 2 };
  };
  const f = box(from);
  const overlap = (a0, a1, b0, b1) => Math.min(a1, b1) - Math.max(a0, b0) > 0;
  const horizontal = dir === 'left' || dir === 'right';
  let bestAligned = null;
  let bestAlignedScore = Infinity;
  let bestNear = null;
  let bestNearScore = Infinity;
  for (const t of list) {
    if (t.id === from.id) continue;
    const b = box(t);
    const dx = b.cx - f.cx;
    const dy = b.cy - f.cy;
    let primary = 0;
    let side = 0;
    if (dir === 'right') { if (dx <= 0.01) continue; primary = dx; side = Math.abs(dy); }
    else if (dir === 'left') { if (dx >= -0.01) continue; primary = -dx; side = Math.abs(dy); }
    else if (dir === 'down') { if (dy <= 0.01) continue; primary = dy; side = Math.abs(dx); }
    else { if (dy >= -0.01) continue; primary = -dy; side = Math.abs(dx); }
    const aligned = horizontal ? overlap(f.y0, f.y1, b.y0, b.y1) : overlap(f.x0, f.x1, b.x0, b.x1);
    const score = primary + side * 1.5;
    if (aligned) {
      if (score < bestAlignedScore) { bestAlignedScore = score; bestAligned = t.id; }
      continue;
    }
    // No shared row or column: allow a small step only when the tile sits
    // next to this one, so a key never jumps across the whole screen.
    const reach = Math.max(1, (horizontal ? f.y1 - f.y0 : f.x1 - f.x0) - 1);
    if (side <= reach + 0.01 && score < bestNearScore) { bestNearScore = score; bestNear = t.id; }
  }
  return bestAligned || bestNear;
}

export function phoneTilesConfigJson(config, layout) {
  const norm = normalizePhoneTileConfig(config);
  const screens = miniMapModel(layout || {});
  return JSON.stringify({
    v: PHONE_TILE_VERSION,
    layout: norm.layout,
    header: norm.header,
    grid: { cols: PHONE_TILE_GRID.cols, rows: PHONE_TILE_GRID.rows },
    currentLayout: {
      screens: screens.length,
      components: screens.flatMap((s) => s.tiles.map((t) => ({
        id: t.id, title: t.title, screen: s.index + 1, x: t.x, row: t.row, w: t.w, h: t.h, page: t.page, launch: t.launch,
      }))),
    },
    components: PHONE_TILE_COMPONENTS.map((c) => ({
      id: c.id, title: c.title, kind: c.kind, page: c.page, icon: c.icon, launch: !!c.launch,
    })),
    tiles: norm.tiles.map((t) => ({ ...t })),
  }, null, 2);
}
