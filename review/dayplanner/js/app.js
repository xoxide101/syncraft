// Dayplanner mockup boot: state, render loop, dialogs, timer and routing.

import { dateKey, clamp, uid, startOfWeek } from './logic.js';
import { loadState, saveState, resetState } from './store.js';
import {
  VIEW_META, renderView, sidebarHtml, topbarHtml, captureDialogHtml, historyDialogHtml, searchDialogHtml,
  searchResultsHtml, formatClock, subjectOf, themeDialogHtml,
} from './views.js';
import { loadTheme, saveTheme, applyTheme, normalizeTheme, themeDef } from './theme.js';
import { handleClick, handleSubmit, handleInput, handleChange, handleCmd, handleDrop } from './actions.js';
import { loadDashLayout, saveDashLayout, defaultDashLayout, normalizeDashLayout } from './dashboard.js';

const TIMER_RING_C = 2 * Math.PI * 110;

function $(sel, root = document) {
  return root.querySelector(sel);
}

let state = loadState();
const todayKey = dateKey();
const defaultSubj = (state.subjects[0] && state.subjects[0].id) || '';
const initialTheme = applyTheme(loadTheme());

const ui = {
  theme: initialTheme,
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
  dashLayout: loadDashLayout(),
  dashSlide: 0,
  dashEdit: false,
  dashCalMonth: `${todayKey.slice(0, 7)}-01`,
  dashCalDay: todayKey,
  dashCalThoughtId: null,
  libFilter: 'all',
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
  searchQuery: '',
  roomId: null,
  roomTab: 'chat',
  docId: null,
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

function openTheme() {
  const dlg = document.getElementById('theme-dialog');
  if (!dlg) return;
  dlg.innerHTML = themeDialogHtml({ state, ui, todayKey, timer, review: app.review });
  openDialog('theme-dialog');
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
  const sidebar = document.getElementById('sidebar');
  const topbar = document.getElementById('topbar');
  const viewEl = document.getElementById('view');
  if (sidebar) sidebar.innerHTML = sidebarHtml(ctx);
  if (topbar) topbar.innerHTML = topbarHtml(ctx);
  if (viewEl) {
    viewEl.classList.toggle('view-wide', ui.view === 'today');
    viewEl.innerHTML = renderView(ctx);
  }
  document.body.classList.toggle('nav-open', Boolean(ui.navOpen));
  const scrim = document.getElementById('sidebar-scrim');
  if (scrim) scrim.hidden = !ui.navOpen;
  if (main && main.scrollTop !== scroll) main.scrollTop = scroll;
  syncTimerDom();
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

function saveDash() {
  saveDashLayout(ui.dashLayout);
}

function setDashSlide(index) {
  const layout = normalizeDashLayout(ui.dashLayout);
  ui.dashLayout = layout;
  const next = clamp(Math.floor(Number(index) || 0), 0, layout.slides - 1);
  if (next === ui.dashSlide) return;
  ui.dashSlide = next;
  render();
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
    dashSlide: 0,
    dashEdit: false,
    dashCalMonth: `${todayKey.slice(0, 7)}-01`,
    dashCalDay: todayKey,
    dashCalThoughtId: null,
    libFilter: 'all',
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
    searchQuery: '',
    roomId: null,
    roomTab: 'chat',
    docId: null,
  });
  saveDash();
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
  openHistory,
  openSearch,
  openTheme,
  setTheme,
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
  setDashSlide,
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

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) {
      e.preventDefault();
      openSearch();
      return;
    }
    if (document.querySelector('dialog[open]')) return;
    const t = e.target;
    const typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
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

  // Dashboard: swipe left or right between screens.
  let dashSwipe = null;
  document.addEventListener('pointerdown', (e) => {
    if (ui.view !== 'today' || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const t = e.target;
    const vp = t && t.closest ? t.closest('[data-dash-viewport]') : null;
    if (!vp) return;
    if (t.closest('button, a, input, select, textarea, label, summary, [data-dash-noswipe]')) return;
    dashSwipe = { x: e.clientX, y: e.clientY, id: e.pointerId };
  });
  document.addEventListener('pointerup', (e) => {
    if (!dashSwipe || e.pointerId !== dashSwipe.id) return;
    const dx = e.clientX - dashSwipe.x;
    const dy = e.clientY - dashSwipe.y;
    dashSwipe = null;
    if (Math.abs(dx) < 55 || Math.abs(dx) < Math.abs(dy) * 1.3) return;
    const slides = normalizeDashLayout(ui.dashLayout).slides;
    const next = clamp((Number(ui.dashSlide) || 0) + (dx < 0 ? 1 : -1), 0, slides - 1);
    if (next !== ui.dashSlide) setDashSlide(next);
  });
  document.addEventListener('pointercancel', () => { dashSwipe = null; });

  // Whiteboard: drag a sticky note, double-click to remove it. Positions are
  // kept as percentages of the board so they survive a render.
  document.addEventListener('pointerdown', (e) => {
    const t = e.target;
    const sticky = t && t.closest ? t.closest('#wb-board .sticky') : null;
    if (!sticky) return;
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
      const pctY = Math.min(72, (y / rect.height) * 100);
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
    const before = (room.board || []).length;
    room.board = (room.board || []).filter((b) => b.id !== sticky.dataset.sticky);
    if (room.board.length === before) return;
    app.save();
    render();
    toast('Sticky note removed');
  });

  for (const id of ['capture-dialog', 'history-dialog', 'search-dialog', 'theme-dialog']) {
    const dlg = document.getElementById(id);
    if (!dlg) continue;
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) dlg.close();
    });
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
  const main = document.getElementById('main');
  if (main) main.scrollTop = 0;
}

boot();
