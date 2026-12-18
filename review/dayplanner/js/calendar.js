// Unified calendar helpers for the day planner mockup. Tasks, planner events
// and Syncraft cards become calendar items with a category and a start
// and end day, so spans render across days in every calendar view.

import { dateKey } from './logic.js?v=20261217zt';
import { libraryCards } from './library.js?v=20261217zt';

export const CAL_CATS = {
  work: { label: 'Work / appointment', short: 'Work', color: '#2f6fed', bg: '#e6eefc' },
  lecture: { label: 'Lecture / meeting', short: 'Lecture', color: '#7a4fd6', bg: '#efe8fb' },
  test: { label: 'Test', short: 'Test', color: '#d9534f', bg: '#fbe3e1' },
  quiz: { label: 'Quiz', short: 'Quiz', color: '#c97a12', bg: '#fdf0d8' },
  deadline: { label: 'Deadline', short: 'Deadline', color: '#2f9e44', bg: '#e3f4e7' },
  loose: { label: 'Library card', short: 'Card', color: '#5f6773', bg: '#eceff3' },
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
  return `var(--cat-${CAL_CATS[key] ? key : 'work'})`;
}

export function calCatStyle(key) {
  const k = CAL_CATS[key] ? key : 'work';
  return `--ev-bg:var(--cat-${k}-bg);--ev-c:var(--cat-${k})`;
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
  // Every Syncraft library card, loose or in a group, inbox or resting, sits
  // on the calendar on the day it was created.
  for (const card of libraryCards(state.syncraft, 'all', 0)) {
    const raw = card.createdAt ? new Date(card.createdAt) : null;
    const at = raw && Number.isFinite(raw.getTime()) ? dateKey(raw) : '';
    if (!at) continue;
    items.push({
      id: `loose:${card.id}`,
      refType: 'loose',
      refId: card.id,
      title: card.title || 'Untitled card',
      start: at,
      end: at,
      time: '',
      cat: 'loose',
      done: false,
      subtitle: [card.typeLabel, card.path || 'Syncraft library'].filter(Boolean).join(' · '),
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

/* ------------------------------------------- hour-scale timeline layout */

export function timeToMinutes(value) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(value || '').trim());
  if (!m) return null;
  const h = Number(m[1]);
  const mi = Number(m[2]);
  if (!Number.isFinite(h) || !Number.isFinite(mi) || h > 24 || mi > 59) return null;
  return Math.min(24 * 60, h * 60 + mi);
}

export function itemTimeRange(item) {
  if (!item || !item.time) return null;
  const start = timeToMinutes(item.time);
  if (start == null) return null;
  let end = item.item ? timeToMinutes(item.item.end) : null;
  if (end == null || end <= start) end = Math.min(24 * 60, start + (item.refType === 'task' ? 30 : 60));
  return { start, end };
}

export function snapMinutes(value, step = 15) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  const size = Math.max(1, Math.round(Number(step) || 15));
  return Math.max(0, Math.min(24 * 60, Math.round(n / size) * size));
}

export function timeFromMinutes(value) {
  const total = Math.max(0, Math.min(23 * 60 + 59, Math.round(Number(value) || 0)));
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function shiftDateKey(key, days) {
  const [y, m, d] = String(key || '').split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + (Number(days) || 0)));
  return dt.toISOString().slice(0, 10);
}

function spanDays(a, b) {
  const [ay, am, ad] = String(a || '').split('-').map(Number);
  const [by, bm, bd] = String(b || '').split('-').map(Number);
  if (![ay, am, ad, by, bm, bd].every(Number.isFinite)) return 0;
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86400000);
}

// Fields to save after a drag or resize on the week/day timeline.
export function timelinePatch(calItem, opts = {}) {
  if (!calItem || !calItem.item || !['task', 'event'].includes(calItem.refType)) return null;
  const cur = itemTimeRange(calItem) || { start: 9 * 60, end: 10 * 60 };
  const hasStart = opts.startMin != null && opts.startMin !== '' && Number.isFinite(Number(opts.startMin));
  const hasEnd = opts.endMin != null && opts.endMin !== '' && Number.isFinite(Number(opts.endMin));
  let start = hasStart ? snapMinutes(opts.startMin) : cur.start;
  let end = hasEnd ? snapMinutes(opts.endMin) : cur.end;
  start = Math.min(23 * 60 + 30, Math.max(0, start));
  end = Math.min(23 * 60 + 59, Math.max(start + 15, end));
  const targetDay = /^\d{4}-\d{2}-\d{2}$/.test(String(opts.day || '')) ? opts.day : '';
  const offset = targetDay
    ? (calItem.refType === 'event' ? spanDays(calItem.start, targetDay) : spanDays(calItem.end, targetDay))
    : Math.round(Number(opts.dayOffset) || 0);
  const time = timeFromMinutes(start);
  const endTime = timeFromMinutes(end);
  if (calItem.refType === 'event') {
    const span = Math.max(0, spanDays(calItem.start, calItem.end));
    const date = shiftDateKey(calItem.start, offset);
    return { date, endDate: span > 0 ? shiftDateKey(date, span) : '', start: time, end: endTime };
  }
  const span = Math.max(0, spanDays(calItem.start, calItem.end));
  const due = shiftDateKey(calItem.end, offset);
  return { start: span > 0 ? shiftDateKey(due, -span) : '', due, time, end: endTime };
}

// Other timed items that overlap the target item on the same day.
export function timelineOverlaps(items, targetId) {
  const list = Array.isArray(items) ? items : [];
  const target = list.find((it) => it && it.id === targetId);
  const range = target ? itemTimeRange(target) : null;
  if (!target || !range) return [];
  return list.filter((it) => {
    if (!it || it.id === target.id || it.refType === 'loose') return false;
    if (it.start > target.end || it.end < target.start) return false;
    const other = itemTimeRange(it);
    if (!other) return false;
    return range.start < other.end && other.start < range.end;
  });
}

// Visible hour range for a set of days. Always at least 08:00 to 22:00.
export function timelineRange(items, days) {
  let minH = 8;
  let maxH = 22;
  for (const item of items) {
    if (!days.some((day) => item.start <= day && day <= item.end)) continue;
    const range = itemTimeRange(item);
    if (!range) continue;
    minH = Math.min(minH, Math.floor(range.start / 60));
    maxH = Math.max(maxH, Math.ceil(range.end / 60));
  }
  maxH = Math.min(24, maxH);
  if (maxH <= minH) maxH = Math.min(24, minH + 4);
  return { startHour: minH, endHour: maxH, hours: maxH - minH };
}

// Place timed items in each day column. Overlapping items get side-by-side
// lanes so conflicts are visible.
export function timelineColumns(items, days) {
  return days.map((day) => {
    const timed = items
      .map((item) => ({ item, range: itemTimeRange(item) }))
      .filter(({ item, range }) => range && item.start <= day && day <= item.end)
      .sort((a, b) => a.range.start - b.range.start || b.range.end - a.range.end);
    const blocks = [];
    let cluster = [];
    let clusterEnd = -1;
    const flush = () => {
      if (!cluster.length) return;
      const laneEnds = [];
      for (const entry of cluster) {
        let lane = laneEnds.findIndex((end) => end <= entry.range.start);
        if (lane < 0) { lane = laneEnds.length; laneEnds.push(entry.range.end); } else laneEnds[lane] = entry.range.end;
        entry.lane = lane;
      }
      const lanes = Math.max(1, laneEnds.length);
      for (const entry of cluster) {
        blocks.push({
          item: entry.item,
          start: entry.range.start,
          end: entry.range.end,
          lane: entry.lane,
          lanes,
          conflict: lanes > 1,
        });
      }
      cluster = [];
      clusterEnd = -1;
    };
    for (const entry of timed) {
      if (cluster.length && entry.range.start >= clusterEnd) flush();
      cluster.push(entry);
      clusterEnd = Math.max(clusterEnd, entry.range.end);
    }
    flush();
    return { day, blocks };
  });
}
