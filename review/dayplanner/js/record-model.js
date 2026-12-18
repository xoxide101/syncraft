// One record model: one shape for every item the planner keeps.
//
// Existing state keeps its own shape (tasks, notes, events, ideas, needed,
// decks, videos, modules, healthTrackers, gym, workday, lifestyle, habits,
// subjects, and the Syncraft library cards).
// These adapters read it into the shared record shape:
//   { key, type, id, title, body, date, time, done, status, tags, subject, source, home, meta }
// key is "<type>:<id>" so a record can be found from any list or search.
// home is the page that owns the item for viewing and editing: { view, label }.

import { normalizeNeeded, neededKindLabel } from './needed.js?v=20261217zu';
import { libraryCards, updateLibraryCard, removeLibraryCard } from './library.js?v=20261217zu';
import { normalizeGym, updateGymSession, deleteGymSession, GYM_TYPE_LABELS, GYM_INTENSITY_LABELS } from './gym.js?v=20261217zu';

export const RECORD_TYPES = [
  'task', 'note', 'event', 'tracker', 'gym', 'idea', 'needed', 'card', 'video', 'module', 'goal', 'deadline',
  'book', 'bucket', 'bill', 'grocery', 'project', 'meeting', 'habit', 'subject', 'libcard',
];
export const RECORD_TYPE_LABELS = {
  task: 'Task', note: 'Note', event: 'Event', tracker: 'Tracker', gym: 'Gym session', idea: 'Thought', needed: 'Needed item',
  card: 'Flashcard', video: 'Video', module: 'Grade module', goal: 'Life goal', deadline: 'Deadline',
  book: 'Book', bucket: 'Bucket item', bill: 'Bill', grocery: 'Grocery item',
  project: 'Project', meeting: 'Meeting', habit: 'Habit', subject: 'Subject', libcard: 'Syncraft card',
};

// Which fields the shared edit sheet can change for each record type.
// date is the field label; done is the checkbox label.
export const RECORD_EDIT_FIELDS = {
  task: { title: true, date: 'Due date', done: 'Done' },
  note: { title: true },
  event: { title: true, date: 'Date' },
  tracker: {},
  gym: { title: true, date: 'Date' },
  idea: { title: true, date: 'Day' },
  needed: { title: true, done: 'Done' },
  card: { title: true },
  video: { title: true },
  module: { title: true },
  goal: { title: true, date: 'Target date', done: 'Complete' },
  deadline: { title: true, date: 'Date', done: 'Done' },
  book: { title: true, done: 'Finished' },
  bucket: { title: true, done: 'Done' },
  bill: { title: true, done: 'Paid' },
  grocery: { title: true, done: 'Bought' },
  project: { title: true, date: 'Due date', done: 'Done' },
  meeting: { title: true, date: 'Date' },
  habit: { title: true },
  subject: { title: true },
  libcard: { title: true, date: 'Day on the calendar' },
};

const HOME = {
  task: { view: 'tasks', label: 'Tasks' },
  note: { view: 'notes', label: 'Notes' },
  event: { view: 'calendar', label: 'Calendar' },
  tracker: { view: 'healthtrackers', label: 'Health trackers' },
  gym: { view: 'gym', label: 'Gym log' },
  idea: { view: 'today', label: 'Dashboard' },
  needed: { view: 'today', label: 'Dashboard' },
  card: { view: 'flashcards', label: 'Flashcards' },
  video: { view: 'videos', label: 'Video learning' },
  module: { view: 'grades', label: 'Grade calculator' },
  goal: { view: 'life', label: 'Life planner' },
  deadline: { view: 'deadlines', label: 'Deadline tracker' },
  book: { view: 'readinglist', label: 'Reading list' },
  bucket: { view: 'bucketlist', label: 'Bucket list' },
  bill: { view: 'bills', label: 'Bill tracker' },
  grocery: { view: 'grocery', label: 'Grocery list' },
  project: { view: 'projects', label: 'Project planner' },
  meeting: { view: 'meetings', label: 'Meeting notes' },
  habit: { view: 'habits', label: 'Habit tracker' },
  subject: { view: 'tasks', label: 'Tasks' },
  libcard: { view: 'library', label: 'Syncraft library' },
};

function plainText(value, max = 600) {
  return String(value == null ? '' : value).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}

function dateOnly(value) {
  const s = String(value || '');
  return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : '';
}

function list(value) {
  return Array.isArray(value) ? value : [];
}

export function makeRecord({ type, id, title = '', body = '', date = '', time = '', done = false, tags = [], subject = '', source = '', home = {}, meta = {} } = {}) {
  if (!RECORD_TYPES.includes(type)) return null;
  const rid = String(id || '').trim().slice(0, 80);
  if (!rid) return null;
  const tagList = list(tags).map((t) => String(t || '').trim()).filter(Boolean).slice(0, 12);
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

// Gym sessions: one record per workout, with the details and weekly facts.
export function gymRecord(session) {
  if (!session || typeof session !== 'object' || !session.id) return null;
  const typeLabel = GYM_TYPE_LABELS[session.type] || 'Other';
  const intensityLabel = GYM_INTENSITY_LABELS[session.intensity] || 'Moderate';
  return makeRecord({
    type: 'gym', id: session.id, title: session.title || 'Workout', body: session.details || '', date: session.date || '',
    tags: [typeLabel, intensityLabel], source: 'gym', home: HOME.gym,
    meta: {
      workoutType: session.type || 'other', typeLabel, intensity: session.intensity || 'moderate', intensityLabel,
      minutes: Number(session.minutes) || 0, notes: session.notes || '',
    },
  });
}

export function gymRecords(gym) {
  return normalizeGym(gym).sessions.map(gymRecord).filter(Boolean);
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
      checklist: list(idea.checklist).length,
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
  for (const deck of list(decks)) {
    if (!deck || typeof deck !== 'object' || !deck.id) continue;
    for (const card of list(deck.cards)) {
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
  const ms = list(goal.milestones);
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

/* ------------------------------------------------------- lifestyle items */

const BOOK_STATUS_LABELS = { toread: 'To read', reading: 'Reading', finished: 'Finished' };

export function bookRecord(book) {
  if (!book || typeof book !== 'object' || !book.id) return null;
  const status = ['toread', 'reading', 'finished'].includes(book.status) ? book.status : 'toread';
  return makeRecord({
    type: 'book', id: book.id, title: book.title || 'Untitled book', body: book.notes || '',
    done: status === 'finished', tags: [status, book.rating ? `${book.rating} stars` : ''], source: 'lifestyle',
    home: HOME.book,
    meta: { author: book.author || '', status, statusLabel: BOOK_STATUS_LABELS[status], rating: Number(book.rating) || 0 },
  });
}

export function bucketRecord(item) {
  if (!item || typeof item !== 'object' || !item.id) return null;
  return makeRecord({
    type: 'bucket', id: item.id, title: item.text || 'Untitled bucket item', done: item.done,
    tags: [item.category || 'Life'], source: 'lifestyle', home: HOME.bucket, meta: { category: item.category || 'Life' },
  });
}

export function billRecord(bill) {
  if (!bill || typeof bill !== 'object' || !bill.id) return null;
  const amount = Number(bill.amount) || 0;
  const dueDay = Number(bill.dueDay) || 1;
  return makeRecord({
    type: 'bill', id: bill.id, title: bill.name || 'Untitled bill', body: `£${amount.toFixed(2)} · due day ${dueDay}`,
    done: bill.paid, tags: [bill.paid ? 'paid' : 'unpaid'], source: 'lifestyle', home: HOME.bill,
    meta: { amount, dueDay },
  });
}

export function groceryRecord(item) {
  if (!item || typeof item !== 'object' || !item.id) return null;
  return makeRecord({
    type: 'grocery', id: item.id, title: item.text || 'Untitled item', body: item.qty || '', done: item.done,
    tags: ['grocery'], source: 'lifestyle', home: HOME.grocery, meta: { qty: item.qty || '' },
  });
}

/* -------------------------------------------------- workday, habits, subjects */

export function projectRecord(project) {
  if (!project || typeof project !== 'object' || !project.id) return null;
  const status = project.status || 'Planning';
  const tasks = list(project.tasks);
  const milestones = list(project.milestones);
  return makeRecord({
    type: 'project', id: project.id, title: project.name || 'Untitled project', body: project.objective || '',
    date: project.due || '', done: status === 'Done', tags: [status], source: 'workday', home: HOME.project,
    meta: {
      status, tasksTotal: tasks.length, tasksDone: tasks.filter((t) => t && t.done).length,
      milestonesTotal: milestones.length, milestonesDone: milestones.filter((m) => m && m.done).length,
      people: project.people || '', budget: project.budget || '',
    },
  });
}

export function meetingRecord(meeting) {
  if (!meeting || typeof meeting !== 'object' || !meeting.id) return null;
  const actions = list(meeting.actions);
  return makeRecord({
    type: 'meeting', id: meeting.id, title: meeting.topic || 'Untitled meeting',
    body: [meeting.discussion, meeting.takeaways, meeting.followUp].filter(Boolean).join(' · '),
    date: meeting.date || '', time: meeting.time || '', tags: [], source: 'workday', home: HOME.meeting,
    meta: { actionsTotal: actions.length, openActions: actions.filter((a) => a && !a.done).length },
  });
}

export function habitRecords(health, todayKey = '') {
  const h = health && typeof health === 'object' ? health : {};
  const log = h.habitLog && typeof h.habitLog === 'object' ? h.habitLog : {};
  const day = dateOnly(todayKey);
  const doneToday = day && log[day] && typeof log[day] === 'object' ? log[day] : {};
  const out = [];
  for (const habit of list(h.habits)) {
    if (!habit || typeof habit !== 'object' || !habit.id) continue;
    out.push(makeRecord({
      type: 'habit', id: habit.id, title: habit.name || 'Untitled habit', body: habit.target || '',
      done: Boolean(doneToday[habit.id]), tags: [habit.category || 'Health', habit.target || ''], source: 'habits',
      home: HOME.habit, meta: { category: habit.category || 'Health', target: habit.target || '' },
    }));
  }
  return out;
}

export function subjectRecord(subject) {
  if (!subject || typeof subject !== 'object' || !subject.id) return null;
  return makeRecord({
    type: 'subject', id: subject.id, title: subject.name || 'Untitled subject', body: subject.code || '',
    tags: [subject.color || ''], source: 'subjects', home: HOME.subject,
    meta: { code: subject.code || '', color: subject.color || '' },
  });
}

export function libraryCardRecord(card) {
  if (!card || typeof card !== 'object' || !card.id) return null;
  return makeRecord({
    type: 'libcard', id: card.id, title: card.title || 'Untitled card',
    body: card.info || card.text || card.snippet || '', date: card.createdAt || '',
    tags: card.tags || [], source: 'syncraft', home: HOME.libcard,
    meta: {
      path: card.path || 'Inbox', kind: card.kind || 'note', typeLabel: card.typeLabel || 'Card',
      formLabel: card.formLabel || '', parentId: card.parentId || '', inbox: Boolean(card.isInbox),
      resting: Boolean(card.restedAt), updatedAt: card.updatedAt || '',
    },
  });
}

// All records in a state: tasks, notes, events, trackers, then the rest.
export function stateRecords(state, todayKey = '') {
  const s = state && typeof state === 'object' ? state : {};
  const out = [];
  for (const task of list(s.tasks)) {
    const rec = taskRecord(task);
    if (rec) out.push(rec);
  }
  for (const note of list(s.notes)) {
    const rec = noteRecord(note);
    if (rec) out.push(rec);
  }
  const events = s.planner && Array.isArray(s.planner.events) ? s.planner.events : list(s.events);
  for (const event of events) {
    const rec = eventRecord(event);
    if (rec) out.push(rec);
  }
  out.push(...trackerRecords(s.healthTrackers));
  out.push(...gymRecords(s.gym));
  for (const idea of list(s.ideas)) {
    const rec = ideaRecord(idea);
    if (rec) out.push(rec);
  }
  out.push(...neededRecords(s.needed));
  out.push(...cardRecords(s.decks));
  for (const video of list(s.videos)) {
    const rec = videoRecord(video);
    if (rec) out.push(rec);
  }
  for (const module of list(s.modules)) {
    const rec = moduleRecord(module);
    if (rec) out.push(rec);
  }
  const goals = s.life && typeof s.life === 'object' ? list(s.life.goals) : [];
  for (const goal of goals) {
    const rec = goalRecord(goal);
    if (rec) out.push(rec);
  }
  const workday = s.workday && typeof s.workday === 'object' ? s.workday : {};
  for (const deadline of list(workday.deadlines)) {
    const rec = deadlineRecord(deadline);
    if (rec) out.push(rec);
  }
  const lifestyle = s.lifestyle && typeof s.lifestyle === 'object' ? s.lifestyle : {};
  for (const book of list(lifestyle.books)) {
    const rec = bookRecord(book);
    if (rec) out.push(rec);
  }
  for (const item of list(lifestyle.bucket)) {
    const rec = bucketRecord(item);
    if (rec) out.push(rec);
  }
  for (const bill of list(lifestyle.bills)) {
    const rec = billRecord(bill);
    if (rec) out.push(rec);
  }
  for (const item of list(lifestyle.grocery)) {
    const rec = groceryRecord(item);
    if (rec) out.push(rec);
  }
  for (const project of list(workday.projects)) {
    const rec = projectRecord(project);
    if (rec) out.push(rec);
  }
  for (const meeting of list(workday.meetings)) {
    const rec = meetingRecord(meeting);
    if (rec) out.push(rec);
  }
  out.push(...habitRecords(s.health, todayKey));
  for (const subject of list(s.subjects)) {
    const rec = subjectRecord(subject);
    if (rec) out.push(rec);
  }
  for (const card of libraryCards(s.syncraft, 'all', 0)) {
    const rec = libraryCardRecord(card);
    if (rec) out.push(rec);
  }
  return out;
}

export function summarizeRecords(records) {
  const listOf = Array.isArray(records) ? records.filter(Boolean) : [];
  const byType = {};
  for (const type of RECORD_TYPES) byType[type] = 0;
  let done = 0;
  for (const r of listOf) {
    if (Object.prototype.hasOwnProperty.call(byType, r.type)) byType[r.type] += 1;
    if (r.done) done += 1;
  }
  return { total: listOf.length, done, open: listOf.length - done, byType };
}

// Records page filter: kind, open/done state and a text query.
export function filterRecords(records, opts = {}) {
  const type = RECORD_TYPES.includes(opts.type) ? opts.type : 'all';
  const state = ['open', 'done'].includes(opts.status) ? opts.status : 'all';
  const q = String(opts.query || '').trim().toLowerCase();
  return (Array.isArray(records) ? records : []).filter((r) => {
    if (!r) return false;
    if (type !== 'all' && r.type !== type) return false;
    if (state === 'done' && !r.done) return false;
    if (state === 'open' && r.done) return false;
    if (!q) return true;
    const metaText = Object.values(r.meta && typeof r.meta === 'object' ? r.meta : {})
      .filter((v) => typeof v === 'string' || typeof v === 'number').join(' ');
    const hay = [r.title, r.body, RECORD_TYPE_LABELS[r.type] || '', r.date, r.subject, list(r.tags).join(' '), r.home ? r.home.label : '', metaText].join(' ').toLowerCase();
    return hay.includes(q);
  });
}

// Apply the shared edit sheet fields to the real saved item.
export function updateRecord(state, type, id, patch = {}) {
  if (!state || typeof state !== 'object' || !RECORD_TYPES.includes(type)) return false;
  const rid = String(id || '');
  if (!rid) return false;
  const has = (key) => Object.prototype.hasOwnProperty.call(patch, key);
  const title = typeof patch.title === 'string' ? patch.title.trim().slice(0, 160) : '';
  if (has('title') && !title) return false;
  const when = dateOnly(patch.date);
  if (has('date') && patch.date && !when) return false;
  const done = has('done') ? patch.done === true : null;

  if (type === 'task') {
    const task = list(state.tasks).find((t) => t && t.id === rid);
    if (!task) return false;
    if (title) task.title = title;
    if (when) {
      task.due = when;
      if (task.start && task.start > when) task.start = '';
    }
    if (done !== null) {
      const was = Boolean(task.done);
      task.done = done;
      task.doneAt = done ? (was && task.doneAt ? task.doneAt : new Date().toISOString()) : null;
      for (const room of list(state.rooms)) {
        for (const b of list(room && room.board)) if (b && b.kind === 'todo' && b.taskId === task.id) b.done = done;
      }
    }
    return true;
  }
  if (type === 'note') {
    const note = list(state.notes).find((n) => n && n.id === rid);
    if (!note) return false;
    if (title) note.title = title;
    if (when) note.updatedAt = new Date(`${when}T12:00:00`).toISOString();
    return true;
  }
  if (type === 'event') {
    const events = state.planner && Array.isArray(state.planner.events) ? state.planner.events : list(state.events);
    const ev = events.find((e) => e && e.id === rid);
    if (!ev) return false;
    if (title) ev.title = title;
    if (when) {
      ev.date = when;
      if (ev.endDate && ev.endDate < when) ev.endDate = when;
    }
    return true;
  }
  if (type === 'tracker') return false;
  if (type === 'gym') {
    const patchGym = {};
    if (title) patchGym.title = title;
    if (when) patchGym.date = when;
    const next = updateGymSession(state.gym, rid, patchGym);
    if (!next) return false;
    state.gym = next;
    return true;
  }
  if (type === 'idea') {
    const idea = list(state.ideas).find((i) => i && i.id === rid);
    if (!idea) return false;
    if (title) idea.text = title;
    if (when) {
      idea.date = when;
      idea.day = when;
    }
    return true;
  }
  if (type === 'needed') {
    const [catId, ...rest] = rid.split(':');
    const itemId = rest.join(':');
    const cat = state.needed && list(state.needed.categories).find((c) => c && c.id === catId);
    const item = cat && list(cat.items).find((i) => i && i.id === itemId);
    if (!item) return false;
    if (title) item.text = title;
    if (done !== null) item.done = done;
    return true;
  }
  if (type === 'card') {
    const [deckId, ...rest] = rid.split(':');
    const cardId = rest.join(':');
    const deck = list(state.decks).find((d) => d && d.id === deckId);
    const card = deck && list(deck.cards).find((c) => c && c.id === cardId);
    if (!card) return false;
    if (title) card.front = title;
    return true;
  }
  if (type === 'video') {
    const video = list(state.videos).find((v) => v && v.id === rid);
    if (!video) return false;
    if (title) video.title = title;
    return true;
  }
  if (type === 'module') {
    const mod = list(state.modules).find((m) => m && m.id === rid);
    if (!mod) return false;
    if (title) mod.name = title;
    return true;
  }
  if (type === 'goal') {
    const goal = state.life && list(state.life.goals).find((g) => g && g.id === rid);
    if (!goal) return false;
    if (title) goal.title = title;
    if (when) goal.due = when;
    if (done !== null) {
      for (const m of list(goal.milestones)) if (m && typeof m === 'object') m.done = done;
    }
    return true;
  }
  if (type === 'deadline') {
    const deadline = state.workday && list(state.workday.deadlines).find((d) => d && d.id === rid);
    if (!deadline) return false;
    if (title) deadline.title = title;
    if (when) deadline.date = when;
    if (done !== null) deadline.done = done;
    return true;
  }
  if (type === 'book') {
    const book = state.lifestyle && list(state.lifestyle.books).find((b) => b && b.id === rid);
    if (!book) return false;
    if (title) book.title = title;
    if (done !== null) book.status = done ? 'finished' : 'toread';
    return true;
  }
  if (type === 'bucket') {
    const item = state.lifestyle && list(state.lifestyle.bucket).find((b) => b && b.id === rid);
    if (!item) return false;
    if (title) item.text = title;
    if (done !== null) item.done = done;
    return true;
  }
  if (type === 'bill') {
    const bill = state.lifestyle && list(state.lifestyle.bills).find((b) => b && b.id === rid);
    if (!bill) return false;
    if (title) bill.name = title;
    if (done !== null) bill.paid = done;
    return true;
  }
  if (type === 'grocery') {
    const item = state.lifestyle && list(state.lifestyle.grocery).find((g) => g && g.id === rid);
    if (!item) return false;
    if (title) item.text = title;
    if (done !== null) item.done = done;
    return true;
  }
  if (type === 'project') {
    const project = state.workday && list(state.workday.projects).find((p) => p && p.id === rid);
    if (!project) return false;
    if (title) project.name = title;
    if (when) project.due = when;
    if (done !== null) {
      if (done) project.status = 'Done';
      else if (project.status === 'Done') project.status = 'In progress';
    }
    return true;
  }
  if (type === 'meeting') {
    const meeting = state.workday && list(state.workday.meetings).find((m) => m && m.id === rid);
    if (!meeting) return false;
    if (title) meeting.topic = title;
    if (when) meeting.date = when;
    return true;
  }
  if (type === 'habit') {
    const habit = state.health && list(state.health.habits).find((h) => h && h.id === rid);
    if (!habit) return false;
    if (title) habit.name = title;
    return true;
  }
  if (type === 'subject') {
    const subject = list(state.subjects).find((s) => s && s.id === rid);
    if (!subject) return false;
    if (title) subject.name = title;
    return true;
  }
  if (type === 'libcard') {
    const patchLib = {};
    if (title) patchLib.title = title;
    if (when) patchLib.createdAt = new Date(`${when}T12:00:00`).toISOString();
    const next = updateLibraryCard(state.syncraft, rid, patchLib);
    if (!next) return false;
    state.syncraft = next;
    return true;
  }
  return false;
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

// Which records support the shared done checkbox.
export function bulkDoneEligible(record) {
  return Boolean(record && (RECORD_EDIT_FIELDS[record.type] || {}).done);
}

// Keep only keys that still exist as records, with no duplicates.
export function normalizeRecordSelection(keys, records) {
  const existing = new Set((Array.isArray(records) ? records : []).filter(Boolean).map((r) => r.key));
  const out = [];
  for (const raw of Array.isArray(keys) ? keys : []) {
    const key = String(raw || '');
    if (existing.has(key) && !out.includes(key)) out.push(key);
  }
  return out;
}

// Mark several records done or open in one pass. Returns how many changed.
export function bulkSetRecordsDone(state, records, done) {
  let changed = 0;
  const want = Boolean(done);
  const live = new Map(stateRecords(state).map((r) => [r.key, r]));
  for (const rec of Array.isArray(records) ? records : []) {
    if (!rec) continue;
    const cur = live.get(rec.key) || rec;
    if (!bulkDoneEligible(cur) || Boolean(cur.done) === want) continue;
    if (updateRecord(state, cur.type, cur.id, { done: want })) {
      changed += 1;
      cur.done = want;
    }
  }
  return changed;
}

// Delete one record from its real home in state. Returns true when removed.
export function deleteRecord(state, type, id) {
  if (!state || typeof state !== 'object' || !RECORD_TYPES.includes(type)) return false;
  const rid = String(id || '');
  if (!rid) return false;
  const removeById = (arr) => {
    if (!Array.isArray(arr)) return false;
    const at = arr.findIndex((item) => item && item.id === rid);
    if (at < 0) return false;
    arr.splice(at, 1);
    return true;
  };
  if (type === 'task') {
    if (!removeById(list(state.tasks))) return false;
    for (const room of list(state.rooms)) {
      if (room && Array.isArray(room.board)) {
        room.board = room.board.filter((b) => !(b && b.kind === 'todo' && b.taskId === rid));
      }
    }
    for (const idea of list(state.ideas)) if (idea && idea.taskId === rid) idea.taskId = null;
    return true;
  }
  if (type === 'note') {
    if (!removeById(list(state.notes))) return false;
    for (const idea of list(state.ideas)) if (idea && idea.noteId === rid) idea.noteId = null;
    return true;
  }
  if (type === 'event') {
    const events = state.planner && Array.isArray(state.planner.events) ? state.planner.events : list(state.events);
    return removeById(events);
  }
  if (type === 'tracker') {
    const match = /^(sleep|water|mood|meals)-(\d{4}-\d{2}-\d{2})$/.exec(rid);
    if (!match) return false;
    const ht = state.healthTrackers;
    if (!ht || typeof ht !== 'object') return false;
    const kind = match[1];
    const date = match[2];
    if (kind === 'water') {
      if (ht.water && ht.water.log && Object.prototype.hasOwnProperty.call(ht.water.log, date)) {
        delete ht.water.log[date];
        return true;
      }
      return false;
    }
    if (ht[kind] && typeof ht[kind] === 'object' && Object.prototype.hasOwnProperty.call(ht[kind], date)) {
      delete ht[kind][date];
      return true;
    }
    return false;
  }
  if (type === 'gym') {
    const next = deleteGymSession(state.gym, rid);
    if (!next) return false;
    state.gym = next;
    return true;
  }
  if (type === 'idea') {
    if (!removeById(list(state.ideas))) return false;
    for (const room of list(state.rooms)) {
      if (room && Array.isArray(room.board)) room.board = room.board.filter((b) => !(b && b.ideaId === rid));
    }
    return true;
  }
  if (type === 'needed') {
    const [catId, ...rest] = rid.split(':');
    const itemId = rest.join(':');
    const cat = state.needed && list(state.needed.categories).find((c) => c && c.id === catId);
    const items = cat && list(cat.items);
    const at = items ? items.findIndex((item) => item && item.id === itemId) : -1;
    if (at < 0) return false;
    items.splice(at, 1);
    return true;
  }
  if (type === 'card') {
    const [deckId, ...rest] = rid.split(':');
    const cardId = rest.join(':');
    const deck = list(state.decks).find((d) => d && d.id === deckId);
    const cards = deck && list(deck.cards);
    const at = cards ? cards.findIndex((card) => card && card.id === cardId) : -1;
    if (at < 0) return false;
    cards.splice(at, 1);
    return true;
  }
  if (type === 'video') return removeById(list(state.videos));
  if (type === 'module') return removeById(list(state.modules));
  if (type === 'goal') return removeById(state.life && list(state.life.goals));
  if (type === 'deadline') return removeById(state.workday && list(state.workday.deadlines));
  if (type === 'book') return removeById(state.lifestyle && list(state.lifestyle.books));
  if (type === 'bucket') return removeById(state.lifestyle && list(state.lifestyle.bucket));
  if (type === 'bill') return removeById(state.lifestyle && list(state.lifestyle.bills));
  if (type === 'grocery') return removeById(state.lifestyle && list(state.lifestyle.grocery));
  if (type === 'project') return removeById(state.workday && list(state.workday.projects));
  if (type === 'meeting') return removeById(state.workday && list(state.workday.meetings));
  if (type === 'habit') return removeById(state.health && list(state.health.habits));
  if (type === 'subject') return removeById(list(state.subjects));
  if (type === 'libcard') {
    const next = removeLibraryCard(state.syncraft, rid);
    if (!next) return false;
    state.syncraft = next;
    return true;
  }
  return false;
}

export function bulkDeleteRecords(state, records) {
  let changed = 0;
  for (const rec of Array.isArray(records) ? records : []) {
    if (rec && deleteRecord(state, rec.type, rec.id)) changed += 1;
  }
  return changed;
}

/* ---------------------------------------------------- saved Records filters */

export const RECORD_FILTERS_KEY = 'studyplanner.mock.recordsfilters.v1';
export const RECORD_FILTER_LIMIT = 8;

export function normalizeRecordFilters(raw) {
  const src = Array.isArray(raw) ? { views: raw } : raw && typeof raw === 'object' ? raw : {};
  const views = [];
  const seenIds = new Set();
  const seenNames = new Set();
  for (const item of Array.isArray(src.views) ? src.views : []) {
    if (!item || typeof item !== 'object') continue;
    const name = String(item.name || '').trim().slice(0, 40);
    if (!name) continue;
    const nameKey = name.toLowerCase();
    if (seenNames.has(nameKey)) continue;
    let id = String(item.id || name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || `filter-${views.length + 1}`;
    while (seenIds.has(id)) id = `${id}-${views.length + 1}`;
    const type = RECORD_TYPES.includes(item.type) ? item.type : 'all';
    const status = ['open', 'done'].includes(item.status) ? item.status : 'all';
    const query = String(item.query == null ? '' : item.query).trim().slice(0, 80);
    seenNames.add(nameKey);
    seenIds.add(id);
    views.push({ id, name, type, status, query });
    if (views.length >= RECORD_FILTER_LIMIT) break;
  }
  const activeId = typeof src.activeId === 'string' && views.some((view) => view.id === src.activeId) ? src.activeId : '';
  return { views, activeId };
}

export function loadRecordFilters(storage) {
  try {
    const store = storage || globalThis.localStorage;
    const raw = store ? JSON.parse(store.getItem(RECORD_FILTERS_KEY) || '{}') : {};
    return normalizeRecordFilters(raw);
  } catch (err) {
    return normalizeRecordFilters({});
  }
}

export function saveRecordFilters(raw, storage) {
  const state = normalizeRecordFilters(raw);
  try {
    const store = storage || globalThis.localStorage;
    if (store) store.setItem(RECORD_FILTERS_KEY, JSON.stringify(state));
  } catch (err) {
    // Keep the filters in memory if storage is blocked.
  }
  return state;
}

// Save a filter by name: an existing name is replaced, keeping its id.
export function upsertRecordFilter(filters, filter) {
  const list = normalizeRecordFilters({ views: filters }).views;
  const cleanFilter = normalizeRecordFilters({ views: [filter] }).views[0];
  if (!cleanFilter) return list;
  const at = list.findIndex((item) => item.name.toLowerCase() === cleanFilter.name.toLowerCase());
  if (at >= 0) {
    cleanFilter.id = list[at].id;
    list[at] = cleanFilter;
    return list;
  }
  if (list.length >= RECORD_FILTER_LIMIT) return list;
  list.push(cleanFilter);
  return list;
}

export function removeRecordFilter(filters, id) {
  return normalizeRecordFilters({ views: filters }).views.filter((item) => item.id !== id);
}

// Shift-range selection: every record key between two shown rows, in list order.
export function recordRangeKeys(records, fromKey, toKey) {
  const listOf = Array.isArray(records) ? records.filter(Boolean) : [];
  const a = listOf.findIndex((r) => r.key === fromKey);
  const b = listOf.findIndex((r) => r.key === toKey);
  if (b < 0) return [];
  if (a < 0) return [listOf[b].key];
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  return listOf.slice(lo, hi + 1).map((r) => r.key);
}
