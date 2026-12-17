// Planner pages: a hyperlinked index, monthly planner, budget planner,
// monthly review, quarterly and year overviews, note templates and custom
// pages. Pure data helpers only, so the tests can run them alone.

import { addMonths, dateKey, uid } from './logic.js';
import { BORDER_IDS, ACCENT_IDS } from './ornaments.js';

export const PAGE_SECTIONS = ['Personal', 'Self-care', 'Education', 'Finance', 'Budget', 'Vision', 'Planning', 'Household', 'Work', 'Travel'];
export const NOTE_PAPERS = [
  { id: 'plain', label: 'Plain paper', desc: 'A clean page for any kind of note.' },
  { id: 'line', label: 'Lined', desc: 'Ruled lines for class notes and lists.' },
  { id: 'grid', label: 'Grid', desc: 'Square grid for maths, sketches and layouts.' },
  { id: 'table', label: 'Table', desc: 'Wide columns for tables and comparisons.' },
  { id: 'graph', label: 'Graph', desc: 'Fine graph paper for charts and diagrams.' },
];
export const NOTE_PAPER_IDS = NOTE_PAPERS.map((p) => p.id);
export const REVIEW_FIELDS = ['achievements', 'challenges', 'gratitude', 'changes', 'focus', 'notes'];

export const CUSTOM_TEMPLATES = [
  { id: 'blank', label: 'Blank', desc: 'One free page for anything.', kind: 'body' },
  { id: 'lined', label: 'Lined', desc: 'Ruled lines for writing.', kind: 'body' },
  { id: 'grid', label: 'Grid', desc: 'Square grid for sketches and layouts.', kind: 'body' },
  { id: 'dotted', label: 'Dotted', desc: 'Dot grid for bullet journaling.', kind: 'body' },
  { id: 'cornell', label: 'Cornell notes', desc: 'Cue column, notes and a summary.', kind: 'cornell' },
  { id: 'twocol', label: 'Two columns', desc: 'Two side-by-side lists.', kind: 'cols', cols: 2 },
  { id: 'threecol', label: 'Three columns', desc: 'Three lists side by side.', kind: 'cols', cols: 3 },
  { id: 'quad', label: '2 × 2 quadrants', desc: 'Four boxes for ideas or priorities.', kind: 'quad' },
  { id: 'table', label: 'Table', desc: 'Three columns and six rows.', kind: 'table' },
  { id: 'checklist', label: 'Checklist', desc: 'Ten tick boxes with lines.', kind: 'checklist' },
  { id: 'weekly', label: 'Weekly spread', desc: 'Seven day columns with notes.', kind: 'weekly' },
  { id: 'routine', label: 'Routine planner', desc: 'Morning, afternoon and evening.', kind: 'routine' },
  { id: 'challenge', label: '30-day challenge', desc: 'A goal and 30 boxes to tick.', kind: 'challenge' },
  { id: 'level10', label: 'Level 10 life', desc: 'Rate 10 areas from 1 to 10.', kind: 'level10' },
  { id: 'kanban', label: 'Kanban board', desc: 'To do, doing and done columns.', kind: 'kanban' },
  { id: 'photo', label: 'Photo page', desc: 'Four frames with captions.', kind: 'photo' },
];
export const CUSTOM_TEMPLATE_IDS = CUSTOM_TEMPLATES.map((t) => t.id);
export const CUSTOM_PAPERS = ['plain', 'line', 'grid', 'dotted'];
export const LEVEL10_AREAS = ['Health', 'Career', 'Money', 'Relationships', 'Personal growth', 'Fun & play', 'Home', 'Friends', 'Family', 'Spirit'];
export const WEEK_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const TABLE_ROWS = 6;
export const TABLE_COLS = 3;
export const CHECKLIST_COUNT = 10;
export const CHALLENGE_DAYS = 30;
export const PHOTO_COUNT = 4;

export function customTemplate(id) {
  return CUSTOM_TEMPLATES.find((t) => t.id === id) || CUSTOM_TEMPLATES[0];
}

export function blankCustomFields(templateId) {
  const t = customTemplate(templateId);
  if (t.kind === 'cornell') return { cue: '', notes: '', summary: '' };
  if (t.kind === 'cols') return t.cols === 3 ? { c1: '', c2: '', c3: '' } : { c1: '', c2: '' };
  if (t.kind === 'quad') return { q1: '', q2: '', q3: '', q4: '' };
  if (t.kind === 'table') return { head: ['', '', ''], rows: Array.from({ length: TABLE_ROWS }, () => ['', '', '']) };
  if (t.kind === 'checklist') return { items: Array.from({ length: CHECKLIST_COUNT }, () => ({ text: '', done: false })) };
  if (t.kind === 'weekly') return { days: Array.from({ length: 7 }, () => ''), notes: '' };
  if (t.kind === 'routine') return { morning: '', afternoon: '', evening: '' };
  if (t.kind === 'challenge') return { goal: '', days: Array.from({ length: CHALLENGE_DAYS }, () => false) };
  if (t.kind === 'level10') return { ratings: Array.from({ length: LEVEL10_AREAS.length }, () => 0) };
  if (t.kind === 'kanban') return { todo: '', doing: '', done: '' };
  if (t.kind === 'photo') return { captions: Array.from({ length: PHOTO_COUNT }, () => '') };
  return {};
}

function normCustomFields(templateId, raw) {
  const t = customTemplate(templateId);
  const src = raw && typeof raw === 'object' ? raw : {};
  const str = (v, max = 600) => longText(v, max);
  if (t.kind === 'cornell') return { cue: str(src.cue, 600), notes: str(src.notes, 2000), summary: str(src.summary, 600) };
  if (t.kind === 'cols') {
    const out = { c1: str(src.c1, 1200), c2: str(src.c2, 1200) };
    if (t.cols === 3) out.c3 = str(src.c3, 1200);
    return out;
  }
  if (t.kind === 'quad') return { q1: str(src.q1, 800), q2: str(src.q2, 800), q3: str(src.q3, 800), q4: str(src.q4, 800) };
  if (t.kind === 'table') {
    const head = Array.from({ length: TABLE_COLS }, (_, i) => clean(Array.isArray(src.head) ? src.head[i] : '', 60));
    const rows = Array.from({ length: TABLE_ROWS }, (_, r) => Array.from({ length: TABLE_COLS }, (_, c) => clean(Array.isArray(src.rows) && Array.isArray(src.rows[r]) ? src.rows[r][c] : '', 80)));
    return { head, rows };
  }
  if (t.kind === 'checklist') {
    const items = Array.from({ length: CHECKLIST_COUNT }, (_, i) => {
      const it = Array.isArray(src.items) ? src.items[i] : null;
      if (it && typeof it === 'object') return { text: clean(it.text, 120), done: it.done === true };
      return { text: clean(it, 120), done: false };
    });
    return { items };
  }
  if (t.kind === 'weekly') {
    const days = Array.from({ length: 7 }, (_, i) => longText(Array.isArray(src.days) ? src.days[i] : '', 400));
    return { days, notes: longText(src.notes, 800) };
  }
  if (t.kind === 'routine') return { morning: str(src.morning, 600), afternoon: str(src.afternoon, 600), evening: str(src.evening, 600) };
  if (t.kind === 'challenge') {
    const days = Array.from({ length: CHALLENGE_DAYS }, (_, i) => Boolean(Array.isArray(src.days) && src.days[i]));
    return { goal: clean(src.goal, 120), days };
  }
  if (t.kind === 'level10') {
    const ratings = Array.from({ length: LEVEL10_AREAS.length }, (_, i) => {
      const n = Math.round(Number(Array.isArray(src.ratings) ? src.ratings[i] : 0));
      return Number.isFinite(n) ? Math.min(10, Math.max(0, n)) : 0;
    });
    return { ratings };
  }
  if (t.kind === 'kanban') return { todo: str(src.todo, 800), doing: str(src.doing, 800), done: str(src.done, 800) };
  if (t.kind === 'photo') return { captions: Array.from({ length: PHOTO_COUNT }, (_, i) => clean(Array.isArray(src.captions) ? src.captions[i] : '', 80)) };
  return {};
}
export const REVIEW_PRIORITY_COUNT = 3;

const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const QUARTER_RE = /^\d{4}-Q[1-4]$/;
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

export function monthKeyOf(key = dateKey()) {
  return String(key || '').slice(0, 7);
}

export function validMonth(value) {
  const s = String(value || '').slice(0, 7);
  return MONTH_RE.test(s) ? s : '';
}

export function monthStart(month) {
  return `${validMonth(month) || monthKeyOf()}-01`;
}

export function shiftMonth(month, delta) {
  return addMonths(monthStart(month), Number(delta) || 0).slice(0, 7);
}

export function validYear(value) {
  const s = String(value || '').slice(0, 4);
  return YEAR_RE.test(s) ? s : '';
}

export function quarterKey(year, quarter) {
  const q = Math.min(4, Math.max(1, Math.round(Number(quarter) || 1)));
  return `${validYear(year) || new Date().getFullYear()}-Q${q}`;
}

/* ------------------------------------------------------------ normalizers */

function normTodos(raw) {
  const out = [];
  for (const item of Array.isArray(raw) ? raw : []) {
    if (!item || typeof item !== 'object') continue;
    const text = clean(item.text, 160);
    if (!text) continue;
    out.push({ id: clean(item.id, 60) || uid('mt'), text, done: item.done === true });
  }
  return out;
}

function normMonths(raw) {
  const out = {};
  const src = raw && typeof raw === 'object' ? raw : {};
  for (const [key, value] of Object.entries(src)) {
    if (!MONTH_RE.test(key) || !value || typeof value !== 'object') continue;
    out[key] = { todos: normTodos(value.todos), notes: longText(value.notes, 2000) };
  }
  return out;
}

function normBudgetRows(raw) {
  const out = [];
  for (const item of Array.isArray(raw) ? raw : []) {
    if (!item || typeof item !== 'object') continue;
    const label = clean(item.label, 80);
    if (!label) continue;
    out.push({ id: clean(item.id, 60) || uid('bg'), label, amount: money(item.amount) });
  }
  return out;
}

function normBudgets(raw) {
  const out = {};
  const src = raw && typeof raw === 'object' ? raw : {};
  for (const [key, value] of Object.entries(src)) {
    if (!MONTH_RE.test(key) || !value || typeof value !== 'object') continue;
    out[key] = { income: normBudgetRows(value.income), expenses: normBudgetRows(value.expenses) };
  }
  return out;
}

function normReview(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const rating = Math.round(Number(src.rating));
  return {
    achievements: longText(src.achievements, 2000),
    challenges: longText(src.challenges, 2000),
    gratitude: longText(src.gratitude, 2000),
    changes: longText(src.changes, 2000),
    focus: clean(src.focus, 160),
    notes: longText(src.notes, 2000),
    rating: Number.isFinite(rating) ? Math.min(5, Math.max(0, rating)) : 0,
  };
}

function normReviews(raw) {
  const out = {};
  const src = raw && typeof raw === 'object' ? raw : {};
  for (const [key, value] of Object.entries(src)) {
    if (!MONTH_RE.test(key) || !value || typeof value !== 'object') continue;
    out[key] = normReview(value);
  }
  return out;
}

function normGoals(raw) {
  return Array.from({ length: REVIEW_PRIORITY_COUNT }, (_, i) => clean(raw && raw[i], 140));
}

function normQuarters(raw) {
  const out = {};
  const src = raw && typeof raw === 'object' ? raw : {};
  for (const [key, value] of Object.entries(src)) {
    if (!QUARTER_RE.test(key) || !value || typeof value !== 'object') continue;
    out[key] = { theme: clean(value.theme, 140), goals: normGoals(value.goals), notes: longText(value.notes, 2000) };
  }
  return out;
}

function normYears(raw) {
  const out = {};
  const src = raw && typeof raw === 'object' ? raw : {};
  for (const [key, value] of Object.entries(src)) {
    if (!YEAR_RE.test(key) || !value || typeof value !== 'object') continue;
    out[key] = { word: clean(value.word, 60), goals: normGoals(value.goals), notes: longText(value.notes, 2000) };
  }
  return out;
}

function normCustom(raw) {
  const out = [];
  for (const item of Array.isArray(raw) ? raw : []) {
    if (!item || typeof item !== 'object') continue;
    const title = clean(item.title, 80);
    if (!title) continue;
    const template = CUSTOM_TEMPLATE_IDS.includes(item.template) ? item.template : 'blank';
    out.push({
      id: clean(item.id, 60) || uid('cp'),
      title,
      section: clean(item.section, 40) || 'Personal',
      body: longText(item.body, 6000),
      template,
      paper: CUSTOM_PAPERS.includes(item.paper) ? item.paper : 'plain',
      border: BORDER_IDS.includes(item.border) ? item.border : 'none',
      accent: ACCENT_IDS.includes(item.accent) ? item.accent : 'ink',
      fields: normCustomFields(template, item.fields),
    });
  }
  return out;
}

export function normalizePlannerPages(raw, base) {
  let source = raw && typeof raw === 'object' ? raw : null;
  if (!source) source = base && typeof base === 'object' ? base : {};
  return {
    months: normMonths(source.months),
    budgets: normBudgets(source.budgets),
    reviews: normReviews(source.reviews),
    quarters: normQuarters(source.quarters),
    years: normYears(source.years),
    custom: normCustom(source.custom),
  };
}

/* --------------------------------------------------------------- defaults */

export function defaultPlannerPages(todayKey = dateKey()) {
  const t = DATE_RE.test(String(todayKey || '')) ? todayKey : dateKey();
  const month = monthKeyOf(t);
  const prev = shiftMonth(month, -1);
  const year = t.slice(0, 4);
  const q = Math.floor((Number(t.slice(5, 7)) - 1) / 3) + 1;
  return normalizePlannerPages({
    months: {
      [month]: {
        todos: [
          { id: 'mt1', text: 'Finish the lab report draft', done: false },
          { id: 'mt2', text: 'Book a library room for the study group', done: false },
          { id: 'mt3', text: 'Return the borrowed books', done: true },
        ],
        notes: 'Busy month before the break. Keep evenings free where you can.',
      },
    },
    budgets: {
      [month]: {
        income: [
          { id: 'bi1', label: 'Scholarship', amount: 1200 },
          { id: 'bi2', label: 'Part-time job', amount: 180 },
        ],
        expenses: [
          { id: 'be1', label: 'Rent', amount: 650 },
          { id: 'be2', label: 'Food', amount: 180 },
          { id: 'be3', label: 'Books and printing', amount: 42 },
          { id: 'be4', label: 'Transport', amount: 30 },
        ],
      },
    },
    reviews: {
      [prev]: {
        achievements: 'Finished two lab reports and kept the study streak going.',
        challenges: 'Left essay planning to the last week.',
        gratitude: 'Priya shared her notes before the quiz.',
        changes: 'Start each essay outline on the first Monday of the month.',
        focus: 'Steady revision, no late nights.',
        rating: 4,
        notes: '',
      },
    },
    quarters: {
      [`${year}-Q${q}`]: {
        theme: 'Finish the semester strong',
        goals: ['Pass the biology test', 'Hand in the history essay', 'Keep a steady study routine'],
        notes: 'One big piece of work each week.',
      },
    },
    years: {
      [year]: {
        word: 'Focus',
        goals: ['Pass every module', 'Read four books for fun', 'Keep a steady study routine'],
        notes: '',
      },
    },
    custom: [
      {
        id: 'cp1', title: 'Study routine', section: 'Personal', template: 'routine', paper: 'line', border: 'wave', accent: 'rose',
        fields: { morning: 'Review flashcards for 15 minutes.', afternoon: 'One 45-minute deep work block.', evening: 'Pack the bag and write tomorrow’s top 3.' },
      },
    ],
  });
}

/* ---------------------------------------------------------- monthly planner */

export function addMonthTodo(pages, month, text) {
  const norm = normalizePlannerPages(pages);
  const key = validMonth(month);
  const label = clean(text, 160);
  if (!key || !label) return norm;
  if (!norm.months[key]) norm.months[key] = { todos: [], notes: '' };
  norm.months[key].todos.push({ id: uid('mt'), text: label, done: false });
  return norm;
}

export function toggleMonthTodo(pages, month, todoId) {
  const norm = normalizePlannerPages(pages);
  const key = validMonth(month);
  const todo = key && norm.months[key] && norm.months[key].todos.find((t) => t.id === todoId);
  if (todo) todo.done = !todo.done;
  return norm;
}

export function removeMonthTodo(pages, month, todoId) {
  const norm = normalizePlannerPages(pages);
  const key = validMonth(month);
  if (key && norm.months[key]) norm.months[key].todos = norm.months[key].todos.filter((t) => t.id !== todoId);
  return norm;
}

export function setMonthNotes(pages, month, value) {
  const norm = normalizePlannerPages(pages);
  const key = validMonth(month);
  if (!key) return norm;
  if (!norm.months[key]) norm.months[key] = { todos: [], notes: '' };
  norm.months[key].notes = longText(value, 2000);
  return norm;
}

/* ------------------------------------------------------------ budget planner */

export function addBudgetRow(pages, month, kind, label, amount) {
  const norm = normalizePlannerPages(pages);
  const key = validMonth(month);
  const list = kind === 'income' ? 'income' : kind === 'expenses' ? 'expenses' : '';
  const text = clean(label, 80);
  if (!key || !list || !text) return norm;
  if (!norm.budgets[key]) norm.budgets[key] = { income: [], expenses: [] };
  norm.budgets[key][list].push({ id: uid('bg'), label: text, amount: money(amount) });
  return norm;
}

export function updateBudgetRow(pages, month, kind, rowId, patch = {}) {
  const norm = normalizePlannerPages(pages);
  const key = validMonth(month);
  const list = kind === 'income' ? 'income' : kind === 'expenses' ? 'expenses' : '';
  const row = key && list && norm.budgets[key] && norm.budgets[key][list].find((r) => r.id === rowId);
  if (!row) return norm;
  if (patch.label !== undefined) {
    const label = clean(patch.label, 80);
    if (label) row.label = label;
  }
  if (patch.amount !== undefined) row.amount = money(patch.amount);
  return norm;
}

export function removeBudgetRow(pages, month, kind, rowId) {
  const norm = normalizePlannerPages(pages);
  const key = validMonth(month);
  const list = kind === 'income' ? 'income' : kind === 'expenses' ? 'expenses' : '';
  if (key && list && norm.budgets[key]) norm.budgets[key][list] = norm.budgets[key][list].filter((r) => r.id !== rowId);
  return norm;
}

export function budgetTotals(budget) {
  const src = budget && typeof budget === 'object' ? budget : {};
  const sum = (rows) => (Array.isArray(rows) ? rows : []).reduce((n, r) => n + money(r && r.amount), 0);
  const income = Math.round(sum(src.income) * 100) / 100;
  const expenses = Math.round(sum(src.expenses) * 100) / 100;
  return { income, expenses, balance: Math.round((income - expenses) * 100) / 100 };
}

/* ------------------------------------------------------------ monthly review */

function blankReview() {
  return { achievements: '', challenges: '', gratitude: '', changes: '', focus: '', notes: '', rating: 0 };
}

export function reviewFor(pages, month) {
  const norm = normalizePlannerPages(pages);
  const key = validMonth(month);
  return key && norm.reviews[key] ? { ...norm.reviews[key] } : blankReview();
}

export function setReviewField(pages, month, field, value) {
  const norm = normalizePlannerPages(pages);
  const key = validMonth(month);
  if (!key) return norm;
  if (!norm.reviews[key]) norm.reviews[key] = blankReview();
  if (field === 'focus') norm.reviews[key].focus = clean(value, 160);
  else if (['achievements', 'challenges', 'gratitude', 'changes', 'notes'].includes(field)) norm.reviews[key][field] = longText(value, 2000);
  return norm;
}

export function setReviewRating(pages, month, rating) {
  const norm = normalizePlannerPages(pages);
  const key = validMonth(month);
  if (!key) return norm;
  if (!norm.reviews[key]) norm.reviews[key] = blankReview();
  const n = Math.min(5, Math.max(0, Math.round(Number(rating) || 0)));
  norm.reviews[key].rating = norm.reviews[key].rating === n ? 0 : n;
  return norm;
}

/* ------------------------------------------------------- quarterly and year */

export function quarterFor(pages, year, quarter) {
  const norm = normalizePlannerPages(pages);
  const key = quarterKey(year, quarter);
  return norm.quarters[key]
    ? { ...norm.quarters[key], goals: norm.quarters[key].goals.slice() }
    : { theme: '', goals: Array(REVIEW_PRIORITY_COUNT).fill(''), notes: '' };
}

export function setQuarterField(pages, year, quarter, field, value, index = 0) {
  const norm = normalizePlannerPages(pages);
  const key = quarterKey(year, quarter);
  if (!norm.quarters[key]) norm.quarters[key] = { theme: '', goals: Array(REVIEW_PRIORITY_COUNT).fill(''), notes: '' };
  const q = norm.quarters[key];
  if (field === 'theme') q.theme = clean(value, 140);
  else if (field === 'notes') q.notes = longText(value, 2000);
  else if (field === 'goal') {
    const i = Number(index);
    if (i >= 0 && i < q.goals.length) q.goals[i] = clean(value, 140);
  }
  return norm;
}

export function yearFor(pages, year) {
  const norm = normalizePlannerPages(pages);
  const key = validYear(year);
  return key && norm.years[key]
    ? { ...norm.years[key], goals: norm.years[key].goals.slice() }
    : { word: '', goals: Array(REVIEW_PRIORITY_COUNT).fill(''), notes: '' };
}

export function setYearField(pages, year, field, value, index = 0) {
  const norm = normalizePlannerPages(pages);
  const key = validYear(year);
  if (!key) return norm;
  if (!norm.years[key]) norm.years[key] = { word: '', goals: Array(REVIEW_PRIORITY_COUNT).fill(''), notes: '' };
  const y = norm.years[key];
  if (field === 'word') y.word = clean(value, 60);
  else if (field === 'notes') y.notes = longText(value, 2000);
  else if (field === 'goal') {
    const i = Number(index);
    if (i >= 0 && i < y.goals.length) y.goals[i] = clean(value, 140);
  }
  return norm;
}

/* -------------------------------------------------------------- custom pages */

export function addCustomPage(pages, data = {}) {
  const norm = normalizePlannerPages(pages);
  const title = clean(data.title, 80);
  if (!title) return norm;
  const template = CUSTOM_TEMPLATE_IDS.includes(data.template) ? data.template : 'blank';
  norm.custom.push({
    id: uid('cp'), title, section: clean(data.section, 40) || 'Personal', body: '',
    template, paper: 'plain', border: 'none', accent: 'ink', fields: blankCustomFields(template),
  });
  return norm;
}

export function updateCustomPage(pages, pageId, patch = {}) {
  const norm = normalizePlannerPages(pages);
  const page = norm.custom.find((p) => p.id === pageId);
  if (!page) return norm;
  if (patch.title !== undefined) {
    const title = clean(patch.title, 80);
    if (title) page.title = title;
  }
  if (patch.section !== undefined) page.section = clean(patch.section, 40) || 'Personal';
  if (patch.body !== undefined) page.body = longText(patch.body, 6000);
  if (patch.template !== undefined && CUSTOM_TEMPLATE_IDS.includes(patch.template) && patch.template !== page.template) {
    page.template = patch.template;
    page.fields = blankCustomFields(patch.template);
  }
  if (patch.paper !== undefined && CUSTOM_PAPERS.includes(patch.paper)) page.paper = patch.paper;
  if (patch.border !== undefined && BORDER_IDS.includes(patch.border)) page.border = patch.border;
  if (patch.accent !== undefined && ACCENT_IDS.includes(patch.accent)) page.accent = patch.accent;
  return norm;
}

export function setCustomField(pages, pageId, key, value, index) {
  const norm = normalizePlannerPages(pages);
  const page = norm.custom.find((p) => p.id === pageId);
  if (!page) return norm;
  const t = customTemplate(page.template);
  const f = page.fields;
  const i = Number(index);
  const hasIdx = Number.isInteger(i) && i >= 0;
  if (t.kind === 'weekly' && key === 'days' && hasIdx && i < 7) f.days[i] = longText(value, 400);
  else if (t.kind === 'photo' && key === 'captions' && hasIdx && i < PHOTO_COUNT) f.captions[i] = clean(value, 80);
  else if (t.kind === 'table' && key === 'head' && hasIdx && i < TABLE_COLS) f.head[i] = clean(value, 60);
  else if (key in f && typeof f[key] === 'string') f[key] = key === 'goal' ? clean(value, 120) : longText(value, 1200);
  return norm;
}

export function setCustomTableCell(pages, pageId, row, col, value) {
  const norm = normalizePlannerPages(pages);
  const page = norm.custom.find((p) => p.id === pageId);
  if (!page || customTemplate(page.template).kind !== 'table') return norm;
  const r = Number(row);
  const c = Number(col);
  if (!Number.isInteger(r) || !Number.isInteger(c) || r < 0 || r >= TABLE_ROWS || c < 0 || c >= TABLE_COLS) return norm;
  page.fields.rows[r][c] = clean(value, 80);
  return norm;
}

export function setCustomChecklistItem(pages, pageId, index, text) {
  const norm = normalizePlannerPages(pages);
  const page = norm.custom.find((p) => p.id === pageId);
  if (!page || customTemplate(page.template).kind !== 'checklist') return norm;
  const i = Number(index);
  if (!Number.isInteger(i) || i < 0 || i >= CHECKLIST_COUNT) return norm;
  page.fields.items[i].text = clean(text, 120);
  return norm;
}

export function toggleCustomChecklistItem(pages, pageId, index) {
  const norm = normalizePlannerPages(pages);
  const page = norm.custom.find((p) => p.id === pageId);
  if (!page || customTemplate(page.template).kind !== 'checklist') return norm;
  const i = Number(index);
  if (!Number.isInteger(i) || i < 0 || i >= CHECKLIST_COUNT) return norm;
  page.fields.items[i].done = !page.fields.items[i].done;
  return norm;
}

export function toggleCustomChallengeDay(pages, pageId, index) {
  const norm = normalizePlannerPages(pages);
  const page = norm.custom.find((p) => p.id === pageId);
  if (!page || customTemplate(page.template).kind !== 'challenge') return norm;
  const i = Number(index);
  if (!Number.isInteger(i) || i < 0 || i >= CHALLENGE_DAYS) return norm;
  page.fields.days[i] = !page.fields.days[i];
  return norm;
}

export function setCustomRating(pages, pageId, index, value) {
  const norm = normalizePlannerPages(pages);
  const page = norm.custom.find((p) => p.id === pageId);
  if (!page || customTemplate(page.template).kind !== 'level10') return norm;
  const i = Number(index);
  if (!Number.isInteger(i) || i < 0 || i >= LEVEL10_AREAS.length) return norm;
  const n = Math.round(Number(value));
  page.fields.ratings[i] = Number.isFinite(n) ? Math.min(10, Math.max(0, n)) : 0;
  return norm;
}

export function removeCustomPage(pages, pageId) {
  const norm = normalizePlannerPages(pages);
  norm.custom = norm.custom.filter((p) => p.id !== pageId);
  return norm;
}

/* ----------------------------------------------------------------- summary */

export function plannerPagesSummary(pages, todayKey = dateKey()) {
  const norm = normalizePlannerPages(pages);
  const month = monthKeyOf(todayKey);
  const monthData = norm.months[month] || { todos: [], notes: '' };
  const totals = budgetTotals(norm.budgets[month]);
  return {
    monthTodosOpen: monthData.todos.filter((t) => !t.done).length,
    monthTodosTotal: monthData.todos.length,
    budgetBalance: totals.balance,
    customPages: norm.custom.length,
    reviews: Object.keys(norm.reviews).length,
  };
}
