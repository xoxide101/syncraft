// Gym log page: workout sessions, what you did in each session and weekly goals.
// This page reads state only; actions.js makes every change.

import { icon } from './icons.js?v=20261217zs';
import { esc, addDays, formatDayLong, formatDayMonth, weekdayShort } from './logic.js?v=20261217zs';
import { pl } from './views-core.js?v=20261217zs';
import {
  normalizeGym, gymSummary, gymWeekRows, GYM_TYPES, GYM_TYPE_LABELS, GYM_INTENSITIES, GYM_INTENSITY_LABELS,
  GYM_GOAL_MAX_SESSIONS, GYM_GOAL_MAX_MINUTES, GYM_SESSION_MAX_MINUTES,
} from './gym.js?v=20261217zs';

function statCard(label, iconName, value, unit, sub) {
  return `<div class="card stat">
      <div class="stat-top"><span>${esc(label)}</span>${icon(iconName, 16)}</div>
      <div class="stat-val">${value}${unit ? `<small>${esc(unit)}</small>` : ''}</div>
      <div class="stat-sub">${sub}</div>
    </div>`;
}

function sessionForm(ctx, session) {
  const { todayKey } = ctx;
  const editing = Boolean(session);
  const value = session || { date: todayKey, title: '', type: 'strength', minutes: '', intensity: 'moderate', details: '', notes: '' };
  const typeOpts = GYM_TYPES.map((t) => `<option value="${t.id}"${value.type === t.id ? ' selected' : ''}>${esc(t.label)}</option>`).join('');
  const intOpts = GYM_INTENSITIES.map((i) => `<option value="${i.id}"${value.intensity === i.id ? ' selected' : ''}>${esc(i.label)}</option>`).join('');
  return `<form class="gym-form" data-form="gym-save" id="gym-editor">
      <input type="hidden" name="id" value="${editing ? esc(value.id) : ''}" />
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
      <p class="hint">${editing ? 'Edit anything and save. The session stays on the same day unless you change the date.' : 'Add each gym session with the details you want to remember.'}</p>
    </form>`;
}

export function viewGym(ctx) {
  const { state, ui, todayKey } = ctx;
  const gym = normalizeGym(state.gym);
  const sum = gymSummary(gym, todayKey);
  const week = gymWeekRows(gym, todayKey);
  const editId = ui.gymEdit && gym.sessions.some((s) => s.id === ui.gymEdit) ? ui.gymEdit : '';
  const editing = editId ? gym.sessions.find((s) => s.id === editId) : null;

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
  return `<div class="page-head">
      <div class="page-head-main">
        <div class="eyebrow">Pages · Gym log</div>
        <h1 class="page-title">Gym log</h1>
        <p class="page-sub">Log workouts and the details of what you did: exercises, sets, weights or distance. This page is ready for more health sections later.</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn small" data-act="gym-print">${icon('notes', 14)} Print gym log</button>
        <button type="button" class="btn small" data-nav="healthtrackers">${icon('heart', 14)} Health trackers</button>
        <button type="button" class="btn small" data-nav="journal">${icon('notes', 14)} Daily diary</button>
      </div>
    </div>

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

    <div class="gym-layout">
      <div class="gym-list">
        <div class="card-head" style="margin-bottom:2px">
          <span class="card-title">${icon('tasks', 15)} Workout log</span>
          <span class="hint" style="margin-left:auto">${pl(gym.sessions.length, 'session')}</span>
        </div>
        ${sessions}
      </div>
      <div class="gym-side">
        <section class="card" style="margin-bottom:12px">
          <div class="card-head"><span class="card-title">${icon(editing ? 'edit' : 'plus', 15)} ${editing ? 'Edit workout' : 'Add a workout'}</span></div>
          ${sessionForm(ctx, editing)}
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
