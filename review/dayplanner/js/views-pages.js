// Planner pages: a hyperlinked index, monthly planner, budget planner,
// monthly review, quarterly and year overviews, note templates and custom
// pages. These pages read state only; actions.js makes every change.

import { icon } from './icons.js?v=20261217zt';
import {
  esc, addDays, addMonths, dateKey, monthGrid, startOfWeek, tasksDueOn, formatDayLong, formatDayMonth,
  MONTHS_LONG, MONTHS_SHORT,
} from './logic.js?v=20261217zt';
import { pl } from './views-core.js?v=20261217zt';
import {
  normalizePlannerPages, validMonth, monthKeyOf, monthStart, shiftMonth, validYear, budgetTotals, reviewFor,
  quarterFor, yearFor, PAGE_SECTIONS, NOTE_PAPERS, plannerPagesSummary,
  CUSTOM_TEMPLATES, CUSTOM_PAPERS, customTemplate, LEVEL10_AREAS, WEEK_DAYS, TABLE_ROWS, TABLE_COLS,
  CHECKLIST_COUNT, CHALLENGE_DAYS, PHOTO_COUNT,
} from './planner-pages.js?v=20261217zt';
import { BORDER_STYLES, ACCENTS, accentColor, borderHtml } from './ornaments.js?v=20261217zt';
import { NOTE_TEMPLATES } from './note-templates.js?v=20261217zt';

const PAGE_TABS = [
  ['index', 'Index'],
  ['monthplanner', 'Month planner'],
  ['budget', 'Budget'],
  ['monthreview', 'Month review'],
  ['quarterly', 'Quarterly'],
  ['year', 'Year overview'],
  ['notetemplates', 'Note templates'],
  ['custompages', 'Custom pages'],
];
const WEEKDAYS_MON = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const QUARTER_MONTHS = ['Jan – Mar', 'Apr – Jun', 'Jul – Sep', 'Oct – Dec'];

function pagesTabs(active) {
  return `<nav class="wd-tabs" aria-label="Planner pages">${PAGE_TABS.map(([id, label]) => `<button type="button" class="wd-tab${id === active ? ' on' : ''}" data-nav="${id}"${id === active ? ' aria-current="page"' : ''}>${esc(label)}</button>`).join('')}</nav>`;
}

function pageHead(eyebrow, title, sub, actions = '') {
  return `<div class="page-head">
      <div class="page-head-main">
        <div class="eyebrow">${esc(eyebrow)}</div>
        <h1 class="page-title">${esc(title)}</h1>
        <p class="page-sub">${sub}</p>
      </div>
      ${actions ? `<div class="page-actions">${actions}</div>` : ''}
    </div>`;
}

function selectedMonth(ctx) {
  return validMonth(ctx.ui.plannerMonth) || monthKeyOf(ctx.todayKey);
}

function selectedYear(ctx) {
  return validYear(ctx.ui.plannerYear) || String(ctx.todayKey).slice(0, 4);
}

function monthLabel(month) {
  return MONTHS_LONG[Number(month.slice(5, 7)) - 1] + ` ${month.slice(0, 4)}`;
}

function fmtMoney(n) {
  const v = Number(n) || 0;
  return `${v < 0 ? '-' : ''}£${Math.abs(v).toFixed(2)}`;
}

function monthNav() {
  return `<button type="button" class="btn small" data-act="planner-month-prev" aria-label="Previous month">${icon('left', 13)} Prev</button>
      <button type="button" class="btn small" data-act="planner-month-today">This month</button>
      <button type="button" class="btn small" data-act="planner-month-next" aria-label="Next month">Next ${icon('right', 13)}</button>`;
}

function yearNav() {
  return `<button type="button" class="btn small" data-act="planner-year-prev" aria-label="Previous year">${icon('left', 13)} Prev year</button>
      <button type="button" class="btn small" data-act="planner-year-today">This year</button>
      <button type="button" class="btn small" data-act="planner-year-next" aria-label="Next year">Next year ${icon('right', 13)}</button>`;
}

function miniMonthHtml(state, month, todayKey, opts = {}) {
  const year = Number(month.slice(0, 4));
  const monthIndex = Number(month.slice(5, 7)) - 1;
  const grid = monthGrid(year, monthIndex);
  const cells = grid.map((key) => {
    const inMonth = key.slice(0, 7) === month;
    const dots = opts.dots ? tasksDueOn(state.tasks, key).slice(0, 3).map((t) => `<i class="mini-dot ${t.done ? 'done' : esc(t.priority || 'medium')}"></i>`).join('') : '';
    return `<button type="button" class="mini-cal-day pp-day${inMonth ? '' : ' out'}" data-act="planner-open-day" data-key="${key}" aria-label="${esc(formatDayLong(key))} — open daily page">
        <span class="${key === todayKey ? 'today-mark' : ''}">${Number(key.slice(8, 10))}</span>
        ${opts.dots ? `<span class="mini-dots">${dots}</span>` : ''}
      </button>`;
  }).join('');
  return `<div class="mini-cal-grid pp-mini${opts.compact ? ' compact' : ''}">
      ${WEEKDAYS_MON.map((d) => `<span class="mini-cal-dow">${d}</span>`).join('')}
      ${cells}
    </div>`;
}

/* ---------------------------------------------------------------- index */

export function viewIndex(ctx) {
  const { state, todayKey } = ctx;
  const pages = normalizePlannerPages(state.plannerPages);
  const year = String(todayKey).slice(0, 4);
  const month = monthKeyOf(todayKey);
  const sum = plannerPagesSummary(pages, todayKey);
  const monthLinks = MONTHS_LONG.map((name, i) => {
    const key = `${year}-${String(i + 1).padStart(2, '0')}`;
    const active = key === month;
    return `<button type="button" class="pi-month${active ? ' on' : ''}" data-act="planner-open-month" data-month="${key}"${active ? ' aria-current="true"' : ''}>${esc(name)}</button>`;
  }).join('');
  const links = (items) => items.map(([id, label, hint]) => `<button type="button" class="pi-link" data-nav="${id}">
      <span class="pi-link-text"><b>${esc(label)}</b>${hint ? `<small>${esc(hint)}</small>` : ''}</span>${icon('right', 13)}
    </button>`).join('');

  const bySection = {};
  for (const page of pages.custom) (bySection[page.section] = bySection[page.section] || []).push(page);
  const customList = pages.custom.length
    ? Object.entries(bySection).map(([section, list]) => `<div class="pi-custom-group">
        <span class="pi-custom-sec">${esc(section)}</span>
        ${list.map((p) => `<button type="button" class="pi-link pi-custom-link" data-act="planner-open-custom" data-id="${esc(p.id)}">
          <span class="pi-link-text"><b>${esc(p.title)}</b><small>${esc(customTemplate(p.template).label)}</small></span>${icon('right', 13)}
        </button>`).join('')}
      </div>`).join('')
    : '<div class="hint">No custom pages yet. Add one on the Custom pages sheet.</div>';

  return `${pageHead(
    'Plan · Planner index',
    'Planner Index',
    'Every page and section in one place. Pick any link to open that sheet.',
  )}
    ${pagesTabs('index')}
    <div class="pi-grid">
      <section class="card pi-card pi-card-months">
        <div class="card-head"><span class="card-title">${icon('calendar', 15)} Monthly planner</span><span class="hint" style="margin-left:auto">${esc(year)}</span></div>
        <div class="pi-months">${monthLinks}</div>
      </section>

      <section class="card pi-card">
        <div class="card-head"><span class="card-title">${icon('star', 15)} Year &amp; reviews</span></div>
        <div class="pi-links">
          ${links([
            ['year', 'Year overview', 'Year calendar, word of the year and top 3 goals'],
            ['yearlygoals', 'Yearly goals', 'Word for the year, how to feel and 7 life areas'],
            ['yearlyreview', 'Yearly review', 'Top 5 wins, lessons and goals for next year'],
            ['letter', 'Letter to myself', 'Write to your future self and pick an open date'],
            ['quarterly', 'Quarterly overview', 'Theme and goals for Q1 to Q4'],
            ['monthplanner', 'Monthly planner', 'To-dos, mini calendar, week links and notes'],
            ['budget', 'Budget planner', `Balance this month ${fmtMoney(sum.budgetBalance)}`],
            ['monthreview', 'Monthly review', 'Look back and set the focus for next month'],
          ])}
        </div>
      </section>

      <section class="card pi-card">
        <div class="card-head"><span class="card-title">${icon('sun', 15)} Daily &amp; weekly</span></div>
        <div class="pi-links">
          ${links([
            ['daily', 'Daily page', 'Top 3 priorities, hourly plan and notes'],
            ['weekly', 'Weekly page', 'Week plan, priorities and next week'],
            ['calendar', 'Calendar', 'Month grid with events, tasks and thoughts'],
            ['tasks', 'Tasks', 'All tasks with due dates and filters'],
            ['track', 'Task tracker', 'Kanban board for every task stage'],
            ['timer', 'Focus timer', 'Focus and break timer with session log'],
          ])}
        </div>
      </section>

      <section class="card pi-card">
        <div class="card-head"><span class="card-title">${icon('tasks', 15)} Workday</span></div>
        <div class="pi-links">
          ${links([
            ['workday', 'Workday planner', 'Overview of every workday sheet'],
            ['matrix', 'Priority matrix', 'Do first, schedule, delegate, eliminate'],
            ['slots', '15-min schedule', 'Lines every 15 minutes from 07:00'],
            ['meetings', 'Meeting notes', 'Discussion, takeaways and action items'],
            ['projects', 'Project planner', 'Objective, tasks, milestones and budget'],
            ['breakdown', 'Task breakdown', 'Big task split into timed steps'],
            ['deadlines', 'Deadline tracker', 'Deadlines sorted by date'],
            ['weeklyreview', 'Weekly review', 'Wins, challenges, lessons and next week'],
          ])}
        </div>
      </section>

      <section class="card pi-card">
        <div class="card-head"><span class="card-title">${icon('notes', 15)} Notes &amp; templates</span></div>
        <div class="pi-links">
          ${links([
            ['notes', 'Notes', 'All notes with tags and search'],
            ['notetemplates', 'Note templates', 'Plain, lined, grid, table and graph paper'],
            ['flashcards', 'Flashcards', 'Decks and review cards'],
            ['progress', 'Progress', 'Grades, goals and study stats'],
          ])}
        </div>
      </section>

      <section class="card pi-card">
        <div class="card-head"><span class="card-title">${icon('heart', 15)} Life &amp; more</span></div>
        <div class="pi-links">
          ${links([
            ['life', 'Life planner', 'Life goals, journal, trips and learning'],
            ['habits', 'Habit tracker', 'Daily habit grid'],
            ['health', 'Health & fitness', 'Measurements, workouts and check-ins'],
            ['healthtrackers', 'Health trackers', 'Sleep, water, mood and meal tracking'],
            ['gym', 'Gym log', 'Workouts, what you did and weekly goals'],
            ['journal', 'Journal', 'Daily diary with dashboard data and notes'],
            ['productivity', 'Productivity', 'Priorities, to-do, routine and goals'],
            ['covers', 'Covers', 'Pick a planner cover'],
            ['backup', 'Settings & backup', 'Export or restore your planner'],
          ])}
        </div>
      </section>

      <section class="card pi-card">
        <div class="card-head"><span class="card-title">${icon('book', 15)} Lifestyle &amp; home</span></div>
        <div class="pi-links">
          ${links([
            ['readinglist', 'Reading list', 'Books to read, reading and finished'],
            ['bucketlist', 'Bucket list', 'Things to do, see and learn'],
            ['birthdays', 'Birthdays & dates', 'Upcoming birthdays and important days'],
            ['selfcare', 'Self-care', 'Weekly self-care checklist'],
            ['cleaning', 'Cleaning planner', 'Daily, weekly and monthly tasks by room'],
            ['grocery', 'Grocery list', 'What to buy this week'],
            ['bills', 'Bill tracker', 'Monthly bills, due days and what is left'],
          ])}
        </div>
      </section>

      <section class="card pi-card pi-card-custom">
        <div class="card-head">
          <span class="card-title">${icon('edit', 15)} Custom pages</span>
          <button type="button" class="card-link" data-nav="custompages">Manage ${icon('right', 13)}</button>
        </div>
        ${customList}
        <div class="hint">Custom pages sit in sections like Personal, Education or Work.</div>
      </section>
    </div>`;
}

/* ------------------------------------------------------- monthly planner */

export function viewMonthPlanner(ctx) {
  const { state, todayKey, ui } = ctx;
  const pages = normalizePlannerPages(state.plannerPages);
  const month = selectedMonth(ctx);
  const data = pages.months[month] || { todos: [], notes: '' };
  const open = data.todos.filter((t) => !t.done).length;
  const lastDay = addDays(addMonths(monthStart(month), 1), -1);
  const weeks = [];
  for (let wk = startOfWeek(monthStart(month)); wk <= lastDay; wk = addDays(wk, 7)) weeks.push(wk);

  const todoRows = data.todos.length ? data.todos.map((t) => `<div class="wd-item${t.done ? ' done' : ''}">
      <button type="button" class="task-check${t.done ? ' on' : ''}" data-act="pp-month-todo-toggle" data-month="${month}" data-id="${esc(t.id)}" aria-pressed="${t.done ? 'true' : 'false'}" aria-label="${t.done ? 'Reopen' : 'Complete'} to-do: ${esc(t.text)}">${icon('check', 11)}</button>
      <span class="wd-item-text">${esc(t.text)}</span>
      <button type="button" class="icon-btn tiny" data-act="pp-month-todo-del" data-month="${month}" data-id="${esc(t.id)}" title="Remove to-do" aria-label="Remove to-do ${esc(t.text)}">${icon('trash', 12)}</button>
    </div>`).join('') : '<div class="hint wd-empty-line">No month to-dos yet.</div>';
  const weekLinks = weeks.map((wk) => `<button type="button" class="pp-week-link" data-act="planner-open-week" data-key="${wk}" title="Open the week of ${esc(formatDayMonth(wk))}">Wk ${esc(formatDayMonth(wk))}</button>`).join('');

  return `${pageHead(
    'Pages · Monthly planner',
    monthLabel(month),
    `${pl(open, 'open to-do')} · ${data.todos.length} total. Pick a day on the calendar to open its daily page.`,
    monthNav(),
  )}
    ${pagesTabs('monthplanner')}
    <div class="pp-month-layout">
      <section class="card">
        <div class="card-head"><span class="card-title">${icon('tasks', 15)} To-dos for ${esc(monthLabel(month))}</span><span class="hint" style="margin-left:auto">${open} open</span></div>
        <div class="wd-items">${todoRows}</div>
        <form class="quick-add wd-add" data-form="pp-month-todo" data-month="${month}">
          <input class="input small wd-grow" name="text" placeholder="Add a to-do for this month…" maxlength="160" required autocomplete="off" aria-label="New to-do for ${esc(monthLabel(month))}" />
          <button type="submit" class="btn small" aria-label="Add month to-do">${icon('plus', 12)}</button>
        </form>
      </section>

      <section class="card">
        <div class="card-head"><span class="card-title">${icon('calendar', 15)} Mini calendar</span><span class="hint" style="margin-left:auto">Click a day for the daily page</span></div>
        ${miniMonthHtml(state, month, todayKey, { dots: true })}
        <div class="pp-week-links" aria-label="Weeks in this month">${weekLinks}</div>
      </section>
    </div>
    <section class="card pp-notes-card">
      <div class="card-head"><span class="card-title">${icon('notes', 15)} Notes for ${esc(monthLabel(month))}</span></div>
      <textarea class="input small wd-textarea pp-month-notes" data-pp-month-notes data-month="${month}" rows="5" maxlength="2000" placeholder="Plans, reminders and notes for this month…" aria-label="Notes for ${esc(monthLabel(month))}">${esc(data.notes)}</textarea>
    </section>`;
}

/* --------------------------------------------------------- budget planner */

export function viewBudget(ctx) {
  const { state } = ctx;
  const pages = normalizePlannerPages(state.plannerPages);
  const month = selectedMonth(ctx);
  const budget = pages.budgets[month] || { income: [], expenses: [] };
  const totals = budgetTotals(budget);

  const rowsHtml = (kind, rows, label) => {
    const list = rows.length ? rows.map((r) => `<div class="pp-budget-row">
        <input class="input small pp-budget-label" data-pp-budget="${kind}" data-month="${month}" data-id="${esc(r.id)}" data-field="label" value="${esc(r.label)}" maxlength="80" aria-label="${label} label" autocomplete="off" />
        <span class="pp-money"><span>£</span><input class="input small pp-budget-amount" data-pp-budget="${kind}" data-month="${month}" data-id="${esc(r.id)}" data-field="amount" type="number" min="0" step="0.01" inputmode="decimal" value="${esc(r.amount)}" aria-label="${label} amount" /></span>
        <button type="button" class="icon-btn tiny" data-act="pp-budget-del" data-kind="${kind}" data-month="${month}" data-id="${esc(r.id)}" title="Remove row" aria-label="Remove ${esc(r.label)}">${icon('trash', 12)}</button>
      </div>`).join('') : `<div class="hint wd-empty-line">No ${label.toLowerCase()} rows yet.</div>`;
    return `<section class="card wd-doc">
        <div class="card-head">
          <span class="card-title">${icon(kind === 'income' ? 'plus' : 'progress', 15)} ${esc(label)}</span>
          <span class="hint" style="margin-left:auto">${fmtMoney(kind === 'income' ? totals.income : totals.expenses)}</span>
        </div>
        <div class="pp-budget-list">${list}</div>
        <form class="quick-add wd-add" data-form="pp-budget-add" data-kind="${kind}" data-month="${month}">
          <input class="input small wd-grow" name="label" placeholder="Add ${esc(label.toLowerCase())}…" maxlength="80" required autocomplete="off" aria-label="New ${label.toLowerCase()} label" />
          <span class="pp-money"><span>£</span><input class="input small pp-budget-amount" name="amount" type="number" min="0" step="0.01" inputmode="decimal" placeholder="0.00" aria-label="${label} amount" /></span>
          <button type="submit" class="btn small" aria-label="Add ${label.toLowerCase()}">${icon('plus', 12)}</button>
        </form>
      </section>`;
  };

  return `${pageHead(
    'Pages · Budget planner',
    `Budget Planner · ${monthLabel(month)}`,
    `Track income and expenses for the month. Balance: ${fmtMoney(totals.balance)}.`,
    monthNav(),
  )}
    ${pagesTabs('budget')}
    <div class="grid stats-4 pp-budget-stats">
      <div class="card stat">
        <div class="stat-top"><span>Income</span>${icon('plus', 16)}</div>
        <div class="stat-val">${fmtMoney(totals.income)}</div>
        <div class="stat-sub">${pl(budget.income.length, 'income row')}</div>
      </div>
      <div class="card stat">
        <div class="stat-top"><span>Expenses</span>${icon('progress', 16)}</div>
        <div class="stat-val">${fmtMoney(totals.expenses)}</div>
        <div class="stat-sub">${pl(budget.expenses.length, 'expense row')}</div>
      </div>
      <div class="card stat">
        <div class="stat-top"><span>Balance</span>${icon('calculator', 16)}</div>
        <div class="stat-val${totals.balance < 0 ? ' pp-neg' : totals.balance > 0 ? ' pp-pos' : ''}">${fmtMoney(totals.balance)}</div>
        <div class="stat-sub">${totals.balance < 0 ? 'Spending is above income.' : 'Income left after expenses.'}</div>
      </div>
      <div class="card stat">
        <div class="stat-top"><span>Month</span>${icon('calendar', 16)}</div>
        <div class="stat-val pp-month-val">${esc(MONTHS_SHORT[Number(month.slice(5, 7)) - 1])} ${esc(month.slice(0, 4))}</div>
        <div class="stat-sub">Use Prev and Next to change month.</div>
      </div>
    </div>
    <div class="wd-two-col">${rowsHtml('income', budget.income, 'Income')}${rowsHtml('expenses', budget.expenses, 'Expenses')}</div>`;
}

/* ---------------------------------------------------------- monthly review */

export function viewMonthReview(ctx) {
  const { state } = ctx;
  const pages = normalizePlannerPages(state.plannerPages);
  const month = selectedMonth(ctx);
  const r = reviewFor(pages, month);
  const stars = [1, 2, 3, 4, 5].map((n) => `<button type="button" class="pp-star${n <= r.rating ? ' on' : ''}" data-act="pp-review-rating" data-month="${month}" data-value="${n}" aria-pressed="${n <= r.rating ? 'true' : 'false'}" aria-label="Rate ${n} of 5">${icon('star', 18)}</button>`).join('');
  const box = (field, label, placeholder) => `<label class="wd-field"><span>${esc(label)}</span>
      <textarea class="input small wd-textarea" data-pp-review-field="${field}" data-month="${month}" rows="3" maxlength="2000" placeholder="${esc(placeholder)}">${esc(r[field] || '')}</textarea>
    </label>`;
  return `${pageHead(
    'Pages · Monthly review',
    `Monthly Review · ${monthLabel(month)}`,
    'Look back at the month, then choose one clear focus for the next one.',
    monthNav(),
  )}
    ${pagesTabs('monthreview')}
    <div class="wd-two-col">
      <section class="card wd-doc">
        <div class="card-head"><span class="card-title">${icon('star', 15)} How was the month?</span></div>
        <div class="pp-rating-row">
          <div class="pp-stars" role="group" aria-label="Month rating">${stars}</div>
          <span class="hint">${r.rating ? `${r.rating} of 5` : 'Not rated yet'}</span>
        </div>
        ${box('achievements', 'Achievements', 'What did you finish or move forward?')}
        ${box('challenges', 'Challenges', 'What was hard this month?')}
      </section>
      <section class="card wd-doc">
        <div class="card-head"><span class="card-title">${icon('spark', 15)} Looking forward</span></div>
        ${box('gratitude', 'Gratitude', 'Who or what helped you?')}
        ${box('changes', 'What to change', 'One thing to do differently next month…')}
        <label class="wd-field"><span>Focus for next month</span>
          <input class="input small" data-pp-review-field="focus" data-month="${month}" value="${esc(r.focus)}" maxlength="160" placeholder="One clear focus…" autocomplete="off" />
        </label>
      </section>
    </div>
    <section class="card wd-doc">
      <div class="card-head"><span class="card-title">${icon('notes', 15)} Notes</span></div>
      <label class="wd-field"><span class="sr-only">Notes</span>
        <textarea class="input small wd-textarea" data-pp-review-field="notes" data-month="${month}" rows="4" maxlength="2000" placeholder="Anything else to remember…">${esc(r.notes || '')}</textarea>
      </label>
    </section>`;
}

/* ---------------------------------------------------------- quarterly view */

export function viewQuarterly(ctx) {
  const { state } = ctx;
  const pages = normalizePlannerPages(state.plannerPages);
  const year = selectedYear(ctx);
  const cards = [1, 2, 3, 4].map((q) => {
    const data = quarterFor(pages, year, q);
    const goals = data.goals.map((g, i) => `<label class="wd-num-row">
        <span class="wd-num">${i + 1}</span>
        <input class="input small" data-pp-quarter="${q}" data-year="${year}" data-field="goal" data-index="${i}" value="${esc(g)}" placeholder="Quarter goal ${i + 1}…" maxlength="140" autocomplete="off" aria-label="Q${q} goal ${i + 1}" />
      </label>`).join('');
    return `<section class="card wd-doc">
        <div class="wd-doc-head">
          ${icon('progress', 15)}
          <b class="pp-quarter-title">Q${q} · ${esc(QUARTER_MONTHS[q - 1])}</b>
        </div>
        <label class="wd-field"><span>Theme</span>
          <input class="input small" data-pp-quarter="${q}" data-year="${year}" data-field="theme" value="${esc(data.theme)}" maxlength="140" placeholder="A short theme for the quarter…" autocomplete="off" />
        </label>
        <div class="wd-field"><span>Top 3 goals</span><div class="wd-num-list">${goals}</div></div>
        <label class="wd-field"><span>Notes</span>
          <textarea class="input small wd-textarea" data-pp-quarter="${q}" data-year="${year}" data-field="notes" rows="2" maxlength="2000" placeholder="Notes for this quarter…">${esc(data.notes)}</textarea>
        </label>
      </section>`;
  }).join('');
  return `${pageHead(
    'Pages · Quarterly overview',
    `Quarterly Overview · ${year}`,
    'Set one theme and up to three goals for each quarter. Use Prev and Next to change year.',
    yearNav(),
  )}
    ${pagesTabs('quarterly')}
    <div class="pp-quarter-grid">${cards}</div>`;
}

/* --------------------------------------------------------------- year view */

export function viewYear(ctx) {
  const { state, todayKey, ui } = ctx;
  const pages = normalizePlannerPages(state.plannerPages);
  const year = selectedYear(ctx);
  const y = yearFor(pages, year);
  const goals = y.goals.map((g, i) => `<label class="wd-num-row">
      <span class="wd-num">${i + 1}</span>
      <input class="input small" data-pp-year="${year}" data-field="goal" data-index="${i}" value="${esc(g)}" placeholder="Year goal ${i + 1}…" maxlength="140" autocomplete="off" aria-label="Year goal ${i + 1}" />
    </label>`).join('');
  const todayMonth = monthKeyOf(todayKey);
  const months = MONTHS_LONG.map((name, i) => {
    const key = `${year}-${String(i + 1).padStart(2, '0')}`;
    const monthData = pages.months[key];
    const open = monthData ? monthData.todos.filter((t) => !t.done).length : 0;
    const active = key === todayMonth && year === String(todayKey).slice(0, 4);
    return `<section class="card pp-year-month${active ? ' on' : ''}">
        <button type="button" class="pp-year-month-head" data-act="planner-open-month" data-month="${key}" title="Open the ${esc(name)} planner">${esc(name)} ${icon('right', 12)}</button>
        ${miniMonthHtml(state, key, todayKey, { compact: true })}
        <span class="hint pp-year-month-stat">${open ? `${pl(open, 'open to-do')}` : 'Open month'}</span>
      </section>`;
  }).join('');
  return `${pageHead(
    'Pages · Year overview',
    `Year Overview · ${year}`,
    'Your year at a glance: word of the year, top 3 goals and a calendar of every month. Pick a day to open its daily page, or a month name to open that month.',
    yearNav(),
  )}
    ${pagesTabs('year')}
    <div class="wd-two-col">
      <section class="card wd-doc">
        <div class="card-head"><span class="card-title">${icon('star', 15)} Word of the year</span></div>
        <label class="wd-field"><span>One word</span>
          <input class="input small pp-word-input" data-pp-year="${year}" data-field="word" value="${esc(y.word)}" maxlength="60" placeholder="e.g. Focus" autocomplete="off" />
        </label>
        <label class="wd-field"><span>Notes</span>
          <textarea class="input small wd-textarea" data-pp-year="${year}" data-field="notes" rows="3" maxlength="2000" placeholder="Anything to remember about this year…">${esc(y.notes)}</textarea>
        </label>
      </section>
      <section class="card wd-doc">
        <div class="card-head"><span class="card-title">${icon('target', 15)} Top 3 goals</span></div>
        <div class="wd-num-list">${goals}</div>
      </section>
    </div>
    <div class="pp-year-grid">${months}</div>`;
}

/* ---------------------------------------------------------- note templates */

export function viewNoteTemplates(ctx) {
  const cards = NOTE_PAPERS.map((tpl) => `<section class="card pp-tpl-card">
      <div class="pp-paper-preview pp-paper-${tpl.id}" aria-hidden="true"><span class="pp-paper-lines"></span></div>
      <div class="pp-tpl-body">
        <b>${esc(tpl.label)}</b>
        <small>${esc(tpl.desc)}</small>
        <button type="button" class="btn small" data-act="note-template-new" data-paper="${tpl.id}">${icon('plus', 13)} Start ${esc(tpl.label.toLowerCase())} note</button>
      </div>
    </section>`).join('');
  const structured = NOTE_TEMPLATES.map((tpl) => `<section class="card nt-card">
      <div class="nt-head">
        <span class="nt-icon">${icon('doc', 16)}</span>
        <div><b>${esc(tpl.label)}</b><small>${esc(tpl.desc)}</small></div>
      </div>
      <div class="nt-preview nt-paper-${esc(tpl.paper)}" aria-hidden="true">${tpl.body}</div>
      <button type="button" class="btn small" data-act="note-template-new" data-template="${esc(tpl.id)}">${icon('plus', 13)} Start ${esc(tpl.label.toLowerCase())}</button>
    </section>`).join('');
  return `${pageHead(
    'Pages · Note templates',
    'Notes Templates',
    'Start a note on the paper you need, or pick a structured template with headings and prompts ready to fill in. Every change saves as you type.',
  )}
    ${pagesTabs('notetemplates')}
    <h2 class="nt-section-title">Structured templates</h2>
    <div class="nt-grid">${structured}</div>
    <h2 class="nt-section-title">Paper styles</h2>
    <div class="pp-tpl-grid">${cards}</div>
    <div class="mock-note">${icon('info', 15)}<span>You can change the paper style of any note with the Paper picker in the Notes editor.</span></div>`;
}

/* ----------------------------------------------------------- custom pages */

function customOptions(list, current) {
  return list.map((x) => `<option value="${esc(x.id)}"${x.id === current ? ' selected' : ''}>${esc(x.label)}</option>`).join('');
}

function customTemplateHtml(p) {
  const t = customTemplate(p.template);
  const f = p.fields || {};
  const id = esc(p.id);
  const area = (key, label, rows = 5, placeholder = '') => `<label class="wd-field pp-tpl-field"><span>${esc(label)}</span><textarea class="input small wd-textarea" data-pp-custom-field="${key}" data-pp-page="${id}" rows="${rows}" maxlength="1200" placeholder="${esc(placeholder)}">${esc(f[key] || '')}</textarea></label>`;
  if (t.kind === 'cornell') {
    return `<div class="pp-tpl-cornell">
        <div class="pp-tpl-cue">${area('cue', 'Cues & questions', 8, 'Key words and questions…')}</div>
        <div class="pp-tpl-notes">${area('notes', 'Notes', 8, 'Write your notes here…')}</div>
        <div class="pp-tpl-summary">${area('summary', 'Summary', 3, 'Sum up the page in a few lines…')}</div>
      </div>`;
  }
  if (t.kind === 'cols') {
    const n = t.cols === 3 ? 3 : 2;
    return `<div class="pp-tpl-cols cols-${n}">${Array.from({ length: n }, (_, i) => area(`c${i + 1}`, `Column ${i + 1}`, 8, 'Write here…')).join('')}</div>`;
  }
  if (t.kind === 'quad') {
    const labels = ['Top left', 'Top right', 'Bottom left', 'Bottom right'];
    return `<div class="pp-tpl-quad">${['q1', 'q2', 'q3', 'q4'].map((k, i) => area(k, labels[i], 5, 'Write here…')).join('')}</div>`;
  }
  if (t.kind === 'table') {
    const head = Array.isArray(f.head) ? f.head : [];
    const rows = Array.isArray(f.rows) ? f.rows : [];
    const headHtml = Array.from({ length: TABLE_COLS }, (_, c) => `<input class="input small pp-tpl-th" data-pp-custom-field="head" data-index="${c}" data-pp-page="${id}" value="${esc(head[c] || '')}" placeholder="Column ${c + 1}" maxlength="60" autocomplete="off" aria-label="Column ${c + 1} title" />`).join('');
    const rowsHtml = Array.from({ length: TABLE_ROWS }, (_, r) => `<div class="pp-tpl-tr">${Array.from({ length: TABLE_COLS }, (_, c) => `<input class="input small" data-pp-custom-cell="1" data-row="${r}" data-col="${c}" data-pp-page="${id}" value="${esc((rows[r] && rows[r][c]) || '')}" maxlength="80" autocomplete="off" aria-label="Row ${r + 1} column ${c + 1}" />`).join('')}</div>`).join('');
    return `<div class="pp-tpl-table"><div class="pp-tpl-tr pp-tpl-head">${headHtml}</div>${rowsHtml}</div>`;
  }
  if (t.kind === 'checklist') {
    const items = Array.isArray(f.items) ? f.items : [];
    const rows = Array.from({ length: CHECKLIST_COUNT }, (_, i) => {
      const it = items[i] || { text: '', done: false };
      return `<div class="pp-tpl-check${it.done ? ' done' : ''}">
          <button type="button" class="task-check${it.done ? ' on' : ''}" data-act="pp-custom-check" data-id="${id}" data-index="${i}" aria-pressed="${it.done ? 'true' : 'false'}" aria-label="${it.done ? 'Reopen' : 'Complete'} item ${i + 1}">${icon('check', 11)}</button>
          <input class="pp-tpl-check-input" data-pp-custom-check-text="1" data-index="${i}" data-pp-page="${id}" value="${esc(it.text || '')}" placeholder="Task ${i + 1}…" maxlength="120" autocomplete="off" aria-label="Checklist item ${i + 1}" />
        </div>`;
    }).join('');
    return `<div class="pp-tpl-checklist">${rows}</div>`;
  }
  if (t.kind === 'weekly') {
    const days = Array.isArray(f.days) ? f.days : [];
    const cols = WEEK_DAYS.map((d, i) => `<label class="wd-field pp-tpl-day"><span>${d}</span><textarea class="input small wd-textarea" data-pp-custom-field="days" data-index="${i}" data-pp-page="${id}" rows="6" maxlength="400" placeholder="Plan…">${esc(days[i] || '')}</textarea></label>`).join('');
    return `<div class="pp-tpl-week">${cols}</div>${area('notes', 'Notes', 3, 'Anything for the week…')}`;
  }
  if (t.kind === 'routine') {
    return `<div class="pp-tpl-cols cols-3">${area('morning', 'Morning', 6, 'Start the day…')}${area('afternoon', 'Afternoon', 6, 'Midday plan…')}${area('evening', 'Evening', 6, 'Wind down…')}</div>`;
  }
  if (t.kind === 'challenge') {
    const days = Array.isArray(f.days) ? f.days : [];
    const boxes = Array.from({ length: CHALLENGE_DAYS }, (_, i) => `<button type="button" class="pp-tpl-daybox${days[i] ? ' on' : ''}" data-act="pp-custom-day" data-id="${id}" data-index="${i}" aria-pressed="${days[i] ? 'true' : 'false'}" aria-label="Day ${i + 1}">${days[i] ? icon('check', 12) : `<small>${i + 1}</small>`}</button>`).join('');
    return `<label class="wd-field pp-tpl-field"><span>Challenge</span><input class="input small" data-pp-custom-field="goal" data-pp-page="${id}" value="${esc(f.goal || '')}" placeholder="e.g. 30 days of walking" maxlength="120" autocomplete="off" /></label>
      <div class="pp-tpl-challenge">${boxes}</div>`;
  }
  if (t.kind === 'level10') {
    const ratings = Array.isArray(f.ratings) ? f.ratings : [];
    const rows = LEVEL10_AREAS.map((name, i) => `<div class="pp-tpl-l10-row">
        <span class="pp-tpl-l10-label">${esc(name)}</span>
        <input class="pp-tpl-l10-range" type="range" min="0" max="10" step="1" data-pp-custom-rating="1" data-index="${i}" data-pp-page="${id}" value="${Number(ratings[i]) || 0}" aria-label="${esc(name)} rating" />
        <b class="pp-tpl-l10-val">${Number(ratings[i]) || 0}</b>
      </div>`).join('');
    return `<div class="pp-tpl-level10">${rows}</div>`;
  }
  if (t.kind === 'kanban') {
    return `<div class="pp-tpl-cols cols-3">${area('todo', 'To do', 7, 'One task per line…')}${area('doing', 'Doing', 7, 'In progress…')}${area('done', 'Done', 7, 'Finished…')}</div>`;
  }
  if (t.kind === 'photo') {
    const captions = Array.isArray(f.captions) ? f.captions : [];
    const frames = Array.from({ length: PHOTO_COUNT }, (_, i) => `<div class="pp-tpl-photo">
        <div class="pp-tpl-frame">${icon('sun', 22)}</div>
        <input class="input small" data-pp-custom-field="captions" data-index="${i}" data-pp-page="${id}" value="${esc(captions[i] || '')}" placeholder="Caption ${i + 1}…" maxlength="80" autocomplete="off" aria-label="Photo caption ${i + 1}" />
      </div>`).join('');
    return `<div class="pp-tpl-photos">${frames}</div>`;
  }
  return `<label class="wd-field"><span>Page</span>
      <textarea class="input small wd-textarea pp-custom-body" data-pp-custom="${id}" data-field="body" rows="8" maxlength="6000" placeholder="Write anything for this page…">${esc(p.body || '')}</textarea>
    </label>`;
}

export function viewCustomPages(ctx) {
  const { state, ui } = ctx;
  const pages = normalizePlannerPages(state.plannerPages);
  const selected = ui.customPageId || '';
  const datalist = `<datalist id="pp-sections">${PAGE_SECTIONS.map((s) => `<option value="${esc(s)}"></option>`).join('')}</datalist>`;
  const addForm = `<form class="card wd-addbar" data-form="pp-custom-add">
      <div class="wd-addbar-title">${icon('plus', 13)} New custom page</div>
      <div class="wd-addbar-row">
        <input class="input small wd-grow" name="title" placeholder="Page title (e.g. Reading list)" maxlength="80" required autocomplete="off" aria-label="Custom page title" />
        <input class="input small" name="section" list="pp-sections" placeholder="Section" maxlength="40" autocomplete="off" aria-label="Custom page section" />
        <select class="input small" name="template" aria-label="Page template">${customOptions(CUSTOM_TEMPLATES, 'blank')}</select>
        <button type="submit" class="btn small primary">${icon('plus', 12)} Add page</button>
      </div>
    </form>${datalist}`;
  const paperList = CUSTOM_PAPERS.map((id) => ({ id, label: id === 'plain' ? 'Plain' : id[0].toUpperCase() + id.slice(1) }));
  const cards = pages.custom.length ? pages.custom.map((p) => {
    const t = customTemplate(p.template);
    const paperClass = p.paper !== 'plain' ? ` pp-paper-${p.paper}` : '';
    return `<section class="card wd-doc pp-custom-card${p.id === selected ? ' on' : ''}" data-pp-custom-card="${esc(p.id)}">
      <div class="wd-doc-head">
        ${icon('edit', 15)}
        <input class="wd-title-input" data-pp-custom="${esc(p.id)}" data-field="title" value="${esc(p.title)}" maxlength="80" aria-label="Custom page title" autocomplete="off" />
        <input class="input small pp-custom-section" data-pp-custom="${esc(p.id)}" data-field="section" list="pp-sections" value="${esc(p.section)}" maxlength="40" placeholder="Section" aria-label="Section for ${esc(p.title)}" autocomplete="off" />
        <button type="button" class="icon-btn tiny" data-act="pp-custom-del" data-id="${esc(p.id)}" title="Remove custom page" aria-label="Remove custom page ${esc(p.title)}">${icon('trash', 13)}</button>
      </div>
      <div class="pp-custom-tools">
        <label class="pp-custom-tool"><span>Template</span><select class="input small" data-pp-custom-select="template" data-pp-page="${esc(p.id)}" aria-label="Template for ${esc(p.title)}">${customOptions(CUSTOM_TEMPLATES, p.template)}</select></label>
        <label class="pp-custom-tool"><span>Paper</span><select class="input small" data-pp-custom-select="paper" data-pp-page="${esc(p.id)}" aria-label="Paper for ${esc(p.title)}">${customOptions(paperList, p.paper)}</select></label>
        <label class="pp-custom-tool"><span>Border</span><select class="input small" data-pp-custom-select="border" data-pp-page="${esc(p.id)}" aria-label="Border for ${esc(p.title)}">${customOptions(BORDER_STYLES, p.border)}</select></label>
        <label class="pp-custom-tool"><span>Accent</span><select class="input small" data-pp-custom-select="accent" data-pp-page="${esc(p.id)}" aria-label="Accent colour for ${esc(p.title)}">${customOptions(ACCENTS, p.accent)}</select></label>
        <span class="pp-custom-kind">${esc(t.label)} · ${esc(t.desc)}</span>
      </div>
      <div class="pp-custom-canvas${paperClass}" style="--pp-accent:${accentColor(p.accent)}">
        ${borderHtml(p.border, p.accent)}
        ${customTemplateHtml(p)}
      </div>
    </section>`;
  }).join('') : '<div class="card empty">No custom pages yet. Add one above, then open it from the Planner Index.</div>';
  return `${pageHead(
    'Pages · Custom pages',
    'Custom Pages',
    `${pl(pages.custom.length, 'custom page')}. Pick a template, paper, border and accent colour. Open each page from the Planner Index.`,
  )}
    ${pagesTabs('custompages')}
    ${addForm}
    ${cards}`;
}
