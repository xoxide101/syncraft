// Mini map and planner templates gallery.
// The mini map is a separate, tiny launcher look at the chosen layout: every
// dashboard screen sits side by side on one page, even with 2 or 3 screens.

import { icon } from './icons.js?v=20261217zb';
import { esc } from './logic.js?v=20261217zb';
import { normalizeDashLayout } from './dashboard.js?v=20261217zb';
import { miniMapModel, miniTileStyle, miniScreenRatio } from './mini-map.js?v=20261217zb';
import { defaultPlannerTemplates } from './planner-templates.js?v=20261217zb';

function miniScreenHtml(screen, opts = {}) {
  const tiles = screen.tiles.map((t) => {
    const cls = `mini-tile${t.launch ? ' is-launch' : ''}`;
    const style = miniTileStyle(t, screen);
    const inner = `<span class="mini-px">${icon(t.icon, 8)}</span>`;
    if (opts.static) {
      return `<span class="${cls}" style="${style}" title="${esc(t.title)}">${inner}</span>`;
    }
    return `<button type="button" class="${cls}" style="${style}" data-nav="${esc(t.page)}" title="${esc(t.title)}" aria-label="Open ${esc(t.title)}">${inner}</button>`;
  }).join('');
  return `<div class="mini-screen" style="aspect-ratio:${miniScreenRatio(screen)}" role="group" aria-label="Screen ${screen.index + 1}">${tiles}</div>`;
}

// Tiny pixel map of every screen in the layout, side by side on one row.
export function miniMapHtml(layout, opts = {}) {
  const screens = miniMapModel(layout);
  return `<div class="mini-map" style="--mini-screens:${screens.length}">${screens.map((s) => `<div class="mini-screen-wrap">${opts.hideLabels ? '' : `<div class="mini-screen-label"><span>Screen ${s.index + 1}</span><small>${s.tiles.length} ${s.tiles.length === 1 ? 'tile' : 'tiles'}</small></div>`}${miniScreenHtml(s, opts)}</div>`).join('')}</div>`;
}

export function viewMinimap(ctx) {
  const layout = normalizeDashLayout(ctx.ui.dashLayout);
  const screens = miniMapModel(layout);
  return `<div class="page-head">
      <div class="page-head-main">
        <div class="eyebrow">Dashboard · Mini map</div>
        <h1 class="page-title">Mini map</h1>
        <p class="page-sub">A tiny launcher view of your chosen layout. Every dashboard screen sits side by side on one page, even with 2 or 3 screens.</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn small" data-nav="templates">${icon('doc', 13)} Planner templates</button>
        <button type="button" class="btn small primary" data-nav="today">${icon('left', 13)} Dashboard</button>
      </div>
    </div>
    <section class="card mini-card">
      <div class="mini-card-head">
        <b>${screens.length} ${screens.length === 1 ? 'screen' : 'screens'} on one page</b>
        <span class="hint">Kept separate from the dashboard for now. Each tiny block is one tile, placed where it sits on its screen. Tap a tiny tile to open its page.</span>
      </div>
      ${miniMapHtml(layout)}
      <div class="mini-legend">
        <span class="mini-legend-item"><i class="mini-swatch"></i> Dashboard tile</span>
        <span class="mini-legend-item"><i class="mini-swatch is-launch"></i> Launch tile (opens a page)</span>
        <span class="mini-legend-item">${icon('glance', 12)} Tiles with no page of their own open the dashboard.</span>
      </div>
    </section>`;
}

export function viewTemplates(ctx) {
  const templates = defaultPlannerTemplates();
  const cards = templates.map((t) => `<article class="card tpl-gal-card">
      <div class="tpl-gal-head">
        <h3>${esc(t.title)}</h3>
        <span class="launch-pill">${t.layout.pages.length} ${t.layout.pages.length === 1 ? 'screen' : 'screens'}</span>
      </div>
      <p class="hint">${esc(t.desc)}</p>
      ${miniMapHtml(t.layout, { static: true, hideLabels: true })}
      <button type="button" class="btn small primary block" data-act="planner-template-use" data-template="${esc(t.id)}">${icon('check', 13)} Use this template</button>
    </article>`).join('');
  return `<div class="page-head">
      <div class="page-head-main">
        <div class="eyebrow">Dashboard · Planner templates</div>
        <h1 class="page-title">Planner templates</h1>
        <p class="page-sub">Pick a ready-made planner layout. Use one to set your dashboard screens, then change tiles, sizes and order in Edit layout.</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn small" data-nav="minimap">${icon('board', 13)} Mini map</button>
        <button type="button" class="btn small" data-nav="today">${icon('left', 13)} Dashboard</button>
      </div>
    </div>
    <div class="tpl-gal-grid">${cards}</div>`;
}
