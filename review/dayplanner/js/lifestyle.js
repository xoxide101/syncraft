// Lifestyle pages: yearly goals, yearly review, letter to myself, reading list,
// bucket list, birthdays and dates, self-care checklist, cleaning planner,
// grocery list and bill tracker. Pure data helpers only, so the tests can run
// them alone.

import { addDays, dateKey, uid, weekDates } from './logic.js';

export const LIFE_TABS = ['yearlygoals', 'yearlyreview', 'letter', 'readinglist', 'bucketlist', 'birthdays', 'selfcare', 'cleaning', 'grocery', 'bills'];
export const GOAL_AREAS = [
  { id: 'vision', label: 'Vision' },
  { id: 'health', label: 'Health' },
  { id: 'career', label: 'Career & work' },
  { id: 'money', label: 'Money' },
  { id: 'relationships', label: 'Relationships' },
  { id: 'growth', label: 'Personal growth' },
  { id: 'fun', label: 'Fun & adventure' },
];
export const GOAL_AREA_IDS = GOAL_AREAS.map((a) => a.id);
export const REVIEW_GOALS = [
  { id: 'financial', label: 'Financial goals' },
  { id: 'health', label: 'Health goals' },
  { id: 'personal', label: 'Personal goals' },
  { id: 'career', label: 'Career goals' },
];
export const REVIEW_GOAL_IDS = REVIEW_GOALS.map((g) => g.id);
export const REVIEW_ACCOMPLISHMENTS = 5;
export const REVIEW_FIELDS = ['hardest', 'didWell', 'improve', 'lessons', 'grateful', 'nextYear'];
export const BOOK_STATUSES = [
  { id: 'toread', label: 'To read' },
  { id: 'reading', label: 'Reading' },
  { id: 'finished', label: 'Finished' },
];
export const BOOK_STATUS_IDS = BOOK_STATUSES.map((s) => s.id);
export const BUCKET_CATS = ['Travel', 'Adventure', 'Learning', 'Fun', 'Life'];
export const CLEAN_AREAS = ['Kitchen', 'Bathroom', 'Bedroom', 'Living room', 'Laundry', 'Outdoor', 'Other'];
export const CLEAN_FREQS = ['Daily', 'Weekly', 'Monthly'];

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const YEAR_RE = /^\d{4}$/;

function clean(value, max = 240) {
  return String(value == null ? '' : value).trim().slice(0, max);
}

function longText(value, max = 2000) {
  return String(value == null ? '' : value).slice(0, max);
}

function money(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.round(Math.min(1000000, n) * 100) / 100;
}

function validDate(value) {
  const s = String(value || '');
  return DATE_RE.test(s) ? s : '';
}

export function validYearKey(value) {
  const s = String(value || '').slice(0, 4);
  return YEAR_RE.test(s) ? s : '';
}

function clampInt(n, lo, hi) {
  const v = Math.round(Number(n));
  return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo;
}

/* ------------------------------------------------------------ normalizers */

function normYearlyGoals(raw) {
  const out = {};
  const src = raw && typeof raw === 'object' ? raw : {};
  for (const [year, value] of Object.entries(src)) {
    if (!YEAR_RE.test(year) || !value || typeof value !== 'object') continue;
    const areas = {};
    const rawAreas = value.areas && typeof value.areas === 'object' ? value.areas : {};
    for (const id of GOAL_AREA_IDS) areas[id] = longText(rawAreas[id], 600);
    out[year] = { word: clean(value.word, 60), feel: clean(value.feel, 160), areas };
  }
  return out;
}

function normYearlyReviews(raw) {
  const out = {};
  const src = raw && typeof raw === 'object' ? raw : {};
  for (const [year, value] of Object.entries(src)) {
    if (!YEAR_RE.test(year) || !value || typeof value !== 'object') continue;
    const accomplishments = Array.from({ length: REVIEW_ACCOMPLISHMENTS }, (_, i) => clean(Array.isArray(value.accomplishments) ? value.accomplishments[i] : '', 160));
    const goals = {};
    const rawGoals = value.goals && typeof value.goals === 'object' ? value.goals : {};
    for (const id of REVIEW_GOAL_IDS) goals[id] = clean(rawGoals[id], 160);
    const review = { accomplishments, goals };
    for (const field of REVIEW_FIELDS) review[field] = longText(value[field], 1200);
    out[year] = review;
  }
  return out;
}

function normLetter(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  return { openOn: validDate(src.openOn), body: longText(src.body, 6000) };
}

function normBooks(raw) {
  const out = [];
  for (const item of Array.isArray(raw) ? raw : []) {
    if (!item || typeof item !== 'object') continue;
    const title = clean(item.title, 120);
    if (!title) continue;
    out.push({
      id: clean(item.id, 60) || uid('bk'),
      title,
      author: clean(item.author, 80),
      status: BOOK_STATUS_IDS.includes(item.status) ? item.status : 'toread',
      rating: clampInt(item.rating, 0, 5),
      notes: longText(item.notes, 600),
    });
  }
  return out;
}

function normBucket(raw) {
  const out = [];
  for (const item of Array.isArray(raw) ? raw : []) {
    if (!item || typeof item !== 'object') continue;
    const text = clean(item.text, 160);
    if (!text) continue;
    out.push({
      id: clean(item.id, 60) || uid('bl'),
      text,
      category: BUCKET_CATS.includes(item.category) ? item.category : 'Life',
      done: item.done === true,
    });
  }
  return out;
}

function normDates(raw) {
  const out = [];
  for (const item of Array.isArray(raw) ? raw : []) {
    if (!item || typeof item !== 'object') continue;
    const name = clean(item.name, 80);
    const date = validDate(item.date);
    if (!name || !date) continue;
    out.push({ id: clean(item.id, 60) || uid('dt'), name, date, yearly: item.yearly !== false });
  }
  return out;
}

function normSelfcare(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const items = [];
  const ids = new Set();
  for (const item of Array.isArray(src.items) ? src.items : []) {
    if (!item || typeof item !== 'object') continue;
    const text = clean(item.text, 100);
    if (!text) continue;
    const id = clean(item.id, 60) || uid('sc');
    if (ids.has(id)) continue;
    ids.add(id);
    items.push({ id, text });
  }
  const log = {};
  const rawLog = src.log && typeof src.log === 'object' ? src.log : {};
  for (const [key, value] of Object.entries(rawLog)) {
    if (!DATE_RE.test(key) || !value || typeof value !== 'object') continue;
    const day = {};
    for (const id of ids) if (value[id] === true) day[id] = true;
    if (Object.keys(day).length) log[key] = day;
  }
  return { items, log };
}

function normCleaning(raw) {
  const out = [];
  for (const item of Array.isArray(raw) ? raw : []) {
    if (!item || typeof item !== 'object') continue;
    const task = clean(item.task, 120);
    if (!task) continue;
    out.push({
      id: clean(item.id, 60) || uid('cl'),
      task,
      area: CLEAN_AREAS.includes(item.area) ? item.area : 'Other',
      freq: CLEAN_FREQS.includes(item.freq) ? item.freq : 'Weekly',
      done: item.done === true,
    });
  }
  return out;
}

function normGrocery(raw) {
  const out = [];
  for (const item of Array.isArray(raw) ? raw : []) {
    if (!item || typeof item !== 'object') continue;
    const text = clean(item.text, 100);
    if (!text) continue;
    out.push({ id: clean(item.id, 60) || uid('gr'), text, qty: clean(item.qty, 30), done: item.done === true });
  }
  return out;
}

function normBills(raw) {
  const out = [];
  for (const item of Array.isArray(raw) ? raw : []) {
    if (!item || typeof item !== 'object') continue;
    const name = clean(item.name, 80);
    if (!name) continue;
    out.push({
      id: clean(item.id, 60) || uid('bl'),
      name,
      amount: money(item.amount),
      dueDay: clampInt(item.dueDay, 1, 31),
      paid: item.paid === true,
    });
  }
  return out;
}

export function normalizeLifestyle(raw, base) {
  const fallback = base && typeof base === 'object' ? base : {};
  const src = raw && typeof raw === 'object' ? raw : {};
  const pick = (key) => (src[key] !== undefined ? src[key] : fallback[key]);
  return {
    yearlyGoals: normYearlyGoals(pick('yearlyGoals')),
    yearlyReviews: normYearlyReviews(pick('yearlyReviews')),
    letter: normLetter(pick('letter')),
    books: normBooks(pick('books')),
    bucket: normBucket(pick('bucket')),
    dates: normDates(pick('dates')),
    selfcare: normSelfcare(pick('selfcare')),
    cleaning: normCleaning(pick('cleaning')),
    grocery: normGrocery(pick('grocery')),
    bills: normBills(pick('bills')),
  };
}

/* --------------------------------------------------------------- defaults */

export function defaultLifestyle(todayKey = dateKey()) {
  const t = validDate(todayKey) || dateKey();
  const year = Number(t.slice(0, 4));
  const week = weekDates(t);
  const scItems = [
    { id: 'sc1', text: 'Drink water' },
    { id: 'sc2', text: 'Walk outside' },
    { id: 'sc3', text: 'Screen-free hour' },
    { id: 'sc4', text: 'Call a friend' },
    { id: 'sc5', text: 'Early night' },
  ];
  const scLog = {};
  for (const k of week) {
    if (k > t) continue;
    const day = {};
    for (const item of scItems) {
      if (item.id === 'sc1' || (k === t && (item.id === 'sc2' || item.id === 'sc4'))) day[item.id] = true;
    }
    if (Object.keys(day).length) scLog[k] = day;
  }
  return normalizeLifestyle({
    yearlyGoals: {
      [String(year)]: {
        word: 'Steady',
        feel: 'Calm, focused and in control',
        areas: {
          vision: 'A balanced year with good grades and time for friends.',
          health: 'Sleep 8 hours and walk every day.',
          career: 'Build a portfolio of projects.',
          money: 'Save £500 for the summer trip.',
          relationships: 'Call home every Sunday.',
          growth: 'Read 12 books.',
          fun: 'Take one weekend trip each term.',
        },
      },
    },
    yearlyReviews: {
      [String(year)]: {
        accomplishments: ['Passed all first-year modules', 'Started a steady study routine', 'Made three close friends', 'Ran my first 5K', 'Kept a journal for a term'],
        hardest: 'Balancing part-time work with exam weeks.',
        didWell: 'Planned each week on Sunday.',
        improve: 'Start essays earlier.',
        lessons: 'Small steps every day add up.',
        grateful: 'Family, friends and good teachers.',
        nextYear: 'Protect evenings and sleep more.',
        goals: { financial: 'Save £500', health: 'Run 10K', personal: 'Read 12 books', career: 'Finish a portfolio' },
      },
    },
    letter: {
      openOn: `${year}-12-31`,
      body: 'Dear future me,\n\nI hope you kept going on the days that felt hard. Remember why you started, and be kind to yourself.\n\nWhat are you proud of this year?',
    },
    books: [
      { id: 'bk1', title: 'Atomic Habits', author: 'James Clear', status: 'finished', rating: 5, notes: 'Small habits add up.' },
      { id: 'bk2', title: 'Deep Work', author: 'Cal Newport', status: 'reading', rating: 0, notes: '' },
      { id: 'bk3', title: 'The Midnight Library', author: 'Matt Haig', status: 'toread', rating: 0, notes: '' },
    ],
    bucket: [
      { id: 'bl1', text: 'See the northern lights', category: 'Travel', done: false },
      { id: 'bl2', text: 'Run a half marathon', category: 'Adventure', done: false },
      { id: 'bl3', text: 'Learn to cook five meals', category: 'Learning', done: true },
      { id: 'bl4', text: 'Host a picnic for friends', category: 'Fun', done: false },
    ],
    dates: [
      { id: 'dt1', name: 'Mum’s birthday', date: `${year}-03-14`, yearly: true },
      { id: 'dt2', name: 'Priya’s birthday', date: `${year}-06-02`, yearly: true },
      { id: 'dt3', name: 'Course enrolment', date: addDays(t, 21), yearly: false },
    ],
    selfcare: { items: scItems, log: scLog },
    cleaning: [
      { id: 'cl1', task: 'Wash dishes', area: 'Kitchen', freq: 'Daily', done: false },
      { id: 'cl2', task: 'Wipe counters', area: 'Kitchen', freq: 'Daily', done: true },
      { id: 'cl3', task: 'Clean bathroom', area: 'Bathroom', freq: 'Weekly', done: false },
      { id: 'cl4', task: 'Change bed sheets', area: 'Bedroom', freq: 'Weekly', done: false },
      { id: 'cl5', task: 'Vacuum floors', area: 'Living room', freq: 'Weekly', done: false },
      { id: 'cl6', task: 'Deep clean the fridge', area: 'Kitchen', freq: 'Monthly', done: false },
    ],
    grocery: [
      { id: 'gr1', text: 'Oats', qty: '1 bag', done: false },
      { id: 'gr2', text: 'Bananas', qty: '6', done: false },
      { id: 'gr3', text: 'Milk', qty: '2 L', done: true },
      { id: 'gr4', text: 'Pasta', qty: '2 packs', done: false },
      { id: 'gr5', text: 'Tomatoes', qty: '6', done: false },
    ],
    bills: [
      { id: 'bl1', name: 'Rent', amount: 650, dueDay: 1, paid: true },
      { id: 'bl2', name: 'Phone', amount: 15, dueDay: 12, paid: false },
      { id: 'bl3', name: 'Gym', amount: 22, dueDay: 20, paid: false },
      { id: 'bl4', name: 'Music app', amount: 6.99, dueDay: 25, paid: false },
    ],
  });
}

/* ------------------------------------------------------------ yearly goals */

export function yearlyGoalsFor(life, year) {
  const norm = normalizeLifestyle(life);
  const key = validYearKey(year) || String(dateKey()).slice(0, 4);
  const src = norm.yearlyGoals[key];
  const areas = {};
  for (const id of GOAL_AREA_IDS) areas[id] = src && src.areas ? src.areas[id] || '' : '';
  return { word: src ? src.word : '', feel: src ? src.feel : '', areas };
}

export function setYearlyGoalField(life, year, field, value, area) {
  const norm = normalizeLifestyle(life);
  const key = validYearKey(year);
  if (!key) return norm;
  if (!norm.yearlyGoals[key]) norm.yearlyGoals[key] = { word: '', feel: '', areas: Object.fromEntries(GOAL_AREA_IDS.map((id) => [id, ''])) };
  if (field === 'word') norm.yearlyGoals[key].word = clean(value, 60);
  else if (field === 'feel') norm.yearlyGoals[key].feel = clean(value, 160);
  else if (field === 'area' && GOAL_AREA_IDS.includes(area)) norm.yearlyGoals[key].areas[area] = longText(value, 600);
  return norm;
}

/* ----------------------------------------------------------- yearly review */

export function yearlyReviewFor(life, year) {
  const norm = normalizeLifestyle(life);
  const key = validYearKey(year) || String(dateKey()).slice(0, 4);
  const src = norm.yearlyReviews[key];
  const accomplishments = Array.from({ length: REVIEW_ACCOMPLISHMENTS }, (_, i) => (src && src.accomplishments ? src.accomplishments[i] || '' : ''));
  const goals = {};
  for (const id of REVIEW_GOAL_IDS) goals[id] = src && src.goals ? src.goals[id] || '' : '';
  const out = { accomplishments, goals };
  for (const field of REVIEW_FIELDS) out[field] = src ? src[field] || '' : '';
  return out;
}

function ensureReview(norm, key) {
  if (!norm.yearlyReviews[key]) {
    norm.yearlyReviews[key] = {
      accomplishments: Array.from({ length: REVIEW_ACCOMPLISHMENTS }, () => ''),
      goals: Object.fromEntries(REVIEW_GOAL_IDS.map((id) => [id, ''])),
      ...Object.fromEntries(REVIEW_FIELDS.map((field) => [field, ''])),
    };
  }
  return norm.yearlyReviews[key];
}

export function setYearlyReviewField(life, year, field, value, index) {
  const norm = normalizeLifestyle(life);
  const key = validYearKey(year);
  if (!key) return norm;
  const review = ensureReview(norm, key);
  if (field === 'accomplishment') {
    const i = clampInt(index, 0, REVIEW_ACCOMPLISHMENTS - 1);
    review.accomplishments[i] = clean(value, 160);
  } else if (REVIEW_FIELDS.includes(field)) {
    review[field] = longText(value, 1200);
  }
  return norm;
}

export function setYearlyReviewGoal(life, year, area, value) {
  const norm = normalizeLifestyle(life);
  const key = validYearKey(year);
  if (!key || !REVIEW_GOAL_IDS.includes(area)) return norm;
  const review = ensureReview(norm, key);
  review.goals[area] = clean(value, 160);
  return norm;
}

/* ------------------------------------------------------- letter to myself */

export function letterFor(life) {
  return normalizeLifestyle(life).letter;
}

export function setLetterField(life, field, value) {
  const norm = normalizeLifestyle(life);
  if (field === 'openOn') norm.letter.openOn = validDate(value);
  else if (field === 'body') norm.letter.body = longText(value, 6000);
  return norm;
}

export function daysUntil(key, todayKey = dateKey()) {
  const k = validDate(key);
  const t = validDate(todayKey) || dateKey();
  if (!k) return null;
  return Math.round((Date.parse(`${k}T12:00:00`) - Date.parse(`${t}T12:00:00`)) / 86400000);
}

/* ------------------------------------------------------------ reading list */

export function addBook(life, { title, author } = {}) {
  const norm = normalizeLifestyle(life);
  const name = clean(title, 120);
  if (!name) return norm;
  norm.books.push({ id: uid('bk'), title: name, author: clean(author, 80), status: 'toread', rating: 0, notes: '' });
  return norm;
}

export function updateBook(life, id, patch = {}) {
  const norm = normalizeLifestyle(life);
  const book = norm.books.find((b) => b.id === id);
  if (!book) return norm;
  if (patch.title !== undefined) {
    const title = clean(patch.title, 120);
    if (title) book.title = title;
  }
  if (patch.author !== undefined) book.author = clean(patch.author, 80);
  if (patch.status !== undefined && BOOK_STATUS_IDS.includes(patch.status)) book.status = patch.status;
  if (patch.rating !== undefined) book.rating = clampInt(patch.rating, 0, 5);
  if (patch.notes !== undefined) book.notes = longText(patch.notes, 600);
  return norm;
}

export function removeBook(life, id) {
  const norm = normalizeLifestyle(life);
  norm.books = norm.books.filter((b) => b.id !== id);
  return norm;
}

export function booksSummary(life) {
  const books = normalizeLifestyle(life).books;
  const rated = books.filter((b) => b.rating > 0);
  const avg = rated.length ? Math.round((rated.reduce((n, b) => n + b.rating, 0) / rated.length) * 10) / 10 : 0;
  return {
    total: books.length,
    toread: books.filter((b) => b.status === 'toread').length,
    reading: books.filter((b) => b.status === 'reading').length,
    finished: books.filter((b) => b.status === 'finished').length,
    avgRating: avg,
  };
}

/* -------------------------------------------------------------- bucket list */

export function addBucketItem(life, { text, category } = {}) {
  const norm = normalizeLifestyle(life);
  const label = clean(text, 160);
  if (!label) return norm;
  norm.bucket.push({ id: uid('bl'), text: label, category: BUCKET_CATS.includes(category) ? category : 'Life', done: false });
  return norm;
}

export function toggleBucketItem(life, id) {
  const norm = normalizeLifestyle(life);
  const item = norm.bucket.find((b) => b.id === id);
  if (item) item.done = !item.done;
  return norm;
}

export function removeBucketItem(life, id) {
  const norm = normalizeLifestyle(life);
  norm.bucket = norm.bucket.filter((b) => b.id !== id);
  return norm;
}

export function bucketSummary(life) {
  const items = normalizeLifestyle(life).bucket;
  const done = items.filter((b) => b.done).length;
  return { total: items.length, done, open: items.length - done };
}

/* ----------------------------------------------------- birthdays and dates */

export function addDate(life, { name, date, yearly } = {}) {
  const norm = normalizeLifestyle(life);
  const label = clean(name, 80);
  const day = validDate(date);
  if (!label || !day) return norm;
  norm.dates.push({ id: uid('dt'), name: label, date: day, yearly: yearly !== false && yearly !== '0' && yearly !== 'once' });
  return norm;
}

export function removeDate(life, id) {
  const norm = normalizeLifestyle(life);
  norm.dates = norm.dates.filter((d) => d.id !== id);
  return norm;
}

export function nextOccurrence(date, yearly, todayKey = dateKey()) {
  const d = validDate(date);
  const t = validDate(todayKey) || dateKey();
  if (!d) return '';
  if (!yearly) return d >= t ? d : '';
  const md = d.slice(5);
  let next = `${t.slice(0, 4)}-${md}`;
  if (next < t) next = `${Number(t.slice(0, 4)) + 1}-${md}`;
  return next;
}

export function daysUntilDate(date, yearly, todayKey = dateKey()) {
  const next = nextOccurrence(date, yearly, todayKey);
  if (!next) return null;
  return daysUntil(next, todayKey);
}

export function upcomingDates(life, todayKey = dateKey()) {
  const t = validDate(todayKey) || dateKey();
  const out = [];
  for (const item of normalizeLifestyle(life).dates) {
    const next = nextOccurrence(item.date, item.yearly, t);
    if (!next) continue;
    out.push({ ...item, next, days: daysUntil(next, t) });
  }
  return out.sort((a, b) => a.next.localeCompare(b.next) || a.name.localeCompare(b.name));
}

/* --------------------------------------------------------- self-care checklist */

export function addSelfcareItem(life, text) {
  const norm = normalizeLifestyle(life);
  const label = clean(text, 100);
  if (!label) return norm;
  norm.selfcare.items.push({ id: uid('sc'), text: label });
  return norm;
}

export function removeSelfcareItem(life, id) {
  const norm = normalizeLifestyle(life);
  norm.selfcare.items = norm.selfcare.items.filter((i) => i.id !== id);
  for (const key of Object.keys(norm.selfcare.log)) {
    delete norm.selfcare.log[key][id];
    if (!Object.keys(norm.selfcare.log[key]).length) delete norm.selfcare.log[key];
  }
  return norm;
}

export function toggleSelfcare(life, key, id) {
  const norm = normalizeLifestyle(life);
  const day = validDate(key);
  if (!day || !norm.selfcare.items.some((i) => i.id === id)) return norm;
  const log = norm.selfcare.log[day] || {};
  if (log[id]) delete log[id];
  else log[id] = true;
  if (Object.keys(log).length) norm.selfcare.log[day] = log;
  else delete norm.selfcare.log[day];
  return norm;
}

export function selfcareSummary(life, todayKey = dateKey()) {
  const norm = normalizeLifestyle(life);
  const t = validDate(todayKey) || dateKey();
  const items = norm.selfcare.items;
  const week = weekDates(t);
  const doneOn = (k) => items.filter((i) => norm.selfcare.log[k] && norm.selfcare.log[k][i.id]).length;
  const todayDone = doneOn(t);
  const weekTicks = week.reduce((n, k) => n + doneOn(k), 0);
  const perfectDays = items.length ? week.filter((k) => k <= t && doneOn(k) === items.length).length : 0;
  return { items: items.length, todayDone, weekTicks, perfectDays };
}

/* ----------------------------------------------------------- cleaning planner */

export function addCleaningTask(life, { task, area, freq } = {}) {
  const norm = normalizeLifestyle(life);
  const label = clean(task, 120);
  if (!label) return norm;
  norm.cleaning.push({
    id: uid('cl'),
    task: label,
    area: CLEAN_AREAS.includes(area) ? area : 'Other',
    freq: CLEAN_FREQS.includes(freq) ? freq : 'Weekly',
    done: false,
  });
  return norm;
}

export function toggleCleaningTask(life, id) {
  const norm = normalizeLifestyle(life);
  const item = norm.cleaning.find((c) => c.id === id);
  if (item) item.done = !item.done;
  return norm;
}

export function removeCleaningTask(life, id) {
  const norm = normalizeLifestyle(life);
  norm.cleaning = norm.cleaning.filter((c) => c.id !== id);
  return norm;
}

export function resetCleaning(life) {
  const norm = normalizeLifestyle(life);
  for (const item of norm.cleaning) item.done = false;
  return norm;
}

export function cleaningSummary(life) {
  const tasks = normalizeLifestyle(life).cleaning;
  const done = tasks.filter((c) => c.done).length;
  const areas = new Set(tasks.map((c) => c.area));
  return { total: tasks.length, done, open: tasks.length - done, areas: areas.size };
}

/* -------------------------------------------------------------- grocery list */

export function addGroceryItem(life, { text, qty } = {}) {
  const norm = normalizeLifestyle(life);
  const label = clean(text, 100);
  if (!label) return norm;
  norm.grocery.push({ id: uid('gr'), text: label, qty: clean(qty, 30), done: false });
  return norm;
}

export function toggleGroceryItem(life, id) {
  const norm = normalizeLifestyle(life);
  const item = norm.grocery.find((g) => g.id === id);
  if (item) item.done = !item.done;
  return norm;
}

export function removeGroceryItem(life, id) {
  const norm = normalizeLifestyle(life);
  norm.grocery = norm.grocery.filter((g) => g.id !== id);
  return norm;
}

export function clearDoneGrocery(life) {
  const norm = normalizeLifestyle(life);
  norm.grocery = norm.grocery.filter((g) => !g.done);
  return norm;
}

export function grocerySummary(life) {
  const items = normalizeLifestyle(life).grocery;
  const done = items.filter((g) => g.done).length;
  return { total: items.length, done, open: items.length - done };
}

/* --------------------------------------------------------------- bill tracker */

export function addBill(life, { name, amount, dueDay } = {}) {
  const norm = normalizeLifestyle(life);
  const label = clean(name, 80);
  if (!label) return norm;
  norm.bills.push({ id: uid('bl'), name: label, amount: money(amount), dueDay: clampInt(dueDay, 1, 31), paid: false });
  return norm;
}

export function updateBill(life, id, patch = {}) {
  const norm = normalizeLifestyle(life);
  const bill = norm.bills.find((b) => b.id === id);
  if (!bill) return norm;
  if (patch.name !== undefined) {
    const name = clean(patch.name, 80);
    if (name) bill.name = name;
  }
  if (patch.amount !== undefined) bill.amount = money(patch.amount);
  if (patch.dueDay !== undefined) bill.dueDay = clampInt(patch.dueDay, 1, 31);
  if (patch.paid !== undefined) bill.paid = patch.paid === true;
  return norm;
}

export function toggleBill(life, id) {
  const norm = normalizeLifestyle(life);
  const bill = norm.bills.find((b) => b.id === id);
  if (bill) bill.paid = !bill.paid;
  return norm;
}

export function removeBill(life, id) {
  const norm = normalizeLifestyle(life);
  norm.bills = norm.bills.filter((b) => b.id !== id);
  return norm;
}

export function billsSummary(life) {
  const bills = normalizeLifestyle(life).bills;
  const total = Math.round(bills.reduce((n, b) => n + money(b.amount), 0) * 100) / 100;
  const paid = Math.round(bills.filter((b) => b.paid).reduce((n, b) => n + money(b.amount), 0) * 100) / 100;
  return {
    total,
    paid,
    unpaid: Math.round((total - paid) * 100) / 100,
    paidCount: bills.filter((b) => b.paid).length,
    unpaidCount: bills.filter((b) => !b.paid).length,
  };
}
