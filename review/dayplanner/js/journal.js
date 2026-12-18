// Journal helpers: daily diary notes plus a day summary that gathers the
// dashboard data for one day (sleep, water, mood, meals, habits, gym, tasks,
// events, priorities and check-in). Pure helpers only, so tests can run alone.

import { addDays, dateKey, tasksDueOn, uid } from './logic.js';
import {
  normalizeHealthTrackers, sleepFor, sleepInsights, sleepScore, waterFor, waterTarget, waterLitresFor,
  waterGoalLitres, waterGlass, moodFor, mealsFor, MOOD_PARTS, MOOD_LABELS, MEAL_SLOTS,
} from './health-trackers.js';
import { normalizeGym, gymSessionsFor } from './gym.js';

export const JOURNAL_MOODS = [
  ['great', 'Great'],
  ['good', 'Good'],
  ['calm', 'Calm'],
  ['low', 'Low'],
  ['tired', 'Tired'],
];
export const JOURNAL_MOOD_IDS = JOURNAL_MOODS.map(([id]) => id);

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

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
    tasks: { due: tasksDue, done: tasksDue.filter((t) => t.done).length, total: tasksDue.length },
    events,
    priorities,
    entries: journalEntriesFor(src.life, k),
  };
}
