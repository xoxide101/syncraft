// One record model: one shape for tasks, notes, events and tracker entries.
//
// Existing state keeps its own shape (tasks, notes, events, healthTrackers).
// These adapters read it into the shared record shape so new features can
// treat every kind of item the same way:
//   { key, type, id, title, body, date, time, done, status, tags, subject, source, home, meta }
// key is "<type>:<id>" so a record can be found from any list or search.
// home is the page that owns the item for viewing and editing: { view, label }.

export const RECORD_TYPES = ['task', 'note', 'event', 'tracker'];
export const RECORD_TYPE_LABELS = { task: 'Task', note: 'Note', event: 'Event', tracker: 'Tracker' };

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
    home: home && typeof home === 'object' ? { view: String(home.view || ''), label: String(home.label || '') } : { view: '', label: '' },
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
    home: { view: 'tasks', label: 'Tasks' },
    meta: { priority: task.priority || 'medium', kind: task.type || 'task', doneAt: task.doneAt || '' },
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
    home: { view: 'notes', label: 'Notes' },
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
    home: { view: 'calendar', label: 'Calendar' },
    meta: { endDate: event.endDate || '', end: event.end || '', location: event.location || '', priority: event.priority || 'medium' },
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
        tags: sleep.quality ? [sleep.quality] : [], source: 'health', home: { view: 'healthtrackers', label: 'Health trackers' },
        meta: { tracker: 'sleep', hours: sleep.hours || 0, quality: sleep.quality || '' },
      }));
    }
    const water = Number(waterLog[date]) || 0;
    if (water > 0) {
      const target = Number(ht.water && ht.water.target) || 8;
      out.push(makeRecord({
        type: 'tracker', id: `water-${date}`, title: `Water ${water} of ${target} glasses`, date,
        tags: ['water'], source: 'health', home: { view: 'healthtrackers', label: 'Health trackers' }, meta: { tracker: 'water', glasses: water, target },
      }));
    }
    const mood = moodMap[date];
    if (mood && typeof mood === 'object') {
      const values = Object.values(mood).map(Number).filter((n) => Number.isFinite(n) && n > 0);
      if (values.length) {
        const average = Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10;
        out.push(makeRecord({
          type: 'tracker', id: `mood-${date}`, title: `Mood ${average} of 5`, date,
          tags: ['mood'], source: 'health', home: { view: 'healthtrackers', label: 'Health trackers' }, meta: { tracker: 'mood', average, parts: values.length },
        }));
      }
    }
    const meals = mealsMap[date];
    if (meals && typeof meals === 'object') {
      const items = Object.values(meals).map((v) => String(v || '').trim()).filter(Boolean);
      if (items.length) {
        out.push(makeRecord({
          type: 'tracker', id: `meals-${date}`, title: `Meals logged (${items.length})`, body: items.join(' · '), date,
          tags: ['meals'], source: 'health', home: { view: 'healthtrackers', label: 'Health trackers' }, meta: { tracker: 'meals', count: items.length },
        }));
      }
    }
  }
  return out;
}

// All records in a state: tasks, notes, events then tracker entries.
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
  return out;
}

export function summarizeRecords(records) {
  const list = Array.isArray(records) ? records.filter(Boolean) : [];
  const byType = { task: 0, note: 0, event: 0, tracker: 0 };
  let done = 0;
  for (const r of list) {
    if (Object.prototype.hasOwnProperty.call(byType, r.type)) byType[r.type] += 1;
    if (r.done) done += 1;
  }
  return { total: list.length, done, open: list.length - done, byType };
}

export function recordsOn(records, day) {
  const date = dateOnly(day);
  if (!date) return [];
  return (Array.isArray(records) ? records : []).filter((r) => {
    if (!r) return false;
    const start = dateOnly(r.date);
    if (!start) return false;
    const end = dateOnly(r.meta && r.meta.endDate);
    return start === date || (!!end && start <= date && date <= end);
  });
}

export function findRecord(records, type, id) {
  if (!Array.isArray(records)) return null;
  const key = `${type}:${id}`;
  return records.find((r) => r && r.key === key) || null;
}
