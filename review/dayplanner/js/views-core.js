// Shared view pieces for the Student planner mockup: navigation, topbar,
// rows, dialog bodies and global search. No state changes happen here.

import { icon } from './icons.js?v=20261217zc';
import {
  esc, openTasks, dueCards as dueCardsOf, studyStreak, formatDayLong, formatDayMonth, formatTime,
  relativeDue, weekdayShort, parseKey, dateKey,
} from './logic.js?v=20261217zc';
import { THEMES, themeDef, normalizeTheme } from './theme.js?v=20261217zc';
import { coverArtHtml, coverById } from './covers.js?v=20261217zc';
import { normalizeNeeded, neededKindLabel } from './needed.js?v=20261217zc';
import {
  CAL_CAT_KEYS, CAL_CATS, calCatLabel, calCatStyle, taskCategory, eventCategory, calendarItems,
} from './calendar.js?v=20261217zc';

export const VIEW_META = {
  today: { title: 'Dashboard', icon: 'glance', group: 'Plan' },
  minimap: { title: 'Mini map', icon: 'board', group: 'Plan' },
  daily: { title: 'Daily page', icon: 'sun', group: 'Plan' },
  weekly: { title: 'Weekly page', icon: 'calendar', group: 'Plan' },
  calendar: { title: 'Calendar', icon: 'calendar', group: 'Plan' },
  tasks: { title: 'Tasks', icon: 'tasks', group: 'Plan' },
  track: { title: 'Task tracker', icon: 'board', group: 'Plan' },
  timer: { title: 'Focus timer', icon: 'timer', group: 'Study' },
  progress: { title: 'Progress', icon: 'progress', group: 'Study' },
  flashcards: { title: 'Flashcards', icon: 'cards', group: 'Study' },
  notes: { title: 'Notes', icon: 'notes', group: 'Know' },
  library: { title: 'Syncraft library', icon: 'book', group: 'Plan' },
  grades: { title: 'Grade calculator', icon: 'grades', group: 'Know' },
  videos: { title: 'Video learning', icon: 'video', group: 'Know' },
  ai: { title: 'AI helper', icon: 'ai', group: 'Connect' },
  rooms: { title: 'Shared rooms', icon: 'rooms', group: 'Connect' },
  index: { title: 'Planner index', icon: 'doc', group: 'Plan' },
  templates: { title: 'Planner templates', icon: 'doc', group: 'Pages' },
  monthplanner: { title: 'Monthly planner', icon: 'calendar', group: 'Pages' },
  budget: { title: 'Budget planner', icon: 'calculator', group: 'Pages' },
  monthreview: { title: 'Monthly review', icon: 'star', group: 'Pages' },
  quarterly: { title: 'Quarterly overview', icon: 'progress', group: 'Pages' },
  year: { title: 'Year overview', icon: 'calendar', group: 'Pages' },
  notetemplates: { title: 'Notes templates', icon: 'notes', group: 'Pages' },
  custompages: { title: 'Custom pages', icon: 'edit', group: 'Pages' },
  healthtrackers: { title: 'Health trackers', icon: 'heart', group: 'Pages' },
  yearlygoals: { title: 'Yearly goals', icon: 'target', group: 'Pages' },
  yearlyreview: { title: 'Yearly review', icon: 'star', group: 'Pages' },
  letter: { title: 'Letter to myself', icon: 'mail', group: 'Pages' },
  readinglist: { title: 'Reading list', icon: 'book', group: 'Lifestyle' },
  bucketlist: { title: 'Bucket list', icon: 'star', group: 'Lifestyle' },
  birthdays: { title: 'Birthdays & dates', icon: 'calendar', group: 'Lifestyle' },
  selfcare: { title: 'Self-care', icon: 'heart', group: 'Lifestyle' },
  cleaning: { title: 'Cleaning planner', icon: 'spark', group: 'Lifestyle' },
  grocery: { title: 'Grocery list', icon: 'tasks', group: 'Lifestyle' },
  bills: { title: 'Bill tracker', icon: 'doc', group: 'Lifestyle' },
  workday: { title: 'Workday planner', icon: 'sun', group: 'Workday' },
  matrix: { title: 'Priority matrix', icon: 'glance', group: 'Workday' },
  slots: { title: '15-min schedule', icon: 'clock', group: 'Workday' },
  meetings: { title: 'Meeting notes', icon: 'chat', group: 'Workday' },
  projects: { title: 'Project planner', icon: 'flag', group: 'Workday' },
  breakdown: { title: 'Task breakdown', icon: 'tasks', group: 'Workday' },
  deadlines: { title: 'Deadline tracker', icon: 'calendar', group: 'Workday' },
  weeklyreview: { title: 'Weekly review', icon: 'star', group: 'Workday' },
  productivity: { title: 'Productivity', icon: 'target', group: 'More' },
  health: { title: 'Health & fitness', icon: 'heart', group: 'More' },
  covers: { title: 'Covers', icon: 'book', group: 'More' },
  life: { title: 'Life planner', icon: 'star', group: 'Life' },
  habits: { title: 'Habit tracker', icon: 'flame', group: 'Life' },
  backup: { title: 'Settings & backup', icon: 'download', group: 'Life' },
};

export const NAV_ALL = 'all';
export const NAV_GROUPS = [
  { id: 'plan', label: 'Plan', items: ['today', 'minimap', 'index', 'daily', 'weekly', 'calendar', 'tasks', 'track'] },
  { id: 'pages', label: 'Pages', items: ['monthplanner', 'budget', 'monthreview', 'quarterly', 'year', 'yearlygoals', 'yearlyreview', 'letter', 'notetemplates', 'custompages', 'healthtrackers', 'templates'] },
  { id: 'lifestyle', label: 'Lifestyle', items: ['readinglist', 'bucketlist', 'birthdays', 'selfcare', 'cleaning', 'grocery', 'bills'] },
  { id: 'workday', label: 'Workday', items: ['workday', 'matrix', 'slots', 'meetings', 'projects', 'breakdown', 'deadlines', 'weeklyreview'] },
  { id: 'learn', label: 'Learn', items: ['timer', 'progress', 'flashcards'] },
  { id: 'know', label: 'Know', items: ['notes', 'grades', 'videos'] },
  { id: 'connect', label: 'Connect', items: ['ai', 'rooms'] },
  { id: 'life', label: 'Life', items: ['life', 'habits', 'backup'] },
  { id: 'more', label: 'More', items: ['productivity', 'health', 'covers'] },
];

export function normalizeNavGroup(group) {
  return NAV_GROUPS.some((g) => g.id === group) ? group : NAV_ALL;
}

export function navGroupOf(view) {
  const g = NAV_GROUPS.find((x) => x.items.includes(view));
  return g ? g.id : NAV_ALL;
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
  const switcher = `<div class="nav-switch" role="group" aria-label="Sidebar sections">
      <button type="button" class="nav-switch-btn${navGroup === NAV_ALL ? ' on' : ''}" data-act="nav-group" data-group="${NAV_ALL}" aria-pressed="${navGroup === NAV_ALL}" title="Keep every section open">${icon('menu', 13)}<span>All</span></button>
      <span class="nav-switch-hint">${navGroup === NAV_ALL ? 'All sections stay open' : 'One section open'}</span>
    </div>`;
  const groups = NAV_GROUPS.map((g) => {
    const open = navGroup === NAV_ALL || navGroup === g.id;
    const activeHere = ui.view && g.items.includes(ui.view);
    const items = g.items.map((id) => {
      const meta = VIEW_META[id];
      const b = badges[id];
      const active = ui.view === id;
      return `<button type="button" class="nav-item${active ? ' active' : ''}" data-nav="${id}"${active ? ' aria-current="page"' : ''}>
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
  return `<div class="brand">
      <div class="brand-text">
        <div class="brand-name">Dayplanner</div>
        <span class="brand-sub">Notes, to-dos and thoughts</span>
      </div>
      <span class="mock-pill" title="This is a mockup. Data stays in this browser.">Mock</span>
    </div>
    ${switcher}
    ${groups}
    <div class="side-foot">
      <div class="side-tip">${icon('spark', 15)}<div><b>Your day planner.</b> Keep notes, to-dos and thoughts in one place. Add a thought with where, how and why.</div></div>
      <button type="button" class="reset-btn" data-act="reset-demo">${icon('reset', 14)}<span>Reset demo data</span>${icon('right', 13)}</button>
    </div>`;
}

export function topbarHtml(ctx) {
  const { state, ui, todayKey } = ctx;
  const meta = VIEW_META[ui.view] || VIEW_META.today;
  const streak = studyStreak(state.sessions, todayKey);
  const onDash = ui.view === 'today';
  const cardsDueTotal = (state.decks || []).reduce((n, deck) => n + dueCardsOf(deck.cards, todayKey).length, 0);
  const cover = coverById(state.profile && state.profile.cover);
  const dashActions = onDash ? `<div class="page-actions tb-dash-actions">
      ${cardsDueTotal ? `<button type="button" class="btn small" data-act="review-due" title="Review ${cardsDueTotal} due cards">${icon('cards', 13)} <span class="tb-act-label">Review ${cardsDueTotal} due</span></button>` : ''}
      <button type="button" class="ag-cover-btn tb-cover-btn" data-nav="covers" title="Change planner cover: ${esc(cover.name)}"><span class="ag-cover-swatch" aria-hidden="true">${coverArtHtml(cover.id)}</span><span class="ag-cover-label tb-cover-label">${esc(cover.name)}</span></button>
      <button type="button" class="btn small" data-act="open-history" title="Full history">${icon('clock', 13)} <span class="tb-act-label">Full history</span></button>
    </div>` : '';
  return `${onDash ? '' : `<button type="button" class="tb-home-btn" data-nav="today" title="Go to Dashboard">${icon('glance', 14)} <span>Dashboard</span></button><span class="tb-home-sep" aria-hidden="true">/</span>`}
    <div class="tb-title-wrap">
      <span class="tb-title">${esc(meta.title)}</span>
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
  const heading = calItem.refType === 'task' ? 'Edit task' : calItem.refType === 'event' ? 'Edit event' : 'Edit loose item';
  const sub = calItem.refType === 'loose'
    ? 'Loose item from Syncraft. Change its title or the day it sits on.'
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
      : { kind: 'loose', place: 'Syncraft library · Loose card', path: 'state.syncraft', view: 'Syncraft library' };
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
      ${form}
    </div>
  </div>`;
}

export function themeDialogHtml(ctx) {
  const current = normalizeTheme(ctx.ui.theme);
  const cards = THEMES.map((theme) => {
    const on = theme.id === current;
    return `<button type="button" class="theme-card${on ? ' on' : ''}" data-act="theme-set" data-theme="${esc(theme.id)}" aria-pressed="${on ? 'true' : 'false'}">
      <span class="theme-swatches" aria-hidden="true">${theme.swatches.map((colour) => `<i style="background:${esc(colour)}"></i>`).join('')}</span>
      <b>${esc(theme.name)}</b>
      <span class="hint">${esc(theme.hint)}</span>
      <span class="theme-check">${on ? '✓ In use' : 'Use theme'}</span>
    </button>`;
  }).join('');
  return `<div class="dialog-inner">
    <div class="dialog-head">
      <div><h3>Themes</h3><p>Pick a colour that is easy on your eyes. The theme is saved in this browser.</p></div>
      <button type="button" class="icon-btn" data-act="close-dialog" data-dialog="theme-dialog" aria-label="Close">${icon('close', 16)}</button>
    </div>
    <div class="dialog-body">
      <div class="theme-grid">${cards}</div>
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
      <input id="search-input" type="search" placeholder="Search tasks, notes, cards, needed items…" autocomplete="off" spellcheck="false" aria-label="Search everything" />
      <button type="button" class="icon-btn tiny" data-act="close-dialog" data-dialog="search-dialog" aria-label="Close search">${icon('close', 15)}</button>
    </div>
    <div class="search-results" id="search-results"></div>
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

  push('Tasks', (state.tasks || [])
    .filter((t) => hit(t.title, subjectOf(state, t.subject).name, TYPE_LABEL[t.type] || ''))
    .slice(0, 6)
    .map((t) => ({
      type: 'task', id: t.id, title: t.title, icon: 'tasks',
      sub: `${subjectOf(state, t.subject).name} · ${t.done ? 'Done' : (t.due ? relativeDue(t.due, todayKey) : 'No date')}`,
      tone: t.priority === 'high' ? 'red' : t.priority === 'low' ? 'green' : 'yellow',
    })));

  push('Notes', (state.notes || [])
    .filter((n) => hit(n.title || '', (n.tags || []).join(' '), String(n.body || '').replace(/<[^>]+>/g, ' ')))
    .slice(0, 6)
    .map((n) => ({
      type: 'note', id: n.id, title: n.title || 'Untitled note', icon: 'notes', tone: 'yellow',
      sub: `${subjectOf(state, n.subject).name} · ${(n.tags || []).join(', ') || 'note'}`,
    })));

  push('Flashcards', (state.decks || [])
    .filter((d) => hit(d.name || '', (d.tags || []).join(' '), ...(d.cards || []).map((c) => `${c.front} ${c.back}`)))
    .slice(0, 5)
    .map((d) => ({
      type: 'deck', id: d.id, title: d.name, icon: 'cards', tone: 'violet',
      sub: `${pl((d.cards || []).length, 'card')} · ${subjectOf(state, d.subject).name}`,
    })));

  push('Videos', (state.videos || [])
    .filter((v) => hit(v.title || '', v.channel || '', v.playlist || '', subjectOf(state, v.subject).name))
    .slice(0, 5)
    .map((v) => ({
      type: 'video', id: v.id, title: v.title, icon: 'video', tone: 'pink',
      sub: `${v.channel || 'No channel'} · ${v.playlist || 'No playlist'}`,
    })));

  push('Shared rooms', (state.rooms || [])
    .filter((r) => hit(r.name || '', r.desc || '', subjectOf(state, r.subject).name))
    .slice(0, 5)
    .map((r) => ({
      type: 'room', id: r.id, title: r.name, icon: 'rooms', tone: 'teal',
      sub: `${r.isPublic ? 'Public' : 'Private'} · ${subjectOf(state, r.subject).name}`,
    })));

  push('Needed list', normalizeNeeded(state.needed).categories
    .flatMap((cat) => cat.items
      .filter((item) => hit(item.text, cat.name, neededKindLabel(item.kind), item.note || ''))
      .map((item) => ({
        type: 'needed', id: `${cat.id}:${item.id}`, title: item.text, icon: 'check',
        sub: `${cat.name} · ${neededKindLabel(item.kind)} · ${item.done ? 'Done' : 'Needed'}`,
        tone: item.done ? 'green' : 'yellow',
      })))
    .slice(0, 6));

  push('Grade modules', (state.modules || [])
    .filter((m) => hit(m.name || '', m.code || ''))
    .slice(0, 4)
    .map((m) => ({
      type: 'grades', id: m.id, title: m.name, icon: 'grades', tone: 'blue',
      sub: `Grade module · ${m.code || 'no code'}`,
    })));

  return groups;
}

export function searchResultsHtml(ctx, query) {
  const q = String(query || '').trim();
  if (!q) {
    return `<div class="empty">Type to search tasks, notes, flashcards, videos, rooms, needed items and more.<br><span class="hint">Try “cell”, “quiz” or “integration”.</span></div>`;
  }
  const groups = searchEverything(ctx.state, q, ctx.todayKey);
  if (!groups.length) return `<div class="empty">Nothing matches “${esc(q)}”.</div>`;
  return groups.map((g) => `<div class="sr-group">${esc(g.label)}</div>${g.items.map((it) => `<button type="button" class="sr-item" data-act="search-go" data-type="${esc(it.type)}" data-id="${esc(it.id)}">
      <span class="ico-wrap tone-${esc(it.tone)}">${icon(it.icon, 16)}</span>
      <span><div class="sr-title">${esc(it.title)}</div><div class="sr-sub">${esc(it.sub)}</div></span>
    </button>`).join('')}`).join('');
}

// Small date helpers the views use for calendar headers.
export function dayNum(key) {
  return parseKey(key).getDate();
}

export function weekdayName(key) {
  return weekdayShort(key);
}
