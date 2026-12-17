// Planner pages: a hyperlinked index, monthly planner, budget planner,
// monthly review, quarterly and year overviews, note templates and custom
// pages. Pure data helpers only, so the tests can run them alone.

import { addMonths, dateKey, uid } from './logic.js';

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
    out.push({
      id: clean(item.id, 60) || uid('cp'),
      title,
      section: clean(item.section, 40) || 'Personal',
      body: longText(item.body, 6000),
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
      { id: 'cp1', title: 'Study routine', section: 'Personal', body: 'Morning: review flashcards for 15 minutes.\nAfternoon: one 45-minute deep work block.\nEvening: pack the bag and write tomorrow’s top 3.' },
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
  norm.custom.push({ id: uid('cp'), title, section: clean(data.section, 40) || 'Personal', body: '' });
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
