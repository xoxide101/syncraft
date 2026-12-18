// Journal helpers: daily diary notes plus a day summary that gathers the
// dashboard data for one day (sleep, water, mood, meals, habits, gym, tasks,
// events, priorities and check-in). Pure helpers only, so tests can run alone.

import { addDays, dateKey, dayDiff, tasksDueOn, uid, esc, formatDayLong, formatDayMonth, weekdayShort } from './logic.js';
import {
  normalizeHealthTrackers, sleepFor, sleepInsights, sleepScore, waterFor, waterTarget, waterLitresFor,
  waterGoalLitres, waterGlass, moodFor, mealsFor, dailyFor, MOOD_PARTS, MOOD_LABELS, MEAL_SLOTS, MOOD_PART_IDS,
  SORENESS_LABELS, STEPS_GOAL_DEFAULT,
} from './health-trackers.js?v=20261217zu';
import { normalizeGym, gymSessionsFor } from './gym.js?v=20261217zu';

export const JOURNAL_MOODS = [
  ['great', 'Great'],
  ['good', 'Good'],
  ['calm', 'Calm'],
  ['low', 'Low'],
  ['tired', 'Tired'],
];
export const JOURNAL_MOOD_IDS = JOURNAL_MOODS.map(([id]) => id);
export const JOURNAL_TEMPLATES = [
  {
    id: 'blank', label: 'Blank', title: '', mood: 'good', body: '',
  },
  {
    id: 'gratitude', label: 'Gratitude', title: 'Three things I am grateful for', mood: 'good',
    body: 'Today I am grateful for:\n1. \n2. \n3. \n\nOne person who helped me today: ',
  },
  {
    id: 'workout', label: 'Workout reflection', title: 'Workout reflection', mood: 'good',
    body: 'Workout: \nHow it felt: \nWhat went well: \nWhat to change next time: ',
  },
  {
    id: 'endday', label: 'End-of-day review', title: 'End of day review', mood: 'calm',
    body: 'Today went well when: \nOne thing I learned: \nOne thing to let go: \nTomorrow I will start with: ',
  },
];
export const JOURNAL_TEMPLATE_IDS = JOURNAL_TEMPLATES.map((t) => t.id);
export const JOURNAL_RANGE_MAX_DAYS = 31;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function journalTemplate(id) {
  return JOURNAL_TEMPLATES.find((t) => t.id === id) || JOURNAL_TEMPLATES[0];
}

// Normalize a print range: start day, end day and day count (31 days at most).
export function journalRange(from, to, fallbackDay = dateKey()) {
  const fallback = validJournalDay(fallbackDay) || dateKey();
  const a = validJournalDay(from);
  const b = validJournalDay(to);
  if (!a || !b) return { from: fallback, to: fallback, days: 1, valid: false };
  let start = a <= b ? a : b;
  let end = a <= b ? b : a;
  if (dayDiff(start, end) + 1 > JOURNAL_RANGE_MAX_DAYS) end = addDays(start, JOURNAL_RANGE_MAX_DAYS - 1);
  return { from: start, to: end, days: dayDiff(start, end) + 1, valid: true };
}

function clean(value, max = 400) {
  return String(value == null ? '' : value).trim().slice(0, max);
}

export function validJournalDay(value) {
  const s = String(value || '');
  return DATE_RE.test(s) ? s : '';
}

export function journalMoodLabel(id) {
  const found = JOURNAL_MOODS.find(([moodId]) => moodId === id);
  return found ? found[1] : '';
}

export function validJournalMood(value) {
  return JOURNAL_MOOD_IDS.includes(value) ? value : 'good';
}

function cleanEntry(entry, fallbackIndex = 0) {
  if (!entry || typeof entry !== 'object') return null;
  const date = validJournalDay(entry.date);
  const body = clean(entry.body, 4000);
  if (!date || !body) return null;
  return {
    id: clean(entry.id, 60) || `j-${fallbackIndex + 1}`,
    date,
    title: clean(entry.title, 100) || 'Journal entry',
    mood: validJournalMood(entry.mood),
    body,
    updatedAt: clean(entry.updatedAt, 40),
  };
}

export function normalizeJournalEntries(life) {
  const list = life && Array.isArray(life.journal) ? life.journal : [];
  const out = [];
  const seen = new Set();
  for (const raw of list) {
    const entry = cleanEntry(raw, out.length);
    if (!entry) continue;
    let id = entry.id;
    let n = 2;
    while (seen.has(id)) {
      id = `${entry.id}-${n}`;
      n += 1;
    }
    entry.id = id;
    seen.add(id);
    out.push(entry);
  }
  return out;
}

export function journalEntriesFor(life, day) {
  const k = validJournalDay(day);
  if (!k) return [];
  return normalizeJournalEntries(life)
    .filter((e) => e.date === k)
    .sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')) || b.id.localeCompare(a.id));
}

export function journalDaysWithEntries(life) {
  const counts = {};
  for (const entry of normalizeJournalEntries(life)) {
    counts[entry.date] = (counts[entry.date] || 0) + 1;
  }
  return counts;
}

// Add a new note or edit an existing note by id. Returns a new life object.
export function upsertJournalEntry(life, input = {}) {
  const base = life && typeof life === 'object' ? life : {};
  const journal = normalizeJournalEntries(base).slice();
  const src = input && typeof input === 'object' ? input : {};
  const body = clean(src.body, 4000);
  if (!body) return { ...base, journal };
  const date = validJournalDay(src.date) || dateKey();
  const title = clean(src.title, 100) || 'Journal entry';
  const mood = validJournalMood(src.mood);
  const stamp = new Date().toISOString();
  const id = clean(src.id, 60);
  const at = id ? journal.findIndex((e) => e.id === id) : -1;
  if (at >= 0) {
    journal[at] = { ...journal[at], date, title, mood, body, updatedAt: stamp };
  } else {
    let newId = uid('j');
    while (journal.some((e) => e.id === newId)) newId = uid('j');
    journal.unshift({ id: newId, date, title, mood, body, updatedAt: stamp });
  }
  return { ...base, journal };
}

export function removeJournalEntry(life, id) {
  const base = life && typeof life === 'object' ? life : {};
  const journal = normalizeJournalEntries(base).filter((e) => e.id !== id);
  return { ...base, journal };
}

// Consecutive days with at least one note, ending today or yesterday.
export function journalStreak(life, todayKey = dateKey()) {
  const counts = journalDaysWithEntries(life);
  const t = validJournalDay(todayKey) || dateKey();
  let current = 0;
  let cursor = counts[t] ? t : addDays(t, -1);
  while (counts[cursor]) {
    current += 1;
    cursor = addDays(cursor, -1);
  }
  const days = Object.keys(counts).filter((k) => counts[k] > 0).sort();
  let best = 0;
  let run = 0;
  let prev = '';
  for (const day of days) {
    run = prev && addDays(prev, 1) === day ? run + 1 : 1;
    if (run > best) best = run;
    prev = day;
  }
  return { current, best };
}

// Every dashboard and health fact for one day, ready for the Journal page.
export function journalDayData(state, day) {
  const src = state && typeof state === 'object' ? state : {};
  const k = validJournalDay(day) || dateKey();
  const ht = normalizeHealthTrackers(src.healthTrackers);
  const sleep = sleepFor(ht, k);
  const water = {
    glasses: waterFor(ht, k),
    target: waterTarget(ht),
    litres: waterLitresFor(ht, k),
    goalLitres: waterGoalLitres(ht),
    glassMl: waterGlass(ht),
  };
  const moodRaw = moodFor(ht, k);
  const moodParts = MOOD_PARTS.map((part) => {
    const value = moodRaw[part.id] || 0;
    return value ? { id: part.id, label: part.label, value, word: MOOD_LABELS[value - 1] || '' } : null;
  }).filter(Boolean);
  const moodAvg = moodParts.length
    ? Math.round((moodParts.reduce((n, part) => n + part.value, 0) / moodParts.length) * 10) / 10
    : 0;
  const mealRaw = mealsFor(ht, k);
  const meals = MEAL_SLOTS.map((slot) => ({ id: slot.id, label: slot.label, text: mealRaw[slot.id] || '' }))
    .filter((meal) => meal.text);

  const health = src.health && typeof src.health === 'object' ? src.health : {};
  const habitList = Array.isArray(health.habits) ? health.habits : [];
  const dayHabits = health.habitLog && typeof health.habitLog === 'object' && health.habitLog[k] && typeof health.habitLog[k] === 'object'
    ? health.habitLog[k]
    : {};
  const habits = habitList.map((h) => ({ id: h.id, name: h.name || 'Habit', category: h.category || '', done: Boolean(h.id && dayHabits[h.id]) }));

  const checkRaw = health.checkins && typeof health.checkins === 'object' && health.checkins[k] && typeof health.checkins[k] === 'object'
    ? health.checkins[k]
    : {};
  const checkin = {
    mood: Number(checkRaw.mood) || 0,
    energy: Number(checkRaw.energy) || 0,
    water: Number(checkRaw.water) || 0,
    sleep: Number(checkRaw.sleep) || 0,
  };

  const gymAll = normalizeGym(src.gym);
  const gymSessions = gymSessionsFor(gymAll, k);
  const daily = dailyFor(ht, k);

  const tasksDue = tasksDueOn(Array.isArray(src.tasks) ? src.tasks : [], k).map((t) => ({
    id: t.id, title: t.title || 'Task', done: Boolean(t.done), time: t.time || '', priority: t.priority || '',
  }));
  const events = ((src.planner && Array.isArray(src.planner.events)) ? src.planner.events : [])
    .filter((ev) => ev && ev.date === k)
    .map((ev) => ({ id: ev.id, title: ev.title || 'Event', start: ev.start || '', end: ev.end || '', location: ev.location || '' }));
  const productivity = src.productivity && typeof src.productivity === 'object' ? src.productivity : {};
  const priorities = (Array.isArray(productivity.priorities) ? productivity.priorities : [])
    .map((p) => (typeof p === 'string' ? { text: p, done: false } : { text: p && p.text ? String(p.text) : '', done: Boolean(p && p.done) }))
    .filter((p) => p.text);

  return {
    day: k,
    sleep: { ...sleep, score: sleepScore(sleep), insights: sleepInsights(ht, k) },
    water,
    mood: { avg: moodAvg, parts: moodParts },
    meals,
    habits,
    checkin,
    gym: { sessions: gymSessions, minutes: gymSessions.reduce((n, s) => n + s.minutes, 0) },
    daily,
    tasks: { due: tasksDue, done: tasksDue.filter((t) => t.done).length, total: tasksDue.length },
    events,
    priorities,
    entries: journalEntriesFor(src.life, k),
  };
}

// Clean print sheet for one diary day: day data plus every journal note.
export function journalPrintHtml(state, day, opts = {}) {
  const k = validJournalDay(day) || dateKey();
  const todayKey = validJournalDay(opts.todayKey) || dateKey();
  const data = journalDayData(state, k);
  const qualityLabels = { good: 'Good sleep', average: 'Average sleep', poor: 'Poor sleep' };
  const typeLabels = { strength: 'Strength', cardio: 'Cardio', mobility: 'Mobility', sport: 'Sport', other: 'Other' };
  const intensityLabels = { easy: 'Easy', moderate: 'Moderate', hard: 'Hard' };
  const row = (label, value) => `<div class="row"><span>${esc(label)}</span><b>${esc(String(value))}</b></div>`;
  const muted = (text) => `<p class="muted">${esc(text)}</p>`;
  const sleep = data.sleep;
  const daily = data.daily;
  const dailyBits = [
    daily.steps ? `${daily.steps} steps` : '',
    daily.heartRate ? `${daily.heartRate} bpm` : '',
    daily.calories ? `${daily.calories} kcal` : '',
    daily.weightKg ? `${daily.weightKg} kg` : '',
    daily.soreness ? `soreness ${SORENESS_LABELS[daily.soreness] || daily.soreness}${daily.sorenessArea ? ` (${daily.sorenessArea})` : ''}` : '',
  ].filter(Boolean);
  const dailyBody = dailyBits.length ? `<ul>${dailyBits.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` : muted('No steps, weight or vitals logged for this day.');
  const sleepBody = [
    row('Hours', sleep.hours ? `${sleep.hours} h` : '—'),
    row('Bedtime', sleep.bedtime || '—'),
    row('Wake time', sleep.wake || '—'),
    row('Quality', sleep.quality ? qualityLabels[sleep.quality] || sleep.quality : '—'),
    row('Sleep score', sleep.score ? `${sleep.score} of 100` : '—'),
    sleep.note ? `<p class="note-line">Sleep note: ${esc(sleep.note)}</p>` : '',
  ].join('');
  const waterBody = [
    row('Glasses', `${data.water.glasses} of ${data.water.target}`),
    row('Litres', `${data.water.litres} L of ${data.water.goalLitres} L`),
    row('Glass size', `${data.water.glassMl} ml`),
    data.water.glasses >= data.water.target ? '<p class="muted">Target met.</p>' : '<p class="muted">Target not met yet.</p>',
  ].join('');
  const moodBody = data.mood.parts.length
    ? `<ul>${data.mood.parts.map((p) => `<li>${esc(p.label)}: ${p.value} of 5 · ${esc(p.word)}</li>`).join('')}</ul>`
    : muted('No mood logged for this day.');
  const mealsBody = data.meals.length
    ? `<ul>${data.meals.map((m) => `<li><b>${esc(m.label)}:</b> ${esc(m.text)}</li>`).join('')}</ul>`
    : muted('No meals logged for this day.');
  const habitsBody = data.habits.length
    ? `<ul>${data.habits.map((h) => `<li>${h.done ? '✓' : '○'} ${esc(h.name)}</li>`).join('')}</ul>`
    : muted('No habits set up.');
  const gymBody = data.gym.sessions.length
    ? `<ul>${data.gym.sessions.map((s) => `<li><b>${esc(s.title)}</b> · ${s.minutes ? `${s.minutes} min` : 'no time'} · ${esc(typeLabels[s.type] || 'Other')} · ${esc(intensityLabels[s.intensity] || 'Moderate')}${s.details ? `<span class="sub">${esc(s.details)}</span>` : ''}</li>`).join('')}</ul>
      <p class="muted">${data.gym.minutes} minutes of gym work this day.</p>`
    : muted('No gym session logged for this day.');
  const tasksBody = data.tasks.due.length
    ? `<ul>${data.tasks.due.map((t) => `<li>${t.done ? '✓' : '○'} ${esc(t.title)}${t.time ? ` · ${esc(t.time)}` : ''}</li>`).join('')}</ul>
      <p class="muted">${data.tasks.done} of ${data.tasks.total} tasks done.</p>`
    : muted('No tasks due on this day.');
  const eventsBody = data.events.length
    ? `<ul>${data.events.map((ev) => `<li>${ev.start ? `<b>${esc(ev.start)}${ev.end ? `–${esc(ev.end)}` : ''}</b> · ` : ''}${esc(ev.title)}${ev.location ? ` · ${esc(ev.location)}` : ''}</li>`).join('')}</ul>`
    : muted('No events on this day.');
  const hasCheckin = data.checkin.mood || data.checkin.energy || data.checkin.water || data.checkin.sleep;
  const checkinBody = hasCheckin
    ? [
      row('Mood', data.checkin.mood ? `${data.checkin.mood} of 5 · ${MOOD_LABELS[data.checkin.mood - 1] || ''}` : '—'),
      row('Energy', data.checkin.energy ? `${data.checkin.energy} of 5` : '—'),
      row('Water', data.checkin.water ? `${data.checkin.water} glasses` : '—'),
      row('Sleep', data.checkin.sleep ? `${data.checkin.sleep} h` : '—'),
    ].join('')
    : muted('No Health & fitness check-in on this day.');
  const prioritiesBody = k === todayKey && data.priorities.length
    ? `<section class="card full"><h2>Top priorities</h2><ul>${data.priorities.slice(0, 5).map((p) => `<li>${p.done ? '✓' : '○'} ${esc(p.text)}</li>`).join('')}</ul></section>`
    : '';
  const notesBody = data.entries.length
    ? data.entries.map((e) => `<article class="note">
        <h3>${esc(e.title)}${e.mood ? ` <span class="tag">${esc(journalMoodLabel(e.mood))}</span>` : ''}</h3>
        <p class="body">${esc(e.body)}</p>
      </article>`).join('')
    : muted('No notes for this day.');
  const css = `body{font-family:system-ui,-apple-system,Segoe UI,sans-serif;margin:28px;color:#1d1b16;background:#fff;line-height:1.45}
h1{font-size:21px;margin:0 0 4px}p.meta{margin:0 0 14px;color:#6b6458;font-size:12px}.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px 14px}
.card{border:1px solid #d8d2c4;border-radius:6px;padding:8px 10px;break-inside:avoid}.full{grid-column:1 / -1}.card h2{font-size:11.5px;letter-spacing:.06em;text-transform:uppercase;border-bottom:1px solid #e6e0d2;padding-bottom:3px;margin:0 0 5px}
.row{display:flex;justify-content:space-between;gap:10px;font-size:12px;color:#6b6458}.row b{color:#1d1b16;text-align:right}ul{margin:0;padding-left:16px;font-size:12px}.muted{margin:4px 0 0;color:#8a8377;font-style:italic;font-size:11px}.note-line{font-size:11.5px;color:#6b6458;margin:5px 0 0}
.note{break-inside:avoid;border-bottom:1px dotted #d8d2c4;padding:4px 0 8px;margin-bottom:8px}.note:last-child{border-bottom:0;margin-bottom:0}.note h3{margin:0 0 3px;font-size:13.5px}.tag{font-size:10px;border:1px solid #b9b09f;border-radius:999px;padding:0 5px;color:#6b6458;font-weight:500}.body{white-space:pre-wrap;margin:0;font-size:12px}.sub{display:block;white-space:pre-wrap;color:#6b6458;font-size:11px;margin-top:2px}
.foot{margin-top:18px;color:#8a8377;font-size:10.5px}@media print{body{margin:12mm}}`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Journal · ${esc(formatDayLong(k))}</title><style>${css}</style></head><body>
    <h1>Journal · ${esc(formatDayLong(k))}</h1>
    <p class="meta">Dayplanner daily diary · ${data.entries.length} ${data.entries.length === 1 ? 'note' : 'notes'} on this day</p>
    <div class="grid">
      <section class="card"><h2>Sleep</h2>${sleepBody}</section>
      <section class="card"><h2>Water</h2>${waterBody}</section>
      <section class="card"><h2>Mood</h2>${moodBody}</section>
      <section class="card"><h2>Meals</h2>${mealsBody}</section>
      <section class="card"><h2>Habits</h2>${habitsBody}</section>
      <section class="card"><h2>Gym</h2>${gymBody}</section>
      <section class="card"><h2>Steps &amp; body</h2>${dailyBody}</section>
      <section class="card"><h2>Tasks due</h2>${tasksBody}</section>
      <section class="card"><h2>Events</h2>${eventsBody}</section>
      <section class="card"><h2>Health check-in</h2>${checkinBody}</section>
      ${prioritiesBody}
      <section class="card full"><h2>Journal notes</h2>${notesBody}</section>
    </div>
    <p class="foot">Printed from Dayplanner · Tip: choose Save as PDF in the print dialog to keep a copy.</p>
  </body></html>`;
}

// Mood against sleep and water for the last two weeks, plus simple correlations.
function journalCorr(pairs, xKey, yKey) {
  if (pairs.length < 3) return 0;
  const mx = pairs.reduce((n, p) => n + p[xKey], 0) / pairs.length;
  const my = pairs.reduce((n, p) => n + p[yKey], 0) / pairs.length;
  let cov = 0;
  let vx = 0;
  let vy = 0;
  for (const p of pairs) {
    const dx = p[xKey] - mx;
    const dy = p[yKey] - my;
    cov += dx * dy;
    vx += dx * dx;
    vy += dy * dy;
  }
  return vx > 0 && vy > 0 ? Math.round((cov / Math.sqrt(vx * vy)) * 100) / 100 : 0;
}

export function journalMoodTrend(state, todayKey = dateKey(), days = 14) {
  const src = state && typeof state === 'object' ? state : {};
  const trackers = normalizeHealthTrackers(src.healthTrackers);
  const t = validJournalDay(todayKey) || dateKey();
  const count = Math.min(60, Math.max(3, Math.round(Number(days) || 14)));
  const active = trackers.water.target;
  const rows = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    const day = addDays(t, -i);
    const m = moodFor(trackers, day);
    const vals = MOOD_PART_IDS.map((p) => Number(m[p]) || 0).filter((n) => n > 0);
    const mood = vals.length ? Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10 : 0;
    const sleep = sleepFor(trackers, day).hours;
    const water = waterFor(trackers, day);
    rows.push({ day, mood, sleep, water, target: active });
  }
  const sleepPairs = rows.filter((r) => r.mood > 0 && r.sleep > 0);
  const waterPairs = rows.filter((r) => r.mood > 0 && r.water > 0);
  return {
    days: count,
    target: active,
    rows,
    moodDays: rows.filter((r) => r.mood > 0).length,
    sleepPairs: sleepPairs.length,
    waterPairs: waterPairs.length,
    corrSleep: journalCorr(sleepPairs, 'mood', 'sleep'),
    corrWater: journalCorr(waterPairs, 'mood', 'water'),
  };
}

// Print sheet for a week or any date range: one compact section for each day.
export function journalPrintRangeHtml(state, from, to, opts = {}) {
  const todayKey = validJournalDay(opts.todayKey) || dateKey();
  const range = journalRange(from, to, todayKey);
  const qualityLabels = { good: 'Good sleep', average: 'Average sleep', poor: 'Poor sleep' };
  const sections = [];
  let noteCount = 0;
  for (let i = 0; i < range.days; i += 1) {
    const day = addDays(range.from, i);
    const data = journalDayData(state, day);
    noteCount += data.entries.length;
    const bits = [
      data.sleep.hours ? `Sleep ${data.sleep.hours} h${data.sleep.quality ? ` (${qualityLabels[data.sleep.quality] || data.sleep.quality})` : ''}` : 'Sleep not logged',
      `Water ${data.water.glasses} of ${data.water.target}`,
      data.mood.avg ? `Mood ${data.mood.avg} of 5` : 'Mood not logged',
      data.gym.sessions.length ? `Gym ${data.gym.sessions.length} session${data.gym.sessions.length === 1 ? '' : 's'} · ${data.gym.minutes} min` : 'No gym session',
      data.meals.length ? `Meals: ${data.meals.map((m) => `${m.label} ${m.text}`).join(', ')}` : '',
      data.daily.steps ? `Steps ${data.daily.steps}` : '',
      data.daily.heartRate ? `Heart rate ${data.daily.heartRate} bpm` : '',
      data.daily.calories ? `Calories ${data.daily.calories} kcal` : '',
      data.daily.weightKg ? `Weight ${data.daily.weightKg} kg` : '',
      data.daily.soreness ? `Soreness ${SORENESS_LABELS[data.daily.soreness] || data.daily.soreness}${data.daily.sorenessArea ? ` (${data.daily.sorenessArea})` : ''}` : '',
    ].filter(Boolean);
    const notes = data.entries.length
      ? data.entries.map((e) => `<article class="note"><h4>${esc(e.title)}${e.mood ? ` <span class="tag">${esc(journalMoodLabel(e.mood))}</span>` : ''}</h4><p class="body">${esc(e.body)}</p></article>`).join('')
      : '<p class="muted">No notes for this day.</p>';
    sections.push(`<section class="day">
      <div class="day-head"><h2>${esc(formatDayLong(day))}</h2><span>${esc(weekdayShort(day))} · ${esc(formatDayMonth(day, true))}</span></div>
      <p class="day-meta">${esc(bits.join(' · '))}</p>
      ${data.priorities.length && day === todayKey ? `<p class="day-meta">Top priorities: ${esc(data.priorities.slice(0, 5).map((p) => p.text).join('; '))}</p>` : ''}
      ${notes}
    </section>`);
  }
  const css = `body{font-family:system-ui,-apple-system,Segoe UI,sans-serif;margin:28px;color:#1d1b16;background:#fff;line-height:1.45}
h1{font-size:21px;margin:0 0 4px}p.head-meta{margin:0 0 16px;color:#6b6458;font-size:12px}
.day{break-inside:avoid;border-top:1px solid #d8d2c4;padding:10px 0 12px}.day-head{display:flex;align-items:baseline;justify-content:space-between;gap:10px}.day-head h2{font-size:14px;margin:0}.day-head span{font-size:11px;color:#6b6458}.day-meta{font-size:11.5px;color:#4d473c;margin:4px 0 6px}
.note{border-bottom:1px dotted #e6e0d2;padding:3px 0 5px;margin-bottom:5px}.note:last-child{border-bottom:0;margin-bottom:0}.note h4{margin:0 0 2px;font-size:12.5px}.tag{font-size:9.5px;border:1px solid #b9b09f;border-radius:999px;padding:0 5px;color:#6b6458;font-weight:500}.body{white-space:pre-wrap;margin:0;font-size:11.5px}.muted{color:#8a8377;font-style:italic;font-size:11px;margin:2px 0}
.foot{margin-top:18px;color:#8a8377;font-size:10.5px}@media print{body{margin:12mm}}`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Journal range · ${esc(formatDayMonth(range.from, true))} to ${esc(formatDayMonth(range.to, true))}</title><style>${css}</style></head><body>
    <h1>Journal · ${range.days === 7 ? 'Week' : 'Date range'} of ${esc(formatDayMonth(range.from, true))}</h1>
    <p class="head-meta">${esc(formatDayLong(range.from))} to ${esc(formatDayLong(range.to))} · ${range.days} ${range.days === 1 ? 'day' : 'days'} · ${noteCount} ${noteCount === 1 ? 'note' : 'notes'}</p>
    ${sections.join('')}
    <p class="foot">Printed from Dayplanner · Tip: choose Save as PDF in the print dialog to keep a copy.</p>
  </body></html>`;
}
