// More views for the Student planner mockup: Productivity, Health & fitness,
// and Covers. These pages read state only; actions.js makes every change.

import { icon } from './icons.js?v=20261217zu';
import {
  esc, addDays, formatDayLong, formatDayMonth, weekDates, weekdayShort, goalValue, GOAL_METRICS, dayDiff,
} from './logic.js?v=20261217zu';
import { pl } from './views-core.js?v=20261217zu';
import { COVERS, coverById } from './covers.js?v=20261217zu';

const ROUTINE_PERIODS = [
  ['morning', 'Morning routine', 'tone-violet'],
  ['afternoon', 'Afternoon routine', 'tone-blue'],
  ['evening', 'Evening routine', 'tone-pink'],
];
const MOOD_LABELS = ['Low', 'Meh', 'Okay', 'Good', 'Great'];
const ENERGY_LABELS = ['Empty', 'Low', 'Okay', 'Good', 'High'];

/* --------------------------------------------------------------- covers */

export function viewCovers(ctx) {
  const current = coverById(ctx.state.profile && ctx.state.profile.cover);
  const cards = COVERS.map((c) => `<button type="button" class="cover-pick${c.id === current.id ? ' on' : ''}" data-act="pick-cover" data-cover="${c.id}" aria-pressed="${c.id === current.id ? 'true' : 'false'}">
      <div class="cover-art ${c.cls}">
        <span class="cover-plate"><small>2026</small><b>Day Planner</b></span>
      </div>
      <span class="cover-name">${esc(c.name)}${c.id === current.id ? icon('check', 13) : ''}</span>
    </button>`).join('');

  return `<div class="page-head">
      <div class="page-head-main">
        <div class="eyebrow">More · Covers</div>
        <h1 class="page-title">Covers</h1>
        <p class="page-sub">Pick the cover for your planner. Ten patterns, all drawn with CSS so the mockup stays light and offline.</p>
      </div>
    </div>

    <div class="covers-layout">
      <section class="card cover-preview-card">
        <span class="eyebrow">Current cover</span>
        <div class="cover-art ${current.cls}">
          <span class="cover-plate"><small>2026</small><b>Day Planner</b></span>
        </div>
        <div class="cover-preview-name">${esc(current.name)}</div>
        <p class="hint">Shown here and as a small banner on your day planner. Your pick stays in this browser.</p>
        <button type="button" class="btn small" data-nav="today">${icon('glance', 14)} See it on your day planner</button>
      </section>

      <section class="card">
        <div class="card-head">
          <span class="card-title">${icon('book', 15)} Pick a cover</span>
          <span class="hint" style="margin-left:auto">${pl(COVERS.length, 'cover')}</span>
        </div>
        <div class="cover-grid">${cards}</div>
      </section>
    </div>`;
}

/* --------------------------------------------------------- productivity */

export function viewProductivity(ctx) {
  const { state, todayKey } = ctx;
  const prod = state.productivity || {};
  const priorities = Array.from({ length: 7 }, (_, i) => String((prod.priorities && prod.priorities[i]) || ''));
  const toDo = Array.isArray(prod.toDo) ? prod.toDo : [];
  const routines = prod.routines && typeof prod.routines === 'object' ? prod.routines : {};
  const allRoutineItems = ROUTINE_PERIODS.flatMap(([key]) => (Array.isArray(routines[key]) ? routines[key] : []));
  const routineDone = allRoutineItems.filter((x) => x && x.done).length;
  const toDoDone = toDo.filter((x) => x && x.done).length;
  const priorityCount = priorities.filter((x) => x.trim()).length;
  const goals = Array.isArray(state.goals) ? state.goals : [];

  const prioHtml = priorities.map((text, i) => `<label class="prod-prio-row">
      <span class="prod-prio-num">${i + 1}</span>
      <input data-prod-field="priority" data-index="${i}" value="${esc(text)}" placeholder="Write a priority…" aria-label="Priority ${i + 1}" maxlength="120" autocomplete="off" />
    </label>`).join('');

  const toDoHtml = toDo.length ? toDo.map((item) => `<div class="check-item${item.done ? ' done' : ''}">
      <button type="button" class="task-check${item.done ? ' on' : ''}" data-act="prod-toggle" data-list="todo" data-id="${esc(item.id)}" aria-label="${item.done ? 'Reopen' : 'Complete'} to-do: ${esc(item.text)}">${icon('check', 11)}</button>
      <button type="button" class="item-open-btn check-item-text" data-act="obj-open" data-object="prod-todo" data-id="${esc(item.id)}" title="View and edit to-do">${esc(item.text)}</button>
      <button type="button" class="icon-btn tiny" data-act="prod-del" data-list="todo" data-id="${esc(item.id)}" title="Remove to-do" aria-label="Remove to-do: ${esc(item.text)}">${icon('trash', 12)}</button>
    </div>`).join('') : '<div class="empty">No to-dos yet. Add the next small step below.</div>';

  const routineHtml = ROUTINE_PERIODS.map(([period, label, tone]) => {
    const list = Array.isArray(routines[period]) ? routines[period] : [];
    const items = list.length ? list.map((item) => `<div class="check-item${item.done ? ' done' : ''}">
        <button type="button" class="task-check${item.done ? ' on' : ''}" data-act="prod-toggle" data-list="${period}" data-id="${esc(item.id)}" aria-label="${item.done ? 'Reopen' : 'Complete'} routine step: ${esc(item.text)}">${icon('check', 11)}</button>
        <button type="button" class="item-open-btn check-item-text" data-act="obj-open" data-object="prod-routine" data-id="${esc(item.id)}" title="View and edit routine step">${esc(item.text)}</button>
        <button type="button" class="icon-btn tiny" data-act="prod-del" data-list="${period}" data-id="${esc(item.id)}" title="Remove step" aria-label="Remove routine step: ${esc(item.text)}">${icon('trash', 12)}</button>
      </div>`).join('') : '<div class="hint" style="padding:4px 0">No steps yet.</div>';
    return `<div class="routine-block">
        <span class="routine-head ${tone}">${esc(label)}</span>
        <div class="check-list">${items}</div>
        <form class="routine-add" data-form="prod-routine-add">
          <input type="hidden" name="period" value="${period}" />
          <input class="input" name="text" placeholder="Add a step…" aria-label="Add ${esc(label)} step" autocomplete="off" required maxlength="120" />
          <button type="submit" class="btn small" aria-label="Add step">${icon('plus', 13)}</button>
        </form>
      </div>`;
  }).join('');

  const goalHtml = goals.length ? goals.map((g) => {
    const meta = GOAL_METRICS[g.metric] || { label: 'Goal', unit: '' };
    const target = Number(g.target) > 0 ? Number(g.target) : 1;
    const val = goalValue(g, state, todayKey);
    const pct = Math.min(100, Math.round((val / target) * 100));
    return `<div class="prod-goal">
        <div class="prod-goal-top"><button type="button" class="item-open-btn" data-act="obj-open" data-object="goal" data-id="${esc(g.id)}" title="View and edit goal" style="flex:1;width:auto"><b>${esc(g.label || meta.label)}</b></button><span>${val} / ${target} ${esc(meta.unit)}</span></div>
        <div class="bar ${pct >= 100 ? 'green' : 'accent'}"><i style="width:${pct}%"></i></div>
      </div>`;
  }).join('') : '<div class="empty">No goals yet. Add one in Progress.</div>';

  return `<div class="page-head">
      <div class="page-head-main">
        <div class="eyebrow">More · Productivity</div>
        <h1 class="page-title">Productivity</h1>
        <p class="page-sub">Your pages for getting things done: top priorities, today’s to-do, a daily routine, motivation and goals.</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn small" data-nav="tasks">${icon('tasks', 14)} Tasks</button>
        <button type="button" class="btn small" data-nav="progress">${icon('progress', 14)} Progress</button>
      </div>
    </div>

    <div class="grid stats-4">
      <div class="card stat">
        <div class="stat-top"><span>Top priorities</span>${icon('star', 16)}</div>
        <div class="stat-val">${priorityCount}<small>of 7 set</small></div>
        <div class="stat-sub">Write the few things that matter most.</div>
      </div>
      <div class="card stat">
        <div class="stat-top"><span>Today’s to-do</span>${icon('check', 16)}</div>
        <div class="stat-val">${toDoDone}<small>of ${toDo.length} done</small></div>
        <div class="bar green"><i style="width:${toDo.length ? Math.round((toDoDone / toDo.length) * 100) : 0}%"></i></div>
        <div class="stat-sub">Small steps, ticked off one by one.</div>
      </div>
      <div class="card stat">
        <div class="stat-top"><span>Routine steps</span>${icon('sun', 16)}</div>
        <div class="stat-val">${routineDone}<small>of ${allRoutineItems.length} done</small></div>
        <div class="bar blue"><i style="width:${allRoutineItems.length ? Math.round((routineDone / allRoutineItems.length) * 100) : 0}%"></i></div>
        <div class="stat-sub">Morning, afternoon and evening.</div>
      </div>
      <div class="card stat">
        <div class="stat-top"><span>Goals tracked</span>${icon('target', 16)}</div>
        <div class="stat-val">${goals.length}<small>${goals.length === 1 ? 'goal' : 'goals'}</small></div>
        <div class="stat-sub">Measured from focus time, tasks and cards.</div>
      </div>
    </div>

    <div class="prod-cols">
      <div class="prod-col">
        <section class="card">
          <div class="card-head">
            <span class="card-title">${icon('star', 15)} Top priorities</span>
            <span class="hint" style="margin-left:auto">7 lines</span>
          </div>
          <div class="prod-numbered">${prioHtml}</div>
        </section>

        <section class="card">
          <div class="card-head"><span class="card-title">${icon('spark', 15)} Motivation &amp; note</span></div>
          <div class="field">
            <label for="prod-motivation">Motivation</label>
            <textarea id="prod-motivation" class="prod-textarea" data-prod-field="motivation" rows="3" maxlength="300" placeholder="A line that keeps you going…">${esc(prod.motivation || '')}</textarea>
          </div>
          <div class="field" style="margin-top:10px">
            <label for="prod-note">Note</label>
            <textarea id="prod-note" class="prod-textarea" data-prod-field="note" rows="3" maxlength="600" placeholder="Anything to remember…">${esc(prod.note || '')}</textarea>
          </div>
        </section>
      </div>

      <div class="prod-col">
        <section class="card">
          <div class="card-head">
            <span class="card-title">${icon('tasks', 15)} Today’s to-do list</span>
            <span class="hint" style="margin-left:auto">${toDoDone} / ${toDo.length}</span>
          </div>
          <div class="check-list">${toDoHtml}</div>
          <form class="quick-add" data-form="prod-todo-add">
            <input class="input small" name="text" placeholder="Add a to-do…" aria-label="New to-do" autocomplete="off" required maxlength="140" />
            <button type="submit" class="btn small primary">${icon('plus', 13)} Add</button>
          </form>
        </section>

        <section class="card">
          <div class="card-head">
            <span class="card-title">${icon('target', 15)} Goal tracker</span>
            <button type="button" class="card-link" data-nav="progress">All goals ${icon('right', 13)}</button>
          </div>
          ${goalHtml}
        </section>
      </div>

      <div class="prod-col">
        <section class="card">
          <div class="card-head">
            <span class="card-title">${icon('sun', 15)} Daily routine</span>
            <span class="hint" style="margin-left:auto">${routineDone} / ${allRoutineItems.length} done</span>
          </div>
          ${routineHtml}
        </section>
      </div>
    </div>`;
}

/* ------------------------------------------------------- health & fitness */

export function viewHealth(ctx) {
  const { state, todayKey } = ctx;
  const health = state.health || {};
  const week = weekDates(todayKey);
  const workouts = Array.isArray(health.workouts) ? health.workouts : [];
  const habits = Array.isArray(health.habits) ? health.habits : [];
  const measurements = Array.isArray(health.measurements) ? health.measurements : [];
  const habitLog = health.habitLog && typeof health.habitLog === 'object' ? health.habitLog : {};
  const checkins = health.checkins && typeof health.checkins === 'object' ? health.checkins : {};
  const check = checkins[todayKey] || {};
  const mood = Number(check.mood) || 0;
  const energy = Number(check.energy) || 0;
  const water = Math.max(0, Number(check.water) || 0);
  const doneWorkouts = workouts.filter((w) => w && w.done).length;
  const habitsToday = habits.filter((h) => habitLog[todayKey] && habitLog[todayKey][h.id]).length;
  const sleepVals = week
    .map((k) => Number((checkins[k] || {}).sleep))
    .filter((n) => Number.isFinite(n) && n > 0);
  const avgSleep = sleepVals.length ? (sleepVals.reduce((a, b) => a + b, 0) / sleepVals.length).toFixed(1) : '—';

  const vitamins = Array.isArray(health.vitamins) ? health.vitamins : [];
  const vitDone = vitamins.filter((v) => v && v.done).length;
  const journey = health.journey && typeof health.journey === 'object' ? health.journey : {};
  const fasting = health.fasting && typeof health.fasting === 'object' ? health.fasting : { goal: 16, start: '20:00', end: '12:00', log: {} };
  const fastLog = fasting.log && typeof fasting.log === 'object' ? fasting.log : {};
  const fastDone = week.filter((k) => fastLog[k]).length;
  const runs = Array.isArray(health.runs) ? health.runs : [];
  const runsKm = runs.reduce((n, r) => n + (Number(r && r.km) || 0), 0);
  const period = health.period && typeof health.period === 'object' ? health.period : {};
  const lastStart = /^\d{4}-\d{2}-\d{2}$/.test(String(period.lastStart || '')) ? String(period.lastStart) : '';
  const cycleRaw = Number(period.cycleLength);
  const cycleLen = Number.isFinite(cycleRaw) && cycleRaw >= 15 && cycleRaw <= 60 ? Math.round(cycleRaw) : 28;
  const nextPeriod = lastStart ? addDays(lastStart, cycleLen) : '';
  const cycleDay = lastStart ? dayDiff(lastStart, todayKey) + 1 : 0;
  const daysToNext = nextPeriod ? dayDiff(todayKey, nextPeriod) : 0;
  const nextText = !lastStart ? 'Add a start date to see a prediction.' : daysToNext > 1 ? `In ${daysToNext} days` : daysToNext === 1 ? 'Tomorrow' : daysToNext === 0 ? 'Today' : `${Math.abs(daysToNext)} days ago`;

  const scaleRow = (label, attr, current, labels) => `<div class="checkin-row">
      <span class="checkin-label">${esc(label)}</span>
      <div class="scale-dots" role="group" aria-label="${esc(label)} for today">
        ${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="scale-btn${current === n ? ' on' : ''}" data-act="${attr}" data-value="${n}" aria-pressed="${current === n ? 'true' : 'false'}" title="${labels[n - 1]}">${n}</button>`).join('')}
      </div>
      <span class="checkin-val">${current ? esc(labels[current - 1]) : 'Not set'}</span>
    </div>`;

  const measureRows = measurements.map((m) => `<tr>
      <td><button type="button" class="item-open-btn" data-act="obj-open" data-object="measurement" data-id="${esc(m.id)}" title="View and edit measurement">${esc(m.label || 'Untitled')}</button></td>
      ${['weight', 'chest', 'waist', 'hip', 'thigh'].map((metric) => `<td><input class="measure-input" inputmode="decimal" data-health-measure="${esc(m.id)}:${metric}" value="${esc(m[metric] ?? '')}" aria-label="${esc((m.label || 'Week') + ' ' + metric)}" maxlength="10" /></td>`).join('')}
    </tr>`).join('');

  const workoutRows = workouts.map((w, i) => {
    const key = week[i] || todayKey;
    return `<div class="workout-row${w.done ? ' done' : ''}">
        <button type="button" class="task-check${w.done ? ' on' : ''}" data-act="health-workout-done" data-id="${esc(w.id)}" aria-label="${w.done ? 'Reopen' : 'Complete'} workout: ${esc(w.plan || w.label || '')}">${icon('check', 11)}</button>
        <span class="workout-day"><button type="button" class="item-open-btn" data-act="obj-open" data-object="workout" data-id="${esc(w.id)}" title="View and edit workout">${esc(w.day || weekdayShort(key))}<small>${esc(formatDayMonth(key))}</small></button></span>
        <input class="workout-plan" data-health-workout="${esc(w.id)}" value="${esc(w.plan || '')}" placeholder="Plan or rest…" aria-label="Workout for ${esc(w.label || w.day || '')}" maxlength="80" autocomplete="off" />
      </div>`;
  }).join('');

  const vitaminHtml = vitamins.length ? vitamins.map((v) => `<div class="check-item${v.done ? ' done' : ''}">
      <button type="button" class="task-check${v.done ? ' on' : ''}" data-act="health-vitamin" data-id="${esc(v.id)}" aria-label="${v.done ? 'Mark not taken' : 'Mark taken'}: ${esc(v.name)}">${icon('check', 11)}</button>
      <button type="button" class="item-open-btn check-item-text" data-act="obj-open" data-object="vitamin" data-id="${esc(v.id)}" title="View and edit supplement">${esc(v.name)}</button>
    </div>`).join('') : '<div class="empty">No supplements added yet.</div>';

  const fastDays = week.map((k) => {
    const on = Boolean(fastLog[k]);
    return `<button type="button" class="fast-day${on ? ' on' : ''}" data-act="health-fast-day" data-key="${k}" aria-pressed="${on ? 'true' : 'false'}" title="${esc(formatDayLong(k))}">
      <span>${esc(weekdayShort(k).slice(0, 2))}</span><small>${new Date(k + 'T12:00:00').getDate()}</small>
    </button>`;
  }).join('');

  const sortedRuns = runs.slice().sort((a, b) => String((b && b.date) || '').localeCompare(String((a && a.date) || '')));
  const runsHtml = sortedRuns.length ? sortedRuns.map((r) => `<div class="run-row">
      <span class="run-date">${r.date ? esc(formatDayMonth(r.date)) : '—'}</span>
      <div class="run-main"><button type="button" class="item-open-btn" data-act="obj-open" data-object="run" data-id="${esc(r.id)}" title="View and edit run"><b>${r.km ? `${esc(r.km)} km` : 'Run'}${r.minutes ? ` · ${esc(r.minutes)} min` : ''}</b>${r.note ? `<span>${esc(r.note)}</span>` : ''}</button></div>
      <button type="button" class="icon-btn tiny" data-act="run-del" data-id="${esc(r.id)}" title="Delete run" aria-label="Delete run on ${esc(r.date ? formatDayMonth(r.date) : 'unknown date')}">${icon('trash', 12)}</button>
    </div>`).join('') : '<div class="empty">No runs logged yet. Add one below.</div>';

  const journeyField = (field, label, placeholder) => `<label class="field">
      <span class="field-label">${esc(label)}</span>
      <textarea class="prod-textarea" data-health-journey="${field}" rows="2" maxlength="500" placeholder="${esc(placeholder)}">${esc(journey[field] || '')}</textarea>
    </label>`;

  const habitHead = week.map((k) => `<span class="habit-head${k === todayKey ? ' today' : ''}">${esc(weekdayShort(k))}<small>${new Date(k + 'T12:00:00').getDate()}</small></span>`).join('');
  const habitRows = habits.map((h) => `<span class="habit-label">${esc(h.name)}</span>${week.map((k) => {
    const on = Boolean(habitLog[k] && habitLog[k][h.id]);
    return `<button type="button" class="habit-cell${on ? ' on' : ''}" data-act="health-habit" data-key="${k}" data-habit="${esc(h.id)}" aria-pressed="${on ? 'true' : 'false'}" aria-label="${esc(h.name)} on ${esc(formatDayLong(k))}">${icon('check', 13)}</button>`;
  }).join('')}`).join('');

  return `<div class="page-head">
      <div class="page-head-main">
        <div class="eyebrow">More · Health &amp; fitness</div>
        <h1 class="page-title">Health &amp; fitness</h1>
        <p class="page-sub">Small daily habits, a weekly workout plan, body measurements and a quick check-in for mood, energy, water and sleep.</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn small" data-nav="healthtrackers">${icon('heart', 14)} Health trackers</button>
        <button type="button" class="btn small" data-nav="gym">${icon('heart', 14)} Gym log</button>
        <button type="button" class="btn small" data-nav="journal">${icon('notes', 14)} Daily diary</button>
      </div>
    </div>

    <div class="grid stats-4">
      <div class="card stat">
        <div class="stat-top"><span>Workouts this week</span>${icon('heart', 16)}</div>
        <div class="stat-val">${doneWorkouts}<small>of ${workouts.length} done</small></div>
        <div class="bar green"><i style="width:${workouts.length ? Math.round((doneWorkouts / workouts.length) * 100) : 0}%"></i></div>
        <div class="stat-sub">Move in a way that feels good.</div>
      </div>
      <div class="card stat">
        <div class="stat-top"><span>Habits today</span>${icon('check', 16)}</div>
        <div class="stat-val">${habitsToday}<small>of ${habits.length} ticked</small></div>
        <div class="bar blue"><i style="width:${habits.length ? Math.round((habitsToday / habits.length) * 100) : 0}%"></i></div>
        <div class="stat-sub">Tap a box in the habit grid below.</div>
      </div>
      <div class="card stat">
        <div class="stat-top"><span>Water today</span>${icon('heart', 16)}</div>
        <div class="stat-val">${water}<small>cups</small></div>
        <div class="water-dots">${Array.from({ length: 8 }, (_, i) => `<i class="${i < water ? 'on' : ''}"></i>`).join('')}</div>
        <div class="stat-sub">Target: 8 cups a day.</div>
      </div>
      <div class="card stat">
        <div class="stat-top"><span>Average sleep</span>${icon('clock', 16)}</div>
        <div class="stat-val">${avgSleep}<small>${avgSleep === '—' ? '' : 'h'}</small></div>
        <div class="stat-sub">${sleepVals.length ? `${pl(sleepVals.length, 'night')} logged this week` : 'Log sleep in the check-in below.'}</div>
      </div>
    </div>

    <div class="health-top">
      <section class="card">
        <div class="card-head">
          <span class="card-title">${icon('sun', 15)} Today’s check-in</span>
          <span class="hint" style="margin-left:auto">${esc(formatDayLong(todayKey))}</span>
        </div>
        ${scaleRow('Mood', 'health-mood', mood, MOOD_LABELS)}
        ${scaleRow('Energy', 'health-energy', energy, ENERGY_LABELS)}
        <div class="checkin-row">
          <span class="checkin-label">Water</span>
          <div class="water-control">
            <button type="button" class="water-step" data-act="health-water" data-delta="-1" aria-label="Remove one cup">−</button>
            <span class="water-count">${water}</span>
            <button type="button" class="water-step" data-act="health-water" data-delta="1" aria-label="Add one cup">+</button>
            <span class="hint">cups</span>
          </div>
          <span class="water-dots" aria-hidden="true">${Array.from({ length: 8 }, (_, i) => `<i class="${i < water ? 'on' : ''}"></i>`).join('')}</span>
        </div>
        <div class="checkin-row">
          <span class="checkin-label">Sleep</span>
          <input type="number" class="input small health-sleep-input" data-health-checkin="sleep" min="0" max="24" step="0.5" value="${esc(check.sleep ?? '')}" aria-label="Hours of sleep last night" placeholder="0" />
          <span class="hint">hours last night</span>
        </div>
      </section>

      <section class="card">
        <div class="card-head">
          <span class="card-title">${icon('heart', 15)} Weekly workout plan</span>
          <span class="hint" style="margin-left:auto">${doneWorkouts} of ${workouts.length} done</span>
        </div>
        <div class="workout-list">${workoutRows || '<div class="empty">No workout plan yet.</div>'}</div>
      </section>
    </div>

    <div class="health-bottom">
      <section class="card">
        <div class="card-head">
          <span class="card-title">${icon('progress', 15)} Body measurements</span>
          <span class="hint" style="margin-left:auto">weekly log</span>
        </div>
        <div class="measure-wrap">
          <table class="measure-table">
            <thead>
              <tr><th>Week</th><th>Weight (kg)</th><th>Chest (cm)</th><th>Waist (cm)</th><th>Hip (cm)</th><th>Thigh (cm)</th></tr>
            </thead>
            <tbody>${measureRows || '<tr><td colspan="6" class="empty">No measurement rows yet.</td></tr>'}</tbody>
          </table>
        </div>
        <p class="hint" style="margin-top:8px">Numbers are optional. Track what helps you and leave the rest blank.</p>
      </section>

      <section class="card">
        <div class="card-head">
          <span class="card-title">${icon('check', 15)} Habit tracker · this week</span>
          <span class="hint" style="margin-left:auto">${habitsToday} of ${habits.length} today</span>
        </div>
        <div class="habit-wrap">
          <div class="habit-grid">
            <span class="habit-label"></span>
            ${habitHead}
            ${habitRows}
          </div>
        </div>
        <p class="habit-note">Tap a box to tick it off. Today’s column is marked.</p>
      </section>
    </div>

    <h2 class="section-heading">More trackers</h2>
    <div class="health-more-grid">
      <section class="card">
        <div class="card-head">
          <span class="card-title">${icon('spark', 15)} Fitness journey</span>
          <span class="hint" style="margin-left:auto">monthly check-in</span>
          <button type="button" class="card-link" data-act="obj-open" data-object="health-journey" data-id="journey" title="View and edit health journey">Edit journey ${icon('right', 11)}</button>
        </div>
        <div class="journey-grid">
          ${journeyField('monthlyGoal', 'Monthly goal', 'What do you want this month?')}
          ${journeyField('wentWell', 'What went well', 'Small wins and good days…')}
          ${journeyField('changeNext', 'What to change', 'One thing to try next month…')}
          ${journeyField('win', 'Non-scale win', 'Energy, strength, mood or sleep…')}
        </div>
      </section>

      <section class="card">
        <div class="card-head">
          <span class="card-title">${icon('heart', 15)} Vitamins &amp; supplements</span>
          <span class="hint" style="margin-left:auto">${vitDone} of ${vitamins.length} today</span>
        </div>
        <div class="check-list">${vitaminHtml}</div>
        <form class="quick-add" data-form="vitamin-add">
          <input class="input small" name="name" placeholder="Add a vitamin or supplement…" aria-label="New supplement" autocomplete="off" required maxlength="60" />
          <button type="submit" class="btn small primary">${icon('plus', 13)} Add</button>
        </form>
      </section>

      <section class="card">
        <div class="card-head">
          <span class="card-title">${icon('clock', 15)} Intermittent fasting</span>
          <span class="hint" style="margin-left:auto">${fastDone} of 7 days this week</span>
        </div>
        <div class="fast-settings">
          <label class="field"><span class="field-label">Goal (hours)</span><input class="input small" type="number" min="8" max="24" step="1" data-health-fast="goal" value="${esc(fasting.goal ?? 16)}" aria-label="Fasting goal in hours" /></label>
          <label class="field"><span class="field-label">Start</span><input class="input small" type="time" data-health-fast="start" value="${esc(fasting.start || '20:00')}" aria-label="Fast start time" /></label>
          <label class="field"><span class="field-label">End</span><input class="input small" type="time" data-health-fast="end" value="${esc(fasting.end || '12:00')}" aria-label="Fast end time" /></label>
        </div>
        <div class="fast-days" role="group" aria-label="Fasting days this week">${fastDays}</div>
        <p class="habit-note">Tap the days you kept your fasting window. Talk to a doctor first if you have health conditions or take medicine.</p>
      </section>

      <section class="card">
        <div class="card-head">
          <span class="card-title">${icon('calendar', 15)} Period tracker</span>
          <span class="hint" style="margin-left:auto">${lastStart && cycleDay > 0 ? `Cycle day ${cycleDay}` : 'Add a date to start'}</span>
        </div>
        <div class="period-grid">
          <label class="field"><span class="field-label">Last period start</span><input class="input" type="date" data-health-period="lastStart" value="${esc(period.lastStart || '')}" aria-label="Last period start date" /></label>
          <label class="field"><span class="field-label">Cycle length (days)</span><input class="input" type="number" min="15" max="60" step="1" data-health-period="cycleLength" value="${esc(period.cycleLength || '28')}" aria-label="Cycle length in days" /></label>
        </div>
        <div class="period-prediction">
          <span class="eyebrow">Predicted next period</span>
          <b>${nextPeriod ? esc(formatDayLong(nextPeriod)) : '—'}</b>
          <span class="hint">${esc(nextText)} · predictions are a guide, not proof.</span>
        </div>
        <label class="field"><span class="field-label">Notes</span><textarea class="prod-textarea" data-health-period="notes" rows="2" maxlength="400" placeholder="Flow, cramps, mood, anything to remember…">${esc(period.notes || '')}</textarea></label>
      </section>

      <section class="card span-2">
        <div class="card-head">
          <span class="card-title">${icon('flame', 15)} Running log</span>
          <span class="hint" style="margin-left:auto">${pl(runs.length, 'run')} · ${runsKm.toFixed(1)} km total</span>
        </div>
        <div class="run-list">${runsHtml}</div>
        <form class="quick-add run-form" data-form="run-add">
          <input class="input small" type="date" name="date" value="${todayKey}" aria-label="Run date" required />
          <input class="input small" type="number" name="km" min="0.1" max="200" step="0.1" placeholder="km" aria-label="Distance in km" required />
          <input class="input small" type="number" name="minutes" min="1" max="600" step="1" placeholder="minutes" aria-label="Time in minutes" required />
          <input class="input small run-note" name="note" placeholder="Note (optional)…" aria-label="Run note" autocomplete="off" maxlength="80" />
          <button type="submit" class="btn small primary">${icon('plus', 13)} Add run</button>
        </form>
      </section>
    </div>`;
}
