// Dayplanner mockup boot: state, render loop, dialogs, timer and routing.

import { dateKey, clamp, uid, startOfWeek, esc } from './logic.js?v=20261221b';
import { loadState, saveState, resetState } from './store.js?v=20261221b';
import {
  VIEW_META, renderView, sidebarHtml, topbarHtml, captureDialogHtml, quickCaptureDialogHtml, historyDialogHtml, searchDialogHtml,
  searchResultsHtml, formatClock, subjectOf, themeDialogHtml, itemDialogHtml, objectDialogHtml, recordEditDialogHtml, phoneTileDialogHtml,
} from './views.js?v=20261221b';
import { normalizeNavGroup, navGroupOf } from './views-core.js?v=20261221b';
import { objectInfo } from './objects.js?v=20261221b';
import { loadTheme, saveTheme, applyTheme, normalizeTheme, themeDef } from './theme.js?v=20261221b';
import {
  loadFrontEnds, saveFrontEnds, normalizeFrontEnd, normalizeFrontEndState, frontEndDef, frontStyleDef,
  frontEndForView, setFrontEndTheme, setFrontEndStyle, setFrontEndMatch, applyFrontEndLook,
} from './front-ends.js?v=20261221b';
import { handleClick, handleSubmit, handleInput, handleChange, handleCmd, handleDrop, applyTimelineEdit, recordBuilderUndo } from './actions.js?v=20261221b';
import {
  loadDashLayout, saveDashLayout, defaultDashLayout, normalizeDashLayout, pagerTarget, HEIGHT_STEP_PX, HEIGHT_MIN, HEIGHT_MAX, TILE_MIN_H,
  DASH_COLUMNS, setWidgetSize, setWidgetColumn, widgetMinW, placeWidget, packGrid, setDashWeatherPlace, widgetDef, tidyScreenSizes,
  screenEmptyRatio, DASH_KEY, DASH_VERSION, focusDashLayout, sortPageByPriority, saveTidySnapshot, tileAutoScrollStep,
} from './dashboard.js?v=20261221b';
import { icon } from './icons.js?v=20261221b';
import { fetchLiveWeather, searchWeatherPlace, normalizeWeather } from './weather.js?v=20261221b';
import { viewToday, tileSetupHtml, calculatorDialogHtml, tileTemplatesDialogHtml, tileBuilderDialogHtml } from './views-plan.js?v=20261221b';
import { getBuilderTile, builtinTileSpec, defaultBuilderTile, normalizeBuilderTile } from './tile-builder.js?v=20261221b';
import { calcInitial, calcPress, normalizeCalcState, calcKeyFromKeyboard } from './calculator.js?v=20261221b';
import {
  loadStatLinks, saveStatLinks, defaultStatLinks, normalizeStatLinks, statDialogHtml, statTarget,
} from './stat-links.js?v=20261221b';
import { clockTimeParts, formatClockDate, clockAngles, clockWeek } from './clocktile.js?v=20261221b';
import { resetTileTemplates, resolveTileTemplate } from './tile-templates.js?v=20261221b';
import { startViewFor } from './start-pref.js?v=20261221b';
import { loadPhoneTileConfig, resetPhoneTileConfig, normalizePhoneTileConfig, phoneTileComponent, phoneTileNeighbor, PHONE_TILE_HOLD_MS } from './phone-tiles.js?v=20261221b';
import { decodeTemplateShare } from './planner-templates.js?v=20261221b';
import { loadNeededUi, loadNeededViews } from './needed.js?v=20261221b';
import { dueReminders } from './reminders.js?v=20261221b';
import { loadRecordFilters, saveRecordFilters } from './record-model.js?v=20261221b';
import { GUEST, SELF, canEditRoom } from './permissions.js?v=20261221b';
import { installPhonePreviewDrag, installBuilderBlockDrag } from './drag-handlers.js?v=20261221b';

const TIMER_RING_C = 2 * Math.PI * 110;

function $(sel, root = document) {
  return root.querySelector(sel);
}

let state = loadState();
const todayKey = dateKey();
const defaultSubj = (state.subjects[0] && state.subjects[0].id) || '';
const initialTheme = applyTheme(loadTheme());
const bootFrontEnds = loadFrontEnds(undefined, initialTheme);
function dashNeedsAutoTidy() {
  try {
    const raw = JSON.parse(window.localStorage.getItem(DASH_KEY) || 'null');
    return !!(raw && typeof raw === 'object' && Number(raw.v) < DASH_VERSION);
  } catch (err) { return false; }
}
const bootDashNeedsTidy = dashNeedsAutoTidy();
const bootDashLayout = loadDashLayout();
const NAV_PREF_KEY = 'studyplanner.mock.nav.v1';
const TILE_ZOOM_MAX_W = 6;
function loadNavPrefs() {
  try {
    const raw = String(window.localStorage.getItem(NAV_PREF_KEY) || '');
    const [col, grp] = raw.split('|');
    return { collapsed: col === '1', group: normalizeNavGroup(grp) };
  } catch (err) {
    return { collapsed: false, group: 'all' };
  }
}
const bootNav = loadNavPrefs();
const bootNeeded = loadNeededUi();
const bootNeededViews = loadNeededViews();
const bootNeededView = bootNeededViews.views.find((v) => v.id === bootNeededViews.activeId) || null;
const bootRecordFilters = loadRecordFilters();
const bootGuest = (() => {
  try { return new URLSearchParams(location.search).get('guest') === '1'; } catch (err) { return false; }
})();

const ui = {
  theme: initialTheme,
  view: 'today',
  pageTrail: [],
  miniMode: 'mini',
  frontEnd: 'glance',
  frontEnds: bootFrontEnds,
  frontMenu: false,
  navOpen: false,
  navCollapsed: bootNav.collapsed,
  navGroup: bootNav.group,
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
  ideaTaskId: null,
  ideaFocusId: null,
  dashLayout: bootDashLayout,
  phoneTiles: loadPhoneTileConfig(),
  phoneTile: '',
  focusMode: false,
  expandedTile: null,
  focusPrevLayout: null,
  stackTabs: {},
  statLinks: loadStatLinks(),
  statGroup: 'dash',
  dashSlide: 0,
  dashEdit: false,
  tileSetup: null,
  tileZoom: null,
  tileTemplateEdit: null,
  tileTemplateDraft: null,
  tileTemplateSize: 'regular',
  builderEdit: '',
  builderDraft: null,
  builderSize: 'regular',
  builderUndo: [],
  backupSummary: null,
  sheetImport: null,
  neededKind: bootNeeded.kind,
  neededOpen: bootNeeded.open,
  neededViews: bootNeededViews.views,
  neededView: bootNeededView ? bootNeededView.id : '',
  neededCats: bootNeededView ? bootNeededView.cats.slice() : [],
  neededViewEdit: false,
  neededLayout: bootNeeded.layout || 'full',
  recordFilters: bootRecordFilters.views,
  recordFilter: bootRecordFilters.activeId,
  recordFilterSave: false,
  recordLastKey: '',
  recordUndo: null,
  recordsHelperReply: '',
  guestView: bootGuest,
  actor: bootGuest ? GUEST : SELF,
  neededItemEdit: null,
  neededCatEdit: null,
  workdaySlotDay: '',
  workdayReviewWeek: '',
  plannerMonth: '',
  plannerYear: '',
  customPageId: null,
  trackerTab: 'sleep',
  trackerDay: '',
  calculator: calcInitial(),
  weatherBusy: false,
  weatherError: '',
  dashCalMonth: `${todayKey.slice(0, 7)}-01`,
  dashCalDay: todayKey,
  dashCalMode: normalizeDashLayout(bootDashLayout).calMode,
  dashCalThoughtId: null,
  libFilter: 'all',
  libLadder: 'workbench',
  reminders: true,
  taskFilter: 'open',
  taskSubject: 'all',
  recordType: 'all',
  recordStatus: 'all',
  recordQuery: '',
  recordSelected: [],
  ownerView: 'all',
  recordEdit: null,
  noteId: (state.notes[0] && state.notes[0].id) || null,
  noteView: 'notebook',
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
  document.querySelectorAll('[data-timer-start]').forEach((el) => {
    const label = el.querySelector('[data-timer-label]') || el;
    label.textContent = timerStartLabel();
    el.setAttribute('aria-label', timerStartLabel());
    el.setAttribute('title', timerStartLabel());
  });
}

// Live clock tile: update the time, date, week and analog hands each second.
function syncClockDom() {
  const now = new Date();
  document.querySelectorAll('[data-clock-display]').forEach((wrap) => {
    const parts = clockTimeParts(now, wrap.dataset.clockFormat || '12h', wrap.dataset.clockShowSeconds === '1');
    const main = wrap.querySelector('[data-clock-main]');
    if (main) {
      const hourEl = main.querySelector('[data-clock-hour]');
      const minuteEl = main.querySelector('[data-clock-minute]');
      if (hourEl && minuteEl) {
        const [hour, minute] = String(parts.main || '').split(':');
        hourEl.textContent = hour || '';
        minuteEl.textContent = minute || '';
      } else {
        main.textContent = parts.main;
      }
    }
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

// Desktop alerts for due diary and workout reminders. In-page reminders show
// without this; browser notifications need permission from the Journal page.
const sentReminderKeys = new Set();
function checkReminderAlerts() {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
  for (const r of dueReminders(state, todayKey, new Date())) {
    const key = `${todayKey}:${r.id}:${r.time}`;
    if (sentReminderKeys.has(key)) continue;
    sentReminderKeys.add(key);
    try {
      // eslint-disable-next-line no-new
      new Notification(`Dayplanner · ${r.label}`, { body: r.text, tag: key });
    } catch (err) { /* ignore */ }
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

// Clone a dashboard card for the zoom dialog without its layout controls.
function cleanTileZoomCard(card) {
  const clone = card.cloneNode(true);
  clone.querySelectorAll('.tile-gear, .tile-setup, .tile-corner-tools, .tile-edit-bar, .tile-resize-handle, .tile-remove, .tile-drag').forEach((el) => el.remove());
  clone.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
  clone.classList.remove('tile-drop-before', 'tile-drop-after');
  return clone;
}

// The card for one dashboard widget. On the dashboard it comes from the live
// page. From another page (the Mini Map tiles) the dashboard is rendered fresh
// so the focused view can open there too. Stack children (plan, due, clock,
// timer) give their own card from the stack panes.
function tileZoomCard(id) {
  const live = document.querySelector(`.dash-page .dash-pane.on .dash-widget[data-widget="${id}"]`)
    || document.querySelector(`.dash-page .tile-stack-pane[data-stack-pane="${id}"]`)
    || document.querySelector(`.dash-page .dash-widget[data-widget="${id}"]`);
  if (live) {
    const liveCard = live.matches('.card') ? live : live.querySelector(':scope > .card');
    if (liveCard) return liveCard;
  }
  if (ui.view === 'today') return null;
  const box = document.createElement('div');
  box.innerHTML = viewToday({ state, ui: { ...ui, view: 'today', dashEdit: false, tileSetup: null, tileZoom: null, expandedTile: null }, todayKey, timer, review: app.review });
  const wrap = box.querySelector(`.dash-widget[data-widget="${id}"]`);
  if (wrap) {
    const card = wrap.querySelector(':scope > .card');
    if (card) return card;
  }
  const pane = box.querySelector(`.tile-stack-pane[data-stack-pane="${id}"]`);
  return pane ? pane.querySelector(':scope > .card') : null;
}

function renderTileZoom() {
  const dlg = document.getElementById('tile-zoom-dialog');
  if (!dlg || !ui.tileZoom) return;
  const id = ui.tileZoom;
  const card = tileZoomCard(id);
  if (!card) {
    closeDialog('tile-zoom-dialog');
    ui.tileZoom = null;
    return;
  }
  const title = (widgetDef(id) || {}).title || 'Tile';
  const clone = cleanTileZoomCard(card);
  dlg.setAttribute('aria-label', `${title} zoom`);
  const backHint = ui.view === 'today' ? 'your dashboard' : 'your tiles';
  dlg.innerHTML = `<div class="tile-zoom-shell today-page">
    <div class="tile-zoom-head">
      <div class="tile-zoom-heading"><span class="tile-zoom-kicker">Tile zoom</span><b>${esc(title)}</b></div>
      <button type="button" class="icon-btn" data-act="tile-zoom-close" aria-label="Close zoomed tile" title="Close">${icon('close', 16)}</button>
    </div>
    <div class="tile-zoom-stage">${clone.outerHTML}</div>
    <div class="tile-zoom-foot hint">Tap outside or press Esc to go back to ${backHint}.</div>
  </div>`;
}

function openTileZoom(widgetId) {
  const id = String(widgetId || '');
  if (!id || ui.dashEdit) return false;
  if (id === 'calculator') { openCalculator(); return true; }
  const openDlg = document.querySelector('dialog[open]');
  if (openDlg && openDlg.id !== 'tile-zoom-dialog') return false;
  const dlg = document.getElementById('tile-zoom-dialog');
  if (!dlg) return false;
  if (!tileZoomCard(id)) {
    toast('That widget is not on a dashboard screen.');
    return false;
  }
  ui.tileZoom = id;
  renderTileZoom();
  openDialog('tile-zoom-dialog');
  return true;
}

/* ------------------------------------------------------------ phone tiles */

function phoneTileConf(tileId) {
  const cfg = normalizePhoneTileConfig(ui.phoneTiles);
  const tile = cfg.tiles.find((t) => t.id === tileId);
  if (!tile) return null;
  return { tile, comp: phoneTileComponent(tile.component) || phoneTileComponent('plan') };
}

// Make the action bar under the phone tiles show the actions for one tile.
function syncPhoneTileBar(tile) {
  const bar = document.querySelector('[data-pt-actions]');
  if (!bar || !tile) return;
  const id = tile.dataset.tileId || '';
  if (!id) return;
  ui.phoneTile = id;
  const nameEl = bar.querySelector('[data-pt-actions-name]');
  const labelEl = tile.querySelector('.pt-label');
  const label = labelEl ? labelEl.textContent : id;
  const comp = tile.dataset.compTitle || '';
  if (nameEl) nameEl.textContent = comp ? `Tile: ${label} · ${comp}` : `Tile: ${label}`;
  bar.dataset.tile = id;
  bar.querySelectorAll('[data-act^="phone-tile-"]').forEach((btn) => { btn.dataset.tile = id; });
}

// Configure one phone tile: opened by a long press, the Configure button or C.
function openPhoneTileConfig(tileId) {
  const info = phoneTileConf(tileId);
  if (!info) return;
  const dlg = document.getElementById('phone-tile-dialog');
  if (!dlg) return;
  const tileEl = document.querySelector(`.pt-screen .pt-tile[data-tile-id="${info.tile.id}"]`);
  if (tileEl) syncPhoneTileBar(tileEl);
  ui.phoneTile = info.tile.id;
  dlg.innerHTML = phoneTileDialogHtml({ state, ui, todayKey, timer, review: app.review }, info.tile.id);
  openDialog('phone-tile-dialog');
}

// Expand one phone tile: open its dashboard widget in the focused tile view.
// Phone-only parts (habits, week strip, page map) open their full page instead.
function expandPhoneTile(tileId) {
  const info = phoneTileConf(tileId);
  if (!info) return false;
  const { comp } = info;
  if (!comp.extra) {
    if (openTileZoom(comp.id)) return true;
    setView(comp.page);
    return true;
  }
  if (comp.id === 'pageMap') {
    ui.miniMode = 'map';
    syncFrontEndLook();
    render();
    return true;
  }
  setView(comp.page);
  return true;
}

function openCalculator() {
  const openDlg = document.querySelector('dialog[open]');
  if (openDlg && openDlg.id !== 'calc-dialog') return;
  const dlg = document.getElementById('calc-dialog');
  if (!dlg) return;
  ui.tileZoom = null;
  dlg.innerHTML = calculatorDialogHtml({ state, ui, todayKey, timer, review: app.review });
  openDialog('calc-dialog');
}

function renderTileTemplates() {
  const dlg = document.getElementById('tile-templates-dialog');
  if (!dlg) return;
  dlg.innerHTML = tileTemplatesDialogHtml({ state, ui, todayKey, timer, review: app.review });
}

function openTileBuilder(id = '') {
  const target = String(id || '');
  ui.builderEdit = target;
  ui.builderSize = 'regular';
  ui.builderUndo = [];
  if (target && getBuilderTile(target)) ui.builderDraft = getBuilderTile(target);
  else if (target && builtinTileSpec(target)) ui.builderDraft = null;
  else {
    ui.builderEdit = '';
    ui.builderDraft = defaultBuilderTile({ id: 'tile-custom', title: 'Custom tile' });
  }
  renderTileBuilder();
  openDialog('tile-builder-dialog');
}

function renderTileBuilder() {
  const dlg = document.getElementById('tile-builder-dialog');
  if (!dlg) return;
  const editId = String(ui.builderEdit || '');
  let builtinPreview = '';
  if (editId && builtinTileSpec(editId)) {
    const widget = document.querySelector(`.dash-widget[data-widget="${editId}"]`);
    const card = widget && (widget.querySelector(':scope > .card') || widget.querySelector(':scope > :not(.tile-expand-close)'));
    if (card) builtinPreview = card.outerHTML;
  }
  dlg.innerHTML = tileBuilderDialogHtml({ state, ui, todayKey, timer, review: app.review }, builtinPreview);
}

function openTileTemplates(id = '') {
  const dlg = document.getElementById('tile-templates-dialog');
  if (!dlg) return;
  const target = String(id || '');
  if (target) {
    ui.tileTemplateEdit = target;
    ui.tileTemplateDraft = { title: '', icon: 'spark', head: true, tools: 'head', ...resolveTileTemplate(target) };
    ui.tileTemplateSize = 'regular';
  } else if (!ui.tileTemplateEdit) ui.tileTemplateEdit = '';
  if (!ui.tileTemplateDraft) {
    if (ui.tileTemplateEdit && ui.tileTemplateEdit !== '__new') {
      ui.tileTemplateDraft = { title: '', icon: 'spark', head: true, tools: 'head', ...resolveTileTemplate(ui.tileTemplateEdit) };
    } else if (ui.tileTemplateEdit === '__new') {
      ui.tileTemplateDraft = { title: '', icon: 'spark', head: true, tools: 'head' };
    }
  }
  renderTileTemplates();
  openDialog('tile-templates-dialog');
}

function updateCalcDom() {
  const calc = normalizeCalcState(ui.calculator);
  document.querySelectorAll('[data-calc-display]').forEach((el) => {
    el.textContent = calc.display;
    el.classList.toggle('error', calc.error);
  });
  document.querySelectorAll('[data-calc-expression]').forEach((el) => {
    el.textContent = calc.expression || '\u00a0';
  });
  const calcBtn = document.querySelector('.dash-page .dash-pane.on .dash-widget[data-widget="calculator"] .calc-tile-screen');
  if (calcBtn) calcBtn.setAttribute('aria-label', `Open calculator. Current result ${calc.display}`);
}

function calcKey(key) {
  if (!key) return;
  ui.calculator = calcPress(ui.calculator, key);
  updateCalcDom();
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

function openRecordEdit(type, id) {
  const dlg = document.getElementById('record-edit-dialog');
  if (!dlg || !type || !id) return;
  const html = recordEditDialogHtml({ state, ui, todayKey, timer, review: app.review }, type, id);
  if (!html) {
    toast('Item not found.');
    return;
  }
  closeDialog('search-dialog');
  dlg.innerHTML = html;
  openDialog('record-edit-dialog');
  setTimeout(() => {
    const first = dlg.querySelector('input[name="title"], input[type="date"]');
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

function refreshThemeDialog() {
  const dlg = document.getElementById('theme-dialog');
  if (dlg && dlg.open) dlg.innerHTML = themeDialogHtml({ state, ui, todayKey, timer, review: app.review });
}

function currentFront() {
  return frontEndForView(ui.view, ui.miniMode);
}

function ensureFrontEnds() {
  ui.frontEnds = normalizeFrontEndState(ui.frontEnds, normalizeTheme(ui.theme));
  return ui.frontEnds;
}

// Put the active front end's theme and style on the page and save the choice.
function syncFrontEndLook(frontId) {
  const fe = ensureFrontEnds();
  const active = normalizeFrontEnd(frontId || currentFront());
  const look = applyFrontEndLook(fe, active);
  if (ui.theme !== look.theme) {
    ui.theme = look.theme;
    saveTheme(look.theme);
  }
  if (active === 'core' && ui.view && ui.view !== 'today' && ui.view !== 'minimap' && VIEW_META[ui.view]) {
    fe.coreView = ui.view;
  }
  ui.frontEnd = active;
  fe.active = active;
  saveFrontEnds(fe);
  return look;
}

function setTheme(id) {
  const fe = ensureFrontEnds();
  const active = currentFront();
  const theme = normalizeTheme(id);
  ui.frontEnds = setFrontEndTheme(fe, active, theme);
  saveFrontEnds(ui.frontEnds);
  ui.theme = theme;
  saveTheme(theme);
  applyTheme(theme);
  ui.frontEnd = active;
  render();
  refreshThemeDialog();
  const def = themeDef(theme);
  toast(ui.frontEnds.match ? `Theme set for every front end · ${def.name}` : `Theme set · ${frontEndDef(active).name} · ${def.name}`);
}

function setFrontStyle(id) {
  const fe = ensureFrontEnds();
  const active = currentFront();
  ui.frontEnds = setFrontEndStyle(fe, active, id);
  saveFrontEnds(ui.frontEnds);
  const look = syncFrontEndLook(active);
  render();
  refreshThemeDialog();
  const name = frontStyleDef(look.style).name;
  toast(ui.frontEnds.match ? `Style set for every front end · ${name}` : `Style set · ${frontEndDef(active).name} · ${name}`);
}

function setFrontMatch(on) {
  const fe = ensureFrontEnds();
  const active = currentFront();
  ui.frontEnds = setFrontEndMatch(fe, !!on, active);
  saveFrontEnds(ui.frontEnds);
  syncFrontEndLook(active);
  render();
  refreshThemeDialog();
  toast(on ? 'All front ends match' : 'Front ends can use different themes and styles');
}

// Open a front end: Mini Map, Map, Glance or Core. Each one keeps its own
// theme and style, or shares them when Match is on.
function setFrontEnd(id) {
  const fe = ensureFrontEnds();
  const want = normalizeFrontEnd(id);
  if (want === 'core') {
    const last = fe.coreView;
    const view = VIEW_META[last] && last !== 'today' && last !== 'minimap' ? last : 'index';
    ui.miniMode = 'mini';
    ui.frontEnd = 'core';
    syncFrontEndLook('core');
    if (ui.view === view) render();
    else setView(view);
  } else {
    if (want === 'mini-map') ui.miniMode = 'mini';
    if (want === 'map') ui.miniMode = 'map';
    ui.frontEnd = want;
    syncFrontEndLook(want);
    const view = frontEndDef(want).view;
    if (ui.view === view) render();
    else setView(view);
  }
  refreshThemeDialog();
  toast(`Front end · ${frontEndDef(want).name}`);
}

// The corner section switch: open or close the list of front ends, and pick
// one from the list.
function toggleFrontMenu() {
  ui.frontMenu = !ui.frontMenu;
  render();
  if (ui.frontMenu) {
    const item = document.querySelector('#fe-sw-menu .fe-sw-item.on');
    if (item) item.focus({ preventScroll: true });
  }
}

function pickFrontEnd(id) {
  ui.frontMenu = false;
  setFrontEnd(id || 'glance');
}

// Pick any page from the corner section switch.
function pickFrontPage(id) {
  ui.frontMenu = false;
  const view = VIEW_META[id] ? id : 'today';
  if (view === 'minimap' && ui.view !== 'minimap') ui.miniMode = 'mini';
  setView(view);
}

function closeFrontMenu() {
  if (!ui.frontMenu) return;
  ui.frontMenu = false;
  const wrap = document.querySelector('.fe-sw');
  if (wrap) wrap.classList.remove('open');
  const btn = document.getElementById('fe-sw-btn');
  if (btn) btn.setAttribute('aria-expanded', 'false');
  const menu = document.getElementById('fe-sw-menu');
  if (menu) menu.hidden = true;
}

function openHistory() {
  const dlg = document.getElementById('history-dialog');
  if (!dlg) return;
  dlg.innerHTML = historyDialogHtml({ state, ui, todayKey, timer, review: app.review });
  openDialog('history-dialog');
  const body = dlg.querySelector('.dialog-body');
  if (body) body.scrollTop = 0;
}

function openSearch(query = '') {
  const q = String(query == null ? '' : query);
  ui.searchQuery = q;
  const dlg = document.getElementById('search-dialog');
  if (!dlg) return;
  dlg.innerHTML = searchDialogHtml();
  const results = document.getElementById('search-results');
  if (results) results.innerHTML = searchResultsHtml({ state, ui, todayKey, timer, review: app.review }, q);
  openDialog('search-dialog');
  setTimeout(() => {
    const inp = document.getElementById('search-input');
    if (inp) {
      inp.value = q;
      inp.focus();
      if (q) inp.select();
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
    syncTileTools();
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
  if (ui.tileZoom) renderTileZoom();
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

// Page trail for the Back crumb: the pages visited before the current one.
function pushPageTrail(from) {
  if (!VIEW_META[from]) return;
  const trail = Array.isArray(ui.pageTrail) ? ui.pageTrail.slice() : [];
  trail.push(from);
  if (trail.length > 40) trail.splice(0, trail.length - 40);
  ui.pageTrail = trail;
}

function go(view, opts = {}) {
  if (!VIEW_META[view]) view = 'today';
  if (view !== 'today' && ui.tileZoom) {
    closeDialog('tile-zoom-dialog');
    ui.tileZoom = null;
  }
  const changed = ui.view !== view;
  if (changed && !opts.keepTrail) pushPageTrail(ui.view);
  ui.view = view;
  ui.navOpen = false;
  if (ui.navGroup !== 'all') {
    const group = navGroupOf(view);
    if (group !== ui.navGroup) {
      ui.navGroup = group;
      saveNavPrefs();
    }
  }
  if (view !== 'flashcards') {
    ui.deckId = null;
    app.review = null;
  }
  syncFrontEndLook();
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

// Back one page: return to the page you came from. With no earlier page, go
// up to the Planner index (the Plan section home).
function goBack() {
  const trail = Array.isArray(ui.pageTrail) ? ui.pageTrail.slice() : [];
  while (trail.length && !VIEW_META[trail[trail.length - 1]]) trail.pop();
  const prev = trail.pop();
  ui.pageTrail = trail;
  go(prev || 'index', { keepTrail: true });
}

function saveNavPrefs() {
  try {
    window.localStorage.setItem(NAV_PREF_KEY, `${ui.navCollapsed ? '1' : '0'}|${normalizeNavGroup(ui.navGroup)}`);
  } catch (err) { /* ignore */ }
}

function setNavGroup(group) {
  const next = normalizeNavGroup(group);
  if (next === normalizeNavGroup(ui.navGroup)) return;
  ui.navGroup = next;
  saveNavPrefs();
  render();
}

function toggleNav() {
  if (window.innerWidth > 1040) {
    ui.navCollapsed = !ui.navCollapsed;
    saveNavPrefs();
  } else {
    ui.navOpen = !ui.navOpen;
  }
  render();
}

function saveDash() {
  saveDashLayout(ui.dashLayout);
}

function toggleFocusMode() {
  if (ui.focusMode) {
    if (ui.focusPrevLayout) ui.dashLayout = ui.focusPrevLayout;
    ui.focusPrevLayout = null;
    ui.focusMode = false;
    ui.dashSlide = 0;
    ui.dashEdit = false;
    ui.tileSetup = null;
    ui.expandedTile = null;
    toast('Focus screen closed');
  } else {
    ui.focusPrevLayout = normalizeDashLayout(ui.dashLayout);
    ui.dashLayout = focusDashLayout();
    ui.focusMode = true;
    ui.dashSlide = 0;
    ui.dashEdit = false;
    ui.tileSetup = null;
    ui.expandedTile = null;
    toast('Focus screen on · 5 priority tiles');
  }
  render();
}

// Put a corner gear in the corner with the least content under it.
function placeTileGear(card, corner) {
  if (!corner) return;
  const gear = corner.querySelector(':scope > .tile-gear');
  if (!gear) return;
  const cardRect = card.getBoundingClientRect();
  if (!cardRect.width || !cardRect.height) return;
  const size = 22;
  const inset = 4;
  const boxes = {
    tr: { left: cardRect.right - inset - size, top: cardRect.top + inset },
    br: { left: cardRect.right - inset - size, top: cardRect.bottom - inset - size },
    tl: { left: cardRect.left + inset, top: cardRect.top + inset },
    bl: { left: cardRect.left + inset, top: cardRect.bottom - inset - size },
  };
  const targets = card.querySelectorAll('button, input, select, a, .dash-clock-main, .dash-clock-date, .dash-clock-period, .timer-big, .timer-mode-chip, .timer-note, .w-now-main, .w-strip, .w-now-chips, .calc-tile-screen, .capture-grid, .dash-scroll');
  const rects = [];
  targets.forEach((el) => {
    if (el.closest('.tile-corner-tools, .tile-setup, .tile-edit-bar')) return;
    if (el === gear || el.contains(gear)) return;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return;
    rects.push(r);
  });
  let best = 'tr';
  let bestScore = Infinity;
  for (const [key, box] of Object.entries(boxes)) {
    let score = 0;
    for (const r of rects) {
      const ox = Math.max(0, Math.min(box.left + size, r.right) - Math.max(box.left, r.left));
      const oy = Math.max(0, Math.min(box.top + size, r.bottom) - Math.max(box.top, r.top));
      score += ox * oy;
    }
    if (score < bestScore - 0.5) { bestScore = score; best = key; }
  }
  corner.dataset.corner = best;
}

function placeAllTileGears() {
  document.querySelectorAll('.dash-widget > .card > .tile-corner-tools').forEach((corner) => {
    const card = corner.parentElement;
    if (card) placeTileGear(card, corner);
  });
}

// Add a tiny setup gear to every tile, and edit handles while laying out tiles.
function syncTileTools() {
  const page = document.querySelector('.dash-page');
  if (!page) return;
  const ctx = { state, ui, todayKey, timer, review: app.review };
  page.querySelectorAll('.dash-pane').forEach((pane) => {
    pane.querySelectorAll('.dash-widget').forEach((w) => {
      const id = w.dataset.widget;
      const card = w.querySelector(':scope > .card');
      if (!card) return;
      const head = card.querySelector(':scope > .card-head');
      const corner = card.querySelector(':scope > .tile-corner-tools');
      const toolsSlot = corner || head;
      const title = (widgetDef(id) || {}).title || id;
      if (toolsSlot && !toolsSlot.querySelector(':scope > .tile-gear')) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `tile-gear${ui.tileSetup === id ? ' is-on' : ''}`;
        btn.dataset.act = 'tile-setup';
        btn.dataset.widget = id;
        btn.title = `Set up ${title}`;
        btn.setAttribute('aria-label', `Set up ${title}`);
        btn.setAttribute('aria-expanded', ui.tileSetup === id ? 'true' : 'false');
        btn.innerHTML = icon('settings', 12);
        toolsSlot.appendChild(btn);
      }
      if (corner) placeTileGear(card, corner);
      if (ui.tileSetup === id && !card.querySelector(':scope > .tile-setup')) {
        const panel = document.createElement('div');
        panel.className = 'tile-setup';
        panel.innerHTML = tileSetupHtml(ctx, id);
        if (head) head.after(panel);
        else if (corner) corner.after(panel);
        else card.prepend(panel);
      }
      if (ui.dashEdit && !w.querySelector(':scope > .tile-edit-bar')) {
        const h = Math.round(Number(w.dataset.h) || 0);
        const bar = document.createElement('div');
        bar.className = 'tile-edit-bar';
        bar.innerHTML = `<button type="button" class="tile-drag" data-drag-widget="${id}" title="Hold and drag to move" aria-label="Move ${title}">${icon('grip', 12)}</button>
          <span class="tile-size-badge" data-size-badge>${w.dataset.w || DASH_COLUMNS / 2}/${DASH_COLUMNS}${h ? ` · ${h > 0 ? '+' : ''}${h}` : ''}</span>
          <button type="button" class="tile-remove" data-act="dash-remove" data-widget="${id}" title="Remove ${title}" aria-label="Remove ${title}">${icon('close', 10)}</button>`;
        w.appendChild(bar);
        const handle = document.createElement('span');
        handle.className = 'tile-resize-handle';
        handle.dataset.resizeWidget = id;
        handle.title = 'Drag to resize';
        handle.setAttribute('aria-hidden', 'true');
        w.appendChild(handle);
      }
    });
  });
}

let weatherReq = 0;

async function refreshWeather(placeArg, opts = {}) {
  const layout = normalizeDashLayout(ui.dashLayout);
  const place = placeArg || layout.weatherPlace;
  if (!place || !Number.isFinite(Number(place.lat)) || !Number.isFinite(Number(place.lon))) return false;
  if (ui.weatherBusy && !opts.force) return false;
  const reqId = ++weatherReq;
  ui.weatherBusy = true;
  ui.weatherError = '';
  if (ui.view === 'today' && !opts.silent) render();
  try {
    const data = await fetchLiveWeather(place);
    if (reqId !== weatherReq) return false;
    state.weather = normalizeWeather(data, state.weather);
    saveState(state);
    ui.weatherBusy = false;
    ui.weatherError = '';
    if (ui.view === 'today') render();
    return true;
  } catch (err) {
    if (reqId !== weatherReq) return false;
    ui.weatherBusy = false;
    ui.weatherError = 'Live weather needs a connection';
    if (ui.view === 'today') render();
    return false;
  }
}

async function findWeatherPlace(query) {
  const q = String(query || '').trim();
  if (!q || ui.weatherBusy) return;
  ui.weatherBusy = true;
  ui.weatherError = '';
  if (ui.view === 'today') render();
  try {
    const place = await searchWeatherPlace(q);
    if (!place) {
      ui.weatherBusy = false;
      ui.weatherError = 'Place not found';
      if (ui.view === 'today') render();
      toast('Place not found. Try a city name.');
      return;
    }
    ui.dashLayout = setDashWeatherPlace(ui.dashLayout, place);
    saveDash();
    ui.weatherBusy = false;
    const ok = await refreshWeather(place, { force: true });
    if (ok) toast(`Weather set to ${place.name}`);
  } catch (err) {
    ui.weatherBusy = false;
    ui.weatherError = 'Place search failed';
    if (ui.view === 'today') render();
    toast('Could not search for that place. Check the connection.');
  }
}

function locateWeather() {
  const geo = navigator.geolocation;
  if (!geo) {
    toast('Location is not available in this browser.');
    return;
  }
  if (ui.weatherBusy) return;
  ui.weatherBusy = true;
  if (ui.view === 'today') render();
  geo.getCurrentPosition(async (pos) => {
    const lat = Math.round(pos.coords.latitude * 10000) / 10000;
    const lon = Math.round(pos.coords.longitude * 10000) / 10000;
    const place = { id: `geo-${lat.toFixed(3)},${lon.toFixed(3)}`, name: 'My location', lat, lon };
    ui.dashLayout = setDashWeatherPlace(ui.dashLayout, place);
    saveDash();
    ui.weatherBusy = false;
    const ok = await refreshWeather(place, { force: true });
    if (ok) toast('Weather set to your location');
  }, (err) => {
    ui.weatherBusy = false;
    ui.weatherError = 'Location permission is off';
    if (ui.view === 'today') render();
    toast(err && err.code === 1 ? 'Location permission was denied.' : 'Could not get your location.');
  }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 });
}

let dashSettleCancel = null;
let dashSuppressClickUntil = 0;
let tlSuppressClickUntil = 0;
let phoneSuppressClickUntil = 0;
let dashResizeObserver = null;
const dashAutoScrollState = new WeakMap();
let dashAutoScrollRaf = 0;
let dashAutoScrollLast = 0;
let dashAutoScrollHoldUntil = 0;
let dashInputActiveUntil = 0;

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
    // Pause only for real actions: typing, clicking, wheel or touch. Hovering
    // or leaving the pointer on a tile never stops the slow scroll.
    if (now < dashInputActiveUntil) {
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
// into a 24-column masonry grid; on desktop each tile keeps its own column
// after a drag so other columns stay put. A height step adds or removes 24px.
function applyDashSizes() {
  const page = document.querySelector('.dash-page');
  if (!page) return;
  const tileMode = window.innerWidth >= 761;
  // Narrow tablets and unfolded foldables use two columns so tiles stay readable:
  // quarter, third and half tiles become half width, wider tiles become full width.
  const twoCol = tileMode && window.innerWidth < 900;
  const layout = normalizeDashLayout(ui.dashLayout);
  page.querySelectorAll('.dash-pane').forEach((pane) => {
    const widgets = Array.from(pane.querySelectorAll('.dash-widget'));
    const spans = new Map();
    widgets.forEach((w) => {
      const expanded = ui.expandedTile === w.dataset.widget;
      const baseSpan = clamp(Math.round(Number(w.dataset.w) || 6), widgetMinW(w.dataset.widget), DASH_COLUMNS);
      const span = expanded ? DASH_COLUMNS : (twoCol ? (baseSpan <= 12 ? 12 : DASH_COLUMNS) : baseSpan);
      spans.set(w, span);
      w.classList.toggle('is-expanded', expanded);
      w.style.gridColumn = tileMode ? `span ${span}` : '';
      w.style.gridRow = '';
      w.style.gridRowEnd = '';
      w.classList.remove('has-custom-h');
      const card = w.querySelector(':scope > .card');
      if (card) card.style.height = '';
    });
    widgets.forEach((w) => {
      if (ui.expandedTile === w.dataset.widget) return;
      const steps = Math.round(Number(w.dataset.h) || 0);
      const card = w.querySelector(':scope > .card');
      if (!card || !steps) return;
      const natural = card.getBoundingClientRect().height;
      if (natural <= 0) return;
      const target = Math.max(TILE_MIN_H, Math.round(natural + steps * HEIGHT_STEP_PX));
      w.classList.add('has-custom-h');
      card.style.height = `${target}px`;
    });
    if (!tileMode) return;
    const heights = new Map();
    widgets.forEach((w) => {
      const h = w.getBoundingClientRect().height;
      heights.set(w, Math.max(1, Math.ceil(h / 4)));
    });
    if (twoCol) {
      widgets.forEach((w) => { w.style.gridRowEnd = `span ${heights.get(w)}`; });
      return;
    }
    const dims = {};
    widgets.forEach((w) => {
      const saved = layout.sizes[w.dataset.widget] || {};
      dims[w.dataset.widget] = {
        w: spans.get(w),
        h: heights.get(w),
        ...(saved.x != null ? { x: saved.x } : {}),
      };
    });
    const pos = packGrid(widgets.map((w) => w.dataset.widget), dims, DASH_COLUMNS);
    widgets.forEach((w) => {
      const id = w.dataset.widget;
      const p = pos[id];
      const span = spans.get(w);
      w.style.gridColumn = `${p.x + 1} / span ${span}`;
      w.style.gridRow = `${p.row + 1} / span ${heights.get(w)}`;
    });
  });
}

function measureDashPane(pane) {
  if (!pane) return null;
  const grid = pane.querySelector('.dash-grid');
  if (!grid) return null;
  const gr = grid.getBoundingClientRect();
  if (!(gr.width > 0)) return null;
  const boxes = Array.from(grid.querySelectorAll(':scope > .dash-widget')).map((w) => {
    const r = w.getBoundingClientRect();
    const card = w.querySelector(':scope > .card');
    const cr = card ? card.getBoundingClientRect() : r;
    const saved = ui.dashLayout.sizes[w.dataset.widget] || {};
    return { id: w.dataset.widget, x: r.left - gr.left, y: r.top - gr.top, w: r.width, cardH: cr.height, h: Math.round(Number(saved.h) || 0) };
  });
  return { gridWidth: gr.width, boxes, emptyRatio: screenEmptyRatio(boxes, gr.width) };
}

// Stretch tiles on the active screen into empty space below or to the right.
function tidyDashScreen() {
  const pane = document.querySelector('.dash-page .dash-pane.on');
  const measured = measureDashPane(pane);
  if (!measured) return false;
  const res = tidyScreenSizes(ui.dashLayout, ui.dashSlide, measured.boxes, measured.gridWidth);
  if (!res.changed) return false;
  ui.dashLayout = res.layout;
  return true;
}

// Smart tidy: save a snapshot, sort the active screen by priority, then fill gaps.
function smartTidyDashScreen() {
  const pane = document.querySelector('.dash-page .dash-pane.on');
  if (!pane) return false;
  const before = normalizeDashLayout(ui.dashLayout);
  saveTidySnapshot(before, ui.dashSlide);
  ui.dashLayout = sortPageByPriority(before, ui.dashSlide);
  render();
  const measured = measureDashPane(document.querySelector('.dash-page .dash-pane.on'));
  if (measured) {
    const res = tidyScreenSizes(ui.dashLayout, ui.dashSlide, measured.boxes, measured.gridWidth);
    if (res.changed) ui.dashLayout = res.layout;
  }
  return true;
}

function toggleTileExpand(id) {
  if (!id) return;
  ui.expandedTile = ui.expandedTile === id ? null : id;
  render();
  if (ui.expandedTile === id) {
    const el = document.querySelector(`.dash-page .dash-pane.on .dash-widget[data-widget="${id}"]`);
    if (el && el.scrollIntoView) {
      try { el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (err) { /* ignore */ }
    }
  }
}

// One-time tidy for older saved layouts: only screens with large empty areas.
function autoTidyDashScreens() {
  const panes = Array.from(document.querySelectorAll('.dash-page .dash-pane'));
  let layout = normalizeDashLayout(ui.dashLayout);
  let changed = false;
  panes.forEach((pane, index) => {
    const measured = measureDashPane(pane);
    if (!measured || measured.emptyRatio < 0.2) return;
    const res = tidyScreenSizes(layout, index, measured.boxes, measured.gridWidth);
    if (res.changed) {
      layout = res.layout;
      changed = true;
    }
  });
  if (!changed) return false;
  ui.dashLayout = layout;
  return true;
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
    vp.setAttribute('aria-label', `Dashboard page ${current + 1} of ${slides}`);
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
  if (count) count.textContent = `Page ${current + 1} of ${slides}`;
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
    pageTrail: [],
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
    trackerTab: 'sleep',
    trackerDay: '',
    ideaView: 'waiting',
    ideaJoinId: null,
    ideaEditId: null,
    ideaMoveId: null,
    ideaFocusId: null,
    neededLayout: 'full',
    recordFilters: [],
    recordFilter: '',
    recordFilterSave: false,
    recordLastKey: '',
    recordUndo: null,
    recordsHelperReply: '',
    guestView: false,
    actor: SELF,
    dashLayout: defaultDashLayout(),
    phoneTiles: resetPhoneTileConfig(),
    phoneTile: '',
    statLinks: defaultStatLinks(),
    statGroup: 'dash',
    dashSlide: 0,
    dashEdit: false,
    tileSetup: null,
    tileZoom: null,
    tileTemplateEdit: null,
    calculator: calcInitial(),
    weatherBusy: false,
    weatherError: '',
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
    noteView: 'notebook',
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
  resetTileTemplates();
  app.review = null;
  undoStack.length = 0;
  timer.subject = (state.subjects[0] && state.subjects[0].id) || '';
  setTimerMode('focus');
  try { saveRecordFilters({ views: [], activeId: '' }); } catch (err) { /* storage blocked */ }
  toast('Demo data reset');
  go('today');
  refreshWeather(null, { force: true, silent: true });
}

const app = {
  get state() { return state; },
  ui,
  todayKey,
  timer,
  review: null,
  save() { saveState(state); },
  saveRecordFilters() {
    const saved = saveRecordFilters({ views: ui.recordFilters || [], activeId: ui.recordFilter || '' });
    ui.recordFilters = saved.views;
    if (!saved.views.some((v) => v.id === ui.recordFilter)) ui.recordFilter = '';
  },
  render,
  go,
  goBack,
  setView,
  toast,
  openCapture,
  openQuickCapture,
  openHistory,
  openSearch,
  openTheme,
  setTheme,
  setFrontStyle,
  setFrontMatch,
  setFrontEnd,
  toggleFrontMenu,
  pickFrontEnd,
  pickFrontPage,
  closeFrontMenu,
  openItem,
  openNewItem,
  openRecordEdit,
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
  toggleFocusMode,
  toggleTileExpand,
  tidyDashScreen,
  smartTidyDashScreen,
  toggleNav,
  setNavGroup,
  setDashSlide,
  scrollDashStats,
  syncDashStatsScroll,
  refreshWeather,
  findWeatherPlace,
  locateWeather,
  openTileZoom,
  openPhoneTileConfig,
  expandPhoneTile,
  openCalculator,
  openTileTemplates,
  renderTileTemplates,
  openTileBuilder,
  renderTileBuilder,
  calcKey,
};

/* ---------------------------------------------------------------- events */

function bindEvents() {
  // Phone tile presses: a long press configures the tile, a tap still opens
  // its page. The same actions work from the keys (see the keydown handler).
  let ptPress = null;
  let ptKeyHold = null;
  let ptKeyFired = null;
  function cancelPhoneTilePress() {
    if (!ptPress) return;
    clearTimeout(ptPress.timer);
    ptPress = null;
  }
  function cancelPhoneTileKeyHold() {
    if (!ptKeyHold) return;
    clearTimeout(ptKeyHold.timer);
    ptKeyHold = null;
  }

  document.addEventListener('click', (e) => {
    const t = e.target;
    if (!t || !t.closest) return;
    if (ui.view === 'today' && !ui.dashEdit && !document.querySelector('dialog[open]')) {
      const zoomWidget = t.closest('.dash-page .dash-pane.on .dash-widget');
      const zoomControl = t.closest('button, a, input, select, textarea, label, form, [data-act], [data-nav], [data-cmd]');
      const zoomCard = zoomWidget ? zoomWidget.querySelector(':scope > .card') : null;
      const zoomClickable = !zoomCard || zoomCard.dataset.tileClickable !== 'false';
      if (zoomWidget && zoomClickable && !zoomControl && Number(zoomWidget.dataset.w || 24) <= TILE_ZOOM_MAX_W) {
        e.preventDefault();
        openTileZoom(zoomWidget.dataset.widget);
        return;
      }
    }
    if (ui.frontMenu && !t.closest('.fe-sw')) closeFrontMenu();
    const nav = t.closest('[data-nav]');
    if (nav) {
      e.preventDefault();
      const dest = nav.dataset.nav;
      if (dest === 'minimap' && ui.view !== 'minimap') ui.miniMode = 'mini';
      setView(dest);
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
    handleSubmit(app, form, e.submitter || null);
  });

  document.addEventListener('input', (e) => {
    const t = e.target;
    if (!t) return;
    if (t.matches('input, textarea') || t.id === 'note-body' || t.isContentEditable) handleInput(app, t);
  });

  document.addEventListener('change', (e) => {
    const t = e.target;
    if (t && t.matches && t.matches('input, select, textarea')) handleChange(app, t, e);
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
    } else if (performance.now() < phoneSuppressClickUntil) {
      phoneSuppressClickUntil = 0;
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);

  document.addEventListener('pointerdown', (e) => {
    if (ui.view !== 'minimap') return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const tile = e.target && e.target.closest ? e.target.closest('.pt-screen .pt-tile') : null;
    if (!tile) return;
    cancelPhoneTilePress();
    syncPhoneTileBar(tile);
    const tileId = tile.dataset.tileId || '';
    if (!tileId) return;
    const press = { tile, pointerId: e.pointerId, x: e.clientX, y: e.clientY, timer: 0 };
    press.timer = setTimeout(() => {
      if (ptPress !== press) return;
      ptPress = null;
      phoneSuppressClickUntil = performance.now() + 600;
      syncPhoneTileBar(tile);
      openPhoneTileConfig(tileId);
    }, PHONE_TILE_HOLD_MS);
    ptPress = press;
  });
  document.addEventListener('pointermove', (e) => {
    if (!ptPress || e.pointerId !== ptPress.pointerId) return;
    if (Math.abs(e.clientX - ptPress.x) > 10 || Math.abs(e.clientY - ptPress.y) > 10) cancelPhoneTilePress();
  });
  document.addEventListener('pointerup', (e) => {
    if (ptPress && e.pointerId === ptPress.pointerId) cancelPhoneTilePress();
  });
  document.addEventListener('pointercancel', cancelPhoneTilePress);
  document.addEventListener('contextmenu', (e) => {
    if (e.target && e.target.closest && e.target.closest('.pt-screen .pt-tile')) e.preventDefault();
  });
  document.addEventListener('focusin', (e) => {
    const tile = e.target && e.target.closest ? e.target.closest('.pt-screen .pt-tile') : null;
    if (tile) syncPhoneTileBar(tile);
  });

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
    const calcDlg = document.getElementById('calc-dialog');
    if (calcDlg && calcDlg.open) {
      const ck = e.target;
      const cTyping = ck && (ck.tagName === 'INPUT' || ck.tagName === 'TEXTAREA' || ck.tagName === 'SELECT' || ck.isContentEditable);
      if (!cTyping && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const calcName = calcKeyFromKeyboard(e.key);
        if (calcName) {
          e.preventDefault();
          calcKey(calcName);
          return;
        }
      }
    }
    if (ui.frontMenu && e.key === 'Escape') {
      e.preventDefault();
      closeFrontMenu();
      const swBtn = document.getElementById('fe-sw-btn');
      if (swBtn) swBtn.focus();
      return;
    }
    if (ui.frontMenu && e.target && e.target.closest && e.target.closest('.fe-sw-menu') && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault();
      const swItems = [...document.querySelectorAll('#fe-sw-menu .fe-sw-item')];
      const swAt = swItems.indexOf(document.activeElement);
      const swNext = e.key === 'ArrowDown' ? (swAt + 1) % swItems.length : (swAt - 1 + swItems.length) % swItems.length;
      if (swItems[swNext]) swItems[swNext].focus();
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
    // Phone tiles on a flip phone: arrow keys move between the tiles and down
    // to the action bar. Select (Enter or Space) opens the page; a held Select
    // configures the tile. C configures and E expands directly.
    if (ui.view === 'minimap' && !typing && !e.altKey && !e.ctrlKey && !e.metaKey && t && t.closest) {
      const ptTile = t.closest('.pt-screen .pt-tile');
      const ptBtn = t.closest('.pt-actions .pt-act-btn');
      if (ptTile || ptBtn) {
        const isSelect = e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar';
        if (ptTile && isSelect) {
          e.preventDefault();
          if (e.repeat) return;
          cancelPhoneTileKeyHold();
          ptKeyFired = null;
          const hold = { tile: ptTile, timer: 0 };
          hold.timer = setTimeout(() => {
            if (ptKeyHold !== hold) return;
            ptKeyHold = null;
            ptKeyFired = ptTile;
            phoneSuppressClickUntil = performance.now() + 600;
            syncPhoneTileBar(ptTile);
            openPhoneTileConfig(ptTile.dataset.tileId || '');
          }, PHONE_TILE_HOLD_MS);
          ptKeyHold = hold;
          return;
        }
        if (ptTile && (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
          e.preventDefault();
          const dir = e.key === 'ArrowLeft' ? 'left' : e.key === 'ArrowRight' ? 'right' : e.key === 'ArrowUp' ? 'up' : 'down';
          const screen = ptTile.closest('.pt-screen');
          const tiles = screen ? Array.from(screen.querySelectorAll('.pt-tile')).map((el) => ({ id: el.dataset.tileId, x: Number(el.dataset.gx), y: Number(el.dataset.gy), w: Number(el.dataset.gw), h: Number(el.dataset.gh) })) : [];
          const nextId = phoneTileNeighbor(tiles, ptTile.dataset.tileId, dir);
          const next = nextId && screen ? screen.querySelector(`.pt-tile[data-tile-id="${nextId}"]`) : null;
          if (next) {
            next.focus();
          } else if (dir === 'down') {
            const phone = ptTile.closest('.pt-phone');
            const bar = phone ? phone.querySelector('[data-pt-actions]') : null;
            const btn = bar ? bar.querySelector('.pt-act-btn') : null;
            if (btn) {
              syncPhoneTileBar(ptTile);
              btn.focus();
            }
          }
          return;
        }
        if (ptTile && (e.key === 'c' || e.key === 'C')) {
          e.preventDefault();
          syncPhoneTileBar(ptTile);
          openPhoneTileConfig(ptTile.dataset.tileId || '');
          return;
        }
        if (ptTile && (e.key === 'e' || e.key === 'E')) {
          e.preventDefault();
          expandPhoneTile(ptTile.dataset.tileId || '');
          return;
        }
        if (ptBtn && (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'ArrowUp')) {
          e.preventDefault();
          const row = ptBtn.closest('.pt-actions-row');
          const btns = row ? Array.from(row.querySelectorAll('.pt-act-btn')) : [];
          const i = btns.indexOf(ptBtn);
          if (e.key === 'ArrowUp') {
            const bar = ptBtn.closest('[data-pt-actions]');
            const id = (bar && bar.dataset.tile) || '';
            const back = id ? document.querySelector(`.pt-screen .pt-tile[data-tile-id="${id}"]`) : null;
            if (back) back.focus();
          } else {
            const nextBtn = btns[i + (e.key === 'ArrowRight' ? 1 : -1)];
            if (nextBtn) nextBtn.focus();
          }
          return;
        }
      }
    }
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

  // Select on a phone tile: a short press opens the page, a held press was
  // handled above (configure) and must not also open the page.
  document.addEventListener('keyup', (e) => {
    const t = e.target;
    const ptTile = t && t.closest ? t.closest('.pt-screen .pt-tile') : null;
    if (!ptTile) return;
    if (!(e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar')) return;
    e.preventDefault();
    if (ptKeyFired === ptTile) {
      ptKeyFired = null;
      cancelPhoneTileKeyHold();
      return;
    }
    const held = ptKeyHold && ptKeyHold.tile === ptTile;
    cancelPhoneTileKeyHold();
    if (held) ptTile.click();
  });

  // Dashboard: fluid swipe pager. The track follows the pointer, resists at
  // the ends and settles on the nearest screen by distance or flick speed.
  let dashDrag = null;
  let dashWheel = null;
  let dashWheelTimer = null;
  let tileHold = null;
  let tileDrag = null;
  let tileResize = null;
  let tileAutoRaf = 0;

  function clearTileHold() {
    if (!tileHold) return;
    clearTimeout(tileHold.timer);
    tileHold = null;
  }

  function stopTileAutoScroll() {
    if (!tileAutoRaf) return;
    cancelAnimationFrame(tileAutoRaf);
    tileAutoRaf = 0;
  }

  function tileScrollBounds() {
    const main = document.getElementById('main');
    if (!main) return null;
    const rect = main.getBoundingClientRect();
    const head = document.querySelector('.dash-head');
    const headBottom = head ? Math.max(rect.top, head.getBoundingClientRect().bottom) : rect.top;
    return { main, top: headBottom, bottom: rect.bottom };
  }

  function beginTileDrag(ev, widget, startX = ev.clientX, startY = ev.clientY) {
    if (!widget || !widget.closest('.dash-pane')) return;
    const rect = widget.getBoundingClientRect();
    const ghost = widget.cloneNode(true);
    ghost.classList.add('tile-drag-ghost');
    ghost.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
    ghost.querySelectorAll('.tile-edit-bar, .tile-resize-handle, .tile-setup').forEach((el) => el.remove());
    ghost.style.width = `${rect.width}px`;
    ghost.style.height = `${rect.height}px`;
    ghost.style.left = `${rect.left}px`;
    ghost.style.top = `${rect.top}px`;
    document.body.appendChild(ghost);
    widget.classList.add('tile-drag-source');
    stopTileAutoScroll();
    tileDrag = {
      id: ev.pointerId, widget, ghost,
      offX: startX - rect.left, offY: startY - rect.top,
      startX, startY, lastX: startX, lastY: startY, moved: false,
      targetWidget: null, beforeId: null, before: null, targetPage: null, dot: null,
    };
  }

  function clearTileDropMarks(d) {
    if (!d) return;
    if (d.targetWidget) d.targetWidget.classList.remove('tile-drop-before', 'tile-drop-after');
    if (d.dot) d.dot.classList.remove('tile-drop-dot');
    d.targetWidget = null;
    d.beforeId = null;
    d.before = null;
    d.targetPage = null;
    d.dot = null;
  }

  // Drop in empty space: pick the nearest tile in that column so a tile can be
  // placed above or below a stack, not only directly on top of another tile.
  function nearestDropTarget(pane, x, y, sourceWidget) {
    const grid = pane.querySelector('.dash-grid');
    if (!grid) return null;
    const gr = grid.getBoundingClientRect();
    if (x < gr.left || x > gr.right || y < gr.top || y > gr.bottom + 24) return null;
    const allWidgets = Array.from(pane.querySelectorAll('.dash-widget'));
    if (!allWidgets.length) return null;
    const gap = parseFloat(getComputedStyle(grid).columnGap) || 8;
    const colW = (gr.width - gap * (DASH_COLUMNS - 1)) / DASH_COLUMNS;
    const step = colW + gap;
    const col = clamp(Math.floor((x - gr.left) / step), 0, DASH_COLUMNS - 1);
    const colRange = (w) => {
      const r = w.getBoundingClientRect();
      const sm = String(w.style.gridColumn || '').match(/span\s+(\d+)/);
      const span = sm ? Number(sm[1]) : Math.max(1, Math.round((r.width + gap) / step));
      const c0 = Math.round((r.left - gr.left) / step);
      return { c0, c1: c0 + span - 1 };
    };
    let inColCount = 0;
    let best = null;
    allWidgets.forEach((w) => {
      if (w === sourceWidget) return;
      const r = w.getBoundingClientRect();
      const { c0, c1 } = colRange(w);
      const inCol = col >= c0 && col <= c1;
      if (inCol) inColCount += 1;
      const above = r.bottom <= y;
      const below = r.top >= y;
      const vDist = above ? y - r.bottom : below ? r.top - y : 0;
      const horizDist = inCol ? 0 : Math.min(Math.abs(x - r.left), Math.abs(x - r.right));
      const before = above ? false : below ? true : y < r.top + r.height / 2;
      const score = (inCol ? 0 : 10000 + horizDist * 10) + vDist;
      if (!best || score < best.score) best = { widget: w, before, score };
    });
    if (!inColCount && sourceWidget) {
      const { c0, c1 } = colRange(sourceWidget);
      if (col >= c0 && col <= c1) return { widget: sourceWidget, before: false, score: 0 };
    }
    return best;
  }

  function finishTileDrag(e, cancelled) {
    clearTileHold();
    stopTileAutoScroll();
    if (!tileDrag || (e && e.pointerId !== tileDrag.id)) return;
    const d = tileDrag;
    tileDrag = null;
    if (d.ghost && d.ghost.parentNode) d.ghost.remove();
    d.widget.classList.remove('tile-drag-source');
    if (d.targetWidget) d.targetWidget.classList.remove('tile-drop-before', 'tile-drop-after');
    if (d.dot) d.dot.classList.remove('tile-drop-dot');
    if (!d.moved || cancelled) return;
    dashSuppressClickUntil = performance.now() + 140;
    const widgetId = d.widget.dataset.widget;
    let next = null;
    if (d.dot && d.targetPage != null) {
      next = placeWidget(ui.dashLayout, widgetId, d.targetPage);
      ui.dashSlide = d.targetPage;
    } else if (d.targetWidget) {
      const targetId = d.targetWidget.dataset.widget;
      const targetPage = d.targetPage || 0;
      const paneEl = d.targetWidget.closest('.dash-pane');
      const desktopGrid = window.innerWidth >= 900 && paneEl && ui.dashSlide === targetPage;
      if (desktopGrid) {
        let layout = normalizeDashLayout(ui.dashLayout);
        const cols = {};
        paneEl.querySelectorAll('.dash-widget').forEach((w) => {
          const cm = String(w.style.gridColumn || '').match(/^(\d+)\s*\/\s*span/);
          if (cm) cols[w.dataset.widget] = Number(cm[1]) - 1;
        });
        layout.pages[targetPage].forEach((id) => {
          if (cols[id] != null) layout = setWidgetColumn(layout, id, cols[id]);
        });
        if (cols[targetId] != null) layout = setWidgetColumn(layout, widgetId, cols[targetId]);
        const ids = layout.pages[targetPage].filter((id) => id !== widgetId);
        const at = ids.indexOf(targetId);
        if (at >= 0) ids.splice(d.before !== false ? at : at + 1, 0, widgetId);
        else ids.push(widgetId);
        layout.pages[targetPage] = ids;
        next = layout;
      } else {
        next = placeWidget(ui.dashLayout, widgetId, targetPage, d.beforeId);
      }
    }
    if (!next) return;
    ui.dashLayout = next;
    saveDash();
    render();
  }

  function startTileResize(e, handle) {
    const widget = handle.closest('.dash-widget');
    const pane = widget && widget.closest('.dash-pane');
    const grid = pane && pane.querySelector('.dash-grid');
    const card = widget && widget.querySelector(':scope > .card');
    if (!widget || !grid || !card) return;
    if (e.cancelable) e.preventDefault();
    e.stopPropagation();
    clearTileHold();
    const gridStyle = getComputedStyle(grid);
    const gap = parseFloat(gridStyle.columnGap) || 8;
    const gridRect = grid.getBoundingClientRect();
    const colW = (gridRect.width - gap * (DASH_COLUMNS - 1)) / DASH_COLUMNS;
    const minW = widgetMinW(widget.dataset.widget);
    const startW = Math.max(minW, Math.min(DASH_COLUMNS, Math.round(Number(widget.dataset.w) || minW)));
    const startH = Math.round(Number(widget.dataset.h) || 0);
    const startColM = String(widget.style.gridColumn || '').match(/^(\d+)\s*\//);
    const startCol = startColM ? Math.max(0, Math.min(DASH_COLUMNS - 1, Number(startColM[1]) - 1)) : 0;
    tileResize = {
      id: e.pointerId, widget, handle,
      startX: e.clientX, startY: e.clientY,
      startW, startH, newW: startW, newH: startH,
      minW, maxW: Math.max(minW, DASH_COLUMNS - startCol), startCol,
      startCardH: card.getBoundingClientRect().height,
      colStep: colW + gap,
      tileMode: window.innerWidth >= 761,
      changed: false,
    };
    widget.classList.add('tile-resizing');
  }

  function updateTileResize(e) {
    const r = tileResize;
    if (!r) return;
    const dx = e.clientX - r.startX;
    const dy = e.clientY - r.startY;
    const wSteps = r.colStep > 0 ? Math.round(dx / r.colStep) : 0;
    const newW = r.tileMode ? Math.min(r.maxW, Math.max(r.minW, r.startW + wSteps)) : r.startW;
    const newH = Math.min(HEIGHT_MAX, Math.max(HEIGHT_MIN, r.startH + Math.round(dy / HEIGHT_STEP_PX)));
    if (newW === r.newW && newH === r.newH) return;
    r.newW = newW;
    r.newH = newH;
    r.changed = newW !== r.startW || newH !== r.startH;
    if (r.tileMode) r.widget.style.gridColumn = `${r.startCol + 1} / span ${newW}`;
    const card = r.widget.querySelector(':scope > .card');
    if (card) {
      const targetH = Math.max(TILE_MIN_H, Math.round(r.startCardH + (newH - r.startH) * HEIGHT_STEP_PX));
      r.widget.classList.add('has-custom-h');
      card.style.height = `${targetH}px`;
    }
    const badge = r.widget.querySelector('[data-size-badge]');
    if (badge) badge.textContent = `${newW}/${DASH_COLUMNS}${newH ? ` · ${newH > 0 ? '+' : ''}${newH}` : ''}`;
    if (e.cancelable) e.preventDefault();
  }

  // While a tile is dragged, scroll the dashboard when the pointer is near
  // the top or bottom edge so large tiles can reach beyond the first screen.
  function tileDropTarget(d, x, y) {
    clearTileDropMarks(d);
    const el = document.elementFromPoint(x, y);
    const dot = el && el.closest ? el.closest('.dash-dot') : null;
    if (dot && !dot.disabled) {
      d.dot = dot;
      d.targetPage = Number(dot.dataset.slide);
      dot.classList.add('tile-drop-dot');
      return;
    }
    const under = el && el.closest ? el.closest('.dash-widget') : null;
    let pane = under && under.closest('.dash-pane');
    let target = under;
    let before = true;
    if (!target || target === d.widget || !pane || !pane.classList.contains('on')) {
      const paneEl = el && el.closest ? el.closest('.dash-pane.on') : null;
      const nearest = paneEl ? nearestDropTarget(paneEl, x, y, d.widget) : null;
      if (!nearest) return;
      target = nearest.widget;
      pane = paneEl;
      before = nearest.before;
    } else {
      const r = target.getBoundingClientRect();
      before = y < r.top + r.height * 0.5;
    }
    d.targetWidget = target;
    d.before = before;
    d.targetPage = Number(pane.dataset.pane) || 0;
    target.classList.add(before ? 'tile-drop-before' : 'tile-drop-after');
    if (before) {
      d.beforeId = target.dataset.widget;
    } else {
      let next = target.nextElementSibling;
      while (next && (!next.classList || !next.classList.contains('dash-widget') || next === d.widget)) next = next.nextElementSibling;
      d.beforeId = next ? next.dataset.widget : null;
    }
  }

  function scheduleTileAutoScroll(d) {
    if (tileAutoRaf || !d || !d.moved) return;
    const bounds = tileScrollBounds();
    if (!bounds || !tileAutoScrollStep(d.lastY, bounds.top, bounds.bottom)) return;
    tileAutoRaf = requestAnimationFrame(() => {
      tileAutoRaf = 0;
      const cur = tileDrag;
      if (!cur || cur !== d || !cur.moved) return;
      const bb = tileScrollBounds();
      if (!bb) return;
      const dy = tileAutoScrollStep(cur.lastY, bb.top, bb.bottom);
      if (!dy) return;
      const before = bb.main.scrollTop;
      bb.main.scrollTop = before + dy;
      if (bb.main.scrollTop !== before) {
        tileDropTarget(cur, cur.lastX, cur.lastY);
        scheduleTileAutoScroll(cur);
      }
    });
  }

  function finishTileResize(e, cancelled) {
    if (!tileResize || (e && e.pointerId !== tileResize.id)) return;
    const r = tileResize;
    tileResize = null;
    r.widget.classList.remove('tile-resizing');
    if (cancelled) {
      applyDashSizes();
      return;
    }
    if (!r.changed) return;
    dashSuppressClickUntil = performance.now() + 140;
    ui.dashLayout = setWidgetSize(ui.dashLayout, r.widget.dataset.widget, { w: r.newW, h: r.newH });
    saveDash();
    render();
  }

  // Tile builder: drag a block by its grip with mouse, pen or touch.
  installBuilderBlockDrag({ ui, recordBuilderUndo, normalizeBuilderTile, defaultBuilderTile, renderTileBuilder });

  // Phone preview drag: drag one tiny tile onto another to change its order.
  installPhonePreviewDrag({
    ui,
    placeWidget,
    saveDash,
    render,
    suppressClick: (ms) => { dashSuppressClickUntil = performance.now() + ms; },
  });

  document.addEventListener('pointerdown', (e) => {
    if (ui.view !== 'today' || !ui.dashEdit) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const t = e.target;
    if (!t || !t.closest) return;
    const handle = t.closest('.tile-resize-handle');
    if (handle) {
      startTileResize(e, handle);
      return;
    }
    const widget = t.closest('.dash-widget');
    if (!widget) return;
    const grip = t.closest('.tile-drag');
    if (grip) {
      if (e.cancelable) e.preventDefault();
      beginTileDrag(e, widget);
      return;
    }
    if (t.closest('button, input, select, textarea, a, .tile-setup')) return;
    clearTileHold();
    const startX = e.clientX;
    const startY = e.clientY;
    const pointerId = e.pointerId;
    const touch = e.pointerType === 'touch';
    tileHold = {
      pointerId, widget, startX, startY, touch,
      timer: touch ? setTimeout(() => {
        if (!tileHold || tileHold.pointerId !== pointerId) return;
        tileHold = null;
        if (ui.view === 'today' && ui.dashEdit) beginTileDrag({ pointerId, clientX: startX, clientY: startY }, widget);
      }, 200) : null,
    };
  });

  document.addEventListener('pointermove', (e) => {
    if (tileHold && e.pointerId === tileHold.pointerId) {
      const moved = Math.hypot(e.clientX - tileHold.startX, e.clientY - tileHold.startY);
      if (!tileHold.touch && moved > 4) {
        const pending = tileHold;
        clearTileHold();
        if (ui.view === 'today' && ui.dashEdit) beginTileDrag(e, pending.widget, pending.startX, pending.startY);
      } else if (tileHold.touch && moved > 8) {
        clearTileHold();
      }
    }
    if (tileResize && e.pointerId === tileResize.id) {
      updateTileResize(e);
      return;
    }
    if (!tileDrag || e.pointerId !== tileDrag.id) return;
    const d = tileDrag;
    if (e.cancelable) e.preventDefault();
    if (!d.moved && Math.hypot(e.clientX - d.startX, e.clientY - d.startY) > 4) d.moved = true;
    if (!d.moved) return;
    d.lastX = e.clientX;
    d.lastY = e.clientY;
    d.ghost.style.left = `${e.clientX - d.offX}px`;
    d.ghost.style.top = `${e.clientY - d.offY}px`;
    tileDropTarget(d, e.clientX, e.clientY);
    scheduleTileAutoScroll(d);
  });
  // Keep a touch drag from scrolling the page once a tile has been picked up.
  document.addEventListener('touchmove', (e) => {
    if (tileDrag && e.cancelable) e.preventDefault();
  }, { passive: false });
  document.addEventListener('pointerup', (e) => {
    clearTileHold();
    if (tileResize) finishTileResize(e, false);
    finishTileDrag(e, false);
  });
  document.addEventListener('pointercancel', (e) => {
    clearTileHold();
    if (tileResize) finishTileResize(e, true);
    finishTileDrag(e, true);
  });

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
    if (ui.dashEdit && t.closest('.dash-widget')) return;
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
  document.addEventListener('keydown', (e) => {
    if (ui.view !== 'today') return;
    const t = e.target;
    if (t && t.closest && t.closest('.dash-page')) dashInputActiveUntil = performance.now() + 2500;
  }, true);
  document.addEventListener('input', (e) => {
    if (ui.view !== 'today') return;
    const t = e.target;
    if (t && t.closest && t.closest('.dash-page')) dashInputActiveUntil = performance.now() + 2500;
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
      placeAllTileGears();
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
    const dragRoom = (app.state.rooms || []).find((r) => r.id === app.ui.roomId);
    if (dragRoom && !canEditRoom(dragRoom, app.state, app.ui)) return;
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

  // Double click a tile to expand it in place; double click again to collapse.
  document.addEventListener('dblclick', (e) => {
    const t = e.target;
    if (!t || !t.closest || ui.view !== 'today' || ui.dashEdit) return;
    if (t.closest('dialog')) return;
    const widget = t.closest('.dash-page .dash-pane.on .dash-widget');
    if (!widget) return;
    if (t.closest('button, a, input, select, textarea, label, form, [data-act], [data-nav], [data-cmd]')) return;
    e.preventDefault();
    toggleTileExpand(widget.dataset.widget);
  });

  let lastTileTap = null;
  document.addEventListener('pointerup', (e) => {
    if (e.pointerType !== 'touch' || ui.view !== 'today' || ui.dashEdit) return;
    if (document.querySelector('dialog[open]')) return;
    const t = e.target;
    if (!t || !t.closest) return;
    const widget = t.closest('.dash-page .dash-pane.on .dash-widget');
    if (!widget || t.closest('button, a, input, select, textarea, label, form, [data-act], [data-nav], [data-cmd]')) {
      lastTileTap = null;
      return;
    }
    const id = widget.dataset.widget;
    if (Number(widget.dataset.w) <= 6) {
      lastTileTap = null;
      toggleTileExpand(id);
      return;
    }
    const now = performance.now();
    if (lastTileTap && lastTileTap.id === id && now - lastTileTap.t < 380
      && Math.abs(e.clientX - lastTileTap.x) < 28 && Math.abs(e.clientY - lastTileTap.y) < 28) {
      lastTileTap = null;
      openTileZoom(id);
    } else {
      lastTileTap = { id, t: now, x: e.clientX, y: e.clientY };
    }
  });

  document.addEventListener('dblclick', (e) => {
    const t = e.target;
    const sticky = t && t.closest ? t.closest('#wb-board .sticky') : null;
    if (!sticky) return;
    const room = (app.state.rooms || []).find((r) => r.id === app.ui.roomId);
    if (!room) return;
    if (!canEditRoom(room, app.state, app.ui)) { toast('Read-only room: your role cannot remove notes.'); return; }
    if (!window.confirm('Remove this sticky note?')) return;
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

  for (const id of ['capture-dialog', 'quick-dialog', 'history-dialog', 'search-dialog', 'theme-dialog', 'stat-dialog', 'item-dialog', 'record-edit-dialog', 'object-dialog', 'tile-zoom-dialog', 'phone-tile-dialog', 'calc-dialog', 'tile-templates-dialog', 'tile-builder-dialog']) {
    const dlg = document.getElementById(id);
    if (!dlg) continue;
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) dlg.close();
    });
    if (id === 'stat-dialog') dlg.addEventListener('close', () => { if (ui.view === 'today') render(); });
    if (id === 'tile-zoom-dialog') dlg.addEventListener('close', () => { ui.tileZoom = null; });
    if (id === 'tile-templates-dialog') dlg.addEventListener('close', () => { ui.tileTemplateEdit = null; ui.tileTemplateDraft = null; });
    if (id === 'tile-builder-dialog') dlg.addEventListener('close', () => { ui.builderEdit = ''; ui.builderDraft = null; ui.builderSize = 'regular'; ui.builderUndo = []; });
    if (id === 'item-dialog') dlg.addEventListener('close', () => { ui.itemId = null; });
    if (id === 'record-edit-dialog') dlg.addEventListener('close', () => { ui.recordEdit = null; });
    if (id === 'object-dialog') dlg.addEventListener('close', () => { ui.objectType = null; ui.objectId = null; });
  }

  window.addEventListener('hashchange', () => {
    const v = viewFromHash();
    if (v && v !== ui.view) setView(v);
  });
}

function boot() {
  try {
    const sharedCode = new URLSearchParams(location.search).get('t');
    if (sharedCode) ui.sharedTemplate = decodeTemplateShare(sharedCode);
  } catch (err) { /* ignore */ }
  const initial = viewFromHash() || startViewFor({ width: window.innerWidth, hash: location.hash }) || 'today';
  ui.view = initial;
  if (initial === 'minimap') ui.miniMode = 'mini';
  syncFrontEndLook();
  try { window.history.replaceState(null, '', `#${initial}`); } catch (err) { /* ignore */ }
  bindEvents();
  render();
  if (bootDashNeedsTidy && autoTidyDashScreens()) {
    saveDash();
    render();
  }
  startDashAutoScroll();
  setInterval(syncClockDom, 1000);
  setInterval(checkReminderAlerts, 60 * 1000);
  setTimeout(checkReminderAlerts, 2000);
  refreshWeather(null, { silent: true });
  setInterval(() => refreshWeather(null, { silent: true }), 15 * 60 * 1000);
  const main = document.getElementById('main');
  if (main) main.scrollTop = 0;
}

boot();
