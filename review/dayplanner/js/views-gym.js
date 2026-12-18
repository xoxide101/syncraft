// Gym log page: workout sessions, what you did in each session and weekly goals.
// This page reads state only; actions.js makes every change.

import { icon } from './icons.js?v=20261217zu';
import { esc, addDays, formatDayLong, formatDayMonth, weekdayShort, startOfWeek } from './logic.js?v=20261217zu';
import { pl } from './views-core.js?v=20261217zu';
import {
  normalizeGym, gymSummary, gymWeekRows, gymRoutineWeek, gymVolumeTrend, gymPersonalBests, gymExerciseHistory,
  GYM_TYPES, GYM_TYPE_LABELS, GYM_INTENSITIES, GYM_INTENSITY_LABELS, GYM_WEEKDAYS, GYM_REST,
  GYM_GOAL_MAX_SESSIONS, GYM_GOAL_MAX_MINUTES, GYM_SESSION_MAX_MINUTES, GYM_TEMPLATE_LIMIT,
} from './gym.js?v=20261217zu';

function statCard(label, iconName, value, unit, sub) {
  return `<div class="card stat">
      <div class="stat-top"><span>${esc(label)}</span>${icon(iconName, 16)}</div>
      <div class="stat-val">${value}${unit ? `<small>${esc(unit)}</small>` : ''}</div>
      <div class="stat-sub">${sub}</div>
    </div>`;
}

function sessionForm(ctx, session, template) {
  const { todayKey } = ctx;
  const editing = Boolean(session);
  const base = editing
    ? session
    : template
      ? { date: todayKey, title: template.name, type: template.type, minutes: template.minutes, intensity: template.intensity, details: template.details, notes: '' }
      : { date: todayKey, title: '', type: 'strength', minutes: '', intensity: 'moderate', details: '', notes: '' };
  const value = base;
  const typeOpts = GYM_TYPES.map((t) => `<option value="${t.id}"${value.type === t.id ? ' selected' : ''}>${esc(t.label)}</option>`).join('');
  const intOpts = GYM_INTENSITIES.map((i) => `<option value="${i.id}"${value.intensity === i.id ? ' selected' : ''}>${esc(i.label)}</option>`).join('');
  return `<form class="gym-form" data-form="gym-save" id="gym-editor">
      <input type="hidden" name="id" value="${editing ? esc(value.id) : ''}" />
      ${!editing && template ? `<p class="hint gym-template-note">Using template: <b>${esc(template.name)}</b> <button type="button" class="card-link" data-act="gym-clear-template">Clear</button></p>` : ''}
      <label class="field"><span class="field-label">What did you do?</span>
        <input class="input" name="title" value="${esc(value.title || '')}" placeholder="e.g. Upper body strength" required maxlength="80" autocomplete="off" aria-label="Workout title" />
      </label>
      <div class="gym-form-row">
        <label class="field"><span class="field-label">Date</span><input class="input small" type="date" name="date" value="${esc(value.date || todayKey)}" required aria-label="Workout date" /></label>
        <label class="field"><span class="field-label">Type</span><select class="input small" name="type" aria-label="Workout type">${typeOpts}</select></label>
        <label class="field"><span class="field-label">Minutes</span><input class="input small" type="number" name="minutes" min="0" max="${GYM_SESSION_MAX_MINUTES}" step="5" value="${value.minutes ? esc(String(value.minutes)) : ''}" placeholder="45" aria-label="Workout minutes" /></label>
      </div>
      <label class="field"><span class="field-label">How hard was it?</span>
        <select class="input small" name="intensity" aria-label="Workout intensity">${intOpts}</select>
      </label>
      <label class="field"><span class="field-label">Workout details</span>
        <textarea class="prod-textarea" name="details" rows="4" placeholder="Exercises, sets, reps, weights, distance, how it went…" maxlength="1500" aria-label="Workout details">${esc(value.details || '')}</textarea>
      </label>
      <label class="field"><span class="field-label">Notes (optional)</span>
        <input class="input" name="notes" value="${esc(value.notes || '')}" placeholder="How did you feel? Anything to remember?" maxlength="400" autocomplete="off" aria-label="Workout notes" />
      </label>
      <div class="gym-form-foot">
        <button type="submit" class="btn small primary">${icon('check', 13)} ${editing ? 'Save changes' : 'Save workout'}</button>
        ${editing ? `<button type="button" class="btn small" data-act="gym-cancel-edit">Cancel</button>` : ''}
      </div>
      <p class="hint">${editing ? 'Edit anything and save. The session stays on the same day unless you change the date.' : 'Add each gym session with the details you want to remember. Write lines like “Bench press 3 × 8 at 35 kg” to track personal bests and volume.'}</p>
    </form>`;
}

export function viewGym(ctx) {
  const { state, ui, todayKey } = ctx;
  const gym = normalizeGym(state.gym);
  const sum = gymSummary(gym, todayKey);
  const week = gymWeekRows(gym, todayKey);
  const routine = gymRoutineWeek(gym, todayKey);
  const volume = gymVolumeTrend(gym, todayKey, 8);
  const bests = gymPersonalBests(gym);
  const history = gymExerciseHistory(gym);
  const editId = ui.gymEdit && gym.sessions.some((s) => s.id === ui.gymEdit) ? ui.gymEdit : '';
  const editing = editId ? gym.sessions.find((s) => s.id === editId) : null;
  const tplId = !editing && ui.gymTemplate && gym.templates.some((t) => t.id === ui.gymTemplate) ? ui.gymTemplate : '';
  const activeTpl = tplId ? gym.templates.find((t) => t.id === tplId) : null;

  const weekCells = week.map((row) => {
    const d = Number(row.day.slice(8, 10));
    const cls = ['ht-day'];
    if (row.count > 0) cls.push('met');
    if (row.today) cls.push('today');
    const value = row.count > 0 ? `${row.minutes}m` : '—';
    return `<div class="${cls.join(' ')}" title="${esc(formatDayLong(row.day))} · ${pl(row.count, 'session')}">
      <span class="ht-day-dow">${esc(weekdayShort(row.day).slice(0, 2))}</span>
      <span class="ht-day-num">${d}</span>
      <span class="ht-day-val">${value}</span>
    </div>`;
  }).join('');

  const sessions = gym.sessions.length
    ? gym.sessions.map((s) => `<article class="card gym-session" data-gym-session="${esc(s.id)}">
        <div class="gym-head">
          <div>
            <span class="eyebrow">${esc(formatDayLong(s.date))}</span>
            <h3>${esc(s.title)}</h3>
          </div>
          <div class="gym-entry-acts">
            <button type="button" class="icon-btn tiny" data-act="gym-edit" data-id="${esc(s.id)}" title="Edit workout" aria-label="Edit workout: ${esc(s.title)}">${icon('edit', 13)}</button>
            <button type="button" class="icon-btn tiny" data-act="gym-del" data-id="${esc(s.id)}" title="Delete workout" aria-label="Delete workout: ${esc(s.title)}">${icon('trash', 13)}</button>
          </div>
        </div>
        <div class="gym-meta">
          <span class="chip">${esc(GYM_TYPE_LABELS[s.type] || 'Other')}</span>
          <span class="chip">${s.minutes ? `${s.minutes} min` : 'No time logged'}</span>
          <span class="chip">${esc(GYM_INTENSITY_LABELS[s.intensity] || 'Moderate')}</span>
        </div>
        ${s.details ? `<p class="gym-details">${esc(s.details)}</p>` : ''}
        ${s.notes ? `<p class="hint">Notes: ${esc(s.notes)}</p>` : ''}
      </article>`).join('')
    : '<div class="card"><div class="empty">No workouts logged yet. Add your first gym session in the form.</div></div>';

  const goalPct = sum.minutesPct;
  const routineRows = routine.map((day) => {
    const opts = [`<option value=""${!day.pick ? ' selected' : ''}>Not set</option>`, `<option value="${GYM_REST}"${day.pick === GYM_REST ? ' selected' : ''}>Rest day</option>`]
      .concat(gym.templates.map((t) => `<option value="${esc(t.id)}"${day.pick === t.id ? ' selected' : ''}>${esc(t.name)}</option>`)).join('');
    return `<div class="routine-row${day.today ? ' today' : ''}">
        <span class="routine-day"><b>${esc(day.label)}</b><small>${Number(day.date.slice(8, 10))}</small></span>
        <select class="input small" name="day-${day.id}" aria-label="Routine for ${esc(day.label)}">${opts}</select>
        ${day.template ? `<button type="button" class="btn small" data-act="gym-use-template" data-id="${esc(day.template.id)}">Use</button>` : day.rest ? `<span class="chip">Rest</span>` : ''}
      </div>`;
  }).join('');
  const volumeBars = volume.rows.map((r) => {
    const pct = volume.maxVolume ? Math.round((r.volume / volume.maxVolume) * 100) : 0;
    return `<div class="gym-vol-col" title="Week of ${esc(r.label)} · ${r.volume} kg volume · ${pl(r.sessions, 'session')}">
        <span class="gym-vol-val">${r.volume ? `${r.volume}` : '—'}</span>
        <div class="gym-vol-track"><i style="height:${Math.max(pct, r.volume ? 4 : 0)}%"></i></div>
        <span class="gym-vol-label">${esc(r.label.split(' ')[0])} ${esc(r.label.split(' ')[1] || '')}</span>
      </div>`;
  }).join('');
  const bestRows = bests.length
    ? `<ul class="jr-list gym-pr-list">${bests.map((b) => `<li><b>${esc(b.exercise)}</b> · ${esc(String(b.weightKg))} kg <span class="hint">(${b.sets} × ${b.reps} on ${esc(formatDayMonth(b.date, true))})</span></li>`).join('')}</ul>`
    : '<p class="hint">Log lines like “Bench press 3 × 8 at 35 kg” to see personal bests.</p>';
  const historyRows = history.length
    ? history.map((group) => `<details class="gym-history-item"${group.entries[0].date >= addDays(todayKey, -7) ? ' open' : ''}>
        <summary><b>${esc(group.exercise)}</b><span class="hint">${pl(group.entries.length, 'entry')}${group.best ? ` · best ${group.best.weightKg ? `${group.best.weightKg} kg` : `${group.best.sets} × ${group.best.reps}`}` : ''}</span></summary>
        <ul class="jr-list">${group.entries.slice(0, 8).map((e) => `<li>${esc(formatDayMonth(e.date, true))} · ${e.sets} × ${e.reps}${e.weightKg ? ` at ${esc(String(e.weightKg))} kg` : ''}${e.volume ? ` · ${e.volume} kg volume` : ''}</li>`).join('')}</ul>
      </details>`).join('')
    : '<p class="hint">Exercise history appears here after you log sets, reps and weights in workout details.</p>';
  const templateRows = gym.templates.length
    ? gym.templates.map((t) => `<div class="gym-template-row">
        <div><b>${esc(t.name)}</b><span class="hint">${esc(GYM_TYPE_LABELS[t.type] || 'Other')} · ${t.minutes ? `${t.minutes} min` : 'no time'} · ${esc(GYM_INTENSITY_LABELS[t.intensity] || 'Moderate')}</span></div>
        <div class="gym-entry-acts">
          <button type="button" class="btn small" data-act="gym-use-template" data-id="${esc(t.id)}">Use</button>
          <button type="button" class="icon-btn tiny" data-act="gym-template-del" data-id="${esc(t.id)}" title="Delete template" aria-label="Delete template: ${esc(t.name)}">${icon('trash', 12)}</button>
        </div>
      </div>`).join('')
    : '<p class="hint">No workout templates yet. Save one below to reuse it.</p>';
  const typeOpts = GYM_TYPES.map((t) => `<option value="${t.id}">${esc(t.label)}</option>`).join('');
  const intOpts = GYM_INTENSITIES.map((i) => `<option value="${i.id}">${esc(i.label)}</option>`).join('');
  return `<div class="page-head">
      <div class="page-head-main">
        <div class="eyebrow">Pages · Gym log</div>
        <h1 class="page-title">Gym log</h1>
        <p class="page-sub">Log workouts and the details of what you did: exercises, sets, weights or distance. Plan a weekly routine with rest days, save workout templates and track personal bests and exercise history.</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn small" data-act="gym-print">${icon('notes', 14)} Print gym log</button>
        <button type="button" class="btn small" data-act="gym-print-week">${icon('notes', 14)} Print week</button>
        <button type="button" class="btn small" data-nav="healthtrackers">${icon('heart', 14)} Health trackers</button>
        <button type="button" class="btn small" data-nav="journal">${icon('notes', 14)} Daily diary</button>
      </div>
    </div>

    <form class="print-range-form card" data-form="gym-print-range">
      <b>${icon('notes', 14)} Print date range</b>
      <label class="field"><span class="field-label">From</span><input class="input small" type="date" name="from" value="${esc(startOfWeek(todayKey))}" aria-label="Gym print range start date" required /></label>
      <label class="field"><span class="field-label">To</span><input class="input small" type="date" name="to" value="${esc(addDays(startOfWeek(todayKey), 6))}" aria-label="Gym print range end date" required /></label>
      <button type="submit" class="btn small">${icon('notes', 13)} Print range</button>
      <span class="hint">Print one week or any range. Choose Save as PDF in the print dialog to save a PDF.</span>
    </form>

    <div class="grid stats-4">
      ${statCard('Sessions this week', 'tasks', String(sum.weekSessions), `of ${sum.goalSessions}`, `Goal: ${pl(sum.goalSessions, 'session')} a week · week of ${esc(formatDayMonth(sum.weekStart))}.`)}
      ${statCard('Minutes this week', 'clock', String(sum.weekMinutes), `of ${sum.goalMinutes}`, `Goal: ${sum.goalMinutes} minutes a week.`)}
      ${statCard('Total workouts', 'heart', String(sum.totalSessions), '', `${sum.topTypeLabel ? `Most common: ${esc(sum.topTypeLabel.toLowerCase())} · ` : ''}${pl(sum.totalMinutes, 'minute')} in total.`)}
      ${statCard('Average session', 'progress', sum.avgMinutes ? String(sum.avgMinutes) : '—', sum.avgMinutes ? 'min' : '', sum.last ? `Last: ${esc(sum.last.title)} on ${esc(formatDayMonth(sum.last.date, true))}.` : 'Add a session to see your average.')}
    </div>

    <section class="card" style="margin-bottom:14px">
      <div class="card-head">
        <span class="card-title">${icon('calendar', 15)} This week</span>
        <span class="hint" style="margin-left:auto">${sum.weekSessions} of ${sum.goalSessions} sessions · ${goalPct}% of the minute goal</span>
      </div>
      <div class="jr-week">${weekCells}</div>
    </section>

    <section class="card" style="margin-bottom:14px" aria-label="Gym volume over time">
      <div class="card-head">
        <span class="card-title">${icon('progress', 15)} Volume over time · last ${volume.weeks} weeks</span>
        <span class="hint" style="margin-left:auto">${volume.total} kg total volume · sets × reps × weight</span>
      </div>
      <div class="gym-vol-chart">${volumeBars}</div>
      <p class="hint">Each bar is one week of strength volume from your workout details. Rest days have no bar. Total time in range: ${pl(volume.rows.reduce((n, r) => n + r.minutes, 0), 'minute')}.</p>
    </section>

    <div class="gym-layout">
      <div class="gym-list">
        <div class="card-head" style="margin-bottom:2px">
          <span class="card-title">${icon('tasks', 15)} Workout log</span>
          <span class="hint" style="margin-left:auto">${pl(gym.sessions.length, 'session')}</span>
        </div>
        ${sessions}
        <section class="card" aria-label="Weekly routine">
          <div class="card-head"><span class="card-title">${icon('calendar', 15)} Weekly routine &amp; rest days</span><span class="hint" style="margin-left:auto">Pick a template or a rest day</span></div>
          <form class="gym-form" data-form="gym-routine">
            <div class="routine-list">${routineRows}</div>
            <div class="gym-form-foot"><button type="submit" class="btn small">${icon('check', 13)} Save routine</button><span class="hint">Rest days are saved too, so the plan covers the whole week.</span></div>
          </form>
        </section>
        <section class="card" aria-label="Personal bests">
          <div class="card-head"><span class="card-title">${icon('star', 15)} Personal bests</span><span class="hint" style="margin-left:auto">Heaviest set for each exercise</span></div>
          ${bestRows}
        </section>
        <section class="card" aria-label="Exercise history">
          <div class="card-head"><span class="card-title">${icon('clock', 15)} Exercise history</span><span class="hint" style="margin-left:auto">${pl(history.length, 'exercise')}</span></div>
          <div class="gym-history-list">${historyRows}</div>
        </section>
      </div>
      <div class="gym-side">
        <section class="card" style="margin-bottom:12px">
          <div class="card-head"><span class="card-title">${icon(editing ? 'edit' : 'plus', 15)} ${editing ? 'Edit workout' : 'Add a workout'}</span></div>
          ${sessionForm(ctx, editing, activeTpl)}
        </section>
        <section class="card" style="margin-bottom:12px" aria-label="Workout templates">
          <div class="card-head"><span class="card-title">${icon('notes', 15)} Workout templates</span><span class="hint" style="margin-left:auto">${gym.templates.length} of ${GYM_TEMPLATE_LIMIT}</span></div>
          <div class="gym-template-list">${templateRows}</div>
          <form class="gym-form" data-form="gym-template-save">
            <label class="field"><span class="field-label">New template name</span><input class="input" name="name" placeholder="e.g. Push day B" maxlength="80" autocomplete="off" aria-label="Workout template name" required /></label>
            <div class="gym-form-row">
              <label class="field"><span class="field-label">Type</span><select class="input small" name="type" aria-label="Template type">${typeOpts}</select></label>
              <label class="field"><span class="field-label">Minutes</span><input class="input small" type="number" name="minutes" min="0" max="${GYM_SESSION_MAX_MINUTES}" step="5" placeholder="45" aria-label="Template minutes" /></label>
              <label class="field"><span class="field-label">Effort</span><select class="input small" name="intensity" aria-label="Template intensity">${intOpts}</select></label>
            </div>
            <label class="field"><span class="field-label">Exercises / details</span><textarea class="prod-textarea" name="details" rows="3" placeholder="Bench press 3 × 8 at 35 kg&#10;Rows 3 × 10 at 25 kg" maxlength="1500" aria-label="Template details"></textarea></label>
            <button type="submit" class="btn small">${icon('plus', 13)} Save template</button>
          </form>
        </section>
        <section class="card">
          <div class="card-head"><span class="card-title">${icon('target', 15)} Weekly goal</span></div>
          <form class="gym-form" data-form="gym-goal">
            <div class="journal-form-row">
              <label class="field"><span class="field-label">Sessions a week</span><input class="input small" type="number" name="sessionsPerWeek" min="1" max="${GYM_GOAL_MAX_SESSIONS}" step="1" value="${sum.goalSessions}" aria-label="Gym sessions goal each week" /></label>
              <label class="field"><span class="field-label">Minutes a week</span><input class="input small" type="number" name="minutesPerWeek" min="10" max="${GYM_GOAL_MAX_MINUTES}" step="10" value="${sum.goalMinutes}" aria-label="Gym minutes goal each week" /></label>
            </div>
            <button type="submit" class="btn small">Save goal</button>
            <p class="hint">The week starts on Monday and counts every logged session.</p>
          </form>
        </section>
      </div>
    </div>`;
}
