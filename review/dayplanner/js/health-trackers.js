// Health trackers: sleep monitor, water intake, mood for 5 parts of the day
// and meal tracking. Pure data helpers only, so the tests can run them alone.

import { addDays, dateKey } from './logic.js';

export const TRACKER_TABS = ['sleep', 'water', 'mood', 'meals', 'activity', 'body'];
export const STEPS_GOAL_DEFAULT = 8000;
export const CALORIES_GOAL_DEFAULT = 2200;
export const DAILY_INPUTS = [
  { id: 'steps', label: 'Steps', unit: 'steps', max: 100000, step: 100 },
  { id: 'heartRate', label: 'Heart rate', unit: 'bpm', max: 250, step: 1 },
  { id: 'calories', label: 'Calories', unit: 'kcal', max: 20000, step: 50 },
  { id: 'weightKg', label: 'Weight', unit: 'kg', max: 400, min: 20, step: 0.1, decimal: true },
  { id: 'waist', label: 'Waist', unit: 'cm', max: 300, min: 10, step: 0.5, decimal: true },
  { id: 'chest', label: 'Chest', unit: 'cm', max: 300, min: 10, step: 0.5, decimal: true },
  { id: 'hips', label: 'Hips', unit: 'cm', max: 300, min: 10, step: 0.5, decimal: true },
  { id: 'arm', label: 'Arm', unit: 'cm', max: 300, min: 10, step: 0.5, decimal: true },
  { id: 'thigh', label: 'Thigh', unit: 'cm', max: 300, min: 10, step: 0.5, decimal: true },
];
export const DAILY_NUMBER_FIELDS = [...DAILY_INPUTS.map((f) => f.id), 'soreness'];
export const SORENESS_LABELS = ['', 'None', 'Mild', 'Moderate', 'Sore', 'Very sore'];
export const SLEEP_QUALITIES = [
  { id: 'good', label: 'Good sleep' },
  { id: 'average', label: 'Average sleep' },
  { id: 'poor', label: 'Poor sleep' },
];
export const SLEEP_QUALITY_IDS = SLEEP_QUALITIES.map((q) => q.id);
export const MOOD_PARTS = [
  { id: 'morning', label: 'Morning' },
  { id: 'midday', label: 'Midday' },
  { id: 'afternoon', label: 'Afternoon' },
  { id: 'evening', label: 'Evening' },
  { id: 'night', label: 'Night' },
];
export const MOOD_PART_IDS = MOOD_PARTS.map((p) => p.id);
export const MOOD_LABELS = ['Low', 'Meh', 'Okay', 'Good', 'Great'];
export const MEAL_SLOTS = [
  { id: 'breakfast', label: 'Breakfast' },
  { id: 'lunch', label: 'Lunch' },
  { id: 'dinner', label: 'Dinner' },
  { id: 'snacks', label: 'Snacks' },
];
export const MEAL_SLOT_IDS = MEAL_SLOTS.map((s) => s.id);
export const WATER_TARGET_DEFAULT = 8;
export const WATER_MAX = 30;
export const WATER_TARGET_MAX = 20;
export const WATER_GLASS_DEFAULT = 250;
export const WATER_GLASS_MIN = 100;
export const WATER_GLASS_MAX = 1000;
export const SLEEP_GOAL_HOURS = 8;
export const SLEEP_MIN_ENOUGH = 7;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

function clean(value, max = 240) {
  return String(value == null ? '' : value).trim().slice(0, max);
}

function validTime(value) {
  const s = String(value || '');
  return TIME_RE.test(s) ? s : '';
}

function validQuality(value) {
  return SLEEP_QUALITY_IDS.includes(value) ? value : '';
}

export function validDay(value) {
  const s = String(value || '');
  return DATE_RE.test(s) ? s : '';
}

export function sleepHoursFrom(bedtime, wake) {
  const b = validTime(bedtime);
  const w = validTime(wake);
  if (!b || !w) return 0;
  const [bh, bm] = b.split(':').map(Number);
  const [wh, wm] = w.split(':').map(Number);
  let mins = (wh * 60 + wm) - (bh * 60 + bm);
  if (mins <= 0) mins += 24 * 60;
  return Math.round((mins / 60) * 4) / 4;
}

/* ------------------------------------------------------------ normalizers */

function normSleep(raw) {
  const out = {};
  const src = raw && typeof raw === 'object' ? raw : {};
  for (const [key, value] of Object.entries(src)) {
    if (!DATE_RE.test(key) || !value || typeof value !== 'object') continue;
    const bedtime = validTime(value.bedtime);
    const wake = validTime(value.wake);
    let hours = Number(value.hours);
    hours = Number.isFinite(hours) && hours >= 0 ? Math.min(24, Math.round(hours * 4) / 4) : 0;
    if (!hours && bedtime && wake) hours = sleepHoursFrom(bedtime, wake);
    const quality = validQuality(value.quality);
    const note = clean(value.note, 300);
    if (!bedtime && !wake && !hours && !quality && !note) continue;
    out[key] = { bedtime, wake, hours, quality, note };
  }
  return out;
}

function normWater(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const t = Number(src.target);
  const target = Number.isFinite(t) && t >= 1 ? Math.min(WATER_TARGET_MAX, Math.round(t)) : WATER_TARGET_DEFAULT;
  const g = Number(src.glassMl);
  const glassMl = Number.isFinite(g) && g >= WATER_GLASS_MIN
    ? Math.min(WATER_GLASS_MAX, Math.round(g / 10) * 10)
    : WATER_GLASS_DEFAULT;
  const log = {};
  const rawLog = src.log && typeof src.log === 'object' ? src.log : {};
  for (const [key, value] of Object.entries(rawLog)) {
    if (!DATE_RE.test(key)) continue;
    const n = Math.round(Number(value));
    if (!Number.isFinite(n) || n <= 0) continue;
    log[key] = Math.min(WATER_MAX, n);
  }
  return { target, glassMl, log };
}

function normMood(raw) {
  const out = {};
  const src = raw && typeof raw === 'object' ? raw : {};
  for (const [key, value] of Object.entries(src)) {
    if (!DATE_RE.test(key) || !value || typeof value !== 'object') continue;
    const day = {};
    let any = false;
    for (const part of MOOD_PART_IDS) {
      const n = Math.round(Number(value[part]));
      if (Number.isFinite(n) && n >= 1 && n <= 5) {
        day[part] = n;
        any = true;
      }
    }
    if (any) out[key] = day;
  }
  return out;
}

function normMeals(raw) {
  const out = {};
  const src = raw && typeof raw === 'object' ? raw : {};
  for (const [key, value] of Object.entries(src)) {
    if (!DATE_RE.test(key) || !value || typeof value !== 'object') continue;
    const day = {};
    let any = false;
    for (const slot of MEAL_SLOT_IDS) {
      const text = clean(value[slot], 160);
      if (text) {
        day[slot] = text;
        any = true;
      }
    }
    if (any) out[key] = day;
  }
  return out;
}

function cleanDailyValue(field, value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return 0;
  if (field === 'steps') return Math.min(100000, Math.max(0, Math.round(n)));
  if (field === 'heartRate') return Math.min(250, Math.max(30, Math.round(n)));
  if (field === 'calories') return Math.min(20000, Math.max(0, Math.round(n)));
  if (field === 'soreness') return Math.min(5, Math.max(1, Math.round(n)));
  const def = DAILY_INPUTS.find((f) => f.id === field);
  const min = def && def.min ? def.min : 0;
  const max = def && def.max ? def.max : 1000;
  if (n < min || n > max) return 0;
  return Math.round(n * 10) / 10;
}

function normDaily(raw) {
  const out = {};
  const src = raw && typeof raw === 'object' ? raw : {};
  for (const [key, value] of Object.entries(src)) {
    if (!DATE_RE.test(key) || !value || typeof value !== 'object') continue;
    const day = {};
    let any = false;
    for (const field of DAILY_NUMBER_FIELDS) {
      const n = cleanDailyValue(field, value[field]);
      if (n) {
        day[field] = n;
        any = true;
      }
    }
    const area = clean(value.sorenessArea, 80);
    if (area) {
      day.sorenessArea = area;
      any = true;
    }
    if (any) out[key] = day;
  }
  return out;
}

export function normalizeHealthTrackers(raw, base) {
  const fallback = base && typeof base === 'object' ? base : {};
  const src = raw && typeof raw === 'object' ? raw : {};
  return {
    sleep: src.sleep && typeof src.sleep === 'object' ? normSleep(src.sleep) : normSleep(fallback.sleep),
    water: src.water && typeof src.water === 'object' ? normWater(src.water) : normWater(fallback.water),
    mood: src.mood && typeof src.mood === 'object' ? normMood(src.mood) : normMood(fallback.mood),
    meals: src.meals && typeof src.meals === 'object' ? normMeals(src.meals) : normMeals(fallback.meals),
    daily: src.daily && typeof src.daily === 'object' ? normDaily(src.daily) : normDaily(fallback.daily),
  };
}

/* --------------------------------------------------------------- defaults */

export function defaultHealthTrackers(todayKey = dateKey()) {
  const t = validDay(todayKey) || dateKey();
  const d = (n) => addDays(t, n);
  return {
    sleep: normSleep({
      [d(-3)]: { bedtime: '23:15', wake: '07:00', hours: 7.75, quality: 'good' },
      [d(-2)]: { bedtime: '00:30', wake: '07:00', hours: 6.5, quality: 'average', note: 'Woke up once around 04:00.' },
      [d(-1)]: { bedtime: '01:15', wake: '07:00', hours: 5.75, quality: 'poor', note: 'Late night scrolling. Keep the phone out of the bedroom.' },
      [t]: { bedtime: '23:00', wake: '07:00', hours: 8, quality: 'good', note: 'Felt rested and up on time.' },
    }),
    water: normWater({
      target: 8,
      glassMl: 250,
      log: { [d(-3)]: 8, [d(-2)]: 6, [d(-1)]: 9, [t]: 5 },
    }),
    mood: normMood({
      [d(-1)]: { morning: 3, midday: 4, afternoon: 3, evening: 4, night: 4 },
      [t]: { morning: 4, midday: 4, afternoon: 3, evening: 5 },
    }),
    meals: normMeals({
      [d(-1)]: { breakfast: 'Porridge and banana', lunch: 'Chicken wrap', dinner: 'Pasta with veg', snacks: 'Apple and nuts' },
      [t]: { breakfast: 'Toast and tea', lunch: 'Soup and bread' },
    }),
    daily: normDaily({
      [d(-3)]: { steps: 10250, heartRate: 65, calories: 2320, weightKg: 68.9, waist: 78.5, chest: 94, hips: 98, arm: 29, thigh: 56, soreness: 2, sorenessArea: 'Shoulders' },
      [d(-2)]: { steps: 6100, heartRate: 70, calories: 1980, weightKg: 68.8, waist: 78.5, chest: 94, hips: 98, arm: 29, thigh: 56, soreness: 2, sorenessArea: 'Legs' },
      [d(-1)]: { steps: 9120, heartRate: 66, calories: 2210, weightKg: 68.6, waist: 78, chest: 94, hips: 98, arm: 29, thigh: 56, soreness: 3, sorenessArea: 'Legs' },
      [t]: { steps: 7420, heartRate: 68, calories: 2050, weightKg: 68.4, waist: 78, chest: 94, hips: 98, arm: 29, thigh: 56, soreness: 2, sorenessArea: 'Shoulders' },
    }),
  };
}

/* ------------------------------------------------------------ sleep monitor */

export function sleepFor(trackers, key) {
  const norm = normalizeHealthTrackers(trackers);
  const k = validDay(key);
  const src = k && norm.sleep[k] ? norm.sleep[k] : {};
  return { bedtime: src.bedtime || '', wake: src.wake || '', hours: Number(src.hours) || 0, quality: src.quality || '', note: src.note || '' };
}

export function setSleep(trackers, key, patch = {}) {
  const norm = normalizeHealthTrackers(trackers);
  const k = validDay(key);
  if (!k) return norm;
  const cur = norm.sleep[k] || { bedtime: '', wake: '', hours: 0, quality: '' };
  const next = { ...cur };
  if (patch.bedtime !== undefined) next.bedtime = validTime(patch.bedtime);
  if (patch.wake !== undefined) next.wake = validTime(patch.wake);
  if (patch.quality !== undefined) next.quality = validQuality(patch.quality);
  if (patch.note !== undefined) next.note = clean(patch.note, 300);
  if (patch.hours !== undefined) {
    const n = Number(patch.hours);
    next.hours = Number.isFinite(n) && n >= 0 ? Math.min(24, Math.round(n * 4) / 4) : 0;
  } else if ((patch.bedtime !== undefined || patch.wake !== undefined) && next.bedtime && next.wake) {
    next.hours = sleepHoursFrom(next.bedtime, next.wake);
  }
  if (!next.bedtime && !next.wake && !next.hours && !next.quality && !next.note) delete norm.sleep[k];
  else norm.sleep[k] = { bedtime: next.bedtime, wake: next.wake, hours: next.hours, quality: next.quality, note: next.note || '' };
  return norm;
}

export function sleepSummary(trackers, todayKey = dateKey()) {
  const norm = normalizeHealthTrackers(trackers);
  const t = validDay(todayKey) || dateKey();
  const days = Array.from({ length: 7 }, (_, i) => addDays(t, i - 6));
  const logged = days.map((k) => norm.sleep[k]).filter(Boolean);
  const hoursList = logged.map((s) => Number(s.hours)).filter((n) => Number.isFinite(n) && n > 0);
  const avg = hoursList.length ? Math.round((hoursList.reduce((a, b) => a + b, 0) / hoursList.length) * 10) / 10 : 0;
  const count = (q) => logged.filter((s) => s.quality === q).length;
  const last = norm.sleep[t] || {};
  return {
    lastNight: Number(last.hours) || 0,
    quality: last.quality || '',
    note: last.note || '',
    score: sleepScore(last),
    avg7: avg,
    nights7: logged.length,
    good: count('good'),
    average: count('average'),
    poor: count('poor'),
  };
}

// Sleep score out of 100: hours up to the 8 hour goal (60 points) plus quality (40 points).
export function sleepScore(entry) {
  const s = entry && typeof entry === 'object' ? entry : {};
  const hours = Number(s.hours) || 0;
  const quality = validQuality(s.quality);
  if (!hours && !quality) return 0;
  const hourScore = (Math.min(hours, SLEEP_GOAL_HOURS) / SLEEP_GOAL_HOURS) * 60;
  const qualityScore = quality === 'good' ? 40 : quality === 'average' ? 25 : quality === 'poor' ? 10 : 0;
  return Math.round(Math.min(100, hourScore + qualityScore));
}

function clockMins(time) {
  const [h, m] = String(time || '').split(':').map(Number);
  return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : 0;
}

function formatClockMins(mins) {
  const wrapped = (((Math.round(mins / 5) * 5) % (24 * 60)) + 24 * 60) % (24 * 60);
  return `${String(Math.floor(wrapped / 60)).padStart(2, '0')}:${String(wrapped % 60).padStart(2, '0')}`;
}

// Sleep insights over the last 7 nights: average score and hours, enough nights,
// average bedtime and wake time, and nights with a note.
export function sleepInsights(trackers, todayKey = dateKey(), days = 7) {
  const norm = normalizeHealthTrackers(trackers);
  const t = validDay(todayKey) || dateKey();
  const count = Math.min(60, Math.max(1, Math.round(Number(days) || 7)));
  let logged = 0;
  let hoursSum = 0;
  let scoreSum = 0;
  let nights7h = 0;
  let notes = 0;
  const bed = [];
  const wake = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    const k = addDays(t, -i);
    const s = norm.sleep[k];
    if (!s) continue;
    logged += 1;
    const hours = Number(s.hours) || 0;
    if (hours > 0) {
      hoursSum += hours;
      if (hours >= SLEEP_MIN_ENOUGH) nights7h += 1;
    }
    scoreSum += sleepScore(s);
    if (s.note) notes += 1;
    if (s.bedtime) {
      const m = clockMins(s.bedtime);
      bed.push(m < 12 * 60 ? m + 24 * 60 : m);
    }
    if (s.wake) wake.push(clockMins(s.wake));
  }
  return {
    days: count,
    logged,
    avgHours: logged ? oneDecimal(hoursSum / logged) : 0,
    avgScore: logged ? Math.round(scoreSum / logged) : 0,
    nights7h,
    avgBedtime: bed.length ? formatClockMins(average(bed)) : '',
    avgWake: wake.length ? formatClockMins(average(wake)) : '',
    notes,
  };
}

// Consecutive nights with at least 7 hours of sleep (today or up to yesterday).
export function sleepStreak(trackers, todayKey = dateKey(), minHours = SLEEP_MIN_ENOUGH) {
  const norm = normalizeHealthTrackers(trackers);
  const t = validDay(todayKey) || dateKey();
  const hours = Number(minHours);
  const need = Number.isFinite(hours) && hours > 0 ? hours : SLEEP_MIN_ENOUGH;
  const ok = (k) => (Number(norm.sleep[k] && norm.sleep[k].hours) || 0) >= need;
  let current = 0;
  let cursor = ok(t) ? t : addDays(t, -1);
  while (ok(cursor)) {
    current += 1;
    cursor = addDays(cursor, -1);
  }
  const keys = Object.keys(norm.sleep).filter((k) => DATE_RE.test(k) && ok(k)).sort();
  let best = 0;
  let run = 0;
  let prev = '';
  for (const day of keys) {
    run = prev && addDays(prev, 1) === day ? run + 1 : 1;
    if (run > best) best = run;
    prev = day;
  }
  return { current, best, need };
}

/* ------------------------------------------------------------ water monitor */

export function waterFor(trackers, key) {
  const norm = normalizeHealthTrackers(trackers);
  const k = validDay(key);
  return k ? Number(norm.water.log[k]) || 0 : 0;
}

export function waterTarget(trackers) {
  return normalizeHealthTrackers(trackers).water.target;
}

export function waterGlass(trackers) {
  return normalizeHealthTrackers(trackers).water.glassMl;
}

export function setWaterGlass(trackers, value) {
  const norm = normalizeHealthTrackers(trackers);
  const n = Number(value);
  if (Number.isFinite(n) && n > 0) {
    norm.water.glassMl = Math.max(WATER_GLASS_MIN, Math.min(WATER_GLASS_MAX, Math.round(n / 10) * 10));
  }
  return norm;
}

export function waterLitresFor(trackers, key) {
  const norm = normalizeHealthTrackers(trackers);
  const k = validDay(key);
  const glasses = k ? Number(norm.water.log[k]) || 0 : 0;
  return Math.round((glasses * norm.water.glassMl) / 10) / 100;
}

export function waterGoalLitres(trackers) {
  const norm = normalizeHealthTrackers(trackers);
  return Math.round((norm.water.target * norm.water.glassMl) / 10) / 100;
}

export function setWater(trackers, key, value) {
  const norm = normalizeHealthTrackers(trackers);
  const k = validDay(key);
  if (!k) return norm;
  const n = Math.round(Number(value));
  if (!Number.isFinite(n) || n <= 0) delete norm.water.log[k];
  else norm.water.log[k] = Math.min(WATER_MAX, n);
  return norm;
}

export function stepWater(trackers, key, delta) {
  return setWater(trackers, key, waterFor(trackers, key) + (Number(delta) || 0));
}

export function setWaterTarget(trackers, value) {
  const norm = normalizeHealthTrackers(trackers);
  const n = Math.round(Number(value));
  if (Number.isFinite(n) && n >= 1) norm.water.target = Math.min(WATER_TARGET_MAX, n);
  return norm;
}

export function waterSummary(trackers, todayKey = dateKey()) {
  const norm = normalizeHealthTrackers(trackers);
  const t = validDay(todayKey) || dateKey();
  const target = norm.water.target;
  const days = Array.from({ length: 7 }, (_, i) => addDays(t, i - 6));
  const vals = days.map((k) => Number(norm.water.log[k]) || 0);
  const logged = vals.filter((n) => n > 0);
  const met = vals.filter((n) => n >= target).length;
  const avg = logged.length ? Math.round((logged.reduce((a, b) => a + b, 0) / logged.length) * 10) / 10 : 0;
  return {
    today: Number(norm.water.log[t]) || 0, target, met7: met, avg7: avg, days7: logged.length,
    glassMl: norm.water.glassMl,
    todayLitres: waterLitresFor(norm, t),
    goalLitres: waterGoalLitres(norm),
  };
}

/* --------------------------------------------------------------- mood parts */

export function moodFor(trackers, key) {
  const norm = normalizeHealthTrackers(trackers);
  const k = validDay(key);
  const src = k && norm.mood[k] ? norm.mood[k] : {};
  const out = {};
  for (const part of MOOD_PART_IDS) out[part] = Number(src[part]) || 0;
  return out;
}

export function setMood(trackers, key, part, value) {
  const norm = normalizeHealthTrackers(trackers);
  const k = validDay(key);
  if (!k || !MOOD_PART_IDS.includes(part)) return norm;
  const day = norm.mood[k] || {};
  const n = Math.round(Number(value));
  if (!Number.isFinite(n) || n < 1 || n > 5 || day[part] === n) delete day[part];
  else day[part] = n;
  if (Object.keys(day).length) norm.mood[k] = day;
  else delete norm.mood[k];
  return norm;
}

export function moodSummary(trackers, todayKey = dateKey()) {
  const norm = normalizeHealthTrackers(trackers);
  const t = validDay(todayKey) || dateKey();
  const today = moodFor(norm, t);
  const todayVals = MOOD_PART_IDS.map((p) => today[p]).filter((n) => n > 0);
  const avgToday = todayVals.length ? Math.round((todayVals.reduce((a, b) => a + b, 0) / todayVals.length) * 10) / 10 : 0;
  const days = Array.from({ length: 7 }, (_, i) => addDays(t, i - 6));
  const weekVals = [];
  for (const k of days) {
    const day = norm.mood[k] || {};
    for (const p of MOOD_PART_IDS) {
      const n = Number(day[p]);
      if (n >= 1 && n <= 5) weekVals.push(n);
    }
  }
  const avg7 = weekVals.length ? Math.round((weekVals.reduce((a, b) => a + b, 0) / weekVals.length) * 10) / 10 : 0;
  return { avgToday, partsToday: todayVals.length, avg7, entries7: weekVals.length };
}

/* ------------------------------------------- steps, weight, vitals, soreness */

const DAILY_FIELDS_ALL = DAILY_NUMBER_FIELDS;

export function dailyFor(trackers, key) {
  const norm = normalizeHealthTrackers(trackers);
  const k = validDay(key);
  const src = k && norm.daily[k] ? norm.daily[k] : {};
  const out = { sorenessArea: src.sorenessArea || '' };
  for (const field of DAILY_FIELDS_ALL) out[field] = Number(src[field]) || 0;
  return out;
}

export function hasDaily(daily) {
  if (!daily || typeof daily !== 'object') return false;
  return DAILY_NUMBER_FIELDS.some((field) => Number(daily[field]) > 0) || Boolean(daily.sorenessArea);
}

export function setDaily(trackers, key, patch = {}) {
  const norm = normalizeHealthTrackers(trackers);
  const k = validDay(key);
  if (!k || !patch || typeof patch !== 'object') return norm;
  const day = { ...(norm.daily[k] || {}) };
  for (const field of DAILY_NUMBER_FIELDS) {
    if (patch[field] === undefined) continue;
    const raw = patch[field];
    if (raw === '' || raw === null) {
      delete day[field];
      continue;
    }
    const n = cleanDailyValue(field, raw);
    if (n) day[field] = n;
    else delete day[field];
  }
  if (patch.sorenessArea !== undefined) {
    const area = clean(patch.sorenessArea, 80);
    if (area) day.sorenessArea = area;
    else delete day.sorenessArea;
  }
  if (hasDaily(day)) norm.daily[k] = day;
  else delete norm.daily[k];
  return norm;
}

export function dailySummary(trackers, todayKey = dateKey()) {
  const norm = normalizeHealthTrackers(trackers);
  const t = validDay(todayKey) || dateKey();
  const today = dailyFor(norm, t);
  const days7 = Array.from({ length: 7 }, (_, i) => addDays(t, i - 6));
  const pick = (field) => days7.map((k) => dailyFor(norm, k)[field] || 0).filter((n) => n > 0);
  const avg = (list) => (list.length ? oneDecimal(list.reduce((a, b) => a + b, 0) / list.length) : 0);
  const stepsAvg7 = avg(pick('steps'));
  const hrAvg7 = avg(pick('heartRate'));
  const calAvg7 = avg(pick('calories'));
  const weights = Object.entries(norm.daily)
    .map(([day, d]) => ({ day, value: Number(d.weightKg) || 0 }))
    .filter((r) => r.value > 0)
    .sort((a, b) => a.day.localeCompare(b.day));
  const latestWeight = weights.length ? weights[weights.length - 1] : null;
  const prevWeight = weights.length > 1 ? weights[weights.length - 2] : null;
  const waistRows = Object.entries(norm.daily)
    .map(([day, d]) => ({ day, value: Number(d.waist) || 0 }))
    .filter((r) => r.value > 0)
    .sort((a, b) => a.day.localeCompare(b.day));
  const latestWaist = waistRows.length ? waistRows[waistRows.length - 1] : null;
  const prevWaist = waistRows.length > 1 ? waistRows[waistRows.length - 2] : null;
  const sorenessDays = days7.map((k) => dailyFor(norm, k)).filter((d) => d.soreness > 0);
  return {
    today,
    stepsGoal: STEPS_GOAL_DEFAULT,
    caloriesGoal: CALORIES_GOAL_DEFAULT,
    stepsAvg7,
    hrAvg7,
    calAvg7,
    stepsDays7: pick('steps').length,
    weight: latestWeight ? latestWeight.value : 0,
    weightDay: latestWeight ? latestWeight.day : '',
    weightChange: latestWeight && prevWeight ? oneDecimal(latestWeight.value - prevWeight.value) : 0,
    waist: latestWaist ? latestWaist.value : 0,
    waistChange: latestWaist && prevWaist ? oneDecimal(latestWaist.value - prevWaist.value) : 0,
    sorenessAvg7: avg(sorenessDays.map((d) => d.soreness)),
  };
}

// Steps over the last N days with the daily goal, and weight readings in order.
export function stepsTrend(trackers, todayKey = dateKey(), days = 7) {
  const norm = normalizeHealthTrackers(trackers);
  const t = validDay(todayKey) || dateKey();
  const count = Math.min(60, Math.max(1, Math.round(Number(days) || 7)));
  const rows = [];
  let total = 0;
  let goalDays = 0;
  for (let i = count - 1; i >= 0; i -= 1) {
    const k = addDays(t, -i);
    const steps = dailyFor(norm, k).steps || 0;
    total += steps;
    if (steps >= STEPS_GOAL_DEFAULT) goalDays += 1;
    rows.push({ day: k, steps, met: steps >= STEPS_GOAL_DEFAULT });
  }
  return { days: count, goal: STEPS_GOAL_DEFAULT, rows, total, goalDays, avg: total ? Math.round(total / count) : 0 };
}

export function weightTrend(trackers, todayKey = dateKey(), days = 90) {
  const norm = normalizeHealthTrackers(trackers);
  const t = validDay(todayKey) || dateKey();
  const count = Math.min(365, Math.max(1, Math.round(Number(days) || 90)));
  const from = addDays(t, -(count - 1));
  const rows = Object.entries(norm.daily)
    .map(([day, d]) => ({ day, weightKg: Number(d.weightKg) || 0 }))
    .filter((r) => r.weightKg > 0 && r.day >= from && r.day <= t)
    .sort((a, b) => a.day.localeCompare(b.day));
  const first = rows[0] || null;
  const last = rows.length ? rows[rows.length - 1] : null;
  return {
    days: count,
    rows,
    first,
    last,
    change: first && last ? oneDecimal(last.weightKg - first.weightKg) : 0,
    min: rows.length ? Math.min(...rows.map((r) => r.weightKg)) : 0,
    max: rows.length ? Math.max(...rows.map((r) => r.weightKg)) : 0,
  };
}

/* -------------------------------------------------------------- meal tracking */

export function mealsFor(trackers, key) {
  const norm = normalizeHealthTrackers(trackers);
  const k = validDay(key);
  const src = k && norm.meals[k] ? norm.meals[k] : {};
  const out = {};
  for (const slot of MEAL_SLOT_IDS) out[slot] = src[slot] || '';
  return out;
}

export function setMeal(trackers, key, slot, text) {
  const norm = normalizeHealthTrackers(trackers);
  const k = validDay(key);
  if (!k || !MEAL_SLOT_IDS.includes(slot)) return norm;
  const day = norm.meals[k] || {};
  const value = clean(text, 160);
  if (value) day[slot] = value;
  else delete day[slot];
  if (Object.keys(day).length) norm.meals[k] = day;
  else delete norm.meals[k];
  return norm;
}

export function mealsSummary(trackers, todayKey = dateKey()) {
  const norm = normalizeHealthTrackers(trackers);
  const t = validDay(todayKey) || dateKey();
  const countFor = (k) => {
    const d = norm.meals[k] || {};
    return MEAL_SLOT_IDS.filter((s) => d[s]).length;
  };
  const days = Array.from({ length: 7 }, (_, i) => addDays(t, i - 6));
  const counts = days.map(countFor);
  return {
    today: countFor(t),
    week: counts.reduce((a, b) => a + b, 0),
    fullDays7: counts.filter((n) => n === MEAL_SLOT_IDS.length).length,
    days7: counts.filter((n) => n > 0).length,
  };
}

// Sleep vs mood: pair each day that has sleep hours and at least one mood score.
const SLEEP_TREND_DAYS = 14;
const GOOD_SLEEP_HOURS = SLEEP_MIN_ENOUGH;

function moodDayAverage(norm, key) {
  const day = norm.mood[key] || {};
  const vals = MOOD_PART_IDS.map((p) => Number(day[p])).filter((n) => n >= 1 && n <= 5);
  return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
}

function average(list) {
  return list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0;
}

function oneDecimal(value) {
  return Math.round(value * 10) / 10;
}

export function sleepMoodTrend(trackers, todayKey = dateKey(), days = SLEEP_TREND_DAYS) {
  const norm = normalizeHealthTrackers(trackers);
  const t = validDay(todayKey) || dateKey();
  const count = Math.min(60, Math.max(2, Math.round(Number(days) || SLEEP_TREND_DAYS)));
  const pairs = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    const k = addDays(t, -i);
    const sleep = norm.sleep[k];
    const hours = Number(sleep && sleep.hours) || 0;
    const mood = moodDayAverage(norm, k);
    if (hours > 0 && mood > 0) pairs.push({ day: k, hours, mood });
  }
  const high = pairs.filter((p) => p.hours >= GOOD_SLEEP_HOURS);
  const low = pairs.filter((p) => p.hours < GOOD_SLEEP_HOURS);
  const highAvg = oneDecimal(average(high.map((p) => p.mood)));
  const lowAvg = oneDecimal(average(low.map((p) => p.mood)));
  let corr = 0;
  if (pairs.length >= 3) {
    const mx = average(pairs.map((p) => p.hours));
    const my = average(pairs.map((p) => p.mood));
    let cov = 0;
    let vx = 0;
    let vy = 0;
    for (const p of pairs) {
      const dx = p.hours - mx;
      const dy = p.mood - my;
      cov += dx * dy;
      vx += dx * dx;
      vy += dy * dy;
    }
    if (vx > 0 && vy > 0) corr = Math.round((cov / Math.sqrt(vx * vy)) * 100) / 100;
  }
  return {
    pairs: pairs.length,
    highN: high.length,
    lowN: low.length,
    highAvg,
    lowAvg,
    diff: high.length && low.length ? oneDecimal(highAvg - lowAvg) : 0,
    corr,
  };
}

// Water streaks: current run (today or up to yesterday if today is not met yet),
// best run in all saved days, days met in 7/30 days, and the last 14 days.
export function waterStreaks(trackers, todayKey = dateKey()) {
  const norm = normalizeHealthTrackers(trackers);
  const t = validDay(todayKey) || dateKey();
  const target = norm.water.target;
  const log = norm.water.log;
  const met = (k) => (Number(log[k]) || 0) >= target;
  let current = 0;
  let cursor = met(t) ? t : addDays(t, -1);
  while (met(cursor)) {
    current += 1;
    cursor = addDays(cursor, -1);
  }
  const metDays = Object.keys(log).filter((k) => DATE_RE.test(k) && met(k)).sort();
  let best = 0;
  let run = 0;
  let prev = '';
  for (const day of metDays) {
    run = prev && addDays(prev, 1) === day ? run + 1 : 1;
    if (run > best) best = run;
    prev = day;
  }
  const countRange = (n) => {
    let total = 0;
    for (let i = 0; i < n; i += 1) if (met(addDays(t, -i))) total += 1;
    return total;
  };
  const recent = Array.from({ length: 14 }, (_, i) => {
    const day = addDays(t, i - 13);
    const glasses = Number(log[day]) || 0;
    return { day, glasses, met: glasses >= target };
  });
  return { current, best, days7: countRange(7), days30: countRange(30), target, recent };
}

// Weekly sleep debt: missed hours against an 8 hour need across the last 7 nights.
const SLEEP_NEED_HOURS = SLEEP_GOAL_HOURS;

export function sleepDebt(trackers, todayKey = dateKey(), days = 7) {
  const norm = normalizeHealthTrackers(trackers);
  const t = validDay(todayKey) || dateKey();
  const count = Math.min(60, Math.max(1, Math.round(Number(days) || 7)));
  const nights = [];
  let debt = 0;
  let logged = 0;
  let loggedHours = 0;
  let shortNights = 0;
  for (let i = count - 1; i >= 0; i -= 1) {
    const k = addDays(t, -i);
    const s = norm.sleep[k];
    const hours = Number(s && s.hours) || 0;
    const missing = hours > 0 ? oneDecimal(Math.max(0, SLEEP_NEED_HOURS - hours)) : 0;
    if (hours > 0) {
      logged += 1;
      loggedHours += hours;
      debt += missing;
      if (missing > 0) shortNights += 1;
    }
    nights.push({ day: k, hours, missing });
  }
  return {
    days: count,
    need: SLEEP_NEED_HOURS,
    debt: oneDecimal(debt),
    logged,
    shortNights,
    avg: logged ? oneDecimal(loggedHours / logged) : 0,
    nights,
  };
}

const WEEKDAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function weekdayIndex(key) {
  const d = new Date(`${key}T12:00:00`);
  const day = d.getDay();
  return Number.isFinite(day) ? (day + 6) % 7 : 0;
}

// Mood by weekday: average of each logged day's mood across the last 28 days.
export function moodByWeekday(trackers, todayKey = dateKey(), days = 28) {
  const norm = normalizeHealthTrackers(trackers);
  const t = validDay(todayKey) || dateKey();
  const count = Math.min(120, Math.max(7, Math.round(Number(days) || 28)));
  const buckets = WEEKDAY_LABELS.map((label) => ({ label, sum: 0, days: 0 }));
  for (let i = count - 1; i >= 0; i -= 1) {
    const k = addDays(t, -i);
    const avg = moodDayAverage(norm, k);
    if (avg <= 0) continue;
    const b = buckets[weekdayIndex(k)];
    b.sum += avg;
    b.days += 1;
  }
  const weekdays = buckets.map((b) => ({
    label: b.label,
    avg: b.days ? oneDecimal(b.sum / b.days) : 0,
    days: b.days,
  }));
  const logged = weekdays.filter((w) => w.days > 0);
  const best = logged.length ? logged.reduce((a, b) => (b.avg > a.avg ? b : a)) : null;
  const low = logged.length ? logged.reduce((a, b) => (b.avg < a.avg ? b : a)) : null;
  return { days: count, weekdays, best, low, logged: logged.length };
}

// 30-day hydration trend: one row per day with glasses, target met flag and averages.
export function hydrationTrend(trackers, todayKey = dateKey(), days = 30) {
  const norm = normalizeHealthTrackers(trackers);
  const t = validDay(todayKey) || dateKey();
  const count = Math.min(120, Math.max(1, Math.round(Number(days) || 30)));
  const target = norm.water.target;
  const rows = [];
  let met = 0;
  let logged = 0;
  let total = 0;
  for (let i = count - 1; i >= 0; i -= 1) {
    const k = addDays(t, -i);
    const glasses = Number(norm.water.log[k]) || 0;
    const hit = glasses >= target;
    if (glasses > 0) {
      logged += 1;
      total += glasses;
    }
    if (hit) met += 1;
    rows.push({ day: k, glasses, met: hit });
  }
  return {
    days: count,
    target,
    rows,
    met,
    logged,
    total,
    metPct: Math.round((met / count) * 100),
    avg: logged ? oneDecimal(total / logged) : 0,
  };
}

// 30-day meal trend: how many meals were logged each day, full days and averages.
export function mealTrend(trackers, todayKey = dateKey(), days = 30) {
  const norm = normalizeHealthTrackers(trackers);
  const t = validDay(todayKey) || dateKey();
  const count = Math.min(120, Math.max(1, Math.round(Number(days) || 30)));
  const slots = MEAL_SLOT_IDS.length;
  const rows = [];
  let logged = 0;
  let full = 0;
  let total = 0;
  for (let i = count - 1; i >= 0; i -= 1) {
    const k = addDays(t, -i);
    const d = norm.meals[k] || {};
    const n = MEAL_SLOT_IDS.filter((slot) => d[slot]).length;
    if (n > 0) {
      logged += 1;
      total += n;
    }
    if (n === slots) full += 1;
    rows.push({ day: k, count: n, full: n === slots });
  }
  return {
    days: count,
    slots,
    rows,
    logged,
    full,
    total,
    fullPct: Math.round((full / count) * 100),
    avg: logged ? oneDecimal(total / logged) : 0,
  };
}

export function healthTrends(trackers, todayKey = dateKey()) {
  return {
    sleepMood: sleepMoodTrend(trackers, todayKey),
    water: waterStreaks(trackers, todayKey),
    sleepDebt: sleepDebt(trackers, todayKey),
    moodWeekday: moodByWeekday(trackers, todayKey),
    hydration30: hydrationTrend(trackers, todayKey),
    meal30: mealTrend(trackers, todayKey),
    steps7: stepsTrend(trackers, todayKey, 7),
    weight90: weightTrend(trackers, todayKey, 90),
  };
}

export function healthTrackersSummary(trackers, todayKey = dateKey()) {
  const s = sleepSummary(trackers, todayKey);
  const w = waterSummary(trackers, todayKey);
  const m = moodSummary(trackers, todayKey);
  const me = mealsSummary(trackers, todayKey);
  const d = dailySummary(trackers, todayKey);
  return {
    sleepHours: s.lastNight,
    sleepQuality: s.quality,
    sleepScore: s.score,
    water: w.today,
    waterTarget: w.target,
    waterLitres: w.todayLitres,
    waterGoalLitres: w.goalLitres,
    moodAvg: m.avgToday,
    moodParts: m.partsToday,
    meals: me.today,
    steps: d.today.steps,
    heartRate: d.today.heartRate,
    calories: d.today.calories,
    weightKg: d.today.weightKg,
    soreness: d.today.soreness,
  };
}
