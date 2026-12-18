// Mini map and planner templates gallery.
// The mini map is a separate, tiny launcher look at the chosen layout: every
// dashboard screen sits side by side on one page, even with 2 or 3 screens.
// A phone-size preview shows one screen at a time with tiny labels; drag one
// tile onto another to change its order.
// The templates gallery holds ready-made layouts, saved own templates (with
// rename, overwrite, share, export and remove) and ways to import a shared one.

import { icon } from './icons.js?v=20261217zs';
import { esc, clamp } from './logic.js?v=20261217zs';
import { normalizeDashLayout } from './dashboard.js?v=20261217zs';
import { miniMapModel, miniTileStyle, miniScreenRatio } from './mini-map.js?v=20261217zs';
import { defaultPlannerTemplates, loadUserTemplates } from './planner-templates.js?v=20261217zs';
import { loadStartOnMinimap, PHONE_MAX_WIDTH } from './start-pref.js?v=20261217zs';

function shortTitle(text, n = 18) {
  const s = String(text || '');
  return s.length > n ? `${s.slice(0, n - 1)}…` : s;
}

function miniScreenHtml(screen, opts = {}) {
  const tiles = screen.tiles.map((t) => {
    const cls = `mini-tile${t.launch ? ' is-launch' : ''}`;
    const style = miniTileStyle(t, screen);
    const label = opts.labels && t.w >= 6 ? `<span class="mini-tile-label">${esc(shortTitle(t.title, 18))}</span>` : '';
    const inner = `<span class="mini-px">${icon(t.icon, opts.labels ? 11 : 8)}</span>${label}`;
    const data = `data-widget-id="${esc(t.id)}" data-screen="${screen.index}"`;
    if (opts.static) {
      return `<span class="${cls}" style="${style}" title="${esc(t.title)}">${inner}</span>`;
    }
    return `<button type="button" class="${cls}" style="${style}" ${data} data-nav="${esc(t.page)}" title="${esc(t.title)}" aria-label="Open ${esc(t.title)}">${inner}</button>`;
  }).join('');
  return `<div class="mini-screen" style="aspect-ratio:${miniScreenRatio(screen)}" role="group" aria-label="Screen ${screen.index + 1}">${tiles}</div>`;
}

// Tiny pixel map of every screen in the layout, side by side on one row.
export function miniMapHtml(layout, opts = {}) {
  const screens = miniMapModel(layout);
  return `<div class="mini-map" style="--mini-screens:${screens.length}">${screens.map((s) => `<div class="mini-screen-wrap">${opts.hideLabels ? '' : `<div class="mini-screen-label"><span>Screen ${s.index + 1}</span><small>${s.tiles.length} ${s.tiles.length === 1 ? 'tile' : 'tiles'}</small></div>`}${miniScreenHtml(s, opts)}</div>`).join('')}</div>`;
}

// Phone-size mini map: one screen inside a phone frame, with tiny labels.
export function phoneMapHtml(screen, total) {
  const dots = total > 1
    ? `<div class="mini-phone-dots">${Array.from({ length: total }, (_, i) => `<button type="button" class="dash-dot${i === screen.index ? ' on' : ''}" data-act="mini-phone-slide" data-slide="${i}" aria-label="Show screen ${i + 1}" aria-pressed="${i === screen.index}"><span class="dash-dot-mark"></span></button>`).join('')}</div>`
    : '<span class="hint">One screen</span>';
  return `<div class="mini-phone" aria-label="Phone-size mini map, screen ${screen.index + 1} of ${total}">
      <div class="mini-phone-notch" aria-hidden="true"></div>
      <div class="mini-phone-screen">
        <div class="mini-phone-bar"><span>Dayplanner</span><small>Screen ${screen.index + 1} of ${total}</small></div>
        <div class="mini-phone-body">${miniScreenHtml(screen, { labels: true })}</div>
        <div class="mini-phone-foot">${dots}<span class="hint">Tap to open · drag one tile onto another to reorder</span></div>
      </div>
    </div>`;
}

export function viewMinimap(ctx) {
  const layout = normalizeDashLayout(ctx.ui.dashLayout);
  const screens = miniMapModel(layout);
  const phoneIndex = clamp(Number(ctx.ui.miniPhone) || 0, 0, screens.length - 1);
  const startOn = loadStartOnMinimap();
  return `<div class="page-head">
      <div class="page-head-main">
        <div class="eyebrow">Dashboard · Mini map</div>
        <h1 class="page-title">Mini map</h1>
        <p class="page-sub">A tiny launcher view of your chosen layout. Every dashboard screen sits side by side on one page, even with 2 or 3 screens.</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn small${startOn ? ' primary' : ''}" data-act="minimap-start-toggle" aria-pressed="${startOn}" title="Open the Mini map first when the screen is ${PHONE_MAX_WIDTH}px wide or less and the address has no page">${icon(startOn ? 'check' : 'right', 13)} Start on phones: ${startOn ? 'On' : 'Off'}</button>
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
        ${startOn ? `<span class="mini-legend-item">${icon('check', 12)} Phones open here first when the address has no page.</span>` : ''}
      </div>
    </section>
    <section class="card mini-phone-card">
      <div class="mini-card-head">
        <b>Phone-size mini map</b>
        <span class="hint">The same map at phone width: one screen at a time with tiny labels. Use the dots to switch screens. Drag one tile onto another to change its order.</span>
      </div>
      <div class="mini-phone-wrap">${phoneMapHtml(screens[phoneIndex], screens.length)}</div>
    </section>`;
}

export function viewTemplates(ctx) {
  const builtin = defaultPlannerTemplates();
  const mine = loadUserTemplates();
  const current = miniMapModel(normalizeDashLayout(ctx.ui.dashLayout));
  const tileCount = current.reduce((n, s) => n + s.tiles.length, 0);
  const shared = ctx.ui.sharedTemplate;
  const sharedHtml = shared
    ? (shared.ok
      ? `<div class="tpl-shared-banner ok">
          <div class="mini-card-head"><b>${icon('download', 13)} Shared template: ${esc(shared.template.title)}</b><span class="launch-pill">${shared.template.layout.pages.length} ${shared.template.layout.pages.length === 1 ? 'screen' : 'screens'}</span></div>
          ${shared.template.desc ? `<p class="hint">${esc(shared.template.desc)}</p>` : ''}
          ${miniMapHtml(shared.template.layout, { static: true, hideLabels: true })}
          <div class="tpl-gal-actions"><button type="button" class="btn small primary" data-act="planner-template-import-shared">${icon('plus', 13)} Add to My templates</button></div>
        </div>`
      : `<div class="tpl-shared-banner bad"><b>${icon('close', 13)} That share link is not valid.</b><span class="hint">Ask for a new link or paste the code again below.</span></div>`)
    : '';
  const baseCard = (t) => `<article class="card tpl-gal-card">
      <div class="tpl-gal-head">
        <h3>${esc(t.title)}</h3>
        <span class="launch-pill">${t.layout.pages.length} ${t.layout.pages.length === 1 ? 'screen' : 'screens'}</span>
      </div>
      <p class="hint">${esc(t.desc)}</p>
      ${miniMapHtml(t.layout, { static: true, hideLabels: true })}
      <div class="tpl-gal-actions">
        <button type="button" class="btn small primary" data-act="planner-template-use" data-template="${esc(t.id)}">${icon('check', 13)} Use this template</button>
      </div>
    </article>`;
  const userCard = (t) => `<article class="card tpl-gal-card is-user">
      <div class="tpl-gal-head">
        <h3>${esc(t.title)}</h3>
        <span class="launch-pill">${t.layout.pages.length} ${t.layout.pages.length === 1 ? 'screen' : 'screens'}</span>
      </div>
      <span class="tpl-mine-badge">My template</span>
      <p class="hint">${esc(t.desc)}</p>
      ${miniMapHtml(t.layout, { static: true, hideLabels: true })}
      <div class="tpl-edit-row">
        <input class="input small" data-tpl-rename maxlength="40" value="${esc(t.title)}" aria-label="Template name" autocomplete="off" />
        <button type="button" class="btn small" data-act="planner-template-rename" data-template="${esc(t.id)}">Rename</button>
      </div>
      <div class="tpl-gal-actions">
        <button type="button" class="btn small primary" data-act="planner-template-use" data-template="${esc(t.id)}">${icon('check', 13)} Use this template</button>
        <button type="button" class="btn small" data-act="planner-template-overwrite" data-template="${esc(t.id)}" title="Replace this template with your current dashboard layout">${icon('edit', 12)} Overwrite with current</button>
        <button type="button" class="btn small" data-act="planner-template-share" data-template="${esc(t.id)}" title="Copy a link that carries this template">${icon('link', 12)} Copy link</button>
        <button type="button" class="btn small" data-act="planner-template-export" data-template="${esc(t.id)}" title="Save this template as a small JSON file">${icon('download', 12)} Export file</button>
        <button type="button" class="btn small" data-act="planner-template-delete" data-template="${esc(t.id)}" title="Remove this template">${icon('close', 12)} Remove</button>
      </div>
    </article>`;
  return `<div class="page-head">
      <div class="page-head-main">
        <div class="eyebrow">Dashboard · Planner templates</div>
        <h1 class="page-title">Planner templates</h1>
        <p class="page-sub">Pick a ready-made planner layout, or save your own. Use one to set your dashboard screens, then change tiles, sizes and order in Edit layout.</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn small" data-nav="minimap">${icon('board', 13)} Mini map</button>
        <button type="button" class="btn small" data-nav="today">${icon('left', 13)} Dashboard</button>
      </div>
    </div>
    <section class="card tpl-save-card">
      <div class="mini-card-head">
        <b>Save your own template</b>
        <span class="hint">Saves your current dashboard layout (${current.length} ${current.length === 1 ? 'screen' : 'screens'}, ${tileCount} ${tileCount === 1 ? 'tile' : 'tiles'}) into this gallery.</span>
      </div>
      <div class="tpl-save-form">
        <input class="input small" name="title" maxlength="40" placeholder="Template name (e.g. My exam week)" aria-label="Template name" autocomplete="off" />
        <input class="input small" name="desc" maxlength="160" placeholder="Short note (optional)" aria-label="Template note" autocomplete="off" />
        <button type="button" class="btn small primary" data-act="planner-template-save">${icon('plus', 13)} Save current layout</button>
      </div>
    </section>
    <section class="card tpl-import-card">
      <div class="mini-card-head">
        <b>Import a shared template</b>
        <span class="hint">Paste a share link or code from a friend, or choose a template file (.json) they sent you.</span>
      </div>
      ${sharedHtml}
      <div class="tpl-import-form">
        <input class="input small" data-tpl-share-input placeholder="Paste a share link or code" aria-label="Share link or code" autocomplete="off" />
        <button type="button" class="btn small" data-act="planner-template-import-paste">${icon('download', 12)} Import link</button>
        <label class="btn small">${icon('upload', 12)} Import file<input type="file" id="planner-template-import-file" accept=".json,application/json" hidden aria-label="Import template file" /></label>
      </div>
    </section>
    <h2 class="tpl-gal-title">Ready-made templates</h2>
    <div class="tpl-gal-grid">${builtin.map(baseCard).join('')}</div>
    <h2 class="tpl-gal-title">My templates</h2>
    ${mine.length ? `<div class="tpl-gal-grid">${mine.map(userCard).join('')}</div>` : '<p class="hint">No saved templates yet. Set up your dashboard the way you like it, then save it here.</p>'}`;
}
