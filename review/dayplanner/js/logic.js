// Pure helpers for the Student planner mockup. No DOM, so the tests can run
// them alone.

export function pad2(n) {
  return String(n).padStart(2, '0');
}

export function uid(prefix = 'id') {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

export function clamp(n, lo, hi) {
  return Math.min(hi, Math.max(lo, n));
}

/* ------------------------------------------------------------------ dates */

export function dateKey(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

// Noon keeps a day stable through daylight saving changes.
export function parseKey(key) {
  const [y, m, d] = String(key || '').split('-').map(Number);
  return new Date(y || 1970, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function addDays(key, days) {
  const d = parseKey(key);
  d.setDate(d.getDate() + Number(days || 0));
  return dateKey(d);
}

export function addMonths(key, months) {
  const d = parseKey(key);
  d.setDate(1);
  d.setMonth(d.getMonth() + Number(months || 0));
  return dateKey(d);
}

export function dayDiff(fromKey, toKey) {
  return Math.round((parseKey(toKey).getTime() - parseKey(fromKey).getTime()) / 86400000);
}

// Monday is the first day of the study week.
export function startOfWeek(key) {
  const d = parseKey(key);
  const fromMonday = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - fromMonday);
  return dateKey(d);
}

export function weekDates(key) {
  const start = startOfWeek(key);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export function monthGrid(year, month) {
  const first = new Date(year, month, 1, 12);
  const fromMonday = (first.getDay() + 6) % 7;
  const start = addDays(dateKey(first), -fromMonday);
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}

export const DAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const DAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatDayLong(key) {
  const d = parseKey(key);
  return `${DAYS_LONG[d.getDay()]} ${d.getDate()} ${MONTHS_LONG[d.getMonth()]}`;
}

export function formatDayMonth(key, withYear = false) {
  const d = parseKey(key);
  return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}${withYear ? ' ' + d.getFullYear() : ''}`;
}

export function monthName(key) {
  const d = parseKey(key);
  return `${MONTHS_LONG[d.getMonth()]} ${d.getFullYear()}`;
}

export function monthShort(key) {
  const d = parseKey(key);
  return `${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`;
}

export function weekdayShort(key) {
  return DAYS_SHORT[parseKey(key).getDay()];
}

export function relativeDue(dueKey, todayKey) {
  if (!dueKey) return 'No date';
  const diff = dayDiff(todayKey, dueKey);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  if (diff < 0) return `${-diff} days late`;
  if (diff < 7) return `In ${diff} days`;
  return formatDayMonth(dueKey);
}

export function formatTime(iso) {
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return '';
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

export function timeAgo(iso, now = new Date()) {
  const then = new Date(iso);
  if (!Number.isFinite(then.getTime())) return '';
  const sec = Math.max(0, Math.round((now.getTime() - then.getTime()) / 1000));
  if (sec < 60) return 'just now';
  if (sec < 3600) return `${Math.floor(sec / 60)}m ago`;
  if (sec < 86400) return `${Math.floor(sec / 3600)}h ago`;
  const days = Math.floor(sec / 86400);
  if (days === 1) return 'yesterday';
  if (days < 14) return `${days} days ago`;
  return formatDayMonth(dateKey(then));
}

export function greetingFor(date = new Date()) {
  const h = date.getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

/* ------------------------------------------------------------- flashcards */

export const GRADE_QUALITY = { again: 1, hard: 3, good: 4, easy: 5 };

// A small SM-2. A pass grows the gap: 1 day, then 3, then interval * ease.
// A miss resets the run and lowers the ease a little.
export function reviewCard(card, grade, todayKey) {
  const q = GRADE_QUALITY[grade] || 4;
  let reps = Number(card.reps) || 0;
  let interval = Number(card.interval) || 0;
  let ease = Number(card.ease) || 2.5;
  let lapses = Number(card.lapses) || 0;
  if (q < 3) {
    reps = 0;
    interval = 1;
    lapses += 1;
    ease = Math.max(1.3, ease - 0.2);
  } else {
    reps += 1;
    if (reps === 1) interval = 1;
    else if (reps === 2) interval = 3;
    else interval = Math.max(1, Math.round(interval * ease));
    ease = Math.max(1.3, ease + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)));
  }
  return {
    ...card,
    reps,
    interval,
    ease: Math.round(ease * 100) / 100,
    lapses,
    due: addDays(todayKey, interval),
    last: todayKey,
  };
}

export function dueCards(cards, todayKey) {
  return (cards || []).filter((c) => c && c.due && c.due <= todayKey);
}

export function nextIntervalLabel(card, grade, todayKey) {
  const next = reviewCard(card, grade, todayKey);
  return next.interval === 1 ? '1 day' : `${next.interval} days`;
}

/* ----------------------------------------------------------------- grades */

export function moduleStats(module, assumed = 80) {
  const list = Array.isArray(module && module.assessments) ? module.assessments : [];
  let totalWeight = 0;
  let gradedWeight = 0;
  let earned = 0;
  for (const a of list) {
    const w = Number(a.weight) || 0;
    totalWeight += w;
    if (a.mark === null || a.mark === undefined || a.mark === '') continue;
    gradedWeight += w;
    earned += w * clamp(Number(a.mark) || 0, 0, 100);
  }
  const remaining = Math.max(0, totalWeight - gradedWeight);
  const current = gradedWeight > 0 ? earned / gradedWeight : null;
  const projected = totalWeight > 0 ? (earned + remaining * Number(assumed)) / totalWeight : null;
  return { totalWeight, gradedWeight, remaining, current, projected };
}

export function letterGrade(percent) {
  if (percent === null || percent === undefined || !Number.isFinite(Number(percent))) return '—';
  const p = Number(percent);
  if (p >= 93) return 'A';
  if (p >= 90) return 'A-';
  if (p >= 87) return 'B+';
  if (p >= 83) return 'B';
  if (p >= 80) return 'B-';
  if (p >= 77) return 'C+';
  if (p >= 73) return 'C';
  if (p >= 70) return 'C-';
  if (p >= 67) return 'D+';
  if (p >= 63) return 'D';
  if (p >= 60) return 'D-';
  return 'F';
}

export function overallAverage(modules, assumed = 80, useProjected = false) {
  let sum = 0;
  let credits = 0;
  for (const m of modules || []) {
    const stats = moduleStats(m, assumed);
    const value = useProjected ? stats.projected : stats.current;
    if (value === null) continue;
    const c = Number(m.credits) > 0 ? Number(m.credits) : 1;
    sum += value * c;
    credits += c;
  }
  return credits > 0 ? sum / credits : null;
}

/* ------------------------------------------------------------------ tasks */

export const PRIORITY_RANK = { high: 0, medium: 1, low: 2 };

export function openTasks(tasks) {
  return (tasks || []).filter((t) => !t.done);
}

export function tasksDueOn(tasks, key) {
  return (tasks || []).filter((t) => t && t.due === key);
}

export function sortTasks(tasks) {
  return [...(tasks || [])].sort((a, b) => {
    if (Boolean(a.done) !== Boolean(b.done)) return a.done ? 1 : -1;
    const ad = a.due || '9999-12-31';
    const bd = b.due || '9999-12-31';
    if (ad !== bd) return ad < bd ? -1 : 1;
    const diff = (PRIORITY_RANK[a.priority] ?? 9) - (PRIORITY_RANK[b.priority] ?? 9);
    if (diff) return diff;
    return String(a.title || '').localeCompare(String(b.title || ''));
  });
}

export function nextOpenTasks(tasks, limit = 5) {
  return sortTasks(openTasks(tasks)).slice(0, limit);
}

export function completionRate(tasks) {
  const all = tasks || [];
  if (!all.length) return 0;
  return Math.round((all.filter((t) => t.done).length / all.length) * 100);
}

/* ------------------------------------------------------------------ study */

export function minutesOn(sessions, key) {
  return (sessions || [])
    .filter((s) => s && s.at && dateKey(new Date(s.at)) === key)
    .reduce((sum, s) => sum + (Number(s.minutes) || 0), 0);
}

export function minutesInRange(sessions, keys) {
  const set = new Set(keys || []);
  return (sessions || [])
    .filter((s) => s && s.at && set.has(dateKey(new Date(s.at))))
    .reduce((sum, s) => sum + (Number(s.minutes) || 0), 0);
}

export function sessionsOn(sessions, key) {
  return (sessions || []).filter((s) => s && s.at && dateKey(new Date(s.at)) === key);
}

export function studyStreak(sessions, todayKey) {
  const days = new Set((sessions || [])
    .filter((s) => s && Number(s.minutes) > 0 && s.at)
    .map((s) => dateKey(new Date(s.at))));
  let cursor = todayKey;
  // A streak stays alive through today until the day is over.
  if (!days.has(cursor)) cursor = addDays(todayKey, -1);
  let count = 0;
  while (days.has(cursor)) {
    count += 1;
    cursor = addDays(cursor, -1);
  }
  return count;
}

export function bestStreak(sessions) {
  const days = [...new Set((sessions || [])
    .filter((s) => s && Number(s.minutes) > 0 && s.at)
    .map((s) => dateKey(new Date(s.at))))].sort();
  let best = 0;
  let run = 0;
  let prev = null;
  for (const day of days) {
    run = prev && dayDiff(prev, day) === 1 ? run + 1 : 1;
    if (run > best) best = run;
    prev = day;
  }
  return best;
}

export function minutesBySubject(sessions, keys) {
  const list = Array.isArray(keys) ? new Set(keys) : null;
  const out = new Map();
  for (const s of sessions || []) {
    if (!s || !s.at) continue;
    if (list && !list.has(dateKey(new Date(s.at)))) continue;
    const id = s.subject || 'other';
    out.set(id, (out.get(id) || 0) + (Number(s.minutes) || 0));
  }
  return out;
}

export const GOAL_METRICS = {
  minutesToday: { label: 'Focus minutes today', unit: 'min' },
  minutesWeek: { label: 'Focus minutes this week', unit: 'min' },
  tasksWeek: { label: 'Tasks done this week', unit: 'tasks' },
  sessionsWeek: { label: 'Study sessions this week', unit: 'sessions' },
  cardsWeek: { label: 'Flashcards reviewed this week', unit: 'cards' },
};

export function goalValue(goal, state, todayKey) {
  const week = weekDates(todayKey);
  const weekSet = new Set(week);
  const metric = goal && goal.metric;
  if (metric === 'minutesToday') return minutesOn(state.sessions, todayKey);
  if (metric === 'minutesWeek') return minutesInRange(state.sessions, week);
  if (metric === 'tasksWeek') {
    return (state.tasks || []).filter((t) => t.done && t.doneAt && weekSet.has(dateKey(new Date(t.doneAt)))).length;
  }
  if (metric === 'sessionsWeek') {
    return (state.sessions || []).filter((s) => s && s.at && weekSet.has(dateKey(new Date(s.at)))).length;
  }
  if (metric === 'cardsWeek') {
    return (state.reviews || []).filter((r) => r && r.at && weekSet.has(dateKey(new Date(r.at)))).length;
  }
  return 0;
}

/* ---------------------------------------------------------------- helpers */

export function initials(name) {
  return String(name || '?')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('') || '?';
}

const AVATAR_COLORS = ['#e76f6f', '#5c9ee6', '#5faa6e', '#d98a3d', '#9179e8', '#d97fa0', '#3e9f9a'];
export function colorForName(name) {
  let hash = 0;
  for (const ch of String(name || '')) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

/* ------------------------------------------------------------ planner pages */

// Week start keys (Mondays) for every week that touches the month.
// A five-week month returns five keys; a month that needs six returns six.
export function monthWeeks(monthKey) {
  const match = /^(\d{4})-(\d{2})/.exec(String(monthKey || ''));
  const year = match ? Number(match[1]) : new Date().getFullYear();
  const month = match ? Number(match[2]) - 1 : new Date().getMonth();
  const prefix = `${year}-${String(month + 1).padStart(2, '0')}`;
  const out = [];
  for (const day of monthGrid(year, month)) {
    if (!day.startsWith(prefix)) continue;
    const wk = startOfWeek(day);
    if (!out.includes(wk)) out.push(wk);
  }
  return out;
}

// Hourly slots for the daily page, 06:00 through 23:00.
export function dayHours() {
  const out = [];
  for (let h = 6; h <= 23; h += 1) out.push(`${pad2(h)}:00`);
  return out;
}

export function blankDayPlan() {
  return {
    priorities: [
      { text: '', done: false },
      { text: '', done: false },
      { text: '', done: false },
    ],
    reminder: '',
    affirmation: '',
    tomorrow: '',
    notes: '',
    blocks: {},
  };
}

export function blankWeekPlan() {
  return {
    priorities: [
      { text: '', done: false },
      { text: '', done: false },
      { text: '', done: false },
      { text: '', done: false },
      { text: '', done: false },
    ],
    reminder: '',
    nextWeek: '',
    notes: '',
  };
}

/* --------------------------------------------------------------- task tracker */

export const KANBAN_STAGES = [
  { id: 'backlog', label: 'Backlog', color: '#8b8171' },
  { id: 'todo', label: 'To do', color: '#d38f2a' },
  { id: 'inprogress', label: 'In progress', color: '#4a8fd8' },
  { id: 'review', label: 'Review', color: '#8a72df' },
  { id: 'done', label: 'Done', color: '#4f9d69' },
];

export const DECISION_QUADRANTS = [
  { id: 'do', label: 'Do', hint: 'Important and due soon' },
  { id: 'decide', label: 'Decide', hint: 'Important, plan a time' },
  { id: 'delegate', label: 'Delegate', hint: 'Urgent, ask for help' },
  { id: 'delete', label: 'Delete', hint: 'Low value, drop or defer' },
];

export function taskStage(task, todayKey) {
  const ids = KANBAN_STAGES.map((s) => s.id);
  if (task && ids.includes(task.stage)) return task.stage;
  if (task && task.done) return 'done';
  if (task && task.due && task.due <= todayKey) return 'todo';
  return 'backlog';
}

// Eisenhower-style quadrant for an open task. Important = high or medium
// priority. Urgent = due within two days or overdue.
export function decisionQuadrant(task, todayKey) {
  if (task && task.done) return 'done';
  const important = Boolean(task) && (task.priority === 'high' || task.priority === 'medium');
  const dueSoon = Boolean(task && task.due && task.due <= addDays(todayKey, 2));
  if (important && dueSoon) return 'do';
  if (important) return 'decide';
  if (dueSoon) return 'delegate';
  return 'delete';
}

export function projectProgress(phases) {
  const list = Array.isArray(phases) ? phases : [];
  if (!list.length) return 0;
  const total = list.reduce((sum, p) => sum + clamp(Number(p && p.progress) || 0, 0, 100), 0);
  return Math.round(total / list.length);
}

export function phaseStatus(phase, todayKey) {
  const p = clamp(Number(phase && phase.progress) || 0, 0, 100);
  if (p >= 100) return 'done';
  if (phase && phase.end && phase.end < todayKey) return 'late';
  if (phase && phase.start && phase.end && todayKey >= phase.start && todayKey <= phase.end) return 'active';
  return 'upcoming';
}

/* --------------------------------------------------------------- life planner */

export function goalProgressPct(goal) {
  const items = Array.isArray(goal && goal.milestones) ? goal.milestones : [];
  if (!items.length) return 0;
  const done = items.filter((m) => m && m.done).length;
  return Math.round((done / items.length) * 100);
}

export function lifeGoalCompleted(goal) {
  const items = Array.isArray(goal && goal.milestones) ? goal.milestones : [];
  return items.length > 0 && items.every((m) => m && m.done);
}

export function nextStepStatus(status) {
  if (status === 'done') return 'todo';
  if (status === 'doing') return 'done';
  return 'doing';
}

/* -------------------------------------------------------------- habits */

export function habitStreak(habitId, log, todayKey) {
  if (!habitId || !log || typeof log !== 'object') return 0;
  let count = 0;
  let key = log[todayKey] && log[todayKey][habitId] ? todayKey : addDays(todayKey, -1);
  while (log[key] && log[key][habitId]) {
    count += 1;
    key = addDays(key, -1);
    if (count > 4000) break;
  }
  return count;
}

export function habitConsistency(habitIds, log, keys) {
  const ids = Array.isArray(habitIds) ? habitIds : [];
  const days = Array.isArray(keys) ? keys : [];
  if (!ids.length || !days.length || !log || typeof log !== 'object') return 0;
  let done = 0;
  for (const k of days) {
    for (const id of ids) {
      if (log[k] && log[k][id]) done += 1;
    }
  }
  return Math.round((done / (ids.length * days.length)) * 100);
}

/* -------------------------------------------------------- staged thoughts */

export function noteTitleFromIdea(text) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return 'Staged thought';
  return clean.length > 64 ? `${clean.slice(0, 61)}…` : clean;
}

export function ideaWhen(idea, todayKey) {
  const iso = idea && idea.createdAt;
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const key = dateKey(d);
  const time = formatTime(iso);
  if (todayKey && key === todayKey) return `Today ${time}`;
  return `${formatDayMonth(key, true)} ${time}`;
}
