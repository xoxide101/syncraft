// One record model: one shape for every item the planner keeps.
//
// Existing state keeps its own shape (tasks, notes, events, ideas, needed,
// decks, videos, modules, healthTrackers, life goals, workday deadlines).
// These adapters read it into the shared record shape:
//   { key, type, id, title, body, date, time, done, status, tags, subject, source, home, meta }
// key is "<type>:<id>" so a record can be found from any list or search.
// home is the page that owns the item for viewing and editing: { view, label }.

import { normalizeNeeded, neededKindLabel } from './needed.js?v=20261217zg';

export const RECORD_TYPES = ['task', 'note', 'event', 'tracker', 'idea', 'needed', 'card', 'video', 'module', 'goal', 'deadline'];
export const RECORD_TYPE_LABELS = {
  task: 'Task', note: 'Note', event: 'Event', tracker: 'Tracker', idea: 'Thought', needed: 'Needed item',
  card: 'Flashcard', video: 'Video', module: 'Grade module', goal: 'Life goal', deadline: 'Deadline',
};

const HOME = {
  task: { view: 'tasks', label: 'Tasks' },
  note: { view: 'notes', label: 'Notes' },
  event: { view: 'calendar', label: 'Calendar' },
  tracker: { view: 'healthtrackers', label: 'Health trackers' },
  idea: { view: 'today', label: 'Dashboard' },
  needed: { view: 'today', label: 'Dashboard' },
  card: { view: 'flashcards', label: 'Flashcards' },
  video: { view: 'videos', label: 'Video learning' },
  module: { view: 'grades', label: 'Grade calculator' },
  goal: { view: 'life', label: 'Life planner' },
  deadline: { view: 'workday', label: 'Workday planner' },
};

function plainText(value, max = 600) {
  return String(value == null ? '' : value).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}

function dateOnly(value) {
  const s = String(value || '');
  return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : '';
}

export function makeRecord({ type, id, title = '', body = '', date = '', time = '', done = false, tags = [], subject = '', source = '', home = {}, meta = {} } = {}) {
  if (!RECORD_TYPES.includes(type)) return null;
  const rid = String(id || '').trim().slice(0, 80);
  if (!rid) return null;
  const tagList = (Array.isArray(tags) ? tags : []).map((t) => String(t || '').trim()).filter(Boolean).slice(0, 12);
  const isDone = !!done;
  const h = home && typeof home === 'object' ? home : {};
  return {
    key: `${type}:${rid}`,
    type,
    id: rid,
    title: (plainText(title, 160) || 'Untitled').slice(0, 160),
    body: plainText(body, 600),
    date: dateOnly(date),
    time: String(time || '').slice(0, 5),
    done: isDone,
    status: isDone ? 'done' : 'open',
    tags: tagList,
    subject: String(subject || ''),
    source: String(source || ''),
    home: { view: String(h.view || (HOME[type] && HOME[type].view) || ''), label: String(h.label || (HOME[type] && HOME[type].label) || '') },
    meta: meta && typeof meta === 'object' && !Array.isArray(meta) ? meta : {},
  };
}

export function taskRecord(task) {
  if (!task || typeof task !== 'object' || !task.id) return null;
  return makeRecord({
    type: 'task',
    id: task.id,
    title: task.title || 'Untitled task',
    body: task.notes || '',
    date: task.due || '',
    time: task.time || task.dueTime || '',
    done: task.done,
    tags: task.tags || [],
    subject: task.subject || '',
    source: 'tasks',
    home: HOME.task,
    meta: {
      priority: task.priority || 'medium', kind: task.type || 'task', doneAt: task.doneAt || '',
      // A task can span days: start is the first day, endDate is the due day.
      start: task.start || task.due || '', endDate: task.endDate || task.due || '',
    },
  });
}

export function noteRecord(note) {
  if (!note || typeof note !== 'object' || !note.id) return null;
  return makeRecord({
    type: 'note',
    id: note.id,
    title: note.title || 'Untitled note',
    body: note.body || '',
    date: note.updatedAt || note.createdAt || '',
    tags: note.tags || [],
    subject: note.subject || '',
    source: 'notes',
    home: HOME.note,
    meta: { pin: !!note.pin },
  });
}

export function eventRecord(event) {
  if (!event || typeof event !== 'object' || !event.id) return null;
  return makeRecord({
    type: 'event',
    id: event.id,
    title: event.title || 'Untitled event',
    body: event.notes || '',
    date: event.date || '',
    time: event.start || '',
    tags: event.cat ? [event.cat] : [],
    subject: event.subject || '',
    source: 'events',
    home: HOME.event,
    meta: { endDate: event.endDate || event.date || '', end: event.end || '', location: event.location || '', priority: event.priority || 'medium' },
  });
}

// Tracker entries: one record per tracker per day that has data.
export function trackerRecords(health) {
  const ht = health && typeof health === 'object' ? health : {};
  const dates = new Set();
  const sleepMap = ht.sleep && typeof ht.sleep === 'object' ? ht.sleep : {};
  const waterLog = ht.water && ht.water.log && typeof ht.water.log === 'object' ? ht.water.log : {};
  const moodMap = ht.mood && typeof ht.mood === 'object' ? ht.mood : {};
  const mealsMap = ht.meals && typeof ht.meals === 'object' ? ht.meals : {};
  for (const map of [sleepMap, waterLog, moodMap, mealsMap]) {
    for (const d of Object.keys(map)) if (/^\d{4}-\d{2}-\d{2}$/.test(d)) dates.add(d);
  }
  const out = [];
  for (const date of [...dates].sort()) {
    const sleep = sleepMap[date];
    if (sleep && (sleep.hours || sleep.bedtime || sleep.wake || sleep.quality)) {
      out.push(makeRecord({
        type: 'tracker', id: `sleep-${date}`, title: `Sleep ${sleep.hours || 0} h`,
        body: [sleep.bedtime, sleep.wake].filter(Boolean).join(' to '), date,
        tags: sleep.quality ? [sleep.quality] : [], source: 'health', home: HOME.tracker,
        meta: { tracker: 'sleep', hours: sleep.hours || 0, quality: sleep.quality || '' },
      }));
    }
    const water = Number(waterLog[date]) || 0;
    if (water > 0) {
      const target = Number(ht.water && ht.water.target) || 8;
      out.push(makeRecord({
        type: 'tracker', id: `water-${date}`, title: `Water ${water} of ${target} glasses`, date,
        tags: ['water'], source: 'health', home: HOME.tracker, meta: { tracker: 'water', glasses: water, target },
      }));
    }
    const mood = moodMap[date];
    if (mood && typeof mood === 'object') {
      const values = Object.values(mood).map(Number).filter((n) => Number.isFinite(n) && n > 0);
      if (values.length) {
        const average = Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10;
        out.push(makeRecord({
          type: 'tracker', id: `mood-${date}`, title: `Mood ${average} of 5`, date,
          tags: ['mood'], source: 'health', home: HOME.tracker, meta: { tracker: 'mood', average, parts: values.length },
        }));
      }
    }
    const meals = mealsMap[date];
    if (meals && typeof meals === 'object') {
      const items = Object.values(meals).map((v) => String(v || '').trim()).filter(Boolean);
      if (items.length) {
        out.push(makeRecord({
          type: 'tracker', id: `meals-${date}`, title: `Meals logged (${items.length})`, body: items.join(' · '), date,
          tags: ['meals'], source: 'health', home: HOME.tracker, meta: { tracker: 'meals', count: items.length },
        }));
      }
    }
  }
  return out;
}

export function ideaRecord(idea) {
  if (!idea || typeof idea !== 'object' || !idea.id) return null;
  return makeRecord({
    type: 'idea',
    id: idea.id,
    title: idea.text || 'Untitled thought',
    body: [idea.why, idea.next, idea.how].filter(Boolean).join(' · '),
    date: idea.day || idea.date || idea.createdAt || '',
    subject: idea.subject || '',
    source: 'ideas',
    home: HOME.idea,
    meta: {
      where: String(idea.where || ''), how: String(idea.how || ''), why: String(idea.why || ''), next: String(idea.next || ''),
      checklist: Array.isArray(idea.checklist) ? idea.checklist.length : 0,
    },
  });
}

export function neededRecords(needed) {
  if (!needed || typeof needed !== 'object' || !Array.isArray(needed.categories)) return [];
  const norm = normalizeNeeded(needed);
  const out = [];
  for (const cat of norm.categories) {
    for (const item of cat.items) {
      out.push(makeRecord({
        type: 'needed', id: `${cat.id}:${item.id}`, title: item.text, body: item.note || '',
        done: item.done, tags: [item.kind], source: 'needed', home: HOME.needed,
        meta: { categoryId: cat.id, categoryName: cat.name, kind: item.kind, kindLabel: neededKindLabel(item.kind) },
      }));
    }
  }
  return out;
}

export function cardRecords(decks) {
  const out = [];
  for (const deck of Array.isArray(decks) ? decks : []) {
    if (!deck || typeof deck !== 'object' || !deck.id) continue;
    for (const card of Array.isArray(deck.cards) ? deck.cards : []) {
      if (!card || typeof card !== 'object' || !card.id) continue;
      out.push(makeRecord({
        type: 'card', id: `${deck.id}:${card.id}`, title: card.front || 'Untitled card', body: card.back || '',
        tags: card.tags || [], subject: deck.subject || '', source: 'flashcards', home: HOME.card,
        meta: { deckId: deck.id, deckName: deck.name || 'Deck', due: card.due || '' },
      }));
    }
  }
  return out;
}

export function videoRecord(video) {
  if (!video || typeof video !== 'object' || !video.id) return null;
  return makeRecord({
    type: 'video', id: video.id, title: video.title || 'Untitled video', body: video.notes || '',
    tags: video.playlist ? [video.playlist] : [], subject: video.subject || '', source: 'videos', home: HOME.video,
    meta: { channel: video.channel || '', playlist: video.playlist || '', watched: !!video.watched, url: video.url || '' },
  });
}

export function moduleRecord(module) {
  if (!module || typeof module !== 'object' || !module.id) return null;
  return makeRecord({
    type: 'module', id: module.id, title: module.name || 'Untitled module', body: module.code || '',
    tags: [], source: 'modules', home: HOME.module,
    meta: { code: module.code || '', credits: module.credits || 0 },
  });
}

export function goalRecord(goal) {
  if (!goal || typeof goal !== 'object' || !goal.id) return null;
  const ms = Array.isArray(goal.milestones) ? goal.milestones : [];
  return makeRecord({
    type: 'goal', id: goal.id, title: goal.title || 'Untitled goal', body: goal.motivation || '',
    date: goal.due || '', done: ms.length > 0 && ms.every((m) => m && m.done),
    tags: [goal.area || '', goal.period || ''], source: 'life', home: HOME.goal,
    meta: { area: goal.area || '', target: goal.target || '', period: goal.period || '', priority: goal.priority || 'medium', milestoneCount: ms.length, startDate: goal.start || '' },
  });
}

export function deadlineRecord(deadline) {
  if (!deadline || typeof deadline !== 'object' || !deadline.id) return null;
  const priority = deadline.priority || 'medium';
  return makeRecord({
    type: 'deadline', id: deadline.id, title: deadline.title || 'Untitled deadline', date: deadline.date || '',
    done: !!deadline.done, tags: [priority], source: 'workday', home: HOME.deadline,
    meta: { priority },
  });
}

// All records in a state: tasks, notes, events, trackers, then the rest.
export function stateRecords(state) {
  const s = state && typeof state === 'object' ? state : {};
  const out = [];
  for (const task of Array.isArray(s.tasks) ? s.tasks : []) {
    const rec = taskRecord(task);
    if (rec) out.push(rec);
  }
  for (const note of Array.isArray(s.notes) ? s.notes : []) {
    const rec = noteRecord(note);
    if (rec) out.push(rec);
  }
  const events = s.planner && Array.isArray(s.planner.events) ? s.planner.events : (Array.isArray(s.events) ? s.events : []);
  for (const event of events) {
    const rec = eventRecord(event);
    if (rec) out.push(rec);
  }
  out.push(...trackerRecords(s.healthTrackers));
  for (const idea of Array.isArray(s.ideas) ? s.ideas : []) {
    const rec = ideaRecord(idea);
    if (rec) out.push(rec);
  }
  out.push(...neededRecords(s.needed));
  out.push(...cardRecords(s.decks));
  for (const video of Array.isArray(s.videos) ? s.videos : []) {
    const rec = videoRecord(video);
    if (rec) out.push(rec);
  }
  for (const module of Array.isArray(s.modules) ? s.modules : []) {
    const rec = moduleRecord(module);
    if (rec) out.push(rec);
  }
  const goals = s.life && Array.isArray(s.life.goals) ? s.life.goals : [];
  for (const goal of goals) {
    const rec = goalRecord(goal);
    if (rec) out.push(rec);
  }
  const deadlines = s.workday && Array.isArray(s.workday.deadlines) ? s.workday.deadlines : [];
  for (const deadline of deadlines) {
    const rec = deadlineRecord(deadline);
    if (rec) out.push(rec);
  }
  return out;
}

export function summarizeRecords(records) {
  const list = Array.isArray(records) ? records.filter(Boolean) : [];
  const byType = {};
  for (const type of RECORD_TYPES) byType[type] = 0;
  let done = 0;
  for (const r of list) {
    if (Object.prototype.hasOwnProperty.call(byType, r.type)) byType[r.type] += 1;
    if (r.done) done += 1;
  }
  return { total: list.length, done, open: list.length - done, byType };
}

// A record touches a day when its date is that day, or when the day is inside
// its start..end span (multi-day tasks, events and goals).
export function recordsOn(records, day) {
  const date = dateOnly(day);
  if (!date) return [];
  return (Array.isArray(records) ? records : []).filter((r) => {
    if (!r) return false;
    const own = dateOnly(r.date);
    const meta = r.meta && typeof r.meta === 'object' ? r.meta : {};
    const start = dateOnly(meta.start) || own;
    const end = dateOnly(meta.endDate) || own;
    if (!start && !end) return false;
    const lo = start && end ? (start <= end ? start : end) : (start || end);
    const hi = start && end ? (start <= end ? end : start) : (start || end);
    return lo <= date && date <= hi;
  });
}

export function findRecord(records, type, id) {
  if (!Array.isArray(records)) return null;
  const key = `${type}:${id}`;
  return records.find((r) => r && r.key === key) || null;
}
