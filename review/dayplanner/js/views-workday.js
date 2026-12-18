// Workday planner pages: an overview hub plus undated sheets for the priority
// matrix, 15-minute schedule, meeting notes, project planner, task breakdown,
// deadline tracker and weekly review. These pages read state only; actions.js
// makes every change.

import { icon } from './icons.js?v=20261217zo';
import {
  esc, addDays, startOfWeek, dateKey, formatDayMonth, formatDayLong, relativeDue,
} from './logic.js?v=20261217zo';
import { pl, PRIORITY_LABEL } from './views-core.js?v=20261217zo';
import {
  MATRIX_QUADRANTS, PROJECT_STATUSES, DEADLINE_PRIORITIES, SLOT_TIMES,
  normalizeWorkday, reviewFor, workdaySummary,
} from './workday.js?v=20261217zo';

const WORKDAY_TABS = [
  ['workday', 'Overview'],
  ['matrix', 'Priority matrix'],
  ['slots', '15-min schedule'],
  ['meetings', 'Meeting notes'],
  ['projects', 'Project planner'],
  ['breakdown', 'Task breakdown'],
  ['deadlines', 'Deadline tracker'],
  ['weeklyreview', 'Weekly review'],
];

function workdayTabs(active) {
  return `<nav class="wd-tabs" aria-label="Workday pages">${WORKDAY_TABS.map(([id, label]) => `<button type="button" class="wd-tab${id === active ? ' on' : ''}" data-nav="${id}"${id === active ? ' aria-current="page"' : ''}>${esc(label)}</button>`).join('')}</nav>`;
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

function validDay(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(value || '')) ? value : '';
}

/* --------------------------------------------------------------- overview */

export function viewWorkday(ctx) {
  const { state, todayKey } = ctx;
  const workday = normalizeWorkday(state.workday);
  const sum = workdaySummary(workday, todayKey);
  const sheets = [
    { n: 1, view: 'covers', title: 'Cover', desc: 'Pick the cover for your planner.', stat: 'Ten patterns' },
    { n: 2, view: 'calendar', title: 'Monthly overview', desc: 'Month grid with events, tasks and thoughts.', stat: 'Open the month view' },
    { n: 3, view: 'weekly', title: 'Weekly overview', desc: 'Week plan, priorities, reminders and next week.', stat: 'Open the week view' },
    { n: 4, view: 'daily', title: 'Daily work planner', desc: 'Top 3 priorities, hourly plan, tasks and notes.', stat: `${pl(sum.daySlots, 'slot')} set today` },
    { n: 5, view: 'slots', title: '15-minute schedule', desc: 'Plan the day in 15-minute lines from 07:00.', stat: `${pl(sum.daySlots, 'slot')} filled today` },
    { n: 6, view: 'matrix', title: 'Priority matrix', desc: 'Do first, schedule, delegate, eliminate.', stat: `${sum.matrixOpen} open items` },
    { n: 7, view: 'meetings', title: 'Meeting notes', desc: 'Discussion points, takeaways and action items.', stat: `${pl(sum.meetings, 'meeting')} · ${sum.meetingActionsOpen} open actions` },
    { n: 8, view: 'projects', title: 'Project planner', desc: 'Objective, tasks, milestones, people and budget.', stat: pl(sum.projectsOpen, 'active project') },
    { n: 9, view: 'breakdown', title: 'Task breakdown', desc: 'Break a big task into small timed steps.', stat: `${sum.stepsDone} of ${sum.stepsTotal} steps done` },
    { n: 10, view: 'deadlines', title: 'Deadline tracker', desc: 'Every deadline with its date and priority.', stat: `${sum.deadlinesOpen} open${sum.deadlinesLate ? ` · ${sum.deadlinesLate} late` : ''}` },
    { n: 11, view: 'weeklyreview', title: 'Weekly review', desc: 'Wins, challenges, lessons and next week.', stat: `${pl(sum.reviews, 'week')} saved` },
  ];
  const cards = sheets.map((s) => `<button type="button" class="wd-sheet" data-nav="${s.view}">
      <span class="wd-sheet-num">${s.n}</span>
      <span class="wd-sheet-body"><b>${esc(s.title)}</b><small>${esc(s.desc)}</small><em>${esc(s.stat)}</em></span>
      ${icon('right', 14)}
    </button>`).join('');
  return `${pageHead(
    'Workday · Overview',
    'Workday planner',
    'Undated pages you can use anytime. Pick a sheet to open it. Every sheet also sits in the Workday sidebar group.',
  )}
    ${workdayTabs('workday')}
    <div class="wd-sheet-grid">${cards}</div>`;
}

/* --------------------------------------------------------- priority matrix */

export function viewMatrix(ctx) {
  const { state } = ctx;
  const workday = normalizeWorkday(state.workday);
  const matrix = workday.matrix;
  const totalOpen = MATRIX_QUADRANTS.reduce((n, q) => n + matrix.quadrants[q.id].filter((i) => !i.done).length, 0);

  const quadHtml = (q) => {
    const items = matrix.quadrants[q.id];
    const open = items.filter((i) => !i.done).length;
    const rows = items.length ? items.map((item) => `<div class="wd-item${item.done ? ' done' : ''}">
        <button type="button" class="task-check${item.done ? ' on' : ''}" data-act="wd-matrix-toggle" data-q="${q.id}" data-id="${esc(item.id)}" aria-pressed="${item.done ? 'true' : 'false'}" aria-label="${item.done ? 'Reopen' : 'Complete'}: ${esc(item.text)}">${icon('check', 11)}</button>
        <span class="wd-item-text">${esc(item.text)}</span>
        <select class="input small wd-move-select" data-wd-matrix-move data-from="${q.id}" data-id="${esc(item.id)}" aria-label="Move ${esc(item.text)} to another box">${MATRIX_QUADRANTS.map((opt) => `<option value="${opt.id}"${opt.id === q.id ? ' selected' : ''}>${opt.num} ${esc(opt.label)}</option>`).join('')}</select>
        <button type="button" class="icon-btn tiny" data-act="wd-matrix-del" data-q="${q.id}" data-id="${esc(item.id)}" title="Remove item" aria-label="Remove ${esc(item.text)}">${icon('trash', 12)}</button>
      </div>`).join('') : '<div class="hint wd-empty-line">Nothing here yet.</div>';
    return `<section class="card wd-matrix-card wd-q-${q.id}">
        <div class="wd-q-head">
          <span class="wd-q-num">${q.num}</span>
          <div class="wd-q-title"><b>${esc(q.label)}</b><small>${esc(q.hint)}</small></div>
          <span class="wd-q-count">${open} open</span>
        </div>
        <div class="wd-items">${rows}</div>
        <form class="quick-add wd-add" data-form="wd-matrix-add" data-q="${q.id}">
          <input class="input small" name="text" placeholder="Add to ${esc(q.label.toLowerCase())}…" maxlength="160" autocomplete="off" required aria-label="Add item to ${esc(q.label)}" />
          <button type="submit" class="btn small" aria-label="Add item to ${esc(q.label)}">${icon('plus', 12)}</button>
        </form>
      </section>`;
  };

  const prioHtml = matrix.priorities.map((text, i) => `<label class="wd-num-row">
      <span class="wd-num">${i + 1}</span>
      <input class="input small" data-wd-matrix-field="priority" data-index="${i}" value="${esc(text)}" placeholder="Top priority ${i + 1}…" maxlength="120" autocomplete="off" aria-label="Top priority ${i + 1}" />
    </label>`).join('');

  return `${pageHead(
    'Workday · Priority matrix',
    'Priority Matrix',
    `${totalOpen} open ${totalOpen === 1 ? 'item' : 'items'} across four boxes. Move items any time with the box picker.`,
  )}
    ${workdayTabs('matrix')}
    <section class="card wd-topcard">
      <div class="wd-meta-row">
        <label class="wd-field wd-grow"><span>Goal / Focus</span>
          <input class="input small" data-wd-matrix-field="goal" value="${esc(matrix.goal)}" placeholder="What matters most?" maxlength="160" autocomplete="off" />
        </label>
        <label class="wd-field"><span>Date</span>
          <input class="input small" type="date" data-wd-matrix-field="date" value="${esc(matrix.date)}" />
        </label>
      </div>
    </section>
    <div class="wd-matrix-grid">${MATRIX_QUADRANTS.map(quadHtml).join('')}</div>
    <div class="wd-two-col">
      <section class="card">
        <div class="card-head"><span class="card-title">${icon('star', 15)} Top 3 priorities</span></div>
        <div class="wd-num-list">${prioHtml}</div>
      </section>
      <section class="card">
        <div class="card-head"><span class="card-title">${icon('notes', 15)} Notes</span></div>
        <label class="wd-field"><span class="sr-only">Notes</span>
          <textarea class="input small wd-textarea" data-wd-matrix-field="notes" rows="5" maxlength="1000" placeholder="Notes for this matrix…">${esc(matrix.notes)}</textarea>
        </label>
      </section>
    </div>`;
}

/* --------------------------------------------------------- 15-min schedule */

export function viewSlots(ctx) {
  const { state, ui, todayKey } = ctx;
  const workday = normalizeWorkday(state.workday);
  const day = validDay(ui.workdaySlotDay) || todayKey;
  const filled = workday.schedule.days[day] || {};
  const count = Object.keys(filled).length;
  const now = new Date();
  const nowTime = day === dateKey(now)
    ? `${String(now.getHours()).padStart(2, '0')}:${String(Math.floor(now.getMinutes() / 15) * 15).padStart(2, '0')}`
    : '';
  const rows = SLOT_TIMES.map((time) => `<label class="wd-slot${filled[time] ? ' filled' : ''}${time === nowTime ? ' now' : ''}">
      <span class="wd-slot-time">${time}</span>
      <input class="wd-slot-input" data-wd-slot data-day="${day}" data-time="${time}" value="${esc(filled[time] || '')}" maxlength="120" autocomplete="off" aria-label="Plan for ${time}" />
    </label>`).join('');
  const actions = `<button type="button" class="btn small" data-act="wd-slots-prev" aria-label="Previous day">${icon('left', 13)} Prev</button>
      <button type="button" class="btn small" data-act="wd-slots-today">Today</button>
      <button type="button" class="btn small" data-act="wd-slots-next" aria-label="Next day">Next ${icon('right', 13)}</button>
      <button type="button" class="btn small" data-act="wd-slots-clear" data-day="${day}">${icon('trash', 13)} Clear day</button>`;
  return `${pageHead(
    'Workday · 15-minute schedule',
    formatDayLong(day),
    `${pl(count, 'slot')} filled · each line is 15 minutes, from 07:00 to 21:45.`,
    actions,
  )}
    ${workdayTabs('slots')}
    <section class="card wd-topcard">
      <div class="wd-slot-grid" role="group" aria-label="15-minute lines for ${esc(formatDayLong(day))}">${rows}</div>
    </section>`;
}

/* ---------------------------------------------------------- meeting notes */

export function viewMeetings(ctx) {
  const { state, todayKey } = ctx;
  const workday = normalizeWorkday(state.workday);
  const openActions = workday.meetings.reduce((n, m) => n + m.actions.filter((a) => !a.done).length, 0);
  const addForm = `<form class="card wd-addbar" data-form="wd-meeting-add">
      <div class="wd-addbar-title">${icon('plus', 13)} New meeting note</div>
      <div class="wd-addbar-row">
        <input class="input small wd-grow" name="topic" placeholder="Topic (e.g. Project sync)" maxlength="120" required autocomplete="off" aria-label="Meeting topic" />
        <input class="input small" name="date" type="date" value="${todayKey}" aria-label="Meeting date" />
        <input class="input small" name="time" type="time" aria-label="Meeting time" />
        <button type="submit" class="btn small primary">${icon('plus', 12)} Add meeting</button>
      </div>
    </form>`;
  const cards = workday.meetings.map((m) => {
    const open = m.actions.filter((a) => !a.done).length;
    const actions = m.actions.length ? m.actions.map((a) => {
      const late = !a.done && a.due && a.due < todayKey;
      return `<div class="wd-item${a.done ? ' done' : ''}">
          <button type="button" class="task-check${a.done ? ' on' : ''}" data-act="wd-meeting-action-toggle" data-meeting="${esc(m.id)}" data-id="${esc(a.id)}" aria-pressed="${a.done ? 'true' : 'false'}" aria-label="${a.done ? 'Reopen' : 'Complete'} action: ${esc(a.text)}">${icon('check', 11)}</button>
          <span class="wd-item-text">${esc(a.text)}</span>
          ${a.due ? `<span class="wd-due${late ? ' late' : ''}">${esc(relativeDue(a.due, todayKey))}</span>` : ''}
          <button type="button" class="icon-btn tiny" data-act="wd-meeting-action-del" data-meeting="${esc(m.id)}" data-id="${esc(a.id)}" title="Remove action" aria-label="Remove action ${esc(a.text)}">${icon('trash', 12)}</button>
        </div>`;
    }).join('') : '<div class="hint wd-empty-line">No action items yet.</div>';
    return `<section class="card wd-doc" data-wd-meeting-card="${esc(m.id)}">
        <div class="wd-doc-head">
          ${icon('chat', 15)}
          <input class="wd-title-input" data-wd-meeting="${esc(m.id)}" data-field="topic" value="${esc(m.topic)}" maxlength="120" aria-label="Meeting topic" autocomplete="off" />
          <button type="button" class="icon-btn tiny" data-act="wd-meeting-del" data-id="${esc(m.id)}" title="Remove meeting" aria-label="Remove meeting ${esc(m.topic)}">${icon('trash', 13)}</button>
        </div>
        <div class="wd-meta-row">
          <label class="wd-field"><span>Date</span><input class="input small" type="date" data-wd-meeting="${esc(m.id)}" data-field="date" value="${esc(m.date)}" /></label>
          <label class="wd-field"><span>Time</span><input class="input small" type="time" data-wd-meeting="${esc(m.id)}" data-field="time" value="${esc(m.time)}" /></label>
          <span class="hint wd-actions-count">${open} open action${open === 1 ? '' : 's'}</span>
        </div>
        <label class="wd-field"><span>Discussion points</span>
          <textarea class="input small wd-textarea" data-wd-meeting="${esc(m.id)}" data-field="discussion" rows="3" maxlength="2000" placeholder="What did you talk about?">${esc(m.discussion)}</textarea>
        </label>
        <label class="wd-field"><span>Main takeaways</span>
          <textarea class="input small wd-textarea" data-wd-meeting="${esc(m.id)}" data-field="takeaways" rows="3" maxlength="2000" placeholder="What matters from this meeting?">${esc(m.takeaways)}</textarea>
        </label>
        <div class="wd-field">
          <span>Action items</span>
          <div class="wd-items">${actions}</div>
          <form class="quick-add wd-add" data-form="wd-meeting-action" data-id="${esc(m.id)}">
            <input class="input small wd-grow" name="text" placeholder="Add an action item…" maxlength="160" required autocomplete="off" aria-label="New action item for ${esc(m.topic)}" />
            <input class="input small" name="due" type="date" aria-label="Action due date" />
            <button type="submit" class="btn small" aria-label="Add action item">${icon('plus', 12)}</button>
          </form>
        </div>
        <label class="wd-field"><span>Follow-up</span>
          <textarea class="input small wd-textarea" data-wd-meeting="${esc(m.id)}" data-field="followUp" rows="2" maxlength="1000" placeholder="What happens next?">${esc(m.followUp)}</textarea>
        </label>
      </section>`;
  }).join('');
  return `${pageHead(
    'Workday · Meeting notes',
    'Meeting Notes',
    `${pl(workday.meetings.length, 'meeting')} · ${openActions} open ${openActions === 1 ? 'action' : 'actions'}. Type straight into a page; every change saves on this device.`,
  )}
    ${workdayTabs('meetings')}
    ${addForm}
    ${cards || '<div class="card empty">No meeting notes yet. Add one above.</div>'}`;
}

/* --------------------------------------------------------- project planner */

export function viewProjects(ctx) {
  const { state, todayKey } = ctx;
  const workday = normalizeWorkday(state.workday);
  const addForm = `<form class="card wd-addbar" data-form="wd-project-add">
      <div class="wd-addbar-title">${icon('plus', 13)} New project</div>
      <div class="wd-addbar-row">
        <input class="input small wd-grow" name="name" placeholder="Project name" maxlength="120" required autocomplete="off" aria-label="Project name" />
        <input class="input small" name="due" type="date" aria-label="Project due date" />
        <button type="submit" class="btn small primary">${icon('plus', 12)} Add project</button>
      </div>
    </form>`;
  const cards = workday.projects.map((p) => {
    const tasksDone = p.tasks.filter((t) => t.done).length;
    const taskRows = p.tasks.length ? p.tasks.map((t) => `<div class="wd-item${t.done ? ' done' : ''}">
        <button type="button" class="task-check${t.done ? ' on' : ''}" data-act="wd-project-task-toggle" data-project="${esc(p.id)}" data-id="${esc(t.id)}" aria-pressed="${t.done ? 'true' : 'false'}" aria-label="${t.done ? 'Reopen' : 'Complete'} task: ${esc(t.text)}">${icon('check', 11)}</button>
        <span class="wd-item-text">${esc(t.text)}</span>
        <button type="button" class="icon-btn tiny" data-act="wd-project-task-del" data-project="${esc(p.id)}" data-id="${esc(t.id)}" title="Remove task" aria-label="Remove task ${esc(t.text)}">${icon('trash', 12)}</button>
      </div>`).join('') : '<div class="hint wd-empty-line">No tasks yet.</div>';
    const milestoneRows = p.milestones.length ? p.milestones.map((m) => `<div class="wd-item${m.done ? ' done' : ''}">
        <button type="button" class="task-check${m.done ? ' on' : ''}" data-act="wd-project-milestone-toggle" data-project="${esc(p.id)}" data-id="${esc(m.id)}" aria-pressed="${m.done ? 'true' : 'false'}" aria-label="${m.done ? 'Reopen' : 'Complete'} milestone: ${esc(m.text)}">${icon('check', 11)}</button>
        <span class="wd-item-text">${esc(m.text)}</span>
        ${m.date ? `<span class="wd-due${!m.done && m.date < todayKey ? ' late' : ''}">${esc(formatDayMonth(m.date))}</span>` : ''}
        <button type="button" class="icon-btn tiny" data-act="wd-project-milestone-del" data-project="${esc(p.id)}" data-id="${esc(m.id)}" title="Remove milestone" aria-label="Remove milestone ${esc(m.text)}">${icon('trash', 12)}</button>
      </div>`).join('') : '<div class="hint wd-empty-line">No milestones yet.</div>';
    return `<section class="card wd-doc">
        <div class="wd-doc-head">
          ${icon('flag', 15)}
          <input class="wd-title-input" data-wd-project="${esc(p.id)}" data-field="name" value="${esc(p.name)}" maxlength="120" aria-label="Project name" autocomplete="off" />
          <button type="button" class="icon-btn tiny" data-act="wd-project-del" data-id="${esc(p.id)}" title="Remove project" aria-label="Remove project ${esc(p.name)}">${icon('trash', 13)}</button>
        </div>
        <div class="wd-meta-row">
          <label class="wd-field"><span>Due date</span><input class="input small" type="date" data-wd-project="${esc(p.id)}" data-field="due" value="${esc(p.due)}" /></label>
          <label class="wd-field"><span>Status</span>
            <select class="input small" data-wd-project="${esc(p.id)}" data-field="status" aria-label="Project status">${PROJECT_STATUSES.map((s) => `<option value="${esc(s)}"${s === p.status ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select>
          </label>
          <span class="hint wd-actions-count">${tasksDone} of ${p.tasks.length} tasks done</span>
        </div>
        <label class="wd-field"><span>Objective</span>
          <textarea class="input small wd-textarea" data-wd-project="${esc(p.id)}" data-field="objective" rows="2" maxlength="1200" placeholder="What does done look like?">${esc(p.objective)}</textarea>
        </label>
        <div class="wd-two-col wd-inside">
          <div class="wd-field">
            <span>Tasks</span>
            <div class="wd-items">${taskRows}</div>
            <form class="quick-add wd-add" data-form="wd-project-task" data-id="${esc(p.id)}">
              <input class="input small wd-grow" name="text" placeholder="Add a task…" maxlength="160" required autocomplete="off" aria-label="New task for ${esc(p.name)}" />
              <button type="submit" class="btn small" aria-label="Add task">${icon('plus', 12)}</button>
            </form>
          </div>
          <div class="wd-field">
            <span>Milestones</span>
            <div class="wd-items">${milestoneRows}</div>
            <form class="quick-add wd-add" data-form="wd-project-milestone" data-id="${esc(p.id)}">
              <input class="input small wd-grow" name="text" placeholder="Add a milestone…" maxlength="160" required autocomplete="off" aria-label="New milestone for ${esc(p.name)}" />
              <input class="input small" name="date" type="date" aria-label="Milestone date" />
              <button type="submit" class="btn small" aria-label="Add milestone">${icon('plus', 12)}</button>
            </form>
          </div>
        </div>
        <label class="wd-field"><span>Notes</span>
          <textarea class="input small wd-textarea" data-wd-project="${esc(p.id)}" data-field="notes" rows="2" maxlength="2000" placeholder="Notes and next steps…">${esc(p.notes)}</textarea>
        </label>
        <div class="wd-two-fields wd-inside">
          <label class="wd-field"><span>Resources &amp; links</span>
            <textarea class="input small wd-textarea" data-wd-project="${esc(p.id)}" data-field="resources" rows="3" maxlength="1200" placeholder="One per line…">${esc(p.resources)}</textarea>
          </label>
          <label class="wd-field"><span>Costs &amp; budget</span>
            <input class="input small" data-wd-project="${esc(p.id)}" data-field="budget" value="${esc(p.budget)}" maxlength="80" placeholder="e.g. £20 for printing" autocomplete="off" />
          </label>
          <label class="wd-field"><span>People</span>
            <input class="input small" data-wd-project="${esc(p.id)}" data-field="people" value="${esc(p.people)}" maxlength="400" placeholder="Who helps?" autocomplete="off" />
          </label>
          <label class="wd-field"><span>Challenges</span>
            <textarea class="input small wd-textarea" data-wd-project="${esc(p.id)}" data-field="challenges" rows="2" maxlength="1200" placeholder="What could get in the way?">${esc(p.challenges)}</textarea>
          </label>
        </div>
      </section>`;
  }).join('');
  return `${pageHead(
    'Workday · Project planner',
    'Project Planner',
    `${pl(workday.projects.length, 'project')} on the board. Keep the objective, next tasks, milestones and risks on one page.`,
  )}
    ${workdayTabs('projects')}
    ${addForm}
    ${cards || '<div class="card empty">No projects yet. Add one above.</div>'}`;
}

/* ----------------------------------------------------------- task breakdown */

export function viewBreakdown(ctx) {
  const { state, todayKey } = ctx;
  const workday = normalizeWorkday(state.workday);
  const addForm = `<form class="card wd-addbar" data-form="wd-breakdown-add">
      <div class="wd-addbar-title">${icon('plus', 13)} New task breakdown</div>
      <div class="wd-addbar-row">
        <input class="input small wd-grow" name="title" placeholder="Big task (e.g. Lab report)" maxlength="140" required autocomplete="off" aria-label="Big task title" />
        <input class="input small" name="due" type="date" aria-label="Task due date" />
        <button type="submit" class="btn small primary">${icon('plus', 12)} Add task</button>
      </div>
    </form>`;
  const cards = workday.breakdown.map((b) => {
    const done = b.steps.filter((s) => s.done).length;
    const total = b.steps.length;
    const pct = total ? Math.round((done / total) * 100) : 0;
    const minsLeft = b.steps.filter((s) => !s.done).reduce((n, s) => n + (Number(s.minutes) || 0), 0);
    const steps = total ? b.steps.map((s) => `<div class="wd-step${s.done ? ' done' : ''}">
        <button type="button" class="task-check${s.done ? ' on' : ''}" data-act="wd-breakdown-step-toggle" data-breakdown="${esc(b.id)}" data-id="${esc(s.id)}" aria-pressed="${s.done ? 'true' : 'false'}" aria-label="${s.done ? 'Reopen' : 'Complete'} step: ${esc(s.text)}">${icon('check', 11)}</button>
        <span class="wd-step-text">${esc(s.text)}</span>
        ${s.minutes ? `<span class="wd-due">${s.minutes} min</span>` : ''}
        <button type="button" class="icon-btn tiny" data-act="wd-breakdown-step-del" data-breakdown="${esc(b.id)}" data-id="${esc(s.id)}" title="Remove step" aria-label="Remove step ${esc(s.text)}">${icon('trash', 12)}</button>
      </div>`).join('') : '<div class="hint wd-empty-line">No steps yet. Break it into small pieces.</div>';
    return `<section class="card wd-doc">
        <div class="wd-doc-head">
          ${icon('tasks', 15)}
          <input class="wd-title-input" data-wd-breakdown="${esc(b.id)}" data-field="title" value="${esc(b.title)}" maxlength="140" aria-label="Task title" autocomplete="off" />
          <button type="button" class="icon-btn tiny" data-act="wd-breakdown-del" data-id="${esc(b.id)}" title="Remove task breakdown" aria-label="Remove task breakdown ${esc(b.title)}">${icon('trash', 13)}</button>
        </div>
        <div class="wd-meta-row">
          <label class="wd-field"><span>Due date</span><input class="input small" type="date" data-wd-breakdown="${esc(b.id)}" data-field="due" value="${esc(b.due)}" /></label>
          <span class="hint wd-actions-count">${done} of ${pl(total, 'step')} done${minsLeft ? ` · ${minsLeft} min left` : ''}${b.due ? ` · ${esc(relativeDue(b.due, todayKey))}` : ''}</span>
        </div>
        <div class="wd-progress"><div class="bar ${pct >= 100 ? 'green' : 'accent'}"><i style="width:${pct}%"></i></div><span class="wd-progress-pct">${pct}%</span></div>
        <div class="wd-items">${steps}</div>
        <form class="quick-add wd-add" data-form="wd-breakdown-step" data-id="${esc(b.id)}">
          <input class="input small wd-grow" name="text" placeholder="Add a small step…" maxlength="160" required autocomplete="off" aria-label="New step for ${esc(b.title)}" />
          <input class="input small wd-step-min-input" name="minutes" type="number" min="1" max="600" inputmode="numeric" placeholder="min" aria-label="Estimated minutes" />
          <button type="submit" class="btn small" aria-label="Add step">${icon('plus', 12)}</button>
        </form>
      </section>`;
  }).join('');
  return `${pageHead(
    'Workday · Task breakdown',
    'Task Breakdown',
    `${pl(workday.breakdown.length, 'big task')} split into small steps. Tick steps off as you go.`,
  )}
    ${workdayTabs('breakdown')}
    ${addForm}
    ${cards || '<div class="card empty">No task breakdowns yet. Add a big task above.</div>'}`;
}

/* --------------------------------------------------------- deadline tracker */

export function viewDeadlines(ctx) {
  const { state, todayKey } = ctx;
  const workday = normalizeWorkday(state.workday);
  const open = workday.deadlines.filter((d) => !d.done).length;
  const late = workday.deadlines.filter((d) => !d.done && d.date && d.date < todayKey).length;
  const sorted = workday.deadlines.slice().sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    const ad = a.date || '9999-99-99';
    const bd = b.date || '9999-99-99';
    if (ad < bd) return -1;
    if (ad > bd) return 1;
    return 0;
  });
  const addForm = `<form class="card wd-addbar" data-form="wd-deadline-add">
      <div class="wd-addbar-title">${icon('plus', 13)} New deadline</div>
      <div class="wd-addbar-row">
        <input class="input small wd-grow" name="title" placeholder="What is due?" maxlength="140" required autocomplete="off" aria-label="Deadline title" />
        <input class="input small" name="date" type="date" aria-label="Deadline date" />
        <select class="input small" name="priority" aria-label="Deadline priority">${DEADLINE_PRIORITIES.map((p) => `<option value="${p}"${p === 'medium' ? ' selected' : ''}>${esc(PRIORITY_LABEL[p] || p)}</option>`).join('')}</select>
        <button type="submit" class="btn small primary">${icon('plus', 12)} Add deadline</button>
      </div>
    </form>`;
  const rows = sorted.length ? sorted.map((d) => {
    const isLate = !d.done && d.date && d.date < todayKey;
    const soon = !d.done && d.date && d.date >= todayKey && d.date <= addDays(todayKey, 1);
    const when = d.done ? 'Done' : d.date ? relativeDue(d.date, todayKey) : 'No date';
    return `<div class="wd-dead-row${d.done ? ' done' : ''}">
        <button type="button" class="task-check${d.done ? ' on' : ''}" data-act="wd-deadline-toggle" data-id="${esc(d.id)}" aria-pressed="${d.done ? 'true' : 'false'}" aria-label="${d.done ? 'Reopen' : 'Complete'} deadline: ${esc(d.title)}">${icon('check', 11)}</button>
        <input class="input small wd-dead-title" data-wd-deadline="${esc(d.id)}" data-field="title" value="${esc(d.title)}" maxlength="140" aria-label="Deadline title" autocomplete="off" />
        <input class="input small wd-dead-date" type="date" data-wd-deadline="${esc(d.id)}" data-field="date" value="${esc(d.date)}" aria-label="Deadline date for ${esc(d.title)}" />
        <select class="input small wd-dead-prio prio-${esc(d.priority)}" data-wd-deadline="${esc(d.id)}" data-field="priority" aria-label="Priority for ${esc(d.title)}">${DEADLINE_PRIORITIES.map((p) => `<option value="${p}"${p === d.priority ? ' selected' : ''}>${esc(PRIORITY_LABEL[p] || p)}</option>`).join('')}</select>
        <span class="wd-dead-when${isLate ? ' late' : soon ? ' soon' : ''}">${esc(when)}</span>
        <button type="button" class="icon-btn tiny" data-act="wd-deadline-del" data-id="${esc(d.id)}" title="Remove deadline" aria-label="Remove deadline ${esc(d.title)}">${icon('trash', 12)}</button>
      </div>`;
  }).join('') : '<div class="empty">No deadlines yet. Add one above.</div>';
  return `${pageHead(
    'Workday · Deadline tracker',
    'Deadline Tracker',
    `${open} open ${open === 1 ? 'deadline' : 'deadlines'}${late ? ` · ${late} late` : ''}. Soonest dates come first.`,
  )}
    ${workdayTabs('deadlines')}
    ${addForm}
    <section class="card">
      <div class="card-head">
        <span class="card-title">${icon('clock', 15)} All deadlines</span>
        <span class="hint" style="margin-left:auto">${pl(workday.deadlines.length, 'deadline')}</span>
      </div>
      <div class="wd-dead-list">${rows}</div>
    </section>`;
}

/* ----------------------------------------------------------- weekly review */

export function viewWeeklyReview(ctx) {
  const { state, ui, todayKey } = ctx;
  const workday = normalizeWorkday(state.workday);
  const week = startOfWeek(validDay(ui.workdayReviewWeek) || todayKey);
  const end = addDays(week, 6);
  const r = reviewFor(workday, week);
  const isThisWeek = week === startOfWeek(todayKey);
  const actions = `<button type="button" class="btn small" data-act="wd-review-prev" aria-label="Previous week">${icon('left', 13)} Prev week</button>
      <button type="button" class="btn small" data-act="wd-review-today">This week</button>
      <button type="button" class="btn small" data-act="wd-review-next" aria-label="Next week">Next week ${icon('right', 13)}</button>`;
  const prioHtml = r.priorities.map((text, i) => `<label class="wd-num-row">
      <span class="wd-num">${i + 1}</span>
      <input class="input small" data-wd-review-field="priority" data-index="${i}" data-week="${week}" value="${esc(text)}" placeholder="Next week priority ${i + 1}…" maxlength="120" autocomplete="off" aria-label="Next week priority ${i + 1}" />
    </label>`).join('');
  const box = (field, label, placeholder) => `<label class="wd-field"><span>${esc(label)}</span>
      <textarea class="input small wd-textarea" data-wd-review-field="${field}" data-week="${week}" rows="3" maxlength="2000" placeholder="${esc(placeholder)}">${esc(r[field] || '')}</textarea>
    </label>`;
  return `${pageHead(
    'Workday · Weekly review',
    `Week of ${formatDayMonth(week)} – ${formatDayMonth(end)}`,
    `A short look back${isThisWeek ? ' at this week' : ' at this week'} and a clear plan for the next one. Changes save on this device.`,
    actions,
  )}
    ${workdayTabs('weeklyreview')}
    <div class="wd-two-col">
      <section class="card wd-doc">
        <div class="card-head"><span class="card-title">${icon('star', 15)} Wins</span></div>
        ${box('wins', 'What went well?', 'Small wins, finished work, good habits…')}
        ${box('challenges', 'Challenges', 'What was hard or got in the way?')}
        ${box('lessons', 'Lessons learned', 'What will you do differently next time?')}
      </section>
      <section class="card wd-doc">
        <div class="card-head"><span class="card-title">${icon('target', 15)} Next week</span></div>
        <div class="wd-num-list">${prioHtml}</div>
        ${box('notes', 'Notes', 'Anything else to carry forward…')}
      </section>
    </div>`;
}
