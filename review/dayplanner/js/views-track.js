// Task tracker views for the Student planner mockup: an overview dashboard,
// a Kanban board and a project timeline (Gantt chart). No state changes here.

import { icon } from './icons.js?v=20261217zh';
import {
  esc, addDays, startOfWeek, weekDates, monthGrid, parseKey, formatDayLong, formatDayMonth, monthName,
  weekdayShort, relativeDue, dayDiff, clamp, taskStage, KANBAN_STAGES, DECISION_QUADRANTS,
  decisionQuadrant, projectProgress, phaseStatus,
} from './logic.js?v=20261217zh';
import { subjectOf, pl } from './views-core.js?v=20261217zh';

const PRIORITY_LABEL = { high: 'High', medium: 'Medium', low: 'Low' };
const TRACK_TABS = [
  ['overview', 'Overview', 'glance'],
  ['kanban', 'Kanban board', 'board'],
  ['timeline', 'Timeline', 'calendar'],
];

function tabsHtml(tab) {
  return `<div class="seg track-tabs" role="tablist" aria-label="Task tracker views">${TRACK_TABS.map(([id, label, ic]) => `<button type="button" role="tab" aria-selected="${id === tab ? 'true' : 'false'}" class="${id === tab ? 'on' : ''}" data-act="track-tab" data-tab="${id}">${icon(ic, 14)} ${esc(label)}</button>`).join('')}</div>`;
}

function todayPriorities(state, todayKey) {
  const raw = state.planner && state.planner.days && state.planner.days[todayKey];
  const list = Array.isArray(raw && raw.priorities) ? raw.priorities : [];
  return Array.from({ length: 3 }, (_, i) => {
    const p = list[i];
    return { text: (p && p.text) || '', done: Boolean(p && p.done) };
  });
}

/* ------------------------------------------------------------ overview */

function viewTrackOverview(ctx, state, todayKey) {
  const all = Array.isArray(state.tasks) ? state.tasks : [];
  const open = all.filter((t) => taskStage(t, todayKey) !== 'done');
  const total = all.length;
  const done = all.filter((t) => taskStage(t, todayKey) === 'done').length;
  const pct = total ? Math.round((done / total) * 100) : 0;

  const stageCounts = KANBAN_STAGES.map((s) => ({
    ...s,
    count: all.filter((t) => taskStage(t, todayKey) === s.id).length,
  }));

  let acc = 0;
  const segs = [];
  for (const s of stageCounts) {
    if (!s.count || !total) continue;
    const from = (acc / total) * 360;
    acc += s.count;
    const to = (acc / total) * 360;
    segs.push(`${s.color} ${from}deg ${to}deg`);
  }
  const donutStyle = segs.length ? `background: conic-gradient(${segs.join(', ')})` : 'background:var(--rule)';
  const legendHtml = stageCounts.map((s) => `<div class="stage-legend-row">
      <span class="stage-dot" style="background:${s.color}"></span>
      <span class="stage-name">${esc(s.label)}</span>
      <b>${s.count}</b>
    </div>`).join('');

  const priorities = todayPriorities(state, todayKey);
  const prioHtml = priorities.map((p, i) => `<div class="track-prio${p.done ? ' done' : ''}">
      <button type="button" class="day-circle${p.done ? ' on' : ''}" data-act="track-priority-done" data-index="${i}" aria-label="Mark priority ${i + 1} ${p.done ? 'not done' : 'done'}">${p.done ? icon('check', 12) : ''}</button>
      <span class="track-prio-text">${p.text ? esc(p.text) : `<span class="hint">Top priority ${i + 1} is empty. Add one on the Daily page.</span>`}</span>
    </div>`).join('');

  const upcoming = open
    .filter((t) => t.due && t.due >= todayKey)
    .slice()
    .sort((a, b) => String(a.due).localeCompare(String(b.due)) || String(a.time || '').localeCompare(String(b.time || '')))
    .slice(0, 5);
  const upcomingHtml = upcoming.length ? upcoming.map((t) => {
    const subj = subjectOf(state, t.subject);
    const pr = PRIORITY_LABEL[t.priority] || 'Medium';
    return `<div class="upcoming-row">
        <span class="upcoming-date${t.due === todayKey ? ' today' : ''}">${esc(relativeDue(t.due, todayKey))}</span>
        <div class="upcoming-main">
          <button type="button" class="item-open-btn" data-act="item-open" data-id="task:${esc(t.id)}" title="View and edit task"><b>${esc(t.title)}</b></button>
          <span><span class="dot" style="--dot-color:${esc(subj.color)}"></span>${esc(subj.name)} · ${esc(pr)} priority</span>
        </div>
      </div>`;
  }).join('') : '<div class="empty">Nothing scheduled yet. Add a task to get started.</div>';

  const quad = Object.fromEntries(DECISION_QUADRANTS.map((q) => [q.id, []]));
  for (const t of open) {
    const q = decisionQuadrant(t, todayKey);
    if (quad[q]) quad[q].push(t);
  }
  const denom = open.length || 1;
  const decisionHtml = DECISION_QUADRANTS.map((q) => {
    const list = quad[q.id];
    const qpct = Math.round((list.length / denom) * 100);
    const samples = list.slice(0, 2).map((t) => `<li><button type="button" class="item-open-btn" style="width:auto" data-act="item-open" data-id="task:${esc(t.id)}" title="View and edit task">${esc(t.title)}</button></li>`).join('');
    return `<div class="decision-cell dq-${q.id}">
        <div class="decision-head"><span class="decision-label">${esc(q.label)}</span><span class="decision-pct">${qpct}%</span></div>
        <div class="decision-count">${pl(list.length, 'task')} · ${esc(q.hint)}</div>
        ${samples ? `<ul class="decision-list">${samples}</ul>` : ''}
      </div>`;
  }).join('');

  const bySubject = (state.subjects || [])
    .map((s) => ({ ...s, count: all.filter((t) => t.subject === s.id).length }))
    .filter((s) => s.count > 0);
  const maxCount = Math.max(1, ...bySubject.map((s) => s.count));
  const subjectHtml = bySubject.length ? bySubject.map((s) => `<div class="track-subj-row">
      <span class="track-subj-name"><span class="dot" style="--dot-color:${esc(s.color)}"></span>${esc(s.name)}</span>
      <div class="bar" style="flex:1"><i style="width:${Math.round((s.count / maxCount) * 100)}%;background:${esc(s.color)}"></i></div>
      <span class="track-subj-count">${s.count}</span>
    </div>`).join('') : '<div class="empty">No tasks yet.</div>';

  const md = parseKey(todayKey);
  const grid = monthGrid(md.getFullYear(), md.getMonth());
  const miniCells = grid.map((key) => {
    const inMonth = key.slice(0, 7) === todayKey.slice(0, 7);
    const dots = all.filter((t) => t.due === key).slice(0, 3)
      .map((t) => `<i class="mini-dot ${t.done ? 'done' : esc(t.priority || 'medium')}"></i>`).join('');
    return `<button type="button" class="mini-cal-day${inMonth ? '' : ' out'}${key === todayKey ? ' sel' : ''}" data-act="track-day" data-key="${key}" aria-label="${esc(formatDayLong(key))}">
      <span class="${key === todayKey ? 'today-mark' : ''}">${new Date(`${key}T12:00:00`).getDate()}</span>
      <span class="mini-dots">${dots}</span>
    </button>`;
  }).join('');

  const projects = Array.isArray(state.projects) ? state.projects : [];

  return `<div class="track-overview">
    <div class="track-col">
      <section class="card">
        <div class="card-head">
          <span class="card-title">${icon('star', 15)} Today’s priorities</span>
          <button type="button" class="card-link" data-nav="daily">Daily page ${icon('right', 13)}</button>
        </div>
        <div class="track-prios">${prioHtml}</div>
      </section>

      <section class="card">
        <div class="card-head">
          <span class="card-title">${icon('flag', 15)} What’s coming up</span>
          <button type="button" class="card-link" data-nav="tasks">All tasks ${icon('right', 13)}</button>
        </div>
        <div class="upcoming-list">${upcomingHtml}</div>
      </section>

      <section class="card">
        <div class="card-head">
          <span class="card-title">${icon('target', 15)} Status</span>
          <span class="hint" style="margin-left:auto">${pl(total, 'task')}</span>
        </div>
        <div class="status-row">
          <div class="status-donut" style="${donutStyle}">
            <div class="status-hole"><b>${total}</b><span>tasks</span></div>
          </div>
          <div class="stage-legend">${legendHtml}</div>
        </div>
      </section>
    </div>

    <div class="track-col">
      <section class="card">
        <div class="card-head">
          <span class="card-title">${icon('progress', 15)} Progress at a glance</span>
          <span class="hint" style="margin-left:auto">${done} of ${total} tasks done</span>
        </div>
        <div class="ring-row">
          <div class="ring-donut" style="background: conic-gradient(var(--accent-deep) 0 ${pct}%, var(--rule) ${pct}% 100%)">
            <div class="ring-hole"><b>${pct}%</b><span>complete</span></div>
          </div>
          <div class="ring-info">
            <div class="ring-info-big">${done}<small> / ${total} tasks complete</small></div>
            <div class="ring-info-sub">${open.length} open · ${stageCounts.find((s) => s.id === 'inprogress').count} in progress · ${stageCounts.find((s) => s.id === 'review').count} in review</div>
            <div class="track-subj-list">${subjectHtml}</div>
          </div>
        </div>
      </section>

      <section class="card">
        <div class="card-head">
          <span class="card-title">${icon('target', 15)} Decision matrix</span>
          <span class="hint" style="margin-left:auto">${pl(open.length, 'open task')}</span>
        </div>
        <div class="decision-grid">${decisionHtml}</div>
        <p class="hint" style="margin-top:8px">Based on priority and due date. High or medium tasks are important. Due within two days is urgent.</p>
      </section>

      <section class="card">
        <div class="card-head">
          <span class="card-title">${icon('link', 15)} Quick nav &amp; mini calendar</span>
        </div>
        <div class="quick-mini">
          <div class="quick-links">
            <button type="button" class="quick-link" data-act="track-tab" data-tab="kanban">
              <span class="ico-wrap tone-blue">${icon('board', 15)}</span>
              <span><b>Kanban board</b><small>${pl(open.length, 'open card')}</small></span>
              ${icon('right', 13)}
            </button>
            <button type="button" class="quick-link" data-act="track-tab" data-tab="timeline">
              <span class="ico-wrap tone-green">${icon('calendar', 15)}</span>
              <span><b>Project timeline</b><small>${pl(projects.length, 'project')}</small></span>
              ${icon('right', 13)}
            </button>
            <button type="button" class="quick-link" data-nav="daily">
              <span class="ico-wrap tone-yellow">${icon('sun', 15)}</span>
              <span><b>Daily page</b><small>Plan today</small></span>
              ${icon('right', 13)}
            </button>
            <button type="button" class="quick-link" data-nav="tasks">
              <span class="ico-wrap tone-violet">${icon('tasks', 15)}</span>
              <span><b>All tasks</b><small>${pl(all.length, 'task')}</small></span>
              ${icon('right', 13)}
            </button>
          </div>
          <div class="mini-cal">
            <div class="mini-cal-head"><span class="mini-cal-title">${esc(monthName(todayKey))}</span></div>
            <div class="mini-cal-grid">
              ${weekDates(todayKey).map((k) => `<span class="mini-cal-dow">${esc(weekdayShort(k).slice(0, 2))}</span>`).join('')}
              ${miniCells}
            </div>
          </div>
        </div>
      </section>
    </div>
  </div>`;
}

/* ------------------------------------------------------------- kanban */

function viewTrackKanban(ctx, state, todayKey) {
  const all = Array.isArray(state.tasks) ? state.tasks : [];
  const subjects = state.subjects || [];
  const rawFilter = ctx.ui.boardSubject || 'all';
  const subjectFilter = rawFilter === 'all' || subjects.some((s) => s.id === rawFilter) ? rawFilter : 'all';
  const filtered = subjectFilter === 'all' ? all : all.filter((t) => t.subject === subjectFilter);
  const openCount = filtered.filter((t) => taskStage(t, todayKey) !== 'done').length;
  const doneCount = filtered.filter((t) => taskStage(t, todayKey) === 'done').length;
  const defaultSubj = subjectFilter !== 'all' ? subjectFilter : ((subjects[0] && subjects[0].id) || '');
  const filterOptions = `<option value="all"${subjectFilter === 'all' ? ' selected' : ''}>All subjects</option>${subjects.map((s) => `<option value="${esc(s.id)}"${s.id === subjectFilter ? ' selected' : ''}>${esc(s.name)}</option>`).join('')}`;

  const columns = KANBAN_STAGES.map((stage) => {
    const list = filtered.filter((t) => taskStage(t, todayKey) === stage.id);
    const idx = KANBAN_STAGES.findIndex((s) => s.id === stage.id);
    const cards = list.map((t) => {
      const subj = subjectOf(state, t.subject);
      const pr = PRIORITY_LABEL[t.priority] || 'Medium';
      const lateDue = t.due && t.due < todayKey && stage.id !== 'done';
      return `<article class="kb-card${stage.id === 'done' ? ' done' : ''}" draggable="true" data-kb-task="${esc(t.id)}">
          <div class="kb-card-top">
            <span class="prio ${esc(t.priority || 'medium')}">${esc(pr)}</span>
            ${t.due ? `<span class="kb-due${lateDue ? ' late' : ''}">${icon('calendar', 11)} ${esc(formatDayMonth(t.due))}</span>` : ''}
          </div>
          <button type="button" class="item-open-btn kb-card-title" data-act="item-open" data-id="task:${esc(t.id)}" title="View and edit task">${esc(t.title)}</button>
          <div class="kb-card-foot">
            <span class="subj"><span class="dot" style="--dot-color:${esc(subj.color)}"></span>${esc(subj.name)}</span>
            <span class="kb-moves">
              <button type="button" class="icon-btn tiny" data-act="board-move" data-id="${esc(t.id)}" data-dir="-1"${idx === 0 ? ' disabled' : ''} title="Move left" aria-label="Move ${esc(t.title)} left">${icon('left', 12)}</button>
              <button type="button" class="icon-btn tiny" data-act="board-move" data-id="${esc(t.id)}" data-dir="1"${idx === KANBAN_STAGES.length - 1 ? ' disabled' : ''} title="Move right" aria-label="Move ${esc(t.title)} right">${icon('right', 12)}</button>
            </span>
          </div>
        </article>`;
    }).join('');
    return `<section class="kb-col kb-${stage.id}" data-kb-stage="${stage.id}">
        <header class="kb-col-head" style="--col:${stage.color}">
          <span class="kb-col-title"><span class="dot" style="--dot-color:${stage.color}"></span>${esc(stage.label)}</span>
          <span class="kb-count">${list.length}</span>
        </header>
        <div class="kb-cards">${cards || '<div class="kb-empty">Drop a card here, or add one below.</div>'}</div>
        <form class="kb-add" data-form="board-add">
          <input type="hidden" name="stage" value="${stage.id}" />
          <input type="hidden" name="subject" value="${esc(defaultSubj)}" />
          <input class="input small" name="title" placeholder="Add a card…" aria-label="Add card to ${esc(stage.label)}" autocomplete="off" required maxlength="140" />
          <button type="submit" class="icon-btn tiny" aria-label="Add card to ${esc(stage.label)}">${icon('plus', 13)}</button>
        </form>
      </section>`;
  }).join('');

  return `<div class="kb-toolbar">
      <label class="kb-filter"><span>Subject</span><select class="input small" id="board-subject" aria-label="Filter board by subject">${filterOptions}</select></label>
      <span class="hint">${openCount} open · ${doneCount} done · Drag a card to another column, or use the arrow buttons.</span>
    </div>
    <div class="kb-scroll"><div class="kb-board">${columns}</div></div>`;
}

/* ----------------------------------------------------------- timeline */

function addPhaseCard(projects, todayKey) {
  const options = projects.map((p) => `<option value="${esc(p.id)}">${esc(p.title)}</option>`).join('');
  return `<section class="card gantt-add-card">
      <div class="card-head">
        <span class="card-title">${icon('plus', 15)} Add a phase</span>
        <span class="hint" style="margin-left:auto">Break a project into steps</span>
      </div>
      <form class="quick-add gantt-add" data-form="phase-add">
        <select class="input small" name="project" aria-label="Project" required>${options}</select>
        <input class="input small" name="title" placeholder="Phase name…" aria-label="Phase title" autocomplete="off" required maxlength="80" />
        <label class="gantt-date-field"><span>Start</span><input class="input small" name="start" type="date" value="${todayKey}" aria-label="Start date" required /></label>
        <label class="gantt-date-field"><span>End</span><input class="input small" name="end" type="date" value="${addDays(todayKey, 4)}" aria-label="End date" required /></label>
        <button type="submit" class="btn small primary">${icon('plus', 13)} Add phase</button>
      </form>
    </section>`;
}

function viewTrackTimeline(ctx, state, todayKey) {
  const projects = Array.isArray(state.projects) ? state.projects : [];
  const phases = projects.flatMap((p) => (Array.isArray(p.phases) ? p.phases : []));
  const validDates = phases
    .flatMap((ph) => [ph.start, ph.end])
    .filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k || ''));
  if (!projects.length || !phases.length || !validDates.length) {
    return `<section class="card"><div class="empty">No project phases yet. Add a phase below to build a timeline.</div></section>${addPhaseCard(projects, todayKey)}`;
  }

  const sortedDates = validDates.slice().sort();
  const rangeStart = startOfWeek(sortedDates[0]);
  const rangeEnd = addDays(startOfWeek(sortedDates[sortedDates.length - 1]), 6);
  const totalDays = Math.max(7, dayDiff(rangeStart, rangeEnd) + 1);
  const weekCount = Math.max(1, Math.ceil(totalDays / 7));
  const weeks = Array.from({ length: weekCount }, (_, i) => addDays(rangeStart, i * 7));
  const todayPct = clamp((dayDiff(rangeStart, todayKey) / totalDays) * 100, 0, 100);
  const weekPct = 100 / weekCount;
  const weekLabels = weeks.map((wk, i) => `<span class="gantt-week" style="left:${(i / weekCount) * 100}%">${esc(formatDayMonth(wk))}</span>`).join('');

  const donePhases = phases.filter((ph) => phaseStatus(ph, todayKey) === 'done').length;
  const latePhases = phases.filter((ph) => phaseStatus(ph, todayKey) === 'late').length;
  const activeProjects = projects.filter((p) => projectProgress(p.phases) < 100).length;
  const avgProgress = Math.round(projects.reduce((sum, p) => sum + projectProgress(p.phases), 0) / projects.length);

  const projectHtml = projects.map((p) => {
    const subj = subjectOf(state, p.subject);
    const color = p.color || '#d38f2a';
    const overall = projectProgress(p.phases);
    const days = p.end ? dayDiff(todayKey, p.end) : 0;
    const complete = overall >= 100;
    const hasLate = (p.phases || []).some((ph) => phaseStatus(ph, todayKey) === 'late');
    const late = !complete && (days < 0 || hasLate);
    const badgeText = complete ? 'Complete' : days > 1 ? `${days} days left` : days === 1 ? '1 day left' : days === 0 ? 'Due today' : `${Math.abs(days)} days late`;
    const badgeCls = complete ? 'done' : (late || days < 0) ? 'late' : days <= 2 ? 'soon' : 'ok';

    const phaseRows = (p.phases || []).map((ph) => {
      const status = phaseStatus(ph, todayKey);
      const pct = clamp(Number(ph.progress) || 0, 0, 100);
      const startKey = ph.start || p.start || sortedDates[0];
      const endKey = ph.end || startKey;
      const startIdx = clamp(dayDiff(rangeStart, startKey), 0, totalDays - 1);
      const endIdx = clamp(dayDiff(rangeStart, endKey) + 1, startIdx + 1, totalDays);
      const leftPct = (startIdx / totalDays) * 100;
      const widthPct = Math.max(3, ((endIdx - startIdx) / totalDays) * 100);
      return `<div class="gantt-row">
          <div class="gantt-label">
            <div class="gantt-label-top">
              <button type="button" class="item-open-btn gantt-phase-name" style="width:auto;text-align:left" data-act="obj-open" data-object="phase" data-id="${esc(ph.id)}" title="View and edit phase">${esc(ph.title)}</button>
              ${status === 'late' ? '<span class="gantt-late-tag">Late</span>' : status === 'done' ? '<span class="gantt-done-tag">Done</span>' : ''}
            </div>
            <div class="gantt-label-sub">
              <span class="gantt-pct">${pct}%</span>
              <span class="gantt-dates">${esc(formatDayMonth(startKey))} – ${esc(formatDayMonth(endKey))}</span>
              <span class="gantt-controls">
                <button type="button" class="icon-btn tiny" data-act="phase-progress" data-id="${esc(ph.id)}" data-delta="-25" title="Less progress" aria-label="Reduce progress: ${esc(ph.title)}">${icon('left', 11)}</button>
                <button type="button" class="icon-btn tiny" data-act="phase-progress" data-id="${esc(ph.id)}" data-delta="25" title="More progress" aria-label="Add progress: ${esc(ph.title)}">${icon('right', 11)}</button>
                <button type="button" class="icon-btn tiny" data-act="phase-del" data-id="${esc(ph.id)}" title="Delete phase" aria-label="Delete phase: ${esc(ph.title)}">${icon('trash', 12)}</button>
              </span>
            </div>
          </div>
          <div class="gantt-track" style="background-size:${weekPct}% 100%">
            <span class="gantt-today" style="left:${todayPct}%"></span>
            <div class="gantt-bar ${status}" style="left:${leftPct}%;width:${widthPct}%;--bar:${esc(color)};--bar-soft:${esc(color)}2e" title="${esc(ph.title)} · ${pct}%">
              <i style="width:${pct}%"></i>${widthPct > 12 ? `<span>${pct}%</span>` : ''}
            </div>
          </div>
        </div>`;
    }).join('');

    return `<section class="gantt-project">
        <div class="gantt-proj-head">
          <div class="gantt-proj-title">
            <span class="dot" style="--dot-color:${esc(color)}"></span>
            <button type="button" class="item-open-btn" style="width:auto;flex:0 1 auto;min-width:0" data-act="obj-open" data-object="project" data-id="${esc(p.id)}" title="View and edit project"><b>${esc(p.title)}</b></button>
            <span class="chip">${esc(subj.name)}</span>
          </div>
          <div class="gantt-proj-meta">
            <span class="gantt-proj-progress">${overall}%</span>
            <span class="gantt-badge ${badgeCls}">${esc(badgeText)}</span>
          </div>
        </div>
        ${phaseRows || '<div class="empty">No phases yet.</div>'}
      </section>`;
  }).join('');

  return `<div class="grid stats-4">
      <div class="card stat">
        <div class="stat-top"><span>Active projects</span>${icon('board', 16)}</div>
        <div class="stat-val">${activeProjects}<small>of ${projects.length}</small></div>
        <div class="stat-sub">${pl(projects.length, 'project')} on the timeline.</div>
      </div>
      <div class="card stat">
        <div class="stat-top"><span>Phases done</span>${icon('check', 16)}</div>
        <div class="stat-val">${donePhases}<small>of ${phases.length}</small></div>
        <div class="bar green"><i style="width:${phases.length ? Math.round((donePhases / phases.length) * 100) : 0}%"></i></div>
        <div class="stat-sub">Small steps make big projects move.</div>
      </div>
      <div class="card stat">
        <div class="stat-top"><span>Average progress</span>${icon('progress', 16)}</div>
        <div class="stat-val">${avgProgress}<small>%</small></div>
        <div class="bar accent"><i style="width:${avgProgress}%"></i></div>
        <div class="stat-sub">Across all project phases.</div>
      </div>
      <div class="card stat">
        <div class="stat-top"><span>Overdue phases</span>${icon('flag', 16)}</div>
        <div class="stat-val">${latePhases}<small>${latePhases === 1 ? 'phase' : 'phases'}</small></div>
        <div class="bar ${latePhases ? 'red' : 'green'}"><i style="width:${latePhases ? Math.min(100, latePhases * 34) : 100}%"></i></div>
        <div class="stat-sub">${latePhases ? 'Move the end date or add progress.' : 'Nothing is late. Keep going.'}</div>
      </div>
    </div>

    <section class="card gantt-card">
      <div class="card-head">
        <span class="card-title">${icon('calendar', 15)} Project timeline</span>
        <span class="hint" style="margin-left:auto">${esc(formatDayMonth(rangeStart))} – ${esc(formatDayMonth(rangeEnd))}</span>
      </div>
      <div class="gantt-scroll">
        <div class="gantt-inner">
          <div class="gantt-scale-row">
            <span></span>
            <div class="gantt-scale">${weekLabels}<span class="gantt-today-head" style="left:${todayPct}%">Today</span></div>
          </div>
          <div class="gantt-projects">${projectHtml}</div>
        </div>
      </div>
      <p class="hint" style="margin-top:10px">Each bar is a phase. The fill shows how much is done. Use the arrows to change progress by 25%.</p>
    </section>

    ${addPhaseCard(projects, todayKey)}`;
}

/* --------------------------------------------------------------- page */

export function viewTrack(ctx) {
  const { state, ui, todayKey } = ctx;
  const tab = ['overview', 'kanban', 'timeline'].includes(ui.trackTab) ? ui.trackTab : 'overview';
  const sub = tab === 'kanban'
    ? 'Move tasks forward one card at a time. Drag a card to another column, or use the arrow buttons.'
    : tab === 'timeline'
      ? 'See what happens next, from first step to finish. Track progress and spot late phases.'
      : 'Know what needs you today: progress, priorities, what is coming up and the decision matrix.';
  const body = tab === 'kanban'
    ? viewTrackKanban(ctx, state, todayKey)
    : tab === 'timeline'
      ? viewTrackTimeline(ctx, state, todayKey)
      : viewTrackOverview(ctx, state, todayKey);
  return `<div class="page-head">
      <div class="page-head-main">
        <div class="eyebrow">Plan · Task tracker</div>
        <h1 class="page-title">Task tracker</h1>
        <p class="page-sub">${esc(sub)}</p>
      </div>
      <div class="page-actions">${tabsHtml(tab)}</div>
    </div>
    ${body}`;
}
