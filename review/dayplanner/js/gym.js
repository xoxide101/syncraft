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
  return { goal, sessions };
}

export function defaultGym(todayKey = dateKey()) {
  const t = validDate(todayKey) || dateKey();
  return normalizeGym({
    goal: { ...GYM_GOAL_DEFAULT },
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

// Clean print sheet for the whole gym log: weekly progress and every workout.
export function gymPrintHtml(gym, opts = {}) {
  const g = normalizeGym(gym);
  const t = validDate(opts.todayKey) || dateKey();
  const sum = gymSummary(g, t);
  const subtitle = [
    `Week of ${formatDayMonth(sum.weekStart)}`,
    `${sum.weekSessions} of ${sum.goalSessions} sessions`,
    `${sum.weekMinutes} of ${sum.goalMinutes} minutes`,
  ].join(' · ');
  const sessions = g.sessions.map((s) => `<article class="session">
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
    <h2>Workouts (${g.sessions.length})</h2>
    ${sessions || '<p class="muted">No workouts logged yet.</p>'}
    <p class="foot">Printed from Dayplanner · ${esc(formatDayLong(t))}</p>
  </body></html>`;
}
