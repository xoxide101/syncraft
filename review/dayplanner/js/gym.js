// Gym log: workout sessions, what you did in each session and weekly goals.
// Pure data helpers only, so the tests can run them alone.

import { addDays, dateKey, startOfWeek, uid, esc, formatDayLong, formatDayMonth } from './logic.js';

export const GYM_TYPES = [
  { id: 'strength', label: 'Strength' },
  { id: 'cardio', label: 'Cardio' },
  { id: 'mobility', label: 'Mobility' },
  { id: 'sport', label: 'Sport' },
  { id: 'other', label: 'Other' },
];
export const GYM_TYPE_IDS = GYM_TYPES.map((t) => t.id);
export const GYM_TYPE_LABELS = Object.fromEntries(GYM_TYPES.map((t) => [t.id, t.label]));
export const GYM_INTENSITIES = [
  { id: 'easy', label: 'Easy' },
  { id: 'moderate', label: 'Moderate' },
  { id: 'hard', label: 'Hard' },
];
export const GYM_INTENSITY_IDS = GYM_INTENSITIES.map((i) => i.id);
export const GYM_INTENSITY_LABELS = Object.fromEntries(GYM_INTENSITIES.map((i) => [i.id, i.label]));
export const GYM_GOAL_DEFAULT = { sessionsPerWeek: 4, minutesPerWeek: 150 };
export const GYM_SESSION_MAX_MINUTES = 600;
export const GYM_GOAL_MAX_SESSIONS = 14;
export const GYM_GOAL_MAX_MINUTES = 1680;
export const GYM_TEMPLATE_LIMIT = 12;
export const GYM_WEEKDAYS = [
  { id: 'mon', label: 'Mon', weekday: 1 },
  { id: 'tue', label: 'Tue', weekday: 2 },
  { id: 'wed', label: 'Wed', weekday: 3 },
  { id: 'thu', label: 'Thu', weekday: 4 },
  { id: 'fri', label: 'Fri', weekday: 5 },
  { id: 'sat', label: 'Sat', weekday: 6 },
  { id: 'sun', label: 'Sun', weekday: 7 },
];
export const GYM_WEEKDAY_IDS = GYM_WEEKDAYS.map((d) => d.id);
export const GYM_REST = 'rest';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function clean(value, max = 240) {
  return String(value == null ? '' : value).trim().slice(0, max);
}

function validDate(value) {
  const s = String(value || '');
  return DATE_RE.test(s) ? s : '';
}

function normGoal(raw, fallback) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const base = fallback && typeof fallback === 'object' ? fallback : GYM_GOAL_DEFAULT;
  const sp = Number(src.sessionsPerWeek);
  const mp = Number(src.minutesPerWeek);
  const baseSp = Number(base.sessionsPerWeek) || GYM_GOAL_DEFAULT.sessionsPerWeek;
  const baseMp = Number(base.minutesPerWeek) || GYM_GOAL_DEFAULT.minutesPerWeek;
  return {
    sessionsPerWeek: Number.isFinite(sp) && sp >= 1 ? Math.min(GYM_GOAL_MAX_SESSIONS, Math.round(sp)) : baseSp,
    minutesPerWeek: Number.isFinite(mp) && mp >= 10 ? Math.min(GYM_GOAL_MAX_MINUTES, Math.round(mp)) : baseMp,
  };
}

function cleanSession(item, fallbackId) {
  if (!item || typeof item !== 'object') return null;
  const date = validDate(item.date);
  if (!date) return null;
  const minutesRaw = Math.round(Number(item.minutes));
  return {
    id: clean(item.id, 60) || fallbackId,
    date,
    title: clean(item.title, 80) || 'Workout',
    type: GYM_TYPE_IDS.includes(item.type) ? item.type : 'other',
    minutes: Number.isFinite(minutesRaw) && minutesRaw > 0 ? Math.min(GYM_SESSION_MAX_MINUTES, minutesRaw) : 0,
    intensity: GYM_INTENSITY_IDS.includes(item.intensity) ? item.intensity : 'moderate',
    details: clean(item.details, 1500),
    notes: clean(item.notes, 400),
    updatedAt: clean(item.updatedAt, 40),
  };
}

function cleanTemplate(item, fallbackId) {
  if (!item || typeof item !== 'object') return null;
  const minutesRaw = Math.round(Number(item.minutes));
  return {
    id: clean(item.id, 60) || fallbackId,
    name: clean(item.name, 80) || 'Workout template',
    type: GYM_TYPE_IDS.includes(item.type) ? item.type : 'strength',
    minutes: Number.isFinite(minutesRaw) && minutesRaw > 0 ? Math.min(GYM_SESSION_MAX_MINUTES, minutesRaw) : 0,
    intensity: GYM_INTENSITY_IDS.includes(item.intensity) ? item.intensity : 'moderate',
    details: clean(item.details, 1500),
  };
}

function normTemplates(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  const seen = new Set();
  for (const item of raw) {
    if (out.length >= GYM_TEMPLATE_LIMIT) break;
    const tpl = cleanTemplate(item, `tpl-${out.length + 1}`);
    if (!tpl) continue;
    let id = tpl.id;
    let n = 2;
    while (seen.has(id)) {
      id = `${tpl.id}-${n}`;
      n += 1;
    }
    tpl.id = id;
    seen.add(id);
    out.push(tpl);
  }
  return out;
}

function normRoutine(raw, templates) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const ids = new Set(templates.map((tpl) => tpl.id));
  const out = {};
  for (const day of GYM_WEEKDAY_IDS) {
    const pick = src[day];
    if (pick === GYM_REST) out[day] = GYM_REST;
    else if (typeof pick === 'string' && ids.has(pick)) out[day] = pick;
  }
  return out;
}

export function normalizeGym(raw, base) {
  const src = raw && typeof raw === 'object' ? raw : (base && typeof base === 'object' ? base : {});
  const goal = normGoal(src.goal, base && base.goal);
  const list = Array.isArray(src.sessions) ? src.sessions : [];
  const sessions = [];
  const seen = new Set();
  for (const item of list) {
    const session = cleanSession(item, `gym-${sessions.length + 1}`);
    if (!session) continue;
    let id = session.id;
    let n = 2;
    while (seen.has(id)) {
      id = `${session.id}-${n}`;
      n += 1;
    }
    session.id = id;
    seen.add(id);
    sessions.push(session);
  }
  sessions.sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
  const tplSource = Array.isArray(src.templates) ? src.templates : (base && Array.isArray(base.templates) ? base.templates : []);
  const templates = normTemplates(tplSource);
  const routineSource = src.routine && typeof src.routine === 'object' ? src.routine : (base && base.routine);
  const routine = normRoutine(routineSource, templates);
  return { goal, sessions, templates, routine };
}

export function defaultGym(todayKey = dateKey()) {
  const t = validDate(todayKey) || dateKey();
  const templates = [
    {
      id: 'tpl1', name: 'Upper body A', type: 'strength', minutes: 45, intensity: 'moderate',
      details: 'Bench press 3 × 8 at 35 kg\nBent-over rows 3 × 10 at 25 kg\nShoulder press 3 × 8 at 10 kg\nPlank 3 × 40 s',
    },
    {
      id: 'tpl2', name: 'Leg day A', type: 'strength', minutes: 50, intensity: 'hard',
      details: 'Back squat 4 × 6 at 45 kg\nRomanian deadlift 3 × 8 at 40 kg\nWalking lunges 3 × 12 each leg\nCalf raises 3 × 15',
    },
    {
      id: 'tpl3', name: 'Easy 5K run', type: 'cardio', minutes: 30, intensity: 'easy',
      details: 'Easy run 5 km at a steady pace.\nFinish with 5 minutes of walking.',
    },
  ];
  return normalizeGym({
    goal: { ...GYM_GOAL_DEFAULT },
    templates,
    routine: { mon: 'tpl1', tue: GYM_REST, wed: 'tpl2', thu: GYM_REST, fri: 'tpl1', sat: 'tpl3', sun: GYM_REST },
    sessions: [
      {
        id: 'gym1', date: t, title: 'Upper body strength', type: 'strength', minutes: 45, intensity: 'moderate',
        details: 'Bench press 3 × 8 at 35 kg\nBent-over rows 3 × 10 at 25 kg\nShoulder press 3 × 8 at 10 kg\nPlank 3 × 40 s',
        notes: 'Felt strong. Add 2.5 kg next week.',
      },
      {
        id: 'gym2', date: addDays(t, -2), title: 'Leg day', type: 'strength', minutes: 50, intensity: 'hard',
        details: 'Back squat 4 × 6 at 45 kg\nRomanian deadlift 3 × 8 at 40 kg\nWalking lunges 3 × 12 each leg\nCalf raises 3 × 15',
        notes: 'Legs were tired after the run.',
      },
      {
        id: 'gym3', date: addDays(t, -4), title: 'Evening run', type: 'cardio', minutes: 28, intensity: 'moderate',
        details: 'Park loop, 4.2 km at an easy pace.',
        notes: 'Nice weather. Kept breathing steady.',
      },
      {
        id: 'gym4', date: addDays(t, -6), title: 'Yoga and stretch', type: 'mobility', minutes: 30, intensity: 'easy',
        details: 'Hip and hamstring stretches\nDownward dog\nChild’s pose\nSlow breathing for 5 minutes',
        notes: 'Good for sore shoulders.',
      },
    ],
  });
}

export function gymSessionsFor(gym, day) {
  const g = normalizeGym(gym);
  const k = validDate(day);
  return k ? g.sessions.filter((s) => s.date === k) : [];
}

export function addGymSession(gym, input = {}) {
  const g = normalizeGym(gym);
  const src = input && typeof input === 'object' ? input : {};
  const extra = cleanSession({
    ...src,
    id: clean(src.id, 60) || uid('gym'),
    date: validDate(src.date) || dateKey(),
  }, uid('gym'));
  if (!extra) return g;
  return normalizeGym({ goal: g.goal, sessions: [...g.sessions, extra] }, g);
}

export function updateGymSession(gym, id, patch = {}) {
  const g = normalizeGym(gym);
  const at = g.sessions.findIndex((s) => s.id === id);
  if (at < 0) return null;
  const next = { ...g.sessions[at], ...(patch && typeof patch === 'object' ? patch : {}), id };
  next.updatedAt = new Date().toISOString();
  const sessions = g.sessions.slice();
  const clean = cleanSession(next, id);
  if (!clean) return null;
  clean.updatedAt = next.updatedAt;
  sessions[at] = clean;
  return normalizeGym({ goal: g.goal, sessions }, g);
}

export function deleteGymSession(gym, id) {
  const g = normalizeGym(gym);
  if (!g.sessions.some((s) => s.id === id)) return null;
  return normalizeGym({ goal: g.goal, sessions: g.sessions.filter((s) => s.id !== id) }, g);
}

export function setGymGoal(gym, patch = {}) {
  const g = normalizeGym(gym);
  const src = patch && typeof patch === 'object' ? patch : {};
  const nextGoal = {
    sessionsPerWeek: src.sessionsPerWeek !== undefined ? src.sessionsPerWeek : g.goal.sessionsPerWeek,
    minutesPerWeek: src.minutesPerWeek !== undefined ? src.minutesPerWeek : g.goal.minutesPerWeek,
  };
  return normalizeGym({ goal: nextGoal, sessions: g.sessions }, g);
}

export function gymSummary(gym, todayKey = dateKey()) {
  const g = normalizeGym(gym);
  const t = validDate(todayKey) || dateKey();
  const weekStart = startOfWeek(t);
  const weekEnd = addDays(weekStart, 6);
  const weekSessions = g.sessions.filter((s) => s.date >= weekStart && s.date <= weekEnd);
  const weekMinutes = weekSessions.reduce((n, s) => n + s.minutes, 0);
  const totalMinutes = g.sessions.reduce((n, s) => n + s.minutes, 0);
  const sorted = g.sessions.slice().sort((a, b) => b.date.localeCompare(a.date));
  const counts = {};
  for (const s of g.sessions) counts[s.type] = (counts[s.type] || 0) + 1;
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
  const pct = (value, goal) => (goal > 0 ? Math.min(100, Math.round((value / goal) * 100)) : 0);
  return {
    weekStart,
    weekEnd,
    weekSessions: weekSessions.length,
    weekMinutes,
    goalSessions: g.goal.sessionsPerWeek,
    goalMinutes: g.goal.minutesPerWeek,
    sessionsPct: pct(weekSessions.length, g.goal.sessionsPerWeek),
    minutesPct: pct(weekMinutes, g.goal.minutesPerWeek),
    totalSessions: g.sessions.length,
    totalMinutes,
    avgMinutes: g.sessions.length ? Math.round(totalMinutes / g.sessions.length) : 0,
    last: sorted[0] || null,
    topType: top ? top[0] : '',
    topTypeLabel: top ? (GYM_TYPE_LABELS[top[0]] || 'Other') : '',
  };
}

export function gymWeekRows(gym, todayKey = dateKey()) {
  const g = normalizeGym(gym);
  const t = validDate(todayKey) || dateKey();
  const start = startOfWeek(t);
  return Array.from({ length: 7 }, (_, i) => {
    const day = addDays(start, i);
    const sessions = g.sessions.filter((s) => s.date === day);
    return {
      day,
      today: day === t,
      count: sessions.length,
      minutes: sessions.reduce((n, s) => n + s.minutes, 0),
    };
  });
}

export function gymWeekdayIndex(key) {
  const d = new Date(`${key}T12:00:00`);
  const day = d.getDay();
  return Number.isFinite(day) ? (day === 0 ? 7 : day) : 1;
}

// Weekly routine: each weekday has a template, a rest day or nothing yet.
export function gymRoutineWeek(gym, todayKey = dateKey()) {
  const g = normalizeGym(gym);
  const t = validDate(todayKey) || dateKey();
  const start = startOfWeek(t);
  const map = new Map(g.templates.map((tpl) => [tpl.id, tpl]));
  return GYM_WEEKDAYS.map((day, i) => {
    const date = addDays(start, i);
    const pick = g.routine[day.id] || '';
    const template = pick && pick !== GYM_REST ? map.get(pick) || null : null;
    return {
      id: day.id,
      label: day.label,
      date,
      today: date === t,
      rest: pick === GYM_REST,
      template,
      pick: template ? template.id : pick === GYM_REST ? GYM_REST : '',
    };
  });
}

export function addGymTemplate(gym, input = {}) {
  const g = normalizeGym(gym);
  if (g.templates.length >= GYM_TEMPLATE_LIMIT) return g;
  const src = input && typeof input === 'object' ? input : {};
  let id = clean(src.id, 60) || uid('tpl');
  while (g.templates.some((tpl) => tpl.id === id)) id = uid('tpl');
  const tpl = cleanTemplate({ ...src, id }, id);
  if (!tpl) return g;
  return normalizeGym({ ...g, templates: [...g.templates, tpl] }, g);
}

export function deleteGymTemplate(gym, id) {
  const g = normalizeGym(gym);
  if (!g.templates.some((tpl) => tpl.id === id)) return null;
  const templates = g.templates.filter((tpl) => tpl.id !== id);
  const routine = {};
  for (const day of GYM_WEEKDAY_IDS) {
    const pick = g.routine[day];
    if (pick === id) routine[day] = GYM_REST;
    else if (pick) routine[day] = pick;
  }
  return normalizeGym({ ...g, templates, routine }, g);
}

export function setGymRoutineDay(gym, dayId, pick) {
  const g = normalizeGym(gym);
  if (!GYM_WEEKDAY_IDS.includes(dayId)) return g;
  const routine = { ...g.routine };
  if (pick === GYM_REST) routine[dayId] = GYM_REST;
  else if (pick === '' || pick === null || pick === undefined) delete routine[dayId];
  else if (typeof pick === 'string' && g.templates.some((tpl) => tpl.id === pick)) routine[dayId] = pick;
  return normalizeGym({ ...g, routine }, g);
}

// Parse lines like "Bench press 3 × 8 at 35 kg" or "Pull-up 3 × 8".
const EXERCISE_LINE_RE = /^(.+?)\s+(\d+)\s*[x×]\s*(\d+)(?:\s+each(?:\s+(?:leg|side|arm))?)?(?:\s+(?:at|@)\s*(\d+(?:\.\d+)?)\s*(kg|lb)?)?\s*$/i;

export function parseGymExercises(details) {
  const out = [];
  for (const rawLine of String(details || '').split(/\n+/)) {
    const line = rawLine.trim();
    if (!line) continue;
    const m = line.match(EXERCISE_LINE_RE);
    if (!m) continue;
    const exercise = m[1].replace(/\s+/g, ' ').replace(/[;,]+$/, '').trim();
    const sets = Math.min(50, Math.max(1, Number(m[2]) || 0));
    const reps = Math.min(500, Math.max(1, Number(m[3]) || 0));
    let weightKg = m[4] ? Number(m[4]) : 0;
    if (weightKg && m[5] && m[5].toLowerCase() === 'lb') weightKg = Math.round((weightKg * 0.4536) * 10) / 10;
    if (!Number.isFinite(weightKg) || weightKg < 0) weightKg = 0;
    out.push({ exercise, sets, reps, weightKg, volume: Math.round(sets * reps * weightKg) });
  }
  return out;
}

// Every parsed exercise entry across all workouts, newest first work out in groups.
export function gymExerciseHistory(gym) {
  const g = normalizeGym(gym);
  const map = new Map();
  for (const session of g.sessions) {
    for (const item of parseGymExercises(session.details)) {
      const key = item.exercise.toLowerCase();
      if (!map.has(key)) map.set(key, { exercise: item.exercise, entries: [], best: null, totalVolume: 0 });
      const group = map.get(key);
      const entry = { date: session.date, sessionId: session.id, title: session.title, ...item };
      group.entries.push(entry);
      group.totalVolume += item.volume;
    }
  }
  const out = [];
  for (const group of map.values()) {
    group.entries.sort((a, b) => b.date.localeCompare(a.date));
    const weighted = group.entries.filter((e) => e.weightKg > 0);
    const pool = weighted.length ? weighted : group.entries;
    group.best = pool.reduce((best, cur) => {
      if (!best) return cur;
      if (cur.weightKg !== best.weightKg) return cur.weightKg > best.weightKg ? cur : best;
      if (cur.volume !== best.volume) return cur.volume > best.volume ? cur : best;
      if (cur.reps !== best.reps) return cur.reps > best.reps ? cur : best;
      return cur.date > best.date ? cur : best;
    }, null);
    out.push(group);
  }
  out.sort((a, b) => b.entries[0].date.localeCompare(a.entries[0].date) || a.exercise.localeCompare(b.exercise));
  return out;
}

export function gymPersonalBests(gym) {
  const history = gymExerciseHistory(gym);
  return history
    .filter((group) => group.best && group.best.weightKg > 0)
    .map((group) => ({ exercise: group.exercise, ...group.best }))
    .sort((a, b) => b.weightKg - a.weightKg || a.exercise.localeCompare(b.exercise));
}

// Weekly strength volume: sets × reps × weight (kg) from workout details.
export function gymVolumeTrend(gym, todayKey = dateKey(), weeks = 8) {
  const g = normalizeGym(gym);
  const t = validDate(todayKey) || dateKey();
  const count = Math.min(26, Math.max(1, Math.round(Number(weeks) || 8)));
  const currentStart = startOfWeek(t);
  const rows = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    const weekStart = addDays(currentStart, -7 * i);
    const weekEnd = addDays(weekStart, 6);
    const sessions = g.sessions.filter((s) => s.date >= weekStart && s.date <= weekEnd);
    let volume = 0;
    for (const s of sessions) {
      for (const item of parseGymExercises(s.details)) volume += item.volume;
    }
    rows.push({
      weekStart,
      weekEnd,
      label: formatDayMonth(weekStart),
      sessions: sessions.length,
      minutes: sessions.reduce((n, s) => n + s.minutes, 0),
      volume,
    });
  }
  const maxVolume = rows.reduce((m, r) => Math.max(m, r.volume), 0);
  const total = rows.reduce((n, r) => n + r.volume, 0);
  return { weeks: count, rows, maxVolume, total };
}

// Clean print sheet for the whole gym log: weekly progress and every workout.
// Pass opts.from and opts.to to print one week or a date range.
export function gymPrintHtml(gym, opts = {}) {
  const g = normalizeGym(gym);
  const t = validDate(opts.todayKey) || dateKey();
  const from = validDate(opts.from);
  const to = validDate(opts.to);
  const ranged = Boolean(from && to && from <= to);
  const list = ranged ? g.sessions.filter((s) => s.date >= from && s.date <= to) : g.sessions;
  const sum = gymSummary(g, t);
  const rangeLabel = ranged ? `${formatDayLong(from)} to ${formatDayLong(to)}` : '';
  const subtitle = [
    rangeLabel || `Week of ${formatDayMonth(sum.weekStart)}`,
    `${sum.weekSessions} of ${sum.goalSessions} sessions this week`,
    `${sum.weekMinutes} of ${sum.goalMinutes} minutes this week`,
  ].join(' · ');
  const bests = gymPersonalBests(g);
  const bestLine = bests.length
    ? `<h2>Personal bests</h2><p class="meta">${bests.slice(0, 6).map((b) => `${esc(b.exercise)} ${b.weightKg} kg`).join(' · ')}</p>`
    : '';
  const sessions = list.map((s) => `<article class="session">
      <div class="session-head"><h3>${esc(s.title)}</h3><span>${esc(formatDayLong(s.date))}</span></div>
      <div class="meta">${esc(GYM_TYPE_LABELS[s.type] || 'Other')} · ${s.minutes ? `${s.minutes} min` : 'No time logged'} · ${esc(GYM_INTENSITY_LABELS[s.intensity] || 'Moderate')}</div>
      ${s.details ? `<p class="details">${esc(s.details)}</p>` : ''}
      ${s.notes ? `<p class="notes">Notes: ${esc(s.notes)}</p>` : ''}
    </article>`).join('');
  const css = `body{font-family:system-ui,-apple-system,Segoe UI,sans-serif;margin:28px;color:#1d1b16;background:#fff;line-height:1.45}
h1{font-size:22px;margin:0 0 4px}p.meta{margin:0 0 16px;color:#6b6458;font-size:12px}h2{font-size:13px;letter-spacing:.08em;text-transform:uppercase;border-bottom:1px solid #d8d2c4;padding-bottom:4px;margin:18px 0 8px}
.stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:0 0 14px}.stat{border:1px solid #d8d2c4;border-radius:6px;padding:7px 9px;break-inside:avoid}.stat b{display:block;font-size:18px}.stat span{color:#6b6458;font-size:11px}
.session{break-inside:avoid;border-bottom:1px dotted #d8d2c4;padding:8px 0}.session-head{display:flex;align-items:baseline;justify-content:space-between;gap:10px}.session-head h3{margin:0;font-size:14px}.session-head span{color:#6b6458;font-size:11px;white-space:nowrap}
.meta{color:#6b6458;font-size:11px;margin-top:2px}.details{white-space:pre-wrap;margin:6px 0 0;font-size:12px}.notes{margin:5px 0 0;font-size:11.5px;color:#6b6458}.muted{color:#8a8377;font-style:italic;font-size:12px}
.foot{margin-top:18px;color:#8a8377;font-size:10.5px}@media print{body{margin:12mm}}`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Gym log</title><style>${css}</style></head><body>
    <h1>Gym log</h1>
    <p class="meta">${esc(subtitle)}</p>
    <div class="stats">
      <div class="stat"><b>${sum.weekSessions} of ${sum.goalSessions}</b><span>Sessions this week</span></div>
      <div class="stat"><b>${sum.weekMinutes} of ${sum.goalMinutes}</b><span>Minutes this week</span></div>
      <div class="stat"><b>${sum.totalSessions}</b><span>${sum.totalSessions === 1 ? 'Workout logged' : 'Workouts logged'}</span></div>
      <div class="stat"><b>${sum.avgMinutes || '—'}${sum.avgMinutes ? ' min' : ''}</b><span>Average session</span></div>
    </div>
    ${bestLine}
    <h2>${ranged ? 'Workouts in range' : 'Workouts'} (${list.length})</h2>
    ${sessions || `<p class="muted">${ranged ? 'No workouts in this date range.' : 'No workouts logged yet.'}</p>`}
    <p class="foot">Printed from Dayplanner · ${esc(formatDayLong(t))} · Tip: choose Save as PDF in the print dialog to keep a copy.</p>
  </body></html>`;
}
