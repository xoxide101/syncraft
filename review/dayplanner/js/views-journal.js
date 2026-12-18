// Journal page: daily diary. Shows the dashboard and health data for the day
// plus notes the user can add, edit and delete. Reads state only; actions.js
// makes every change.

import { icon } from './icons.js?v=20261217zu';
import { esc, addDays, formatDayLong, formatDayMonth, weekdayShort, startOfWeek } from './logic.js?v=20261217zu';
import { pl } from './views-core.js?v=20261217zu';
import { MOOD_LABELS, SORENESS_LABELS, STEPS_GOAL_DEFAULT } from './health-trackers.js?v=20261217zu';
import {
  validJournalDay, journalDayData, journalDaysWithEntries, journalStreak, journalMoodLabel, JOURNAL_MOODS,
  JOURNAL_TEMPLATES, journalTemplate, journalMoodTrend, JOURNAL_RANGE_MAX_DAYS,
} from './journal.js?v=20261217zu';
import { GYM_WEEKDAYS } from './gym.js?v=20261217zu';
import { reminderStatus, weeklySummary } from './reminders.js?v=20261217zu';

const QUALITY_LABEL = { good: 'Good sleep', average: 'Average sleep', poor: 'Poor sleep' };
const INTENSITY_LABEL = { easy: 'Easy', moderate: 'Moderate', hard: 'Hard' };
const TYPE_LABEL = { strength: 'Strength', cardio: 'Cardio', mobility: 'Mobility', sport: 'Sport', other: 'Other' };

function statCard(label, iconName, value, unit, sub) {
  return `<div class="card stat">
      <div class="stat-top"><span>${esc(label)}</span>${icon(iconName, 16)}</div>
      <div class="stat-val">${value}${unit ? `<small>${esc(unit)}</small>` : ''}</div>
      <div class="stat-sub">${sub}</div>
    </div>`;
}

function row(label, value) {
  return `<div class="jr-row"><span>${esc(label)}</span><b>${esc(String(value))}</b></div>`;
}

function dayCard(title, iconName, body) {
  return `<section class="card jr-card">
      <div class="card-head"><span class="card-title">${icon(iconName, 15)} ${esc(title)}</span></div>
      ${body}
    </section>`;
}

function printRangeForm(kind, from, to) {
  return `<form class="print-range-form card" data-form="${kind}-print-range">
      <b>${icon('notes', 14)} Print date range</b>
      <label class="field"><span class="field-label">From</span><input class="input small" type="date" name="from" value="${esc(from)}" aria-label="Print range start date" required /></label>
      <label class="field"><span class="field-label">To</span><input class="input small" type="date" name="to" value="${esc(to)}" aria-label="Print range end date" required /></label>
      <button type="submit" class="btn small">${icon('notes', 13)} Print range</button>
      <span class="hint">Use one week or any range up to ${JOURNAL_RANGE_MAX_DAYS} days. Choose Save as PDF in the print dialog to save a PDF.</span>
    </form>`;
}

// SVG chart: mood line, sleep line and water bars for the last 14 days.
function moodHealthChartHtml(state, todayKey) {
  const trend = journalMoodTrend(state, todayKey, 14);
  const n = trend.rows.length;
  const left = 30;
  const right = 548;
  const top = 16;
  const lineBottom = 116;
  const barBottom = 164;
  const barMax = 36;
  const step = (right - left) / Math.max(1, n - 1);
  const x = (i) => Math.round((left + i * step) * 10) / 10;
  const moodY = (v) => Math.round((lineBottom - (Math.min(5, Math.max(0, v)) / 5) * (lineBottom - top)) * 10) / 10;
  const sleepY = (v) => Math.round((lineBottom - (Math.min(10, Math.max(0, v)) / 10) * (lineBottom - top)) * 10) / 10;
  const maxWater = Math.max(trend.target, ...trend.rows.map((r) => r.water), 1);
  const moodPts = trend.rows.map((r, i) => (r.mood > 0 ? `${x(i)},${moodY(r.mood)}` : '')).filter(Boolean).join(' ');
  const sleepPts = trend.rows.map((r, i) => (r.sleep > 0 ? `${x(i)},${sleepY(r.sleep)}` : '')).filter(Boolean).join(' ');
  const bars = trend.rows.map((r, i) => {
    const h = Math.round((r.water / maxWater) * barMax);
    const y = barBottom - h;
    return `<rect class="mh-water${r.water >= trend.target ? ' met' : ''}" x="${Math.round((x(i) - 8) * 10) / 10}" y="${y}" width="16" height="${h}" rx="2" data-day="${r.day}"><title>${esc(formatDayLong(r.day))} · ${r.water} of ${trend.target} glasses</title></rect>`;
  }).join('');
  const moodDots = trend.rows.map((r, i) => (r.mood > 0 ? `<circle class="mh-mood" cx="${x(i)}" cy="${moodY(r.mood)}" r="3.2" data-day="${r.day}"><title>${esc(formatDayLong(r.day))} · Mood ${r.mood} of 5</title></circle>` : '')).join('');
  const sleepDots = trend.rows.map((r, i) => (r.sleep > 0 ? `<circle class="mh-sleep" cx="${x(i)}" cy="${sleepY(r.sleep)}" r="2.8" data-day="${r.day}"><title>${esc(formatDayLong(r.day))} · Sleep ${r.sleep} h</title></circle>` : '')).join('');
  const grid = [0, 0.25, 0.5, 0.75, 1].map((f) => `<line class="mh-grid" x1="${left}" x2="${right}" y1="${lineBottom - f * (lineBottom - top)}" y2="${lineBottom - f * (lineBottom - top)}" />`).join('');
  const labels = trend.rows.map((r, i) => (i % 3 === 0 || i === n - 1 ? `<text class="mh-label" x="${x(i)}" y="182" text-anchor="middle">${esc(weekdayShort(r.day).slice(0, 2))} ${Number(r.day.slice(8, 10))}</text>` : '')).join('');
  const corr = (nPairs, value) => (nPairs >= 3 ? `${value > 0 ? '+' : ''}${value}` : 'needs 3 days');
  return `<section class="card" aria-label="Mood against sleep and water">
      <div class="card-head">
        <span class="card-title">${icon('progress', 15)} Mood vs sleep &amp; water · last 14 days</span>
        <span class="hint" style="margin-left:auto">${pl(trend.moodDays, 'day')} with mood</span>
      </div>
      <div class="jr-chart-wrap">
        <svg class="jr-chart" viewBox="0 0 560 190" role="img" aria-label="Mood line against sleep line and water bars for the last 14 days">
          ${grid}
          <line class="mh-axis" x1="${left}" x2="${right}" y1="${lineBottom}" y2="${lineBottom}" />
          <line class="mh-axis" x1="${left}" x2="${right}" y1="${barBottom}" y2="${barBottom}" />
          ${bars}
          ${moodPts ? `<polyline class="mh-line mh-mood-line" points="${moodPts}" />` : ''}
          ${sleepPts ? `<polyline class="mh-line mh-sleep-line" points="${sleepPts}" />` : ''}
          ${moodDots}${sleepDots}${labels}
          <text class="mh-label" x="4" y="22">5</text>
          <text class="mh-label" x="4" y="116">0</text>
        </svg>
      </div>
      <div class="jr-chart-legend">
        <span><i class="mh-swatch mood"></i> Mood (0–5)</span>
        <span><i class="mh-swatch sleep"></i> Sleep (0–10 h)</span>
        <span><i class="mh-swatch water"></i> Water glasses (goal ${trend.target})</span>
      </div>
      <p class="hint">Mood vs sleep: ${pl(trend.sleepPairs, 'paired day')}, correlation ${corr(trend.sleepPairs, trend.corrSleep)}. Mood vs water: ${pl(trend.waterPairs, 'paired day')}, correlation ${corr(trend.waterPairs, trend.corrWater)}. These links show patterns, not proof.</p>
    </section>`;
}

export function viewJournal(ctx) {
  const { state, ui, todayKey } = ctx;
  const day = validJournalDay(ui.journalDay) || todayKey;
  const data = journalDayData(state, day);
  const counts = journalDaysWithEntries(state.life || {});
  const streak = journalStreak(state.life || {}, todayKey);
  const editing = ui.journalEdit ? data.entries.find((e) => e.id === ui.journalEdit) || null : null;
  const tpl = journalTemplate(ui.journalTemplate || 'blank');
  const reminderList = reminderStatus(state, todayKey, new Date());
  const week = weeklySummary(state, todayKey);

  const weekStart = startOfWeek(day);
  const weekCells = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)).map((k) => {
    const n = counts[k] || 0;
    const cls = ['ht-day'];
    if (n > 0) cls.push('met');
    if (k === day) cls.push('on');
    if (k === todayKey) cls.push('today');
    return `<button type="button" class="${cls.join(' ')}" data-act="journal-day-pick" data-key="${k}" aria-pressed="${k === day ? 'true' : 'false'}" title="${esc(formatDayLong(k))}${n ? ` · ${pl(n, 'note')}` : ''}">
      <span class="ht-day-dow">${esc(weekdayShort(k).slice(0, 2))}</span>
      <span class="ht-day-num">${Number(k.slice(8, 10))}</span>
      <span class="ht-day-val">${n ? `${n} note${n === 1 ? '' : 's'}` : '—'}</span>
    </button>`;
  }).join('');

  const sleep = data.sleep;
  const moodWord = data.mood.avg ? (MOOD_LABELS[Math.round(data.mood.avg) - 1] || '') : '';
  const sleepSub = [sleep.quality ? QUALITY_LABEL[sleep.quality] : '', sleep.bedtime && sleep.wake ? `${sleep.bedtime}–${sleep.wake}` : ''].filter(Boolean).join(' · ') || 'No sleep logged.';

  const sleepBody = `${row('Hours', sleep.hours ? `${sleep.hours} h` : '—')}
    ${row('Bedtime', sleep.bedtime || '—')}
    ${row('Wake time', sleep.wake || '—')}
    ${row('Quality', sleep.quality ? QUALITY_LABEL[sleep.quality] : '—')}
    ${row('Sleep score', sleep.score ? `${sleep.score} of 100` : '—')}
    <p class="hint">${sleep.note ? `Sleep note: ${esc(sleep.note)}` : 'No sleep note for this night.'}</p>`;

  const waterBody = `${row('Glasses', `${data.water.glasses} of ${data.water.target}`)}
    ${row('Litres', `${data.water.litres} L of ${data.water.goalLitres} L`)}
    ${row('Glass size', `${data.water.glassMl} ml`)}
    <p class="hint">${data.water.glasses >= data.water.target ? 'Target met.' : 'Target not met yet.'}</p>`;

  const moodMealsBody = `${data.mood.parts.length ? `<ul class="jr-list">${data.mood.parts.map((p) => `<li>${esc(p.label)}: ${esc(String(p.value))} of 5 · ${esc(p.word)}</li>`).join('')}</ul>` : '<p class="hint">No mood logged for this day.</p>'}
    ${data.meals.length ? `<ul class="jr-list">${data.meals.map((m) => `<li><b>${esc(m.label)}:</b> ${esc(m.text)}</li>`).join('')}</ul>` : '<p class="hint">No meals logged for this day.</p>'}`;

  const habitsBody = data.habits.length
    ? `<ul class="jr-list">${data.habits.map((h) => `<li>${h.done ? '✓' : '○'} ${esc(h.name)}</li>`).join('')}</ul>
      <p class="hint">${data.habits.filter((h) => h.done).length} of ${data.habits.length} habits ticked.</p>`
    : '<p class="hint">No habits set up.</p>';

  const gymBody = data.gym.sessions.length
    ? `<ul class="jr-list">${data.gym.sessions.map((s) => `<li><b>${esc(s.title)}</b> · ${s.minutes ? `${s.minutes} min` : 'no time'} · ${esc(TYPE_LABEL[s.type] || 'Other')} · ${esc(INTENSITY_LABEL[s.intensity] || 'Moderate')}${s.details ? `<br><span class="hint">${esc(s.details.split('\n').filter(Boolean).slice(0, 3).join(' · '))}</span>` : ''}</li>`).join('')}</ul>
      <p class="hint">${data.gym.minutes} minutes of gym work this day.</p>
      <button type="button" class="btn small" data-nav="gym">${icon('heart', 13)} Open gym log</button>`
    : '<p class="hint">No gym session logged for this day.</p><button type="button" class="btn small" data-nav="gym">Open gym log</button>';

  const daily = data.daily;
  const dailyBits = [
    daily.steps ? `Steps: ${daily.steps} of ${STEPS_GOAL_DEFAULT}` : '',
    daily.heartRate ? `Heart rate: ${daily.heartRate} bpm` : '',
    daily.calories ? `Calories: ${daily.calories} kcal` : '',
    daily.weightKg ? `Weight: ${daily.weightKg} kg` : '',
    daily.soreness ? `Soreness: ${SORENESS_LABELS[daily.soreness] || daily.soreness}${daily.sorenessArea ? ` (${daily.sorenessArea})` : ''}` : '',
    daily.waist ? `Waist: ${daily.waist} cm` : '',
    daily.chest ? `Chest: ${daily.chest} cm` : '',
    daily.hips ? `Hips: ${daily.hips} cm` : '',
    daily.arm ? `Arm: ${daily.arm} cm` : '',
    daily.thigh ? `Thigh: ${daily.thigh} cm` : '',
  ].filter(Boolean);
  const dailyBody = dailyBits.length
    ? `<ul class="jr-list">${dailyBits.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>
      <button type="button" class="btn small" data-nav="healthtrackers">${icon('heart', 13)} Open health trackers</button>`
    : '<p class="hint">No steps, weight, vitals or soreness logged for this day.</p><button type="button" class="btn small" data-nav="healthtrackers">Open health trackers</button>';

  const tasksBody = data.tasks.due.length
    ? `<ul class="jr-list">${data.tasks.due.map((t) => `<li>${t.done ? '✓' : '○'} ${esc(t.title)}${t.time ? ` · ${esc(t.time)}` : ''}</li>`).join('')}</ul>
      <p class="hint">${data.tasks.done} of ${data.tasks.total} tasks done.</p>`
    : '<p class="hint">No tasks due on this day.</p>';

  const eventsBody = data.events.length
    ? `<ul class="jr-list">${data.events.map((ev) => `<li>${ev.start ? `<b>${esc(ev.start)}${ev.end ? `–${esc(ev.end)}` : ''}</b> · ` : ''}${esc(ev.title)}${ev.location ? ` · ${esc(ev.location)}` : ''}</li>`).join('')}</ul>`
    : '<p class="hint">No events on this day.</p>';

  const hasCheckin = data.checkin.mood || data.checkin.energy || data.checkin.water || data.checkin.sleep;
  const checkinBody = hasCheckin
    ? `${row('Mood', data.checkin.mood ? `${data.checkin.mood} of 5 · ${MOOD_LABELS[data.checkin.mood - 1] || ''}` : '—')}
      ${row('Energy', data.checkin.energy ? `${data.checkin.energy} of 5` : '—')}
      ${row('Water', data.checkin.water ? `${data.checkin.water} glasses` : '—')}
      ${row('Sleep', data.checkin.sleep ? `${data.checkin.sleep} h` : '—')}
      <p class="hint">From the Health &amp; fitness check-in.</p>`
    : '<p class="hint">No Health &amp; fitness check-in on this day.</p>';

  const priorityBody = data.priorities.length
    ? `<ul class="jr-list">${data.priorities.slice(0, 5).map((p) => `<li>${p.done ? '✓' : '○'} ${esc(p.text)}</li>`).join('')}</ul>
      <p class="hint">Today’s top priorities from Productivity.</p>`
    : '';

  const summaryCards = [
    dayCard('Sleep', 'clock', sleepBody),
    dayCard('Water', 'heart', waterBody),
    dayCard('Mood & meals', 'sun', moodMealsBody),
    dayCard('Habits', 'flame', habitsBody),
    dayCard('Gym', 'flame', gymBody),
    dayCard('Steps & body', 'heart', dailyBody),
    dayCard('Tasks due', 'check', tasksBody),
    dayCard('Events', 'calendar', eventsBody),
    dayCard('Health check-in', 'heart', checkinBody),
    day === todayKey && priorityBody ? dayCard('Top priorities', 'star', priorityBody) : '',
  ].filter(Boolean).join('');

  const entryCards = data.entries.length
    ? data.entries.map((e) => `<article class="card journal-entry" data-journal-entry="${esc(e.id)}">
        <div class="journal-head">
          <div>
            <span class="eyebrow">${esc(formatDayLong(e.date))}</span>
            <h3>${esc(e.title)}</h3>
          </div>
          <div class="journal-head-right">
            ${e.mood ? `<span class="chip">${esc(journalMoodLabel(e.mood))}</span>` : ''}
            <button type="button" class="icon-btn tiny" data-act="journal-edit" data-id="${esc(e.id)}" title="Edit note" aria-label="Edit journal note: ${esc(e.title)}">${icon('edit', 12)}</button>
            <button type="button" class="icon-btn tiny" data-act="journal-del" data-id="${esc(e.id)}" title="Delete note" aria-label="Delete journal note: ${esc(e.title)}">${icon('trash', 12)}</button>
          </div>
        </div>
        <p class="journal-body">${esc(e.body)}</p>
      </article>`).join('')
    : '<div class="card"><div class="empty">No notes for this day yet. Add a note in the form.</div></div>';

  const moodValue = editing ? editing.mood : tpl.mood;
  const moodOpts = JOURNAL_MOODS.map(([id, label]) => `<option value="${id}"${moodValue === id ? ' selected' : ''}>${esc(label)}</option>`).join('');
  const templateChips = JOURNAL_TEMPLATES.map((t) => `<button type="button" class="btn small${!editing && tpl.id === t.id ? ' primary' : ''}" data-act="journal-template" data-template="${esc(t.id)}" aria-pressed="${!editing && tpl.id === t.id ? 'true' : 'false'}">${esc(t.label)}</button>`).join('');
  const editor = `<section class="card journal-add-card" id="journal-editor">
      <div class="card-head">
        <span class="card-title">${icon(editing ? 'edit' : 'plus', 15)} ${editing ? 'Edit note' : 'Add a note for this day'}</span>
        ${editing ? '<span class="hint" style="margin-left:auto">Editing</span>' : ''}
      </div>
      ${editing ? '' : `<div class="jr-templates" role="group" aria-label="Journal templates"><span class="field-label">Templates</span><div class="jr-template-row">${templateChips}</div></div>`}
      <form class="journal-form" data-form="journal-save">
        <input type="hidden" name="id" value="${editing ? esc(editing.id) : ''}" />
        <label class="field"><span class="field-label">Title</span>
          <input class="input" name="title" value="${esc(editing ? editing.title : tpl.title)}" placeholder="e.g. A good gym day" maxlength="100" autocomplete="off" aria-label="Journal note title" />
        </label>
        <div class="journal-form-row">
          <label class="field"><span class="field-label">Mood</span><select class="input" name="mood" aria-label="Journal mood">${moodOpts}</select></label>
          <label class="field"><span class="field-label">Date</span><input class="input" type="date" name="date" value="${esc(editing ? editing.date : day)}" required aria-label="Journal note date" /></label>
        </div>
        <label class="field"><span class="field-label">Note / details</span>
          <textarea class="prod-textarea" name="body" rows="7" placeholder="What happened today? Add details, feelings, wins or what to change tomorrow." required maxlength="4000" aria-label="Journal note body">${editing ? esc(editing.body) : esc(tpl.body)}</textarea>
        </label>
        <div class="gym-form-foot">
          <button type="submit" class="btn small primary">${icon('check', 13)} ${editing ? 'Save changes' : 'Add note'}</button>
          ${editing ? '<button type="button" class="btn small" data-act="journal-cancel-edit">Cancel</button>' : ''}
        </div>
        <p class="hint">Notes save to this day. Pick a template, fill in the blanks, then edit or delete the note later.</p>
      </form>
    </section>`;

  const dayNames = { 1: 'Mon', 2: 'Tue', 3: 'Wed', 4: 'Thu', 5: 'Fri', 6: 'Sat', 7: 'Sun' };
  const reminderDayBoxes = GYM_WEEKDAYS.map((d) => `<label class="reminder-day"><input type="checkbox" name="gymDays" value="${d.weekday}"${state.reminders && state.reminders.gym && state.reminders.gym.days && state.reminders.gym.days.includes(d.weekday) ? ' checked' : ''} /><span>${esc(d.label)}</span></label>`).join('');
  const reminderStatusHtml = reminderList.map((r) => `<li class="reminder-status${r.due ? ' due' : r.doneToday ? ' done' : ''}"><b>${esc(r.label)}</b> · ${esc(r.text)}</li>`).join('');
  const remindersSection = `<section class="jr-section" aria-label="Reminders and weekly summary">
      <div class="jr-grid">
        <section class="card">
          <div class="card-head">
            <span class="card-title">${icon('clock', 15)} Reminders</span>
            <span class="hint" style="margin-left:auto">Diary note and workout</span>
          </div>
          <form class="gym-form" data-form="reminder-save">
            <div class="reminder-row">
              <label class="reminder-check"><input type="checkbox" name="journalOn"${state.reminders && state.reminders.journal && state.reminders.journal.enabled ? ' checked' : ''} /><span>Remind me to write a diary note</span></label>
              <input class="input small" type="time" name="journalTime" value="${esc((state.reminders && state.reminders.journal && state.reminders.journal.time) || '20:00')}" aria-label="Diary reminder time" />
            </div>
            <div class="reminder-row">
              <label class="reminder-check"><input type="checkbox" name="gymOn"${state.reminders && state.reminders.gym && state.reminders.gym.enabled ? ' checked' : ''} /><span>Remind me to log a workout</span></label>
              <input class="input small" type="time" name="gymTime" value="${esc((state.reminders && state.reminders.gym && state.reminders.gym.time) || '18:00')}" aria-label="Workout reminder time" />
            </div>
            <div class="reminder-days" role="group" aria-label="Workout reminder days">${reminderDayBoxes}</div>
            <div class="gym-form-foot">
              <button type="submit" class="btn small primary">${icon('check', 13)} Save reminders</button>
              <button type="button" class="btn small" data-act="reminder-browser">${icon('clock', 13)} Browser alerts</button>
            </div>
            <p class="hint">Browser alerts ask for notification permission. The status below works on this page even without alerts.</p>
          </form>
          <ul class="jr-list reminder-status-list">${reminderStatusHtml}</ul>
        </section>
        <section class="card">
          <div class="card-head">
            <span class="card-title">${icon('star', 15)} Weekly summary</span>
            <span class="hint" style="margin-left:auto">${esc(formatDayMonth(week.weekStart, true))} to ${esc(formatDayMonth(week.weekEnd, true))}</span>
          </div>
          <div class="jr-list">
            <div class="jr-row"><span>Diary notes</span><b>${week.journalNotes} · ${week.journalDays} of 7 days</b></div>
            <div class="jr-row"><span>Workouts</span><b>${week.gymSessions} · ${week.gymMinutes} min · ${week.gymVolume} kg volume</b></div>
            <div class="jr-row"><span>Average sleep</span><b>${week.avgSleep ? `${week.avgSleep} h` : '—'} · ${pl(week.sleepNights, 'night')}</b></div>
            <div class="jr-row"><span>Water target</span><b>${week.waterMetDays} of 7 days</b></div>
            <div class="jr-row"><span>Average mood</span><b>${week.moodAvg ? `${week.moodAvg} of 5` : '—'}</b></div>
            <div class="jr-row"><span>Average steps</span><b>${week.stepsAvg || '—'} · ${pl(week.stepsDays, 'day')}</b></div>
          </div>
          <div class="gym-form-foot" style="margin-top:8px">
            <button type="button" class="btn small" data-act="weekly-summary-print">${icon('notes', 13)} Print weekly summary</button>
            <span class="hint">Save as PDF from the print dialog.</span>
          </div>
        </section>
      </div>
    </section>`;

  return `<div class="page-head">
      <div class="page-head-main">
        <div class="eyebrow">Plan · Journal / daily diary</div>
        <h1 class="page-title">Journal</h1>
        <p class="page-sub">Daily diary: the day’s sleep, water, mood, meals, habits, gym, tasks and events on one page, plus your own notes that you can add, edit and delete.</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn small" data-act="journal-day-prev" aria-label="Previous day">${icon('left', 13)} Prev</button>
        <button type="button" class="btn small" data-act="journal-day-today">Today</button>
        <button type="button" class="btn small" data-act="journal-day-next" aria-label="Next day">Next ${icon('right', 13)}</button>
        <button type="button" class="btn small" data-act="journal-print">${icon('notes', 14)} Print day</button>
        <button type="button" class="btn small" data-act="journal-print-week">${icon('notes', 14)} Print week</button>
        <button type="button" class="btn small" data-nav="healthtrackers">${icon('heart', 14)} Health trackers</button>
      </div>
    </div>

    <div class="ht-daybar">
      <b>${icon('calendar', 14)} ${esc(formatDayLong(day))}</b>
      <span class="hint">${day === todayKey ? 'Today' : 'Pick Today to jump back.'} · ${pl(data.entries.length, 'note')} on this day · Journal streak: ${pl(streak.current, 'day')}</span>
    </div>

    ${printRangeForm('journal', weekStart, addDays(weekStart, 6))}

    <section class="card" style="margin-bottom:14px">
      <div class="card-head">
        <span class="card-title">${icon('calendar', 15)} Week of ${esc(formatDayMonth(weekStart))}</span>
        <span class="hint" style="margin-left:auto">Pick a day to read or write about it</span>
      </div>
      <div class="jr-week">${weekCells}</div>
    </section>

    <div class="grid stats-4">
      ${statCard('Sleep', 'clock', sleep.hours ? esc(String(sleep.hours)) : '—', sleep.hours ? 'h' : '', sleepSub)}
      ${statCard('Water', 'heart', String(data.water.glasses), `of ${data.water.target}`, `${data.water.litres} L of ${data.water.goalLitres} L today.`)}
      ${statCard('Mood', 'sun', data.mood.avg ? esc(String(data.mood.avg)) : '—', data.mood.avg ? 'of 5' : '', `${data.mood.parts.length} of 5 parts logged${moodWord ? ` · ${esc(moodWord)}` : ''}.`)}
      ${statCard('Gym', 'flame', data.gym.minutes ? esc(String(data.gym.minutes)) : '—', data.gym.minutes ? 'min' : '', data.gym.sessions.length ? pl(data.gym.sessions.length, 'session') + ' logged this day.' : 'No gym session logged this day.')}
    </div>

    <section class="jr-section">
      <div class="card-head" style="margin-bottom:8px">
        <span class="card-title">${icon('glance', 15)} Day at a glance</span>
        <span class="hint" style="margin-left:auto">From your dashboard and health data for ${esc(formatDayLong(day))}</span>
      </div>
      <div class="jr-grid">${summaryCards}</div>
    </section>

    ${moodHealthChartHtml(state, todayKey)}

    ${remindersSection}

    <section class="jr-section">
      <div class="card-head" style="margin-bottom:8px">
        <span class="card-title">${icon('notes', 15)} Journal notes</span>
        <span class="hint" style="margin-left:auto">${pl(data.entries.length, 'note')} · ${pl(data.entries.reduce((n, e) => n + e.body.split(/\s+/).filter(Boolean).length, 0), 'word')}</span>
      </div>
      <div class="journal-layout">
        <div class="journal-list">${entryCards}</div>
        ${editor}
      </div>
    </section>`;
}
