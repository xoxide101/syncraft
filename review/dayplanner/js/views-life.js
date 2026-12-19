// Life planner and backup views for the Student planner mockup. These pages
// read state only; actions.js makes every change.

import { icon } from './icons.js?v=20261219d';
import {
  esc, formatDayLong, formatDayMonth, monthName, dayDiff, goalProgressPct, lifeGoalCompleted,
} from './logic.js?v=20261219d';
import { pl } from './views-core.js?v=20261219d';
import { backupSummaryRows } from './backup.js?v=20261219d';

export const LIFE_AREAS = [
  { id: 'health', label: 'Health', color: '#4f9a63' },
  { id: 'study', label: 'Study', color: '#4a8fd8' },
  { id: 'personal', label: 'Personal', color: '#8a72df' },
  { id: 'money', label: 'Money', color: '#d38f2a' },
  { id: 'people', label: 'People', color: '#c97488' },
];

const AREA_BY_ID = Object.fromEntries(LIFE_AREAS.map((a) => [a.id, a]));

export const VISION_THEMES = [
  ['dawn', 'Morning light', 'sun'],
  ['study', 'Study corner', 'book'],
  ['focus', 'Exam calm', 'target'],
  ['travel', 'Travel', 'flag'],
  ['calm', 'Calm', 'heart'],
  ['night', 'Night sky', 'star'],
];

const THEME_BY_ID = Object.fromEntries(VISION_THEMES.map(([id, label, ic]) => [id, { label, ic }]));
const MOODS = [['great', 'Great'], ['good', 'Good'], ['calm', 'Calm'], ['low', 'Low'], ['tired', 'Tired']];
const TRAVEL_STATUS = [['planning', 'Planning'], ['booked', 'Booked'], ['done', 'Done']];
const EXPENSE_CATS = ['Housing', 'Food', 'Books', 'Transport', 'Fun', 'Other'];
const QUOTES = [
  'The future depends on what you do today. — Mahatma Gandhi',
  'Small steps every day add up.',
  'You do not need a perfect day. You need the next right step.',
  'Start where you are. Use what you have. Do what you can.',
  'Progress, not perfection.',
];

const GOAL_PRIORITY = { high: 'High', medium: 'Medium', low: 'Low' };
const VISION_AREA_THEME = { health: 'dawn', study: 'study', personal: 'calm', money: 'focus', people: 'travel' };

export const GOAL_TEMPLATES = [
  {
    id: 'shape', icon: 'heart', title: 'Get in shape', area: 'health', target: '3 workouts a week', dueDays: 60, priority: 'high',
    motivation: 'Feel strong, sleep better and have more energy for class.',
    milestones: [
      { text: 'Build a consistent routine', done: false },
      { text: 'Complete 8 workouts in a month', done: false },
      { text: 'Feel good on a 30 minute walk', done: false },
    ],
    steps: [
      { text: 'Pick 3 workout days', status: 'todo' },
      { text: 'Plan the first week', status: 'todo' },
    ],
    support: [
      { text: 'Work out 3 times a week', done: false },
      { text: 'Sleep 7 or more hours', done: false },
    ],
  },
  {
    id: 'career', icon: 'flag', title: 'Advance my career', area: 'study', target: '1 strong project or internship', dueDays: 90, priority: 'high',
    motivation: 'Build proof that I can do the work I want to do.',
    milestones: [
      { text: 'Update my CV and portfolio', done: false },
      { text: 'Talk to 3 people in the field', done: false },
      { text: 'Apply to 5 roles or programs', done: false },
    ],
    steps: [
      { text: 'List my strengths and skills', status: 'todo' },
      { text: 'Pick one project to finish', status: 'todo' },
    ],
    support: [
      { text: 'Set aside 2 hours each week', done: false },
      { text: 'Ask for feedback after each draft', done: false },
    ],
  },
  {
    id: 'money', icon: 'progress', title: 'Improve my finances', area: 'money', target: 'Save $300', dueDays: 60, priority: 'medium',
    motivation: 'A small cushion makes it easier to say yes to good chances.',
    milestones: [
      { text: 'Track every expense for 30 days', done: false },
      { text: 'Set a weekly spending limit', done: false },
      { text: 'Save $300 in a separate account', done: false },
    ],
    steps: [
      { text: 'Open a savings bucket', status: 'todo' },
      { text: 'Cancel one unused subscription', status: 'todo' },
    ],
    support: [
      { text: 'Check my balance every Sunday', done: false },
      { text: 'Pack lunch twice a week', done: false },
    ],
  },
];

const LIFE_TABS = [
  ['goals', 'Goals', 'target'],
  ['vision', 'Vision board', 'star'],
  ['journal', 'Journal', 'notes'],
  ['travel', 'Travel', 'globe'],
  ['learning', 'Learning', 'teacher'],
  ['finance', 'Finances', 'progress'],
];

function money(n) {
  return `$${(Number(n) || 0).toFixed(2)}`;
}

function statusLabel(status) {
  return (TRAVEL_STATUS.find(([id]) => id === status) || TRAVEL_STATUS[0])[1];
}

function lifeTabsHtml(tab) {
  return `<div class="seg track-tabs life-tabs" role="tablist" aria-label="Life planner views">${LIFE_TABS.map(([id, label, ic]) => `<button type="button" role="tab" aria-selected="${id === tab ? 'true' : 'false'}" class="${id === tab ? 'on' : ''}" data-act="life-tab" data-tab="${id}">${icon(ic, 14)} ${esc(label)}</button>`).join('')}</div>`;
}

/* ---------------------------------------------------------------- goals */

function goalsTab(life, todayKey) {
  const goals = Array.isArray(life.goals) ? life.goals : [];
  const total = goals.length;
  const done = goals.filter(lifeGoalCompleted).length;
  const active = total - done;
  const avg = total ? Math.round(goals.reduce((n, g) => n + goalProgressPct(g), 0) / total) : 0;

  const stats = `<div class="life-stats">
      <div class="card life-stat"><span class="life-stat-icon tone-violet">${icon('target', 16)}</span><div><span class="eyebrow">Total goals</span><b>${total}</b><small>Across your life areas</small></div></div>
      <div class="card life-stat"><span class="life-stat-icon tone-green">${icon('check', 16)}</span><div><span class="eyebrow">Completed</span><b>${done}</b><small>Milestones reached</small></div></div>
      <div class="card life-stat"><span class="life-stat-icon tone-orange">${icon('flame', 16)}</span><div><span class="eyebrow">In progress</span><b>${active}</b><small>Moving forward</small></div></div>
      <div class="card life-stat"><span class="life-stat-icon tone-blue">${icon('progress', 16)}</span><div><span class="eyebrow">Average progress</span><b>${avg}%</b><small>All goals</small></div></div>
    </div>`;

  const cards = goals.map((g) => {
    const area = AREA_BY_ID[g.area] || AREA_BY_ID.personal;
    const items = Array.isArray(g.milestones) ? g.milestones : [];
    const steps = Array.isArray(g.steps) ? g.steps : [];
    const support = Array.isArray(g.support) ? g.support : [];
    const pct = goalProgressPct(g);
    const complete = lifeGoalCompleted(g);
    const priority = ['high', 'medium', 'low'].includes(g.priority) ? g.priority : 'medium';
    const leftDays = g.due ? dayDiff(todayKey, g.due) : null;
    const dateRange = [g.start ? `Start ${formatDayMonth(g.start, true)}` : '', g.due ? `Target ${formatDayMonth(g.due, true)}` : ''].filter(Boolean).join(' · ');
    const dueText = leftDays === null ? '' : complete ? 'Finished' : leftDays < 0 ? `${Math.abs(leftDays)} days late` : leftDays === 0 ? 'Due today' : `${leftDays} days left`;

    const rows = items.map((m) => `<div class="check-item${m.done ? ' done' : ''}">
        <button type="button" class="task-check${m.done ? ' on' : ''}" data-act="life-goal-toggle" data-goal="${esc(g.id)}" data-id="${esc(m.id)}" aria-label="${m.done ? 'Mark not done' : 'Mark done'}: ${esc(m.text)}" aria-pressed="${m.done ? 'true' : 'false'}">${icon('check', 11)}</button>
        <button type="button" class="check-item-text item-open-btn" style="width:auto;flex:1" data-act="obj-open" data-object="life-milestone" data-id="${esc(m.id)}" title="View and edit milestone">${esc(m.text)}</button>
        ${m.due ? `<span class="life-mini-due">${esc(formatDayMonth(m.due))}</span>` : ''}
      </div>`).join('');

    const stepRows = steps.map((st) => {
      const status = ['todo', 'doing', 'done'].includes(st.status) ? st.status : 'todo';
      const label = status === 'done' ? 'Done' : status === 'doing' ? 'Doing' : 'To do';
      return `<div class="step-row${status === 'done' ? ' done' : ''}">
        <button type="button" class="step-pill step-${status}" data-act="life-step-toggle" data-goal="${esc(g.id)}" data-id="${esc(st.id)}" title="Change status" aria-label="Change status for ${esc(st.text)}">${status === 'done' ? icon('check', 11) : status === 'doing' ? icon('right', 11) : icon('clock', 11)} ${esc(label)}</button>
        <button type="button" class="step-text item-open-btn" style="width:auto;flex:1;min-width:0" data-act="obj-open" data-object="life-step" data-id="${esc(st.id)}" title="View and edit action step">${esc(st.text)}</button>
        ${st.due ? `<span class="life-mini-due">${esc(formatDayMonth(st.due))}</span>` : ''}
        <button type="button" class="icon-btn tiny" data-act="life-step-del" data-goal="${esc(g.id)}" data-id="${esc(st.id)}" title="Delete action step" aria-label="Delete action step: ${esc(st.text)}">${icon('trash', 11)}</button>
      </div>`;
    }).join('');

    const supportRows = support.map((s) => `<div class="check-item${s.done ? ' done' : ''}">
        <button type="button" class="task-check${s.done ? ' on' : ''}" data-act="life-support-toggle" data-goal="${esc(g.id)}" data-id="${esc(s.id)}" aria-label="${s.done ? 'Mark not done' : 'Mark done'}: ${esc(s.text)}" aria-pressed="${s.done ? 'true' : 'false'}">${icon('check', 11)}</button>
        <button type="button" class="check-item-text item-open-btn" style="width:auto;flex:1" data-act="obj-open" data-object="life-support" data-id="${esc(s.id)}" title="View and edit support habit">${esc(s.text)}</button>
      </div>`).join('');

    return `<section class="card life-goal-card" style="--area:${esc(area.color)}">
      <div class="life-goal-head">
        <span class="chip life-area-chip" style="--area:${esc(area.color)}"><span class="dot" style="--dot-color:${esc(area.color)}"></span>${esc(area.label)}</span>
        <span class="chip">${icon('flag', 11)} ${esc(GOAL_PRIORITY[priority])}</span>
        ${g.period ? `<span class="chip">${esc(g.period)}</span>` : ''}
        ${complete ? `<span class="gantt-badge done">Complete</span>` : ''}
        <button type="button" class="icon-btn tiny life-goal-del" data-act="life-goal-del" data-id="${esc(g.id)}" title="Delete goal" aria-label="Delete goal: ${esc(g.title)}">${icon('trash', 12)}</button>
      </div>
      <h3 class="life-goal-title"><button type="button" class="item-open-btn" style="font:inherit" data-act="obj-open" data-object="life-goal" data-id="${esc(g.id)}" title="View and edit life goal">${esc(g.title)}</button></h3>
      ${g.target ? `<div class="life-goal-target">${icon('target', 13)} Target: ${esc(g.target)}</div>` : ''}
      ${dateRange ? `<div class="life-goal-dates">${icon('calendar', 12)} ${esc(dateRange)}${dueText ? ` · <b>${esc(dueText)}</b>` : ''}</div>` : ''}
      ${g.motivation ? `<p class="life-goal-motivation">“${esc(g.motivation)}”</p>` : ''}
      <div class="life-goal-progress">
        <div class="life-progress-top"><span>Progress</span><b>${pct}%</b></div>
        <div class="bar ${pct >= 100 ? 'green' : 'accent'}"><i style="width:${pct}%"></i></div>
      </div>
      <div class="life-milestone-head"><span>Milestones</span><span>${items.filter((m) => m.done).length}/${items.length}</span></div>
      <div class="check-list">${rows || '<div class="hint" style="padding:4px 0">No milestones yet. Add the first small step.</div>'}</div>
      <form class="quick-add goal-mini-add" data-form="life-milestone-add">
        <input type="hidden" name="goal" value="${esc(g.id)}" />
        <input class="input small" name="text" placeholder="Add a milestone…" aria-label="Add milestone for ${esc(g.title)}" autocomplete="off" required maxlength="120" />
        <input class="input small goal-date-input" type="date" name="due" aria-label="Milestone due date (optional)" />
        <button type="submit" class="btn small">${icon('plus', 12)} Add</button>
      </form>
      <div class="goal-two">
        <div>
          <div class="life-milestone-head"><span>Action steps</span><span>${steps.length}</span></div>
          <div class="step-list">${stepRows || '<div class="hint" style="padding:4px 0">No action steps yet.</div>'}</div>
          <form class="quick-add goal-mini-add" data-form="life-step-add">
            <input type="hidden" name="goal" value="${esc(g.id)}" />
            <input class="input small" name="text" placeholder="Add an action step…" aria-label="Add action step for ${esc(g.title)}" autocomplete="off" required maxlength="120" />
            <input class="input small goal-date-input" type="date" name="due" aria-label="Action step due date (optional)" />
            <button type="submit" class="btn small">${icon('plus', 12)} Add</button>
          </form>
        </div>
        <div>
          <div class="life-milestone-head"><span>Habit support</span><span>${support.filter((s) => s.done).length}/${support.length}</span></div>
          <div class="check-list">${supportRows || '<div class="hint" style="padding:4px 0">No habits yet. Add one that supports this goal.</div>'}</div>
          <form class="quick-add goal-mini-add" data-form="life-support-add">
            <input type="hidden" name="goal" value="${esc(g.id)}" />
            <input class="input small" name="text" placeholder="Add a habit or routine…" aria-label="Add habit support for ${esc(g.title)}" autocomplete="off" required maxlength="120" />
            <button type="submit" class="btn small">${icon('plus', 12)} Add</button>
          </form>
        </div>
      </div>
      <label class="field goal-notes"><span class="field-label">Obstacles &amp; notes</span><textarea class="prod-textarea" data-life-goal-notes="${esc(g.id)}" rows="2" maxlength="500" placeholder="What might get in the way? What will help?">${esc(g.notes || '')}</textarea></label>
    </section>`;
  }).join('');

  const templates = `<section class="card life-add-card">
      <div class="card-head">
        <span class="card-title">${icon('spark', 15)} Goal templates</span>
        <span class="hint" style="margin-left:auto">Use one, then make it yours</span>
      </div>
      <div class="goal-templates-grid">${GOAL_TEMPLATES.map((t) => `<article class="goal-template">
          <div class="goal-template-top"><span class="life-stat-icon ${t.area === 'health' ? 'tone-green' : t.area === 'money' ? 'tone-orange' : 'tone-blue'}">${icon(t.icon, 16)}</span><b>${esc(t.title)}</b></div>
          <p>${esc(t.motivation)}</p>
          <button type="button" class="btn small" data-act="goal-template" data-template="${esc(t.id)}">${icon('plus', 12)} Use template</button>
        </article>`).join('')}</div>
    </section>`;

  const addGoal = `<section class="card life-add-card">
      <div class="card-head">
        <span class="card-title">${icon('plus', 15)} Add a new goal</span>
        <span class="hint" style="margin-left:auto">Progress follows your milestones</span>
      </div>
      <form class="goal-form-grid" data-form="life-goal-add">
        <label class="field"><span class="field-label">Goal title</span><input class="input small" name="title" placeholder="e.g. Run a half marathon" aria-label="Goal title" required maxlength="100" autocomplete="off" /></label>
        <label class="field"><span class="field-label">Category</span><select class="input small" name="area" aria-label="Life area">${LIFE_AREAS.map((a) => `<option value="${a.id}">${esc(a.label)}</option>`).join('')}</select></label>
        <label class="field"><span class="field-label">Priority</span><select class="input small" name="priority" aria-label="Goal priority"><option value="high">High</option><option value="medium" selected>Medium</option><option value="low">Low</option></select></label>
        <label class="field"><span class="field-label">Start date</span><input class="input small" type="date" name="start" value="${esc(todayKey)}" aria-label="Goal start date" /></label>
        <label class="field"><span class="field-label">Target date</span><input class="input small" type="date" name="due" aria-label="Goal target date" /></label>
        <label class="field"><span class="field-label">Target metric (optional)</span><input class="input small" name="target" placeholder="e.g. 21 km or 80%" aria-label="Goal target" maxlength="40" autocomplete="off" /></label>
        <label class="field goal-motivation-input"><span class="field-label">Motivation / why this matters</span><input class="input small" name="motivation" placeholder="Why do you want this goal?" aria-label="Goal motivation" maxlength="160" autocomplete="off" /></label>
        <button type="submit" class="btn small primary goal-submit">${icon('plus', 13)} Add goal</button>
      </form>
    </section>`;

  return `${stats}
    <div class="life-goals-grid">${cards || '<div class="card"><div class="empty">No goals yet. Pick a template or add one below.</div></div>'}</div>
    ${templates}
    ${addGoal}`;
}

/* ---------------------------------------------------------- vision board */

function visionTab(life, ui) {
  const all = Array.isArray(life.visions) ? life.visions : [];
  const filter = ui && LIFE_AREAS.some((a) => a.id === ui.visionFilter) ? ui.visionFilter : 'all';
  const visions = filter === 'all' ? all : all.filter((v) => (v.area || 'personal') === filter);
  const filterHtml = `<div class="seg vision-filter" role="group" aria-label="Filter vision cards by life area">
      <button type="button" class="${filter === 'all' ? 'on' : ''}" data-act="vision-filter" data-area="all" aria-pressed="${filter === 'all'}">All ${all.length}</button>
      ${LIFE_AREAS.map((a) => {
        const n = all.filter((v) => (v.area || 'personal') === a.id).length;
        return `<button type="button" class="${filter === a.id ? 'on' : ''}" data-act="vision-filter" data-area="${a.id}" aria-pressed="${filter === a.id}">${esc(a.label)} ${n}</button>`;
      }).join('')}
    </div>`;

  const cards = visions.map((v) => {
    const area = AREA_BY_ID[v.area] || AREA_BY_ID.personal;
    const theme = THEME_BY_ID[v.theme] ? v.theme : (VISION_AREA_THEME[area.id] || 'dawn');
    const meta = THEME_BY_ID[theme];
    const priority = ['high', 'medium', 'low'].includes(v.priority) ? v.priority : 'medium';
    const hasImage = typeof v.image === 'string' && /^data:image\//.test(v.image);
    const art = hasImage
      ? `<div class="vision-art vision-photo"><img src="${esc(v.image)}" alt="${esc(v.title)}" /></div>`
      : `<div class="vision-art vision-${esc(theme)}"><span class="vision-icon">${icon(meta.ic, 22)}</span><span class="vision-theme">${esc(meta.label)}</span></div>`;
    return `<article class="vision-card" data-act="obj-open" data-object="life-vision" data-id="${esc(v.id)}" style="cursor:pointer">
      ${art}
      <div class="vision-body">
        <div class="vision-tags">
          <span class="chip life-area-chip"><span class="dot" style="--dot-color:${esc(area.color)}"></span>${esc(area.label)}</span>
          ${v.year ? `<span class="chip">${esc(v.year)}</span>` : ''}
          <span class="chip">${esc(GOAL_PRIORITY[priority])}</span>
        </div>
        <h3><button type="button" class="item-open-btn" style="font:inherit" data-act="obj-open" data-object="life-vision" data-id="${esc(v.id)}" title="View and edit vision item">${esc(v.title)}</button></h3>
        ${v.caption ? `<p class="vision-caption">“${esc(v.caption)}”</p>` : ''}
        ${v.note ? `<p>${esc(v.note)}</p>` : ''}
      </div>
      <button type="button" class="icon-btn tiny vision-del" data-act="life-vision-del" data-id="${esc(v.id)}" title="Remove from vision board" aria-label="Remove vision: ${esc(v.title)}">${icon('trash', 12)}</button>
    </article>`;
  }).join('');

  return `<div class="life-board-intro">
      <p class="page-sub">A picture of the life you are building. Add images, affirmations and a target year.</p>
      ${filterHtml}
    </div>
    <div class="vision-grid">${cards || '<div class="card"><div class="empty">No vision cards here yet. Add one below.</div></div>'}</div>
    <section class="card life-add-card">
      <div class="card-head">
        <span class="card-title">${icon('plus', 15)} Add a vision card</span>
        <span class="hint" style="margin-left:auto">Images are resized in your browser</span>
      </div>
      <form class="vision-form-grid" data-form="life-vision-add">
        <label class="field"><span class="field-label">Title</span><input class="input small" name="title" placeholder="e.g. Calm study corner" aria-label="Vision title" required maxlength="80" autocomplete="off" /></label>
        <label class="field"><span class="field-label">Life area</span><select class="input small" name="area" aria-label="Vision life area">${LIFE_AREAS.map((a) => `<option value="${a.id}">${esc(a.label)}</option>`).join('')}</select></label>
        <label class="field"><span class="field-label">Target year</span><select class="input small" name="year" aria-label="Vision target year"><option value="2026">2026</option><option value="2027" selected>2027</option><option value="2028">2028</option></select></label>
        <label class="field"><span class="field-label">Priority</span><select class="input small" name="priority" aria-label="Vision priority"><option value="high">High</option><option value="medium" selected>Medium</option><option value="low">Low</option></select></label>
        <label class="field"><span class="field-label">Upload image (optional)</span><input class="input small vision-file" type="file" name="image" accept="image/*" aria-label="Upload vision image" /></label>
        <label class="field vision-affirm"><span class="field-label">Affirmation / caption</span><input class="input small" name="caption" placeholder="I …" aria-label="Vision affirmation" maxlength="140" autocomplete="off" /></label>
        <label class="field vision-note"><span class="field-label">Notes</span><input class="input small" name="note" placeholder="A short note about this picture…" aria-label="Vision note" maxlength="200" autocomplete="off" /></label>
        <button type="submit" class="btn small primary vision-submit">${icon('plus', 13)} Add vision card</button>
      </form>
    </section>`;
}

/* --------------------------------------------------------------- journal */

function journalTab(life, todayKey) {
  const entries = (Array.isArray(life.journal) ? life.journal.slice() : [])
    .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  const quote = QUOTES[(Number(String(todayKey).slice(8, 10)) || 1) % QUOTES.length];

  const rows = entries.map((e) => `<article class="card journal-entry" data-act="obj-open" data-object="life-journal" data-id="${esc(e.id)}" style="cursor:pointer">
      <div class="journal-head">
        <div>
          <span class="eyebrow">${e.date ? esc(formatDayLong(e.date)) : 'No date'}</span>
          <h3><button type="button" class="item-open-btn" style="font:inherit" data-act="obj-open" data-object="life-journal" data-id="${esc(e.id)}" title="View and edit journal entry">${esc(e.title || 'Journal entry')}</button></h3>
        </div>
        <div class="journal-head-right">
          ${e.mood ? `<span class="chip">${esc(e.mood)}</span>` : ''}
          <button type="button" class="icon-btn tiny" data-act="life-journal-del" data-id="${esc(e.id)}" title="Delete entry" aria-label="Delete journal entry: ${esc(e.title || 'Journal entry')}">${icon('trash', 12)}</button>
        </div>
      </div>
      <p class="journal-body">${esc(e.body || '')}</p>
    </article>`).join('');

  return `<div class="card journal-quote">
      <span class="eyebrow">Thought for today</span>
      <p>“${esc(quote)}”</p>
      <button type="button" class="btn small" data-nav="journal" style="align-self:flex-start;margin-top:4px">${icon('notes', 13)} Open daily diary</button>
    </div>
    <div class="journal-layout">
      <div class="journal-list">${rows || '<div class="card"><div class="empty">No journal entries yet. Write one thing from today.</div></div>'}</div>
      <section class="card journal-add-card">
        <div class="card-head"><span class="card-title">${icon('plus', 15)} New entry</span></div>
        <form class="journal-form" data-form="life-journal-add">
          <label class="field"><span class="field-label">Title</span><input class="input" name="title" placeholder="A small win" aria-label="Journal title" maxlength="80" autocomplete="off" /></label>
          <div class="journal-form-row">
            <label class="field"><span class="field-label">Mood</span><select class="input" name="mood" aria-label="Journal mood">${MOODS.map(([id, label]) => `<option value="${id}">${esc(label)}</option>`).join('')}</select></label>
            <label class="field"><span class="field-label">Date</span><input class="input" type="date" name="date" value="${esc(todayKey)}" aria-label="Journal date" /></label>
          </div>
          <label class="field"><span class="field-label">What is on your mind?</span><textarea class="prod-textarea" name="body" rows="5" placeholder="What went well? What do you need tomorrow?" aria-label="Journal entry" required maxlength="1200"></textarea></label>
          <button type="submit" class="btn small primary">${icon('plus', 13)} Save entry</button>
        </form>
      </section>
    </div>`;
}

/* ---------------------------------------------------------------- travel */

function travelTab(life) {
  const trips = Array.isArray(life.trips) ? life.trips : [];
  const cards = trips.map((tr) => {
    const status = ['planning', 'booked', 'done'].includes(tr.status) ? tr.status : 'planning';
    const nights = tr.start && tr.end ? Math.max(0, dayDiff(tr.start, tr.end)) : 0;
    const badge = status === 'booked' ? 'ok' : status === 'done' ? 'done' : 'soon';
    const nextLabel = status === 'planning' ? 'Mark booked' : status === 'booked' ? 'Mark done' : 'Plan again';
    return `<article class="card trip-card trip-${esc(status)}" data-act="obj-open" data-object="life-trip" data-id="${esc(tr.id)}" style="cursor:pointer">
      <div class="trip-banner">
        <span class="trip-icon">${icon('globe', 22)}</span>
        <span class="gantt-badge ${badge}">${esc(statusLabel(status))}</span>
      </div>
      <div class="trip-body">
        <h3><button type="button" class="item-open-btn" style="font:inherit" data-act="obj-open" data-object="life-trip" data-id="${esc(tr.id)}" title="View and edit trip">${esc(tr.place)}</button></h3>
        <div class="trip-dates">${icon('calendar', 13)} ${tr.start && tr.end ? `${esc(formatDayMonth(tr.start, true))} – ${esc(formatDayMonth(tr.end, true))}` : 'Add dates'}${nights ? ` · ${pl(nights, 'night')}` : ''}</div>
        ${tr.note ? `<p class="trip-note">${esc(tr.note)}</p>` : ''}
        <div class="trip-actions">
          <button type="button" class="btn small" data-act="life-trip-toggle" data-id="${esc(tr.id)}">${esc(nextLabel)}</button>
          <button type="button" class="icon-btn tiny" data-act="life-trip-del" data-id="${esc(tr.id)}" title="Delete trip" aria-label="Delete trip: ${esc(tr.place)}">${icon('trash', 12)}</button>
        </div>
      </div>
    </article>`;
  }).join('');

  return `<div class="trip-grid">${cards || '<div class="card"><div class="empty">No trips yet. Add one place you want to go.</div></div>'}</div>
    <section class="card life-add-card">
      <div class="card-head">
        <span class="card-title">${icon('plus', 15)} Add a trip</span>
        <span class="hint" style="margin-left:auto">Plan now, travel later</span>
      </div>
      <form class="quick-add life-trip-form" data-form="life-trip-add">
        <input class="input small" name="place" placeholder="Where to? (e.g. Lisbon, Portugal)" aria-label="Trip place" required maxlength="80" autocomplete="off" />
        <input class="input small" type="date" name="start" aria-label="Trip start date" required />
        <input class="input small" type="date" name="end" aria-label="Trip end date" required />
        <select class="input small" name="status" aria-label="Trip status">${TRAVEL_STATUS.map(([id, label]) => `<option value="${id}">${esc(label)}</option>`).join('')}</select>
        <input class="input small" name="note" placeholder="Notes (optional)…" aria-label="Trip note" maxlength="160" autocomplete="off" />
        <button type="submit" class="btn small primary">${icon('plus', 13)} Add trip</button>
      </form>
    </section>`;
}

/* -------------------------------------------------------------- learning */

function learningTab(life) {
  const skills = Array.isArray(life.learning) ? life.learning : [];
  const cards = skills.map((s) => {
    const items = Array.isArray(s.items) ? s.items : [];
    const pct = goalProgressPct({ milestones: items });
    const rows = items.map((it) => `      <div class="check-item${it.done ? ' done' : ''}">
        <button type="button" class="task-check${it.done ? ' on' : ''}" data-act="life-skill-toggle" data-skill="${esc(s.id)}" data-id="${esc(it.id)}" aria-label="${it.done ? 'Mark not done' : 'Mark done'}: ${esc(it.text)}" aria-pressed="${it.done ? 'true' : 'false'}">${icon('check', 11)}</button>
        <button type="button" class="check-item-text item-open-btn" style="width:auto;flex:1" data-act="obj-open" data-object="life-skill-item" data-id="${esc(it.id)}" title="View and edit learning step">${esc(it.text)}</button>
      </div>`).join('');
    return `<section class="card life-skill-card">
      <div class="card-head">
        <button type="button" class="card-title item-open-btn" style="width:auto;display:inline-flex;align-items:center;gap:6px" data-act="obj-open" data-object="life-skill" data-id="${esc(s.id)}" title="View and edit learning skill">${icon('teacher', 15)} ${esc(s.title)}</button>
        <span class="hint" style="margin-left:auto">${pct}%</span>
        <button type="button" class="icon-btn tiny" data-act="life-skill-del" data-id="${esc(s.id)}" title="Delete skill" aria-label="Delete skill: ${esc(s.title)}">${icon('trash', 12)}</button>
      </div>
      <div class="bar accent" style="margin-bottom:8px"><i style="width:${pct}%"></i></div>
      <div class="check-list">${rows || '<div class="hint" style="padding:4px 0">No steps yet. Add a topic or small task.</div>'}</div>
      <form class="quick-add" data-form="life-skill-item-add">
        <input type="hidden" name="skill" value="${esc(s.id)}" />
        <input class="input small" name="text" placeholder="Add a step or topic…" aria-label="Add step for ${esc(s.title)}" autocomplete="off" required maxlength="120" />
        <button type="submit" class="btn small">${icon('plus', 12)} Add</button>
      </form>
    </section>`;
  }).join('');

  return `<div class="life-board-intro"><p class="page-sub">Skills you are building outside class. Tick each small step to keep going.</p></div>
    <div class="life-skills-grid">${cards || '<div class="card"><div class="empty">No skills yet. Add one below.</div></div>'}</div>
    <section class="card life-add-card">
      <div class="card-head"><span class="card-title">${icon('plus', 15)} Add a skill or course</span></div>
      <form class="quick-add" data-form="life-skill-add">
        <input class="input small" name="title" placeholder="What do you want to learn? (e.g. Public speaking)" aria-label="Skill title" required maxlength="80" autocomplete="off" />
        <button type="submit" class="btn small primary">${icon('plus', 13)} Add skill</button>
      </form>
    </section>`;
}

/* --------------------------------------------------------------- finance */

function financeTab(life, todayKey) {
  const fin = life.finance && typeof life.finance === 'object' ? life.finance : {};
  const income = Number(fin.income) || 0;
  const expenses = Array.isArray(fin.expenses) ? fin.expenses : [];
  const spent = expenses.reduce((n, e) => n + (Number(e.amount) || 0), 0);
  const left = income - spent;
  const spentPct = income > 0 ? Math.min(100, Math.round((spent / income) * 100)) : 0;

  const catTotals = {};
  for (const e of expenses) {
    const c = e.category || 'Other';
    catTotals[c] = (catTotals[c] || 0) + (Number(e.amount) || 0);
  }
  const catRows = Object.entries(catTotals).sort((a, b) => b[1] - a[1]).map(([cat, val]) => {
    const pct = spent > 0 ? Math.round((val / spent) * 100) : 0;
    return `<div class="fin-cat-row">
        <span class="fin-cat-name">${esc(cat)}</span>
        <div class="bar" style="flex:1"><i style="width:${pct}%"></i></div>
        <b>${esc(money(val))}</b>
      </div>`;
  }).join('');

  const expenseRows = expenses.map((e) => `<div class="fin-expense-row">
      <div class="fin-expense-main">
        <button type="button" class="item-open-btn" data-act="obj-open" data-object="life-expense" data-id="${esc(e.id)}" title="View and edit expense"><b>${esc(e.label)}</b></button>
        <span class="chip">${esc(e.category || 'Other')}</span>
      </div>
      <b class="fin-expense-amount">${esc(money(e.amount))}</b>
      <button type="button" class="icon-btn tiny" data-act="life-expense-del" data-id="${esc(e.id)}" title="Delete expense" aria-label="Delete expense: ${esc(e.label)}">${icon('trash', 12)}</button>
    </div>`).join('');

  return `<div class="life-stats life-stats-3">
      <div class="card life-stat"><span class="life-stat-icon tone-green">${icon('download', 16)}</span><div><span class="eyebrow">Monthly income</span><b>${esc(money(income))}</b><small>${esc(monthName(todayKey))}</small></div></div>
      <div class="card life-stat"><span class="life-stat-icon tone-pink">${icon('upload', 16)}</span><div><span class="eyebrow">Expenses</span><b>${esc(money(spent))}</b><small>${pl(expenses.length, 'item')}</small></div></div>
      <div class="card life-stat"><span class="life-stat-icon tone-blue">${icon('progress', 16)}</span><div><span class="eyebrow">Left to spend</span><b class="${left < 0 ? 'neg' : ''}">${esc(money(left))}</b><small>${spentPct}% of income used</small></div></div>
    </div>
    <div class="finance-layout">
      <section class="card">
        <div class="card-head">
          <span class="card-title">${icon('progress', 15)} This month</span>
          <span class="hint" style="margin-left:auto">${esc(monthName(todayKey))}</span>
        </div>
        <label class="field" style="max-width:220px;margin-bottom:12px"><span class="field-label">Income for the month ($)</span><input class="input small" type="number" min="0" max="100000" step="10" data-life-field="income" value="${esc(income)}" aria-label="Monthly income" /></label>
        <div class="fin-budget-bar">
          <div class="bar ${spentPct > 90 ? 'red' : spentPct > 70 ? 'accent' : 'green'}"><i style="width:${spentPct}%"></i></div>
          <div class="fin-budget-legend"><span>Spent ${esc(money(spent))}</span><span>Income ${esc(money(income))}</span></div>
        </div>
        <div class="life-milestone-head" style="margin-top:14px"><span>By category</span><span>${pl(Object.keys(catTotals).length, 'category')}</span></div>
        <div class="fin-cats">${catRows || '<div class="hint">Add an expense to see your categories.</div>'}</div>
      </section>
      <section class="card">
        <div class="card-head">
          <span class="card-title">${icon('notes', 15)} Expenses</span>
          <span class="hint" style="margin-left:auto">${pl(expenses.length, 'item')}</span>
        </div>
        <div class="fin-expenses">${expenseRows || '<div class="empty">No expenses yet. Add one below.</div>'}</div>
        <form class="quick-add fin-add-form" data-form="life-expense-add">
          <input class="input small" name="label" placeholder="What did you buy?" aria-label="Expense label" required maxlength="60" autocomplete="off" />
          <select class="input small" name="category" aria-label="Expense category">${EXPENSE_CATS.map((c) => `<option value="${c}">${c}</option>`).join('')}</select>
          <input class="input small" type="number" name="amount" min="0.01" max="100000" step="0.01" placeholder="Amount" aria-label="Expense amount" required />
          <button type="submit" class="btn small primary">${icon('plus', 13)} Add</button>
        </form>
      </section>
    </div>`;
}

/* ------------------------------------------------------------ life page */

export function viewLife(ctx) {
  const { state, ui, todayKey } = ctx;
  const life = state.life && typeof state.life === 'object' ? state.life : {};
  const tab = LIFE_TABS.some(([id]) => id === ui.lifeTab) ? ui.lifeTab : 'goals';

  let body = '';
  if (tab === 'goals') body = goalsTab(life, todayKey);
  else if (tab === 'vision') body = visionTab(life, ui);
  else if (tab === 'journal') body = journalTab(life, todayKey);
  else if (tab === 'travel') body = travelTab(life);
  else if (tab === 'learning') body = learningTab(life);
  else body = financeTab(life, todayKey);

  return `<div class="page-head">
      <div class="page-head-main">
        <div class="eyebrow">Life · Life planner</div>
        <h1 class="page-title">Your life, in one place</h1>
        <p class="page-sub">Goals, vision board, journal, travel, learning and money. Small pages for the parts of life outside class.</p>
      </div>
    </div>
    ${lifeTabsHtml(tab)}
    <div class="life-tab-body">${body}</div>`;
}

/* --------------------------------------------------------------- backup */

function sheetImportHtml(ui) {
  const res = ui && ui.sheetImport && typeof ui.sheetImport === 'object' ? ui.sheetImport : null;
  if (!res) return '';
  const rows = [];
  if (res.kind === 'digital-calendar') {
    rows.push(['Month', res.monthLabel || '']);
    rows.push(['Goals for the month', res.goals || 0]);
    rows.push(['Month to-dos added', res.todos || 0]);
    rows.push(['Calendar tasks added', res.tasks || 0]);
  } else if (res.kind === 'task-tracker') {
    rows.push(['Tracker items read', res.items || 0]);
    rows.push(['Tasks added', res.tasks || 0]);
  } else {
    rows.push(['Sheets read', res.sheets || 0]);
    rows.push(['Notes added', res.notes || 0]);
  }
  const lines = [];
  if (res.todoList && res.todoList.length) lines.push(...res.todoList.map((t) => `To-do: ${t}`));
  if (res.taskList && res.taskList.length) lines.push(...res.taskList.map((t) => `Task: ${t}`));
  if (res.noteTitle) lines.push(`Note: ${res.noteTitle}`);
  const links = res.kind === 'digital-calendar'
    ? `<button type="button" class="card-link" data-nav="monthplanner">Open Monthly planner</button><button type="button" class="card-link" data-nav="calendar">Open Calendar</button>`
    : res.kind === 'task-tracker'
      ? `<button type="button" class="card-link" data-nav="tasks">Open Tasks</button><button type="button" class="card-link" data-nav="track">Open Task tracker</button>`
      : `<button type="button" class="card-link" data-nav="notes">Open Notes</button>`;
  return `<div class="sheet-import-result" role="status">
      <p class="hint" style="margin-bottom:6px"><b>${esc(res.kindLabel || 'Spreadsheet')} imported</b> · <code>${esc(res.fileName || '')}</code>${res.sheetName ? ` · ${esc(res.sheetName)}` : ''}${res.at ? ` · ${esc(new Date(res.at).toLocaleString())}` : ''}</p>
      <div class="backup-summary-grid">${rows.map(([label, value]) => `<div class="backup-summary-row"><span>${esc(label)}</span><b>${esc(String(value))}</b></div>`).join('')}</div>
      ${lines.length ? `<ul class="sheet-import-list">${lines.slice(0, 12).map((line) => `<li>${esc(line)}</li>`).join('')}</ul>` : ''}
      <div class="card-links">${links}</div>
    </div>`;
}

export function viewBackup(ctx) {
  const { state } = ctx;
  const summary = ctx.ui && ctx.ui.backupSummary && typeof ctx.ui.backupSummary === 'object' ? ctx.ui.backupSummary : null;
  const summaryWhen = summary && summary.at ? new Date(summary.at).toLocaleString() : '';
  const summaryHtml = summary ? `<section class="card backup-summary" aria-live="polite">
        <div class="card-head">
          <span class="card-title">${icon('check', 15)} Last import summary</span>
          <button type="button" class="tile-setup-btn" data-act="backup-summary-dismiss" style="margin-left:auto">Dismiss</button>
        </div>
        <p class="hint" style="margin-bottom:8px">${summary.fileName ? `Restored from <code>${esc(summary.fileName)}</code>` : 'Backup restored'}${summaryWhen ? ` · ${esc(summaryWhen)}` : ''}${summary.profileName ? ` · ${esc(summary.profileName)}` : ''}.</p>
        <div class="backup-summary-grid">${backupSummaryRows(summary).map(([label, value]) => `<div class="backup-summary-row"><span>${esc(label)}</span><b>${esc(String(value))}</b></div>`).join('')}</div>
      </section>` : '';
  const cards = (state.decks || []).reduce((n, d) => n + (Array.isArray(d.cards) ? d.cards.length : 0), 0);
  const counts = [
    ['Tasks', (state.tasks || []).length],
    ['Subjects', (state.subjects || []).length],
    ['Notes', (state.notes || []).length],
    ['Flashcard decks', (state.decks || []).length],
    ['Flashcards', cards],
    ['History events', (state.history || []).length],
  ];

  return `<div class="page-head">
      <div class="page-head-main">
        <div class="eyebrow">Life · Settings &amp; backup</div>
        <h1 class="page-title">Settings &amp; backup</h1>
        <p class="page-sub">Change your display name, download a copy of your planner, or restore from a backup file.</p>
      </div>
    </div>
    <div class="backup-grid">
      <section class="card">
        <div class="card-head"><span class="card-title">${icon('teacher', 15)} Profile</span></div>
        <form class="backup-form" data-form="profile-save">
          <label class="field"><span class="field-label">Display name</span><input class="input" name="name" value="${esc((state.profile && state.profile.name) || '')}" required maxlength="60" autocomplete="off" aria-label="Display name" /></label>
          <button type="submit" class="btn small primary">Save name</button>
        </form>
        <p class="hint" style="margin-top:8px">This name appears on the day planner and in the topbar avatar. Set what to call you and page owners on <button type="button" class="card-link" data-nav="ownership">Ownership &amp; config</button>.</p>
      </section>

      <section class="card">
        <div class="card-head">
          <span class="card-title">${icon('notes', 15)} What is saved</span>
          <span class="hint" style="margin-left:auto">this browser</span>
        </div>
        <div class="backup-counts">${counts.map(([label, n]) => `<div class="backup-count-row"><span>${esc(label)}</span><b>${n}</b></div>`).join('')}</div>
        <p class="hint" style="margin-top:8px">Data lives under <code>studyplanner.mock.v1</code> in local storage.</p>
      </section>

      <section class="card">
        <div class="card-head"><span class="card-title">${icon('download', 15)} Export &amp; import</span></div>
        <p class="hint" style="margin-bottom:10px">Download a JSON backup to move your planner to another device. Backup includes planner data, layout settings, profiles, tile templates, custom tiles and saved revisions. Import replaces all current data and settings, then shows a summary of what was restored.</p>
        <div class="backup-actions">
          <button type="button" class="btn small primary" data-act="export-backup">${icon('download', 14)} Export backup</button>
          <label class="backup-import">
            <span class="btn small">${icon('upload', 14)} Import backup</span>
            <input type="file" id="backup-import" accept=".json,application/json" aria-label="Import backup file" />
          </label>
        </div>
      </section>

      <section class="card">
        <div class="card-head"><span class="card-title">${icon('upload', 15)} Import spreadsheet</span></div>
        <p class="hint" style="margin-bottom:10px">Import an Excel workbook (.xlsx). A <b>Digital Calendar</b> sheet fills the Monthly planner for its month: goals, theme, affirmation, month to-dos and dated tasks on the Calendar. A <b>Task Tracker</b> sheet adds its items to Tasks. Any other sheet is saved as a note with its tables.</p>
        <div class="backup-actions">
          <label class="backup-import">
            <span class="btn small">${icon('upload', 14)} Import spreadsheet</span>
            <input type="file" id="spreadsheet-import" accept=".xlsx,.xlsm,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" aria-label="Import spreadsheet file" />
          </label>
        </div>
        ${sheetImportHtml(ctx.ui)}
      </section>

      <section class="card">
        <div class="card-head"><span class="card-title">${icon('lock', 15)} Sync &amp; storage</span></div>
        <div class="sync-row">
          <span class="status-chip mock">${icon('info', 12)} Local only</span>
          <span class="hint">This mockup has no cloud server. Account sign-in and sync run in this browser over the shared record model; manage them on <button type="button" class="card-link" data-nav="ownership">Ownership &amp; config</button>. Use export to copy your data to another device.</span>
        </div>
        <div class="divider"></div>
        <button type="button" class="btn small danger" data-act="reset-demo">${icon('reset', 14)} Reset demo data</button>
      </section>
    </div>${summaryHtml}`;
}
