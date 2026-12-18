// Registry for every editable content object in the day planner mockup.
// Each entry points at the real record in planner state and describes its
// main storage place, fields and the view that owns it.

import { GOAL_METRICS } from './logic.js?v=20261217zl';

const PRIORITY = ['high', 'medium', 'low'];
const CAL_CATS = ['work', 'lecture', 'test', 'quiz', 'deadline'];
const MOODS = ['great', 'good', 'calm', 'low', 'tired'];
const TRIP_STATUS = ['planning', 'booked', 'done'];
const ASSESS_TYPES = ['assignment', 'quiz', 'test', 'exam', 'project', 'participation'];
const LIFE_AREAS = ['health', 'study', 'personal', 'money', 'people'];

const text = (name, label, opts = {}) => ({ name, label, kind: 'text', ...opts });
const area = (name, label, opts = {}) => ({ name, label, kind: 'textarea', full: true, ...opts });
const num = (name, label, opts = {}) => ({ name, label, kind: 'number', ...opts });
const date = (name, label, opts = {}) => ({ name, label, kind: 'date', ...opts });
const select = (name, label, options, opts = {}) => ({ name, label, kind: 'select', options, ...opts });
const check = (name, label, opts = {}) => ({ name, label, kind: 'checkbox', full: true, ...opts });
const subject = (name = 'subject', label = 'Subject') => ({ name, label, kind: 'subject' });
const tags = (name = 'tags', label = 'Tags (comma separated)') => ({ name, label, kind: 'tags', full: true, max: 6 });

function inArray(list, id) {
  return (Array.isArray(list) ? list : []).find((item) => item && item.id === id) || null;
}

function top(getter) {
  return (state, id) => {
    const obj = inArray(getter(state), id);
    return obj ? { obj } : null;
  };
}

function nested(parents, children, getParentLabel) {
  return (state, id) => {
    for (const parent of parents(state) || []) {
      const obj = inArray(children(parent), id);
      if (obj) return { obj, parent, parentLabel: getParentLabel ? getParentLabel(parent) : '' };
    }
    return null;
  };
}

function isoDate(value) {
  const d = value ? new Date(value) : null;
  if (!d || !Number.isFinite(d.getTime())) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function setIsoDate(obj, key, day) {
  const old = obj[key] ? new Date(obj[key]) : null;
  const time = old && Number.isFinite(old.getTime())
    ? `${String(old.getHours()).padStart(2, '0')}:${String(old.getMinutes()).padStart(2, '0')}`
    : '12:00';
  const next = new Date(`${day}T${time}:00`);
  obj[key] = Number.isFinite(next.getTime()) ? next.toISOString() : obj[key] || '';
}

// Turn one-item-per-line text into checklist items. A leading "[x] " marks
// an item done and "[ ] " marks it open. A trailing "@YYYY-MM-DD" sets the due
// date. Matching text keeps its old done state.
function parseCheckLines(rawLines, previous = []) {
  const prev = Array.isArray(previous) ? previous : [];
  const source = Array.isArray(rawLines) ? rawLines : String(rawLines == null ? '' : rawLines).split(/\r?\n/);
  const out = [];
  const seen = new Set();
  const usedIds = new Set();
  for (const rawLine of source) {
    let line = String(rawLine == null ? '' : rawLine).trim();
    if (!line) continue;
    let marked = null;
    const mark = /^\[(x|X| )\]\s*(.*)$/.exec(line);
    if (mark) {
      marked = mark[1].toLowerCase() === 'x';
      line = mark[2].trim();
    }
    let due = '';
    const dueMatch = /\s+@(\d{4})-(\d{2})-(\d{2})$/.exec(line);
    if (dueMatch) {
      const year = Number(dueMatch[1]);
      const month = Number(dueMatch[2]);
      const day = Number(dueMatch[3]);
      const d = new Date(year, month - 1, day, 12);
      if (d.getFullYear() === year && d.getMonth() === month - 1 && d.getDate() === day) {
        due = `${dueMatch[1]}-${dueMatch[2]}-${dueMatch[3]}`;
        line = line.slice(0, dueMatch.index).trim();
      }
    }
    line = line.slice(0, 240);
    if (!line) continue;
    const key = line.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    const old = prev.find((item) => item && String(item.text || '').trim().toLowerCase() === key);
    let id = old && old.id ? String(old.id) : `item-${out.length + 1}`;
    while (usedIds.has(id)) id = `${id}-${out.length + 1}`;
    usedIds.add(id);
    out.push({ id, text: line, done: marked == null ? Boolean(old && old.done) : marked, due });
    if (out.length >= 60) break;
  }
  return out;
}

export function plainTextFromHtml(html) {
  return String(html || '')
    .replace(/<\/(p|h\d|li|blockquote|pre|div)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function plainTextToHtml(value) {
  const blocks = String(value || '').split(/\n{2,}/).map((part) => part.trim()).filter(Boolean);
  if (!blocks.length) return '<p></p>';
  return blocks.map((part) => `<p>${escapeHtml(part).replace(/\n/g, '<br>')}</p>`).join('');
}

function parseTagList(raw) {
  const out = [];
  const seen = new Set();
  for (const part of String(raw || '').split(',')) {
    const tag = part.trim().slice(0, 24);
    const key = tag.toLowerCase();
    if (!tag || seen.has(key)) continue;
    seen.add(key);
    out.push(tag);
    if (out.length >= 6) break;
  }
  return out;
}

const n = (f, l, o = {}) => num(f, l, o);
const d = (f, l, o = {}) => date(f, l, o);

// Every definition locates its object in planner state, lists editable fields
// and names its main storage place and owning view.
export const OBJECT_DEFS = {
  note: {
    label: 'Note', nameKey: 'title', path: 'state.notes', place: 'Notes', view: 'Notes',
    find: top((s) => s.notes),
    target: (hit) => ({ view: 'notes', ui: { noteId: hit.obj.id, noteTag: '__all', noteQuery: '' }, selector: '#note-editor' }),
    fields: [
      text('title', 'Title', { required: true, full: true }),
      subject(),
      tags(),
      { name: 'body', label: 'Note text', kind: 'html', full: true },
    ],
  },
  idea: {
    label: 'Thought', nameKey: 'text', path: 'state.ideas', place: 'Thought inbox · Dashboard', view: 'Dashboard',
    find: top((s) => s.ideas),
    target: () => ({ view: 'today', ui: {}, selector: '.dash-widget[data-widget="ideas"]' }),
    fields: [
      area('text', 'Thought', { required: true }),
      subject(),
      text('where', 'Where'),
      text('how', 'How'),
      text('why', 'Why', { full: true }),
      text('next', 'Next step', { full: true }),
      d('date', 'Day on the calendar'),
    ],
  },
  'idea-check': {
    label: 'Checklist item', nameKey: 'text', path: 'state.ideas[].checklist', place: 'Thought inbox · Dashboard', view: 'Dashboard',
    find: nested((s) => s.ideas, (idea) => idea.checklist, (idea) => idea.text),
    target: () => ({ view: 'today', ui: {}, selector: '.dash-widget[data-widget="ideas"]' }),
    fields: [
      area('text', 'Checklist item', { required: true }),
      check('done', 'Done'),
    ],
  },
  flashcard: {
    label: 'Flashcard', nameKey: 'front', path: 'state.decks[].cards', place: 'Flashcards', view: 'Flashcards',
    find: nested((s) => s.decks, (deck) => deck.cards, (deck) => deck.name),
    target: (hit) => ({ view: 'flashcards', ui: { deckId: hit.parent && hit.parent.id, deckTag: '__all' }, selector: '.fc-list' }),
    fields: [
      area('front', 'Front (question)', { required: true }),
      area('back', 'Back (answer)', { required: true }),
      tags(),
    ],
  },
  deck: {
    label: 'Deck', nameKey: 'name', path: 'state.decks', place: 'Flashcards', view: 'Flashcards',
    find: top((s) => s.decks),
    target: (hit) => ({ view: 'flashcards', ui: { deckId: hit.obj.id, deckTag: '__all' }, selector: '.page-head' }),
    fields: [
      text('name', 'Deck name', { required: true, full: true }),
      subject(),
      tags(),
    ],
  },
  subject: {
    label: 'Subject', nameKey: 'name', path: 'state.subjects', place: 'Tasks · Subjects', view: 'Tasks',
    find: top((s) => s.subjects),
    target: () => ({ view: 'tasks', ui: { taskFilter: 'all', taskSubject: 'all' }, selector: '#view' }),
    fields: [
      text('name', 'Subject name', { required: true }),
      text('code', 'Code'),
    ],
  },
  goal: {
    label: 'Study goal', nameKey: 'label', path: 'state.goals', place: 'Progress · Study goals', view: 'Progress',
    find: top((s) => s.goals),
    target: () => ({ view: 'progress', ui: {}, selector: '#view' }),
    fields: [
      text('label', 'Goal label', { required: true, full: true }),
      select('metric', 'Measure', Object.entries(GOAL_METRICS).map(([value, meta]) => ({ value, label: meta.label }))),
      n('target', 'Target', { min: 1, max: 100000, required: true }),
    ],
  },
  module: {
    label: 'Module', nameKey: 'name', path: 'state.modules', place: 'Grade calculator', view: 'Grade calculator',
    find: top((s) => s.modules),
    target: () => ({ view: 'grades', ui: {}, selector: '#view' }),
    fields: [
      text('name', 'Module name', { required: true }),
      text('code', 'Code'),
      n('credits', 'Credits', { min: 0, max: 120 }),
    ],
  },
  assessment: {
    label: 'Assessment', nameKey: 'name', path: 'state.modules[].assessments', place: 'Grade calculator', view: 'Grade calculator',
    find: nested((s) => s.modules, (mod) => mod.assessments, (mod) => mod.name),
    target: () => ({ view: 'grades', ui: {}, selector: '#view' }),
    fields: [
      text('name', 'Assessment name', { required: true, full: true }),
      select('type', 'Type', ASSESS_TYPES),
      n('weight', 'Weight percent', { min: 0, max: 100, required: true }),
      n('mark', 'Mark out of 100', { min: 0, max: 100, step: 0.5, empty: null }),
    ],
  },
  video: {
    label: 'Video', nameKey: 'title', path: 'state.videos', place: 'Video learning', view: 'Video learning',
    find: top((s) => s.videos),
    target: () => ({ view: 'videos', ui: { videoPlaylist: 'All', videoQuery: '' }, selector: '#video-results' }),
    fields: [
      text('title', 'Video title', { required: true, full: true }),
      text('channel', 'Channel'),
      subject(),
      text('playlist', 'Playlist'),
      n('minutes', 'Minutes', { min: 0, max: 600 }),
      n('progress', 'Progress (0 to 1)', { min: 0, max: 1, step: 0.05 }),
      check('watched', 'Watched'),
      text('url', 'Video link', { full: true }),
    ],
  },
  bookmark: {
    label: 'Bookmark', nameKey: 'label', path: 'state.videos[].bookmarks', place: 'Video learning', view: 'Video learning',
    find: nested((s) => s.videos, (v) => v.bookmarks, (v) => v.title),
    target: () => ({ view: 'videos', ui: { videoPlaylist: 'All', videoQuery: '' }, selector: '#video-results' }),
    fields: [
      text('time', 'Time stamp', { required: true }),
      text('label', 'Bookmark label', { required: true, full: true }),
    ],
  },
  'focus-session': {
    label: 'Focus session', nameKey: 'subject', path: 'state.sessions', place: 'Progress · Focus sessions', view: 'Progress',
    find: top((s) => s.sessions),
    target: () => ({ view: 'progress', ui: {}, selector: '#view' }),
    titleOf: (obj, state) => `${obj.minutes || 0} min ${(state.subjects || []).find((s) => s.id === obj.subject)?.name || 'Focus'}`,
    fields: [
      subject(),
      n('minutes', 'Minutes', { min: 1, max: 600, required: true }),
      { name: 'at', label: 'Date', kind: 'date', required: true, get: (o) => isoDate(o.at), set: (o, v) => setIsoDate(o, 'at', v) },
    ],
  },
  room: {
    label: 'Shared room', nameKey: 'name', path: 'state.rooms', place: 'Shared rooms', view: 'Shared rooms',
    find: top((s) => s.rooms),
    target: (hit) => ({ view: 'rooms', ui: { roomId: hit.obj.id, roomTab: 'chat' }, selector: '#view' }),
    fields: [
      text('name', 'Room name', { required: true, full: true }),
      subject(),
      area('desc', 'Description'),
      check('isPublic', 'Public room'),
    ],
  },
  'room-event': {
    label: 'Room event', nameKey: 'title', path: 'state.rooms[].events', place: 'Shared rooms · Calendar', view: 'Shared rooms',
    find: nested((s) => s.rooms, (r) => r.events, (r) => r.name),
    target: (hit) => ({ view: 'rooms', ui: { roomId: hit.parent && hit.parent.id, roomTab: 'calendar' }, selector: '#view' }),
    fields: [
      text('title', 'Event title', { required: true, full: true }),
      d('date', 'Date', { required: true }),
      text('by', 'Added by'),
    ],
  },
  'room-msg': {
    label: 'Chat message', nameKey: 'text', path: 'state.rooms[].chat', place: 'Shared rooms · Chat', view: 'Shared rooms',
    find: nested((s) => s.rooms, (r) => r.chat, (r) => r.name),
    target: (hit) => ({ view: 'rooms', ui: { roomId: hit.parent && hit.parent.id, roomTab: 'chat' }, selector: '#room-chat-scroll' }),
    fields: [area('text', 'Message', { required: true })],
  },
  'room-doc': {
    label: 'Room doc', nameKey: 'title', path: 'state.rooms[].docs', place: 'Shared rooms · Docs', view: 'Shared rooms',
    find: nested((s) => s.rooms, (r) => r.docs, (r) => r.name),
    target: (hit) => ({ view: 'rooms', ui: { roomId: hit.parent && hit.parent.id, roomTab: 'docs', docId: hit.obj.id }, selector: '#view' }),
    fields: [
      text('title', 'Doc title', { required: true, full: true }),
      area('body', 'Doc text', { required: true }),
      text('author', 'Author'),
    ],
  },
  'room-sticky': {
    label: 'Whiteboard note', nameKey: 'text', path: 'state.rooms[].board', place: 'Shared rooms · Whiteboard', view: 'Shared rooms',
    find: nested((s) => s.rooms, (r) => r.board, (r) => r.name),
    target: (hit) => ({ view: 'rooms', ui: { roomId: hit.parent && hit.parent.id, roomTab: 'board' }, selector: '#wb-board' }),
    fields: (state, info) => {
      const list = [
        area('text', 'Note text', { required: true }),
        text('author', 'Author'),
      ];
      if (info.obj && info.obj.kind === 'todo') list.splice(1, 0, check('done', 'Done'));
      return list;
    },
  },
  'prod-todo': {
    label: 'To-do', nameKey: 'text', path: 'state.productivity.toDo', place: 'Productivity · To-do list', view: 'Productivity',
    find: top((s) => s.productivity && s.productivity.toDo),
    target: () => ({ view: 'productivity', ui: {}, selector: '#view' }),
    fields: [
      text('text', 'To-do', { required: true, full: true }),
      check('done', 'Done'),
    ],
  },
  'prod-routine': {
    label: 'Routine item', nameKey: 'text', path: 'state.productivity.routines', place: 'Productivity · Routines', view: 'Productivity',
    find: (state, id) => {
      const routines = (state.productivity && state.productivity.routines) || {};
      for (const period of Object.keys(routines)) {
        const obj = inArray(routines[period], id);
        if (obj) return { obj, parentLabel: period };
      }
      return null;
    },
    target: () => ({ view: 'productivity', ui: {}, selector: '#view' }),
    fields: [
      text('text', 'Routine step', { required: true, full: true }),
      check('done', 'Done'),
    ],
  },
  habit: {
    label: 'Habit', nameKey: 'name', path: 'state.health.habits', place: 'Habit tracker', view: 'Habit tracker',
    find: top((s) => s.health && s.health.habits),
    target: () => ({ view: 'habits', ui: {}, selector: '#view' }),
    fields: [
      text('name', 'Habit name', { required: true, full: true }),
      text('category', 'Category'),
      text('target', 'Target'),
    ],
  },
  measurement: {
    label: 'Measurement', nameKey: 'label', path: 'state.health.measurements', place: 'Health & fitness · Measurements', view: 'Health & fitness',
    find: top((s) => s.health && s.health.measurements),
    target: () => ({ view: 'health', ui: {}, selector: '#view' }),
    fields: [
      text('label', 'Label', { required: true }),
      text('weight', 'Weight'),
      text('chest', 'Chest'),
      text('waist', 'Waist'),
      text('hip', 'Hip'),
      text('thigh', 'Thigh'),
    ],
  },
  workout: {
    label: 'Workout', nameKey: 'label', path: 'state.health.workouts', place: 'Health & fitness · Workouts', view: 'Health & fitness',
    find: top((s) => s.health && s.health.workouts),
    target: () => ({ view: 'health', ui: {}, selector: '#view' }),
    fields: [
      text('label', 'Day', { required: true }),
      text('plan', 'Plan', { required: true, full: true }),
      check('done', 'Done'),
    ],
  },
  vitamin: {
    label: 'Vitamin', nameKey: 'name', path: 'state.health.vitamins', place: 'Health & fitness · Vitamins', view: 'Health & fitness',
    find: top((s) => s.health && s.health.vitamins),
    target: () => ({ view: 'health', ui: {}, selector: '#view' }),
    fields: [
      text('name', 'Vitamin name', { required: true, full: true }),
      check('done', 'Taken'),
    ],
  },
  run: {
    label: 'Run', nameKey: 'note', path: 'state.health.runs', place: 'Health & fitness · Runs', view: 'Health & fitness',
    find: top((s) => s.health && s.health.runs),
    target: () => ({ view: 'health', ui: {}, selector: '#view' }),
    titleOf: (obj) => obj.note || `${obj.km || 0} km run`,
    fields: [
      d('date', 'Date', { required: true }),
      text('km', 'Distance (km)'),
      text('minutes', 'Minutes'),
      area('note', 'Note'),
    ],
  },
  'health-journey': {
    label: 'Health journey', nameKey: 'win', path: 'state.health.journey', place: 'Health & fitness · Journey', view: 'Health & fitness',
    find: (state) => (state.health && state.health.journey ? { obj: state.health.journey } : null),
    titleOf: () => 'Health journey',
    target: () => ({ view: 'health', ui: {}, selector: '#view' }),
    fields: [
      area('monthlyGoal', 'Monthly goal'),
      area('wentWell', 'Went well'),
      area('changeNext', 'Change next'),
      area('win', 'Win'),
    ],
  },
  'life-goal': {
    label: 'Life goal', nameKey: 'title', path: 'state.life.goals', place: 'Life planner · Goals', view: 'Life planner',
    find: top((s) => s.life && s.life.goals),
    target: () => ({ view: 'life', ui: { lifeTab: 'goals' }, selector: '#view' }),
    fields: [
      text('title', 'Goal title', { required: true, full: true }),
      select('area', 'Area', LIFE_AREAS),
      text('target', 'Target'),
      text('period', 'Period'),
      select('priority', 'Priority', PRIORITY),
      d('start', 'Start date'),
      d('due', 'Target date'),
      area('motivation', 'Motivation'),
      area('notes', 'Notes'),
    ],
  },
  'life-milestone': {
    label: 'Milestone', nameKey: 'text', path: 'state.life.goals[].milestones', place: 'Life planner · Goals', view: 'Life planner',
    find: nested((s) => s.life && s.life.goals, (goal) => goal.milestones, (goal) => goal.title),
    target: () => ({ view: 'life', ui: { lifeTab: 'goals' }, selector: '#view' }),
    fields: [
      area('text', 'Milestone', { required: true }),
      d('due', 'Due date'),
      check('done', 'Done'),
    ],
  },
  'life-step': {
    label: 'Action step', nameKey: 'text', path: 'state.life.goals[].steps', place: 'Life planner · Goals', view: 'Life planner',
    find: nested((s) => s.life && s.life.goals, (goal) => goal.steps, (goal) => goal.title),
    target: () => ({ view: 'life', ui: { lifeTab: 'goals' }, selector: '#view' }),
    fields: [
      area('text', 'Action step', { required: true }),
      d('due', 'Due date'),
      select('status', 'Status', ['todo', 'doing', 'done']),
    ],
  },
  'life-support': {
    label: 'Support habit', nameKey: 'text', path: 'state.life.goals[].support', place: 'Life planner · Goals', view: 'Life planner',
    find: nested((s) => s.life && s.life.goals, (goal) => goal.support, (goal) => goal.title),
    target: () => ({ view: 'life', ui: { lifeTab: 'goals' }, selector: '#view' }),
    fields: [
      area('text', 'Support habit', { required: true }),
      check('done', 'Done'),
    ],
  },
  'life-vision': {
    label: 'Vision item', nameKey: 'title', path: 'state.life.visions', place: 'Life planner · Vision', view: 'Life planner',
    find: top((s) => s.life && s.life.visions),
    target: () => ({ view: 'life', ui: { lifeTab: 'vision' }, selector: '#view' }),
    fields: [
      text('title', 'Title', { required: true, full: true }),
      select('area', 'Area', LIFE_AREAS),
      text('year', 'Year'),
      select('priority', 'Priority', PRIORITY),
      text('theme', 'Theme'),
      area('caption', 'Caption'),
      area('note', 'Note'),
    ],
  },
  'life-journal': {
    label: 'Journal entry', nameKey: 'title', path: 'state.life.journal', place: 'Life planner · Journal', view: 'Life planner',
    find: top((s) => s.life && s.life.journal),
    target: () => ({ view: 'life', ui: { lifeTab: 'journal' }, selector: '#view' }),
    fields: [
      text('title', 'Title', { required: true, full: true }),
      d('date', 'Date', { required: true }),
      select('mood', 'Mood', MOODS),
      area('body', 'Entry', { required: true }),
    ],
  },
  'life-trip': {
    label: 'Trip', nameKey: 'place', path: 'state.life.trips', place: 'Life planner · Travel', view: 'Life planner',
    find: top((s) => s.life && s.life.trips),
    target: () => ({ view: 'life', ui: { lifeTab: 'trips' }, selector: '#view' }),
    fields: [
      text('place', 'Place', { required: true, full: true }),
      d('start', 'Start date', { required: true }),
      d('end', 'End date', { required: true }),
      select('status', 'Status', TRIP_STATUS),
      area('note', 'Note'),
    ],
  },
  'life-skill': {
    label: 'Learning skill', nameKey: 'title', path: 'state.life.learning', place: 'Life planner · Learning', view: 'Life planner',
    find: top((s) => s.life && s.life.learning),
    target: () => ({ view: 'life', ui: { lifeTab: 'learning' }, selector: '#view' }),
    fields: [text('title', 'Skill title', { required: true, full: true })],
  },
  'life-skill-item': {
    label: 'Learning step', nameKey: 'text', path: 'state.life.learning[].items', place: 'Life planner · Learning', view: 'Life planner',
    find: nested((s) => s.life && s.life.learning, (skill) => skill.items, (skill) => skill.title),
    target: () => ({ view: 'life', ui: { lifeTab: 'learning' }, selector: '#view' }),
    fields: [
      area('text', 'Step', { required: true }),
      check('done', 'Done'),
    ],
  },
  'life-expense': {
    label: 'Expense', nameKey: 'label', path: 'state.life.finance.expenses', place: 'Life planner · Finances', view: 'Life planner',
    find: top((s) => s.life && s.life.finance && s.life.finance.expenses),
    target: () => ({ view: 'life', ui: { lifeTab: 'finance' }, selector: '#view' }),
    fields: [
      text('label', 'Expense', { required: true, full: true }),
      text('category', 'Category'),
      n('amount', 'Amount', { min: 0, max: 100000, step: 0.01, required: true }),
    ],
  },
  project: {
    label: 'Project', nameKey: 'title', path: 'state.projects', place: 'Task tracker · Projects', view: 'Task tracker',
    find: top((s) => s.projects),
    target: () => ({ view: 'track', ui: { trackTab: 'overview' }, selector: '#view' }),
    fields: [
      text('title', 'Project title', { required: true, full: true }),
      subject(),
      d('start', 'Start date'),
      d('end', 'End date'),
    ],
  },
  phase: {
    label: 'Project phase', nameKey: 'title', path: 'state.projects[].phases', place: 'Task tracker · Projects', view: 'Task tracker',
    find: nested((s) => s.projects, (project) => project.phases, (project) => project.title),
    target: () => ({ view: 'track', ui: { trackTab: 'timeline' }, selector: '#view' }),
    fields: [
      text('title', 'Phase title', { required: true, full: true }),
      d('start', 'Start date'),
      d('end', 'End date'),
      n('progress', 'Progress percent', { min: 0, max: 100 }),
    ],
  },
  shelf: {
    label: 'Library shelf', nameKey: 'name', path: 'state.syncraft.binders', place: 'Syncraft library · Shelves', view: 'Syncraft library',
    find: (state, id) => {
      const lib = state.syncraft && typeof state.syncraft === 'object' ? state.syncraft : {};
      const obj = inArray(lib.binders, id);
      return obj ? { obj } : null;
    },
    target: (hit) => ({ view: 'library', ui: { libLadder: 'workbench', libFilter: 'all' }, selector: `[data-act="obj-open"][data-object="shelf"][data-id="${hit.obj.id}"]` }),
    fields: [
      text('name', 'Shelf name', { required: true, full: true }),
      text('color', 'Colour'),
      area('note', 'Note'),
    ],
  },
  binder: {
    label: 'Library binder', nameKey: 'name', path: 'state.syncraft.notebooks', place: 'Syncraft library · Binders', view: 'Syncraft library',
    find: (state, id) => {
      const lib = state.syncraft && typeof state.syncraft === 'object' ? state.syncraft : {};
      const obj = inArray(lib.notebooks, id);
      if (!obj) return null;
      const shelf = inArray(lib.binders, obj.binderId);
      return { obj, parent: shelf || null, parentLabel: shelf ? shelf.name : 'No shelf' };
    },
    target: (hit) => ({ view: 'library', ui: { libLadder: 'workbench', libFilter: 'all' }, selector: `[data-act="obj-open"][data-object="binder"][data-id="${hit.obj.id}"]` }),
    fields: [
      text('name', 'Binder name', { required: true, full: true }),
      select('binderId', 'Shelf', (state) => [
        { value: '', label: 'No shelf' },
        ...(((state.syncraft && state.syncraft.binders) || []).map((shelf) => ({ value: shelf.id, label: shelf.name }))),
      ]),
      text('color', 'Colour'),
    ],
  },
  folder: {
    label: 'Library folder', nameKey: 'name', path: 'state.syncraft.notebooks[].sections', place: 'Syncraft library · Folders', view: 'Syncraft library',
    find: (state, id) => {
      const lib = state.syncraft && typeof state.syncraft === 'object' ? state.syncraft : {};
      for (const book of lib.notebooks || []) {
        const obj = inArray(book.sections, id);
        if (!obj) continue;
        const shelf = inArray(lib.binders, book.binderId);
        return { obj, parent: book, parentLabel: [shelf && shelf.name, book.name].filter(Boolean).join(' / ') };
      }
      return null;
    },
    target: (hit) => ({ view: 'library', ui: { libLadder: 'workbench', libFilter: 'all' }, selector: `[data-act="obj-open"][data-object="folder"][data-id="${hit.obj.id}"]` }),
    fields: [text('name', 'Folder name', { required: true, full: true })],
  },
  board: {
    label: 'Library board', nameKey: 'name', path: 'state.syncraft.notebooks[].sections[].pages', place: 'Syncraft library · Boards', view: 'Syncraft library',
    find: (state, id) => {
      const lib = state.syncraft && typeof state.syncraft === 'object' ? state.syncraft : {};
      for (const book of lib.notebooks || []) {
        const shelf = inArray(lib.binders, book.binderId);
        for (const section of book.sections || []) {
          const obj = inArray(section.pages, id);
          if (obj) return { obj, parent: section, parentLabel: [shelf && shelf.name, book.name, section.name].filter(Boolean).join(' / ') };
        }
      }
      return null;
    },
    target: (hit) => ({ view: 'library', ui: { libLadder: 'workbench', libFilter: 'all' }, selector: `[data-act="obj-open"][data-object="board"][data-id="${hit.obj.id}"]` }),
    fields: [text('name', 'Board name', { required: true, full: true })],
  },
  card: {
    label: 'Library card', nameKey: 'title', path: 'state.syncraft', place: 'Syncraft library', view: 'Syncraft library',
    find: (state, id) => {
      const lib = state.syncraft && typeof state.syncraft === 'object' ? state.syncraft : {};
      for (const book of lib.notebooks || []) {
        for (const section of book.sections || []) {
          for (const page of section.pages || []) {
            const obj = inArray(page.notes, id);
            if (obj) return { obj, parentLabel: page.name };
          }
        }
      }
      const obj = inArray(lib.inbox && lib.inbox.notes, id);
      return obj ? { obj, parentLabel: 'Inbox' } : null;
    },
    target: (hit) => (hit.obj && hit.obj.class === 'index'
      ? { view: 'library', ui: { libLadder: 'groups', libFilter: 'all' }, selector: `[data-act="obj-open"][data-object="card"][data-id="${hit.obj.id}"]` }
      : { view: 'library', ui: { libLadder: 'workbench', libFilter: 'all' }, selector: '.lib-cards' }),
    fields: (state, hit) => {
      const obj = hit.obj || {};
      const lines = (items) => (Array.isArray(items) ? items : [])
        .filter((item) => item && item.text)
        .map((item) => `${item.done ? '[x] ' : ''}${item.text}${item.due ? ` @${item.due}` : ''}`)
        .join('\n');
      const list = [
        text('title', 'Title', { required: true, full: true }),
        area('info', 'Info'),
      ];
      if (obj.class !== 'index' && (obj.kind === 'list' || obj.list)) {
        list.push({
          name: '_listItems', label: 'Checklist items (one per line, [x] done, @YYYY-MM-DD due)', kind: 'lines', full: true,
          get: (o) => lines(o.list && o.list.items),
          set: (o, value) => {
            o.kind = 'list';
            o.list = { ...(o.list && typeof o.list === 'object' ? o.list : {}), items: parseCheckLines(value, o.list && o.list.items) };
          },
        });
      }
      if (obj.class !== 'index' && Array.isArray(obj.todos) && obj.todos.length) {
        list.push({
          name: '_todos', label: 'To-dos (one per line, [x] done, @YYYY-MM-DD due)', kind: 'lines', full: true,
          get: (o) => lines(o.todos),
          set: (o, value) => { o.todos = parseCheckLines(value, o.todos).map((item) => ({ text: item.text, done: item.done, due: item.due })); },
        });
      }
      list.push({ name: 'createdAt', label: 'Day on the calendar', kind: 'date', get: (o) => isoDate(o.createdAt), set: (o, v) => setIsoDate(o, 'createdAt', v) });
      return list;
    },
  },
};

export function objectTypes() {
  return Object.keys(OBJECT_DEFS);
}

export function objectInfo(state, type, id) {
  const def = OBJECT_DEFS[type];
  if (!def || !state) return null;
  const hit = def.find(state, id);
  if (!hit || !hit.obj) return null;
  const obj = hit.obj;
  const title = def.titleOf
    ? String(def.titleOf(obj, state) || 'Untitled')
    : String((def.nameKey && obj[def.nameKey]) || obj.title || obj.name || obj.label || obj.text || 'Untitled');
  const fields = typeof def.fields === 'function' ? def.fields(state, hit) : (def.fields || []);
  return {
    type,
    id: String(id),
    label: def.label,
    title,
    place: def.place,
    view: def.view,
    path: def.path,
    refId: hit.parent && hit.parent.id ? `${hit.parent.id} · ${id}` : String(id),
    parent: hit.parent || null,
    parentLabel: hit.parentLabel || '',
    obj,
    fields,
    target: def.target ? def.target(hit, state) : null,
  };
}

export function fieldOptions(field, state, info) {
  const raw = typeof field.options === 'function' ? field.options(state, info) : (field.options || []);
  return raw.map((item) => (item && typeof item === 'object'
    ? { value: String(item.value), label: String(item.label ?? item.value) }
    : { value: String(item), label: String(item).charAt(0).toUpperCase() + String(item).slice(1) }));
}

function fieldError(message) {
  return { ok: false, error: message };
}

export function applyObjectField(state, type, id, name, raw) {
  const info = objectInfo(state, type, id);
  if (!info) return fieldError('Item not found.');
  const field = info.fields.find((f) => f.name === name);
  if (!field) return fieldError('Field not found.');
  const obj = info.obj;
  if (field.kind === 'html') {
    const current = field.get ? String(field.get(obj) || '') : String(obj[name] || '');
    const next = String(raw == null ? '' : raw).trim();
    if (next !== current.trim()) {
      obj[name] = next;
      if ('updatedAt' in obj) obj.updatedAt = new Date().toISOString();
    }
    return { ok: true, value: next, info };
  }
  let value;
  if (field.kind === 'checkbox') {
    value = raw === true || raw === '1' || raw === 'on' || raw === 'true';
  } else if (field.kind === 'number') {
    if (raw === '' || raw == null) {
      value = field.empty !== undefined ? field.empty : '';
    } else {
      const parsed = Number(raw);
      if (!Number.isFinite(parsed)) return fieldError(`${field.label} must be a number.`);
      let numVal = parsed;
      if (field.min != null) numVal = Math.max(field.min, numVal);
      if (field.max != null) numVal = Math.min(field.max, numVal);
      value = numVal;
    }
  } else if (field.kind === 'tags') {
    value = parseTagList(raw);
  } else if (field.kind === 'subject') {
    const wanted = String(raw || '');
    value = (state.subjects || []).some((s) => s.id === wanted) ? wanted : '';
  } else if (field.kind === 'select') {
    const allowed = fieldOptions(field, state, info).map((o) => o.value);
    value = allowed.includes(String(raw || '')) ? String(raw || '') : (field.allowEmpty ? '' : (allowed[0] || ''));
  } else if (field.kind === 'date') {
    value = /^\d{4}-\d{2}-\d{2}$/.test(String(raw || '')) ? String(raw) : '';
  } else if (field.kind === 'lines') {
    value = String(raw == null ? '' : raw).split(/\r?\n/).map((line) => line.trim()).filter(Boolean).slice(0, 60);
  } else {
    let str = String(raw == null ? '' : raw).trim();
    if (field.kind === 'text') str = str.replace(/\s+/g, ' ');
    value = str.slice(0, field.max || (field.kind === 'textarea' ? 4000 : 200));
  }
  if (field.required && (value === '' || value == null)) return fieldError(`${field.label} is required.`);
  if (field.set) field.set(obj, value, state, info);
  else obj[name] = value;
  if ('updatedAt' in obj) obj.updatedAt = new Date().toISOString();
  return { ok: true, value, info };
}
