// Journal page: daily diary. Shows the dashboard and health data for the day
// plus notes the user can add, edit and delete. Reads state only; actions.js
// makes every change.

import { icon } from './icons.js?v=20261217zs';
import { esc, addDays, formatDayLong, formatDayMonth, weekdayShort, startOfWeek } from './logic.js?v=20261217zs';
import { pl } from './views-core.js?v=20261217zs';
import { MOOD_LABELS } from './health-trackers.js?v=20261217zs';
import {
  validJournalDay, journalDayData, journalDaysWithEntries, journalStreak, journalMoodLabel, JOURNAL_MOODS,
} from './journal.js?v=20261217zs';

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

export function viewJournal(ctx) {
  const { state, ui, todayKey } = ctx;
  const day = validJournalDay(ui.journalDay) || todayKey;
  const data = journalDayData(state, day);
  const counts = journalDaysWithEntries(state.life || {});
  const streak = journalStreak(state.life || {}, todayKey);
  const editing = ui.journalEdit ? data.entries.find((e) => e.id === ui.journalEdit) || null : null;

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

  const moodOpts = JOURNAL_MOODS.map(([id, label]) => `<option value="${id}"${(editing ? editing.mood : 'good') === id ? ' selected' : ''}>${esc(label)}</option>`).join('');
  const editor = `<section class="card journal-add-card" id="journal-editor">
      <div class="card-head">
        <span class="card-title">${icon(editing ? 'edit' : 'plus', 15)} ${editing ? 'Edit note' : 'Add a note for this day'}</span>
        ${editing ? '<span class="hint" style="margin-left:auto">Editing</span>' : ''}
      </div>
      <form class="journal-form" data-form="journal-save">
        <input type="hidden" name="id" value="${editing ? esc(editing.id) : ''}" />
        <label class="field"><span class="field-label">Title</span>
          <input class="input" name="title" value="${esc(editing ? editing.title : '')}" placeholder="e.g. A good gym day" maxlength="100" autocomplete="off" aria-label="Journal note title" />
        </label>
        <div class="journal-form-row">
          <label class="field"><span class="field-label">Mood</span><select class="input" name="mood" aria-label="Journal mood">${moodOpts}</select></label>
          <label class="field"><span class="field-label">Date</span><input class="input" type="date" name="date" value="${esc(editing ? editing.date : day)}" required aria-label="Journal note date" /></label>
        </div>
        <label class="field"><span class="field-label">Note / details</span>
          <textarea class="prod-textarea" name="body" rows="7" placeholder="What happened today? Add details, feelings, wins or what to change tomorrow." required maxlength="4000" aria-label="Journal note body">${editing ? esc(editing.body) : ''}</textarea>
        </label>
        <div class="gym-form-foot">
          <button type="submit" class="btn small primary">${icon('check', 13)} ${editing ? 'Save changes' : 'Add note'}</button>
          ${editing ? '<button type="button" class="btn small" data-act="journal-cancel-edit">Cancel</button>' : ''}
        </div>
        <p class="hint">Notes save to this day. Add as many notes as you like, then edit or delete them.</p>
      </form>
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
        <button type="button" class="btn small" data-nav="healthtrackers">${icon('heart', 14)} Health trackers</button>
      </div>
    </div>

    <div class="ht-daybar">
      <b>${icon('calendar', 14)} ${esc(formatDayLong(day))}</b>
      <span class="hint">${day === todayKey ? 'Today' : 'Pick Today to jump back.'} · ${pl(data.entries.length, 'note')} on this day · Journal streak: ${pl(streak.current, 'day')}</span>
    </div>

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
