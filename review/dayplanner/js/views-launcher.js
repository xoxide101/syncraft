// Mini map and planner templates gallery.
// The mini map is a separate, tiny launcher look at the chosen layout: every
// dashboard screen sits side by side on one page, even with 2 or 3 screens.
// A phone-size preview shows one screen at a time with tiny labels; drag one
// tile onto another to change its order.
// The templates gallery holds ready-made layouts, saved own templates (with
// rename, overwrite, share, export and remove) and ways to import a shared one.

import { icon } from './icons.js?v=20261220c';
import { esc, clamp, parseKey, monthGrid, weekDates, sortTasks, monthName, formatDayLong, dueCards } from './logic.js?v=20261220c';
import { normalizeDashLayout } from './dashboard.js?v=20261220c';
import { miniMapModel, miniTileStyle, miniScreenRatio } from './mini-map.js?v=20261220c';
import { defaultPlannerTemplates, loadUserTemplates } from './planner-templates.js?v=20261220c';
import { loadStartOnMinimap, PHONE_MAX_WIDTH } from './start-pref.js?v=20261220c';
import { libraryTodoItems, libraryLooseNotes, libraryChecklists, librarySummary } from './library.js?v=20261220c';
import { sortNotes } from './note-templates.js?v=20261220c';
import { PAGE_REGISTRY } from './page-registry.js?v=20261220c';
import {
  PHONE_TILE_GRID, PHONE_TILE_TONES, PHONE_TILE_COMPONENTS, phoneTileComponent, phoneTileToneColor,
  normalizePhoneTileConfig, phoneTilesConfigJson,
} from './phone-tiles.js?v=20261220c';

function shortTitle(text, n = 18) {
  const s = String(text || '');
  return s.length > n ? `${s.slice(0, n - 1)}…` : s;
}

function miniScreenHtml(screen, opts = {}) {
  const tiles = screen.tiles.map((t) => {
    const cls = `mini-tile${t.launch ? ' is-launch' : ''}`;
    const style = miniTileStyle(t, screen);
    const label = opts.labels && (opts.allLabels || t.w >= 6) ? `<span class="mini-tile-label">${esc(opts.allLabels ? t.title : shortTitle(t.title, 18))}</span>` : '';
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
  return `<div class="mini-map${opts.labels ? ' has-labels' : ''}" style="--mini-screens:${screens.length}">${screens.map((s) => `<div class="mini-screen-wrap">${opts.hideLabels ? '' : `<div class="mini-screen-label"><span>Screen ${s.index + 1}</span><small>${s.tiles.length} ${s.tiles.length === 1 ? 'tile' : 'tiles'}</small></div>`}${miniScreenHtml(s, opts)}</div>`).join('')}</div>`;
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

/* ------------------------------------------- phone tile mini map */

const PT_DAY_LETTERS = ['m', 't', 'w', 't', 'f', 's', 's'];

function ptHead(ic, label) {
  return `<span class="pt-head"><span class="pt-glyph">${icon(ic, 14)}</span><span class="pt-label">${esc(label)}</span></span>`;
}

function ptNoteSnippet(note, max = 150) {
  if (!note) return '';
  const raw = String(note.body || note.text || '')
    .replace(/<[^>]*>/g, ' ').replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&').replace(/\s+/g, ' ').trim();
  const text = `${note.title ? `${note.title}: ` : ''}${raw}`;
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

function ptRows(rows, emptyText) {
  if (!rows.length) return `<span class="pt-list"><span class="pt-row off"><span class="pt-rtext">${esc(emptyText || 'Nothing here yet')}</span></span></span>`;
  return `<span class="pt-list">${rows.map((r) => `<span class="pt-row pt-check-row${r.done ? ' done' : ''}"><i class="pt-box">${r.done ? icon('check', 9) : ''}</i><span class="pt-rtext">${esc(r.text)}</span></span>`).join('')}</span>`;
}

function ptLines(lines, emptyText) {
  if (!lines.length) return `<span class="pt-list"><span class="pt-row off"><span class="pt-rtext">${esc(emptyText || 'Nothing here yet')}</span></span></span>`;
  return `<span class="pt-list">${lines.map((text) => `<span class="pt-row"><span class="pt-rtext">${esc(text)}</span></span>`).join('')}</span>`;
}

function ptTileData(ctx) {
  const state = ctx.state || {};
  const todayKey = ctx.todayKey;
  const tasks = Array.isArray(state.tasks) ? state.tasks : [];
  const open = tasks.filter((t) => t && !t.done);
  const habits = state.health && Array.isArray(state.health.habits) ? state.health.habits : [];
  const habitLog = state.health && state.health.habitLog && typeof state.health.habitLog === 'object' ? state.health.habitLog : {};
  const week = weekDates(todayKey);
  const weekTicks = week.reduce((n, k) => n + habits.filter((h) => h && habitLog[k] && habitLog[k][h.id]).length, 0);
  const notes = sortNotes(Array.isArray(state.notes) ? state.notes : []);
  const ideas = Array.isArray(state.ideas) ? state.ideas : [];
  const waitingIdeas = ideas.filter((i) => i && !i.noteId);
  const todoItems = libraryTodoItems(state.syncraft, 120, true);
  const checklists = libraryChecklists(state.syncraft);
  const loose = libraryLooseNotes(state.syncraft);
  const dayPlan = state.planner && state.planner.days && state.planner.days[todayKey] ? state.planner.days[todayKey] : null;
  let priorities = dayPlan && Array.isArray(dayPlan.priorities) ? dayPlan.priorities : [];
  if (!priorities.length && state.productivity && Array.isArray(state.productivity.priorities)) {
    priorities = state.productivity.priorities.filter(Boolean).map((text) => ({ text }));
  }
  const lib = librarySummary(state.syncraft);
  const deckDue = (Array.isArray(state.decks) ? state.decks : []).reduce((n, deck) => n + dueCards(deck && deck.cards, todayKey).length, 0);
  const customPages = Array.isArray(state.plannerPages) ? state.plannerPages.length : 0;
  return {
    state, todayKey, day: parseKey(todayKey), tasks, open, habits, habitLog, week, weekTicks, notes, ideas,
    waitingIdeas, todoItems, checklists, loose, priorities, lib, deckDue, pages: PAGE_REGISTRY.length + customPages,
  };
}

function ptTileCount(kind, d) {
  switch (kind) {
    case 'tasks': return d.open.length;
    case 'todos': return d.todoItems.filter((item) => !item.done).length;
    case 'checklists': return d.checklists.length;
    case 'loose': return d.loose.length;
    case 'ideas': return d.waitingIdeas.length;
    case 'notes': return d.notes.length;
    case 'habits': return d.weekTicks;
    case 'map': return d.pages;
    default: return null;
  }
}

function ptTileBody(tile, comp, d) {
  const label = tile.label || comp.title;
  if (tile.w === 1 && tile.h === 1) {
    const count = ptTileCount(comp.kind, d);
    const badge = count == null ? '' : `<span class="pt-badge">${count}</span>`;
    return `${badge}<span class="pt-glyph">${icon(comp.icon, 15)}</span><span class="pt-label">${esc(label)}</span>`;
  }
  const palette = { blue: '#005a9e', orange: '#8a4a00', green: '#356b0e', pink: '#9e0054', indigo: '#003a9e', purple: '#6f00a8', slate: '#3f4c58', emerald: '#005e00', red: '#8a1c16', teal: '#00545c' };
  const boxStyle = `background:${palette[tile.tone] || 'rgba(0,0,0,.22)'}`;
  switch (comp.kind) {
    case 'agenda': {
      const dayName = d.day.toLocaleDateString('en-GB', { weekday: 'long' }).toLowerCase();
      const monthLabel = d.day.toLocaleString('en-GB', { month: 'long' }).toLowerCase();
      const rows = [0, 1, 2].map((i) => {
        const p = d.priorities[i];
        const text = typeof p === 'string' ? p : (p && p.text) || '';
        return `<span class="pt-row${text ? '' : ' off'}"><i class="pt-num">${i + 1}</i><span class="pt-rtext">${esc(text || `Top priority ${i + 1}`)}</span></span>`;
      }).join('');
      return `${ptHead(comp.icon, label)}
        <span class="pt-date-row"><b class="pt-big">${d.day.getDate()}</b><span class="pt-date-col"><b>${esc(dayName)}</b><span>${esc(monthLabel)} ${d.day.getFullYear()}</span></span></span>
        <span class="pt-list">${rows}</span>`;
    }
    case 'tasks': {
      const total = d.tasks.length;
      const done = total - d.open.length;
      const pct = total ? Math.round((done / total) * 100) : 0;
      const rows = sortTasks(d.tasks).slice(0, 3).map((t) => ({ text: t.title || 'Task', done: !!t.done }));
      return `${ptHead(comp.icon, label)}
        <span class="pt-sum"><b class="pt-big">${done}/${total}</b><span class="pt-side"><b>${d.open.length} open</b><span>${pct}% done</span></span></span>
        <span class="pt-bar"><i style="width:${pct}%"></i></span>
        ${ptRows(rows, 'No tasks yet')}`;
    }
    case 'todos': {
      const items = d.todoItems;
      const total = items.length;
      const done = items.filter((item) => item.done).length;
      const pct = total ? Math.round((done / total) * 100) : 0;
      const rows = items.slice().sort((a, b) => Number(!!a.done) - Number(!!b.done)).slice(0, 3)
        .map((item) => ({ text: item.text || 'To-do', done: !!item.done }));
      return `${ptHead(comp.icon, label)}
        <span class="pt-sum"><b class="pt-big">${done}/${total}</b><span class="pt-side"><b>${total - done} open</b><span>to-dos</span></span></span>
        <span class="pt-bar"><i style="width:${pct}%"></i></span>
        ${ptRows(rows, 'No to-dos yet')}`;
    }
    case 'checklists': {
      const lists = d.checklists;
      const items = lists.flatMap((row) => row.items || []);
      const done = items.filter((item) => item.done).length;
      const pct = items.length ? Math.round((done / items.length) * 100) : 0;
      const rows = lists.slice(0, 3).map((row) => {
        const its = row.items || [];
        const rowDone = its.filter((item) => item.done).length;
        return { text: `${row.title || 'Checklist'} (${rowDone}/${its.length})`, done: its.length > 0 && rowDone === its.length };
      });
      return `${ptHead(comp.icon, label)}
        <span class="pt-sum"><b class="pt-big">${done}/${items.length}</b><span class="pt-side"><b>${lists.length} lists</b><span>${pct}% done</span></span></span>
        <span class="pt-bar"><i style="width:${pct}%"></i></span>
        ${ptRows(rows, 'No checklists yet')}`;
    }
    case 'loose':
      return `${ptHead(comp.icon, label)}
        <span class="pt-sum"><b class="pt-big">${d.loose.length}</b><span class="pt-side"><b>notes &amp; scraps</b><span>in the library</span></span></span>
        ${ptLines(d.loose.slice(0, 3).map((row) => row.title || 'Note'), 'No loose notes yet')}`;
    case 'ideas':
      return `${ptHead(comp.icon, label)}
        <span class="pt-sum"><b class="pt-big">${d.waitingIdeas.length}</b><span class="pt-side"><b>waiting</b><span>${d.ideas.length} thoughts</span></span></span>
        ${ptLines(d.waitingIdeas.slice(0, 3).map((idea) => idea.text || 'Thought'), 'No thoughts yet')}`;
    case 'notes': {
      const text = d.notes[0] ? ptNoteSnippet(d.notes[0]) : '';
      return `${ptHead(comp.icon, label)}
        <span class="pt-note-box"><span class="pt-note-text">${text ? esc(text) : 'No note text yet. Open Notes and write your first line.'}</span><span class="pt-note-foot">open notes ${icon('right', 10)}</span></span>`;
    }
    case 'habits': {
      const heads = PT_DAY_LETTERS.map((l) => `<i>${l}</i>`).join('');
      const lines = [0, 1, 2].map((i) => {
        const h = d.habits[i];
        if (!h) return `<span class="pt-row pt-habit-row off"><span class="pt-hname">Habit ${i + 1}</span><span class="pt-dots">${'<i></i>'.repeat(7)}</span></span>`;
        const dots = d.week.map((k) => `<i${d.habitLog[k] && d.habitLog[k][h.id] ? ' class="on"' : ''}></i>`).join('');
        return `<span class="pt-row pt-habit-row"><span class="pt-hname">${esc(h.name || 'Habit')}</span><span class="pt-dots">${dots}</span></span>`;
      }).join('');
      return `${ptHead(comp.icon, label)}
        <span class="pt-sum"><b class="pt-big">${d.weekTicks}</b><span class="pt-side"><b>ticks</b><span>this week</span></span></span>
        <span class="pt-habit-head"><span class="pt-days">${heads}</span></span>
        <span class="pt-list">${lines}</span>`;
    }
    case 'week': {
      const days = d.week.map((k) => {
        const date = parseKey(k);
        const letter = date.toLocaleDateString('en-GB', { weekday: 'narrow' }).toLowerCase();
        return `<span class="pt-day${k === d.todayKey ? ' on' : ''}"><i>${letter}</i><b>${date.getDate()}</b></span>`;
      }).join('');
      return `${ptHead(comp.icon, label)}<span class="pt-week">${days}</span>`;
    }
    case 'calendar': {
      const keys = monthGrid(d.day.getFullYear(), d.day.getMonth());
      const prefix = d.todayKey.slice(0, 7);
      const rows = [];
      for (let i = 0; i < keys.length; i += 7) {
        rows.push(`<span class="pt-cal-row">${keys.slice(i, i + 7).map((k) => {
          const cls = k === d.todayKey ? 'on' : (k.slice(0, 7) === prefix ? '' : 'out');
          return `<b${cls ? ` class="${cls}"` : ''}>${parseKey(k).getDate()}</b>`;
        }).join('')}</span>`);
      }
      return `${ptHead(comp.icon, label)}
        <span class="pt-cal-top"><b>${esc(monthName(d.todayKey))}</b></span>
        <span class="pt-cal" aria-hidden="true"><span class="pt-cal-week">${PT_DAY_LETTERS.map((l) => `<i>${l}</i>`).join('')}</span>${rows.join('')}</span>`;
    }
    case 'map': {
      const groups = new Set(PAGE_REGISTRY.map((p) => p.group)).size;
      return `${ptHead(comp.icon, label)}
        <span class="pt-sum"><b class="pt-big">${d.pages}</b><span class="pt-side"><b>pages</b><span>${groups} groups</span></span></span>
        ${ptLines(PAGE_REGISTRY.slice(0, 3).map((p) => p.title), 'No pages yet')}`;
    }
    case 'clock': {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      return `${ptHead(comp.icon, label)}
        <span class="pt-sum"><b class="pt-big">${hh}:${mm}</b><span class="pt-side"><b>${esc(formatDayLong(d.todayKey).split(' ')[0])}</b><span>${d.day.getDate()} ${esc(monthName(d.todayKey).split(' ')[0].toLowerCase())}</span></span></span>
        ${ptLines([formatDayLong(d.todayKey)], '')}`;
    }
    case 'timer': {
      const focus = Number(d.state.timer && d.state.timer.focusMin) || 25;
      return `${ptHead(comp.icon, label)}
        <span class="pt-sum"><b class="pt-big">${focus}</b><span class="pt-side"><b>min focus</b><span>timer</span></span></span>
        ${ptLines(['Start the timer from the dashboard'], '')}`;
    }
    case 'pulse': {
      const subjects = Array.isArray(d.state.subjects) ? d.state.subjects : [];
      return `${ptHead(comp.icon, label)}
        <span class="pt-sum"><b class="pt-big">${subjects.length}</b><span class="pt-side"><b>subjects</b><span>this term</span></span></span>
        ${ptLines(subjects.slice(0, 3).map((s) => s.name || 'Subject'), 'No subjects yet')}`;
    }
    case 'cards':
      return `${ptHead(comp.icon, label)}
        <span class="pt-sum"><b class="pt-big">${d.deckDue}</b><span class="pt-side"><b>${d.deckDue === 1 ? 'card' : 'cards'} due</b><span>flashcards</span></span></span>
        ${ptLines(['Review due cards'], '')}`;
    case 'library':
      return `${ptHead(comp.icon, label)}
        <span class="pt-sum"><b class="pt-big">${d.lib.cards}</b><span class="pt-side"><b>cards</b><span>${d.lib.folders} folders</span></span></span>
        ${ptLines(['Open the Syncraft library'], '')}`;
    default:
      return `${ptHead(comp.icon, label)}
        <span class="pt-list" style="${boxStyle}"><span class="pt-row"><span class="pt-rtext">${esc(comp.title)}</span></span></span>
        <span class="pt-note-foot">open ${icon('right', 10)}</span>`;
  }
}

// Windows 10 Mobile style tile screen in the phone frame. Each tile has three
// actions: tap opens its page, long press configures the tile, and Expand
// opens the tile's widget in the focused view. The action bar under the tiles
// gives the same actions as buttons, so arrow keys and Select can do them all.
export function phoneTilesHtml(ctx, config) {
  const cfg = normalizePhoneTileConfig(config);
  const d = ptTileData(ctx);
  const tiles = cfg.tiles.map((tile) => {
    const comp = phoneTileComponent(tile.component) || phoneTileComponent('plan');
    const style = `grid-column:${tile.x} / span ${tile.w};grid-row:${tile.y} / span ${tile.h};--pt-tile:${phoneTileToneColor(tile.tone)}`;
    const cls = `pt-tile pt-tile-${tile.id} pt-kind-${comp.kind}${tile.w === 1 && tile.h === 1 ? ' pt-small' : ''}`;
    const tip = `${comp.title} · Tap: open page · Long press: configure · Expand: focused widget`;
    return `<button type="button" class="${cls}" style="${style}" data-tile-id="${esc(tile.id)}" data-nav="${esc(comp.page)}" data-comp="${esc(comp.id)}" data-comp-title="${esc(comp.title)}" data-gx="${tile.x}" data-gy="${tile.y}" data-gw="${tile.w}" data-gh="${tile.h}" title="${esc(tip)}" aria-label="Open ${esc(comp.title)}">${ptTileBody(tile, comp, d)}</button>`;
  }).join('');
  const current = cfg.tiles.find((t) => t.id === (ctx && ctx.ui && ctx.ui.phoneTile)) || cfg.tiles[0];
  const curComp = phoneTileComponent(current.component) || phoneTileComponent('plan');
  const actions = `<div class="pt-actions" data-pt-actions data-tile="${esc(current.id)}" role="group" aria-label="Tile actions">
        <div class="pt-actions-row">
          <button type="button" class="pt-act-btn" data-act="phone-tile-open" data-tile="${esc(current.id)}" title="Open the page for this tile">${icon('right', 11)} Open</button>
          <button type="button" class="pt-act-btn" data-act="phone-tile-config" data-tile="${esc(current.id)}" title="Configure this tile">${icon('edit', 11)} Configure</button>
          <button type="button" class="pt-act-btn" data-act="phone-tile-expand" data-tile="${esc(current.id)}" title="Open this tile's widget in a focused view">${icon('expand', 11)} Expand</button>
        </div>
        <span class="pt-actions-name" data-pt-actions-name>Tile: ${esc(current.label)} · ${esc(curComp.title)}</span>
      </div>`;
  const bar = cfg.header
    ? `<div class="mini-phone-bar pt-bar"><span>Dayplanner</span><small>${cfg.tiles.length} tiles · one screen</small></div>`
    : '';
  return `<div class="mini-phone pt-phone" aria-label="Phone-size mini map: Windows tiles">
      <div class="mini-phone-notch" aria-hidden="true"></div>
      <div class="mini-phone-screen pt-phone-screen">
        ${bar}
        <div class="pt-screen" role="group" aria-label="Windows tile layout, ${PHONE_TILE_GRID.cols} by ${PHONE_TILE_GRID.rows} grid">${tiles}</div>
        <div class="mini-phone-foot pt-foot">${actions}<span class="hint">Tap: open page · Long press: configure · Expand: widget view. Keys: arrows move, Select opens, hold Select configures.</span></div>
      </div>
    </div>`;
}

// Configure one phone tile: what it shows, its label on the tile and its
// colour. Opened by a long press, the Configure button or the C key.
export function phoneTileDialogHtml(ctx, tileId) {
  const cfg = normalizePhoneTileConfig(ctx && ctx.ui && ctx.ui.phoneTiles);
  const tile = cfg.tiles.find((t) => t.id === tileId) || cfg.tiles[0];
  const comp = phoneTileComponent(tile.component) || phoneTileComponent('plan');
  const page = PAGE_REGISTRY.find((p) => p.id === comp.page);
  const pageTitle = page ? page.title : comp.page;
  const expandText = comp.extra ? `Expand opens the ${pageTitle} page.` : `Expand opens the ${comp.title} widget in a focused view.`;
  return `<div class="dialog-inner pt-tile-dialog">
      <div class="dialog-head">
        <div><h3>Configure tile · ${esc(tile.id)}</h3><p>Pick what this tile shows, the label on the tile and its colour.</p></div>
        <button type="button" class="icon-btn" data-act="close-dialog" data-dialog="phone-tile-dialog" aria-label="Close">${icon('close', 16)}</button>
      </div>
      <div class="dialog-body">
        <form class="pt-tile-form" data-form="phone-tile-config">
          <input type="hidden" name="tile" value="${esc(tile.id)}" />
          <div class="field">
            <label for="pt-dlg-component">Shows</label>
            <select class="input" id="pt-dlg-component" name="component">${ptComponentOptions(tile.component)}</select>
            <span class="hint">Tap opens ${esc(pageTitle)}. ${esc(expandText)}</span>
          </div>
          <div class="field">
            <label for="pt-dlg-label">Label on the tile</label>
            <input class="input" id="pt-dlg-label" name="label" value="${esc(tile.label)}" maxlength="20" autocomplete="off" required />
          </div>
          <div class="field">
            <label for="pt-dlg-tone">Colour</label>
            <select class="input" id="pt-dlg-tone" name="tone">${ptToneOptions(tile.tone)}</select>
          </div>
          <div class="pt-tile-form-actions">
            <button type="submit" class="btn primary">${icon('check', 14)} Save tile</button>
            <button type="button" class="btn" data-act="close-dialog" data-dialog="phone-tile-dialog">Cancel</button>
          </div>
        </form>
      </div>
    </div>`;
}

function ptComponentOptions(selected) {
  const extra = PHONE_TILE_COMPONENTS.filter((c) => c.extra);
  const reg = PHONE_TILE_COMPONENTS.filter((c) => !c.extra);
  const opt = (c) => `<option value="${esc(c.id)}"${c.id === selected ? ' selected' : ''}>${esc(c.title)}</option>`;
  return `<optgroup label="Phone tile parts">${extra.map(opt).join('')}</optgroup><optgroup label="Dashboard tiles">${reg.map(opt).join('')}</optgroup>`;
}

function ptToneOptions(selected) {
  return PHONE_TILE_TONES.map((t) => `<option value="${esc(t.id)}"${t.id === selected ? ' selected' : ''}>${esc(t.label)}</option>`).join('');
}

// Configuration for the phone-size mini map: tile component, label and tone
// pickers plus the full JSON with the current layout and all components.
export function phoneTilesConfigHtml(ctx, config) {
  const cfg = normalizePhoneTileConfig(config);
  const layout = normalizeDashLayout(ctx.ui.dashLayout);
  const screens = miniMapModel(layout);
  const compCount = screens.reduce((n, s) => n + s.tiles.length, 0);
  const rows = cfg.tiles.map((tile) => `<div class="pt-config-row">
      <span class="pt-config-slot"><b>${esc(tile.id)}</b><small>${tile.w} × ${tile.h} · col ${tile.x}, row ${tile.y}</small></span>
      <select class="input small" name="component-${esc(tile.id)}" aria-label="Component for the ${esc(tile.id)} tile">${ptComponentOptions(tile.component)}</select>
      <input class="input small" name="label-${esc(tile.id)}" value="${esc(tile.label)}" maxlength="20" aria-label="Label for the ${esc(tile.id)} tile" autocomplete="off" />
      <select class="input small" name="tone-${esc(tile.id)}" aria-label="Colour for the ${esc(tile.id)} tile">${ptToneOptions(tile.tone)}</select>
    </div>`).join('');
  const json = phoneTilesConfigJson(cfg, layout);
  return `<form class="pt-config" data-form="phone-tiles-form">
      <div class="mini-card-head">
        <b>Phone tile configuration</b>
        <span class="hint">Current dashboard layout: ${screens.length} ${screens.length === 1 ? 'screen' : 'screens'} · ${compCount} ${compCount === 1 ? 'component' : 'components'}. Set the component, label and colour for each tile, or edit the JSON below.</span>
      </div>
      <div class="pt-config-rows">${rows}</div>
      <div class="pt-config-actions">
        <button type="submit" class="btn small primary">${icon('check', 13)} Apply tiles</button>
        <button type="button" class="btn small" data-act="phone-tiles-current" title="Fill the tiles from your current dashboard layout">${icon('glance', 13)} Use current layout</button>
        <button type="button" class="btn small" data-act="phone-tiles-copy" title="Copy this configuration with the current layout and all components as JSON">${icon('doc', 13)} Copy config JSON</button>
        <button type="button" class="btn small" data-act="phone-tiles-reset">${icon('reset', 13)} Reset</button>
      </div>
    </form>
    <details class="pt-json">
      <summary>Configuration JSON · current layout and all ${PHONE_TILE_COMPONENTS.length} components</summary>
      <p class="hint">This is the phone-size mini map configuration. Change <b>layout</b>, <b>header</b> or <b>tiles</b> and apply it. The <b>currentLayout</b> and <b>components</b> lists are read-only data for reference.</p>
      <textarea class="input pt-json-area" id="phone-tiles-json" rows="12" spellcheck="false" aria-label="Phone tile configuration JSON">${esc(json)}</textarea>
      <div class="pt-config-actions">
        <button type="button" class="btn small primary" data-act="phone-tiles-apply-json">${icon('check', 13)} Apply JSON</button>
      </div>
    </details>`;
}

export function viewMinimap(ctx) {
  const layout = normalizeDashLayout(ctx.ui.dashLayout);
  const screens = miniMapModel(layout);
  const phoneIndex = clamp(Number(ctx.ui.miniPhone) || 0, 0, screens.length - 1);
  const phoneCfg = normalizePhoneTileConfig(ctx.ui.phoneTiles);
  const startOn = loadStartOnMinimap();
  const mode = ctx.ui && ctx.ui.miniMode === 'map' ? 'map' : 'mini';
  if (mode === 'map') {
    return `<div class="page-head">
      <div class="page-head-main">
        <div class="eyebrow">Front end · Map</div>
        <h1 class="page-title">Map</h1>
        <p class="page-sub">Every dashboard screen sits side by side on one map. Tap a tiny tile to open its page.</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn small" data-act="front-end" data-front="mini-map">${icon('board', 13)} Mini Map</button>
        <button type="button" class="btn small" data-nav="templates">${icon('doc', 13)} Planner templates</button>
        <button type="button" class="btn small primary" data-act="front-end" data-front="glance">${icon('glance', 13)} Glance</button>
      </div>
    </div>
    <section class="card mini-card">
      <div class="mini-card-head">
        <b>${screens.length} ${screens.length === 1 ? 'screen' : 'screens'} on one page</b>
        <span class="hint">This is the Map front end. Each tiny block is one tile, placed where it sits on its screen. Tap a tiny tile to open its page.</span>
      </div>
      ${miniMapHtml(layout, { labels: true, allLabels: true })}
      <div class="mini-legend">
        <span class="mini-legend-item"><i class="mini-swatch"></i> Dashboard tile</span>
        <span class="mini-legend-item"><i class="mini-swatch is-launch"></i> Launch tile (opens a page)</span>
        <span class="mini-legend-item">${icon('glance', 12)} Tiles with no page of their own open the dashboard.</span>
      </div>
    </section>`;
  }
  return `<div class="page-head">
      <div class="page-head-main">
        <div class="eyebrow">Front end · Mini Map</div>
        <h1 class="page-title">Mini Map</h1>
        <p class="page-sub">The phone-size front end: live tiles fill one screen. Set the tiles below, or switch to Map to see every dashboard screen on one page.</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn small${startOn ? ' primary' : ''}" data-act="minimap-start-toggle" aria-pressed="${startOn}" title="Open the Mini Map first when the screen is ${PHONE_MAX_WIDTH}px wide or less and the address has no page">${icon(startOn ? 'check' : 'right', 13)} Start on phones: ${startOn ? 'On' : 'Off'}</button>
        <button type="button" class="btn small" data-act="front-end" data-front="map">${icon('expand', 13)} Map</button>
        <button type="button" class="btn small" data-nav="templates">${icon('doc', 13)} Planner templates</button>
        <button type="button" class="btn small primary" data-act="front-end" data-front="glance">${icon('glance', 13)} Glance</button>
      </div>
    </div>
    <section class="card mini-phone-card">
      <div class="mini-card-head">
        <b>Phone-size mini map</b>
        <span class="hint">${phoneCfg.layout === 'tiles' ? 'Windows 10 Mobile style live tiles fill one phone screen, built from your dashboard components. Tap a tile to open its page, set the tiles below, or switch to the tile map.' : 'The same map at phone width: one screen at a time with tiny labels. Use the dots to switch screens. Drag one tile onto another to change its order.'}</span>
      </div>
      <div class="pt-layout-switch" role="group" aria-label="Phone mini map layout">
        <button type="button" class="btn small${phoneCfg.layout === 'map' ? ' primary' : ''}" data-act="phone-tiles-layout" data-layout="map" aria-pressed="${phoneCfg.layout === 'map'}">${icon('board', 13)} Tile map</button>
        <button type="button" class="btn small${phoneCfg.layout === 'tiles' ? ' primary' : ''}" data-act="phone-tiles-layout" data-layout="tiles" aria-pressed="${phoneCfg.layout === 'tiles'}">${icon('glance', 13)} Windows tiles</button>
      </div>
      <div class="mini-phone-wrap">${phoneCfg.layout === 'tiles' ? phoneTilesHtml(ctx, phoneCfg) : phoneMapHtml(screens[phoneIndex], screens.length)}</div>
      ${phoneCfg.layout === 'tiles' ? phoneTilesConfigHtml(ctx, phoneCfg) : ''}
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
