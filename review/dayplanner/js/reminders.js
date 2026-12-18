// Reminders for diary notes and workouts, plus the weekly summary.
// Pure data helpers only, so the tests can run them alone.

import { addDays, dateKey, startOfWeek, formatDayLong, formatDayMonth, esc } from './logic.js';
import { normalizeHealthTrackers, sleepFor, waterFor, waterTarget, moodFor, dailyFor, MOOD_PART_IDS } from './health-trackers.js?v=20261217zu';
import { normalizeGym, gymSessionsFor, gymWeekdayIndex, parseGymExercises } from './gym.js?v=20261217zu';
import { normalizeJournalEntries } from './journal.js?v=20261217zu';

export const REMINDER_KINDS = ['journal', 'gym'];
export const REMINDER_TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export const DEFAULT_REMINDERS = {
  journal: { enabled: true, time: '20:00' },
  gym: { enabled: true, time: '18:00', days: [1, 3, 5] },
};

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function validTime(value) {
  const s = String(value || '');
  return REMINDER_TIME_RE.test(s) ? s : '';
}

function cleanDays(value, fallback) {
  const list = Array.isArray(value) ? value : [];
  const days = [...new Set(list.map((n) => Math.round(Number(n))).filter((n) => n >= 1 && n <= 7))].sort((a, b) => a - b);
  if (days.length) return days;
  return Array.isArray(fallback) && fallback.length ? fallback.slice() : [];
}

export function normalizeReminders(raw, base) {
  const fallback = base && typeof base === 'object' ? base : DEFAULT_REMINDERS;
  const src = raw && typeof raw === 'object' ? raw : {};
  const jSrc = src.journal && typeof src.journal === 'object' ? src.journal : {};
  const gSrc = src.gym && typeof src.gym === 'object' ? src.gym : {};
  const jBase = fallback.journal && typeof fallback.journal === 'object' ? fallback.journal : DEFAULT_REMINDERS.journal;
  const gBase = fallback.gym && typeof fallback.gym === 'object' ? fallback.gym : DEFAULT_REMINDERS.gym;
  return {
    journal: {
      enabled: jSrc.enabled !== undefined ? Boolean(jSrc.enabled) : jBase.enabled !== false,
      time: validTime(jSrc.time) || validTime(jBase.time) || DEFAULT_REMINDERS.journal.time,
    },
    gym: {
      enabled: gSrc.enabled !== undefined ? Boolean(gSrc.enabled) : gBase.enabled !== false,
      time: validTime(gSrc.time) || validTime(gBase.time) || DEFAULT_REMINDERS.gym.time,
      days: gSrc.days !== undefined ? cleanDays(gSrc.days, gBase.days) : cleanDays(gBase.days, DEFAULT_REMINDERS.gym.days),
    },
  };
}

export function setReminder(reminders, kind, patch = {}) {
  const norm = normalizeReminders(reminders);
  if (!REMINDER_KINDS.includes(kind) || !patch || typeof patch !== 'object') return norm;
  if (patch.enabled !== undefined) norm[kind].enabled = Boolean(patch.enabled);
  if (patch.time !== undefined) {
    const t = validTime(patch.time);
    if (t) norm[kind].time = t;
  }
  if (kind === 'gym' && patch.days !== undefined) norm.gym.days = cleanDays(patch.days, norm.gym.days);
  return norm;
}

export function toggleReminderDay(reminders, day) {
  const norm = normalizeReminders(reminders);
  const n = Math.round(Number(day));
  if (!Number.isFinite(n) || n < 1 || n > 7) return norm;
  const has = norm.gym.days.includes(n);
  norm.gym.days = has ? norm.gym.days.filter((d) => d !== n) : [...norm.gym.days, n].sort((a, b) => a - b);
  return norm;
}

function minutesOf(time) {
  const [h, m] = String(time || '00:00').split(':').map(Number);
  return (Number.isFinite(h) ? h : 0) * 60 + (Number.isFinite(m) ? m : 0);
}

function nowMinutes(now) {
  if (typeof now === 'number' && Number.isFinite(now)) return Math.max(0, Math.floor(now));
  const d = now instanceof Date ? now : new Date();
  return d.getHours() * 60 + d.getMinutes();
}

// Status for both reminders on one day: due now, done, off or not scheduled.
export function reminderStatus(state, todayKey = dateKey(), now = new Date()) {
  const src = state && typeof state === 'object' ? state : {};
  const reminders = normalizeReminders(src.reminders);
  const t = DATE_RE.test(String(todayKey || '')) ? todayKey : dateKey();
  const mins = nowMinutes(now);
  const journalEntries = normalizeJournalEntries(src.life).filter((e) => e.date === t).length;
  const journalEnabled = reminders.journal.enabled;
  const journalDone = journalEntries > 0;
  const journalDue = journalEnabled && !journalDone && mins >= minutesOf(reminders.journal.time);
  const journalText = !journalEnabled ? 'Diary reminder is off.'
    : journalDone ? 'Diary note written today.'
      : journalDue ? 'Time to write a diary note.' : `Diary note reminder at ${reminders.journal.time}.`;

  const gym = normalizeGym(src.gym);
  const gymEnabled = reminders.gym.enabled;
  const dayIndex = gymWeekdayIndex(t);
  const gymScheduled = reminders.gym.days.includes(dayIndex);
  const gymDone = gymSessionsFor(gym, t).length > 0;
  const gymDue = gymEnabled && gymScheduled && !gymDone && mins >= minutesOf(reminders.gym.time);
  const gymText = !gymEnabled ? 'Workout reminder is off.'
    : gymDone ? 'Workout logged today.'
      : !gymScheduled ? 'Rest day · no workout reminder today.'
        : gymDue ? 'Time to log a workout.' : `Workout reminder at ${reminders.gym.time}.`;

  return [
    {
      id: 'journal', label: 'Diary note', time: reminders.journal.time, enabled: journalEnabled,
      doneToday: journalDone, scheduled: true, due: journalDue, text: journalText,
    },
    {
      id: 'gym', label: 'Workout', time: reminders.gym.time, enabled: gymEnabled,
      doneToday: gymDone, scheduled: gymScheduled, due: gymDue, text: gymText,
    },
  ];
}

export function dueReminders(state, todayKey = dateKey(), now = new Date()) {
  return reminderStatus(state, todayKey, now).filter((r) => r.due);
}

// One week from Monday to Sunday: diary, workouts and health facts together.
export function weeklySummary(state, todayKey = dateKey()) {
  const src = state && typeof state === 'object' ? state : {};
  const t = DATE_RE.test(String(todayKey || '')) ? todayKey : dateKey();
  const weekStart = startOfWeek(t);
  const weekEnd = addDays(weekStart, 6);
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const entries = normalizeJournalEntries(src.life).filter((e) => e.date >= weekStart && e.date <= weekEnd);
  const journalDays = new Set(entries.map((e) => e.date)).size;
  const gym = normalizeGym(src.gym);
  const sessions = gym.sessions.filter((s) => s.date >= weekStart && s.date <= weekEnd);
  let volume = 0;
  for (const session of sessions) {
    for (const item of parseGymExercises(session.details)) volume += item.volume;
  }
  const trackers = normalizeHealthTrackers(src.healthTrackers);
  const sleepHours = [];
  let waterMet = 0;
  const moodVals = [];
  const steps = [];
  for (const day of days) {
    const sleep = sleepFor(trackers, day);
    if (sleep.hours > 0) sleepHours.push(sleep.hours);
    if (waterFor(trackers, day) >= waterTarget(trackers)) waterMet += 1;
    const mood = moodFor(trackers, day);
    for (const part of MOOD_PART_IDS) {
      const n = Number(mood[part]);
      if (n >= 1 && n <= 5) moodVals.push(n);
    }
    const daily = dailyFor(trackers, day);
    if (daily.steps > 0) steps.push(daily.steps);
  }
  const avg = (list, round = 1) => {
    if (!list.length) return 0;
    const factor = 10 ** round;
    return Math.round((list.reduce((a, b) => a + b, 0) / list.length) * factor) / factor;
  };
  return {
    weekStart,
    weekEnd,
    days,
    journalNotes: entries.length,
    journalDays,
    journalEntries: entries.slice().sort((a, b) => a.date.localeCompare(b.date)).map((e) => ({ date: e.date, title: e.title, mood: e.mood })),
    journalDaysList: [...new Set(entries.map((e) => e.date))].sort(),
    gymSessions: sessions.length,
    gymMinutes: sessions.reduce((n, s) => n + s.minutes, 0),
    gymVolume: volume,
    gymDays: [...new Set(sessions.map((s) => s.date))].sort(),
    avgSleep: avg(sleepHours, 1),
    sleepNights: sleepHours.length,
    waterMetDays: waterMet,
    moodAvg: avg(moodVals, 1),
    stepsAvg: Math.round(avg(steps, 0)),
    stepsDays: steps.length,
  };
}

export function weeklySummaryHtml(state, todayKey = dateKey()) {
  const t = DATE_RE.test(String(todayKey || '')) ? todayKey : dateKey();
  const w = weeklySummary(state, t);
  const reminders = reminderStatus(state, t, 12 * 60);
  const stat = (label, value, sub) => `<div class="stat"><b>${esc(value)}</b><span>${esc(label)}${sub ? ` · ${esc(sub)}` : ''}</span></div>`;
  const reminderRows = reminders.map((r) => `<li><b>${esc(r.label)}</b> · ${esc(r.text)}</li>`).join('');
  const entryRows = w.journalEntries.length
    ? w.journalEntries.map((e) => `<li><b>${esc(formatDayMonth(e.date, true))}</b> · ${esc(e.title)}</li>`).join('')
    : '<li>No diary notes this week.</li>';
  const css = `body{font-family:system-ui,-apple-system,Segoe UI,sans-serif;margin:28px;color:#1d1b16;background:#fff;line-height:1.45}h1{font-size:22px;margin:0 0 4px}p.meta{margin:0 0 16px;color:#6b6458;font-size:12px}.stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:0 0 14px}.stat{border:1px solid #d8d2c4;border-radius:6px;padding:8px 10px;break-inside:avoid}.stat b{display:block;font-size:18px}.stat span{color:#6b6458;font-size:11px}h2{font-size:13px;letter-spacing:.08em;text-transform:uppercase;border-bottom:1px solid #d8d2c4;padding-bottom:4px;margin:18px 0 8px}ul{margin:0;padding-left:18px;font-size:12px;line-height:1.6}.foot{margin-top:18px;color:#8a8377;font-size:10.5px}@media print{body{margin:12mm}}`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Weekly summary · ${esc(formatDayMonth(w.weekStart, true))}</title><style>${css}</style></head><body>
    <h1>Weekly summary</h1>
    <p class="meta">${esc(formatDayMonth(w.weekStart, true))} to ${esc(formatDayMonth(w.weekEnd, true))}</p>
    <div class="stats">
      ${stat('Diary notes', String(w.journalNotes), `${w.journalDays} of 7 days`)}
      ${stat('Workouts', String(w.gymSessions), `${w.gymMinutes} min · ${w.gymVolume} kg volume`)}
      ${stat('Average sleep', w.avgSleep ? `${w.avgSleep} h` : '—', `${w.sleepNights} nights logged`)}
      ${stat('Water target', `${w.waterMetDays} of 7`, 'days met')}
      ${stat('Average mood', w.moodAvg ? `${w.moodAvg} of 5` : '—', 'all parts logged')}
      ${stat('Average steps', w.stepsAvg ? String(w.stepsAvg) : '—', `${w.stepsDays} days logged`)}
    </div>
    <h2>Reminders</h2>
    <ul>${reminderRows}</ul>
    <h2>Diary notes</h2>
    <ul>${entryRows}</ul>
    <h2>Week at a glance</h2>
    <ul>
      <li>Diary notes on: ${w.journalDaysList.length ? esc(w.journalDaysList.map((d) => formatDayLong(d)).join(', ')) : 'no days yet'}</li>
      <li>Workouts on: ${w.gymDays.length ? esc(w.gymDays.map((d) => formatDayLong(d)).join(', ')) : 'no days yet'}</li>
    </ul>
    <p class="foot">Printed from Dayplanner · ${esc(formatDayLong(t))} · Tip: choose Save as PDF in the print dialog to keep a copy.</p>
  </body></html>`;
}
