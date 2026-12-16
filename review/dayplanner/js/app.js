// Dayplanner mockup boot: state, render loop, dialogs, timer and routing.

import { dateKey, clamp, uid, startOfWeek } from './logic.js';
import { loadState, saveState, resetState } from './store.js';
import {
  VIEW_META, renderView, sidebarHtml, topbarHtml, captureDialogHtml, quickCaptureDialogHtml, historyDialogHtml, searchDialogHtml,
  searchResultsHtml, formatClock, subjectOf, themeDialogHtml, itemDialogHtml, objectDialogHtml,
} from './views.js';
import { objectInfo } from './objects.js';
import { loadTheme, saveTheme, applyTheme, normalizeTheme, themeDef } from './theme.js';
import { handleClick, handleSubmit, handleInput, handleChange, handleCmd, handleDrop, applyTimelineEdit } from './actions.js';
import {
  loadDashLayout, saveDashLayout, defaultDashLayout, normalizeDashLayout, pagerTarget, HEIGHT_STEP_PX, TILE_MIN_H,
} from './dashboard.js';
import {
  loadStatLinks, saveStatLinks, defaultStatLinks, normalizeStatLinks, statDialogHtml, statTarget,
} from './stat-links.js';
import { clockTimeParts, formatClockDate, clockAngles, clockWeek } from './clocktile.js';

const TIMER_RING_C = 2 * Math.PI * 110;

function $(sel, root = document) {
  return root.querySelector(sel);
}

let state = loadState();
const todayKey = dateKey();
const defaultSubj = (state.subjects[0] && state.subjects[0].id) || '';
const initialTheme = applyTheme(loadTheme());
const bootDashLayout = loadDashLayout();
const NAV_PREF_KEY = 'studyplanner.mock.nav.v1';
function loadNavCollapsed() {
  try { return window.localStorage.getItem(NAV_PREF_KEY) === '1'; } catch (err) { return false; }
}

const ui = {
  theme: initialTheme,
  view: 'today',
  navOpen: false,
  navCollapsed: loadNavCollapsed(),
  calMonth: `${todayKey.slice(0, 7)}-01`,
  calSelected: todayKey,
  calMode: 'month',
  daySelected: todayKey,
  dayMonth: `${todayKey.slice(0, 7)}-01`,
  weekSelected: startOfWeek(todayKey),
  trackTab: 'overview',
  boardSubject: 'all',
  lifeTab: 'goals',
  visionFilter: 'all',
  habitMonth: '',
  ideaView: 'waiting',
  ideaJoinId: null,
  ideaEditId: null,
  ideaMoveId: null,
  ideaBoardId: null,
  ideaFocusId: null,
  dashLayout: bootDashLayout,
  statLinks: loadStatLinks(),
  statGroup: 'dash',
  dashSlide: 0,
  dashEdit: false,
  clockSetup: false,
  dashCalMonth: `${todayKey.slice(0, 7)}-01`,
  dashCalDay: todayKey,
  dashCalMode: normalizeDashLayout(bootDashLayout).calMode,
  dashCalThoughtId: null,
  libFilter: 'all',
  libLadder: 'workbench',
  reminders: true,
  taskFilter: 'open',
  taskSubject: 'all',
  noteId: (state.notes[0] && state.notes[0].id) || null,
  noteQuery: '',
  noteTag: '__all',
  deckId: null,
  deckTag: '__all',
  videoPlaylist: 'All',
  videoQuery: '',
  assumed: 80,
  aiPending: false,
  captureType: 'task',
  quickType: 'scrap',
  searchQuery: '',
  roomId: null,
  roomTab: 'chat',
  docId: null,
  itemId: null,
  objectType: null,
  objectId: null,
  tlNotice: '',
};

const focusMin = Math.max(1, Number(state.timer.focusMin) || 25);
const timer = {
  mode: 'focus',
  leftSec: focusMin * 60,
  totalSec: focusMin * 60,
  running: false,
  endsAt: 0,
  subject: defaultSubj,
};

let intervalId = null;
let toastTimer = null;
let dragTaskId = null;
const undoStack = [];

/* ------------------------------------------------------------------ toast */

function setToastTimer(el, ms) {
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), ms);
}

function addUndoButton(el) {
  if (el.querySelector('.toast-undo')) return;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'toast-undo';
  btn.textContent = 'Undo';
  btn.setAttribute('aria-label', 'Undo delete');
  btn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    undoDelete();
  });
  el.appendChild(btn);
  el.classList.add('has-undo');
}

function toast(msg, opts) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = '';
  el.classList.remove('has-undo');
  el.appendChild(document.createTextNode(String(msg || '')));
  if (opts && opts.undo) addUndoButton(el);
  el.classList.add('show');
  setToastTimer(el, opts && opts.undo ? 8000 : 2600);
}

function offerUndo(label, snapshot) {
  undoStack.push({ label: String(label || 'item'), snapshot });
  if (undoStack.length > 10) undoStack.shift();
  const el = document.getElementById('toast');
  if (el && el.classList.contains('show')) {
    addUndoButton(el);
    setToastTimer(el, 8000);
  } else {
    toast(label, { undo: true });
  }
}

function undoDelete() {
  const slot = undoStack.pop();
  if (!slot) return;
  state = slot.snapshot;
  saveState(state);
  render();
  const restored = slot.label.replace(/ (deleted|removed|cleared)$/i, ' restored');
  toast(restored === slot.label ? `Undone · ${slot.label}` : restored);
}

/* ------------------------------------------------------------------ timer */

function modeSeconds(mode) {
  const m = mode === 'short' ? state.timer.shortMin : mode === 'long' ? state.timer.longMin : state.timer.focusMin;
  return Math.max(1, Number(m) || 1) * 60;
}

function modeName(mode) {
  return mode === 'short' ? 'short break' : mode === 'long' ? 'long break' : 'focus';
}

function timerStartLabel() {
  if (timer.running) return 'Pause';
  if (timer.leftSec < timer.totalSec) return 'Resume';
  return timer.mode === 'focus' ? 'Start focus' : 'Start break';
}

function timerStateLabel() {
  if (timer.running) return timer.mode === 'focus' ? 'Focusing' : 'On a break';
  return timer.leftSec < timer.totalSec ? 'Paused' : 'Ready';
}

function syncTimerDom() {
  const frac = timer.totalSec > 0 ? clamp(timer.leftSec / timer.totalSec, 0, 1) : 0;
  document.querySelectorAll('[data-timer-display]').forEach((el) => { el.textContent = formatClock(timer.leftSec); });
  document.querySelectorAll('[data-timer-ring]').forEach((el) => { el.setAttribute('stroke-dashoffset', (TIMER_RING_C * (1 - frac)).toFixed(2)); });
  document.querySelectorAll('[data-timer-state]').forEach((el) => { el.textContent = timerStateLabel(); });
  document.querySelectorAll('[data-timer-start]').forEach((el) => { el.textContent = timerStartLabel(); });
}

// Live clock tile: update the time, date, week and analog hands each second.
function syncClockDom() {
  const now = new Date();
  document.querySelectorAll('[data-clock-display]').forEach((wrap) => {
    const parts = clockTimeParts(now, wrap.dataset.clockFormat || '12h', wrap.dataset.clockShowSeconds === '1');
    const main = wrap.querySelector('[data-clock-main]');
    if (main) main.textContent = parts.main;
    const sec = wrap.querySelector('[data-clock-sec]');
    if (sec) sec.textContent = `:${parts.seconds || '00'}`;
    const per = wrap.querySelector('[data-clock-period]');
    if (per) per.textContent = parts.period;
  });
  document.querySelectorAll('[data-clock-date-display]').forEach((el) => {
    el.textContent = formatClockDate(now, el.dataset.clockDateFormat || 'long');
  });
  const angles = clockAngles(now);
  document.querySelectorAll('[data-clock-hand]').forEach((el) => {
    const key = el.dataset.clockHand;
    if (angles[key] != null) el.setAttribute('transform', `rotate(${angles[key]} 50 50)`);
  });
  document.querySelectorAll('[data-clock-week]').forEach((el) => { el.textContent = `Week ${clockWeek(now)}`; });
}

function stopTicker() {
  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
  }
}

function startTicker() {
  if (intervalId) return;
  intervalId = setInterval(() => {
    if (!timer.running) {
      stopTicker();
      return;
    }
    const left = Math.max(0, Math.ceil((timer.endsAt - Date.now()) / 1000));
    if (left <= 0) {
      finishTimer();
      return;
    }
    timer.leftSec = left;
    syncTimerDom();
  }, 250);
}

function setTimerMode(mode) {
  stopTicker();
  timer.mode = mode === 'short' || mode === 'long' ? mode : 'focus';
  timer.running = false;
  timer.endsAt = 0;
  timer.totalSec = modeSeconds(timer.mode);
  timer.leftSec = timer.totalSec;
}

function startTimer() {
  if (timer.running) { pauseTimer(); return; }
  if (timer.leftSec <= 0) {
    timer.totalSec = modeSeconds(timer.mode);
    timer.leftSec = timer.totalSec;
  }
  timer.endsAt = Date.now() + timer.leftSec * 1000;
  timer.running = true;
  startTicker();
  render();
  syncTimerDom();
}

function pauseTimer() {
  const remaining = Math.max(0, Math.round((timer.endsAt - Date.now()) / 1000));
  if (remaining <= 0) { finishTimer(); return; }
  timer.leftSec = remaining;
  timer.running = false;
  timer.endsAt = 0;
  stopTicker();
  render();
}

function resetTimer() {
  stopTicker();
  timer.running = false;
  timer.endsAt = 0;
  timer.totalSec = modeSeconds(timer.mode);
  timer.leftSec = timer.totalSec;
  render();
}

function skipTimer() {
  stopTicker();
  timer.running = false;
  timer.endsAt = 0;
  const cycle = Number(state.timer.cycle) || 0;
  const next = timer.mode === 'focus' ? (cycle + 1 >= 4 ? 'long' : 'short') : 'focus';
  setTimerMode(next);
  render();
  toast(`Switched to ${modeName(next)}.`);
}

function finishTimer() {
  stopTicker();
  timer.running = false;
  timer.endsAt = 0;
  timer.leftSec = 0;
  if (timer.mode === 'focus') {
    const mins = Math.max(1, Number(state.timer.focusMin) || 25);
    const subj = subjectOf(state, timer.subject);
    const now = new Date().toISOString();
    state.sessions = state.sessions || [];
    state.sessions.push({ id: uid('s'), subject: timer.subject, minutes: mins, at: now });
    state.history = state.history || [];
    state.history.unshift({ id: uid('h'), at: now, kind: 'focus', text: `Focus session · ${mins} min ${subj.name}` });
    const completed = (Number(state.timer.cycle) || 0) + 1;
    if (completed >= 4) {
      state.timer.cycle = 0;
      setTimerMode('long');
      toast(`Focus session logged · ${mins} min ${subj.name}. Long break next.`);
    } else {
      state.timer.cycle = completed;
      setTimerMode('short');
      toast(`Focus session logged · ${mins} min ${subj.name}. Short break next.`);
    }
    saveState(state);
  } else {
    setTimerMode('focus');
    toast('Break over. Ready for the next focus session.');
  }
  render();
  syncTimerDom();
}

function setTimerSubject(id) {
  timer.subject = id || defaultSubj;
  render();
}

function setTimerSetting(key, raw) {
  const limits = { focusMin: 180, shortMin: 60, longMin: 120 };
  if (!(key in limits)) return;
  const n = clamp(Math.round(Number(raw) || 0), 1, limits[key]);
  state.timer[key] = n;
  saveState(state);
  const map = { focusMin: 'focus', shortMin: 'short', longMin: 'long' };
  if (!timer.running && map[key] === timer.mode) {
    timer.totalSec = modeSeconds(timer.mode);
    timer.leftSec = timer.totalSec;
  }
  render();
}

/* --------------------------------------------------------------- dialogs */

function openDialog(id) {
  const d = document.getElementById(id);
  if (!d || d.open) return;
  try { d.showModal(); } catch (err) { d.setAttribute('open', ''); }
}

function closeDialog(id) {
  const d = document.getElementById(id);
  if (d && d.open) d.close();
}

function openCapture(type) {
  ui.captureType = type || 'task';
  const dlg = document.getElementById('capture-dialog');
  if (!dlg) return;
  dlg.innerHTML = captureDialogHtml({ state, ui, todayKey, timer, review: app.review });
  openDialog('capture-dialog');
  setTimeout(() => {
    const first = dlg.querySelector('input:not([type="hidden"]):not([disabled]), textarea, select');
    if (first) first.focus();
  }, 30);
}

function openQuickCapture() {
  const dlg = document.getElementById('quick-dialog');
  if (!dlg) return;
  dlg.innerHTML = quickCaptureDialogHtml({ state, ui, todayKey, timer, review: app.review });
  openDialog('quick-dialog');
  setTimeout(() => {
    const input = dlg.querySelector('input[name="text"]');
    if (input) input.focus();
  }, 30);
}

function openTheme() {
  const dlg = document.getElementById('theme-dialog');
  if (!dlg) return;
  dlg.innerHTML = themeDialogHtml({ state, ui, todayKey, timer, review: app.review });
  openDialog('theme-dialog');
}

function saveStats() {
  ui.statLinks = normalizeStatLinks(ui.statLinks);
  saveStatLinks(ui.statLinks);
}

function openStatEditor() {
  const dlg = document.getElementById('stat-dialog');
  if (!dlg) return;
  dlg.innerHTML = statDialogHtml({ state, ui, todayKey, timer, review: app.review });
  openDialog('stat-dialog');
}

function openItem(itemId) {
  const dlg = document.getElementById('item-dialog');
  if (!dlg || !itemId) return;
  const html = itemDialogHtml({ state, ui, todayKey, timer, review: app.review }, itemId);
  if (!html) return;
  ui.itemId = itemId;
  dlg.innerHTML = html;
  openDialog('item-dialog');
}

function openNewItem(day, hour) {
  const dlg = document.getElementById('item-dialog');
  if (!dlg) return;
  ui.itemId = null;
  dlg.innerHTML = itemDialogHtml({ state, ui, todayKey, timer, review: app.review }, null, { day, hour });
  openDialog('item-dialog');
  setTimeout(() => {
    const first = dlg.querySelector('input[name="title"]');
    if (first) first.focus();
  }, 30);
}

function openObject(type, id) {
  const dlg = document.getElementById('object-dialog');
  if (!dlg || !type || !id) return;
  const html = objectDialogHtml({ state, ui, todayKey, timer, review: app.review }, type, id);
  if (!html) {
    toast('Item not found.');
    return;
  }
  ui.objectType = type;
  ui.objectId = id;
  dlg.innerHTML = html;
  openDialog('object-dialog');
}

function focusObject(type, id) {
  if (!type || !id) return;
  closeDialog('object-dialog');
  closeDialog('item-dialog');
  let target = null;
  if (type === 'task') {
    target = { view: 'tasks', ui: { taskFilter: 'all', taskSubject: 'all' }, selector: `[data-act="item-open"][data-id="task:${id}"]` };
  } else if (type === 'event') {
    const ev = ensurePlannerEvent(id);
    if (!ev) return;
    const day = ev.date || todayKey;
    target = { view: 'calendar', ui: { calSelected: day, calMonth: `${day.slice(0, 7)}-01`, calMode: 'day' }, selector: `.cal-event-row[data-id="event:${id}"]` };
  } else if (type === 'loose') {
    target = { view: 'library', ui: { libLadder: 'loose', libFilter: 'all' }, selector: `[data-act="obj-open"][data-id="${id}"]` };
  } else {
    const info = objectInfo(state, type, id);
    if (!info) {
      toast('Item not found.');
      return;
    }
    target = info.target;
  }
  if (!target) return;
  if (target.ui) Object.assign(ui, target.ui);
  if (target.view === 'flashcards') app.review = null;
  ui.itemId = null;
  ui.objectType = null;
  ui.objectId = null;
  go(target.view);
  if (target.selector) {
    setTimeout(() => {
      const el = document.querySelector(target.selector);
      if (!el) return;
      if (el.scrollIntoView) el.scrollIntoView({ block: 'center' });
      el.classList.add('obj-flash');
      setTimeout(() => el.classList.remove('obj-flash'), 1500);
    }, 70);
  }
}

function ensurePlannerEvent(id) {
  return ((state.planner && state.planner.events) || []).find((e) => e && e.id === id) || null;
}

function flashDashSpot(widgetId, slide) {
  const widget = document.querySelector(`.dash-pane[data-pane="${slide}"] .dash-widget[data-widget="${widgetId}"]`);
  if (!widget) return;
  widget.scrollIntoView({ block: 'center', inline: 'nearest', behavior: dashReduceMotion() ? 'auto' : 'smooth' });
  widget.classList.remove('dash-spot-flash');
  void widget.offsetWidth;
  widget.classList.add('dash-spot-flash');
  setTimeout(() => widget.classList.remove('dash-spot-flash'), 1600);
}

function followStat(target) {
  const spec = statTarget(target);
  if (!spec) {
    toast('This tile has no connection. Open Edit tiles to pick a spot.');
    return;
  }
  if (spec.kind === 'page') {
    const view = spec.id.slice(5);
    setView(view);
    if (view === 'today') {
      const main = document.getElementById('main');
      if (main) main.scrollTop = 0;
    }
    return;
  }
  if (spec.kind === 'ladder') {
    ui.libLadder = spec.id.slice(7);
    if (ui.dashEdit) ui.dashEdit = false;
    go('library');
    return;
  }
  const widgetId = spec.id.slice(5);
  if (widgetId === 'library') {
    ui.libLadder = 'workbench';
    if (ui.dashEdit) ui.dashEdit = false;
    go('library');
    return;
  }
  const layout = normalizeDashLayout(ui.dashLayout);
  const slide = layout.pages.findIndex((ids) => ids.includes(widgetId));
  if (slide < 0) {
    toast(`${spec.label} is not on a dashboard screen. Open Edit layout to add it back.`);
    return;
  }
  const alreadyToday = ui.view === 'today';
  const sameSlide = alreadyToday && ui.dashSlide === slide;
  if (!alreadyToday) {
    go('today');
    if (ui.dashSlide !== slide) setDashSlide(slide);
  } else if (ui.dashEdit) {
    ui.dashEdit = false;
    render();
    if (ui.dashSlide !== slide) setDashSlide(slide);
  } else if (ui.dashSlide !== slide) {
    setDashSlide(slide);
  }
  const delay = sameSlide ? 40 : dashReduceMotion() ? 60 : 460;
  setTimeout(() => flashDashSpot(widgetId, slide), delay);
}

function setTheme(id) {
  const theme = normalizeTheme(id);
  applyTheme(theme);
  saveTheme(theme);
  ui.theme = theme;
  render();
  const dlg = document.getElementById('theme-dialog');
  if (dlg && dlg.open) dlg.innerHTML = themeDialogHtml({ state, ui, todayKey, timer, review: app.review });
  const def = themeDef(theme);
  toast(`Theme set · ${def.name}`);
}

function openHistory() {
  const dlg = document.getElementById('history-dialog');
  if (!dlg) return;
  dlg.innerHTML = historyDialogHtml({ state, ui, todayKey, timer, review: app.review });
  openDialog('history-dialog');
  const body = dlg.querySelector('.dialog-body');
  if (body) body.scrollTop = 0;
}

function openSearch() {
  ui.searchQuery = '';
  const dlg = document.getElementById('search-dialog');
  if (!dlg) return;
  dlg.innerHTML = searchDialogHtml();
  const results = document.getElementById('search-results');
  if (results) results.innerHTML = searchResultsHtml({ state, ui, todayKey, timer, review: app.review }, '');
  openDialog('search-dialog');
  setTimeout(() => {
    const inp = document.getElementById('search-input');
    if (inp) {
      inp.value = '';
      inp.focus();
    }
  }, 30);
}

/* ---------------------------------------------------------------- render */

function render() {
  const ctx = { state, ui, todayKey, timer, review: app.review };
  const main = document.getElementById('main');
  const scroll = main ? main.scrollTop : 0;
  const activePane = document.querySelector('.dash-page .dash-pane.on');
  const paneScroll = activePane ? activePane.scrollTop : 0;
  const sidebar = document.getElementById('sidebar');
  const topbar = document.getElementById('topbar');
  const viewEl = document.getElementById('view');
  if (ui.view === 'today' && dashSettleCancel) dashSettleCancel();
  if (sidebar) sidebar.innerHTML = sidebarHtml(ctx);
  if (topbar) topbar.innerHTML = topbarHtml(ctx);
  if (viewEl) {
    viewEl.classList.toggle('view-wide', ui.view === 'today');
    viewEl.innerHTML = renderView(ctx);
  }
  document.body.classList.toggle('nav-open', Boolean(ui.navOpen));
  document.body.classList.toggle('nav-collapsed', Boolean(ui.navCollapsed));
  const desktopNav = window.innerWidth > 1040;
  const navShown = desktopNav ? !ui.navCollapsed : Boolean(ui.navOpen);
  if (sidebar) sidebar.inert = !navShown;
  const navToggle = document.getElementById('nav-toggle');
  if (navToggle) {
    navToggle.setAttribute('aria-expanded', String(navShown));
    navToggle.setAttribute('aria-label', navShown ? 'Hide sections' : 'Open sections');
    navToggle.title = navShown ? 'Hide sections' : 'Open sections';
  }
  const scrim = document.getElementById('sidebar-scrim');
  if (scrim) scrim.hidden = !ui.navOpen || desktopNav;
  if (main && main.scrollTop !== scroll) main.scrollTop = scroll;
  if (ui.view === 'today') {
    syncDashChrome(ui.dashSlide, { moveTrack: true });
    applyDashSizes();
    syncDashStatsScroll();
    requestAnimationFrame(syncDashStatsScroll);
    const pane = document.querySelector('.dash-page .dash-pane.on');
    if (pane && paneScroll) pane.scrollTop = paneScroll;
    sizeDashViewport();
    observeDashPanes();
  } else if (dashResizeObserver) {
    dashResizeObserver.disconnect();
    dashResizeObserver = null;
  }
  syncTimerDom();
  syncClockDom();
  if (ui.view === 'ai') {
    const box = document.getElementById('chat-scroll');
    if (box) box.scrollTop = box.scrollHeight;
  }
  if (ui.view === 'rooms' && ui.roomId && (ui.roomTab || 'chat') === 'chat') {
    const box = document.getElementById('room-chat-scroll');
    if (box) box.scrollTop = box.scrollHeight;
  }
  const meta = VIEW_META[ui.view] || VIEW_META.today;
  document.title = `${meta.title} · Dayplanner mockup`;
}

function viewFromHash() {
  const h = location.hash.replace(/^#\/?/, '').split(/[?/]/)[0];
  return VIEW_META[h] ? h : null;
}

function go(view) {
  if (!VIEW_META[view]) view = 'today';
  const changed = ui.view !== view;
  ui.view = view;
  ui.navOpen = false;
  if (view !== 'flashcards') {
    ui.deckId = null;
    app.review = null;
  }
  const want = `#${view}`;
  if (location.hash !== want) {
    try { location.hash = view; } catch (err) { /* ignore */ }
  }
  render();
  if (changed) {
    const main = document.getElementById('main');
    if (main) main.scrollTop = 0;
  }
}

function toggleNav() {
  if (window.innerWidth > 1040) {
    ui.navCollapsed = !ui.navCollapsed;
    try { window.localStorage.setItem(NAV_PREF_KEY, ui.navCollapsed ? '1' : '0'); } catch (err) { /* ignore */ }
  } else {
    ui.navOpen = !ui.navOpen;
  }
  render();
}

function saveDash() {
  saveDashLayout(ui.dashLayout);
}

let dashSettleCancel = null;
let dashSuppressClickUntil = 0;
let tlSuppressClickUntil = 0;
let dashResizeObserver = null;
const dashAutoScrollState = new WeakMap();
let dashAutoScrollRaf = 0;
let dashAutoScrollLast = 0;
let dashAutoScrollHoldUntil = 0;

function dashReduceMotion() {
  return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

// Slowly scroll overflowing dashboard tiles, pause while the tile is hovered,
// focused or scrolled by hand, then loop back to the top and start again.
function updateDashAutoScroll(now) {
  if (ui.view !== 'today' || document.hidden) {
    dashAutoScrollLast = 0;
    return;
  }
  const dt = dashAutoScrollLast ? Math.min(0.08, Math.max(0, (now - dashAutoScrollLast) / 1000)) : 0;
  dashAutoScrollLast = now;
  if (now < dashAutoScrollHoldUntil) return;
  const page = document.querySelector('.dash-page');
  if (!page || page.classList.contains('dash-editing') || document.querySelector('dialog[open]')) return;
  if (dashReduceMotion()) return;
  const els = page.querySelectorAll([
    '.dash-pane.on .dash-widget .dash-scroll',
    '.dash-pane.on .dash-widget .idea-list',
    '.dash-pane.on .dash-widget .trail',
    '.dash-pane.on .dash-widget .lib-tree',
    '.dash-pane.on .dash-widget .lib-cards',
    '.dash-pane.on .dash-widget .lib-ladder-list',
  ].join(','));
  els.forEach((el) => {
    const max = el.scrollHeight - el.clientHeight;
    let st = dashAutoScrollState.get(el);
    if (!st) {
      if (max <= 2) return;
      st = { expected: el.scrollTop, holdUntil: now + 2200, phase: 'down', retFrom: 0, retStart: 0, retDur: 0 };
      dashAutoScrollState.set(el, st);
      el.classList.add('dash-auto-moving');
    }
    if (max <= 2) return;
    if (st.expected > max + 0.5) st.expected = max;
    const top = el.scrollTop;
    if (Math.abs(top - st.expected) > 1.5) {
      st.expected = top;
      st.phase = 'down';
      st.holdUntil = now + 3200;
      return;
    }
    const widget = el.closest('.dash-widget');
    if (widget && (widget.matches(':hover') || widget.matches(':focus-within'))) {
      st.holdUntil = Math.max(st.holdUntil, now + 900);
      return;
    }
    if (st.phase === 'returning') {
      const t = Math.min(1, (now - st.retStart) / st.retDur);
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const next = st.retFrom * (1 - eased);
      el.scrollTop = next;
      st.expected = next;
      if (t >= 1) {
        el.scrollTop = 0;
        st.expected = 0;
        st.phase = 'down';
        st.holdUntil = now + 1600;
      }
      return;
    }
    if (now < st.holdUntil) return;
    if (st.phase === 'bottom') {
      st.phase = 'returning';
      st.retFrom = max;
      st.retStart = now;
      st.retDur = 650;
      return;
    }
    if (top >= max - 0.75) {
      el.scrollTop = max;
      st.expected = max;
      st.phase = 'bottom';
      st.holdUntil = now + 1800;
      return;
    }
    const next = Math.min(max, top + 24 * dt);
    el.scrollTop = next;
    st.expected = next;
  });
}

function startDashAutoScroll() {
  if (dashAutoScrollRaf) return;
  const step = (now) => {
    updateDashAutoScroll(now);
    dashAutoScrollRaf = requestAnimationFrame(step);
  };
  dashAutoScrollRaf = requestAnimationFrame(step);
}

function sizeDashViewport() {
  const vp = document.querySelector('.dash-page [data-dash-viewport]');
  if (!vp) return;
  const pane = vp.querySelector('.dash-pane.on') || vp.querySelector('.dash-pane');
  if (!pane) {
    vp.style.height = '';
    return;
  }
  const h = Math.ceil(pane.getBoundingClientRect().height);
  if (h > 0) vp.style.height = `${h}px`;
}

function observeDashPanes() {
  if (typeof ResizeObserver === 'undefined') return;
  const vp = document.querySelector('.dash-page [data-dash-viewport]');
  if (!vp) return;
  if (dashResizeObserver) dashResizeObserver.disconnect();
  dashResizeObserver = new ResizeObserver(() => sizeDashViewport());
  vp.querySelectorAll('.dash-pane').forEach((pane) => dashResizeObserver.observe(pane));
}

// Size each dashboard tile to its content on tablet and desktop. Tiles pack
// into a dense 12-column masonry grid, or stay in list order while editing.
// A height step adds or removes 40px of fixed height.
function applyDashSizes() {
  const page = document.querySelector('.dash-page');
  if (!page) return;
  const tileMode = window.innerWidth >= 761;
  // Narrow tablets and unfolded foldables use two columns so tiles stay readable:
  // quarter, third and half tiles become half width, wider tiles become full width.
  const twoCol = tileMode && window.innerWidth < 900;
  const editing = page.classList.contains('dash-editing');
  page.querySelectorAll('.dash-pane').forEach((pane) => {
    const widgets = Array.from(pane.querySelectorAll('.dash-widget'));
    widgets.forEach((w) => {
      const baseSpan = clamp(Math.round(Number(w.dataset.w) || 4), 3, 12);
      const span = twoCol ? (baseSpan <= 6 ? 6 : 12) : baseSpan;
      w.style.gridColumn = tileMode ? `span ${span}` : '';
      w.style.gridRow = '';
      w.style.gridRowEnd = '';
      w.classList.remove('has-custom-h');
      const card = w.querySelector(':scope > .card');
      if (card) card.style.height = '';
    });
    widgets.forEach((w) => {
      const steps = Math.round(Number(w.dataset.h) || 0);
      const card = w.querySelector(':scope > .card');
      if (!card || !steps) return;
      const natural = card.getBoundingClientRect().height;
      if (natural <= 0) return;
      const target = Math.max(TILE_MIN_H, Math.round(natural + steps * HEIGHT_STEP_PX));
      w.classList.add('has-custom-h');
      card.style.height = `${target}px`;
    });
    if (!tileMode || editing) return;
    widgets.forEach((w) => {
      const h = w.getBoundingClientRect().height;
      if (h > 0) w.style.gridRowEnd = `span ${Math.max(1, Math.ceil(h / 4))}`;
    });
  });
}

function syncDashStatsScroll() {
  const wrap = document.querySelector('[data-dash-stats]');
  if (!wrap) return;
  const view = wrap.querySelector('[data-dash-stats-view]');
  const prev = wrap.querySelector('.dash-stats-prev');
  const next = wrap.querySelector('.dash-stats-next');
  if (!view) return;
  const max = Math.max(0, view.scrollWidth - view.clientWidth);
  if (prev) prev.disabled = view.scrollLeft <= 1 || max <= 1;
  if (next) next.disabled = view.scrollLeft >= max - 1 || max <= 1;
  wrap.classList.toggle('can-scroll', max > 1);
}

function scrollDashStats(dir) {
  const view = document.querySelector('[data-dash-stats-view]');
  if (!view) return;
  const step = Math.max(170, Math.round(view.clientWidth * 0.85));
  view.scrollBy({ left: (Number(dir) < 0 ? -1 : 1) * step, behavior: dashReduceMotion() ? 'auto' : 'smooth' });
}

function syncDashChrome(index, opts = {}) {
  const layout = normalizeDashLayout(ui.dashLayout);
  const slides = layout.slides;
  const current = clamp(Math.floor(Number(index) || 0), 0, slides - 1);
  const page = document.querySelector('.dash-page');
  if (!page) return { slides, current, vp: null, track: null };
  const vp = page.querySelector('[data-dash-viewport]');
  const track = vp ? vp.querySelector('.dash-track') : null;
  if (track && opts.moveTrack) {
    track.style.setProperty('--dash-index', String(current));
    track.style.transform = '';
    if (opts.instant) {
      track.classList.add('no-anim');
      void track.offsetWidth;
      track.classList.remove('no-anim');
    }
  }
  if (vp) {
    vp.dataset.slide = String(current);
    vp.setAttribute('aria-label', `Dashboard screen ${current + 1} of ${slides}`);
  }
  page.querySelectorAll('.dash-dot').forEach((dot, i) => {
    const on = i === current;
    dot.classList.toggle('on', on);
    dot.setAttribute('aria-selected', on ? 'true' : 'false');
    dot.tabIndex = on ? 0 : -1;
  });
  page.querySelectorAll('.dash-pane').forEach((pane, i) => {
    const on = i === current;
    pane.classList.toggle('on', on);
    if (on) {
      pane.removeAttribute('aria-hidden');
      pane.removeAttribute('inert');
    } else {
      pane.setAttribute('aria-hidden', 'true');
      pane.setAttribute('inert', '');
    }
  });
  page.querySelectorAll('[data-act="dash-prev"]').forEach((btn) => { btn.disabled = current <= 0; });
  page.querySelectorAll('[data-act="dash-next"]').forEach((btn) => { btn.disabled = current >= slides - 1; });
  const count = page.querySelector('.dash-count');
  if (count) count.textContent = `Screen ${current + 1} of ${slides}`;
  return { slides, current, vp, track };
}

function afterDashMotion(track, done) {
  if (dashSettleCancel) dashSettleCancel();
  if (!track || dashReduceMotion()) {
    done();
    return;
  }
  let finished = false;
  let timer = null;
  const finish = () => {
    if (finished) return;
    finished = true;
    track.removeEventListener('transitionend', onEnd);
    clearTimeout(timer);
    if (dashSettleCancel === cancel) dashSettleCancel = null;
    done();
  };
  const onEnd = (ev) => {
    if (ev.target === track && ev.propertyName === 'transform') finish();
  };
  const cancel = () => {
    if (finished) return;
    finished = true;
    track.removeEventListener('transitionend', onEnd);
    clearTimeout(timer);
    if (dashSettleCancel === cancel) dashSettleCancel = null;
  };
  dashSettleCancel = cancel;
  track.addEventListener('transitionend', onEnd);
  timer = setTimeout(finish, 520);
}

function applyDashSlide(index, opts = {}) {
  const layout = normalizeDashLayout(ui.dashLayout);
  ui.dashLayout = layout;
  const target = clamp(Math.floor(Number(index) || 0), 0, layout.slides - 1);
  const vp = ui.view === 'today' ? document.querySelector('.dash-page [data-dash-viewport]') : null;
  const track = vp ? vp.querySelector('.dash-track') : null;
  if (!vp || !track) {
    ui.dashSlide = target;
    if (ui.view === 'today') render();
    return;
  }
  const reduce = dashReduceMotion();
  if (dashSettleCancel) dashSettleCancel();
  track.classList.remove('dragging');
  vp.classList.remove('is-dragging');
  if (opts.lockStart && track.style.transform) void track.offsetWidth;
  // A new screen starts at the top of the page, not where the old screen ended.
  if (ui.dashSlide !== target) {
    const main = document.getElementById('main');
    if (main) main.scrollTop = 0;
  }
  ui.dashSlide = target;
  syncDashChrome(target, { moveTrack: true, instant: reduce });
  if (reduce) {
    sizeDashViewport();
    return;
  }
  afterDashMotion(track, () => sizeDashViewport());
}

function setDashSlide(index) {
  const layout = normalizeDashLayout(ui.dashLayout);
  ui.dashLayout = layout;
  const next = clamp(Math.floor(Number(index) || 0), 0, layout.slides - 1);
  if (next === ui.dashSlide) return;
  applyDashSlide(next);
}

function setView(view) {
  if (!VIEW_META[view]) return;
  if (view === 'flashcards') {
    ui.deckId = null;
    app.review = null;
  }
  if (view === 'rooms') {
    ui.roomId = null;
    ui.roomTab = 'chat';
    ui.docId = null;
  }
  go(view);
}

function resetDemo() {
  stopTicker();
  state = resetState();
  saveState(state);
  Object.assign(ui, {
    view: 'today',
    navOpen: false,
    calMonth: `${todayKey.slice(0, 7)}-01`,
    calSelected: todayKey,
    calMode: 'month',
    daySelected: todayKey,
    dayMonth: `${todayKey.slice(0, 7)}-01`,
    weekSelected: startOfWeek(todayKey),
    trackTab: 'overview',
    boardSubject: 'all',
    lifeTab: 'goals',
    visionFilter: 'all',
    habitMonth: '',
    ideaView: 'waiting',
    ideaJoinId: null,
    ideaEditId: null,
    ideaMoveId: null,
    ideaFocusId: null,
    dashLayout: defaultDashLayout(),
    statLinks: defaultStatLinks(),
    statGroup: 'dash',
    dashSlide: 0,
    dashEdit: false,
    clockSetup: false,
    dashCalMonth: `${todayKey.slice(0, 7)}-01`,
    dashCalDay: todayKey,
    dashCalMode: 'month',
    dashCalThoughtId: null,
    itemId: null,
    objectType: null,
    objectId: null,
    tlNotice: '',
    libFilter: 'all',
    libLadder: 'workbench',
    reminders: true,
    taskFilter: 'open',
    taskSubject: 'all',
    noteId: (state.notes[0] && state.notes[0].id) || null,
    noteQuery: '',
    noteTag: '__all',
    deckId: null,
    deckTag: '__all',
    videoPlaylist: 'All',
    videoQuery: '',
    assumed: 80,
    aiPending: false,
    captureType: 'task',
    quickType: 'scrap',
    searchQuery: '',
    roomId: null,
    roomTab: 'chat',
    docId: null,
  });
  saveDash();
  saveStats();
  app.review = null;
  undoStack.length = 0;
  timer.subject = (state.subjects[0] && state.subjects[0].id) || '';
  setTimerMode('focus');
  toast('Demo data reset');
  go('today');
}

const app = {
  get state() { return state; },
  ui,
  todayKey,
  timer,
  review: null,
  save() { saveState(state); },
  render,
  go,
  setView,
  toast,
  openCapture,
  openQuickCapture,
  openHistory,
  openSearch,
  openTheme,
  setTheme,
  openItem,
  openNewItem,
  openObject,
  focusObject,
  openStatEditor,
  saveStats,
  followStat,
  openDialog,
  closeDialog,
  startTimer,
  resetTimer,
  skipTimer,
  setTimerMode,
  setTimerSubject,
  setTimerSetting,
  resetDemo,
  offerUndo,
  undoDelete,
  saveDash,
  toggleNav,
  setDashSlide,
  scrollDashStats,
  syncDashStatsScroll,
};

/* ---------------------------------------------------------------- events */

function bindEvents() {
  document.addEventListener('click', (e) => {
    const t = e.target;
    if (!t || !t.closest) return;
    const nav = t.closest('[data-nav]');
    if (nav) {
      e.preventDefault();
      setView(nav.dataset.nav);
      return;
    }
    const cmd = t.closest('[data-cmd]');
    if (cmd) {
      handleCmd(app, cmd);
      return;
    }
    const act = t.closest('[data-act]');
    if (act) {
      e.preventDefault();
      handleClick(app, act);
    }
  });

  document.addEventListener('submit', (e) => {
    const form = e.target.closest ? e.target.closest('form[data-form]') : null;
    if (!form) return;
    e.preventDefault();
    handleSubmit(app, form);
  });

  document.addEventListener('input', (e) => {
    const t = e.target;
    if (!t) return;
    if (t.matches('input, textarea') || t.id === 'note-body' || t.isContentEditable) handleInput(app, t);
  });

  document.addEventListener('change', (e) => {
    const t = e.target;
    if (t && t.matches && t.matches('input, select, textarea')) handleChange(app, t);
  });

  document.addEventListener('mousedown', (e) => {
    const t = e.target;
    if (t && t.closest && t.closest('.note-toolbar')) e.preventDefault();
  });

  document.addEventListener('dragstart', (e) => {
    const card = e.target && e.target.closest ? e.target.closest('[data-kb-task]') : null;
    if (!card) return;
    dragTaskId = card.dataset.kbTask || null;
    if (e.dataTransfer && dragTaskId) {
      e.dataTransfer.setData('text/plain', dragTaskId);
      e.dataTransfer.effectAllowed = 'move';
    }
    card.classList.add('dragging');
  });

  document.addEventListener('dragend', () => {
    dragTaskId = null;
    document.querySelectorAll('.kb-card.dragging').forEach((el) => el.classList.remove('dragging'));
    document.querySelectorAll('.kb-col.over').forEach((el) => el.classList.remove('over'));
  });

  document.addEventListener('dragover', (e) => {
    const col = e.target && e.target.closest ? e.target.closest('[data-kb-stage]') : null;
    if (!col) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
    document.querySelectorAll('.kb-col.over').forEach((el) => { if (el !== col) el.classList.remove('over'); });
    col.classList.add('over');
  });

  document.addEventListener('drop', (e) => {
    const col = e.target && e.target.closest ? e.target.closest('[data-kb-stage]') : null;
    if (!col) return;
    e.preventDefault();
    col.classList.remove('over');
    const id = dragTaskId || (e.dataTransfer && e.dataTransfer.getData('text/plain')) || '';
    const stage = col.dataset.kbStage || '';
    dragTaskId = null;
    document.querySelectorAll('.kb-card.dragging').forEach((el) => el.classList.remove('dragging'));
    if (id && stage) handleDrop(app, id, stage);
  });

  document.addEventListener('click', (e) => {
    if (performance.now() < dashSuppressClickUntil) {
      dashSuppressClickUntil = 0;
      e.preventDefault();
      e.stopPropagation();
    } else if (performance.now() < tlSuppressClickUntil) {
      tlSuppressClickUntil = 0;
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) {
      e.preventDefault();
      openSearch();
      return;
    }
    if (e.altKey && !e.ctrlKey && !e.metaKey && (e.code === 'KeyQ' || String(e.key).toLowerCase() === 'q')) {
      e.preventDefault();
      if (document.querySelector('dialog[open]')) return;
      openQuickCapture();
      return;
    }
    if (document.querySelector('dialog[open]')) return;
    if (e.key === 'Escape' && ui.navOpen && window.innerWidth <= 1040) {
      e.preventDefault();
      ui.navOpen = false;
      render();
      return;
    }
    const t = e.target;
    const typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
    if (ui.view === 'today' && !typing && !app.review && !e.altKey && !e.ctrlKey && !e.metaKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      const slides = normalizeDashLayout(ui.dashLayout).slides;
      if (slides > 1) {
        e.preventDefault();
        const cur = clamp(Number(ui.dashSlide) || 0, 0, slides - 1);
        const next = clamp(cur + (e.key === 'ArrowRight' ? 1 : -1), 0, slides - 1);
        const fromDot = t && t.closest && t.closest('.dash-dot');
        app.setDashSlide(next);
        if (fromDot) {
          const dot = document.querySelector(`.dash-dot[data-slide="${next}"]`);
          if (dot) dot.focus();
        }
        return;
      }
    }
    if (e.key === 'Enter' && !typing && t && t.matches && t.matches('.deck-card[data-act], .flashcard[data-act]')) {
      e.preventDefault();
      t.click();
      return;
    }
    const review = app.review;
    if (!review || !review.deckId || typing) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      app.review = null;
      ui.reviewing = false;
      render();
      return;
    }
    if (!review.queue.length) return;
    if (e.key === ' ' || e.code === 'Space') {
      if (t && t.closest && t.closest('button, a')) return;
      e.preventDefault();
      if (!review.flipped) {
        review.flipped = true;
        render();
      }
      return;
    }
    if (review.flipped && ['1', '2', '3', '4'].includes(e.key)) {
      const grade = { 1: 'again', 2: 'hard', 3: 'good', 4: 'easy' }[e.key];
      const btn = document.querySelector(`.grade-btn[data-grade="${grade}"]`);
      if (btn) {
        e.preventDefault();
        btn.click();
      }
    }
  });

  // Dashboard: fluid swipe pager. The track follows the pointer, resists at
  // the ends and settles on the nearest screen by distance or flick speed.
  let dashDrag = null;
  let dashWheel = null;
  let dashWheelTimer = null;

  function endDashMotion(track, vp, index, slides, dx, vx, width, cancelled) {
    const target = cancelled ? index : pagerTarget({ index, slides, dx, vx, width });
    track.classList.remove('dragging');
    vp.classList.remove('is-dragging');
    if (target !== index) {
      if (track.style.transform) void track.offsetWidth;
      applyDashSlide(target, { lockStart: true });
    } else if (track.style.transform) {
      void track.offsetWidth;
      track.style.transform = '';
    }
  }

  document.addEventListener('pointerdown', (e) => {
    if (ui.view !== 'today' || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const t = e.target;
    const vp = t && t.closest ? t.closest('[data-dash-viewport]') : null;
    if (!vp) return;
    if (t.closest('input, select, textarea, option, [contenteditable="true"], [data-dash-noswipe]')) return;
    const layout = normalizeDashLayout(ui.dashLayout);
    if (layout.slides < 2) return;
    const track = vp.querySelector('.dash-track');
    if (!track) return;
    if (dashSettleCancel) {
      dashSettleCancel();
      track.style.transform = '';
      sizeDashViewport();
    }
    if (dashWheel) {
      clearTimeout(dashWheelTimer);
      dashWheel = null;
      track.classList.remove('dragging');
      vp.classList.remove('is-dragging');
      track.style.transform = '';
    }
    dashDrag = {
      id: e.pointerId,
      vp,
      track,
      slides: layout.slides,
      width: vp.clientWidth || 1,
      index: clamp(Number(ui.dashSlide) || 0, 0, layout.slides - 1),
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastT: performance.now(),
      vx: 0,
      mode: 'pending',
    };
  });

  document.addEventListener('pointermove', (e) => {
    if (!dashDrag || e.pointerId !== dashDrag.id) return;
    const d = dashDrag;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (d.mode === 'pending') {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      if (Math.abs(dy) > Math.abs(dx) * 1.15) {
        d.mode = 'ignore';
        return;
      }
      d.mode = 'drag';
      d.track.classList.add('dragging');
      d.vp.classList.add('is-dragging');
      d.lastX = e.clientX;
      d.lastT = performance.now();
    }
    if (d.mode !== 'drag') return;
    if (e.cancelable) e.preventDefault();
    const now = performance.now();
    const dt = Math.max(1, now - d.lastT);
    const inst = (e.clientX - d.lastX) / dt;
    d.vx = d.vx * 0.4 + inst * 0.6;
    d.lastX = e.clientX;
    d.lastT = now;
    const edge = (d.index === 0 && dx > 0) || (d.index === d.slides - 1 && dx < 0);
    const offset = edge ? dx * 0.28 : dx;
    d.track.style.transform = `translate3d(${(-d.index * d.width + offset).toFixed(2)}px, 0, 0)`;
  });

  function finishPointerDrag(e, cancelled) {
    if (!dashDrag || e.pointerId !== dashDrag.id) return;
    const d = dashDrag;
    dashDrag = null;
    if (d.mode !== 'drag') return;
    dashSuppressClickUntil = performance.now() + 80;
    const idle = performance.now() - d.lastT > 90;
    const vx = cancelled || idle ? 0 : d.vx;
    const dx = cancelled ? 0 : e.clientX - d.startX;
    endDashMotion(d.track, d.vp, d.index, d.slides, dx, vx, d.width, cancelled);
  }
  document.addEventListener('pointerup', (e) => finishPointerDrag(e, false));
  document.addEventListener('pointercancel', (e) => finishPointerDrag(e, true));

  // Stat strip: Office-style < > page arrows on the tiles line, plus mouse
  // drag. Touch swipe and trackpad scroll work natively.
  let statsSwipe = null;
  document.addEventListener('pointerdown', (e) => {
    if (ui.view !== 'today' || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const t = e.target;
    if (!t || !t.closest) return;
    const view = t.closest('[data-dash-stats-view]');
    if (view && e.pointerType === 'mouse') {
      statsSwipe = { id: e.pointerId, view, startX: e.clientX, startLeft: view.scrollLeft, moved: false };
    }
  });
  document.addEventListener('pointermove', (e) => {
    if (!statsSwipe || e.pointerId !== statsSwipe.id) return;
    const swipe = statsSwipe;
    const dx = e.clientX - swipe.startX;
    if (!swipe.moved && Math.abs(dx) < 6) return;
    if (!swipe.moved) {
      swipe.moved = true;
      swipe.view.classList.add('dragging');
    }
    if (e.cancelable) e.preventDefault();
    swipe.view.scrollLeft = swipe.startLeft - dx;
  });
  function finishStatsPointer(e) {
    if (!statsSwipe || e.pointerId !== statsSwipe.id) return;
    const swipe = statsSwipe;
    statsSwipe = null;
    swipe.view.classList.remove('dragging');
    if (swipe.moved) {
      dashSuppressClickUntil = performance.now() + 80;
      syncDashStatsScroll();
    }
  }
  document.addEventListener('pointerup', finishStatsPointer);
  document.addEventListener('pointercancel', finishStatsPointer);
  document.addEventListener('scroll', (e) => {
    const t = e.target;
    if (t && t.matches && t.matches('[data-dash-stats-view]')) syncDashStatsScroll();
  }, true);

  document.addEventListener('pointerdown', (e) => {
    if (ui.view !== 'today') return;
    const t = e.target;
    if (t && t.closest && t.closest('.dash-page')) dashAutoScrollHoldUntil = performance.now() + 2500;
  }, true);

  // Trackpad or mouse horizontal swipe: follows the gesture and settles.
  function finishDashWheel() {
    if (!dashWheel) return;
    const w = dashWheel;
    dashWheel = null;
    const vx = performance.now() - w.lastT > 160 ? 0 : w.vx;
    endDashMotion(w.track, w.vp, w.index, w.slides, -w.acc, vx, w.width, false);
  }

  document.addEventListener('wheel', (e) => {
    if (ui.view !== 'today') return;
    // A hand scroll or trackpad swipe wins over the slow tile auto-scroll.
    dashAutoScrollHoldUntil = performance.now() + 2500;
    const t = e.target;
    const vp = t && t.closest ? t.closest('[data-dash-viewport]') : null;
    if (!vp) return;
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) * 1.2 || Math.abs(e.deltaX) < 2) return;
    const layout = normalizeDashLayout(ui.dashLayout);
    if (layout.slides < 2) return;
    const track = vp.querySelector('.dash-track');
    if (!track) return;
    e.preventDefault();
    if (!dashWheel || dashWheel.vp !== vp) {
      if (dashSettleCancel) dashSettleCancel();
      dashDrag = null;
      if (dashWheelTimer) clearTimeout(dashWheelTimer);
      track.classList.remove('dragging');
      vp.classList.remove('is-dragging');
      dashWheel = {
        vp,
        track,
        slides: layout.slides,
        width: vp.clientWidth || 1,
        index: clamp(Number(ui.dashSlide) || 0, 0, layout.slides - 1),
        acc: 0,
        lastT: performance.now(),
        vx: 0,
      };
      track.classList.add('dragging');
      vp.classList.add('is-dragging');
    }
    const w = dashWheel;
    const now = performance.now();
    const dt = Math.max(1, now - w.lastT);
    w.vx = w.vx * 0.4 + (-e.deltaX / dt) * 0.6;
    w.lastT = now;
    w.acc += e.deltaX;
    const rawDx = -w.acc;
    const edge = (w.index === 0 && rawDx > 0) || (w.index === w.slides - 1 && rawDx < 0);
    const dx = edge ? rawDx * 0.28 : rawDx;
    w.track.style.transform = `translate3d(${(-w.index * w.width + dx).toFixed(2)}px, 0, 0)`;
    if (dashWheelTimer) clearTimeout(dashWheelTimer);
    dashWheelTimer = setTimeout(finishDashWheel, 120);
  }, { passive: false });

  let wasDesktopNav = window.innerWidth > 1040;
  window.addEventListener('resize', () => {
    const isDesktopNav = window.innerWidth > 1040;
    if (isDesktopNav !== wasDesktopNav) {
      wasDesktopNav = isDesktopNav;
      if (isDesktopNav) ui.navOpen = false;
      render();
    }
    if (ui.view === 'today') {
      applyDashSizes();
      syncDashStatsScroll();
    }
    sizeDashViewport();
  });
  document.addEventListener('toggle', (e) => {
    if (ui.view !== 'today') return;
    const t = e.target;
    if (!t || !t.closest || !t.closest('.dash-page')) return;
    applyDashSizes();
    sizeDashViewport();
  }, true);

  // Week/day timeline: drag a timed block to move it or drag its bottom edge
  // to resize. Times snap to 15 minutes; drops save through actions.js.
  let tlDrag = null;
  document.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const t = e.target;
    const block = t && t.closest ? t.closest('.tl-main-wrap .tl:not(.tl-mini) .tl-block') : null;
    if (!block || block.closest('dialog')) return;
    const col = block.closest('.tl-col');
    const tl = block.closest('.tl');
    if (!col || !tl) return;
    const startMin = Number(block.dataset.start);
    const endMin = Number(block.dataset.end);
    if (!Number.isFinite(startMin) || !Number.isFinite(endMin)) return;
    const hourPx = parseFloat(getComputedStyle(tl).getPropertyValue('--tl-hour')) || 38;
    tlDrag = {
      id: e.pointerId,
      block,
      originCol: col,
      cols: Array.from(tl.querySelectorAll('.tl-col')),
      resize: Boolean(t.closest('.tl-resize')),
      startX: e.clientX,
      startY: e.clientY,
      startMin,
      endMin,
      initTop: parseFloat(block.style.top) || 0,
      initHeight: parseFloat(block.style.height) || 0,
      hourPx,
      moved: false,
      day: block.dataset.day || col.dataset.day || '',
      previewDay: block.dataset.day || col.dataset.day || '',
      newStart: startMin,
      newEnd: endMin,
    };
    if (tlDrag.resize) block.classList.add('resizing');
  });
  document.addEventListener('pointermove', (e) => {
    if (!tlDrag || e.pointerId !== tlDrag.id) return;
    const d = tlDrag;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (!d.moved && Math.hypot(dx, dy) < 6) return;
    if (!d.moved) {
      d.moved = true;
      d.block.classList.add('dragging');
    }
    if (e.cancelable) e.preventDefault();
    const deltaMin = Math.round((dy / d.hourPx) * 4) * 15;
    if (d.resize) {
      const newEnd = Math.min(23 * 60 + 59, Math.max(d.startMin + 15, d.endMin + deltaMin));
      const dh = ((newEnd - d.endMin) / 60) * d.hourPx;
      d.block.style.height = `${Math.max(20, d.initHeight + dh).toFixed(1)}px`;
      d.newStart = d.startMin;
      d.newEnd = newEnd;
      d.previewDay = d.day;
      return;
    }
    const dur = Math.min(d.endMin - d.startMin, 23 * 60 + 59);
    const newStart = Math.max(0, Math.min(23 * 60 + 59 - dur, d.startMin + deltaMin));
    d.newStart = newStart;
    d.newEnd = newStart + dur;
    let target = d.originCol;
    for (const c of d.cols) {
      const r = c.getBoundingClientRect();
      if (e.clientX >= r.left && e.clientX <= r.right) { target = c; break; }
    }
    d.previewDay = target.dataset.day || d.day;
    const dt = ((newStart - d.startMin) / 60) * d.hourPx;
    d.block.style.top = `${(d.initTop + dt).toFixed(1)}px`;
    const shiftX = target === d.originCol ? 0 : target.getBoundingClientRect().left - d.originCol.getBoundingClientRect().left;
    d.block.style.transform = shiftX ? `translateX(${shiftX.toFixed(1)}px)` : '';
  });
  function finishTlDrag(e) {
    if (!tlDrag || (e && e.pointerId !== tlDrag.id)) return;
    const d = tlDrag;
    tlDrag = null;
    d.block.classList.remove('dragging', 'resizing');
    if (!d.moved) return;
    tlSuppressClickUntil = performance.now() + 120;
    applyTimelineEdit(app, d.block.dataset.id || '', {
      day: d.previewDay || d.day,
      startMin: d.newStart,
      endMin: d.newEnd,
      resize: d.resize,
    });
  }
  document.addEventListener('pointerup', finishTlDrag);
  document.addEventListener('pointercancel', (e) => {
    if (!tlDrag || (e && e.pointerId !== tlDrag.id)) return;
    const d = tlDrag;
    tlDrag = null;
    d.block.classList.remove('dragging', 'resizing');
    d.block.style.top = `${d.initTop.toFixed(1)}px`;
    d.block.style.height = `${d.initHeight.toFixed(1)}px`;
    d.block.style.transform = '';
  });

  // Whiteboard: drag a sticky note, double-click to remove it. Positions are
  // kept as percentages of the board so they survive a render.
  document.addEventListener('pointerdown', (e) => {
    const t = e.target;
    const sticky = t && t.closest ? t.closest('#wb-board .sticky') : null;
    if (!sticky) return;
    if (t.closest('button')) return;
    const boardEl = document.getElementById('wb-board');
    if (!boardEl) return;
    const rect = boardEl.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return;
    const sRect = sticky.getBoundingClientRect();
    const offX = e.clientX - sRect.left;
    const offY = e.clientY - sRect.top;
    let moved = false;
    const move = (ev) => {
      const w = sticky.offsetWidth || 138;
      const h = sticky.offsetHeight || 80;
      const x = clamp(ev.clientX - rect.left - offX, 0, Math.max(0, rect.width - w));
      const y = clamp(ev.clientY - rect.top - offY, 0, Math.max(0, rect.height - h));
      const pctX = Math.min(66, (x / rect.width) * 100);
      const pctY = Math.min(80, (y / rect.height) * 100);
      sticky.style.left = `${pctX.toFixed(1)}%`;
      sticky.style.top = `${pctY.toFixed(1)}%`;
      sticky.dataset.pctX = pctX.toFixed(1);
      sticky.dataset.pctY = pctY.toFixed(1);
      moved = true;
    };
    const up = () => {
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', up);
      document.removeEventListener('pointercancel', up);
      if (!moved) return;
      dashSuppressClickUntil = performance.now() + 80;
      const room = (app.state.rooms || []).find((r) => r.id === app.ui.roomId);
      const note = room && (room.board || []).find((b) => b.id === sticky.dataset.sticky);
      if (!note) return;
      note.x = Number(sticky.dataset.pctX) || 0;
      note.y = Number(sticky.dataset.pctY) || 0;
      app.save();
    };
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', up);
    document.addEventListener('pointercancel', up);
  });

  document.addEventListener('dblclick', (e) => {
    const t = e.target;
    const sticky = t && t.closest ? t.closest('#wb-board .sticky') : null;
    if (!sticky) return;
    if (!window.confirm('Remove this sticky note?')) return;
    const room = (app.state.rooms || []).find((r) => r.id === app.ui.roomId);
    if (!room) return;
    const removed = (room.board || []).find((b) => b.id === sticky.dataset.sticky);
    if (!removed) return;
    room.board = room.board.filter((b) => b.id !== removed.id);
    if (removed.ideaId) {
      const idea = (app.state.ideas || []).find((i) => i.id === removed.ideaId);
      if (idea && idea.boardId === room.id) idea.boardId = null;
    }
    app.save();
    render();
    toast('Sticky note removed');
  });

  for (const id of ['capture-dialog', 'quick-dialog', 'history-dialog', 'search-dialog', 'theme-dialog', 'stat-dialog', 'item-dialog', 'object-dialog']) {
    const dlg = document.getElementById(id);
    if (!dlg) continue;
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) dlg.close();
    });
    if (id === 'stat-dialog') dlg.addEventListener('close', () => { if (ui.view === 'today') render(); });
    if (id === 'item-dialog') dlg.addEventListener('close', () => { ui.itemId = null; });
    if (id === 'object-dialog') dlg.addEventListener('close', () => { ui.objectType = null; ui.objectId = null; });
  }

  window.addEventListener('hashchange', () => {
    const v = viewFromHash();
    if (v && v !== ui.view) setView(v);
  });
}

function boot() {
  const initial = viewFromHash() || 'today';
  ui.view = initial;
  try { window.history.replaceState(null, '', `#${initial}`); } catch (err) { /* ignore */ }
  bindEvents();
  render();
  startDashAutoScroll();
  setInterval(syncClockDom, 1000);
  const main = document.getElementById('main');
  if (main) main.scrollTop = 0;
}

boot();
