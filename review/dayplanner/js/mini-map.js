// Mini map model: turns a dashboard layout into tiny pixel maps, one per
// screen, so the mini launcher can show every screen side by side.
// Pure data: no DOM here, so tests can check the packed positions.

import { packGrid, DASH_COLUMNS } from './dashboard.js?v=20261217zh';
import { registryWidget } from './widget-registry.js?v=20261217zh';

export const MINI_MIN_W = 3;

// Height in mini rows for a tile. Narrow tiles are taller; the saved height
// offset nudges the block up or down by a row for every four steps.
export function miniTileRows(width, extraH = 0) {
  const base = width >= 20 ? 2 : width >= 12 ? 3 : width >= 8 ? 4 : 5;
  return Math.max(2, base + Math.round((Number(extraH) || 0) / 4));
}

// Returns one entry per screen in the layout (up to 3):
//   { index, cols, rows, tiles: [{ id, title, icon, page, launch, x, row, w, h }] }
export function miniMapModel(layout) {
  const rawPages = layout && Array.isArray(layout.pages) ? layout.pages : [];
  const count = Math.max(1, Math.min(3, Number(layout && layout.slides) || rawPages.length || 1));
  const pages = rawPages.slice(0, count);
  const sizes = (layout && layout.sizes && typeof layout.sizes === 'object') ? layout.sizes : {};
  while (pages.length < count) pages.push([]);
  return pages.map((ids, index) => {
    const dims = {};
    for (const id of ids) {
      const reg = registryWidget(id) || {};
      const saved = sizes[id] || {};
      const w = Math.max(MINI_MIN_W, Math.min(DASH_COLUMNS, Number(saved.w) || reg.span || 6));
      const h = miniTileRows(w, saved.h);
      dims[id] = { w, h };
      if (saved.x != null && saved.x !== '' && Number.isFinite(Number(saved.x))) dims[id].x = Number(saved.x);
    }
    const pos = packGrid(ids, dims, DASH_COLUMNS);
    const tiles = ids.map((id) => {
      const reg = registryWidget(id) || {};
      const d = dims[id];
      const p = pos[id] || { x: 0, row: 0 };
      const page = (reg.launch && reg.nav) || reg.page || 'today';
      return {
        id,
        title: reg.title || id,
        icon: reg.icon || '',
        page,
        launch: !!reg.launch,
        x: p.x,
        row: p.row,
        w: d.w,
        h: d.h,
      };
    });
    const used = tiles.reduce((m, t) => Math.max(m, t.row + t.h), 0);
    return { index, cols: DASH_COLUMNS, rows: Math.max(4, used), tiles };
  });
}

// Percentage style so one tiny map scales to any width, phone or desktop.
export function miniTileStyle(tile, screen) {
  const pct = (n, d) => `${((n / d) * 100).toFixed(3)}%`;
  return `left:${pct(tile.x, screen.cols)};top:${pct(tile.row, screen.rows)};width:${pct(tile.w, screen.cols)};height:${pct(tile.h, screen.rows)}`;
}

export function miniScreenRatio(screen) {
  return `${screen.cols} / ${screen.rows}`;
}
