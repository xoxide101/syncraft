// Unified calendar helpers for the day planner mockup. Tasks, planner events
// and loose Syncraft cards become calendar items with a category and a start
// and end day, so spans render across days in every calendar view.

import { addDays, dateKey } from './logic.js';
import { libraryLadder } from './library.js';

export const CAL_CATS = {
  work: { label: 'Work / appointment', short: 'Work', color: '#2f6fed', bg: '#e6eefc' },
  lecture: { label: 'Lecture / meeting', short: 'Lecture', color: '#7a4fd6', bg: '#efe8fb' },
  test: { label: 'Test', short: 'Test', color: '#d9534f', bg: '#fbe3e1' },
  quiz: { label: 'Quiz', short: 'Quiz', color: '#c97a12', bg: '#fdf0d8' },
  deadline: { label: 'Deadline', short: 'Deadline', color: '#2f9e44', bg: '#e3f4e7' },
  loose: { label: 'Loose item', short: 'Loose', color: '#5f6773', bg: '#eceff3' },
};

export const CAL_CAT_KEYS = ['work', 'lecture', 'test', 'quiz', 'deadline'];
export const CAL_LEGEND = [...CAL_CAT_KEYS, 'loose'];

const CAT_BY_TASK_TYPE = {
  lecture: 'lecture',
  meeting: 'lecture',
  test: 'test',
  quiz: 'quiz',
  assignment: 'deadline',
  deadline: 'deadline',
  revision: 'work',
  reading: 'work',
  other: 'work',
};

const isDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || ''));

export function calCat(key) {
  return CAL_CATS[key] && key !== 'loose' ? key : 'work';
}

export function calCatLabel(key) {
  return (CAL_CATS[key] || CAL_CATS.work).label;
}

export function calCatShort(key) {
  return (CAL_CATS[key] || CAL_CATS.work).short;
}

export function calCatColor(key) {
  return (CAL_CATS[key] || CAL_CATS.work).color;
}

export function calCatStyle(key) {
  const c = CAL_CATS[key] || CAL_CATS.work;
  return `--ev-bg:${c.bg};--ev-c:${c.color}`;
}

export function taskCategory(task) {
  if (!task) return 'work';
  if (CAL_CATS[task.cat] && task.cat !== 'loose') return task.cat;
  return CAT_BY_TASK_TYPE[task.type] || 'work';
}

export function eventCategory(ev) {
  if (!ev) return 'lecture';
  if (CAL_CATS[ev.cat] && ev.cat !== 'loose') return ev.cat;
  return 'lecture';
}

export function isSpan(item) {
  return Boolean(item && item.start && item.end && item.start < item.end);
}

// All calendar items: tasks (start..due), planner events (date..endDate) and
// loose Syncraft cards (placed on their creation day).
export function calendarItems(state) {
  const items = [];
  for (const task of state.tasks || []) {
    if (!task || !isDate(task.due)) continue;
    const start = isDate(task.start) && task.start <= task.due ? task.start : task.due;
    items.push({
      id: `task:${task.id}`,
      refType: 'task',
      refId: task.id,
      title: task.title || 'Task',
      start,
      end: task.due,
      time: task.time || '',
      cat: taskCategory(task),
      done: Boolean(task.done),
      subtitle: calCatLabel(taskCategory(task)),
      item: task,
    });
  }
  const events = state.planner && Array.isArray(state.planner.events) ? state.planner.events : [];
  for (const ev of events) {
    if (!ev || !isDate(ev.date)) continue;
    const end = isDate(ev.endDate) && ev.endDate >= ev.date ? ev.endDate : ev.date;
    items.push({
      id: `event:${ev.id}`,
      refType: 'event',
      refId: ev.id,
      title: ev.title || 'Event',
      start: ev.date,
      end,
      time: ev.start || '',
      cat: eventCategory(ev),
      done: false,
      subtitle: calCatLabel(eventCategory(ev)),
      item: ev,
    });
  }
  const ladder = libraryLadder(state.syncraft);
  for (const card of ladder.lists.loose || []) {
    const raw = card.createdAt ? new Date(card.createdAt) : null;
    const at = raw && Number.isFinite(raw.getTime()) ? dateKey(raw) : '';
    if (!at) continue;
    items.push({
      id: `loose:${card.id}`,
      refType: 'loose',
      refId: card.id,
      title: card.title || 'Loose item',
      start: at,
      end: at,
      time: '',
      cat: 'loose',
      done: false,
      subtitle: card.meta || 'Loose item',
      item: card,
    });
  }
  return items;
}

export function itemsOnDay(items, day) {
  const rank = (it) => (it.refType === 'loose' ? 2 : it.time ? 0 : 1);
  return items
    .filter((it) => it.start <= day && day <= it.end)
    .sort((a, b) => rank(a) - rank(b) || String(a.time || '').localeCompare(String(b.time || '')));
}

export function monthWeekRows(grid) {
  const rows = [];
  for (let i = 0; i < grid.length; i += 7) rows.push(grid.slice(i, i + 7));
  return rows;
}

export function rangeLabel(item) {
  if (!item) return '';
  if (!isSpan(item)) return '';
  return `${item.start.slice(5)} → ${item.end.slice(5)}`;
}

// Span bars that overlap a 7-day week. Columns are 0-based, clipped to the week.
export function weekBars(items, days) {
  if (!Array.isArray(days) || !days.length) return [];
  const first = days[0];
  const last = days[days.length - 1];
  const bars = [];
  for (const item of items) {
    if (!isSpan(item) || item.end < first || item.start > last) continue;
    const s = item.start < first ? first : item.start;
    const e = item.end > last ? last : item.end;
    const startCol = days.indexOf(s);
    const endCol = days.indexOf(e);
    if (startCol < 0 || endCol < 0) continue;
    bars.push({
      item,
      startCol,
      endCol,
      clipStart: item.start < first,
      clipEnd: item.end > last,
    });
  }
  return bars.sort((a, b) => a.startCol - b.startCol || (b.endCol - b.startCol) - (a.endCol - a.startCol));
}

// Tasks and events that touch a given day, plus loose cards created that day.
export function daySummary(state, day) {
  return itemsOnDay(calendarItems(state), day);
}

export function weekRange(week) {
  if (!Array.isArray(week) || !week.length) return { start: '', end: '' };
  return { start: week[0], end: week[week.length - 1] };
}

export function maxDay(a, b) {
  return a > b ? a : b;
}

export function minDay(a, b) {
  return a < b ? a : b;
}

export function shiftDay(day, n) {
  return addDays(day, n);
}
