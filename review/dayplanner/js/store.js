// Browser storage for the day planner mockup. Everything lives in
// localStorage; there are no server calls.

import { makeSeed } from './seed.js?v=20261217zt';
import { normalizeIdeas, pruneIdeaLinks } from './ideas.js?v=20261217zt';
import { normalizeLibrary } from './library.js?v=20261217zt';
import { normalizeEmailcraft } from './emailcraft.js?v=20261217zt';
import { normalizeWeather } from './weather.js?v=20261217zt';
import { normalizeNeeded } from './needed.js?v=20261217zt';
import { normalizeWorkday } from './workday.js?v=20261217zt';
import { normalizePlannerPages } from './planner-pages.js?v=20261217zt';
import { normalizeHealthTrackers } from './health-trackers.js?v=20261217zt';
import { normalizeGym } from './gym.js?v=20261217zt';
import { normalizeLifestyle } from './lifestyle.js?v=20261217zt';
import { normalizeReminders } from './reminders.js?v=20261217zt';
import { normalizeProfile, normalizePageOwners } from './ownership.js?v=20261217zt';
import { normalizePageAccess, normalizeRooms } from './permissions.js?v=20261217zt';
import { normalizeAccount, normalizeSync } from './account.js?v=20261217zt';

export const STORAGE_KEY = 'studyplanner.mock.v1';

function normalize(data) {
  const base = makeSeed();
  const merged = { ...base, ...data };
  for (const key of ['subjects', 'tasks', 'notes', 'ideas', 'decks', 'sessions', 'reviews', 'goals', 'modules', 'videos', 'chat', 'rooms', 'history']) {
    if (!Array.isArray(merged[key])) merged[key] = base[key];
  }
  merged.ideas = pruneIdeaLinks(normalizeIdeas(merged.ideas), merged.notes, merged.tasks);
  merged.syncraft = normalizeLibrary(merged.syncraft, base.syncraft);
  merged.emailcraft = normalizeEmailcraft(merged.emailcraft, base.emailcraft);
  merged.weather = normalizeWeather(merged.weather, base.weather);
  merged.needed = normalizeNeeded(merged.needed, base.needed);
  merged.workday = normalizeWorkday(merged.workday, base.workday);
  merged.plannerPages = normalizePlannerPages(merged.plannerPages, base.plannerPages);
  merged.healthTrackers = normalizeHealthTrackers(merged.healthTrackers, base.healthTrackers);
  merged.gym = normalizeGym(merged.gym, base.gym);
  merged.reminders = normalizeReminders(merged.reminders, base.reminders);
  merged.lifestyle = normalizeLifestyle(merged.lifestyle, base.lifestyle);
  merged.profile = normalizeProfile(merged.profile, base.profile);
  if (!merged.profile.name) merged.profile.name = base.profile.name;
  if (!merged.profile.cover) merged.profile.cover = base.profile.cover;
  merged.pageOwners = normalizePageOwners(merged.pageOwners);
  merged.pageAccess = normalizePageAccess(merged.pageAccess);
  merged.rooms = normalizeRooms(merged.rooms);
  merged.account = normalizeAccount(merged.account, base.account);
  merged.sync = normalizeSync(merged.sync);

  const plannerRaw = merged.planner && typeof merged.planner === 'object' ? merged.planner : {};
  merged.planner = {
    days: { ...base.planner.days, ...(plannerRaw.days && typeof plannerRaw.days === 'object' ? plannerRaw.days : {}) },
    weeks: { ...base.planner.weeks, ...(plannerRaw.weeks && typeof plannerRaw.weeks === 'object' ? plannerRaw.weeks : {}) },
    events: Array.isArray(plannerRaw.events) ? plannerRaw.events : base.planner.events,
  };

  merged.productivity = { ...base.productivity, ...(merged.productivity && typeof merged.productivity === 'object' ? merged.productivity : {}) };
  if (!Array.isArray(merged.productivity.priorities)) merged.productivity.priorities = base.productivity.priorities;
  if (!Array.isArray(merged.productivity.toDo)) merged.productivity.toDo = base.productivity.toDo;
  merged.productivity.routines = { ...base.productivity.routines, ...(merged.productivity.routines && typeof merged.productivity.routines === 'object' ? merged.productivity.routines : {}) };
  for (const period of ['morning', 'afternoon', 'evening']) {
    if (!Array.isArray(merged.productivity.routines[period])) merged.productivity.routines[period] = base.productivity.routines[period];
  }

  merged.health = { ...base.health, ...(merged.health && typeof merged.health === 'object' ? merged.health : {}) };
  for (const key of ['measurements', 'workouts', 'habits']) {
    if (!Array.isArray(merged.health[key])) merged.health[key] = base.health[key];
  }
  if (!merged.health.habitLog || typeof merged.health.habitLog !== 'object') merged.health.habitLog = base.health.habitLog;
  if (!merged.health.checkins || typeof merged.health.checkins !== 'object') merged.health.checkins = base.health.checkins;
  for (const key of ['vitamins', 'runs']) {
    if (!Array.isArray(merged.health[key])) merged.health[key] = base.health[key];
  }
  for (const key of ['journey', 'fasting', 'period']) {
    if (!merged.health[key] || typeof merged.health[key] !== 'object') merged.health[key] = base.health[key];
  }
  if (!merged.health.fasting.log || typeof merged.health.fasting.log !== 'object') merged.health.fasting.log = {};

  if (!Array.isArray(merged.projects) || !merged.projects.length) merged.projects = base.projects;

  const lifeRaw = merged.life && typeof merged.life === 'object' ? merged.life : {};
  merged.life = { ...base.life, ...lifeRaw };
  for (const key of ['goals', 'visions', 'journal', 'trips', 'learning']) {
    if (!Array.isArray(merged.life[key])) merged.life[key] = base.life[key];
  }
  for (const g of merged.life.goals) {
    if (!g || typeof g !== 'object') continue;
    for (const key of ['milestones', 'steps', 'support']) {
      if (!Array.isArray(g[key])) g[key] = [];
    }
  }
  for (const v of merged.life.visions) {
    if (v && typeof v === 'object' && !Array.isArray(v.image)) {
      if (typeof v.image !== 'string') v.image = '';
    }
  }
  for (const s of merged.life.learning) {
    if (s && !Array.isArray(s.items)) s.items = [];
  }
  for (const h of merged.health.habits) {
    if (h && typeof h === 'object') {
      if (!h.category) h.category = 'Health';
      if (typeof h.target !== 'string') h.target = '';
    }
  }
  merged.life.finance = { ...base.life.finance, ...(merged.life.finance && typeof merged.life.finance === 'object' ? merged.life.finance : {}) };
  if (!Array.isArray(merged.life.finance.expenses)) merged.life.finance.expenses = base.life.finance.expenses;

  merged.timer = { ...base.timer, ...(merged.timer || {}) };
  for (const key of ['focusMin', 'shortMin', 'longMin']) {
    const n = Number(merged.timer[key]);
    merged.timer[key] = Number.isFinite(n) && n > 0 ? Math.round(n) : base.timer[key];
  }
  merged.timer.cycle = Number(merged.timer.cycle) || 0;
  return merged;
}

export function loadState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      if (data && Array.isArray(data.tasks) && Array.isArray(data.subjects) && Array.isArray(data.decks)) {
        const state = normalize(data);
        saveState(state);
        return state;
      }
    }
  } catch (err) {
    // A corrupt or blocked store falls back to fresh demo data.
  }
  return normalize(makeSeed());
}

export function saveState(state) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    // Storage may be full or blocked. The app keeps working in memory.
  }
}

export function resetState() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch (err) {
    // ignore
  }
  return normalize(makeSeed());
}

export function normalizeState(data) {
  return normalize(data);
}
