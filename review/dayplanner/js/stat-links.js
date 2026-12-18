// Top stat tiles and their connections. Each tile is an independent shortcut
// with one target: a page view or a spot on the dashboard. Tiles and links are
// saved in localStorage so the user can add, rename or rewire them.

import { esc, uid } from './logic.js?v=20261217zt';
import { icon } from './icons.js?v=20261217zt';
import { VIEW_META } from './views-core.js?v=20261217zt';
import { DASH_WIDGETS } from './dashboard.js?v=20261217zt';
import { LIB_LADDER } from './library.js?v=20261217zt';

export const STAT_KEY = 'studyplanner.mock.stats.v1';
export const STAT_MAX = 24;

const SPOT_ICONS = {
  ideas: 'spark', plan: 'tasks', due: 'flag', calendarMini: 'calendar', timer: 'timer', capture: 'spark',
  library: 'book', calendarMonth: 'calendar', history: 'clock', cards: 'cards', pulse: 'progress',
  todos: 'check', loose: 'spark', checklists: 'notes',
};

const LADDER_ICONS = {
  workbench: 'glance', boards: 'board', loose: 'spark', groups: 'notes',
  folders: 'book', binders: 'book', shelves: 'book', resting: 'clock',
};

export const STAT_TARGETS = [
  ...Object.entries(VIEW_META).map(([id, meta]) => ({
    id: `view:${id}`,
    kind: 'page',
    label: id === 'today' ? 'Dashboard' : meta.title,
    icon: meta.icon,
  })),
  ...DASH_WIDGETS.map((widget) => ({
    id: `spot:${widget.id}`,
    kind: 'spot',
    label: `${widget.title} tile`,
    icon: SPOT_ICONS[widget.id] || 'spark',
  })),
  ...LIB_LADDER.map((item) => ({
    id: `ladder:${item.key}`,
    kind: 'ladder',
    label: `Library · ${item.label}`,
    icon: LADDER_ICONS[item.key] || 'book',
  })),
];

const TARGET_MAP = new Map(STAT_TARGETS.map((target) => [target.id, target]));

export const STAT_BUILTINS = [
  { id: 'focus', label: 'Focus today', icon: 'timer', target: 'view:timer' },
  { id: 'tasks', label: 'Tasks today', icon: 'tasks', target: 'view:tasks' },
  { id: 'streak', label: 'Focus streak', icon: 'flame', target: 'view:progress' },
  { id: 'thoughts', label: 'Thoughts', icon: 'spark', target: 'spot:ideas' },
  { id: 'cards', label: 'Syncraft cards', icon: 'book', target: 'spot:library' },
  { id: 'todos', label: 'Open to-dos', icon: 'check', target: 'spot:library' },
  { id: 'flashcards', label: 'Flashcards due', icon: 'cards', target: 'view:flashcards' },
  { id: 'deadline', label: 'Next deadline', icon: 'flag', target: 'view:calendar' },
  { id: 'workbench', label: 'Workbench', icon: 'glance', target: 'ladder:workbench' },
  { id: 'boards', label: 'Boards', icon: 'board', target: 'ladder:boards' },
  { id: 'loose', label: 'Loose', icon: 'spark', target: 'ladder:loose' },
  { id: 'groups', label: 'Groups', icon: 'notes', target: 'ladder:groups' },
  { id: 'folders', label: 'Folders', icon: 'book', target: 'ladder:folders' },
  { id: 'binders', label: 'Binders', icon: 'book', target: 'ladder:binders' },
  { id: 'shelves', label: 'Shelves', icon: 'book', target: 'ladder:shelves' },
  { id: 'resting', label: 'Resting', icon: 'clock', target: 'ladder:resting' },
];
const LADDER_IDS = new Set(LIB_LADDER.map((item) => item.key));

const BUILTIN_MAP = new Map(STAT_BUILTINS.map((tile) => [tile.id, tile]));
const CUSTOM_ID = /^[a-zA-Z0-9_-]{1,48}$/;

export function statTarget(target) {
  return TARGET_MAP.get(String(target || '')) || null;
}

export function statTargetLabel(target) {
  const spec = statTarget(target);
  return spec ? spec.label : 'Not connected';
}

export function statBuiltin(id) {
  return BUILTIN_MAP.get(String(id || '')) || null;
}

export function statTileIcon(tile) {
  const builtin = statBuiltin(tile && tile.id);
  if (builtin) return builtin.icon;
  const spec = statTarget(tile && tile.target);
  return (spec && spec.icon) || 'link';
}

export function defaultStatLinks() {
  return STAT_BUILTINS.map((tile) => ({ id: tile.id, label: tile.label, target: tile.target }));
}

function cleanLabel(value, fallback) {
  const text = String(value == null ? '' : value).replace(/\s+/g, ' ').trim().slice(0, 32);
  return text || fallback;
}

export function normalizeStatLinks(raw) {
  const list = Array.isArray(raw) ? raw : raw && typeof raw === 'object' && Array.isArray(raw.tiles) ? raw.tiles : null;
  if (!list) return defaultStatLinks();
  const out = [];
  const seen = new Set();
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const id = typeof item.id === 'string' ? item.id.trim() : '';
    if (!id || seen.has(id)) continue;
    const builtin = statBuiltin(id);
    if (!builtin && !CUSTOM_ID.test(id)) continue;
    seen.add(id);
    const fallbackTarget = builtin ? builtin.target : 'view:today';
    const target = statTarget(item.target) ? item.target : fallbackTarget;
    out.push({
      id,
      label: cleanLabel(item.label, builtin ? builtin.label : 'Shortcut'),
      target,
    });
    if (out.length >= STAT_MAX) break;
  }
  return out;
}

export function setStatLabel(tiles, id, label) {
  const list = normalizeStatLinks(tiles);
  const tile = list.find((t) => t.id === id);
  if (!tile) return list;
  tile.label = cleanLabel(label, tile.label);
  return list;
}

export function setStatTarget(tiles, id, target) {
  const list = normalizeStatLinks(tiles);
  const tile = list.find((t) => t.id === id);
  if (!tile || !statTarget(target)) return list;
  tile.target = target;
  return list;
}

export function addStatTile(tiles, input) {
  const list = normalizeStatLinks(tiles);
  if (list.length >= STAT_MAX) return list;
  const label = cleanLabel(input && input.label, 'Shortcut');
  const target = input && statTarget(input.target) ? input.target : 'view:tasks';
  let id = input && typeof input.id === 'string' ? input.id.trim() : '';
  if (!id || !CUSTOM_ID.test(id) || statBuiltin(id) || list.some((t) => t.id === id)) {
    do {
      id = uid('c');
    } while (list.some((t) => t.id === id));
  }
  list.push({ id, label, target });
  return normalizeStatLinks(list);
}

export function removeStatTile(tiles, id) {
  return normalizeStatLinks(tiles).filter((tile) => tile.id !== id);
}

export function loadStatLinks(storage) {
  try {
    const store = storage || globalThis.localStorage;
    if (!store) return defaultStatLinks();
    const raw = store.getItem(STAT_KEY);
    if (!raw) return defaultStatLinks();
    const parsed = JSON.parse(raw);
    const legacy = Array.isArray(parsed);
    const list = legacy ? parsed : parsed && Array.isArray(parsed.tiles) ? parsed.tiles : null;
    if (!list) return defaultStatLinks();
    const out = normalizeStatLinks(list);
    if (legacy) {
      // Older saves have only the first eight tiles. Add the ladder tiles once.
      for (const tile of defaultStatLinks()) {
        if (LADDER_IDS.has(tile.id) && !out.some((row) => row.id === tile.id)) out.push(tile);
      }
    }
    return normalizeStatLinks(out);
  } catch (err) {
    return defaultStatLinks();
  }
}

export function saveStatLinks(tiles, storage) {
  try {
    const store = storage || globalThis.localStorage;
    if (!store) return false;
    store.setItem(STAT_KEY, JSON.stringify({ version: 2, tiles: normalizeStatLinks(tiles) }));
    return true;
  } catch (err) {
    return false;
  }
}

function targetOptions(selected) {
  const group = (label, kind) => `<optgroup label="${esc(label)}">${STAT_TARGETS
    .filter((target) => target.kind === kind)
    .map((target) => `<option value="${esc(target.id)}"${target.id === selected ? ' selected' : ''}>${esc(target.label)}</option>`)
    .join('')}</optgroup>`;
  return group('Pages', 'page') + group('Dashboard spots', 'spot') + group('Library ladder', 'ladder');
}

export function statDialogHtml(ctx) {
  const tiles = normalizeStatLinks(ctx.ui.statLinks);
  const rows = tiles.length
    ? tiles.map((tile) => {
      const builtin = statBuiltin(tile.id);
      return `<div class="stat-edit-row" data-stat-row="${esc(tile.id)}">
        <span class="stat-edit-badge" aria-hidden="true">${icon(statTileIcon(tile), 15)}</span>
        <div class="stat-edit-fields">
          <input class="input small" data-stat-label="${esc(tile.id)}" value="${esc(tile.label)}" maxlength="32" placeholder="Tile label" aria-label="Label for ${esc(tile.label)}" autocomplete="off" />
          <select class="input small" data-stat-target="${esc(tile.id)}" aria-label="Connection for ${esc(tile.label)}">${targetOptions(tile.target)}</select>
        </div>
        <span class="stat-edit-kind">${builtin ? 'Stat' : 'Link'}</span>
        <button type="button" class="btn small danger" data-act="stat-remove" data-id="${esc(tile.id)}" aria-label="Remove ${esc(tile.label)}">Remove</button>
      </div>`;
    }).join('')
    : '<div class="empty">No tiles yet. Add a tile below or restore the default tiles.</div>';

  return `<div class="dialog-inner">
    <div class="dialog-head">
      <div><h3>Tile connections</h3><p>Tap a tile to follow its link. Each tile connects to one page or dashboard spot.</p></div>
      <button type="button" class="icon-btn" data-act="close-dialog" data-dialog="stat-dialog" aria-label="Close">${icon('close', 16)}</button>
    </div>
    <div class="dialog-body">
      <div class="stat-edit-list">${rows}</div>
      <form class="stat-add-form" data-form="stat-add">
        <div class="stat-add-head"><b>Add a tile</b><span class="hint">Make a new shortcut with its own connection.</span></div>
        <div class="stat-add-fields">
          <input class="input small" name="label" placeholder="Tile label, e.g. Study timer" maxlength="32" aria-label="New tile label" autocomplete="off" required />
          <select class="input small" name="target" aria-label="New tile connection">${targetOptions('view:tasks')}</select>
          <button type="submit" class="btn small primary">${icon('plus', 12)} Add tile</button>
        </div>
      </form>
      <div class="stat-edit-foot">
        <span class="hint">Changes save in this browser. Position does not matter: only the tile and its connection.</span>
        <button type="button" class="card-link" data-act="stat-reset">Restore default tiles</button>
      </div>
    </div>
  </div>`;
}
