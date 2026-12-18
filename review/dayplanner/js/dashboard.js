// Dashboard layout helpers for the day planner mockup.
// Layouts save in localStorage: screen count, widget order, tile sizes,
// clock settings, weather place and range, email count and calendar mode.

import { CLOCK_STYLES, CLOCK_TIME_FORMATS, CLOCK_DATE_FORMATS, CLOCK_FONTS } from './clocktile.js?v=20261217zp';
import { WEATHER_MODES, WEATHER_UNITS, DEFAULT_WEATHER_PLACE } from './weather.js?v=20261217zp';
import { BUILTIN_TILE_SPECS, getCustomTileWidgets } from './tile-builder.js?v=20261217zp';
import { REGISTRY_LAUNCH_IDS, REGISTRY_PRIORITY_IDS } from './widget-registry.js?v=20261217zp';

export const DASH_KEY = 'studyplanner.mock.dash.v1';
export const DASH_VERSION = 11;
export const DASH_CAL_MODES = ['month', 'week', 'day'];
export const DASH_EMAIL_COUNTS = [5, 10, 15, 20, 30];
export const DASH_WEATHER_MODES = WEATHER_MODES;
export const DASH_COLUMNS = 24;
export const WIDGET_MIN_W = 3;
export const WIDGET_MAX_W = 24;
export const WIDTH_STEPS = [3, 4, 5, 6, 8, 9, 10, 12, 15, 16, 18, 20, 24];
export const HEIGHT_MIN = -8;
export const HEIGHT_MAX = 24;
export const HEIGHT_STEP_PX = 12;
export const TILE_MIN_H = 96;

// minW is the narrowest width in 24-column units. Compact tiles can shrink to
// 3/24 (1/8 of the screen); wider cards keep a readable minimum.
export const DASH_WIDGETS = BUILTIN_TILE_SPECS.map(({ id, title, span, minW }) => ({ id, title, span, minW }));

// Stack widgets combine two related tiles into one tile with tabs.
export const DASH_STACKS = [
  {
    id: 'stackClockTimer', title: 'Clock & timer', icon: 'clock', span: 6, minW: 6,
    children: ['timeDate', 'timer'],
    tabs: [{ id: 'timeDate', label: 'Clock' }, { id: 'timer', label: 'Timer' }],
  },
  {
    id: 'stackPlanDue', title: 'Plan & due', icon: 'tasks', span: 12, minW: 6,
    children: ['plan', 'due'],
    tabs: [{ id: 'plan', label: 'Plan' }, { id: 'due', label: 'Due' }],
  },
];
const ALL_WIDGETS = [...DASH_WIDGETS, ...DASH_STACKS];
const WIDGET_MAP = new Map(ALL_WIDGETS.map((w) => [w.id, w]));
function customWidgets() {
  return getCustomTileWidgets();
}
function allWidgets() {
  return [...ALL_WIDGETS, ...customWidgets()];
}
function widgetById(id) {
  return WIDGET_MAP.get(id) || customWidgets().find((w) => w.id === id) || null;
}
// Launch tiles for the pages added today, from the widget registry. They live together on screen 3.
export const LAUNCH_WIDGETS = REGISTRY_LAUNCH_IDS;
const DEFAULT_PAGES = [
  ['ideas', 'calendarMini', 'due', 'plan', 'timer', 'timeDate', 'capture', 'calculator', 'weather', 'todos', 'loose', 'checklists', 'needed'],
  ['library', 'calendarMonth', 'history', 'cards', 'pulse', 'emails'],
  LAUNCH_WIDGETS,
];
const LATER_WIDGETS = ['todos', 'loose', 'checklists', 'needed'];
const CLOCK_WEATHER_WIDGETS = ['timeDate', 'weather'];

export const CLOCK_WEATHER_DEFAULTS = {
  clockStyle: 'ios',
  clockTime: '12h',
  clockDate: 'long',
  clockSeconds: false,
  clockFont: 'default',
  weatherMode: 'todayTomorrow',
  weatherPlace: { ...DEFAULT_WEATHER_PLACE },
  weatherUnit: 'f',
};

function clonePages(pages) {
  return pages.map((page) => page.slice());
}

function defaultSizes() {
  const sizes = {};
  for (const widget of allWidgets()) sizes[widget.id] = { w: widget.span, h: widget.defaultH || 0 };
  return sizes;
}

function normalizePlace(raw) {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_WEATHER_PLACE };
  const lat = Number(raw.lat);
  const lon = Number(raw.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    return { ...DEFAULT_WEATHER_PLACE };
  }
  const name = String(raw.name || '').trim().slice(0, 80) || 'My location';
  const id = String(raw.id || '').trim().slice(0, 60) || `place-${lat.toFixed(3)},${lon.toFixed(3)}`;
  return { id, name, lat: Math.round(lat * 10000) / 10000, lon: Math.round(lon * 10000) / 10000 };
}

export function defaultDashLayout() {
  return {
    slides: DEFAULT_PAGES.length,
    pages: clonePages(DEFAULT_PAGES),
    sizes: defaultSizes(),
    calMode: 'month',
    emailCount: 10,
    ...CLOCK_WEATHER_DEFAULTS,
    weatherPlace: { ...DEFAULT_WEATHER_PLACE },
  };
}

export function widthLabel(span) {
  const map = { 3: '1/8', 4: '1/6', 5: '5/24', 6: '1/4', 8: '1/3', 9: '3/8', 10: '5/12', 12: '1/2', 15: '5/8', 16: '2/3', 18: '3/4', 20: '5/6', 24: 'Full' };
  return map[span] || `${span}/${DASH_COLUMNS}`;
}

export function widgetMinW(id) {
  const def = widgetById(id);
  const min = def && Number.isFinite(Number(def.minW)) ? Math.round(Number(def.minW)) : WIDGET_MIN_W;
  return Math.min(WIDGET_MAX_W, Math.max(WIDGET_MIN_W, min));
}

export function heightLabel(steps) {
  const n = Math.round(Number(steps) || 0);
  if (n === 0) return 'snug';
  return n > 0 ? `+${n} longer` : `${Math.abs(n)} shorter`;
}

export function widgetSize(layout, widgetId) {
  const norm = normalizeDashLayout(layout);
  return norm.sizes[widgetId] || { w: 4, h: 0 };
}

export function resizeWidget(layout, widgetId, axis, dir) {
  const norm = normalizeDashLayout(layout);
  const wdef = widgetById(widgetId);
  if (!wdef) return norm;
  const cur = norm.sizes[widgetId] || { w: wdef.span, h: wdef.defaultH || 0 };
  const step = Number(dir) < 0 ? -1 : 1;
  if (axis === 'h') {
    const h = Math.min(HEIGHT_MAX, Math.max(HEIGHT_MIN, cur.h + step));
    norm.sizes[widgetId] = cur.x != null ? { w: cur.w, h, x: cur.x } : { w: cur.w, h };
    return norm;
  }
  const minW = widgetMinW(widgetId);
  const sorted = WIDTH_STEPS.filter((v) => v >= minW).sort((a, b) => a - b);
  if (!sorted.includes(minW)) sorted.unshift(minW);
  let nextW = cur.w;
  const at = sorted.indexOf(cur.w);
  if (at >= 0) {
    nextW = sorted[Math.min(sorted.length - 1, Math.max(0, at + step))];
  } else if (step < 0) {
    nextW = sorted.slice().reverse().find((v) => v < cur.w) || sorted[0];
  } else {
    nextW = sorted.find((v) => v > cur.w) || sorted[sorted.length - 1];
  }
  norm.sizes[widgetId] = cur.x != null ? { w: nextW, h: cur.h, x: cur.x } : { w: nextW, h: cur.h };
  return norm;
}

// Set a tile's exact width in columns (2–12) and height in 24px steps.
export function setWidgetSize(layout, widgetId, patch = {}) {
  const norm = normalizeDashLayout(layout);
  const wdef = widgetById(widgetId);
  if (!wdef) return norm;
  const cur = norm.sizes[widgetId] || { w: wdef.span, h: wdef.defaultH || 0 };
  const wRaw = Math.round(Number(patch.w));
  const hRaw = Math.round(Number(patch.h));
  norm.sizes[widgetId] = {
    w: Number.isFinite(wRaw) ? Math.min(WIDGET_MAX_W, Math.max(widgetMinW(widgetId), wRaw)) : cur.w,
    h: Number.isFinite(hRaw) ? Math.min(HEIGHT_MAX, Math.max(HEIGHT_MIN, hRaw)) : cur.h,
    ...(cur.x != null ? { x: cur.x } : {}),
  };
  return norm;
}

// Remember the desktop column (0–11) a tile sits in after a drag. Columns are
// optional so older saves and fresh layouts keep automatic masonry packing.
export function setWidgetColumn(layout, widgetId, column) {
  const norm = normalizeDashLayout(layout);
  const wdef = widgetById(widgetId);
  if (!wdef) return norm;
  const col = Math.round(Number(column));
  const cur = norm.sizes[widgetId] || { w: wdef.span, h: wdef.defaultH || 0 };
  if (Number.isFinite(col)) norm.sizes[widgetId] = { ...cur, x: Math.max(0, Math.min(DASH_COLUMNS - 1, col)) };
  return norm;
}

export function widgetDef(id) {
  return widgetById(id);
}

export function normalizeDashLayout(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.pages)) return defaultDashLayout();
  const rawSlides = Math.floor(Number(raw.slides));
  const slides = rawSlides >= 1 && rawSlides <= 3 ? rawSlides : Math.min(3, Math.max(1, raw.pages.length || 2));
  const pages = [];
  const seen = new Set();
  for (let i = 0; i < slides; i += 1) {
    const page = [];
    const list = Array.isArray(raw.pages[i]) ? raw.pages[i] : [];
    for (const id of list) {
      if (typeof id !== 'string' || !widgetById(id) || seen.has(id)) continue;
      seen.add(id);
      page.push(id);
    }
    pages.push(page);
  }
  const sizes = defaultSizes();
  const rawSizes = raw && typeof raw.sizes === 'object' && raw.sizes ? raw.sizes : {};
  for (const widget of allWidgets()) {
    const saved = rawSizes[widget.id];
    if (!saved || typeof saved !== 'object') continue;
    const wRaw = Math.round(Number(saved.w));
    const hRaw = Math.round(Number(saved.h));
    const xRaw = Math.round(Number(saved.x));
    sizes[widget.id] = {
      w: Number.isFinite(wRaw) ? Math.min(WIDGET_MAX_W, Math.max(widgetMinW(widget.id), wRaw)) : widget.span,
      h: Number.isFinite(hRaw) ? Math.min(HEIGHT_MAX, Math.max(HEIGHT_MIN, hRaw)) : 0,
      ...(saved.x != null && Number.isFinite(xRaw) ? { x: Math.max(0, Math.min(DASH_COLUMNS - 1, xRaw)) } : {}),
    };
  }
  const calMode = DASH_CAL_MODES.includes(raw.calMode) ? raw.calMode : 'month';
  const emailRaw = Math.round(Number(raw.emailCount));
  const emailCount = DASH_EMAIL_COUNTS.includes(emailRaw) ? emailRaw : 10;
  const clockStyle = CLOCK_STYLES.includes(raw.clockStyle) ? raw.clockStyle : CLOCK_WEATHER_DEFAULTS.clockStyle;
  const clockTime = CLOCK_TIME_FORMATS.includes(raw.clockTime) ? raw.clockTime : CLOCK_WEATHER_DEFAULTS.clockTime;
  const clockDate = CLOCK_DATE_FORMATS.includes(raw.clockDate) ? raw.clockDate : CLOCK_WEATHER_DEFAULTS.clockDate;
  const clockSeconds = raw.clockSeconds === true || raw.clockSeconds === 'true' || raw.clockSeconds === 1;
  const clockFont = CLOCK_FONTS.includes(raw.clockFont) ? raw.clockFont : CLOCK_WEATHER_DEFAULTS.clockFont;
  const weatherMode = WEATHER_MODES.includes(raw.weatherMode) ? raw.weatherMode : CLOCK_WEATHER_DEFAULTS.weatherMode;
  const weatherPlace = normalizePlace(raw.weatherPlace);
  const weatherUnit = WEATHER_UNITS.includes(raw.weatherUnit) ? raw.weatherUnit : CLOCK_WEATHER_DEFAULTS.weatherUnit;
  return { slides, pages, sizes, calMode, emailCount, clockStyle, clockTime, clockDate, clockSeconds, clockFont, weatherMode, weatherPlace, weatherUnit };
}

export function setDashCalMode(layout, mode) {
  const norm = normalizeDashLayout(layout);
  norm.calMode = DASH_CAL_MODES.includes(mode) ? mode : 'month';
  return norm;
}

export function setDashEmailCount(layout, count) {
  const norm = normalizeDashLayout(layout);
  const n = Math.round(Number(count));
  norm.emailCount = DASH_EMAIL_COUNTS.includes(n) ? n : 10;
  return norm;
}

export function setDashClock(layout, patch = {}) {
  const norm = normalizeDashLayout(layout);
  if (CLOCK_STYLES.includes(patch.style)) norm.clockStyle = patch.style;
  if (CLOCK_TIME_FORMATS.includes(patch.time)) norm.clockTime = patch.time;
  if (CLOCK_DATE_FORMATS.includes(patch.date)) norm.clockDate = patch.date;
  if (CLOCK_FONTS.includes(patch.font)) norm.clockFont = patch.font;
  if (patch.seconds !== undefined) {
    norm.clockSeconds = patch.seconds === true || patch.seconds === 'true' || patch.seconds === 1 || patch.seconds === '1';
  }
  return norm;
}

export function setDashWeatherMode(layout, mode) {
  const norm = normalizeDashLayout(layout);
  norm.weatherMode = WEATHER_MODES.includes(mode) ? mode : CLOCK_WEATHER_DEFAULTS.weatherMode;
  return norm;
}

export function setDashWeatherPlace(layout, place) {
  const norm = normalizeDashLayout(layout);
  norm.weatherPlace = normalizePlace(place);
  return norm;
}

export function setDashWeatherUnit(layout, unit) {
  const norm = normalizeDashLayout(layout);
  norm.weatherUnit = WEATHER_UNITS.includes(unit) ? unit : CLOCK_WEATHER_DEFAULTS.weatherUnit;
  return norm;
}

export function placedWidgets(layout) {
  const norm = normalizeDashLayout(layout);
  return norm.pages.flat();
}

export function missingWidgets(layout) {
  const placed = new Set(placedWidgets(layout));
  return [...DASH_WIDGETS, ...customWidgets()].filter((w) => !placed.has(w.id));
}

export const DASH_PRIORITY = [...REGISTRY_PRIORITY_IDS, 'stackPlanDue', 'stackClockTimer'];

export function priorityRank(id) {
  const at = DASH_PRIORITY.indexOf(id);
  return at < 0 ? 999 : at;
}

// Put the highest-priority tiles first on one screen and clear saved columns
// so the grid packs them in that order.
export function sortPageByPriority(layout, pageIndex) {
  const norm = normalizeDashLayout(layout);
  const page = norm.pages[pageIndex];
  if (!page) return norm;
  norm.pages[pageIndex] = page.slice().sort((a, b) => priorityRank(a) - priorityRank(b));
  for (const id of norm.pages[pageIndex]) {
    const cur = norm.sizes[id];
    if (cur && cur.x != null) {
      const { x, ...rest } = cur;
      norm.sizes[id] = rest;
    }
  }
  return norm;
}

export const TIDY_KEY = 'studyplanner.mock.tidy.v1';

export function loadTidySnapshots(storage) {
  try {
    const store = storage || globalThis.localStorage;
    const raw = store ? JSON.parse(store.getItem(TIDY_KEY) || 'null') : null;
    return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  } catch (err) {
    return {};
  }
}

export function saveTidySnapshot(layout, pageIndex, storage) {
  const norm = normalizeDashLayout(layout);
  const page = norm.pages[pageIndex] || [];
  const sizes = {};
  for (const id of page) if (norm.sizes[id]) sizes[id] = { ...norm.sizes[id] };
  const all = loadTidySnapshots(storage);
  all[pageIndex] = { page: page.slice(), sizes };
  try {
    const store = storage || globalThis.localStorage;
    if (store) store.setItem(TIDY_KEY, JSON.stringify(all));
  } catch (err) { /* keep in memory */ }
  return all;
}

export function hasTidySnapshot(pageIndex, storage) {
  const snap = loadTidySnapshots(storage)[pageIndex];
  return !!(snap && Array.isArray(snap.page));
}

export function restoreTidySnapshot(layout, pageIndex, storage) {
  const norm = normalizeDashLayout(layout);
  const snap = loadTidySnapshots(storage)[pageIndex];
  if (!snap || !Array.isArray(snap.page)) return norm;
  const ids = new Set(snap.page);
  norm.pages = norm.pages.map((page, i) => (i === pageIndex ? snap.page.slice() : page.filter((id) => !ids.has(id))));
  for (const [id, size] of Object.entries(snap.sizes || {})) {
    if (ids.has(id) && size && typeof size === 'object') norm.sizes[id] = { ...norm.sizes[id], ...size };
  }
  return norm;
}

export function availableStacks(layout) {
  const placed = new Set(placedWidgets(layout));
  return DASH_STACKS.filter((s) => !placed.has(s.id));
}

// One-screen focus layout with the highest-priority tiles.
export function focusDashLayout() {
  const base = defaultDashLayout();
  return {
    ...base,
    slides: 1,
    pages: [['timeDate', 'timer', 'plan', 'due', 'ideas']],
    sizes: {
      ...base.sizes,
      timeDate: { w: 6, h: 0, x: 0 },
      timer: { w: 6, h: 0, x: 6 },
      plan: { w: 12, h: 0, x: 12 },
      due: { w: 12, h: 0, x: 0 },
      ideas: { w: 12, h: 0, x: 12 },
    },
  };
}

export function addStack(layout, stackId, pageIndex = 0) {
  const norm = normalizeDashLayout(layout);
  const def = WIDGET_MAP.get(stackId);
  if (!def || !Array.isArray(def.children)) return norm;
  const remove = new Set([stackId, ...def.children]);
  norm.pages = norm.pages.map((page) => page.filter((id) => !remove.has(id)));
  const target = Math.min(norm.slides - 1, Math.max(0, Math.floor(Number(pageIndex) || 0)));
  norm.pages[target].push(stackId);
  norm.sizes[stackId] = norm.sizes[stackId] || { w: def.span, h: 0 };
  return norm;
}

// Pick the screen a swipe should settle on from drag distance and velocity.
export function pagerTarget({ index, slides, dx = 0, vx = 0, width = 360 }) {
  const count = Math.max(1, Math.floor(Number(slides) || 1));
  const current = Math.min(count - 1, Math.max(0, Math.floor(Number(index) || 0)));
  const threshold = Math.min(110, Math.max(36, (Number(width) || 360) * 0.22));
  let next = current;
  if (dx <= -threshold || (dx < -12 && vx < -0.45)) next = Math.min(count - 1, current + 1);
  else if (dx >= threshold || (dx > 12 && vx > 0.45)) next = Math.max(0, current - 1);
  return next;
}

export function setSlideCount(layout, count) {
  const norm = normalizeDashLayout(layout);
  const slides = Math.min(3, Math.max(1, Math.floor(Number(count) || 1)));
  const pages = [];
  for (let i = 0; i < slides; i += 1) pages.push((norm.pages[i] || []).slice());
  for (let i = slides; i < norm.pages.length; i += 1) {
    pages[slides - 1].push(...(norm.pages[i] || []));
  }
  return {
    slides,
    pages,
    sizes: norm.sizes,
    calMode: norm.calMode,
    emailCount: norm.emailCount,
    clockStyle: norm.clockStyle,
    clockTime: norm.clockTime,
    clockDate: norm.clockDate,
    clockSeconds: norm.clockSeconds,
    clockFont: norm.clockFont,
    weatherMode: norm.weatherMode,
    weatherPlace: norm.weatherPlace,
    weatherUnit: norm.weatherUnit,
  };
}

function locate(layout, widgetId) {
  const norm = normalizeDashLayout(layout);
  for (let s = 0; s < norm.pages.length; s += 1) {
    const idx = norm.pages[s].indexOf(widgetId);
    if (idx >= 0) return { layout: norm, slide: s, index: idx };
  }
  return null;
}

export function moveWidget(layout, widgetId, dir) {
  const found = locate(layout, widgetId);
  if (!found) return normalizeDashLayout(layout);
  const page = found.layout.pages[found.slide];
  const next = found.index + (Number(dir) < 0 ? -1 : 1);
  if (next < 0 || next >= page.length || next === found.index) return found.layout;
  const [item] = page.splice(found.index, 1);
  page.splice(next, 0, item);
  return found.layout;
}

// Drag placement: move a widget to a page, before another widget or at the end.
export function placeWidget(layout, widgetId, pageIndex = 0, beforeId = null) {
  const norm = normalizeDashLayout(layout);
  if (!WIDGET_MAP.has(widgetId)) return norm;
  for (const page of norm.pages) {
    const idx = page.indexOf(widgetId);
    if (idx >= 0) page.splice(idx, 1);
  }
  const target = Math.min(norm.slides - 1, Math.max(0, Math.floor(Number(pageIndex) || 0)));
  const page = norm.pages[target];
  const at = beforeId && beforeId !== widgetId ? page.indexOf(beforeId) : -1;
  if (at >= 0) page.splice(at, 0, widgetId);
  else page.push(widgetId);
  return norm;
}

// Pack tiles into the 24-column masonry grid. Widths and heights are grid
// columns and 4px row units. A saved column x keeps a tile in that column and
// stacks it in array order; tiles without x fill the first free spot.
export function packGrid(ids, dims, columns = DASH_COLUMNS) {
  const rows = [];
  const pos = {};
  for (const id of ids) {
    const d = dims[id] || {};
    const w = Math.max(1, Math.min(columns, Math.round(Number(d.w) || 1)));
    const h = Math.max(1, Math.round(Number(d.h) || 1));
    const spanMask = (1 << w) - 1;
    const rawX = Number(d.x);
    const hasX = d.x != null && d.x !== '' && Number.isFinite(rawX);
    const prefX = hasX ? Math.max(0, Math.min(columns - w, Math.round(rawX))) : null;
    let placedRow = 0;
    let placedCol = prefX == null ? 0 : prefX;
    let found = false;
    for (let row = 0; !found; row += 1) {
      const first = prefX == null ? 0 : prefX;
      const last = prefX == null ? columns - w : prefX;
      for (let col = first; col <= last; col += 1) {
        const mask = spanMask << col;
        let fits = true;
        for (let rr = row; rr < row + h; rr += 1) {
          if ((rows[rr] || 0) & mask) {
            fits = false;
            break;
          }
        }
        if (fits) {
          placedRow = row;
          placedCol = col;
          found = true;
          break;
        }
      }
    }
    for (let rr = placedRow; rr < placedRow + h; rr += 1) {
      rows[rr] = (rows[rr] || 0) | (spanMask << placedCol);
    }
    pos[id] = { x: placedCol, row: placedRow };
  }
  return pos;
}

// Stretch tiles on one screen into empty space below or to the right.
// boxes are measured CSS boxes: { id, x, y, w, cardH, h }.
export function tidyScreenSizes(layout, pageIndex, boxes, gridWidth, opts = {}) {
  const norm = normalizeDashLayout(layout);
  const page = norm.pages[pageIndex];
  if (!page || !Array.isArray(boxes) || !boxes.length) return { layout: norm, changed: false };
  const step = opts.step || HEIGHT_STEP_PX;
  const columns = opts.columns || DASH_COLUMNS;
  const colW = gridWidth > 0 ? gridWidth / columns : 0;
  const pageRight = Math.max(...boxes.map((b) => b.x + b.w));
  const pageBottom = Math.max(...boxes.map((b) => b.y + b.cardH));
  let changed = false;
  for (const b of boxes) {
    if (!page.includes(b.id)) continue;
    const cur = norm.sizes[b.id] || { w: widgetDef(b.id) ? widgetDef(b.id).span : 6, h: 0 };
    let nextW = cur.w;
    let nextH = cur.h;
    const below = boxes.some((o) => o.id !== b.id && o.y >= b.y + b.cardH - 1 && o.x < b.x + b.w && o.x + o.w > b.x);
    const gapBelow = pageBottom - (b.y + b.cardH);
    if (!below && gapBelow >= step) {
      const add = Math.min(HEIGHT_MAX - nextH, Math.round(gapBelow / step));
      if (add > 0) nextH += add;
    }
    const right = boxes.some((o) => o.id !== b.id && o.x >= b.x + b.w - 1 && o.y < b.y + b.cardH && o.y + o.cardH > b.y);
    const gapRight = pageRight - (b.x + b.w);
    if (!right && colW > 0 && gapRight >= colW * 0.75) {
      const addCols = Math.round(gapRight / colW);
      const col = Math.round(b.x / colW);
      const targetW = Math.min(DASH_COLUMNS, DASH_COLUMNS - col, nextW + addCols);
      if (targetW > nextW) nextW = targetW;
    }
    if (nextW !== cur.w || nextH !== cur.h) {
      norm.sizes[b.id] = { ...cur, w: nextW, h: nextH };
      changed = true;
    }
  }
  return { layout: norm, changed };
}

// Share of a screen's packed area that no tile covers.
export function screenEmptyRatio(boxes, gridWidth) {
  if (!Array.isArray(boxes) || !boxes.length || !(gridWidth > 0)) return 0;
  const pageBottom = Math.max(...boxes.map((b) => b.y + b.cardH));
  const area = gridWidth * pageBottom;
  if (!(area > 0)) return 0;
  const tileArea = boxes.reduce((sum, b) => sum + b.w * b.cardH, 0);
  return Math.max(0, 1 - tileArea / area);
}

export function shiftWidget(layout, widgetId, dir) {
  const found = locate(layout, widgetId);
  if (!found) return normalizeDashLayout(layout);
  const target = found.slide + (Number(dir) < 0 ? -1 : 1);
  if (target < 0 || target >= found.layout.slides) return found.layout;
  found.layout.pages[found.slide].splice(found.index, 1);
  found.layout.pages[target].push(widgetId);
  return found.layout;
}

export function removeWidget(layout, widgetId) {
  const norm = normalizeDashLayout(layout);
  norm.pages = norm.pages.map((page) => page.filter((id) => id !== widgetId));
  return norm;
}

export function addWidget(layout, widgetId, pageIndex = 0) {
  const norm = normalizeDashLayout(layout);
  if (!widgetById(widgetId) || placedWidgets(norm).includes(widgetId)) return norm;
  const stack = DASH_STACKS.find((s) => s.children.includes(widgetId) && placedWidgets(norm).includes(s.id));
  if (stack) norm.pages = norm.pages.map((page) => page.filter((id) => id !== stack.id));
  const target = Math.min(norm.slides - 1, Math.max(0, Math.floor(Number(pageIndex) || 0)));
  norm.pages[target].push(widgetId);
  if (!norm.sizes[widgetId]) {
    const def = widgetById(widgetId);
    norm.sizes[widgetId] = { w: def ? def.span : 8, h: def && def.defaultH ? def.defaultH : 0 };
  }
  return norm;
}

// Version 5 and older layouts used 12 columns. Double their widths and columns
// to move them onto the 24-column grid. Version 6 already uses 24 columns.
function upgradeLegacySizes(raw) {
  if (!raw || typeof raw !== 'object' || !raw.sizes || typeof raw.sizes !== 'object') return raw;
  const version = Number(raw.v);
  if (Number.isFinite(version) && version > 5) return raw;
  const sizes = {};
  for (const [id, saved] of Object.entries(raw.sizes)) {
    if (!saved || typeof saved !== 'object') continue;
    const next = { ...saved };
    const w = Number(saved.w);
    if (Number.isFinite(w)) next.w = w * 2;
    if (saved.x != null) {
      const x = Number(saved.x);
      if (Number.isFinite(x)) next.x = x * 2;
    }
    sizes[id] = next;
  }
  return { ...raw, sizes };
}

// Older saved layouts did not have the to-do, loose note, checklist, email,
// time and weather tiles. Add the missing tiles once and keep every other
// choice the user made.
function migrateDashLayout(raw) {
  const source = raw && typeof raw === 'object' && raw.v !== DASH_VERSION ? upgradeLegacySizes(raw) : raw;
  const layout = normalizeDashLayout(source);
  if (!raw || typeof raw !== 'object' || raw.v === DASH_VERSION) return layout;
  const placed = new Set(placedWidgets(layout));
  const add = LATER_WIDGETS.filter((id) => !placed.has(id));
  if (add.length) layout.pages[0].push(...add);
  const addClockWeather = CLOCK_WEATHER_WIDGETS.filter((id) => !placed.has(id));
  if (addClockWeather.length) layout.pages[0].push(...addClockWeather);
  if (!placed.has('emails')) {
    const target = Math.min(1, layout.pages.length - 1);
    layout.pages[target].push('emails');
  }
  if (!placed.has('calculator')) {
    const page = layout.pages[0];
    const at = page.indexOf('capture');
    if (at >= 0) page.splice(at + 1, 0, 'calculator');
    else page.push('calculator');
  }
  // Launch tiles for the new pages get their own screen when there is room,
  // otherwise they join the last screen so nothing is lost.
  const missingLaunch = LAUNCH_WIDGETS.filter((id) => !placed.has(id));
  if (missingLaunch.length) {
    if (layout.pages.length < 3) {
      layout.pages.push(missingLaunch);
      layout.slides = layout.pages.length;
    } else {
      layout.pages[layout.pages.length - 1].push(...missingLaunch);
    }
  }
  // Version 8 and older used 24px height steps. Double the steps so the same
  // saved layout keeps its pixel heights with the finer 12px step.
  const version = Number(raw.v);
  if (!Number.isFinite(version) || version < 9) {
    for (const [id, saved] of Object.entries(layout.sizes)) {
      if (!saved || typeof saved !== 'object') continue;
      const h = Math.round(Number(saved.h) || 0);
      layout.sizes[id] = { ...saved, h: Math.min(HEIGHT_MAX, Math.max(HEIGHT_MIN, h * 2)) };
    }
  }
  return layout;
}

export function loadDashLayout(storage) {
  try {
    const local = storage || globalThis.localStorage;
    const session = storage ? null : globalThis.sessionStorage;
    const raw = local ? local.getItem(DASH_KEY) : null;
    if (raw) {
      const parsed = JSON.parse(raw);
      const layout = migrateDashLayout(parsed);
      if (!parsed || typeof parsed !== 'object' || parsed.v !== DASH_VERSION) {
        try { if (local) local.setItem(DASH_KEY, JSON.stringify({ ...layout, v: DASH_VERSION })); } catch (err) { /* keep the migrated layout in memory */ }
      }
      return layout;
    }
    if (session) {
      const old = session.getItem(DASH_KEY);
      if (old) {
        const layout = migrateDashLayout(JSON.parse(old));
        try {
          if (local) local.setItem(DASH_KEY, JSON.stringify({ ...layout, v: DASH_VERSION }));
          if (session.removeItem) session.removeItem(DASH_KEY);
        } catch (err) { /* keep the migrated layout in memory */ }
        return layout;
      }
    }
    return defaultDashLayout();
  } catch (err) {
    return defaultDashLayout();
  }
}

export function saveDashLayout(layout, storage) {
  try {
    const store = storage || globalThis.localStorage;
    if (!store) return false;
    store.setItem(DASH_KEY, JSON.stringify({ ...normalizeDashLayout(layout), v: DASH_VERSION }));
    return true;
  } catch (err) {
    return false;
  }
}

// Scroll step in px for a tile drag near the top or bottom edge of the
// visible dashboard area. Positive scrolls down, negative scrolls up.
export function tileAutoScrollStep(y, top, bottom, maxStep = 24) {
  const nums = [y, top, bottom, maxStep].map(Number);
  if (!nums.every(Number.isFinite) || nums[2] <= nums[1]) return 0;
  const [py, edgeTop, edgeBottom, cap] = nums;
  const limit = Math.max(4, cap);
  const edge = Math.min(76, Math.max(32, (edgeBottom - edgeTop) * 0.22));
  const strength = (dist) => Math.min(limit, Math.round(8 + dist * (limit - 8)));
  if (py >= edgeBottom - edge) return strength(Math.min(1, (py - (edgeBottom - edge)) / edge));
  if (py <= edgeTop + edge) return -strength(Math.min(1, ((edgeTop + edge) - py) / edge));
  return 0;
}
