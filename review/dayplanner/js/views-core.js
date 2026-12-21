// Shared view pieces for the Student planner mockup: navigation, topbar,
// rows, dialog bodies and global search. No state changes happen here.

import { icon } from './icons.js?v=20261221b';
import {
  esc, openTasks, dueCards as dueCardsOf, studyStreak, formatDayLong, formatDayMonth, formatTime,
  relativeDue, weekdayShort, parseKey, dateKey,
} from './logic.js?v=20261221b';
import { THEMES, themeDef, normalizeTheme } from './theme.js?v=20261221b';
import {
  FRONT_ENDS, FRONT_STYLES, frontEndDef, frontEndNext, frontEndForView, frontEndTheme, frontEndStyle,
  frontStyleDef, normalizeFrontEndState,
} from './front-ends.js?v=20261221b';
import { coverArtHtml, coverById } from './covers.js?v=20261221b';
import { normalizeNeeded, neededKindLabel } from './needed.js?v=20261221b';
import { libraryStructure } from './library.js?v=20261221b';
import { ideasForTask, taskForIdea } from './ideas.js?v=20261221b';
import { normalizePageOwners, ownerLabelFor, ownerLabelList } from './ownership.js?v=20261221b';
import {
  GUEST, actorChoices, actorLabel, canEditPage, canViewPage, currentActor, isGuest, pageAccessInfo,
} from './permissions.js?v=20261221b';
import {
  CAL_CAT_KEYS, CAL_CATS, calCatLabel, calCatStyle, taskCategory, eventCategory, calendarItems,
} from './calendar.js?v=20261221b';

import { PAGE_REGISTRY, PAGE_GROUP_ITEMS, pageGroupLabel, pageNavGroup } from './page-registry.js?v=20261221b';
import { stateRecords, RECORD_TYPE_LABELS, RECORD_EDIT_FIELDS, findRecord } from './record-model.js?v=20261221b';

// VIEW_META and NAV_GROUPS both come from js/page-registry.js.
export const VIEW_META = Object.fromEntries(PAGE_REGISTRY.map((p) => [p.id, { title: p.title, icon: p.icon, group: pageGroupLabel(p.group) }]));

export const NAV_ALL = 'all';
export const NAV_GROUPS = PAGE_GROUP_ITEMS.map((g) => ({ ...g, items: g.items.slice() }));

export function normalizeNavGroup(group) {
  return NAV_GROUPS.some((g) => g.id === group) ? group : NAV_ALL;
}

export function navGroupOf(view) {
  return pageNavGroup(view);
}

// The front end of the active page: Glance is the Dashboard, Mini Map and Map
// share the Mini map page, and every other page is Core.
export function activeFrontEnd(ui) {
  return frontEndForView(ui && ui.view, ui && ui.miniMode);
}

export function frontEndStateOf(ui) {
  return normalizeFrontEndState(ui && ui.frontEnds, normalizeTheme(ui && ui.theme));
}

export const PRIORITY_LABEL = { high: 'High', medium: 'Medium', low: 'Low' };
export const TYPE_LABEL = { assignment: 'Assignment', reading: 'Reading', revision: 'Revision', test: 'Test', lecture: 'Lecture', other: 'Task' };
export const ASSESS_TYPES = { assignment: 'Assignment', quiz: 'Quiz', test: 'Test', exam: 'Exam', project: 'Project', participation: 'Participation' };

export function pl(n, word) {
  return `${n} ${word}${Number(n) === 1 ? '' : 's'}`;
}

export function cut(text, n) {
  const s = String(text || '');
  return s.length > n ? `${s.slice(0, Math.max(1, n - 1))}…` : s;
}

export function subjectOf(state, id) {
  return (state.subjects || []).find((s) => s.id === id) || { id: id || 'other', name: 'General', code: '', color: '#8b8171' };
}

export function subjChip(state, id) {
  const s = subjectOf(state, id);
  return `<span class="subj"><span class="dot" style="--dot-color:${esc(s.color)}"></span>${esc(s.name)}</span>`;
}

export function optionsSubjects(state, selected) {
  const subjects = state.subjects || [];
  const known = subjects.some((s) => s.id === selected);
  const general = known ? '' : '<option value="" selected>General</option>';
  return `${general}${subjects
    .map((s) => `<option value="${esc(s.id)}"${s.id === selected ? ' selected' : ''}>${esc(s.name)}</option>`)
    .join('')}`;
}

export function optionsPriority(selected = 'medium') {
  return ['high', 'medium', 'low']
    .map((p) => `<option value="${p}"${p === selected ? ' selected' : ''}>${PRIORITY_LABEL[p]}</option>`)
    .join('');
}

export function optionsTaskType(selected = 'assignment') {
  return Object.entries(TYPE_LABEL)
    .map(([k, label]) => `<option value="${k}"${k === selected ? ' selected' : ''}>${label}</option>`)
    .join('');
}

export function optionsAssessType(selected = 'assignment') {
  return Object.entries(ASSESS_TYPES)
    .map(([k, label]) => `<option value="${k}"${k === selected ? ' selected' : ''}>${label}</option>`)
    .join('');
}

export function trailItem(h) {
  return `<div class="trail-item">
    <span class="trail-time">${esc(formatTime(h.at))}</span>
    <span class="trail-dot k-${esc(h.kind)}"></span>
    <span class="trail-text">${esc(h.text)}</span>
  </div>`;
}

export function optionsCalCats(selected = '', autoLabel = '') {
  return `${autoLabel ? `<option value="">${esc(autoLabel)}</option>` : ''}${CAL_CAT_KEYS.map((k) => `<option value="${k}"${k === selected ? ' selected' : ''}>${esc(CAL_CATS[k].label)}</option>`).join('')}`;
}

export function taskRow(task, ctx, opts = {}) {
  const { state, todayKey } = ctx;
  const subj = subjectOf(state, task.subject);
  const dueRel = task.due ? relativeDue(task.due, todayKey) : '';
  const overdue = !task.done && task.due && task.due < todayKey;
  const dueClass = task.done ? 'done' : overdue ? 'overdue' : task.due === todayKey ? 'today' : '';
  const flash = opts.flash === task.id ? ' flash' : '';
  const priority = task.priority || 'medium';
  const span = task.start && task.due && task.start < task.due;
  const rowCat = opts.rowCat ? ` cal-row-cat` : '';
  const rowStyle = opts.rowCat ? ` style="${calCatStyle(taskCategory(task))}"` : '';
  return `<div class="task-row${task.done ? ' done' : ''}${flash}${rowCat}"${rowStyle} id="task-${esc(task.id)}">
    <button type="button" class="task-check${task.done ? ' on' : ''}" data-act="toggle-task" data-id="${esc(task.id)}" aria-pressed="${Boolean(task.done)}" aria-label="${task.done ? 'Mark as not done' : 'Mark as done'}: ${esc(task.title)}">${icon('check', 12)}</button>
    <div class="task-main">
      <button type="button" class="task-title item-open-btn" data-act="item-open" data-id="task:${esc(task.id)}" title="Edit task">${esc(task.title)}</button>
      <div class="task-meta">
        <span class="subj"><span class="dot" style="--dot-color:${esc(subj.color)}"></span>${esc(subj.name)}</span>
        <span class="type-chip">${esc(TYPE_LABEL[task.type] || 'Task')}</span>
        ${opts.showCat ? `<span class="cat-chip" style="${calCatStyle(taskCategory(task))}">${esc(calCatLabel(taskCategory(task)))}</span>` : ''}
        ${task.due ? `<span class="due-chip ${dueClass}">${icon('clock', 12)} ${esc(dueRel)}${task.time && !task.done ? ` · ${esc(task.time)}` : ''}</span>` : ''}
        ${span ? `<span class="due-chip span-chip">${icon('calendar', 11)} ${esc(formatDayMonth(task.start))} → ${esc(formatDayMonth(task.due))}</span>` : ''}
        ${task.done && task.doneAt ? `<span class="due-chip done">${icon('check', 11)} ${esc(relativeDue(task.doneAt ? task.doneAt.slice(0, 10) : '', todayKey))}</span>` : ''}
        ${opts.noPriority ? '' : `<span class="prio ${esc(priority)}">${esc(PRIORITY_LABEL[priority] || 'Medium')}</span>`}
      </div>
    </div>
    ${opts.noDelete ? '' : `<button type="button" class="icon-btn tiny task-x" data-act="del-task" data-id="${esc(task.id)}" title="Delete task" aria-label="Delete task: ${esc(task.title)}">${icon('trash', 14)}</button>`}
  </div>`;
}

function taskLinkPanelHtml(state, taskId) {
  const linked = ideasForTask(state && state.ideas, taskId);
  const allIdeas = (Array.isArray(state && state.ideas) ? state.ideas : [])
    .filter((idea) => idea && typeof idea === 'object' && String(idea.text || '').trim());
  const candidates = allIdeas.filter((idea) => idea.taskId !== taskId);
  const rows = linked.map((idea) => `<div class="linked-row">
      <button type="button" class="linked-main" data-act="item-open-idea" data-id="${esc(idea.id)}">
        <b>${esc(cut(idea.text, 100))}</b>
        <small>${idea.next ? `Next: ${esc(cut(idea.next, 70))}` : idea.where ? esc(cut(idea.where, 70)) : 'Thought inbox'}</small>
      </button>
      <button type="button" class="icon-btn tiny" data-act="task-unlink-idea" data-task="${esc(taskId)}" data-idea="${esc(idea.id)}" title="Unlink thought" aria-label="Unlink thought from task">${icon('close', 12)}</button>
    </div>`).join('');
  return `<section class="linked-panel" aria-label="Linked thoughts">
    <div class="linked-head"><b>${icon('spark', 13)} Linked thoughts</b><span class="hint">${linked.length ? pl(linked.length, 'thought') : 'None yet'}</span></div>
    ${rows || '<p class="hint">No thoughts are linked to this task yet.</p>'}
    ${candidates.length ? `<form class="linked-form" data-form="task-link-idea">
      <input type="hidden" name="task" value="${esc(taskId)}" />
      <select class="input small" name="idea" aria-label="Thought to link">${candidates.map((idea) => `<option value="${esc(idea.id)}">${esc(cut(idea.text, 70))}${idea.taskId ? ' · linked elsewhere' : ''}</option>`).join('')}</select>
      <button type="submit" class="btn small primary">${icon('link', 11)} Link thought</button>
    </form>` : allIdeas.length ? '' : '<p class="hint">Add a thought in Thought inbox to link one here.</p>'}
  </section>`;
}

function recordLinksHtml(state, type, id) {
  if (type === 'task') {
    const linked = ideasForTask(state && state.ideas, id);
    if (!linked.length) return '';
    return `<div class="record-links"><span class="field-label">Linked thoughts</span>${linked.map((idea) => `<button type="button" class="record-link-row" data-act="record-open-related" data-type="idea" data-id="${esc(idea.id)}">${icon('spark', 12)}<span>${esc(cut(idea.text, 100))}</span>${icon('right', 12)}</button>`).join('')}</div>`;
  }
  if (type === 'idea') {
    const idea = (Array.isArray(state && state.ideas) ? state.ideas : []).find((item) => item && item.id === id);
    const task = taskForIdea(idea, state && state.tasks);
    if (!task) return '';
    return `<div class="record-links"><span class="field-label">Linked task</span><button type="button" class="record-link-row" data-act="record-open-related" data-type="task" data-id="${esc(task.id)}">${icon('tasks', 12)}<span>${esc(cut(task.title, 100))}${task.done ? ' · Done' : ''}</span>${icon('right', 12)}</button></div>`;
  }
  return '';
}

// The page tree in a page head: where you are, one level up and one page back.
// `group` is the parent crumb (for example Plan) and `opts.up` is the parent
// page it opens (for example the Planner index). Back returns to the page you
// came from; with no earlier page it goes up to the parent page.
export function pageTreeHtml(ui, group, page, opts = {}) {
  const upId = opts.up && VIEW_META[opts.up] ? opts.up : '';
  const up = upId ? VIEW_META[upId] : null;
  const trail = Array.isArray(ui && ui.pageTrail) ? ui.pageTrail : [];
  const prevId = trail.length ? trail[trail.length - 1] : '';
  const prev = prevId && prevId !== (ui && ui.view) && VIEW_META[prevId] ? VIEW_META[prevId] : null;
  const backTo = prev || up;
  const back = backTo
    ? `<button type="button" class="eyebrow-back" ${prev ? 'data-act="nav-back"' : `data-nav="${esc(upId)}"`} title="${prev ? `Back to the previous page: ${esc(backTo.title)}` : `Back to ${esc(backTo.title)}`}" aria-label="Back to ${esc(backTo.title)}">${icon('left', 11)} Back<span class="eyebrow-back-to"> to ${esc(backTo.title)}</span></button>`
    : '';
  const crumb = up
    ? `<button type="button" class="eyebrow-crumb" data-nav="${esc(upId)}" title="Go up to ${esc(up.title)} (${esc(group)} section)">${esc(group)}</button>`
    : `<span class="eyebrow-crumb">${esc(group)}</span>`;
  return `<nav class="eyebrow page-tree" aria-label="Page path">${back}${back ? '<span class="eyebrow-sep" aria-hidden="true">|</span>' : ''}${crumb}<span class="eyebrow-sep" aria-hidden="true">›</span><span class="eyebrow-now" aria-current="page">${esc(page)}</span></nav>`;
}

/* ------------------------------------------------------------- chrome */

export function sidebarHtml(ctx) {
  const { state, ui, todayKey } = ctx;
  const dueTaskCount = openTasks(state.tasks).filter((t) => t.due && t.due <= todayKey).length;
  const dueCardCount = (state.decks || []).reduce((n, d) => n + dueCardsOf(d.cards, todayKey).length, 0);
  const badges = {
    tasks: dueTaskCount ? { n: dueTaskCount, cls: 'hot' } : null,
    flashcards: dueCardCount ? { n: dueCardCount, cls: 'warm' } : null,
  };
  const navGroup = normalizeNavGroup(ui.navGroup);
  const owners = normalizePageOwners(state.pageOwners);
  const ownerChoices = ownerLabelList(owners);
  const ownerView = ownerChoices.some((o) => o.label === ui.ownerView) ? ui.ownerView : 'all';
  const actor = currentActor(ui);
  const visibleGroups = NAV_GROUPS
    .map((g) => ({ ...g, items: g.items.filter((id) => (ownerView === 'all' || ownerLabelFor(owners, id) === ownerView) && canViewPage(state, ui, id)) }))
    .filter((g) => g.items.length);
  const switcher = `<div class="nav-switch" role="group" aria-label="Sidebar sections">
      <button type="button" class="nav-switch-btn${navGroup === NAV_ALL ? ' on' : ''}" data-act="nav-group" data-group="${NAV_ALL}" aria-pressed="${navGroup === NAV_ALL}" title="Keep every section open">${icon('menu', 13)}<span>All</span></button>
      <span class="nav-switch-hint">${navGroup === NAV_ALL ? 'All sections stay open' : 'One section open'}</span>
    </div>
    <label class="owner-view-box"><span class="field-label">${icon('teacher', 11)} Show pages for</span>
      <select class="input small owner-view-select" data-owner-view aria-label="Show pages for owner">
        <option value="all"${ownerView === 'all' ? ' selected' : ''}>All owners</option>
        ${ownerChoices.map((o) => `<option value="${esc(o.label)}"${ownerView === o.label ? ' selected' : ''}>${esc(o.label)} (${o.count})</option>`).join('')}
      </select>
    </label>
    <label class="owner-view-box"><span class="field-label">${icon(isGuest(ui) ? 'eye' : 'lock', 11)} View as</span>
      <select class="input small owner-view-select" data-actor-select aria-label="View planner as owner or guest">
        ${actorChoices(state).map((value) => `<option value="${esc(value)}"${value === actor ? ' selected' : ''}>${esc(actorLabel(value))}</option>`).join('')}
      </select>
    </label>`;
  const groups = visibleGroups.map((g) => {
    const open = navGroup === NAV_ALL || navGroup === g.id;
    const activeHere = ui.view && g.items.includes(ui.view);
    const items = g.items.map((id) => {
      const meta = VIEW_META[id];
      const b = badges[id];
      const active = ui.view === id && !(id === 'minimap' && ui.miniMode === 'map');
      const owner = ownerLabelFor(owners, id);
      return `<button type="button" class="nav-item${active ? ' active' : ''}" data-nav="${id}"${active ? ' aria-current="page"' : ''} title="${esc(meta.title)} · Owner: ${esc(owner)}">
          ${icon(meta.icon, 17)}<span>${esc(meta.title)}</span>${b ? `<span class="nav-badge ${b.cls}">${b.n}</span>` : ''}
        </button>`;
    }).join('');
    return `<div class="nav-group ${open ? 'open' : 'closed'}${activeHere ? ' has-active' : ''}" data-nav-section="${g.id}">
      <button type="button" class="nav-label" data-act="nav-group" data-group="${g.id}" aria-expanded="${open}" aria-controls="nav-items-${g.id}" title="${open ? `${esc(g.label)} is open` : `Open only ${esc(g.label)}`}">
        <span>${esc(g.label)}</span>${icon('down', 12)}<small>${g.items.length}</small>
      </button>
      <div class="nav-items" id="nav-items-${g.id}"${open ? '' : ' hidden'}>${items}</div>
    </div>`;
  }).join('');
  const emptyOwnerView = visibleGroups.length ? '' : `<p class="hint owner-view-empty">No pages use the owner “${esc(ownerView)}”. Pick All owners to see every page.</p>`;
  return `<div class="brand">
      <div class="brand-text">
        <div class="brand-name">Dayplanner</div>
        <span class="brand-sub">Notes, to-dos and thoughts</span>
      </div>
      <span class="mock-pill" title="This is a mockup. Data stays in this browser.">Mock</span>
    </div>
    ${frontEndNavHtml(ui)}
    ${switcher}
    ${emptyOwnerView}
    ${groups}
    <div class="side-foot">
      <div class="side-tip">${icon('spark', 15)}<div><b>Your day planner.</b> Keep notes, to-dos and thoughts in one place. Add a thought with where, how and why.</div></div>
      <a class="reset-btn syncraft-link" href="https://xoxide101.github.io/syncraft/" target="_blank" rel="noopener" title="Open the Syncraft app in a new tab">${icon('external', 14)}<span>Open Syncraft app</span>${icon('right', 13)}</a>
      <button type="button" class="reset-btn" data-act="reset-demo">${icon('reset', 14)}<span>Reset demo data</span>${icon('right', 13)}</button>
    </div>`;
}

// Sidebar block: the four front ends in order, Mini Map, Map, Glance, Core.
// Each button shows the theme colour of that front end.
function frontEndNavHtml(ui) {
  const fe = frontEndStateOf(ui);
  const active = activeFrontEnd(ui);
  const items = FRONT_ENDS.map((f) => {
    const on = f.id === active;
    const theme = themeDef(frontEndTheme(fe, f.id));
    const style = frontStyleDef(frontEndStyle(fe, f.id));
    const dot = theme.swatches[3] || theme.swatches[0];
    return `<button type="button" class="fe-nav-btn${on ? ' on' : ''}" data-act="front-end" data-front="${esc(f.id)}" aria-pressed="${on ? 'true' : 'false'}" title="${esc(f.name)}: ${esc(f.hint)} · Theme: ${esc(theme.name)} · Style: ${esc(style.name)}">
        ${icon(f.icon, 14)}<span>${esc(f.name)}</span><i class="fe-dot" style="background:${esc(dot)}" aria-hidden="true"></i>
      </button>`;
  }).join('');
  return `<div class="fe-nav" role="group" aria-label="Front ends">
      <div class="fe-nav-head"><span>Front ends</span><small>${esc(frontEndDef(active).name)} now</small></div>
      <div class="fe-nav-grid">${items}</div>
    </div>`;
}

// One toggle in the top bar: shows the active front end and the next one.
export function dayViewToggleHtml(arg = {}) {
  const ui = typeof arg === 'string' ? { view: arg } : (arg || {});
  const now = frontEndDef(activeFrontEnd(ui));
  const next = frontEndDef(frontEndNext(now.id));
  return `<button type="button" class="tb-if-toggle tb-view-toggle" data-act="view-format-toggle" data-next="${esc(next.id)}" aria-label="Front end: ${esc(now.name)}. Switch to ${esc(next.name)}." title="Front end now: ${esc(now.name)}. Click to open ${esc(next.name)}."><span class="tb-if-icon" aria-hidden="true">⇄</span><span class="tb-if-text"><b>${esc(now.name)}</b><span class="tb-if-next">Next: ${esc(next.name)}</span></span></button>`;
}

// Direct front end switch for the top bar, in order: Mini Map, Map, Glance, Core.
export function frontEndBarHtml(arg = {}) {
  const ui = typeof arg === 'string' ? { view: arg } : (arg || {});
  const active = activeFrontEnd(ui);
  const items = FRONT_ENDS.map((f) => {
    const on = f.id === active;
    return `<button type="button" class="fe-bar-btn${on ? ' on' : ''}" data-act="front-end" data-front="${esc(f.id)}" aria-pressed="${on ? 'true' : 'false'}" title="${esc(f.name)}: ${esc(f.hint)}">${icon(f.icon, 13)}<span>${esc(f.name)}</span></button>`;
  }).join('');
  return `<div class="fe-bar" role="group" aria-label="Front ends">${items}</div>`;
}

// The one switch for moving between sections. It sits in the top bar corner
// and always shows the name of the front end you are in. A click opens the
// list: Mini Map, Map, Glance and Core.
export function frontEndSwitchHtml(arg = {}) {
  const ui = typeof arg === 'string' ? { view: arg } : (arg && arg.ui ? arg.ui : (arg || {}));
  const state = arg && arg.state ? arg.state : null;
  const active = activeFrontEnd(ui);
  const now = frontEndDef(active);
  const open = Boolean(ui.frontMenu);
  const items = FRONT_ENDS.map((f) => {
    const on = f.id === active;
    return `<button type="button" role="menuitemradio" aria-checked="${on ? 'true' : 'false'}" class="fe-sw-item${on ? ' on' : ''}" data-act="front-pick" data-front="${esc(f.id)}" title="${esc(f.hint)}">${icon(f.icon, 14)}<span class="fe-sw-text"><b>${esc(f.name)}</b><small>${esc(f.hint)}</small></span>${on ? '<i class="fe-sw-check" aria-hidden="true">✓</i>' : ''}</button>`;
  }).join('');
  // Every page, in the same groups the sidebar uses, so the corner switch
  // moves to any section in one click.
  const pageGroups = NAV_GROUPS.map((g) => {
    const pages = g.items
      .filter((id) => !state || canViewPage(state, ui, id))
      .map((id) => {
        const meta = VIEW_META[id] || { title: id, icon: 'doc' };
        const on = ui.view === id;
        return `<button type="button" role="menuitemradio" aria-checked="${on ? 'true' : 'false'}" class="fe-sw-item fe-sw-page${on ? ' on' : ''}" data-act="front-go" data-view="${esc(id)}" title="${esc(meta.title)}">${icon(meta.icon, 14)}<span class="fe-sw-text"><b>${esc(meta.title)}</b></span>${on ? '<i class="fe-sw-check" aria-hidden="true">✓</i>' : ''}</button>`;
      }).join('');
    if (!pages) return '';
    return `<div class="fe-sw-group" role="group" aria-label="${esc(g.label)}"><div class="fe-sw-head" role="presentation">${esc(g.label)}</div>${pages}</div>`;
  }).join('');
  return `<div class="fe-sw${open ? ' open' : ''}" role="group" aria-label="Sections">
      <button type="button" class="fe-sw-btn" id="fe-sw-btn" data-act="front-toggle" aria-haspopup="menu" aria-expanded="${open ? 'true' : 'false'}" aria-controls="fe-sw-menu" title="Section: ${esc(now.name)}. Click to change.">${icon(now.icon, 14)}<span class="fe-sw-name">${esc(now.name)}</span><i class="fe-sw-caret" aria-hidden="true">▾</i></button>
      <div class="fe-sw-menu" id="fe-sw-menu" role="menu" aria-label="Sections"${open ? '' : ' hidden'}><div class="fe-sw-group" role="group" aria-label="Front ends"><div class="fe-sw-head" role="presentation">Front ends</div>${items}</div>${pageGroups}</div>
    </div>`;
}

export function topbarHtml(ctx) {
  const { state, ui, todayKey } = ctx;
  const meta = VIEW_META[ui.view] || VIEW_META.today;
  const titleText = ui.view === 'minimap' ? (ui.miniMode === 'map' ? 'Map' : 'Mini Map') : meta.title;
  const owner = ownerLabelFor(state.pageOwners, ui.view);
  const access = pageAccessInfo(state, ui, ui.view);
  const accessChip = isGuest(ui)
    ? `<span class="tb-actor-chip ro" title="Guest view is read-only">${icon('eye', 11)} Guest · read-only</span>`
    : access.canEdit
      ? (access.actor !== 'Me' ? `<span class="tb-actor-chip" title="Viewing as another owner">${icon('teacher', 11)} ${esc(access.actor)}</span>` : '')
      : `<span class="tb-actor-chip ro" title="${esc(access.label)}">${icon('lock', 11)} Read-only</span>`;
  const streak = studyStreak(state.sessions, todayKey);
  const onDash = ui.view === 'today';
  const cardsDueTotal = (state.decks || []).reduce((n, deck) => n + dueCardsOf(deck.cards, todayKey).length, 0);
  const cover = coverById(state.profile && state.profile.cover);
  const dashActions = onDash ? `<div class="page-actions tb-dash-actions">
      ${cardsDueTotal ? `<button type="button" class="btn small" data-act="review-due" title="Review ${cardsDueTotal} due cards">${icon('cards', 13)} <span class="tb-act-label">Review ${cardsDueTotal} due</span></button>` : ''}
      <button type="button" class="ag-cover-btn tb-cover-btn" data-nav="covers" title="Change planner cover: ${esc(cover.name)}"><span class="ag-cover-swatch" aria-hidden="true">${coverArtHtml(cover.id)}</span><span class="ag-cover-label tb-cover-label">${esc(cover.name)}</span></button>
      <button type="button" class="btn small" data-act="open-history" title="Full history">${icon('clock', 13)} <span class="tb-act-label">Full history</span></button>
    </div>` : '';
  return `${frontEndSwitchHtml({ state, ui })}
    ${onDash ? '' : `<button type="button" class="tb-home-btn" data-nav="today" title="Go to Dashboard">${icon('glance', 14)} <span>Dashboard</span></button><span class="tb-home-sep" aria-hidden="true">/</span>`}
    <div class="tb-title-wrap">
      <span class="tb-title">${esc(titleText)}</span>
      <span class="tb-owner" title="Page owner label">${icon('teacher', 11)} ${esc(owner)}</span>
      ${accessChip}
      <span class="tb-crumb">${esc(meta.group)} · ${esc(formatDayLong(todayKey))}</span>
    </div>
    <div class="tb-right">
      <button type="button" class="tb-search" data-act="open-search" aria-label="Search everything">
        ${icon('search', 15)}<span class="tb-search-text">Search everything…</span><kbd>Ctrl K</kbd>
      </button>
      ${dashActions}
      <span class="tb-date">${esc(formatDayMonth(todayKey))}</span>
      <span class="streak-chip" title="Focus streak">${icon('flame', 15)}<span class="week-badge-text">${streak} day${streak === 1 ? '' : 's'}</span></span>
      <button type="button" class="icon-btn theme-top" data-act="open-theme" aria-label="Change theme" title="Theme: ${esc(themeDef(ui.theme).name)}">${icon('palette', 16)}</button>
      ${dayViewToggleHtml(ui)}
      <button type="button" class="btn primary capture-top" data-act="open-capture" data-type="task" aria-label="Add a thought">${icon('plus', 15)}<span class="tb-capture-text">Add a thought</span></button>
    </div>`;
}

/* ------------------------------------------------------------ dialogs */

const CAPTURE_HINT = {
  task: 'A thought to act on. It lands on today’s plan, the calendar and your history with a created time.',
  note: 'A thought to keep. It waits in Notes, tagged and searchable, with created and modified times.',
  card: 'A thought to learn. It joins a deck and returns on the SM-2 schedule.',
  log: 'Time you focused or worked. It counts toward today’s focus, goals and streak.',
  board: 'A thought for a shared room whiteboard. It goes to Thought inbox and appears on that board as a sticky note.',
};

const CAPTURE_TABS = [
  ['task', 'Task', 'tasks', 'tone-green'],
  ['note', 'Note', 'notes', 'tone-yellow'],
  ['card', 'Flashcard', 'cards', 'tone-violet'],
  ['log', 'Focus log', 'timer', 'tone-blue'],
  ['board', 'Whiteboard', 'board', 'tone-pink'],
];

export function captureDialogHtml(ctx) {
  const { state, ui, todayKey } = ctx;
  const type = ui.captureType || 'task';
  const defaultSubject = (state.subjects[0] && state.subjects[0].id) || '';
  const more = (inner) => `<details class="cap-more"><summary>More options</summary><div class="cap-more-grid">${inner}</div></details>`;
  let fields = '';
  if (type === 'note') {
    fields = `<div class="field full"><label for="cap-title">Title</label><input class="input" id="cap-title" name="title" placeholder="e.g. Osmosis in one minute" maxlength="120" required></div>
      <div class="field full"><label for="cap-body">Note</label><textarea class="input" id="cap-body" name="body" rows="4" placeholder="Write what you want to remember. Keep it short." required></textarea></div>
      ${more(`<div class="field"><label for="cap-subject">Subject</label><select class="input" id="cap-subject" name="subject">${optionsSubjects(state, defaultSubject)}</select></div>
        <div class="field"><label for="cap-tags">Tags (comma separated)</label><input class="input" id="cap-tags" name="tags" placeholder="e.g. unit 2, revision"></div>`)}`;
  } else if (type === 'card') {
    const decks = state.decks || [];
    const deckField = decks.length
      ? `<select class="input" id="cap-deck" name="deck" required>${decks.map((d) => `<option value="${esc(d.id)}">${esc(d.name)}</option>`).join('')}</select>`
      : '<select class="input" id="cap-deck" name="deck" disabled><option value="">No decks yet</option></select>';
    fields = `<div class="field full"><label for="cap-deck">Deck</label>${deckField}${decks.length ? '' : '<span class="hint">Make a deck in Flashcards first.</span>'}</div>
      <div class="field full"><label for="cap-front">Front (question)</label><input class="input" id="cap-front" name="front" placeholder="e.g. What happens during anaphase?" maxlength="200" required></div>
      <div class="field full"><label for="cap-back">Back (answer)</label><textarea class="input" id="cap-back" name="back" rows="3" placeholder="The answer, in your own words" required></textarea></div>
      ${more(`<div class="field full"><label for="cap-tags">Tags (comma separated)</label><input class="input" id="cap-tags" name="tags" placeholder="e.g. mitosis, unit 2"></div>`)}`;
  } else if (type === 'board') {
    const rooms = state.rooms || [];
    const roomField = rooms.length
      ? `<select class="input" id="cap-board-room" name="board" required>${rooms.map((r) => `<option value="${esc(r.id)}">${esc(r.name)} · ${(r.board || []).length} notes</option>`).join('')}</select>`
      : '<select class="input" id="cap-board-room" disabled><option value="">No shared rooms yet</option></select><span class="hint">Create a shared room in Shared rooms first.</span>';
    fields = `<div class="field full"><label for="cap-board-room">Whiteboard</label>${roomField}</div>
      <div class="field full"><label for="cap-board-text">Thought for the whiteboard</label><input class="input" id="cap-board-text" name="text" placeholder="e.g. Ask about the titration results" maxlength="120" required></div>`;
  } else if (type === 'log') {
    fields = `<div class="field"><label for="cap-subject">Subject</label><select class="input" id="cap-subject" name="subject">${optionsSubjects(state, defaultSubject)}</select></div>
      <div class="field"><label for="cap-minutes">Minutes</label><input class="input" id="cap-minutes" name="minutes" type="number" min="1" max="600" step="1" value="25" required></div>
      ${more(`<div class="field full"><label for="cap-note">What did you work on? (optional)</label><input class="input" id="cap-note" name="note" placeholder="e.g. Reading and practice questions" maxlength="120"></div>`)}`;
  } else {
    fields = `<div class="field full"><label for="cap-title">Task</label><input class="input" id="cap-title" name="title" placeholder="What needs doing?" maxlength="160" required></div>
      ${more(`<div class="field"><label for="cap-subject">Subject</label><select class="input" id="cap-subject" name="subject">${optionsSubjects(state, defaultSubject)}</select></div>
        <div class="field"><label for="cap-priority">Priority</label><select class="input" id="cap-priority" name="priority">${optionsPriority('medium')}</select></div>
        <div class="field"><label for="cap-due">Due date</label><input class="input" id="cap-due" name="due" type="date" value="${esc(todayKey)}"></div>
        <div class="field"><label for="cap-type">Type</label><select class="input" id="cap-type" name="type">${optionsTaskType('assignment')}</select></div>
        <div class="field full"><label for="cap-cat">Calendar class</label><select class="input" id="cap-cat" name="cat">${optionsCalCats('', 'Auto from type')}</select></div>`)}`;
  }
  const submitLabel = type === 'log' ? 'Save focus log' : type === 'card' ? 'Add flashcard' : type === 'note' ? 'Save note' : type === 'board' ? 'Place on whiteboard' : 'Add task';
  const submitDisabled = type === 'board' && !(state.rooms || []).length;
  return `<div class="dialog-inner">
    <div class="dialog-head">
      <div><h3>Add a thought</h3><p>${esc(CAPTURE_HINT[type] || CAPTURE_HINT.task)}</p></div>
      <button type="button" class="icon-btn" data-act="close-dialog" data-dialog="capture-dialog" aria-label="Close">${icon('close', 16)}</button>
    </div>
    <div class="dialog-body">
      <div class="cap-tabs" role="tablist" aria-label="What should this thought become?">
        ${CAPTURE_TABS.map(([key, label, ic, tone]) => `<button type="button" class="cap-tab${key === type ? ' on' : ''}" data-act="capture-tab" data-type="${key}" role="tab" aria-selected="${key === type}"><span class="ico-wrap ${tone}">${icon(ic, 15)}</span>${esc(label)}</button>`).join('')}
      </div>
      <form class="form-grid" data-form="capture">
        <input type="hidden" name="kind" value="${esc(type)}" />
        ${fields}
        <div class="form-foot full">
          <button type="button" class="btn" data-act="close-dialog" data-dialog="capture-dialog">Cancel</button>
          <button type="submit" class="btn primary"${submitDisabled ? ' disabled' : ''}>${esc(submitLabel)}</button>
        </div>
      </form>
    </div>
  </div>`;
}

export function quickCaptureDialogHtml(ctx) {
  const type = ctx.ui.quickType === 'todo' ? 'todo' : 'scrap';
  return `<div class="dialog-inner quick-dialog">
    <div class="dialog-head">
      <div>
        <div class="eyebrow">Quick capture · Alt Q</div>
        <h3>Quick capture</h3>
        <p>Type it now. Sort it later. It saves to the Syncraft Inbox.</p>
      </div>
      <button type="button" class="icon-btn" data-act="close-dialog" data-dialog="quick-dialog" aria-label="Close">${icon('close', 16)}</button>
    </div>
    <div class="dialog-body">
      <form class="quick-capture-form" data-form="quick-capture">
        <input class="input quick-capture-input" name="text" placeholder="Type a scrap or a to-do…" aria-label="Quick capture text" maxlength="160" required autocomplete="off" />
        <div class="quick-capture-row">
          <label><span>Save as</span>
            <select class="input small" name="type" aria-label="Scrap or to-do">
              <option value="scrap"${type === 'scrap' ? ' selected' : ''}>Scrap</option>
              <option value="todo"${type === 'todo' ? ' selected' : ''}>To-do</option>
            </select>
          </label>
          <label><span>Due (to-do)</span>
            <input class="input small" type="date" name="due" aria-label="Due date for a to-do" />
          </label>
          <button type="submit" class="btn primary">${icon('plus', 13)} Save</button>
        </div>
        <span class="hint quick-shortcut-hint">Alt+Q on any page · Esc closes this box.</span>
      </form>
    </div>
  </div>`;
}

function optionsReminders(selected = '') {
  const base = ['10 min before', '15 min before', '30 min before', '1 hour before'];
  const list = selected && !base.includes(selected) ? [selected, ...base] : base;
  return `<option value="">None</option>${list.map((r) => `<option value="${esc(r)}"${r === selected ? ' selected' : ''}>${esc(r)}</option>`).join('')}`;
}

// One shared detail sheet for tasks, events and loose items. Pass no itemId to
// show the quick add form for an empty calendar slot.
export function itemDialogHtml(ctx, itemId, opts = {}) {
  const { state, todayKey } = ctx;
  if (!itemId) {
    const day = /^\d{4}-\d{2}-\d{2}$/.test(opts.day || '') ? opts.day : todayKey;
    const hourRaw = Number(opts.hour);
    const hour = Number.isFinite(hourRaw) ? Math.min(23, Math.max(0, Math.round(hourRaw))) : 9;
    const start = `${String(hour).padStart(2, '0')}:00`;
    const end = hour >= 23 ? '23:59' : `${String(hour + 1).padStart(2, '0')}:00`;
    const subject = (state.subjects[0] && state.subjects[0].id) || '';
    return `<div class="dialog-inner">
      <div class="dialog-head">
        <div><h3>Add to calendar</h3><p>${esc(formatDayLong(day))} · ${esc(start)}–${esc(end)}</p></div>
        <button type="button" class="icon-btn" data-act="close-dialog" data-dialog="item-dialog" aria-label="Close">${icon('close', 16)}</button>
      </div>
      <div class="dialog-body">
        <form class="form-grid item-form" data-form="planner-add">
          <label class="field"><span class="field-label">Type</span><select class="input" name="kind" aria-label="Event or task"><option value="event">Event</option><option value="task">Task</option></select></label>
          <label class="field"><span class="field-label">Calendar class</span><select class="input" name="cat" aria-label="Calendar class">${optionsCalCats('', 'Auto (lecture / deadline)')}</select></label>
          <label class="field full"><span class="field-label">Title</span><input class="input" name="title" placeholder="e.g. Study block, quiz, team meeting…" aria-label="Title" autocomplete="off" required maxlength="120" /></label>
          <label class="field"><span class="field-label">Date</span><input class="input" type="date" name="date" value="${esc(day)}" aria-label="Date" required /></label>
          <label class="field"><span class="field-label">End date (optional span)</span><input class="input" type="date" name="endDate" aria-label="End date for multi-day span" /></label>
          <label class="field"><span class="field-label">Start time</span><input class="input" type="time" name="start" value="${esc(start)}" aria-label="Start time" /></label>
          <label class="field"><span class="field-label">End time</span><input class="input" type="time" name="end" value="${esc(end)}" aria-label="End time" /></label>
          <label class="field"><span class="field-label">Priority</span><select class="input" name="priority" aria-label="Priority">${optionsPriority('medium')}</select></label>
          <label class="field"><span class="field-label">Subject / area</span><select class="input" name="subject" aria-label="Subject">${optionsSubjects(state, subject)}</select></label>
          <label class="field"><span class="field-label">Location (optional)</span><input class="input" name="location" placeholder="Room, library, online…" aria-label="Location" maxlength="80" autocomplete="off" /></label>
          <label class="field"><span class="field-label">Reminder</span><select class="input" name="reminder" aria-label="Reminder">${optionsReminders('')}</select></label>
          <label class="field full"><span class="field-label">Notes (optional)</span><textarea class="input" name="notes" rows="2" maxlength="300" placeholder="Details, links or things to bring…" aria-label="Notes"></textarea></label>
          <div class="form-foot full">
            <button type="button" class="btn" data-act="close-dialog" data-dialog="item-dialog">Cancel</button>
            <button type="submit" class="btn primary">Add to calendar</button>
          </div>
        </form>
      </div>
    </div>`;
  }
  const calItem = calendarItems(state).find((it) => it.id === itemId);
  if (!calItem) return '';
  const raw = calItem.item || {};
  const heading = calItem.refType === 'task' ? 'Edit task' : calItem.refType === 'event' ? 'Edit event' : 'Edit library card';
  const sub = calItem.refType === 'loose'
    ? 'Library card from Syncraft. Change its title or the day it sits on.'
    : `${calCatLabel(calItem.cat)}${calItem.time ? ` · ${calItem.time}` : ''}`;
  const closeBtn = `<button type="button" class="icon-btn" data-act="close-dialog" data-dialog="item-dialog" aria-label="Close">${icon('close', 16)}</button>`;
  const foot = (extra = '') => `<div class="form-foot full">${extra}<button type="button" class="btn" data-act="close-dialog" data-dialog="item-dialog">Cancel</button><button type="submit" class="btn primary">Save changes</button></div>`;
  let form = '';
  if (calItem.refType === 'task') {
    const due = /^\d{4}-\d{2}-\d{2}$/.test(raw.due || '') ? raw.due : calItem.start;
    const spanStart = raw.start && raw.due && raw.start <= raw.due ? raw.start : '';
    const subject = (state.subjects || []).some((s) => s.id === raw.subject) ? raw.subject : '';
    form = `<form class="form-grid item-form" data-form="item-edit">
      <input type="hidden" name="kind" value="task" /><input type="hidden" name="id" value="${esc(raw.id || '')}" />
      <label class="field full"><span class="field-label">Title</span><input class="input" name="title" value="${esc(raw.title || '')}" required maxlength="160" autocomplete="off" /></label>
      <label class="field"><span class="field-label">Due date</span><input class="input" type="date" name="date" value="${esc(due)}" required /></label>
      <label class="field"><span class="field-label">Start date (optional span)</span><input class="input" type="date" name="startDate" value="${esc(spanStart)}" /></label>
      <label class="field"><span class="field-label">Start time</span><input class="input" type="time" name="time" value="${esc(raw.time || '')}" /></label>
      <label class="field"><span class="field-label">End time (optional)</span><input class="input" type="time" name="end" value="${esc(raw.end || '')}" /></label>
      <label class="field"><span class="field-label">Calendar class</span><select class="input" name="cat">${optionsCalCats(raw.cat || '', 'Auto from type')}</select></label>
      <label class="field"><span class="field-label">Priority</span><select class="input" name="priority">${optionsPriority(raw.priority || 'medium')}</select></label>
      <label class="field"><span class="field-label">Subject</span><select class="input" name="subject">${optionsSubjects(state, subject)}</select></label>
      <label class="check-line full"><input type="checkbox" name="done" value="1"${raw.done ? ' checked' : ''} /> Done</label>
      <label class="field full"><span class="field-label">Notes (optional)</span><textarea class="input" name="notes" rows="2" maxlength="300">${esc(raw.notes || '')}</textarea></label>
      ${foot()}
    </form>`;
  } else if (calItem.refType === 'event') {
    const subject = (state.subjects || []).some((s) => s.id === raw.subject) ? raw.subject : '';
    form = `<form class="form-grid item-form" data-form="item-edit">
      <input type="hidden" name="kind" value="event" /><input type="hidden" name="id" value="${esc(raw.id || '')}" />
      <label class="field full"><span class="field-label">Title</span><input class="input" name="title" value="${esc(raw.title || '')}" required maxlength="160" autocomplete="off" /></label>
      <label class="field"><span class="field-label">Date</span><input class="input" type="date" name="date" value="${esc(raw.date || calItem.start)}" required /></label>
      <label class="field"><span class="field-label">End date (optional span)</span><input class="input" type="date" name="endDate" value="${esc(raw.endDate || '')}" /></label>
      <label class="field"><span class="field-label">Start time</span><input class="input" type="time" name="start" value="${esc(raw.start || '')}" /></label>
      <label class="field"><span class="field-label">End time</span><input class="input" type="time" name="end" value="${esc(raw.end || '')}" /></label>
      <label class="field"><span class="field-label">Calendar class</span><select class="input" name="cat">${optionsCalCats(raw.cat || '', 'Auto (lecture)')}</select></label>
      <label class="field"><span class="field-label">Priority</span><select class="input" name="priority">${optionsPriority(raw.priority || 'medium')}</select></label>
      <label class="field"><span class="field-label">Subject</span><select class="input" name="subject">${optionsSubjects(state, subject)}</select></label>
      <label class="field"><span class="field-label">Location (optional)</span><input class="input" name="location" value="${esc(raw.location || '')}" maxlength="80" autocomplete="off" /></label>
      <label class="field"><span class="field-label">Reminder</span><select class="input" name="reminder">${optionsReminders(raw.reminder || '')}</select></label>
      <label class="field full"><span class="field-label">Notes (optional)</span><textarea class="input" name="notes" rows="2" maxlength="300">${esc(raw.notes || '')}</textarea></label>
      ${foot()}
    </form>`;
  } else {
    const created = raw.createdAt ? new Date(raw.createdAt) : null;
    const createdDay = created && Number.isFinite(created.getTime()) ? dateKey(created) : todayKey;
    form = `<form class="form-grid item-form" data-form="item-edit">
      <input type="hidden" name="kind" value="loose" /><input type="hidden" name="id" value="${esc(raw.id || '')}" />
      <label class="field full"><span class="field-label">Title</span><input class="input" name="title" value="${esc(raw.title || '')}" required maxlength="160" autocomplete="off" /></label>
      <label class="field"><span class="field-label">Day on the calendar</span><input class="input" type="date" name="date" value="${esc(createdDay)}" required /></label>
      <p class="hint full">Other details, to-dos and tags stay in the Syncraft library.</p>
      ${foot(`<button type="button" class="btn" data-act="item-open-library" data-id="${esc(itemId)}">Open in library</button>`)}
    </form>`;
  }
  const storage = calItem.refType === 'task'
    ? { kind: 'task', place: 'Tasks', path: 'state.tasks', view: 'Tasks' }
    : calItem.refType === 'event'
      ? { kind: 'event', place: 'Calendar · Planner events', path: 'state.planner.events', view: 'Calendar' }
      : { kind: 'loose', place: 'Syncraft library · Card', path: 'state.syncraft', view: 'Syncraft library' };
  const linkedPanel = calItem.refType === 'task' ? taskLinkPanelHtml(state, raw.id || '') : '';
  return `<div class="dialog-inner">
    <div class="dialog-head">
      <div><h3>${esc(heading)}</h3><p>${esc(sub)}</p></div>
      ${closeBtn}
    </div>
    <div class="dialog-body">
      <div class="obj-storage">
        <div class="obj-storage-main">
          <span class="field-label">Main storage</span>
          <b>${esc(storage.place)}</b>
          <code>${esc(storage.path)} · ${esc(raw.id || '')}</code>
        </div>
        <button type="button" class="btn small" data-act="item-open-storage" data-object="${storage.kind}" data-id="${esc(raw.id || '')}">Open in ${esc(storage.view)} ${icon('right', 12)}</button>
      </div>
      ${linkedPanel}
      ${form}
    </div>
  </div>`;
}

export function themeDialogHtml(ctx) {
  const ui = (ctx && ctx.ui) || {};
  const fe = frontEndStateOf(ui);
  const active = activeFrontEnd(ui);
  const activeDef = frontEndDef(active);
  const current = frontEndTheme(fe, active);
  const style = frontEndStyle(fe, active);
  const cards = THEMES.map((theme) => {
    const on = theme.id === current;
    return `<button type="button" class="theme-card${on ? ' on' : ''}" data-act="theme-set" data-theme="${esc(theme.id)}" aria-pressed="${on ? 'true' : 'false'}">
      <span class="theme-swatches" aria-hidden="true">${theme.swatches.map((colour) => `<i style="background:${esc(colour)}"></i>`).join('')}</span>
      <b>${esc(theme.name)}</b>
      <span class="hint">${esc(theme.hint)}</span>
      <span class="theme-check">${on ? '✓ In use' : 'Use theme'}</span>
    </button>`;
  }).join('');
  const picks = FRONT_ENDS.map((f) => {
    const on = f.id === active;
    const t = themeDef(frontEndTheme(fe, f.id));
    const s = frontStyleDef(frontEndStyle(fe, f.id));
    return `<button type="button" class="fe-pick${on ? ' on' : ''}" data-act="front-end" data-front="${esc(f.id)}" aria-pressed="${on ? 'true' : 'false'}" title="${esc(f.name)}: ${esc(f.hint)}">
        <span class="fe-pick-top">${icon(f.icon, 13)}<b>${esc(f.name)}</b></span>
        <span class="theme-swatches" aria-hidden="true">${t.swatches.map((colour) => `<i style="background:${esc(colour)}"></i>`).join('')}</span>
        <small>${esc(t.name)} · ${esc(s.name)}</small>
      </button>`;
  }).join('');
  const styles = FRONT_STYLES.map((s) => {
    const on = s.id === style;
    return `<button type="button" class="fe-style${on ? ' on' : ''}" data-act="front-style" data-style="${esc(s.id)}" aria-pressed="${on ? 'true' : 'false'}" title="${esc(s.hint)}">
        <b>${esc(s.name)}</b><small>${esc(s.hint)}</small><span class="theme-check">${on ? '✓ In use' : 'Use style'}</span>
      </button>`;
  }).join('');
  return `<div class="dialog-inner">
    <div class="dialog-head">
      <div><h3>Themes &amp; styles</h3><p>Pick a theme and a style. Each front end can match the others or use its own.</p></div>
      <button type="button" class="icon-btn" data-act="close-dialog" data-dialog="theme-dialog" aria-label="Close">${icon('close', 16)}</button>
    </div>
    <div class="dialog-body">
      <div class="fe-dialog-head">
        <span class="field-label">Front end</span>
        <label class="fe-match"><input type="checkbox" data-change="front-match"${fe.match ? ' checked' : ''} /><span><b>Match all front ends</b><small>${fe.match ? 'All four use the same theme and style.' : 'Each front end keeps its own theme and style.'}</small></span></label>
      </div>
      <div class="fe-dialog-pick" role="group" aria-label="Front ends">${picks}</div>
      <p class="hint fe-dialog-now">Setting theme and style for <b>${esc(activeDef.name)}</b>${fe.match ? ' (all front ends match)' : ''}.</p>
      <h4 class="fe-dialog-title">Theme</h4>
      <div class="theme-grid">${cards}</div>
      <h4 class="fe-dialog-title">Style</h4>
      <div class="fe-style-row">${styles}</div>
      <p class="hint">Light and dark use neutral tones. Grey Slate and Night Slate cut bright contrast. Blue Sapphire and Ruby Red Dark use deep colour for long sessions.</p>
    </div>
  </div>`;
}

export function historyDialogHtml(ctx) {
  const { state } = ctx;
  const sorted = [...(state.history || [])].sort((a, b) => String(b.at).localeCompare(String(a.at)));
  const months = new Map();
  for (const h of sorted) {
    const d = new Date(h.at);
    if (!Number.isFinite(d.getTime())) continue;
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const dayKey = `${key}-${String(d.getDate()).padStart(2, '0')}`;
    if (!months.has(key)) months.set(key, { label: `${new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' }).format(d)}`, days: new Map() });
    const m = months.get(key);
    if (!m.days.has(dayKey)) m.days.set(dayKey, []);
    m.days.get(dayKey).push(h);
  }
  let body = '';
  if (!sorted.length) body = '<div class="empty">No history yet. Complete a task or run a focus session.</div>';
  for (const m of months.values()) {
    body += `<div class="hist-month">${esc(m.label)}</div>`;
    for (const [dayKey, items] of m.days) {
      body += `<div class="hist-day">${esc(formatDayLong(dayKey))}</div><div class="trail">${items.map(trailItem).join('')}</div>`;
    }
  }
  return `<div class="dialog-inner">
    <div class="dialog-head">
      <div><h3>Full history</h3><p>Each thought, addition, completed task, note, card review and focus session, newest first.</p></div>
      <button type="button" class="icon-btn" data-act="close-dialog" data-dialog="history-dialog" aria-label="Close">${icon('close', 16)}</button>
    </div>
    <div class="dialog-body">${body}</div>
  </div>`;
}

/* -------------------------------------------------------------- search */

export function searchDialogHtml() {
  return `<div class="dialog-inner">
    <div class="search-input-row">
      ${icon('search', 16)}
      <input id="search-input" type="search" placeholder="Search records, tasks, notes, cards, library items…" autocomplete="off" spellcheck="false" aria-label="Search everything" />
      <button type="button" class="icon-btn tiny" data-act="close-dialog" data-dialog="search-dialog" aria-label="Close search">${icon('close', 15)}</button>
    </div>
    <div class="search-results" id="search-results"></div>
  </div>`;
}

export const RECORD_ICONS = {
  task: 'tasks', note: 'notes', event: 'calendar', tracker: 'heart', gym: 'flame', idea: 'spark', needed: 'check',
  card: 'cards', video: 'video', module: 'grades', goal: 'target', deadline: 'flag',
  book: 'book', bucket: 'star', bill: 'doc', grocery: 'tasks', project: 'flag', meeting: 'chat', habit: 'flame', subject: 'book', libcard: 'book',
};
export const RECORD_TONES = {
  note: 'yellow', event: 'teal', tracker: 'green', gym: 'orange', idea: 'violet', needed: 'yellow', card: 'violet',
  video: 'pink', module: 'blue', goal: 'green', deadline: 'red', book: 'yellow', bucket: 'violet',
  bill: 'red', grocery: 'green', project: 'blue', meeting: 'teal', habit: 'orange', subject: 'blue', libcard: 'yellow',
};

// One line under a record title, shared by global search and the Records page.
export function recordSubtitle(state, r, todayKey) {
  const label = RECORD_TYPE_LABELS[r.type] || 'Record';
  if (r.type === 'task') return `${subjectOf(state, r.subject).name} · ${r.done ? 'Done' : (r.date ? relativeDue(r.date, todayKey) : 'No date')}`;
  if (r.type === 'event') return `${label} · ${r.date || 'No date'}${r.time ? ` ${r.time}` : ''}${r.meta.location ? ` · ${r.meta.location}` : ''}`;
  if (r.type === 'tracker') return `${label} · ${r.date || 'No date'}`;
  if (r.type === 'gym') return `${label} · ${r.meta.typeLabel || 'Workout'}${r.meta.minutes ? ` · ${r.meta.minutes} min` : ''} · ${r.meta.intensityLabel || 'Moderate'}`;
  if (r.type === 'note') return `${label} · ${subjectOf(state, r.subject).name} · ${r.tags.join(', ') || (r.meta.pin ? 'Pinned' : 'note')}`;
  if (r.type === 'idea') return `${label} · ${r.meta.where || 'Thought inbox'}${r.meta.next ? ` · Next: ${cut(r.meta.next, 40)}` : ''}`;
  if (r.type === 'needed') return `${label} · ${r.meta.categoryName || 'Needed'} · ${r.meta.kindLabel || ''}${r.done ? ' · Done' : ''}`;
  if (r.type === 'card') return `${label} · ${r.meta.deckName || 'Deck'}${r.tags.length ? ` · ${r.tags.join(', ')}` : ''}`;
  if (r.type === 'video') return `${label} · ${r.meta.channel || 'No channel'}${r.meta.playlist ? ` · ${r.meta.playlist}` : ''}${r.meta.watched ? ' · Watched' : ''}`;
  if (r.type === 'module') return `${label} · ${r.meta.code || 'no code'}`;
  if (r.type === 'goal') return `${label} · ${r.meta.area || 'Life'}${r.date ? ` · due ${r.date}` : ''}`;
  if (r.type === 'deadline') return `${label} · ${r.date || 'No date'}${r.done ? ' · Done' : ''}`;
  if (r.type === 'book') return `${label} · ${r.meta.author || 'Unknown author'} · ${r.meta.statusLabel || 'To read'}${r.meta.rating ? ` · ${r.meta.rating}/5` : ''}`;
  if (r.type === 'bucket') return `${label} · ${r.meta.category || 'Life'}${r.done ? ' · Done' : ''}`;
  if (r.type === 'bill') return `${label} · £${Number(r.meta.amount || 0).toFixed(2)} · due day ${r.meta.dueDay || 1}${r.done ? ' · Paid' : ''}`;
  if (r.type === 'grocery') return `${label} · ${r.meta.qty || 'No qty'} · ${r.done ? 'Bought' : 'To buy'}`;
  if (r.type === 'project') return `${label} · ${r.meta.status || 'Planning'}${r.date ? ` · due ${r.date}` : ''} · ${r.meta.tasksDone || 0}/${r.meta.tasksTotal || 0} tasks`;
  if (r.type === 'meeting') return `${label} · ${r.date || 'No date'}${r.time ? ` ${r.time}` : ''} · ${r.meta.openActions || 0} open actions`;
  if (r.type === 'habit') return `${label} · ${r.meta.category || 'Health'}${r.meta.target ? ` · ${r.meta.target}` : ''}${r.done ? ' · Done today' : ''}`;
  if (r.type === 'subject') return `${label} · ${r.meta.code || 'no code'}`;
  if (r.type === 'libcard') return `${label} · ${r.meta.path || 'Inbox'}${r.meta.resting ? ' · Resting' : ''}`;
  return `${label} · ${r.date || 'No date'}`;
}

// One shared edit sheet from search and the Records page: change title, date or
// done state, then jump to the record's home page.
export function recordEditDialogHtml(ctx, type, id) {
  const rec = findRecord(stateRecords(ctx.state, ctx.todayKey), type, id);
  if (!rec) return '';
  const fields = RECORD_EDIT_FIELDS[rec.type] || {};
  const label = RECORD_TYPE_LABELS[rec.type] || 'Record';
  const inputs = [];
  if (fields.title) {
    inputs.push(`<label class="field full"><span class="field-label">Title</span><input class="input" id="record-edit-title" name="title" value="${esc(rec.title)}" required maxlength="160" autocomplete="off" /></label>`);
  }
  if (fields.date) {
    inputs.push(`<label class="field"><span class="field-label">${esc(fields.date)}</span><input class="input" type="date" name="date" value="${esc(rec.date)}" required /></label>`);
  }
  if (fields.done) {
    inputs.push(`<label class="check-line full"><input type="checkbox" name="done" value="1"${rec.done ? ' checked' : ''} /> ${esc(fields.done)}</label>`);
  }
  const canSave = inputs.length > 0;
  const homeLabel = rec.home && rec.home.label ? rec.home.label : 'home page';
  const related = recordLinksHtml(ctx.state, rec.type, rec.id);
  return `<div class="dialog-inner">
    <div class="dialog-head">
      <div><h3>Edit ${esc(label.toLowerCase())}</h3><p>Home: ${esc(homeLabel)} · changes save before the page jumps</p></div>
      <button type="button" class="icon-btn" data-act="close-dialog" data-dialog="record-edit-dialog" aria-label="Close">${icon('close', 16)}</button>
    </div>
    <div class="dialog-body">
      ${rec.body ? `<p class="hint record-edit-preview">${esc(cut(rec.body, 200))}</p>` : ''}
      ${related}
      <form class="form-grid item-form" data-form="record-edit">
        <input type="hidden" name="type" value="${esc(rec.type)}" />
        <input type="hidden" name="id" value="${esc(rec.id)}" />
        ${inputs.join('')}
        ${canSave ? '' : `<p class="hint full">This entry has no title, date or done state to change here. Open its home page to edit details.</p>`}
        <div class="form-foot full">
          <button type="button" class="btn${canSave ? '' : ' primary'}" data-act="record-home" data-type="${esc(rec.type)}" data-id="${esc(rec.id)}">Open ${esc(homeLabel)}</button>
          <button type="button" class="btn" data-act="close-dialog" data-dialog="record-edit-dialog">Cancel</button>
          ${canSave ? `<button type="submit" class="btn primary">Save &amp; open ${esc(homeLabel)}</button>` : ''}
        </div>
      </form>
    </div>
  </div>`;
}

export function searchEverything(state, rawQuery, todayKey) {
  const q = String(rawQuery || '').trim().toLowerCase();
  if (!q) return [];
  const hit = (...vals) => vals.join(' ').toLowerCase().includes(q);
  const groups = [];
  const push = (label, items) => { if (items.length) groups.push({ label, items }); };

  push('Sections', Object.entries(VIEW_META)
    .filter(([, m]) => hit(m.title, m.group))
    .map(([id, m]) => ({ type: 'view', id, title: m.title, sub: `Section · ${m.group}`, icon: m.icon, tone: 'neutral' })));

  // Records: every kind shares one shape and opens one edit sheet.
  push('Records', stateRecords(state, todayKey)
    .filter((r) => {
      const metaText = Object.values(r.meta && typeof r.meta === 'object' ? r.meta : {})
        .filter((v) => typeof v === 'string' || typeof v === 'number').join(' ');
      return hit(
        r.title, r.body, r.subject ? subjectOf(state, r.subject).name : '', r.tags.join(' '), metaText,
        r.type === 'task' ? (TYPE_LABEL[r.meta.kind] || '') : '',
      );
    })
    .slice(0, 24)
    .map((r) => {
      const tone = r.type === 'task'
        ? (r.meta.priority === 'high' ? 'red' : r.meta.priority === 'low' ? 'green' : 'yellow')
        : (RECORD_TONES[r.type] || 'yellow');
      return {
        type: r.type, id: r.id, day: r.date, title: r.title, sub: recordSubtitle(state, r, todayKey),
        icon: RECORD_ICONS[r.type] || 'doc', tone,
      };
    }));

  // Syncraft library: shelves, binders, folders, boards and cards, so the same
  // search finds planner records and library items from any page.
  const lib = state && state.syncraft && typeof state.syncraft === 'object' ? state.syncraft : null;
  if (lib) {
    const libItems = [];
    const node = (object, id, title, sub, iconName, tone = 'blue') => ({ type: 'library', object, id, title, sub, icon: iconName, tone });
    const structure = libraryStructure(lib);
    const pushBinder = (binder, shelfName) => {
      if (hit(binder.name, shelfName || '')) {
        libItems.push(node('binder', binder.id, binder.name, `Library binder${shelfName ? ` · Shelf ${shelfName}` : ' · No shelf'}`, 'book'));
      }
      for (const folder of binder.folders) {
        if (hit(folder.name, binder.name, shelfName || '')) {
          libItems.push(node('folder', folder.id, folder.name, `Library folder · ${binder.name}`, 'book'));
        }
        for (const board of folder.boards) {
          if (hit(board.name, binder.name, folder.name, shelfName || '')) {
            libItems.push(node('board', board.id, board.name, `Library board · ${binder.name} / ${folder.name}`, 'board'));
          }
        }
      }
    };
    for (const shelf of structure.shelves) {
      if (hit(shelf.name, shelf.note || '')) {
        libItems.push(node('shelf', shelf.id, shelf.name, `Library shelf · ${pl(shelf.counts.binders, 'binder')} · ${pl(shelf.counts.boards, 'board')}`, 'book'));
      }
      for (const binder of shelf.binders) pushBinder(binder, shelf.name);
    }
    for (const binder of structure.looseBinders) pushBinder(binder, '');
    push('Syncraft library', libItems.slice(0, 24));
  }

  return groups;
}

export function searchResultsHtml(ctx, query) {
  const q = String(query || '').trim();
  if (!q) {
    return `<div class="empty">Type to search records (tasks, notes, events, tracker entries, books, bills, projects, habits, subjects), Syncraft library items and more.<br><span class="hint">Try “cell”, “quiz” or “cork”.</span></div>`;
  }
  const groups = searchEverything(ctx.state, q, ctx.todayKey);
  if (!groups.length) return `<div class="empty">Nothing matches “${esc(q)}”.</div>`;
  return groups.map((g) => `<div class="sr-group">${esc(g.label)}</div>${g.items.map((it) => `<button type="button" class="sr-item" data-act="search-go" data-type="${esc(it.type)}" data-id="${esc(it.id)}"${it.object ? ` data-object="${esc(it.object)}"` : ''}${it.day ? ` data-day="${esc(it.day)}"` : ''} title="${it.type === 'view' ? 'Open section' : it.type === 'library' ? 'Open in the Syncraft library' : 'Edit, then open its home page'}">
      <span class="ico-wrap tone-${esc(it.tone)}">${icon(it.icon, 16)}</span>
      <span><div class="sr-title">${esc(it.title)}</div><div class="sr-sub">${esc(it.sub)}</div></span>
    </button>`).join('')}`).join('');
}

// Read-only banner shown above a page when the current actor cannot edit it.
export function accessBannerHtml(ctx) {
  const { state, ui } = ctx;
  const info = pageAccessInfo(state, ui, ui.view);
  if (info.canEdit) return '';
  if (isGuest(ui)) {
    return `<div class="access-banner guest" role="status">${icon('eye', 15)}<span><b>Read-only guest view.</b> You can look around, search and print. Changes are off.</span><button type="button" class="btn small" data-act="guest-exit">Exit guest view</button></div>`;
  }
  const switchBtn = info.owner && info.owner !== 'Me'
    ? `<button type="button" class="btn small" data-act="actor-set" data-actor="${esc(info.owner)}">View as ${esc(info.owner)}</button>`
    : '';
  return `<div class="access-banner" role="status">${icon('lock', 15)}<span><b>Read-only view.</b> This page is owned by <b>${esc(info.owner)}</b>. You are viewing as ${esc(info.actor === 'Me' ? 'Me' : info.actor)}.</span>${switchBtn}</div>`;
}

export function privatePageHtml(ctx) {
  const { state, ui } = ctx;
  const owner = ownerLabelFor(state.pageOwners, ui.view);
  return `<section class="card private-page">
      <div class="page-head-main"><div class="eyebrow">Private page</div><h1 class="page-title">${icon('lock', 20)} This page is private</h1>
      <p class="page-sub">It is owned by ${esc(owner)} and hidden from guests. Exit guest view or ask the owner to share it.</p></div>
      <div class="owner-actions"><button type="button" class="btn primary" data-act="guest-exit">${icon('check', 14)} Exit guest view</button><button type="button" class="btn" data-nav="today">Dashboard</button></div>
    </section>`;
}

// Small date helpers the views use for calendar headers.
export function dayNum(key) {
  return parseKey(key).getDate();
}

export function weekdayName(key) {
  return weekdayShort(key);
}
