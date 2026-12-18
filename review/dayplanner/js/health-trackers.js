// Health trackers: sleep monitor, water intake, mood for 5 parts of the day
// and meal tracking. Pure data helpers only, so the tests can run them alone.

import { addDays, dateKey } from './logic.js';

export const TRACKER_TABS = ['sleep', 'water', 'mood', 'meals'];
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
    if (!bedtime && !wake && !hours && !quality) continue;
    out[key] = { bedtime, wake, hours, quality };
  }
  return out;
}

function normWater(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const t = Number(src.target);
  const target = Number.isFinite(t) && t >= 1 ? Math.min(WATER_TARGET_MAX, Math.round(t)) : WATER_TARGET_DEFAULT;
  const log = {};
  const rawLog = src.log && typeof src.log === 'object' ? src.log : {};
  for (const [key, value] of Object.entries(rawLog)) {
    if (!DATE_RE.test(key)) continue;
    const n = Math.round(Number(value));
    if (!Number.isFinite(n) || n <= 0) continue;
    log[key] = Math.min(WATER_MAX, n);
  }
  return { target, log };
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

export function normalizeHealthTrackers(raw, base) {
  const fallback = base && typeof base === 'object' ? base : {};
  const src = raw && typeof raw === 'object' ? raw : {};
  return {
    sleep: src.sleep && typeof src.sleep === 'object' ? normSleep(src.sleep) : normSleep(fallback.sleep),
    water: src.water && typeof src.water === 'object' ? normWater(src.water) : normWater(fallback.water),
    mood: src.mood && typeof src.mood === 'object' ? normMood(src.mood) : normMood(fallback.mood),
    meals: src.meals && typeof src.meals === 'object' ? normMeals(src.meals) : normMeals(fallback.meals),
  };
}

/* --------------------------------------------------------------- defaults */

export function defaultHealthTrackers(todayKey = dateKey()) {
  const t = validDay(todayKey) || dateKey();
  const d = (n) => addDays(t, n);
  return {
    sleep: normSleep({
      [d(-3)]: { bedtime: '23:15', wake: '07:00', hours: 7.75, quality: 'good' },
      [d(-2)]: { bedtime: '00:30', wake: '07:00', hours: 6.5, quality: 'average' },
      [d(-1)]: { bedtime: '01:15', wake: '07:00', hours: 5.75, quality: 'poor' },
      [t]: { bedtime: '23:00', wake: '07:00', hours: 8, quality: 'good' },
    }),
    water: normWater({
      target: 8,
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
  };
}

/* ------------------------------------------------------------ sleep monitor */

export function sleepFor(trackers, key) {
  const norm = normalizeHealthTrackers(trackers);
  const k = validDay(key);
  const src = k && norm.sleep[k] ? norm.sleep[k] : {};
  return { bedtime: src.bedtime || '', wake: src.wake || '', hours: Number(src.hours) || 0, quality: src.quality || '' };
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
  if (patch.hours !== undefined) {
    const n = Number(patch.hours);
    next.hours = Number.isFinite(n) && n >= 0 ? Math.min(24, Math.round(n * 4) / 4) : 0;
  } else if ((patch.bedtime !== undefined || patch.wake !== undefined) && next.bedtime && next.wake) {
    next.hours = sleepHoursFrom(next.bedtime, next.wake);
  }
  if (!next.bedtime && !next.wake && !next.hours && !next.quality) delete norm.sleep[k];
  else norm.sleep[k] = next;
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
    avg7: avg,
    nights7: logged.length,
    good: count('good'),
    average: count('average'),
    poor: count('poor'),
  };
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
  return { today: Number(norm.water.log[t]) || 0, target, met7: met, avg7: avg, days7: logged.length };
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
const GOOD_SLEEP_HOURS = 7;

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
const SLEEP_NEED_HOURS = 8;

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
  };
}

export function healthTrackersSummary(trackers, todayKey = dateKey()) {
  const s = sleepSummary(trackers, todayKey);
  const w = waterSummary(trackers, todayKey);
  const m = moodSummary(trackers, todayKey);
  const me = mealsSummary(trackers, todayKey);
  return {
    sleepHours: s.lastNight,
    sleepQuality: s.quality,
    water: w.today,
    waterTarget: w.target,
    moodAvg: m.avgToday,
    moodParts: m.partsToday,
    meals: me.today,
  };
}
