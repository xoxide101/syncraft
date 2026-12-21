// Event handlers for the Student planner mockup. app.js builds an `app`
// control object and passes it in. All state changes go through here so save
// and render stay in one place.

import {
  uid, esc, clamp, dateKey, addDays, addMonths, openTasks, sortTasks, tasksDueOn, nextOpenTasks, dueCards,
  reviewCard, GRADE_QUALITY, minutesOn, minutesInRange, weekDates, studyStreak, moduleStats, letterGrade,
  overallAverage, formatDayMonth, formatTime, relativeDue, dueCards as dueCardsOf,
  startOfWeek, parseKey, dayDiff, blankDayPlan, blankWeekPlan, KANBAN_STAGES, taskStage, lifeGoalCompleted, nextStepStatus,
  noteTitleFromIdea,
} from './logic.js?v=20261221b';
import { ideaBlockHtml, normalizeIdeas, pruneIdeaLinks, removeIdeaBlock, syncIdeaBlock, openChecklistItem, touchIdea, ideaCalendarDay, setIdeaTask } from './ideas.js?v=20261221b';
import { addStack, addWidget, defaultDashLayout, moveWidget, normalizeDashLayout, removeWidget, resizeWidget, setDashCalMode, setDashClock, setDashEmailCount, setDashWeatherMode, setDashWeatherUnit, setSlideCount, setWidgetSize, shiftWidget, widgetDef, widgetSize, sortPageByPriority, saveTidySnapshot, restoreTidySnapshot } from './dashboard.js?v=20261221b';
import { saveNeededUi, saveNeededViews, normalizeNeeded, normalizeNeededViews, upsertNeededView, removeNeededView, NEEDED_VIEW_LIMIT, NEEDED_KINDS, neededKindLabel, neededForView, addNeededCategory, removeNeededCategory, addNeededItem, updateNeededItem, toggleNeededItem, removeNeededItem, clearDoneNeeded, renameNeededCategory, moveNeededCategory, moveNeededItem, moveNeededItemToCategory, neededText, neededPrintHtml, bulkAddNeededItems, normalizeNeededPrintLayout } from './needed.js?v=20261221b';
import { addMatrixItem, toggleMatrixItem, moveMatrixItem, removeMatrixItem, setMatrixField, setScheduleSlot, clearScheduleDay, addMeeting, updateMeeting, removeMeeting, addMeetingAction, toggleMeetingAction, removeMeetingAction, addProject, updateProject, removeProject, addProjectTask, toggleProjectTask, removeProjectTask, addProjectMilestone, toggleProjectMilestone, removeProjectMilestone, addBreakdown, updateBreakdown, removeBreakdown, addBreakdownStep, toggleBreakdownStep, removeBreakdownStep, addDeadline, updateDeadline, toggleDeadline, removeDeadline, setReviewField } from './workday.js?v=20261221b';
import { addMonthTodo, toggleMonthTodo, removeMonthTodo, setMonthNotes, addBudgetRow, updateBudgetRow, removeBudgetRow, setReviewField as setPlannerReviewField, setReviewRating, setQuarterField, setYearField, addCustomPage, updateCustomPage, removeCustomPage, setCustomField, setCustomTableCell, setCustomChecklistItem, toggleCustomChecklistItem, toggleCustomChallengeDay, setCustomRating, validMonth, validYear, shiftMonth } from './planner-pages.js?v=20261221b';
import { setSleep, setWaterTarget, setWaterGlass, stepWater, setMood, setMeal, setDaily, dailyFor, dailySummary, sleepFor, sleepSummary, waterFor, waterTarget, waterGlass, waterSummary, mealsFor, mealsSummary, MEAL_SLOT_IDS, TRACKER_TABS } from './health-trackers.js?v=20261221b';
import { normalizeGym, addGymSession, updateGymSession, deleteGymSession, setGymGoal, addGymTemplate, deleteGymTemplate, setGymRoutineDay, gymPrintHtml, GYM_WEEKDAY_IDS, GYM_TEMPLATE_LIMIT } from './gym.js?v=20261221b';
import { validJournalDay, upsertJournalEntry, removeJournalEntry, validJournalMood, journalPrintHtml, journalPrintRangeHtml, JOURNAL_RANGE_MAX_DAYS } from './journal.js?v=20261221b';
import { normalizeReminders, setReminder, weeklySummaryHtml } from './reminders.js?v=20261221b';
import {
  setYearlyGoalField, setYearlyReviewField, setYearlyReviewGoal, setLetterField, addBook, updateBook, removeBook,
  addBucketItem, toggleBucketItem, removeBucketItem, addDate, removeDate, addSelfcareItem, removeSelfcareItem, toggleSelfcare,
  addCleaningTask, toggleCleaningTask, removeCleaningTask, resetCleaning, addGroceryItem, toggleGroceryItem, removeGroceryItem,
  clearDoneGrocery, addBill, updateBill, toggleBill, removeBill, billsSummary, yearlyGoalsFor, yearlyReviewFor,
  GOAL_AREAS, REVIEW_GOALS, REVIEW_FIELDS,
} from './lifestyle.js?v=20261221b';
import { loadProfiles, saveProfile, saveProfiles, defaultProfiles, PROFILE_LABELS } from './profiles.js?v=20261221b';
import { plannerTemplate, saveUserTemplate, deleteUserTemplate, saveUserTemplates, loadUserTemplates, USER_TEMPLATE_LIMIT, renameUserTemplate, overwriteUserTemplate } from './planner-templates.js?v=20261221b';
import { handleTemplateShare, handleTemplateShareChange } from './template-share.js?v=20261221b';
import { loadStartOnMinimap, saveStartOnMinimap } from './start-pref.js?v=20261221b';
import { normalizePhoneTileConfig, savePhoneTileConfig, resetPhoneTileConfig, phoneTilesFromLayout, phoneTilesConfigJson, phoneTileComponent } from './phone-tiles.js?v=20261221b';
import {
  saveBuilderTile, deleteBuilderTile, duplicateBuilderTile, getBuilderTile, builtinTileSpec, defaultBuilderTile,
  newBuilderBlock, normalizeBuilderTile, toggleBuilderCheck, moveBuilderBlock, duplicateBuilderBlock, resetBuilderStore, builderDocCard, BUILDER_SIZES,
  parseChecklistLines, parseLinkLines, checklistToLines, getBuilderStore, saveBuilderStore,
} from './tile-builder.js?v=20261221b';
import { TILE_CONTENT_MODES } from './tile-language.js?v=20261221b';
import { addStatTile, defaultStatLinks, normalizeStatLinks, removeStatTile, saveStatLinks, setStatLabel, setStatTarget, statTargetLabel } from './stat-links.js?v=20261221b';
import { subjectOf } from './views-core.js?v=20261221b';
import { captureDialogHtml, notesListHtml, notesMapHtml, noteViewMode, videoGridHtml, searchResultsHtml, recordListHtml } from './views.js?v=20261221b';
import { RECORD_TYPES, RECORD_TYPE_LABELS, stateRecords, findRecord, updateRecord, filterRecords, normalizeRecordSelection, bulkSetRecordsDone, bulkDeleteRecords, normalizeRecordFilters, upsertRecordFilter, removeRecordFilter, recordRangeKeys, RECORD_FILTER_LIMIT } from './record-model.js?v=20261221b';
import { recordsFilter } from './views-records.js?v=20261221b';
import { normalizeProfile, setPageOwner, setAllPageOwners, preferredName, ownerLabelList } from './ownership.js?v=20261221b';
import {
  GUEST, SELF, ROOM_ROLE_LABELS, actorChoices, addRoomMember, canEditPage, canEditRoom, canManageRoom, currentActor, isGuest,
  isReadOnlyAllowedAct, isReadOnlyUiTarget, readOnlyMessage, removeRoomMember, roomRole, roomRoleLabel,
  setPageAccess, setRoomMemberRole,
} from './permissions.js?v=20261221b';
import { normalizeAccount, signIn, signOut, syncNow, syncSummary } from './account.js?v=20261221b';
import { helperReply } from './helper.js?v=20261221b';
import { noteTemplate, noteWordCount, noteCharCount } from './note-templates.js?v=20261221b';
import { coverById } from './covers.js?v=20261221b';
import { normalizeState } from './store.js?v=20261221b';
import { GOAL_TEMPLATES } from './views-life.js?v=20261221b';
import { calendarItems, calCatLabel, timeToMinutes, timelinePatch, timelineOverlaps } from './calendar.js?v=20261221b';
import { updateLibraryCard, toggleLibraryCheck, addLibraryInboxCard, convertCardToChecklist, promoteInboxCard } from './library.js?v=20261221b';
import { objectInfo, applyObjectField } from './objects.js?v=20261221b';
import { saveTileTemplate, deleteTileTemplate, duplicateTileTemplate, resetTileTemplates, assignTileTemplate, getTileTemplateStore, saveTileTemplateStore, resolveTileTemplate } from './tile-templates.js?v=20261221b';
import { listRevisions, getRevision, saveRevision, deleteRevision, getRevisionStore, saveRevisionStore, resetRevisions } from './revisions.js?v=20261221b';
import { backupSummary } from './backup.js?v=20261221b';
import { readXlsxSheets, importSpreadsheet } from './sheet-import.js?v=20261221b';
import { tileTemplatePreviewCard } from './views-plan.js?v=20261221b';

let aiTimer = null;

const UNDO_LABELS = {
  'del-task': 'Task deleted',
  'phase-del': 'Phase deleted',
  'run-del': 'Run deleted',
  'life-goal-del': 'Goal deleted',
  'life-step-del': 'Action step deleted',
  'life-vision-del': 'Vision item removed',
  'life-journal-del': 'Journal entry deleted',
  'life-trip-del': 'Trip deleted',
  'life-skill-del': 'Skill deleted',
  'life-expense-del': 'Expense deleted',
  'habit-del': 'Habit deleted',
  'planner-event-del': 'Event deleted',
  'prod-del': 'To-do removed',
  'idea-del': 'Thought deleted',
  'idea-check-del': 'Checklist item removed',
  'note-tag-del': 'Tag removed',
  'note-del': 'Note deleted',
  'deck-del': 'Deck deleted',
  'del-card': 'Card deleted',
  'del-goal': 'Goal deleted',
  'del-module': 'Module deleted',
  'del-assess': 'Assessment removed',
  'del-bookmark': 'Bookmark removed',
  'del-video': 'Video removed',
  'ai-clear': 'Chat cleared',
  'room-event-del': 'Room event deleted',
};

function saveNeededState(ui) {
  saveNeededUi({ open: ui.neededOpen || {}, kind: ui.neededKind || 'all', layout: ui.neededLayout || 'full' });
  saveNeededViews({ views: ui.neededViews || [], activeId: ui.neededView || '' });
}

function readOnlyActive(app) {
  const { state, ui } = app;
  return isGuest(ui) || !canEditPage(state, ui, ui.view);
}

function blockReadOnly(app) {
  app.toast(readOnlyMessage(app.state, app.ui));
}

// Room role check for shared-room clicks, forms and inputs.
function roomGuard(app, needManage = false) {
  const { state, ui } = app;
  const room = activeRoom(state, ui);
  if (!room) { app.toast('Open a room first.'); return true; }
  const role = roomRole(room, state, ui);
  if (!role) { app.toast('This room is private. Ask a room owner for an invite.'); return true; }
  if (needManage ? !canManageRoom(room, state, ui) : !canEditRoom(room, state, ui)) {
    app.toast(needManage ? 'Only a room owner can change members.' : `Read-only room: your role is ${roomRoleLabel(role)}.`);
    return true;
  }
  return false;
}

function replaceRoom(state, nextRoom) {
  state.rooms = (state.rooms || []).map((room) => (room && room.id === nextRoom.id ? nextRoom : room));
}

function selectedRecordEntries(state, ui, todayKey) {
  const existing = stateRecords(state, todayKey);
  const shown = new Set(filterRecords(existing, recordsFilter(ui)).map((r) => r.key));
  const keys = normalizeRecordSelection(ui.recordSelected, existing).filter((key) => shown.has(key));
  return existing.filter((r) => keys.includes(r.key));
}

function activeNeededPrint(needed, ui) {
  const views = normalizeNeededViews({ views: ui.neededViews || [] }).views;
  const view = views.find((item) => item.id === ui.neededView) || null;
  const kind = NEEDED_KINDS.includes(ui.neededKind) ? ui.neededKind : 'all';
  const cats = Array.isArray(ui.neededCats) ? ui.neededCats.filter(Boolean) : [];
  const scoped = neededForView(needed, { kind, cats });
  const kindText = kind === 'all' ? '' : `${neededKindLabel(kind)} items`;
  const groupText = `${scoped.categories.length} ${scoped.categories.length === 1 ? 'group' : 'groups'}`;
  const subtitle = [view ? `${view.name} view` : '', kindText, groupText].filter(Boolean).join(' · ');
  return { scoped, title: view ? `Needed list · ${view.name}` : 'Needed list', subtitle, layout: normalizeNeededPrintLayout(ui.neededLayout) };
}

// Open a print sheet in a new window and start the browser print dialog.
// The dialog also lets the user choose Save as PDF.
function openPrintWindow(app, html, blockedMessage) {
  const win = window.open('', '_blank');
  if (!win) {
    app.toast(blockedMessage);
    return false;
  }
  win.document.write(html);
  win.document.close();
  win.focus();
  setTimeout(() => { try { win.print(); } catch (err) { /* ignore */ } }, 250);
  return true;
}

// Jump to a record's home page after an edit or from the Records page.
function openRecordHome(app, type, id, record = null) {
  const { state, ui, todayKey } = app;
  const rec = record || findRecord(stateRecords(state, todayKey), type, id);
  if (!rec) {
    app.toast('Item not found.');
    return;
  }
  app.closeDialog('search-dialog');
  app.closeDialog('record-edit-dialog');
  const home = rec.home && rec.home.view ? rec.home.view : 'today';
  if (type === 'task') {
    ui.taskFilter = 'all'; ui.taskSubject = 'all';
    app.go('tasks'); focusLater('task-' + id);
  } else if (type === 'note') {
    ui.noteId = id; ui.noteTag = '__all'; ui.noteQuery = '';
    app.go('notes');
  } else if (type === 'event') {
    const day = /^\d{4}-\d{2}-\d{2}$/.test(rec.date || '') ? rec.date : todayKey;
    ui.calSelected = day;
    ui.calMonth = `${day.slice(0, 7)}-01`;
    app.go('calendar');
  } else if (type === 'tracker') {
    if (TRACKER_TABS.includes(rec.meta.tracker)) ui.trackerTab = rec.meta.tracker;
    if (/^\d{4}-\d{2}-\d{2}$/.test(rec.date || '')) ui.trackerDay = rec.date;
    app.go('healthtrackers');
  } else if (type === 'gym') {
    ui.gymEdit = id;
    app.go('gym');
  } else if (type === 'idea') {
    app.go('today');
  } else if (type === 'card') {
    ui.deckId = rec.meta.deckId || String(id || '').split(':')[0];
    app.review = null;
    app.go('flashcards');
  } else if (type === 'module') {
    app.go('grades'); focusLater('module-' + id);
  } else if (type === 'goal') {
    ui.lifeTab = 'goals';
    app.go('life');
  } else if (type === 'deadline') {
    app.go('deadlines');
  } else if (type === 'video') {
    ui.videoPlaylist = 'All'; ui.videoQuery = '';
    app.go('videos'); focusLater('video-' + id);
  } else if (type === 'libcard') {
    ui.libLadder = 'workbench';
    ui.libFilter = 'all';
    app.go('library');
    app.openObject('card', id);
  } else if (type === 'needed') {
    const catId = rec.meta.categoryId || String(id || '').split(':')[0];
    if (catId) ui.neededOpen = { ...(ui.neededOpen || {}), [catId]: true };
    saveNeededState(ui);
    const layout = normalizeDashLayout(ui.dashLayout);
    const pageIndex = layout.pages.findIndex((page) => page.includes('needed'));
    if (pageIndex >= 0) ui.dashSlide = pageIndex;
    app.go('today');
    setTimeout(() => {
      const el = document.querySelector('.dash-widget[data-widget="needed"]');
      if (el && el.scrollIntoView) {
        try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (err) { /* ignore */ }
      }
    }, 80);
  } else {
    app.go(home);
  }
}

export function ctx(app) {
  return { state: app.state, ui: app.ui, todayKey: app.todayKey, timer: app.timer, review: app.review };
}

function addHistory(state, kind, text) {
  state.history = state.history || [];
  state.history.unshift({ id: uid('h'), at: new Date().toISOString(), kind, text });
  if (state.history.length > 300) state.history.length = 300;
}

function defaultSubject(state) {
  return (state.subjects[0] && state.subjects[0].id) || '';
}

function parseTags(raw) {
  const out = [];
  const seen = new Set();
  for (const part of String(raw || '').split(',')) {
    const t = part.trim();
    if (!t) continue;
    const k = t.toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(t);
    if (out.length >= 6) break;
  }
  return out;
}

function phoneTileFromUi(ui, tileId) {
  const cfg = normalizePhoneTileConfig(ui && ui.phoneTiles);
  return cfg.tiles.find((t) => t.id === tileId) || null;
}

function val(form, name) {
  const fd = new FormData(form);
  const v = fd.get(name);
  return typeof v === 'string' ? v.trim() : '';
}

function cloneJson(value) {
  try { return JSON.parse(JSON.stringify(value)); } catch (err) { return null; }
}

function syncBuilderUndoButton(ui) {
  const btn = typeof document !== 'undefined' ? document.querySelector('#tile-builder-dialog [data-act="builder-undo"]') : null;
  if (!btn) return;
  const stack = Array.isArray(ui.builderUndo) ? ui.builderUndo : [];
  btn.disabled = stack.length === 0;
  btn.textContent = stack.length ? `Undo (${stack.length})` : 'Undo';
  btn.title = stack.length ? `Undo ${stack[stack.length - 1].label}` : 'Nothing to undo';
}

// Tile builder undo: keep snapshots before edits so one click can go back.
export function resetBuilderUndo(ui) {
  if (ui) ui.builderUndo = [];
  syncBuilderUndoButton(ui);
}

export function recordBuilderUndo(ui, label, coalesceKey = '') {
  if (!ui) return;
  if (!Array.isArray(ui.builderUndo)) ui.builderUndo = [];
  const now = Date.now();
  const last = ui.builderUndo[ui.builderUndo.length - 1];
  if (coalesceKey && last && last.coalesceKey === coalesceKey && now - last.at < 1200) {
    syncBuilderUndoButton(ui);
    return;
  }
  ui.builderUndo.push({
    label: String(label || 'Edit').slice(0, 80),
    coalesceKey,
    at: now,
    editId: String(ui.builderEdit || ''),
    draft: ui.builderDraft ? cloneJson(ui.builderDraft) : null,
    size: BUILDER_SIZES.includes(ui.builderSize) ? ui.builderSize : 'regular',
    store: cloneJson(getBuilderStore()),
    layout: cloneJson(normalizeDashLayout(ui.dashLayout)),
  });
  if (ui.builderUndo.length > 40) ui.builderUndo.shift();
  syncBuilderUndoButton(ui);
}

function undoBuilder(app) {
  const { ui } = app;
  const stack = Array.isArray(ui.builderUndo) ? ui.builderUndo : [];
  const snap = stack.pop();
  if (!snap) return false;
  if (snap.store) saveBuilderStore(snap.store);
  if (snap.layout) {
    ui.dashLayout = normalizeDashLayout(snap.layout);
    app.saveDash();
  }
  ui.builderEdit = snap.editId || '';
  ui.builderDraft = snap.draft ? normalizeBuilderTile(snap.draft) : null;
  ui.builderSize = BUILDER_SIZES.includes(snap.size) ? snap.size : 'regular';
  app.toast(`Undid: ${snap.label || 'Edit'}`);
  app.render();
  app.renderTileBuilder();
  return true;
}

function formText(form, name) {
  const el = form && form.elements ? form.elements[name] : null;
  return el && typeof el.value === 'string' ? el.value : '';
}

// Read size-condition controls from the template editor.
function readTemplateVariants(form) {
  const variants = {};
  for (const size of BUILDER_SIZES) {
    const row = form.querySelector(`[data-tpl-variant-row="${size}"]`);
    if (!row) continue;
    const columnsEl = row.querySelector('[data-tpl-variant-field="columns"]');
    const shortcutsEl = row.querySelector('[data-tpl-variant-field="showShortcuts"]');
    const contentEl = row.querySelector('[data-tpl-variant-field="showContent"]');
    const clickEl = row.querySelector('[data-tpl-variant-field="clickable"]');
    const v = {};
    if (columnsEl) v.columns = Number(columnsEl.value) === 2 ? 2 : 1;
    if (shortcutsEl) v.showShortcuts = Boolean(shortcutsEl.checked);
    if (contentEl) v.showContent = Boolean(contentEl.checked);
    if (clickEl) v.clickable = Boolean(clickEl.checked);
    if (Object.keys(v).length) variants[size] = v;
  }
  return variants;
}

// Read template editor fields (including JSON fields) with clear errors.
function readTemplateForm(form) {
  if (!form) return { draft: null, errors: ['Template form is missing.'] };
  const headEl = form.elements ? form.elements['head'] : null;
  const varsRaw = formText(form, 'vars');
  const sampleRaw = formText(form, 'sample');
  const draft = {
    title: formText(form, 'title').trim().slice(0, 60),
    icon: formText(form, 'icon').trim() || 'spark',
    head: headEl ? Boolean(headEl.checked) : true,
    tools: ['head', 'corner', 'none'].includes(formText(form, 'tools').trim()) ? formText(form, 'tools').trim() : 'head',
    cardClass: formText(form, 'cardClass').trim().slice(0, 120),
    headClass: formText(form, 'headClass').trim().slice(0, 120),
    className: formText(form, 'className').trim().slice(0, 120),
    meta: formText(form, 'meta').trim().slice(0, 400),
    attrs: formText(form, 'attrs').trim().slice(0, 400),
    source: formText(form, 'source').trim().slice(0, 500),
    vars: {},
    sample: sampleRaw.trim(),
    body: formText(form, 'body').trim(),
    shortcuts: formText(form, 'shortcuts').trim().slice(0, 2000),
    variants: readTemplateVariants(form),
  };
  const errors = [];
  if (varsRaw.trim()) {
    try {
      const parsed = JSON.parse(varsRaw);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) errors.push('Variables must be a JSON object.');
      else draft.vars = parsed;
    } catch (err) { errors.push('Variables must be valid JSON.'); }
  }
  if (sampleRaw.trim()) {
    try { JSON.parse(sampleRaw); } catch (err) { errors.push('Sample data must be valid JSON.'); }
  }
  return { draft, errors };
}

function templateDraftWithDefaults(draft) {
  return { title: '', icon: 'spark', head: true, tools: 'head', ...(draft && typeof draft === 'object' ? draft : {}) };
}

function updateTemplatePreview(ui, draft) {
  const editId = ui.tileTemplateEdit === '__new' ? '' : String(ui.tileTemplateEdit || '');
  const current = templateDraftWithDefaults(draft || ui.tileTemplateDraft);
  const panes = typeof document !== 'undefined' ? document.querySelectorAll('[data-tpl-preview-size]') : [];
  if (panes.length) {
    panes.forEach((pane) => {
      const s = pane.dataset.tplPreviewSize;
      if (!BUILDER_SIZES.includes(s)) return;
      pane.innerHTML = tileTemplatePreviewCard(editId, current, s);
    });
    return;
  }
  const pane = typeof document !== 'undefined' ? document.getElementById('tile-template-preview') : null;
  if (pane) pane.innerHTML = tileTemplatePreviewCard(editId, current, 'regular');
}

function syncTemplateDraft(ui, form) {
  const { draft, errors } = readTemplateForm(form);
  if (!draft) return;
  ui.tileTemplateDraft = templateDraftWithDefaults(draft);
  updateTemplatePreview(ui, ui.tileTemplateDraft);
  const status = document.getElementById('tile-template-json-status');
  if (!status) return;
  if (errors.length) {
    status.textContent = errors.join(' ');
    status.classList.add('tpl-error');
  } else {
    status.textContent = 'JSON fields are checked as you type. The preview uses the sample data.';
    status.classList.remove('tpl-error');
  }
}

function currentNote(state, ui) {
  const notes = state.notes || [];
  return notes.find((n) => n.id === ui.noteId) || notes[0] || null;
}

function ensureDashWidget(app, widgetId) {
  const ui = app.ui;
  let layout = normalizeDashLayout(ui.dashLayout);
  const slide = clamp(Number(ui.dashSlide) || 0, 0, layout.slides - 1);
  if (!layout.pages.some((page) => page.includes(widgetId))) layout = addWidget(layout, widgetId, slide);
  ui.dashLayout = layout;
  app.saveDash();
  const pageIndex = layout.pages.findIndex((page) => page.includes(widgetId));
  if (pageIndex >= 0) ui.dashSlide = pageIndex;
  ui.dashEdit = false;
}

function activeRoom(state, ui) {
  return (state.rooms || []).find((r) => r.id === ui.roomId) || null;
}

function pushBoardSticky(state, room, text, ideaId, extra = {}) {
  room.board = room.board || [];
  const n = room.board.length;
  const colors = ['yellow', 'blue', 'pink', 'green', 'orange', 'violet'];
  const sticky = {
    id: uid('st'), x: 6 + ((n * 19) % 52), y: 8 + ((n * 11) % 34), text: String(text || '').slice(0, 120),
    author: (state.profile && state.profile.name) || 'You', color: colors[n % colors.length],
    ...extra,
  };
  if (sticky.kind === 'todo') {
    const todos = room.board.filter((b) => b.kind === 'todo').length;
    sticky.x = 6 + ((todos % 4) * 18);
    sticky.y = 66 + (Math.floor(todos / 4) * 12);
  }
  if (ideaId) sticky.ideaId = ideaId;
  room.board.push(sticky);
  return sticky;
}

function findSyncraftCard(lib, cardId) {
  if (!lib || !cardId) return null;
  for (const book of Array.isArray(lib.notebooks) ? lib.notebooks : []) {
    for (const section of (book && Array.isArray(book.sections) ? book.sections : [])) {
      for (const page of (section && Array.isArray(section.pages) ? section.pages : [])) {
        const card = (page && Array.isArray(page.notes) ? page.notes : []).find((n) => n && n.id === cardId);
        if (card) return card;
      }
    }
  }
  const inbox = lib.inbox && Array.isArray(lib.inbox.notes) ? lib.inbox.notes : [];
  return inbox.find((n) => n && n.id === cardId) || null;
}

function ensurePlanner(state) {
  state.planner = state.planner && typeof state.planner === 'object' ? state.planner : {};
  if (!state.planner.days || typeof state.planner.days !== 'object') state.planner.days = {};
  if (!state.planner.weeks || typeof state.planner.weeks !== 'object') state.planner.weeks = {};
  return state.planner;
}

function ensureDayPlan(state, key) {
  const planner = ensurePlanner(state);
  if (!planner.days[key] || typeof planner.days[key] !== 'object') planner.days[key] = blankDayPlan();
  const day = planner.days[key];
  if (!Array.isArray(day.priorities)) day.priorities = blankDayPlan().priorities;
  if (!day.blocks || typeof day.blocks !== 'object') day.blocks = {};
  return day;
}

function ensureWeekPlan(state, key) {
  const planner = ensurePlanner(state);
  if (!planner.weeks[key] || typeof planner.weeks[key] !== 'object') planner.weeks[key] = blankWeekPlan();
  const week = planner.weeks[key];
  if (!Array.isArray(week.priorities)) week.priorities = blankWeekPlan().priorities;
  return week;
}

function ensureProductivity(state) {
  const prod = state.productivity && typeof state.productivity === 'object' ? state.productivity : {};
  if (!Array.isArray(prod.priorities)) prod.priorities = Array(7).fill('');
  if (!Array.isArray(prod.toDo)) prod.toDo = [];
  const routines = prod.routines && typeof prod.routines === 'object' ? prod.routines : {};
  for (const period of ['morning', 'afternoon', 'evening']) {
    if (!Array.isArray(routines[period])) routines[period] = [];
  }
  prod.routines = routines;
  state.productivity = prod;
  return prod;
}

function ensureHealth(state) {
  const h = state.health && typeof state.health === 'object' ? state.health : {};
  if (!Array.isArray(h.measurements)) h.measurements = [];
  if (!Array.isArray(h.workouts)) h.workouts = [];
  if (!Array.isArray(h.habits)) h.habits = [];
  if (!Array.isArray(h.vitamins)) h.vitamins = [];
  if (!Array.isArray(h.runs)) h.runs = [];
  if (!h.habitLog || typeof h.habitLog !== 'object') h.habitLog = {};
  if (!h.checkins || typeof h.checkins !== 'object') h.checkins = {};
  if (!h.journey || typeof h.journey !== 'object') h.journey = {};
  if (!h.fasting || typeof h.fasting !== 'object') h.fasting = { goal: 16, start: '20:00', end: '12:00', log: {} };
  if (!h.fasting.log || typeof h.fasting.log !== 'object') h.fasting.log = {};
  if (!h.period || typeof h.period !== 'object') h.period = { lastStart: '', cycleLength: '28', notes: '' };
  state.health = h;
  return h;
}

function ensureProjects(state) {
  if (!Array.isArray(state.projects)) state.projects = [];
  for (const project of state.projects) {
    if (project && !Array.isArray(project.phases)) project.phases = [];
  }
  return state.projects;
}

function ensureLife(state) {
  state.life = state.life && typeof state.life === 'object' ? state.life : {};
  const life = state.life;
  for (const key of ['goals', 'visions', 'journal', 'trips', 'learning']) {
    if (!Array.isArray(life[key])) life[key] = [];
  }
  for (const goal of life.goals) {
    if (!goal || typeof goal !== 'object') continue;
    for (const key of ['milestones', 'steps', 'support']) {
      if (!Array.isArray(goal[key])) goal[key] = [];
    }
  }
  for (const skill of life.learning) {
    if (skill && !Array.isArray(skill.items)) skill.items = [];
  }
  life.finance = life.finance && typeof life.finance === 'object' ? life.finance : { income: 0, expenses: [] };
  if (!Array.isArray(life.finance.expenses)) life.finance.expenses = [];
  return life;
}

function ensureEvents(state) {
  state.planner = state.planner && typeof state.planner === 'object' ? state.planner : {};
  if (!Array.isArray(state.planner.events)) state.planner.events = [];
  return state.planner.events;
}

function ensureIdeas(state) {
  state.ideas = pruneIdeaLinks(normalizeIdeas(state.ideas), state.notes, state.tasks);
  return state.ideas;
}

function syncIdeaNote(state, idea) {
  if (!idea || !idea.noteId) return false;
  const note = (state.notes || []).find((n) => n.id === idea.noteId);
  if (!note) {
    idea.noteId = null;
    return false;
  }
  const res = syncIdeaBlock(note.body, idea);
  if (!res.changed) return false;
  note.body = res.body;
  note.updatedAt = new Date().toISOString();
  return true;
}

function goalPeriod(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) return '';
  const year = date.slice(0, 4);
  if (year === '2027' || year === '2028') return year;
  return `Q${Math.floor((Number(date.slice(5, 7)) - 1) / 3) + 1}`;
}

function habitMonthKey(ui, todayKey) {
  return /^\d{4}-\d{2}-01$/.test(ui.habitMonth || '') ? ui.habitMonth : `${todayKey.slice(0, 7)}-01`;
}

function selectedTrackerDay(ui, todayKey) {
  return /^\d{4}-\d{2}-\d{2}$/.test(ui.trackerDay || '') ? ui.trackerDay : todayKey;
}

function selectedJournalDay(ui, todayKey) {
  return validJournalDay(ui.journalDay) || todayKey;
}

function setStatTile(label, html) {
  for (const card of document.querySelectorAll('.stats-4 .stat')) {
    const top = card.querySelector('.stat-top span');
    if (top && top.textContent.trim() === label) {
      const val = card.querySelector('.stat-val');
      if (val) val.innerHTML = html;
      return;
    }
  }
}

async function readImageAsDataUrl(file) {
  if (!file || !file.size) return '';
  if (!/^image\//.test(file.type || '')) throw new Error('Not an image');
  if (file.size > 6 * 1024 * 1024) throw new Error('Image too large');
  const dataUrl = await new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result || ''));
    fr.onerror = () => reject(new Error('Read failed'));
    fr.readAsDataURL(file);
  });
  if (typeof Image === 'undefined' || typeof document === 'undefined' || !document.createElement) return dataUrl;
  return await new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const max = 900;
        const scale = Math.min(1, max / Math.max(1, img.width || 1, img.height || 1));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round((img.width || 1) * scale));
        canvas.height = Math.max(1, Math.round((img.height || 1) * scale));
        const cx = canvas.getContext('2d');
        cx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      } catch (err) {
        resolve(dataUrl);
      }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

function setTaskStage(task, stage) {
  task.stage = stage;
  const nowDone = stage === 'done';
  task.done = nowDone;
  task.doneAt = nowDone ? (task.doneAt || new Date().toISOString()) : null;
}

function findProjectPhase(state, phaseId) {
  for (const project of ensureProjects(state)) {
    const phase = (project.phases || []).find((x) => x.id === phaseId);
    if (phase) return { project, phase };
  }
  return null;
}

function todayCheckin(state, todayKey) {
  const h = ensureHealth(state);
  if (!h.checkins[todayKey] || typeof h.checkins[todayKey] !== 'object') {
    h.checkins[todayKey] = { mood: 0, energy: 0, water: 0, sleep: '' };
  }
  return h.checkins[todayKey];
}

function shiftSelectedMonth(app, dir) {
  const cur = /^\d{4}-\d{2}-\d{2}$/.test(app.ui.daySelected || '') ? app.ui.daySelected : app.todayKey;
  const d = parseKey(cur);
  const moved = new Date(d.getFullYear(), d.getMonth() + dir, 1, 12);
  const last = new Date(moved.getFullYear(), moved.getMonth() + 1, 0, 12).getDate();
  moved.setDate(Math.min(d.getDate(), last));
  app.ui.daySelected = dateKey(moved);
  app.ui.dayMonth = `${app.ui.daySelected.slice(0, 7)}-01`;
}

function selectedDayKey(ui, todayKey) {
  return /^\d{4}-\d{2}-\d{2}$/.test(ui.daySelected || '') ? ui.daySelected : todayKey;
}

function selectedWeekKey(ui, todayKey) {
  return startOfWeek(/^\d{4}-\d{2}-\d{2}$/.test(ui.weekSelected || '') ? ui.weekSelected : todayKey);
}

function makeTask(state, fields) {
  return {
    id: uid('t'),
    title: fields.title,
    subject: fields.subject || defaultSubject(state),
    priority: fields.priority || 'medium',
    due: fields.due || '',
    start: fields.start || '',
    time: fields.time || '',
    type: fields.type || 'assignment',
    cat: fields.cat || '',
    notes: fields.notes || '',
    done: false,
    doneAt: null,
    createdAt: new Date().toISOString(),
  };
}

function makeCard(fields, todayKey) {
  return {
    id: uid('c'),
    front: fields.front,
    back: fields.back,
    tags: parseTags(fields.tags),
    ease: 2.5,
    interval: 0,
    reps: 0,
    lapses: 0,
    last: null,
    due: todayKey,
  };
}

function textToHtml(text) {
  const blocks = String(text || '').split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  if (!blocks.length) return '<p></p>';
  return blocks.map((b) => `<p>${esc(b).replace(/\n/g, '<br>')}</p>`).join('');
}

function noteToText(note) {
  const tmp = document.createElement('div');
  tmp.innerHTML = note.body || '';
  return `${note.title || 'Untitled note'}\n\n${(tmp.innerText || '').trim()}`;
}

async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (err) {
    // fall through to the legacy path
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch (err) {
    return false;
  }
}

/* ------------------------------------------------------------- flashcards */

function startReview(app, deckId) {
  const deck = (app.state.decks || []).find((d) => d.id === deckId);
  if (!deck) {
    app.toast('That deck no longer exists.');
    return false;
  }
  const queue = dueCards(deck.cards, app.todayKey).map((c) => c.id);
  if (!queue.length) {
    app.toast('No cards are due in this deck.');
    return false;
  }
  app.review = { deckId: deck.id, queue, total: queue.length, done: 0, again: 0, flipped: false, logged: false };
  app.ui.deckId = deck.id;
  return true;
}

function logReviewSession(app, review) {
  if (review.logged) return;
  review.logged = true;
  const deck = (app.state.decks || []).find((d) => d.id === review.deckId);
  const count = review.done;
  addHistory(app.state, 'card', `Reviewed ${count} ${count === 1 ? 'flashcard' : 'flashcards'} · ${deck ? deck.name : 'deck'}`);
  app.toast(`Review complete · ${count} ${count === 1 ? 'card' : 'cards'} reviewed`);
}

/* -------------------------------------------------------------------- AI */

export function buddyReply(state, todayKey, rawQuestion) {
  const q = String(rawQuestion || '').toLowerCase();
  const name = String((state.profile && state.profile.name) || 'there').split(/\s+/)[0];
  const open = openTasks(state.tasks);
  const todaysOpen = sortTasks(tasksDueOn(state.tasks, todayKey)).filter((t) => !t.done);
  const next = nextOpenTasks(state.tasks, 6);
  const decks = state.decks || [];
  const dueList = decks.map((d) => ({ deck: d, due: dueCards(d.cards, todayKey).length })).filter((x) => x.due > 0);
  const dueTotal = dueList.reduce((n, x) => n + x.due, 0);
  const focusToday = minutesOn(state.sessions, todayKey);

  const modHit = (state.modules || []).find((m) => q.includes(String(m.name || '').toLowerCase()) || (m.code && q.includes(String(m.code).toLowerCase())));
  if (modHit && (q.includes('grade') || q.includes('mark') || q.includes('average') || q.includes('score') || q.includes('need'))) {
    const s = moduleStats(modHit, 80);
    const cur = s.current === null ? 'no marks yet' : `${s.current.toFixed(1)}% (${letterGrade(s.current)})`;
    const proj = s.projected === null ? '—' : `${s.projected.toFixed(1)}% (${letterGrade(s.projected)})`;
    const left = (modHit.assessments || []).filter((a) => a.mark === null || a.mark === undefined || a.mark === '').map((a) => `${a.name} (${a.weight}%)`);
    return `${modHit.name}: current average ${cur}.\nWith the remaining work at 80%, the projection is ${proj}.\n${left.length ? `Still to come: ${left.join(', ')}.` : 'Every assessment has a mark.'}\nOpen Grade calculator and move the what-if slider to test other marks.`;
  }
  const subjHit = (state.subjects || []).find((s) => q.includes(String(s.name || '').toLowerCase()) || (s.code && q.includes(String(s.code).toLowerCase())));
  if (q.includes('quiz me') || q.includes('test me') || (q.includes('quiz') && subjHit)) {
    const deck = (subjHit && decks.find((d) => d.subject === subjHit.id)) || decks.find((d) => q.includes(String(d.name || '').toLowerCase()));
    if (!deck) return `I need a deck to quiz you from, ${name}. Open Flashcards and add cards for that subject first.`;
    const cards = [...(deck.cards || [])].sort((a, b) => String(a.due || '').localeCompare(String(b.due || ''))).slice(0, 3);
    if (!cards.length) return `The deck ${deck.name} is empty. Add a few cards in Flashcards first.`;
    return `Quiz time — ${deck.name}. Answer out loud, then check:\n${cards.map((c, i) => `${i + 1}. ${c.front}`).join('\n')}\n\nAnswers: ${cards.map((c, i) => `${i + 1}) ${c.back}`).join(' | ')}\nThen review the deck so SM-2 can schedule your cards.`;
  }
  if (q.includes('evening') || q.includes('tonight') || q.includes('plan my day') || q.includes('plan today') || q.includes('what should i do')) {
    const lines = [];
    if (todaysOpen.length) {
      lines.push(`Here is a plan for tonight, ${name}:`);
      const timed = [...todaysOpen].sort((a, b) => String(a.time || '23:59').localeCompare(String(b.time || '23:59')));
      timed.slice(0, 4).forEach((t, i) => lines.push(`${i + 1}. ${t.title} (${subjectOf(state, t.subject).name})${t.time ? ` — due ${t.time}` : ''}${t.priority === 'high' ? ', high priority' : ''}.`));
    } else {
      lines.push(`Nothing else is due today, ${name}. Good time to get ahead.`);
    }
    if (dueTotal) lines.push(`Then review ${dueTotal} due flashcard${dueTotal === 1 ? '' : 's'} (${dueList.map((x) => `${x.deck.name.split(' — ')[0]}: ${x.due}`).join(', ')}).`);
    const tomorrowTask = next.find((t) => t.due === addDays(todayKey, 1));
    if (tomorrowTask) lines.push(`If you still have energy, start ${tomorrowTask.title} — it is due tomorrow.`);
    lines.push(`You have ${focusToday} focus min today. One 25-minute timer session is a good next step.`);
    return lines.join('\n');
  }
  if (q.includes('3-day') || q.includes('three-day') || q.includes('three day') || q.includes('revision plan') || q.includes('study plan')) {
    const upcoming = next.filter((t) => t.due).slice(0, 5);
    if (!upcoming.length) return `No dated tasks are open, ${name}. Add a few tasks with due dates and I can turn them into a 3-day plan.`;
    const d1 = todaysOpen.slice(0, 2).map((t) => t.title).join('; ') || 'review due cards and notes';
    const d2 = upcoming.filter((t) => t.due === addDays(todayKey, 1)).map((t) => t.title).join('; ') || 'practice questions on your weakest subject';
    const d3 = upcoming.filter((t) => t.due >= addDays(todayKey, 2)).slice(0, 2).map((t) => t.title).join('; ') || 'past papers and a flashcard review';
    return `A simple 3-day plan:\nDay 1 (${formatDayMonth(todayKey)}): ${d1}.\nDay 2 (${formatDayMonth(addDays(todayKey, 1))}): ${d2}.\nDay 3 (${formatDayMonth(addDays(todayKey, 2))}): ${d3}.\nKeep each block to 25 minutes, then take a 5-minute break.`;
  }
  if (q.includes('due') || q.includes('deadline') || q.includes('week') || q.includes('tomorrow')) {
    if (!next.length) return `No open tasks with dates, ${name}. You are all clear.`;
    return `Next up, soonest first:\n${next.map((t) => `• ${t.title} — ${subjectOf(state, t.subject).name}${t.due ? `, ${relativeDue(t.due, todayKey)}` : ''}${t.time ? ` at ${t.time}` : ''}`).join('\n')}\nOverdue: ${open.filter((t) => t.due && t.due < todayKey).length}.`;
  }
  if (q.includes('streak') || q.includes('progress') || q.includes('how am i doing') || q.includes('how is my week')) {
    const weekMins = minutesInRange(state.sessions, weekDates(todayKey));
    const done = (state.tasks || []).filter((t) => t.done).length;
    return `Your week so far, ${name}:\n• Focus time: ${weekMins} min this week (${focusToday} min today)\n• Streak: ${studyStreak(state.sessions, todayKey)} days\n• Tasks: ${done} of ${(state.tasks || []).length} done\n• Cards due now: ${dueTotal}\nOpen Progress for charts and goals.`;
  }
  if (q.includes('flashcard') || q.includes('cards') || q.includes('deck')) {
    if (!dueTotal) return `No cards are due right now, ${name}. Come back after the next SM-2 date, or add new cards in Flashcards.`;
    return `${dueTotal} flashcard${dueTotal === 1 ? '' : 's'} due now:\n${dueList.map((x) => `• ${x.deck.name}: ${x.due}`).join('\n')}\nA quick review takes about ${Math.max(1, Math.round(dueTotal * 0.4))} minutes.`;
  }
  if (q.includes('note')) {
    const notes = state.notes || [];
    return notes.length ? `You have ${notes.length} notes in Notes. The most recent is “${notes[0].title}” (${subjectOf(state, notes[0].subject).name}). You can search them by word or tag.` : 'You have no notes yet. Use Add a thought or open Notes to write your first one.';
  }
  const sharedReply = helperReply(state, todayKey, q);
  if (sharedReply) return sharedReply;
  return `Here is your snapshot, ${name}: ${open.length} open task${open.length === 1 ? '' : 's'}, ${dueTotal} card${dueTotal === 1 ? '' : 's'} due and ${focusToday} focus min today.\nAsk me to plan your evening, list deadlines, quiz you from a deck or check a grade.`;
}

function sendAi(app, text) {
  const msg = String(text || '').trim();
  if (!msg) return;
  const state = app.state;
  if (!Array.isArray(state.chat)) state.chat = [];
  state.chat.push({ role: 'user', text: msg, at: new Date().toISOString() });
  app.ui.aiPending = true;
  app.save();
  app.render();
  const inp = document.getElementById('ai-input');
  if (inp) {
    inp.value = '';
    inp.focus();
  }
  if (aiTimer) clearTimeout(aiTimer);
  aiTimer = setTimeout(() => {
    if (!Array.isArray(state.chat) || !state.chat.length) {
      app.ui.aiPending = false;
      return;
    }
    const reply = buddyReply(state, app.todayKey, msg);
    state.chat.push({ role: 'assistant', text: reply, at: new Date().toISOString() });
    app.ui.aiPending = false;
    app.save();
    app.render();
    const box = document.getElementById('ai-input');
    if (box && app.ui.view === 'ai') box.focus();
  }, 420);
}

/* ------------------------------------------------------------------ clicks */

// Save a drag or resize from the week/day timeline. Shows a clear overlap
// warning in the timeline and as a toast when the new slot clashes.
export function applyTimelineEdit(app, itemId, opts = {}) {
  const { state, ui } = app;
  if (!canEditPage(state, ui, ui.view)) {
    app.toast(readOnlyMessage(state, ui, ui.view));
    app.render();
    return null;
  }
  const item = calendarItems(state).find((it) => it.id === itemId);
  if (!item || !['task', 'event'].includes(item.refType)) return null;
  const patch = timelinePatch(item, opts);
  if (!patch) return null;
  const title = item.title;
  Object.assign(item.item, patch);
  const dayKey = item.refType === 'event' ? patch.date : patch.due;
  const overlaps = timelineOverlaps(calendarItems(state), itemId);
  const verb = opts.resize ? 'Resized' : 'Moved';
  addHistory(state, 'calendar', `${verb} ${item.refType} · ${title} (${formatDayMonth(dayKey)})`);
  if (ui.recordUndo) ui.recordUndo = null;
  ui.calSelected = dayKey;
  ui.calMonth = `${dayKey.slice(0, 7)}-01`;
  ui.tlNotice = overlaps.length
    ? `Overlap warning: “${title}” overlaps “${overlaps[0].title}”${overlaps[0].time ? ` at ${overlaps[0].time}` : ''}. Move one to a free time, or drag the bottom edge to shorten it.`
    : '';
  app.save();
  app.render();
  if (overlaps.length) {
    app.toast(`Overlap warning · ${overlaps[0].title}${overlaps[0].time ? ` at ${overlaps[0].time}` : ''}`);
    const warn = document.querySelector('.tl-warn');
    if (warn && warn.scrollIntoView) warn.scrollIntoView({ block: 'nearest' });
  } else {
    app.toast(`${item.refType === 'event' ? 'Event' : 'Task'} ${opts.resize ? 'resized' : 'moved'} · ${formatDayMonth(dayKey)} ${patch.start || patch.time}`);
  }
  return { patch, overlaps };
}

export function handleClick(app, el) {
  const { state, ui, todayKey } = app;
  const act = el.dataset.act;
  if (readOnlyActive(app) && !isReadOnlyAllowedAct(act)) {
    blockReadOnly(app);
    return;
  }
  const undoLabel = UNDO_LABELS[act] || '';
  const beforeJson = undoLabel ? JSON.stringify(state) : '';
  const beforeState = undoLabel ? JSON.parse(beforeJson) : null;
  if (handleTemplateShare(app, el)) return;

  try {
    switch (act) {
    case 'nav-back': app.goBack(); break;
    case 'open-capture': app.openCapture(el.dataset.type || 'task'); break;
    case 'open-theme': app.openTheme(); break;
    case 'theme-set': app.setTheme(el.dataset.theme || 'light'); break;
    case 'front-end': app.setFrontEnd(el.dataset.front || 'glance'); break;
    case 'front-toggle': app.toggleFrontMenu(); break;
    case 'front-pick': app.pickFrontEnd(el.dataset.front || 'glance'); break;
    case 'front-go': app.pickFrontPage(el.dataset.view || 'today'); break;
    case 'front-style': app.setFrontStyle(el.dataset.style || 'classic'); break;
    case 'stat-edit': app.openStatEditor(); break;
    case 'stat-follow': {
      const tile = normalizeStatLinks(ui.statLinks).find((item) => item.id === el.dataset.stat);
      if (tile) app.followStat(tile.target);
      break;
    }
    case 'stat-remove': {
      ui.statLinks = removeStatTile(ui.statLinks, el.dataset.id);
      app.saveStats();
      app.render();
      app.openStatEditor();
      break;
    }
    case 'stat-reset': {
      ui.statLinks = defaultStatLinks();
      app.saveStats();
      app.render();
      app.openStatEditor();
      app.toast('Default tiles restored');
      break;
    }
    case 'capture-tab': {
      ui.captureType = el.dataset.type || 'task';
      const dlg = document.getElementById('capture-dialog');
      if (dlg) dlg.innerHTML = captureDialogHtml(ctx(app));
      const first = dlg && dlg.querySelector('input:not([type="hidden"]):not([disabled]), textarea, select');
      if (first) first.focus();
      break;
    }
    case 'close-dialog': app.closeDialog(el.dataset.dialog); break;
    case 'open-history': app.openHistory(); break;
    case 'open-search': app.openSearch(); break;
    case 'toggle-nav': app.toggleNav(); break;
    case 'stat-group': {
      const group = el.dataset.group === 'boards' ? 'boards' : 'dash';
      if (ui.statGroup !== group) {
        ui.statGroup = group;
        app.render();
      }
      break;
    }
    case 'nav-group': {
      app.setNavGroup(el.dataset.group || 'all');
      break;
    }
    case 'close-nav': ui.navOpen = false; app.render(); break;
    case 'reset-demo': {
      if (!window.confirm('Reset demo data? This clears every task, note, deck, mark and message you added in this mockup.')) return;
      app.resetDemo();
      break;
    }

    case 'toggle-task': {
      const task = (state.tasks || []).find((t) => t.id === el.dataset.id);
      if (!task) return;
      task.done = !task.done;
      task.doneAt = task.done ? new Date().toISOString() : null;
      for (const room of state.rooms || []) {
        for (const b of room.board || []) if (b.kind === 'todo' && b.taskId === task.id) b.done = task.done;
      }
      if (task.done) addHistory(state, 'task', `Completed task · ${task.title}`);
      app.toast(task.done ? `Task done · ${task.title}` : `Task reopened · ${task.title}`);
      app.save();
      app.render();
      break;
    }
    case 'del-task': {
      const task = (state.tasks || []).find((t) => t.id === el.dataset.id);
      if (!task) return;
      if (!window.confirm(`Delete task “${task.title}”?`)) return;
      state.tasks = state.tasks.filter((t) => t.id !== task.id);
      for (const room of state.rooms || []) {
        for (const b of room.board || []) {
          if (b.kind === 'todo' && b.taskId === task.id) { delete b.taskId; b.done = false; }
        }
      }
      app.toast('Task deleted');
      app.save();
      app.render();
      break;
    }
    case 'task-filter': ui.taskFilter = el.dataset.filter || 'open'; app.render(); break;

    case 'cal-prev':
    case 'cal-next':
    case 'cal-today': {
      const mode = ui.calMode || 'month';
      ui.tlNotice = '';
      if (act === 'cal-today') {
        ui.calSelected = todayKey;
        ui.calMonth = `${todayKey.slice(0, 7)}-01`;
      } else {
        const dir = act === 'cal-next' ? 1 : -1;
        if (mode === 'month') {
          ui.calMonth = addMonths(ui.calMonth || `${todayKey.slice(0, 7)}-01`, dir);
          ui.calSelected = ui.calMonth;
        } else {
          ui.calSelected = addDays(ui.calSelected || todayKey, mode === 'week' ? dir * 7 : dir);
          ui.calMonth = `${ui.calSelected.slice(0, 7)}-01`;
        }
      }
      app.render();
      break;
    }
    case 'item-open': {
      const id = el.dataset.id || '';
      if (id) app.openItem(id);
      break;
    }
    case 'record-edit': {
      const type = el.dataset.type || '';
      const id = el.dataset.id || '';
      if (type && id) app.openRecordEdit(type, id);
      break;
    }
    case 'record-home': {
      const type = el.dataset.type || '';
      const id = el.dataset.id || '';
      if (type && id) openRecordHome(app, type, id);
      break;
    }
    case 'record-done': {
      const type = el.dataset.type || '';
      const id = el.dataset.id || '';
      const rec = findRecord(stateRecords(state, todayKey), type, id);
      if (!rec) break;
      if (!updateRecord(state, type, id, { done: !rec.done })) break;
      const label = RECORD_TYPE_LABELS[type] || 'Record';
      addHistory(state, 'task', `${rec.done ? 'Reopened' : 'Completed'} ${label.toLowerCase()} · ${rec.title}`);
      app.toast(`${rec.done ? 'Reopened' : 'Done'} · ${rec.title}`);
      app.save();
      app.render();
      break;
    }
    case 'records-type': {
      const type = el.dataset.type || 'all';
      ui.recordType = type === 'all' || RECORD_TYPES.includes(type) ? type : 'all';
      ui.recordSelected = [];
      ui.recordLastKey = '';
      ui.recordFilter = '';
      app.render();
      break;
    }
    case 'records-status': {
      const status = el.dataset.status || 'all';
      ui.recordStatus = ['open', 'done'].includes(status) ? status : 'all';
      ui.recordSelected = [];
      ui.recordLastKey = '';
      ui.recordFilter = '';
      app.render();
      break;
    }
    case 'records-bulk-done':
    case 'records-bulk-open': {
      const entries = selectedRecordEntries(state, ui, todayKey);
      if (!entries.length) { app.toast('Select records first.'); break; }
      const done = act === 'records-bulk-done';
      const changed = bulkSetRecordsDone(state, entries, done);
      if (!changed) {
        app.toast(done ? 'Selected records are already done.' : 'Selected records are already open.');
        break;
      }
      addHistory(state, 'task', `Marked ${changed} ${changed === 1 ? 'record' : 'records'} ${done ? 'done' : 'open'}`);
      app.toast(`${done ? 'Done' : 'Open'} · ${changed} ${changed === 1 ? 'record' : 'records'}`);
      app.save();
      app.render();
      break;
    }
    case 'records-bulk-delete': {
      const entries = selectedRecordEntries(state, ui, todayKey);
      if (!entries.length) { app.toast('Select records first.'); break; }
      const n = entries.length;
      if (!window.confirm(`Delete ${n} selected ${n === 1 ? 'record' : 'records'}? This removes them from their pages too.`)) break;
      const snapshot = cloneJson(state);
      const changed = bulkDeleteRecords(state, entries);
      if (!changed) { app.toast('Could not delete the selected records.'); break; }
      ui.recordUndo = { snapshot, count: changed, keys: entries.map((r) => r.key) };
      ui.recordSelected = [];
      ui.recordLastKey = '';
      addHistory(state, 'capture', `Deleted ${changed} ${changed === 1 ? 'record' : 'records'} from Records`);
      app.toast(`${changed} ${changed === 1 ? 'record' : 'records'} deleted · Undo is in the list`);
      app.save();
      app.render();
      break;
    }
    case 'records-undo-delete': {
      const undo = ui.recordUndo;
      if (!undo || !undo.snapshot) { app.toast('Nothing to undo.'); break; }
      const restored = Object.assign({}, undo.snapshot);
      for (const key of Object.keys(state)) delete state[key];
      Object.assign(state, restored);
      const count = Number(undo.count) || 0;
      ui.recordUndo = null;
      ui.recordSelected = [];
      ui.recordLastKey = '';
      addHistory(state, 'capture', `Restored ${count} ${count === 1 ? 'record' : 'records'} from undo`);
      app.toast(`${count} ${count === 1 ? 'record' : 'records'} restored`);
      app.save();
      app.render();
      break;
    }
    case 'records-undo-dismiss': {
      ui.recordUndo = null;
      app.render();
      break;
    }
    case 'records-clear-selection': {
      ui.recordSelected = [];
      ui.recordLastKey = '';
      app.render();
      break;
    }
    case 'records-filter-open': {
      const saved = normalizeRecordFilters({ views: ui.recordFilters || [], activeId: ui.recordFilter || '' });
      const view = saved.views.find((item) => item.id === el.dataset.id);
      if (!view) break;
      ui.recordType = view.type;
      ui.recordStatus = view.status;
      ui.recordQuery = view.query;
      ui.recordFilter = view.id;
      ui.recordSelected = [];
      ui.recordLastKey = '';
      app.render();
      break;
    }
    case 'records-filter-del': {
      const id = el.dataset.id || '';
      ui.recordFilters = removeRecordFilter(ui.recordFilters || [], id);
      if (ui.recordFilter === id) ui.recordFilter = '';
      app.saveRecordFilters();
      app.render();
      app.toast('Saved filter removed');
      break;
    }
    case 'records-filter-new-toggle': {
      ui.recordFilterSave = !ui.recordFilterSave;
      app.render();
      break;
    }
    case 'records-filter-cancel': {
      ui.recordFilterSave = false;
      app.render();
      break;
    }
    case 'guest-open': {
      ui.guestView = true;
      ui.actor = GUEST;
      addHistory(state, 'capture', 'Opened read-only guest view');
      app.save();
      app.render();
      app.toast('Guest view on · read-only');
      break;
    }
    case 'guest-exit': {
      ui.guestView = false;
      ui.actor = SELF;
      app.render();
      app.toast('Back to owner view');
      break;
    }
    case 'actor-set': {
      const wanted = el.dataset.actor || SELF;
      const choices = actorChoices(state);
      const next = choices.includes(wanted) ? wanted : SELF;
      ui.actor = next;
      ui.guestView = next === GUEST;
      app.render();
      app.toast(next === GUEST ? 'Guest view on · read-only' : `Viewing as ${next === SELF ? 'Me' : next}`);
      break;
    }
    case 'guest-link-copy': {
      const link = `${location.origin}${location.pathname}?guest=1#today`;
      const copy = () => {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(link).then(() => app.toast('Guest link copied')).catch(() => app.toast('Could not copy the guest link'));
        } else {
          app.toast('Sharing is not available in this browser');
        }
      };
      copy();
      break;
    }
    case 'account-sync': {
      const res = syncNow(state, { todayKey });
      if (!res.ok) { app.toast(res.error || 'Sign in first.'); break; }
      addHistory(state, 'capture', `Synced ${res.records} ${res.records === 1 ? 'record' : 'records'} · version ${res.version}`);
      app.toast(res.changed ? `Synced · version ${res.version}` : 'Already up to date');
      app.save();
      app.render();
      break;
    }
    case 'account-signout': {
      state.account = signOut(state);
      addHistory(state, 'capture', 'Signed out of local account');
      app.toast('Signed out');
      app.save();
      app.render();
      break;
    }
    case 'owners-set-all': {
      state.pageOwners = setAllPageOwners(state.profile);
      ui.ownerView = 'all';
      addHistory(state, 'capture', 'Set every page owner');
      app.toast('Every page owner set');
      app.save();
      app.render();
      break;
    }
    case 'owners-clear': {
      state.pageOwners = {};
      ui.ownerView = 'all';
      addHistory(state, 'capture', 'Cleared page owners');
      app.toast('Page owners cleared');
      app.save();
      app.render();
      break;
    }
    case 'obj-open': {
      const type = el.dataset.object || '';
      const id = el.dataset.id || '';
      if (type && id) app.openObject(type, id);
      break;
    }
    case 'item-open-storage':
    case 'obj-open-storage': {
      const type = el.dataset.object || '';
      const id = el.dataset.id || '';
      if (type && id) app.focusObject(type, id);
      break;
    }
    case 'item-open-library': {
      app.closeDialog('item-dialog');
      ui.itemId = null;
      ui.libLadder = 'workbench';
      ui.libFilter = 'all';
      app.go('library');
      break;
    }
    case 'tl-add': {
      const day = el.dataset.day || '';
      const hour = Number(el.dataset.hour);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isFinite(hour)) return;
      app.openNewItem(day, hour);
      break;
    }
    case 'cal-mode': ui.calMode = el.dataset.mode || 'month'; ui.tlNotice = ''; app.render(); break;
    case 'cal-remind': {
      ui.reminders = ui.reminders === false;
      app.toast(ui.reminders ? 'Deadline reminders on' : 'Deadline reminders off');
      app.render();
      break;
    }
    case 'cal-cards': {
      ui.calCards = ui.calCards === false;
      app.toast(ui.calCards ? 'Cards shown on the calendar' : 'Cards hidden on the calendar');
      app.render();
      break;
    }
    case 'cal-day': {
      const key = el.dataset.key;
      if (!key) return;
      ui.calSelected = key;
      ui.calMonth = `${key.slice(0, 7)}-01`;
      ui.tlNotice = '';
      app.render();
      break;
    }
    case 'cal-open-day': {
      const key = el.dataset.key || '';
      if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return;
      ui.calSelected = key;
      ui.calMonth = `${key.slice(0, 7)}-01`;
      app.go('calendar');
      break;
    }
    case 'cal-open-loose': {
      ui.libLadder = 'loose';
      app.go('library');
      break;
    }
    case 'wb-todo-toggle': {
      if (roomGuard(app)) break;
      const room = activeRoom(state, ui);
      const sticky = room && (room.board || []).find((b) => b.id === el.dataset.id);
      if (!room || !sticky || sticky.kind !== 'todo') return;
      const task = sticky.taskId ? (state.tasks || []).find((t) => t.id === sticky.taskId) : null;
      if (task) {
        task.done = !task.done;
        task.doneAt = task.done ? new Date().toISOString() : null;
        for (const b of room.board) if (b.kind === 'todo' && b.taskId === task.id) b.done = task.done;
        if (task.done) addHistory(state, 'task', `Completed task · ${task.title}`);
        app.toast(task.done ? `Task done · ${task.title}` : `Task reopened · ${task.title}`);
      } else {
        sticky.done = !sticky.done;
        app.toast(sticky.done ? 'To-do scrap done' : 'To-do scrap reopened');
      }
      app.save();
      app.render();
      break;
    }

    /* ------------------------------------------------ daily & weekly pages */
    case 'day-prev': {
      ui.daySelected = addDays(selectedDayKey(ui, todayKey), -1);
      ui.dayMonth = `${ui.daySelected.slice(0, 7)}-01`;
      app.render();
      break;
    }
    case 'day-next': {
      ui.daySelected = addDays(selectedDayKey(ui, todayKey), 1);
      ui.dayMonth = `${ui.daySelected.slice(0, 7)}-01`;
      app.render();
      break;
    }
    case 'day-today':
      ui.daySelected = todayKey;
      ui.dayMonth = `${todayKey.slice(0, 7)}-01`;
      app.render();
      break;
    case 'day-pick': {
      const key = el.dataset.key;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(key || '')) return;
      ui.daySelected = key;
      ui.dayMonth = `${key.slice(0, 7)}-01`;
      app.render();
      break;
    }
    case 'day-month-prev': shiftSelectedMonth(app, -1); app.render(); break;
    case 'day-month-next': shiftSelectedMonth(app, 1); app.render(); break;
    case 'day-month': {
      const mi = Number(el.dataset.month);
      if (!Number.isInteger(mi) || mi < 0 || mi > 11) return;
      const cur = parseKey(selectedDayKey(ui, todayKey));
      const last = new Date(cur.getFullYear(), mi + 1, 0, 12).getDate();
      const next = new Date(cur.getFullYear(), mi, Math.min(cur.getDate(), last), 12);
      ui.daySelected = dateKey(next);
      ui.dayMonth = `${ui.daySelected.slice(0, 7)}-01`;
      app.render();
      break;
    }
    case 'day-week': {
      const key = el.dataset.key;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(key || '')) return;
      ui.weekSelected = startOfWeek(key);
      app.go('weekly');
      break;
    }
    case 'day-open-week':
      ui.weekSelected = startOfWeek(selectedDayKey(ui, todayKey));
      app.go('weekly');
      break;
    case 'day-priority-done': {
      const plan = ensureDayPlan(state, selectedDayKey(ui, todayKey));
      const i = Number(el.dataset.index);
      if (!plan.priorities[i]) return;
      plan.priorities[i].done = !plan.priorities[i].done;
      app.save();
      app.render();
      break;
    }
    case 'week-prev': {
      ui.weekSelected = addDays(selectedWeekKey(ui, todayKey), -7);
      app.render();
      break;
    }
    case 'week-next': {
      ui.weekSelected = addDays(selectedWeekKey(ui, todayKey), 7);
      app.render();
      break;
    }
    case 'week-today':
      ui.weekSelected = startOfWeek(todayKey);
      app.render();
      break;
    case 'week-open-day': {
      const key = el.dataset.key;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(key || '')) return;
      ui.daySelected = key;
      ui.dayMonth = `${key.slice(0, 7)}-01`;
      app.go('daily');
      break;
    }
    case 'week-priority-done': {
      const plan = ensureWeekPlan(state, selectedWeekKey(ui, todayKey));
      const i = Number(el.dataset.index);
      if (!plan.priorities[i]) return;
      plan.priorities[i].done = !plan.priorities[i].done;
      app.save();
      app.render();
      break;
    }

    /* -------------------------------------------------------- task tracker */
    case 'track-tab': {
      const tab = el.dataset.tab;
      ui.trackTab = ['overview', 'kanban', 'timeline'].includes(tab) ? tab : 'overview';
      app.render();
      break;
    }
    case 'track-day': {
      const key = el.dataset.key;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(key || '')) return;
      ui.daySelected = key;
      ui.dayMonth = `${key.slice(0, 7)}-01`;
      app.go('daily');
      break;
    }
    case 'track-priority-done': {
      const plan = ensureDayPlan(state, todayKey);
      const i = Number(el.dataset.index);
      if (!plan.priorities[i]) return;
      plan.priorities[i].done = !plan.priorities[i].done;
      app.save();
      app.render();
      break;
    }
    case 'board-move': {
      const task = (state.tasks || []).find((t) => t.id === el.dataset.id);
      if (!task) return;
      const current = taskStage(task, todayKey);
      const idx = KANBAN_STAGES.findIndex((s) => s.id === current);
      const dir = Number(el.dataset.dir) > 0 ? 1 : -1;
      const next = KANBAN_STAGES[clamp(idx + dir, 0, KANBAN_STAGES.length - 1)];
      if (!next || next.id === current) return;
      setTaskStage(task, next.id);
      if (next.id === 'done') addHistory(state, 'task', `Completed task · ${task.title}`);
      app.toast(`Moved to ${next.label} · ${task.title}`);
      app.save();
      app.render();
      break;
    }
    case 'phase-progress': {
      const found = findProjectPhase(state, el.dataset.id);
      if (!found) return;
      const { project, phase } = found;
      const before = clamp(Number(phase.progress) || 0, 0, 100);
      const next = clamp(before + (Number(el.dataset.delta) || 0), 0, 100);
      if (next === before) return;
      phase.progress = next;
      if (before < 100 && next >= 100) addHistory(state, 'task', `Completed phase · ${phase.title} (${project.title})`);
      app.toast(`${phase.title} · ${next}%`);
      app.save();
      app.render();
      break;
    }
    case 'phase-del': {
      const found = findProjectPhase(state, el.dataset.id);
      if (!found) return;
      const { project, phase } = found;
      if (!window.confirm(`Delete phase “${phase.title}”?`)) return;
      project.phases = project.phases.filter((x) => x.id !== phase.id);
      app.toast('Phase deleted');
      app.save();
      app.render();
      break;
    }
    case 'health-vitamin': {
      const h = ensureHealth(state);
      const v = h.vitamins.find((x) => x.id === el.dataset.id);
      if (!v) return;
      v.done = !v.done;
      app.save();
      app.render();
      break;
    }
    case 'health-fast-day': {
      const h = ensureHealth(state);
      const key = el.dataset.key;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(key || '')) return;
      h.fasting.log[key] = !h.fasting.log[key];
      app.save();
      app.render();
      break;
    }
    case 'run-del': {
      const h = ensureHealth(state);
      if (!window.confirm('Delete this run?')) return;
      h.runs = h.runs.filter((r) => r.id !== el.dataset.id);
      app.toast('Run deleted');
      app.save();
      app.render();
      break;
    }

    /* -------------------------------------------------------- life planner */
    case 'life-tab': {
      const tab = el.dataset.tab;
      ui.lifeTab = ['goals', 'vision', 'journal', 'travel', 'learning', 'finance'].includes(tab) ? tab : 'goals';
      app.render();
      break;
    }
    case 'life-goal-toggle': {
      const life = ensureLife(state);
      const goal = life.goals.find((g) => g.id === el.dataset.goal);
      const m = goal && goal.milestones.find((x) => x.id === el.dataset.id);
      if (!m) return;
      m.done = !m.done;
      if (m.done && lifeGoalCompleted(goal)) {
        addHistory(state, 'task', `Completed goal · ${goal.title}`);
        app.toast(`Goal complete · ${goal.title}`);
      }
      app.save();
      app.render();
      break;
    }
    case 'life-goal-del': {
      const life = ensureLife(state);
      const goal = life.goals.find((g) => g.id === el.dataset.id);
      if (!goal) return;
      if (!window.confirm(`Delete goal “${goal.title}” and its milestones?`)) return;
      life.goals = life.goals.filter((g) => g.id !== goal.id);
      app.toast('Goal deleted');
      app.save();
      app.render();
      break;
    }
    case 'goal-template': {
      const tpl = GOAL_TEMPLATES.find((t) => t.id === el.dataset.template);
      if (!tpl) return;
      const life = ensureLife(state);
      const due = addDays(todayKey, tpl.dueDays);
      life.goals.unshift({
        id: uid('lg'), area: tpl.area, title: tpl.title, target: tpl.target,
        period: goalPeriod(due), priority: tpl.priority, start: todayKey, due, motivation: tpl.motivation,
        milestones: tpl.milestones.map((m) => ({ id: uid('lm'), text: m.text, done: false, due: '' })),
        steps: tpl.steps.map((s) => ({ id: uid('ls'), text: s.text, status: 'todo', due: '' })),
        support: tpl.support.map((s) => ({ id: uid('lsu'), text: s.text, done: false })),
        notes: '',
      });
      addHistory(state, 'capture', `Added goal template · ${tpl.title}`);
      app.toast(`Template added · ${tpl.title}`);
      app.save();
      app.render();
      break;
    }
    case 'life-step-toggle': {
      const life = ensureLife(state);
      const goal = life.goals.find((g) => g.id === el.dataset.goal);
      const step = goal && goal.steps.find((s) => s.id === el.dataset.id);
      if (!step) return;
      step.status = nextStepStatus(step.status || 'todo');
      app.save();
      app.render();
      break;
    }
    case 'life-step-del': {
      const life = ensureLife(state);
      const goal = life.goals.find((g) => g.id === el.dataset.goal);
      if (!goal) return;
      goal.steps = goal.steps.filter((s) => s.id !== el.dataset.id);
      app.save();
      app.render();
      break;
    }
    case 'life-support-toggle': {
      const life = ensureLife(state);
      const goal = life.goals.find((g) => g.id === el.dataset.goal);
      const item = goal && goal.support.find((s) => s.id === el.dataset.id);
      if (!item) return;
      item.done = !item.done;
      app.save();
      app.render();
      break;
    }
    case 'vision-filter': {
      ui.visionFilter = el.dataset.area || 'all';
      app.render();
      break;
    }
    case 'life-vision-del': {
      const life = ensureLife(state);
      const vision = life.visions.find((v) => v.id === el.dataset.id);
      if (!vision) return;
      if (!window.confirm(`Remove “${vision.title}” from the vision board?`)) return;
      life.visions = life.visions.filter((v) => v.id !== vision.id);
      app.toast('Vision card removed');
      app.save();
      app.render();
      break;
    }
    case 'journal-print': {
      openPrintWindow(app, journalPrintHtml(state, selectedJournalDay(ui, todayKey), { todayKey }), 'Allow pop-ups to print the diary');
      break;
    }
    case 'journal-print-week': {
      const from = startOfWeek(selectedJournalDay(ui, todayKey));
      const to = addDays(from, 6);
      openPrintWindow(app, journalPrintRangeHtml(state, from, to, { todayKey }), 'Allow pop-ups to print the diary week');
      break;
    }
    case 'journal-template': {
      const tpl = el.dataset.template || 'blank';
      ui.journalEdit = '';
      ui.journalTemplate = tpl;
      app.render();
      const editor = document.getElementById('journal-editor');
      if (editor && editor.scrollIntoView) {
        try { editor.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (err) { /* ignore */ }
      }
      break;
    }
    case 'journal-day-prev': {
      ui.journalDay = addDays(selectedJournalDay(ui, todayKey), -1);
      ui.journalEdit = '';
      app.render();
      break;
    }
    case 'journal-day-next': {
      ui.journalDay = addDays(selectedJournalDay(ui, todayKey), 1);
      ui.journalEdit = '';
      app.render();
      break;
    }
    case 'journal-day-today': {
      ui.journalDay = '';
      ui.journalEdit = '';
      app.render();
      break;
    }
    case 'journal-day-pick': {
      const key = validJournalDay(el.dataset.key);
      if (!key) break;
      ui.journalDay = key;
      ui.journalEdit = '';
      app.render();
      break;
    }
    case 'journal-edit': {
      const id = el.dataset.id || '';
      if (!id) break;
      ui.journalEdit = id;
      app.render();
      const editor = document.getElementById('journal-editor');
      if (editor && editor.scrollIntoView) {
        try { editor.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (err) { /* ignore */ }
      }
      break;
    }
    case 'journal-cancel-edit': {
      ui.journalEdit = '';
      app.render();
      break;
    }
    case 'journal-del': {
      const id = el.dataset.id || '';
      const entry = (state.life && Array.isArray(state.life.journal) ? state.life.journal : []).find((e) => e.id === id);
      if (!entry) return;
      if (!window.confirm(`Delete journal note “${entry.title || 'Journal entry'}”?`)) return;
      state.life = removeJournalEntry(ensureLife(state), id);
      if (ui.journalEdit === id) ui.journalEdit = '';
      addHistory(state, 'note', `Deleted journal note · ${entry.title || 'Journal entry'}`);
      app.toast('Journal note deleted');
      app.save();
      app.render();
      break;
    }
    case 'gym-print': {
      openPrintWindow(app, gymPrintHtml(state.gym, { todayKey }), 'Allow pop-ups to print the gym log');
      break;
    }
    case 'gym-print-week': {
      const from = startOfWeek(todayKey);
      openPrintWindow(app, gymPrintHtml(state.gym, { todayKey, from, to: addDays(from, 6) }), 'Allow pop-ups to print the gym week');
      break;
    }
    case 'weekly-summary-print': {
      openPrintWindow(app, weeklySummaryHtml(state, todayKey), 'Allow pop-ups to print the weekly summary');
      break;
    }
    case 'gym-use-template': {
      const id = el.dataset.id || '';
      const gym = normalizeGym(state.gym);
      if (!gym.templates.some((t) => t.id === id)) break;
      ui.gymEdit = '';
      ui.gymTemplate = id;
      app.render();
      const editor = document.getElementById('gym-editor');
      if (editor && editor.scrollIntoView) {
        try { editor.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (err) { /* ignore */ }
      }
      break;
    }
    case 'gym-clear-template': {
      ui.gymTemplate = '';
      app.render();
      break;
    }
    case 'gym-template-del': {
      const id = el.dataset.id || '';
      const gym = normalizeGym(state.gym);
      const tpl = gym.templates.find((t) => t.id === id);
      if (!tpl) break;
      if (!window.confirm(`Delete workout template “${tpl.name}”?`)) break;
      const next = deleteGymTemplate(state.gym, id);
      if (!next) break;
      state.gym = next;
      if (ui.gymTemplate === id) ui.gymTemplate = '';
      app.toast('Workout template deleted');
      app.save();
      app.render();
      break;
    }
    case 'reminder-browser': {
      if (typeof Notification === 'undefined') {
        app.toast('This browser has no notification support. Use the reminders on this page.');
        break;
      }
      if (Notification.permission === 'granted') {
        app.toast('Browser alerts are on for reminders.');
      } else if (Notification.permission === 'denied') {
        app.toast('Browser alerts are blocked in this browser.');
      } else {
        Notification.requestPermission().then((perm) => {
          app.toast(perm === 'granted' ? 'Browser alerts are on for reminders.' : 'Browser alerts were not allowed.');
        }).catch(() => app.toast('Browser alerts could not be turned on.'));
      }
      break;
    }
    case 'gym-edit': {
      const id = el.dataset.id || '';
      if (!id) break;
      ui.gymEdit = id;
      app.render();
      const editor = document.getElementById('gym-editor');
      if (editor && editor.scrollIntoView) {
        try { editor.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (err) { /* ignore */ }
      }
      break;
    }
    case 'gym-cancel-edit': {
      ui.gymEdit = '';
      app.render();
      break;
    }
    case 'gym-del': {
      const id = el.dataset.id || '';
      const session = normalizeGym(state.gym).sessions.find((s) => s.id === id);
      if (!session) return;
      if (!window.confirm(`Delete workout “${session.title}”?`)) return;
      const next = deleteGymSession(state.gym, id);
      if (!next) return;
      state.gym = next;
      if (ui.gymEdit === id) ui.gymEdit = '';
      addHistory(state, 'task', `Deleted workout · ${session.title}`);
      app.toast('Workout deleted');
      app.save();
      app.render();
      break;
    }
    case 'life-journal-del': {
      const life = ensureLife(state);
      const entry = life.journal.find((e) => e.id === el.dataset.id);
      if (!entry) return;
      if (!window.confirm(`Delete journal entry “${entry.title || 'Journal entry'}”?`)) return;
      life.journal = life.journal.filter((e) => e.id !== entry.id);
      app.toast('Journal entry deleted');
      app.save();
      app.render();
      break;
    }
    case 'life-trip-toggle': {
      const life = ensureLife(state);
      const trip = life.trips.find((t) => t.id === el.dataset.id);
      if (!trip) return;
      const order = ['planning', 'booked', 'done'];
      const idx = order.indexOf(trip.status);
      trip.status = order[(idx + 1) % order.length];
      const label = trip.status === 'booked' ? 'Booked' : trip.status === 'done' ? 'Done' : 'Planning';
      app.toast(`${trip.place} · ${label}`);
      app.save();
      app.render();
      break;
    }
    case 'life-trip-del': {
      const life = ensureLife(state);
      const trip = life.trips.find((t) => t.id === el.dataset.id);
      if (!trip) return;
      if (!window.confirm(`Delete trip “${trip.place}”?`)) return;
      life.trips = life.trips.filter((t) => t.id !== trip.id);
      app.toast('Trip deleted');
      app.save();
      app.render();
      break;
    }
    case 'life-skill-toggle': {
      const life = ensureLife(state);
      const skill = life.learning.find((s) => s.id === el.dataset.skill);
      const item = skill && skill.items.find((x) => x.id === el.dataset.id);
      if (!item) return;
      item.done = !item.done;
      app.save();
      app.render();
      break;
    }
    case 'life-skill-del': {
      const life = ensureLife(state);
      const skill = life.learning.find((s) => s.id === el.dataset.id);
      if (!skill) return;
      if (!window.confirm(`Delete skill “${skill.title}” and its steps?`)) return;
      life.learning = life.learning.filter((s) => s.id !== skill.id);
      app.toast('Skill deleted');
      app.save();
      app.render();
      break;
    }
    case 'life-expense-del': {
      const life = ensureLife(state);
      const expense = life.finance.expenses.find((e) => e.id === el.dataset.id);
      if (!expense) return;
      if (!window.confirm(`Delete expense “${expense.label}”?`)) return;
      life.finance.expenses = life.finance.expenses.filter((e) => e.id !== expense.id);
      app.toast('Expense deleted');
      app.save();
      app.render();
      break;
    }
    case 'habit-prev':
    case 'habit-next': {
      const cur = habitMonthKey(ui, todayKey);
      const d = parseKey(cur);
      const moved = new Date(d.getFullYear(), d.getMonth() + (act === 'habit-next' ? 1 : -1), 1, 12);
      ui.habitMonth = dateKey(moved);
      app.render();
      break;
    }
    case 'habit-today': {
      ui.habitMonth = `${todayKey.slice(0, 7)}-01`;
      app.render();
      break;
    }
    case 'habit-toggle': {
      const key = el.dataset.key;
      const hid = el.dataset.habit;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(key || '') || !hid || key > todayKey) return;
      const h = ensureHealth(state);
      if (!h.habitLog[key] || typeof h.habitLog[key] !== 'object') h.habitLog[key] = {};
      h.habitLog[key][hid] = !h.habitLog[key][hid];
      app.save();
      app.render();
      break;
    }
    case 'habit-del': {
      const h = ensureHealth(state);
      const habit = h.habits.find((x) => x.id === el.dataset.id);
      if (!habit) return;
      if (!window.confirm(`Delete habit “${habit.name}”?`)) return;
      h.habits = h.habits.filter((x) => x.id !== habit.id);
      for (const k of Object.keys(h.habitLog)) {
        if (h.habitLog[k] && typeof h.habitLog[k] === 'object') delete h.habitLog[k][habit.id];
      }
      addHistory(state, 'capture', `Deleted habit · ${habit.name}`);
      app.toast('Habit deleted');
      app.save();
      app.render();
      break;
    }
    case 'planner-event-del': {
      const events = ensureEvents(state);
      const ev = events.find((e) => e.id === el.dataset.id);
      if (!ev) return;
      if (!window.confirm(`Delete event “${ev.title}”?`)) return;
      state.planner.events = events.filter((e) => e.id !== ev.id);
      app.toast('Event deleted');
      app.save();
      app.render();
      break;
    }
    case 'backup-summary-dismiss': {
      ui.backupSummary = null;
      app.render();
      break;
    }
    case 'export-backup': {
      try {
        const layout = setDashCalMode(ui.dashLayout, ui.dashCalMode);
        const payload = JSON.stringify({ ...state, settings: { dashLayout: layout, dashCalMode: layout.calMode, tileTemplates: getTileTemplateStore(), tileBuilder: getBuilderStore(), profiles: loadProfiles(), plannerTemplates: loadUserTemplates(), statLinks: normalizeStatLinks(ui.statLinks), revisions: getRevisionStore() } }, null, 2);
        const blob = new Blob([payload], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `day-planner-backup-${todayKey}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        addHistory(state, 'capture', 'Exported a planner backup');
        app.save();
        app.toast('Backup file downloaded');
        app.render();
      } catch (err) {
        app.toast('Could not export the backup.');
      }
      break;
    }

    /* ----------------------------------------------------- covers & more */
    case 'pick-cover': {
      const cover = coverById(el.dataset.cover);
      if (!cover || cover.id !== el.dataset.cover) return;
      state.profile = state.profile && typeof state.profile === 'object' ? state.profile : {};
      state.profile.cover = cover.id;
      addHistory(state, 'capture', `Changed planner cover · ${cover.name}`);
      app.toast(`Cover set · ${cover.name}`);
      app.save();
      app.render();
      break;
    }
    case 'prod-toggle': {
      const prod = ensureProductivity(state);
      const list = el.dataset.list;
      const item = list === 'todo'
        ? prod.toDo.find((x) => x.id === el.dataset.id)
        : (prod.routines[list] || []).find((x) => x.id === el.dataset.id);
      if (!item) return;
      item.done = !item.done;
      app.save();
      app.render();
      break;
    }
    case 'prod-del': {
      const prod = ensureProductivity(state);
      const list = el.dataset.list;
      if (list === 'todo') prod.toDo = prod.toDo.filter((x) => x.id !== el.dataset.id);
      else if (prod.routines[list]) prod.routines[list] = prod.routines[list].filter((x) => x.id !== el.dataset.id);
      app.save();
      app.render();
      break;
    }
    case 'health-mood':
    case 'health-energy': {
      const check = todayCheckin(state, todayKey);
      const field = act === 'health-mood' ? 'mood' : 'energy';
      const n = clamp(Math.round(Number(el.dataset.value) || 0), 1, 5);
      check[field] = check[field] === n ? 0 : n;
      app.save();
      app.render();
      break;
    }
    case 'health-water': {
      const check = todayCheckin(state, todayKey);
      check.water = clamp((Number(check.water) || 0) + (Number(el.dataset.delta) || 0), 0, 20);
      app.save();
      app.render();
      break;
    }
    case 'health-habit': {
      const h = ensureHealth(state);
      const key = el.dataset.key;
      const hid = el.dataset.habit;
      if (!key || !hid) return;
      if (!h.habitLog[key] || typeof h.habitLog[key] !== 'object') h.habitLog[key] = {};
      h.habitLog[key][hid] = !h.habitLog[key][hid];
      app.save();
      app.render();
      break;
    }
    case 'health-workout-done': {
      const h = ensureHealth(state);
      const w = h.workouts.find((x) => x.id === el.dataset.id);
      if (!w) return;
      w.done = !w.done;
      if (w.done) addHistory(state, 'task', `Completed workout · ${w.plan || w.label || 'Workout'}`);
      app.toast(w.done ? `Workout done · ${w.label || w.day || ''}`.trim() : 'Workout reopened');
      app.save();
      app.render();
      break;
    }

    case 'timer-start': app.startTimer(); break;
    case 'timer-reset': app.resetTimer(); break;
    case 'timer-skip': app.skipTimer(); break;
    case 'timer-mode': {
      const mode = el.dataset.mode === 'short' || el.dataset.mode === 'long' ? el.dataset.mode : 'focus';
      app.setTimerMode(mode);
      app.render();
      break;
    }

    /* ---------------------------------------------------- dashboard */
    case 'dash-slide': {
      app.setDashSlide(Number(el.dataset.slide) || 0);
      break;
    }
    case 'dash-prev': {
      const slides = normalizeDashLayout(ui.dashLayout).slides;
      app.setDashSlide(clamp((Number(ui.dashSlide) || 0) - 1, 0, slides - 1));
      break;
    }
    case 'dash-next': {
      const slides = normalizeDashLayout(ui.dashLayout).slides;
      app.setDashSlide(clamp((Number(ui.dashSlide) || 0) + 1, 0, slides - 1));
      break;
    }
    case 'dash-stats-prev':
    case 'dash-stats-next': {
      app.scrollDashStats(act === 'dash-stats-prev' ? -1 : 1);
      break;
    }
    case 'dash-edit': {
      ui.dashEdit = !ui.dashEdit;
      if (!ui.dashEdit) ui.tileSetup = null;
      app.render();
      break;
    }
    case 'tile-setup': {
      const widgetId = el.dataset.widget || '';
      ui.tileSetup = ui.tileSetup === widgetId ? null : (widgetId || null);
      app.render();
      break;
    }
    case 'tile-zoom': app.openTileZoom(el.dataset.widget || ''); break;
    case 'tile-zoom-close': app.closeDialog('tile-zoom-dialog'); break;
    case 'tile-templates-open': app.openTileTemplates(); break;
    case 'tile-template-close': app.closeDialog('tile-templates-dialog'); break;
    case 'tile-template-new':
      ui.tileTemplateEdit = '__new';
      ui.tileTemplateDraft = { title: '', icon: 'spark', head: true, tools: 'head' };
      ui.tileTemplateSize = 'regular';
      app.renderTileTemplates();
      break;
    case 'tile-template-edit': {
      const id = el.dataset.id || '';
      ui.tileTemplateEdit = id;
      ui.tileTemplateDraft = id ? templateDraftWithDefaults(resolveTileTemplate(id)) : null;
      ui.tileTemplateSize = 'regular';
      app.renderTileTemplates();
      break;
    }
    case 'tile-template-size': {
      const size = el.dataset.size || 'regular';
      ui.tileTemplateSize = BUILDER_SIZES.includes(size) ? size : 'regular';
      app.renderTileTemplates();
      break;
    }
    case 'tile-template-variant-reset': {
      const size = el.dataset.size || '';
      if (!BUILDER_SIZES.includes(size)) break;
      const draft = templateDraftWithDefaults(ui.tileTemplateDraft);
      draft.variants = { ...(draft.variants || {}) };
      draft.variants[size] = { columns: null, hide: [], showShortcuts: null, showContent: null, clickable: null };
      ui.tileTemplateDraft = draft;
      app.renderTileTemplates();
      break;
    }
    case 'tile-template-duplicate': {
      const sourceId = el.dataset.id || '';
      if (!sourceId) return;
      const newId = duplicateTileTemplate(sourceId);
      ui.tileTemplateEdit = newId;
      ui.tileTemplateDraft = templateDraftWithDefaults(resolveTileTemplate(newId));
      app.toast('Template copied');
      app.renderTileTemplates();
      break;
    }
    case 'tile-template-delete': {
      const templateId = el.dataset.id || '';
      if (!templateId) return;
      if (!window.confirm('Delete this template? Tiles that use it go back to their default template.')) return;
      deleteTileTemplate(templateId);
      if (ui.tileTemplateEdit === templateId) { ui.tileTemplateEdit = ''; ui.tileTemplateDraft = null; }
      app.toast('Template removed');
      app.render();
      app.renderTileTemplates();
      break;
    }
    case 'tile-template-reset': {
      if (!window.confirm('Reset all tile templates? Custom templates and edits are removed.')) return;
      resetTileTemplates();
      ui.tileTemplateEdit = '';
      ui.tileTemplateDraft = null;
      app.toast('Tile templates reset');
      app.render();
      app.renderTileTemplates();
      break;
    }
    case 'tile-template-revision-save': {
      const targetId = String(ui.tileTemplateEdit || '');
      if (!targetId || targetId === '__new') { app.toast('Save the template first to keep revisions.'); break; }
      const form = typeof document !== 'undefined' ? document.querySelector('form[data-form="tile-template"]') : null;
      const { draft, errors } = readTemplateForm(form);
      if (!draft || errors.length) { app.toast(errors[0] || 'Could not read the template.'); break; }
      const labelEl = document.getElementById('tile-template-revision-label');
      const rev = saveRevision('template', targetId, labelEl ? labelEl.value.trim() : '', templateDraftWithDefaults(draft));
      if (!rev) { app.toast('Could not save the revision.'); break; }
      app.toast(`Revision saved · ${rev.label}`);
      app.renderTileTemplates();
      break;
    }
    case 'tile-template-revision-use': {
      const targetId = String(ui.tileTemplateEdit || '');
      if (!targetId || targetId === '__new') break;
      const rev = getRevision('template', targetId, el.dataset.id || '');
      if (!rev) { app.toast('Revision not found.'); break; }
      ui.tileTemplateDraft = templateDraftWithDefaults(rev.data);
      app.toast(`Loaded revision · ${rev.label}`);
      app.renderTileTemplates();
      break;
    }
    case 'tile-template-revision-delete': {
      const targetId = String(ui.tileTemplateEdit || '');
      if (!targetId || targetId === '__new') break;
      if (!deleteRevision('template', targetId, el.dataset.id || '')) break;
      app.toast('Revision deleted');
      app.renderTileTemplates();
      break;
    }
    case 'tile-builder-open': app.openTileBuilder(); break;
    case 'builder-open': app.openTileBuilder(el.dataset.id || ''); break;
    case 'builder-close': app.closeDialog('tile-builder-dialog'); break;
    case 'builder-undo': undoBuilder(app); break;
    case 'builder-open-template': {
      const id = el.dataset.id || '';
      if (!id) break;
      app.closeDialog('tile-builder-dialog');
      app.openTileTemplates(id);
      break;
    }
    case 'tile-template-open-tile': {
      const id = el.dataset.id || '';
      if (!id || !getBuilderTile(id)) break;
      app.closeDialog('tile-templates-dialog');
      app.openTileBuilder(id);
      break;
    }
    case 'builder-new': {
      ui.builderEdit = '';
      ui.builderDraft = defaultBuilderTile({ id: 'tile-custom', title: 'Custom tile' });
      ui.builderSize = 'regular';
      resetBuilderUndo(ui);
      app.renderTileBuilder();
      break;
    }
    case 'builder-select': {
      const id = el.dataset.id || '';
      if (builtinTileSpec(id)) {
        ui.builderEdit = id;
        ui.builderDraft = null;
      } else {
        const doc = getBuilderTile(id);
        if (!doc) return;
        ui.builderEdit = id;
        ui.builderDraft = doc;
      }
      ui.builderSize = 'regular';
      resetBuilderUndo(ui);
      app.renderTileBuilder();
      break;
    }
    case 'builder-copy': {
      const spec = builtinTileSpec(el.dataset.id || '');
      if (!spec) return;
      ui.builderEdit = '';
      ui.builderDraft = defaultBuilderTile({
        id: 'tile-custom', title: `${spec.title} copy`, icon: spec.icon, width: spec.span, minW: spec.minW, defaultH: 0,
        blocks: [{ id: 'b1', type: 'text', heading: '', text: `Custom version of ${spec.title}. Replace this text with your own content.` }],
      });
      ui.builderSize = 'regular';
      resetBuilderUndo(ui);
      app.renderTileBuilder();
      break;
    }
    case 'builder-add-block': {
      recordBuilderUndo(ui, 'Add block');
      const draft = normalizeBuilderTile(ui.builderDraft || defaultBuilderTile());
      draft.blocks.push(newBuilderBlock(el.dataset.type || 'text', draft.blocks.length));
      ui.builderDraft = draft;
      app.renderTileBuilder();
      break;
    }
    case 'builder-remove-block': {
      recordBuilderUndo(ui, 'Remove block');
      const blockId = el.dataset.id || '';
      const draft = normalizeBuilderTile(ui.builderDraft || defaultBuilderTile());
      draft.blocks = draft.blocks.filter((b) => b.id !== blockId);
      for (const size of BUILDER_SIZES) {
        if (draft.variants[size]) draft.variants[size].hide = draft.variants[size].hide.filter((id) => id !== blockId);
      }
      ui.builderDraft = draft;
      app.renderTileBuilder();
      break;
    }
    case 'builder-move-block': {
      recordBuilderUndo(ui, 'Move block');
      const draft = normalizeBuilderTile(ui.builderDraft || defaultBuilderTile());
      const next = moveBuilderBlock(draft, el.dataset.id || '', Number(el.dataset.dir));
      ui.builderDraft = normalizeBuilderTile(next);
      app.renderTileBuilder();
      break;
    }
    case 'builder-duplicate-block': {
      recordBuilderUndo(ui, 'Copy block');
      const draft = normalizeBuilderTile(ui.builderDraft || defaultBuilderTile());
      const next = duplicateBuilderBlock(draft, el.dataset.id || '');
      ui.builderDraft = normalizeBuilderTile(next);
      app.renderTileBuilder();
      break;
    }
    case 'builder-size': {
      const size = el.dataset.size || 'regular';
      ui.builderSize = BUILDER_SIZES.includes(size) ? size : 'regular';
      app.renderTileBuilder();
      break;
    }
    case 'builder-variant-reset': {
      const size = el.dataset.size || '';
      if (!BUILDER_SIZES.includes(size)) break;
      recordBuilderUndo(ui, 'Reset size conditions');
      const draft = normalizeBuilderTile(ui.builderDraft || defaultBuilderTile());
      if (!draft.variants[size]) break;
      draft.variants[size] = { columns: null, hide: draft.variants[size].hide || [], showShortcuts: null, showContent: null, clickable: null };
      ui.builderDraft = normalizeBuilderTile(draft);
      app.renderTileBuilder();
      break;
    }
    case 'builder-duplicate': {
      recordBuilderUndo(ui, 'Copy tile');
      const copy = duplicateBuilderTile(el.dataset.id || '');
      if (!copy) return;
      ui.builderEdit = copy.id;
      ui.builderDraft = copy;
      app.toast('Tile copied');
      app.renderTileBuilder();
      break;
    }
    case 'builder-delete': {
      const id = el.dataset.id || ui.builderEdit;
      if (!id) return;
      if (!window.confirm('Delete this custom tile? It is removed from the dashboard too.')) return;
      recordBuilderUndo(ui, 'Delete tile');
      deleteBuilderTile(id);
      let layout = normalizeDashLayout(ui.dashLayout);
      layout = removeWidget(layout, id);
      ui.dashLayout = layout;
      if (ui.expandedTile === id) ui.expandedTile = null;
      app.saveDash();
      ui.builderEdit = '';
      ui.builderDraft = defaultBuilderTile({ id: 'tile-custom', title: 'Custom tile' });
      app.toast('Tile deleted');
      app.render();
      app.renderTileBuilder();
      break;
    }
    case 'builder-revision-save': {
      const targetId = el.dataset.id || (ui.builderDraft && ui.builderDraft.id) || '';
      if (!targetId || !getBuilderTile(targetId)) { app.toast('Save the tile first to keep revisions.'); break; }
      const labelEl = document.getElementById('builder-revision-label');
      const data = normalizeBuilderTile(ui.builderDraft || getBuilderTile(targetId));
      const rev = saveRevision('tile', targetId, labelEl ? labelEl.value.trim() : '', data);
      if (!rev) { app.toast('Could not save the revision.'); break; }
      app.toast(`Revision saved · ${rev.label}`);
      app.renderTileBuilder();
      break;
    }
    case 'builder-revision-use': {
      const targetId = normalizeBuilderTile(ui.builderDraft || defaultBuilderTile()).id;
      const rev = getRevision('tile', targetId, el.dataset.id || '');
      if (!rev) { app.toast('Revision not found.'); break; }
      recordBuilderUndo(ui, `Use revision ${rev.label}`);
      ui.builderDraft = normalizeBuilderTile(rev.data);
      app.toast(`Loaded revision · ${rev.label}`);
      app.renderTileBuilder();
      break;
    }
    case 'builder-revision-delete': {
      const targetId = normalizeBuilderTile(ui.builderDraft || defaultBuilderTile()).id;
      if (!deleteRevision('tile', targetId, el.dataset.id || '')) break;
      app.toast('Revision deleted');
      app.renderTileBuilder();
      break;
    }
    case 'builder-check': {
      const builderOpen = Boolean(document.getElementById('tile-builder-dialog')?.open);
      if (builderOpen && getBuilderTile(el.dataset.tile || '')) recordBuilderUndo(ui, 'Toggle check');
      const doc = toggleBuilderCheck(el.dataset.tile || '', el.dataset.block || '', Number(el.dataset.index));
      if (!doc) return;
      if (builderOpen) {
        const draft = normalizeBuilderTile(ui.builderDraft || defaultBuilderTile());
        const block = draft.blocks.find((b) => b.id === el.dataset.block && b.type === 'checklist');
        const item = block && block.items[Number(el.dataset.index)];
        if (item) item.done = !item.done;
        ui.builderDraft = normalizeBuilderTile(draft);
        app.renderTileBuilder();
      }
      app.render();
      break;
    }
    case 'needed-jump': {
      let layout = normalizeDashLayout(ui.dashLayout);
      if (!layout.pages.some((page) => page.includes('needed'))) {
        layout = addWidget(layout, 'needed', clamp(Number(ui.dashSlide) || 0, 0, layout.slides - 1));
        ui.dashLayout = layout;
        app.saveDash();
      }
      const pageIndex = layout.pages.findIndex((page) => page.includes('needed'));
      if (pageIndex >= 0) ui.dashSlide = pageIndex;
      ui.neededOpen = { ...(ui.neededOpen || {}), groceries: true };
      saveNeededState(ui);
      app.go('today');
      app.render();
      setTimeout(() => {
        const tile = document.querySelector('.dash-widget[data-widget="needed"]');
        if (tile && tile.scrollIntoView) {
          try { tile.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (err) { /* ignore */ }
        }
      }, 80);
      break;
    }
    case 'calc-open': app.openCalculator(); break;
    case 'calc-close': app.closeDialog('calc-dialog'); break;
    case 'calc-key': app.calcKey(el.dataset.key || ''); break;
    case 'dash-reset-size': {
      const def = widgetDef(el.dataset.widget);
      if (!def) return;
      ui.dashLayout = setWidgetSize(ui.dashLayout, def.id, { w: def.span, h: 0 });
      app.saveDash();
      app.render();
      break;
    }
    case 'dash-fit-height': {
      const def = widgetDef(el.dataset.widget);
      if (!def) return;
      const cur = widgetSize(ui.dashLayout, def.id);
      ui.dashLayout = setWidgetSize(ui.dashLayout, def.id, { w: cur.w, h: 0 });
      app.saveDash();
      app.toast('Tile height fitted to content');
      app.render();
      break;
    }
    case 'dash-focus': {
      app.toggleFocusMode();
      break;
    }
    case 'stack-tab': {
      ui.stackTabs = { ...(ui.stackTabs || {}), [el.dataset.stack]: el.dataset.tab };
      app.render();
      break;
    }
    case 'dash-add-stack': {
      const layout = normalizeDashLayout(ui.dashLayout);
      ui.dashLayout = addStack(layout, el.dataset.stack, clamp(Number(ui.dashSlide) || 0, 0, layout.slides - 1));
      app.saveDash();
      app.render();
      break;
    }
    case 'weather-refresh': {
      app.refreshWeather(null, { force: true });
      break;
    }
    case 'weather-unit': {
      ui.dashLayout = setDashWeatherUnit(ui.dashLayout, el.dataset.unit === 'c' ? 'c' : 'f');
      app.saveDash();
      app.toast(`Temperature unit set to ${el.dataset.unit === 'c' ? '°C' : '°F'}`);
      app.render();
      break;
    }
    case 'weather-locate': {
      app.locateWeather();
      break;
    }
    case 'dash-slides': {
      const count = clamp(Math.round(Number(el.dataset.count) || 1), 1, 3);
      ui.dashLayout = setSlideCount(ui.dashLayout, count);
      ui.dashSlide = clamp(Number(ui.dashSlide) || 0, 0, count - 1);
      app.saveDash();
      app.toast(`${count} dashboard ${count === 1 ? 'screen' : 'screens'}`);
      app.render();
      break;
    }
    case 'dash-move': {
      ui.dashLayout = moveWidget(ui.dashLayout, el.dataset.widget, el.dataset.dir === 'up' ? -1 : 1);
      app.saveDash();
      app.render();
      break;
    }
    case 'dash-shift': {
      ui.dashLayout = shiftWidget(ui.dashLayout, el.dataset.widget, Number(el.dataset.dir) === -1 ? -1 : 1);
      app.saveDash();
      app.render();
      break;
    }
    case 'dash-remove': {
      const def = widgetDef(el.dataset.widget);
      if (!def) return;
      ui.dashLayout = removeWidget(ui.dashLayout, def.id);
      if (ui.tileSetup === def.id) ui.tileSetup = null;
      app.saveDash();
      app.toast(`${def.title} widget removed · add it back from Edit layout`);
      app.render();
      break;
    }
    case 'dash-resize': {
      const axis = el.dataset.axis === 'h' ? 'h' : 'w';
      const dir = Number(el.dataset.dir) < 0 ? -1 : 1;
      ui.dashLayout = resizeWidget(ui.dashLayout, el.dataset.widget, axis, dir);
      app.saveDash();
      app.render();
      break;
    }
    case 'dash-add-widget': {
      const def = widgetDef(el.dataset.widget);
      if (!def) return;
      const layout = normalizeDashLayout(ui.dashLayout);
      ui.dashLayout = addWidget(layout, def.id, clamp(Number(ui.dashSlide) || 0, 0, layout.slides - 1));
      app.saveDash();
      app.render();
      break;
    }
    case 'dash-tidy': {
      if (app.tidyDashScreen()) {
        app.saveDash();
        app.toast('Screen tidied and saved');
        app.render();
      } else {
        app.toast('No empty gaps to tidy on this screen');
      }
      break;
    }
    case 'dash-smart-tidy': {
      if (app.smartTidyDashScreen()) {
        app.saveDash();
        app.toast('Screen sorted by priority and tidied');
        app.render();
      } else {
        app.toast('Nothing to tidy on this screen');
      }
      break;
    }
    case 'dash-restore-tidy': {
      ui.dashLayout = restoreTidySnapshot(ui.dashLayout, ui.dashSlide);
      app.saveDash();
      app.toast('Tidy layout restored');
      app.render();
      break;
    }
    case 'dash-profile-load': {
      const id = el.dataset.profile;
      const profiles = loadProfiles();
      if (!profiles[id]) return;
      ui.dashLayout = normalizeDashLayout(profiles[id]);
      ui.dashSlide = 0;
      app.saveDash();
      app.toast(`${PROFILE_LABELS[id] || id} profile loaded`);
      app.render();
      break;
    }
    case 'planner-template-use': {
      const tpl = plannerTemplate(el.dataset.template);
      if (!tpl) return;
      ui.dashLayout = normalizeDashLayout(tpl.layout);
      ui.dashSlide = 0;
      app.saveDash();
      app.toast(`${tpl.title} template applied`);
      app.go('today');
      break;
    }
    case 'planner-template-save': {
      const wrap = el.closest('.tpl-save-form');
      const titleInput = wrap && wrap.querySelector('[name="title"]');
      const descInput = wrap && wrap.querySelector('[name="desc"]');
      const res = saveUserTemplate({ title: titleInput ? titleInput.value : '', desc: descInput ? descInput.value : '', layout: ui.dashLayout });
      if (!res.ok) {
        app.toast(res.reason === 'limit' ? `You can save up to ${USER_TEMPLATE_LIMIT} templates` : 'Add a name for your template');
        break;
      }
      app.toast(`Saved template “${res.template.title}”`);
      app.render();
      break;
    }
    case 'planner-template-delete': {
      deleteUserTemplate(el.dataset.template);
      app.toast('Template removed');
      app.render();
      break;
    }
    case 'mini-phone-slide': {
      ui.miniPhone = Math.max(0, Number(el.dataset.slide) || 0);
      app.render();
      break;
    }
    case 'minimap-start-toggle': {
      const on = !loadStartOnMinimap();
      saveStartOnMinimap(on);
      app.toast(on ? 'Phones will open on the Mini map' : 'Phones will open on the Dashboard');
      app.render();
      break;
    }
    case 'phone-tile-open': {
      const tile = phoneTileFromUi(ui, el.dataset.tile || '');
      const comp = tile ? (phoneTileComponent(tile.component) || phoneTileComponent('plan')) : null;
      if (comp) app.setView(comp.page);
      break;
    }
    case 'phone-tile-config': app.openPhoneTileConfig(el.dataset.tile || ''); break;
    case 'phone-tile-expand': app.expandPhoneTile(el.dataset.tile || ''); break;
    case 'phone-tiles-layout': {
      const cfg = normalizePhoneTileConfig(ui.phoneTiles);
      cfg.layout = el.dataset.layout === 'map' ? 'map' : 'tiles';
      ui.phoneTiles = savePhoneTileConfig(cfg);
      app.render();
      break;
    }
    case 'view-format-toggle': {
      app.setFrontEnd(el.dataset.next || 'glance');
      break;
    }
    case 'phone-tiles-current': {
      ui.phoneTiles = savePhoneTileConfig(phoneTilesFromLayout(ui.dashLayout, ui.phoneTiles));
      app.toast('Phone tiles now use the current layout');
      app.render();
      break;
    }
    case 'phone-tiles-reset': {
      ui.phoneTiles = resetPhoneTileConfig();
      app.toast('Phone tile configuration reset');
      app.render();
      break;
    }
    case 'phone-tiles-copy': {
      const area = typeof document !== 'undefined' ? document.getElementById('phone-tiles-json') : null;
      const text = area ? area.value : phoneTilesConfigJson(ui.phoneTiles, ui.dashLayout);
      copyText(text).then((ok) => app.toast(ok ? 'Phone tile configuration copied' : 'Could not copy the configuration'));
      break;
    }
    case 'phone-tiles-apply-json': {
      const area = typeof document !== 'undefined' ? document.getElementById('phone-tiles-json') : null;
      let parsed;
      try {
        parsed = JSON.parse(area ? area.value : '');
      } catch (err) {
        app.toast('That configuration is not valid JSON');
        break;
      }
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        app.toast('That configuration needs a JSON object');
        break;
      }
      ui.phoneTiles = savePhoneTileConfig(parsed);
      app.toast('Phone tiles updated');
      app.render();
      break;
    }
    case 'planner-template-rename': {
      const card = el.closest('.tpl-gal-card');
      const input = card && card.querySelector('[data-tpl-rename]');
      const res = renameUserTemplate(el.dataset.template, input ? input.value : '');
      if (!res.ok) {
        app.toast(res.reason === 'name' ? 'Add a name for your template' : 'Template not found');
        break;
      }
      app.toast(`Template renamed to “${res.template.title}”`);
      app.render();
      break;
    }
    case 'planner-template-overwrite': {
      const res = overwriteUserTemplate(el.dataset.template, ui.dashLayout);
      if (!res.ok) {
        app.toast('Template not found');
        break;
      }
      app.toast(`“${res.template.title}” updated with your current layout`);
      app.render();
      break;
    }
    case 'dash-profile-save': {
      const row = el.closest('.dash-edit-row');
      const sel = row && row.querySelector('[data-profile-select]');
      const id = sel ? sel.value : 'work';
      saveProfile(id, ui.dashLayout);
      app.toast(`Saved current layout as ${PROFILE_LABELS[id] || id}`);
      app.render();
      break;
    }
    case 'tile-expand': {
      app.toggleTileExpand(el.dataset.widget);
      break;
    }
    case 'needed-filter': {
      const kind = el.dataset.kind || 'all';
      ui.neededKind = kind;
      if (kind === 'all') {
        ui.neededView = '';
        ui.neededCats = [];
      }
      saveNeededState(ui);
      app.render();
      break;
    }
    case 'needed-view-open': {
      const views = normalizeNeededViews({ views: ui.neededViews || [] }).views;
      const view = views.find((item) => item.id === el.dataset.id);
      if (!view) { app.toast('View not found.'); break; }
      ui.neededViews = views;
      ui.neededView = view.id;
      ui.neededKind = view.kind;
      ui.neededCats = view.cats.slice();
      ui.neededOpen = { ...(ui.neededOpen || {}), ...view.open };
      ui.neededViewEdit = false;
      saveNeededState(ui);
      app.toast(`View · ${view.name}`);
      app.render();
      break;
    }
    case 'needed-view-clear': {
      ui.neededView = '';
      ui.neededKind = 'all';
      ui.neededCats = [];
      ui.neededViewEdit = false;
      saveNeededState(ui);
      app.render();
      break;
    }
    case 'needed-view-new-toggle': {
      ui.neededViewEdit = !ui.neededViewEdit;
      app.render();
      break;
    }
    case 'needed-view-cancel': {
      ui.neededViewEdit = false;
      app.render();
      break;
    }
    case 'needed-view-del': {
      const id = el.dataset.id || '';
      ui.neededViews = removeNeededView(ui.neededViews || [], id);
      if (ui.neededView === id) {
        ui.neededView = '';
        ui.neededKind = 'all';
        ui.neededCats = [];
      }
      ui.neededViewEdit = false;
      saveNeededState(ui);
      app.toast('View deleted');
      app.render();
      break;
    }
    case 'needed-cat-toggle': {
      const details = el.closest('details');
      const catId = el.dataset.cat || '';
      if (!details || !catId) break;
      ui.neededOpen = { ...(ui.neededOpen || {}), [catId]: !details.open };
      saveNeededState(ui);
      break;
    }
    case 'needed-grand-toggle': {
      const details = el.closest('details');
      ui.neededOpen = { ...(ui.neededOpen || {}), __all: details ? !details.open : false };
      saveNeededState(ui);
      break;
    }
    case 'planner-open-month': {
      const m = validMonth(el.dataset.month || '');
      if (!m) break;
      ui.plannerMonth = m;
      app.go('monthplanner');
      break;
    }
    case 'planner-month-prev': {
      ui.plannerMonth = shiftMonth(ui.plannerMonth, -1);
      app.render(); break;
    }
    case 'planner-month-next': {
      ui.plannerMonth = shiftMonth(ui.plannerMonth, 1);
      app.render(); break;
    }
    case 'planner-month-today': {
      ui.plannerMonth = '';
      app.render(); break;
    }
    case 'planner-year-prev': {
      const cur = Number(validYear(ui.plannerYear) || todayKey.slice(0, 4));
      ui.plannerYear = String(cur - 1);
      app.render(); break;
    }
    case 'planner-year-next': {
      const cur = Number(validYear(ui.plannerYear) || todayKey.slice(0, 4));
      ui.plannerYear = String(cur + 1);
      app.render(); break;
    }
    case 'planner-year-today': {
      ui.plannerYear = '';
      app.render(); break;
    }
    case 'planner-open-day': {
      const key = el.dataset.key || '';
      if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) break;
      ui.daySelected = key;
      ui.dayMonth = `${key.slice(0, 7)}-01`;
      app.go('daily');
      break;
    }
    case 'planner-open-week': {
      const key = el.dataset.key || '';
      if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) break;
      ui.weekSelected = startOfWeek(key);
      app.go('weekly');
      break;
    }
    case 'pp-month-todo-toggle': {
      state.plannerPages = toggleMonthTodo(state.plannerPages, el.dataset.month || '', el.dataset.id || '');
      app.save(); app.render(); break;
    }
    case 'pp-month-todo-del': {
      state.plannerPages = removeMonthTodo(state.plannerPages, el.dataset.month || '', el.dataset.id || '');
      app.save(); app.render(); break;
    }
    case 'pp-budget-del': {
      state.plannerPages = removeBudgetRow(state.plannerPages, el.dataset.month || '', el.dataset.kind || '', el.dataset.id || '');
      app.save(); app.render(); break;
    }
    case 'pp-review-rating': {
      state.plannerPages = setReviewRating(state.plannerPages, el.dataset.month || '', el.dataset.value);
      app.save(); app.render(); break;
    }
    case 'pp-custom-del': {
      const customId = el.dataset.id || '';
      state.plannerPages = removeCustomPage(state.plannerPages, customId);
      if (ui.customPageId === customId) ui.customPageId = null;
      app.save(); app.render(); break;
    }
    case 'pp-custom-check': {
      state.plannerPages = toggleCustomChecklistItem(state.plannerPages, el.dataset.id || '', el.dataset.index);
      app.save(); app.render(); break;
    }
    case 'pp-custom-day': {
      state.plannerPages = toggleCustomChallengeDay(state.plannerPages, el.dataset.id || '', el.dataset.index);
      app.save(); app.render(); break;
    }
    case 'planner-open-custom': {
      const customId = el.dataset.id || '';
      ui.customPageId = customId || null;
      app.go('custompages');
      setTimeout(() => {
        const card = customId ? document.querySelector(`[data-pp-custom-card="${customId}"]`) : null;
        if (card && card.scrollIntoView) card.scrollIntoView({ block: 'center' });
      }, 60);
      break;
    }
    case 'ht-tab': {
      const tab = el.dataset.tab || '';
      if (!TRACKER_TABS.includes(tab)) break;
      ui.trackerTab = tab;
      app.render(); break;
    }
    case 'ht-day-prev': {
      ui.trackerDay = addDays(selectedTrackerDay(ui, todayKey), -1);
      app.render(); break;
    }
    case 'ht-day-next': {
      ui.trackerDay = addDays(selectedTrackerDay(ui, todayKey), 1);
      app.render(); break;
    }
    case 'ht-day-today': {
      ui.trackerDay = '';
      app.render(); break;
    }
    case 'ht-day-pick': {
      const key = el.dataset.key || '';
      if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) break;
      ui.trackerDay = key;
      app.render(); break;
    }
    case 'ht-water-step': {
      state.healthTrackers = stepWater(state.healthTrackers, selectedTrackerDay(ui, todayKey), el.dataset.delta);
      app.save(); app.render(); break;
    }
    case 'ht-sleep-quality': {
      state.healthTrackers = setSleep(state.healthTrackers, selectedTrackerDay(ui, todayKey), { quality: el.dataset.quality || '' });
      app.save(); app.render(); break;
    }
    case 'ht-mood-set': {
      state.healthTrackers = setMood(state.healthTrackers, selectedTrackerDay(ui, todayKey), el.dataset.part || '', el.dataset.value);
      app.save(); app.render(); break;
    }
    case 'ht-soreness-set': {
      const day = selectedTrackerDay(ui, todayKey);
      const level = Math.round(Number(el.dataset.level)) || 0;
      const cur = dailyFor(state.healthTrackers, day).soreness || 0;
      state.healthTrackers = setDaily(state.healthTrackers, day, { soreness: cur === level ? 0 : level });
      app.save(); app.render(); break;
    }
    case 'life-book-rate': {
      const id = el.dataset.id || '';
      const cur = (state.lifestyle.books || []).find((b) => b.id === id);
      const value = Number(el.dataset.value) || 0;
      state.lifestyle = updateBook(state.lifestyle, id, { rating: cur && cur.rating === value ? 0 : value });
      app.save(); app.render(); break;
    }
    case 'life-book-del': {
      state.lifestyle = removeBook(state.lifestyle, el.dataset.id || '');
      app.save(); app.render(); break;
    }
    case 'life-bucket-toggle': {
      state.lifestyle = toggleBucketItem(state.lifestyle, el.dataset.id || '');
      app.save(); app.render(); break;
    }
    case 'life-bucket-del': {
      state.lifestyle = removeBucketItem(state.lifestyle, el.dataset.id || '');
      app.save(); app.render(); break;
    }
    case 'life-date-del': {
      state.lifestyle = removeDate(state.lifestyle, el.dataset.id || '');
      app.save(); app.render(); break;
    }
    case 'life-selfcare-toggle': {
      state.lifestyle = toggleSelfcare(state.lifestyle, el.dataset.key || '', el.dataset.id || '');
      app.save(); app.render(); break;
    }
    case 'life-selfcare-del': {
      state.lifestyle = removeSelfcareItem(state.lifestyle, el.dataset.id || '');
      app.save(); app.render(); break;
    }
    case 'life-clean-toggle': {
      state.lifestyle = toggleCleaningTask(state.lifestyle, el.dataset.id || '');
      app.save(); app.render(); break;
    }
    case 'life-clean-del': {
      state.lifestyle = removeCleaningTask(state.lifestyle, el.dataset.id || '');
      app.save(); app.render(); break;
    }
    case 'life-clean-reset': {
      state.lifestyle = resetCleaning(state.lifestyle);
      app.save(); app.render(); break;
    }
    case 'life-grocery-toggle': {
      state.lifestyle = toggleGroceryItem(state.lifestyle, el.dataset.id || '');
      app.save(); app.render(); break;
    }
    case 'life-grocery-del': {
      state.lifestyle = removeGroceryItem(state.lifestyle, el.dataset.id || '');
      app.save(); app.render(); break;
    }
    case 'life-grocery-clear': {
      state.lifestyle = clearDoneGrocery(state.lifestyle);
      app.save(); app.render(); break;
    }
    case 'life-bill-toggle': {
      state.lifestyle = toggleBill(state.lifestyle, el.dataset.id || '');
      app.save(); app.render(); break;
    }
    case 'life-bill-del': {
      state.lifestyle = removeBill(state.lifestyle, el.dataset.id || '');
      app.save(); app.render(); break;
    }
    case 'note-template-new': {
      const tpl = noteTemplate(el.dataset.template || '');
      if (tpl) {
        const now = new Date().toISOString();
        const note = { id: uid('n'), title: tpl.title, subject: defaultSubject(state), tags: [...tpl.tags], createdAt: now, updatedAt: now, body: tpl.body, paper: tpl.paper, pin: false };
        state.notes = state.notes || [];
        state.notes.unshift(note);
        ui.noteId = note.id;
        ui.noteTag = '__all';
        ui.noteQuery = '';
        app.toast(`${tpl.label} note created`);
        app.save();
        app.go('notes');
        setTimeout(() => { const t = document.getElementById('note-title'); if (t) { t.focus(); t.select(); } }, 40);
        break;
      }
      const paper = ['line', 'grid', 'table', 'graph', 'plain'].includes(el.dataset.paper) ? el.dataset.paper : 'plain';
      const labels = { plain: 'Plain paper', line: 'Lined page', grid: 'Grid page', table: 'Table page', graph: 'Graph page' };
      const now = new Date().toISOString();
      const note = { id: uid('n'), title: labels[paper], subject: defaultSubject(state), tags: ['template'], createdAt: now, updatedAt: now, body: '', paper };
      state.notes = state.notes || [];
      state.notes.unshift(note);
      ui.noteId = note.id;
      ui.noteTag = '__all';
      ui.noteQuery = '';
      app.toast(`${labels[paper]} note created`);
      app.save();
      app.go('notes');
      setTimeout(() => { const t = document.getElementById('note-title'); if (t) { t.focus(); t.select(); } }, 40);
      break;
    }
    case 'wd-matrix-toggle': {
      state.workday = toggleMatrixItem(state.workday, el.dataset.q || '', el.dataset.id || '');
      app.save(); app.render(); break;
    }
    case 'wd-matrix-del': {
      state.workday = removeMatrixItem(state.workday, el.dataset.q || '', el.dataset.id || '');
      app.save(); app.render(); break;
    }
    case 'wd-slots-prev': {
      const cur = /^\d{4}-\d{2}-\d{2}$/.test(ui.workdaySlotDay || '') ? ui.workdaySlotDay : todayKey;
      ui.workdaySlotDay = addDays(cur, -1);
      app.render(); break;
    }
    case 'wd-slots-next': {
      const cur = /^\d{4}-\d{2}-\d{2}$/.test(ui.workdaySlotDay || '') ? ui.workdaySlotDay : todayKey;
      ui.workdaySlotDay = addDays(cur, 1);
      app.render(); break;
    }
    case 'wd-slots-today': {
      ui.workdaySlotDay = todayKey;
      app.render(); break;
    }
    case 'wd-slots-clear': {
      const day = el.dataset.day || '';
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) break;
      if (!window.confirm('Clear every 15-minute slot for this day?')) break;
      state.workday = clearScheduleDay(state.workday, day);
      app.save(); app.render(); break;
    }
    case 'wd-meeting-del': {
      state.workday = removeMeeting(state.workday, el.dataset.id || '');
      app.save(); app.render(); break;
    }
    case 'wd-meeting-action-toggle': {
      state.workday = toggleMeetingAction(state.workday, el.dataset.meeting || '', el.dataset.id || '');
      app.save(); app.render(); break;
    }
    case 'wd-meeting-action-del': {
      state.workday = removeMeetingAction(state.workday, el.dataset.meeting || '', el.dataset.id || '');
      app.save(); app.render(); break;
    }
    case 'wd-project-del': {
      state.workday = removeProject(state.workday, el.dataset.id || '');
      app.save(); app.render(); break;
    }
    case 'wd-project-task-toggle': {
      state.workday = toggleProjectTask(state.workday, el.dataset.project || '', el.dataset.id || '');
      app.save(); app.render(); break;
    }
    case 'wd-project-task-del': {
      state.workday = removeProjectTask(state.workday, el.dataset.project || '', el.dataset.id || '');
      app.save(); app.render(); break;
    }
    case 'wd-project-milestone-toggle': {
      state.workday = toggleProjectMilestone(state.workday, el.dataset.project || '', el.dataset.id || '');
      app.save(); app.render(); break;
    }
    case 'wd-project-milestone-del': {
      state.workday = removeProjectMilestone(state.workday, el.dataset.project || '', el.dataset.id || '');
      app.save(); app.render(); break;
    }
    case 'wd-breakdown-del': {
      state.workday = removeBreakdown(state.workday, el.dataset.id || '');
      app.save(); app.render(); break;
    }
    case 'wd-breakdown-step-toggle': {
      state.workday = toggleBreakdownStep(state.workday, el.dataset.breakdown || '', el.dataset.id || '');
      app.save(); app.render(); break;
    }
    case 'wd-breakdown-step-del': {
      state.workday = removeBreakdownStep(state.workday, el.dataset.breakdown || '', el.dataset.id || '');
      app.save(); app.render(); break;
    }
    case 'wd-deadline-toggle': {
      state.workday = toggleDeadline(state.workday, el.dataset.id || '');
      app.save(); app.render(); break;
    }
    case 'wd-deadline-del': {
      state.workday = removeDeadline(state.workday, el.dataset.id || '');
      app.save(); app.render(); break;
    }
    case 'wd-review-prev': {
      const cur = /^\d{4}-\d{2}-\d{2}$/.test(ui.workdayReviewWeek || '') ? startOfWeek(ui.workdayReviewWeek) : startOfWeek(todayKey);
      ui.workdayReviewWeek = addDays(cur, -7);
      app.render(); break;
    }
    case 'wd-review-next': {
      const cur = /^\d{4}-\d{2}-\d{2}$/.test(ui.workdayReviewWeek || '') ? startOfWeek(ui.workdayReviewWeek) : startOfWeek(todayKey);
      ui.workdayReviewWeek = addDays(cur, 7);
      app.render(); break;
    }
    case 'wd-review-today': {
      ui.workdayReviewWeek = startOfWeek(todayKey);
      app.render(); break;
    }
    case 'needed-edit-item': {
      ui.neededItemEdit = `${el.dataset.cat || ''}:${el.dataset.id || ''}`;
      ui.neededCatEdit = null;
      app.render();
      break;
    }
    case 'needed-cancel-edit': {
      ui.neededItemEdit = null;
      ui.neededCatEdit = null;
      app.render();
      break;
    }
    case 'needed-edit-cat': {
      ui.neededCatEdit = el.dataset.cat || null;
      ui.neededItemEdit = null;
      ui.neededOpen = { ...(ui.neededOpen || {}), [el.dataset.cat || '']: true };
      saveNeededState(ui);
      app.render();
      break;
    }
    case 'needed-move-cat': {
      state.needed = moveNeededCategory(state.needed, el.dataset.cat || '', Number(el.dataset.dir) < 0 ? -1 : 1);
      app.save();
      app.render();
      break;
    }
    case 'needed-move-item': {
      state.needed = moveNeededItem(state.needed, el.dataset.cat || '', el.dataset.id || '', Number(el.dataset.dir) < 0 ? -1 : 1);
      app.save();
      app.render();
      break;
    }
    case 'needed-del-cat': {
      const cat = (state.needed && state.needed.categories || []).find((c) => c.id === el.dataset.cat);
      if (!cat) return;
      state.needed = removeNeededCategory(state.needed, cat.id);
      if (ui.neededCatEdit === cat.id) ui.neededCatEdit = null;
      if (typeof ui.neededItemEdit === 'string' && ui.neededItemEdit.startsWith(`${cat.id}:`)) ui.neededItemEdit = null;
      addHistory(state, 'capture', `Removed needed category · ${cat.name}`);
      app.toast(`Removed ${cat.name}`);
      app.save();
      app.render();
      break;
    }
    case 'needed-toggle': {
      state.needed = toggleNeededItem(state.needed, el.dataset.cat || '', el.dataset.id || '');
      app.save();
      app.render();
      break;
    }
    case 'needed-del-item': {
      const editKey = `${el.dataset.cat || ''}:${el.dataset.id || ''}`;
      state.needed = removeNeededItem(state.needed, el.dataset.cat || '', el.dataset.id || '');
      if (ui.neededItemEdit === editKey) ui.neededItemEdit = null;
      app.save();
      app.render();
      break;
    }
    case 'needed-clear-done': {
      state.needed = clearDoneNeeded(state.needed, el.dataset.cat || '');
      if (ui.neededItemEdit) ui.neededItemEdit = null;
      app.toast('Cleared done items');
      app.save();
      app.render();
      break;
    }
    case 'needed-print': {
      const win = window.open('', '_blank');
      if (!win) {
        app.toast('Allow pop-ups to print the needed list');
        return;
      }
      const view = activeNeededPrint(state.needed, ui);
      win.document.write(neededPrintHtml(view.scoped, { title: view.title, subtitle: view.subtitle, layout: view.layout }));
      win.document.close();
      win.focus();
      setTimeout(() => { try { win.print(); } catch (err) { /* ignore */ } }, 250);
      break;
    }
    case 'needed-share': {
      const view = activeNeededPrint(state.needed, ui);
      const text = neededText(view.scoped, { title: view.title, subtitle: view.subtitle });
      const copyFallback = () => {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(() => app.toast('Needed list copied — paste it into a message')).catch(() => app.toast('Could not copy the list'));
        } else {
          app.toast('Sharing is not available in this browser');
        }
      };
      if (navigator.share) {
        let pending;
        try { pending = navigator.share({ title: 'Needed list', text }); } catch (err) { pending = Promise.reject(err); }
        Promise.resolve(pending).then(() => app.toast('Needed list shared')).catch((err) => {
          if (err && err.name === 'AbortError') return;
          copyFallback();
        });
      } else {
        copyFallback();
      }
      break;
    }
    case 'dash-reset': {
      ui.dashLayout = defaultDashLayout();
      ui.dashCalMode = 'month';
      ui.dashSlide = 0;
      ui.dashEdit = true;
      ui.tileSetup = null;
      ui.expandedTile = null;
      ui.neededKind = 'all';
      saveNeededState(ui);
      ui.neededItemEdit = null;
      ui.neededCatEdit = null;
      app.saveDash();
      app.toast('Dashboard layout reset and saved');
      app.render();
      app.refreshWeather(null, { force: true, silent: true });
      break;
    }
    case 'dash-cal-mode': {
      ui.dashCalMode = ['month', 'week', 'day'].includes(el.dataset.mode) ? el.dataset.mode : 'month';
      ui.dashLayout = setDashCalMode(ui.dashLayout, ui.dashCalMode);
      app.saveDash();
      app.render();
      break;
    }
    case 'dash-cal-prev':
    case 'dash-cal-next': {
      const dir = act === 'dash-cal-prev' ? -1 : 1;
      const mode = ui.dashCalMode || 'month';
      const day = /^\d{4}-\d{2}-\d{2}$/.test(ui.dashCalDay || '') ? ui.dashCalDay : todayKey;
      if (mode === 'month') {
        const cur = /^\d{4}-\d{2}-01$/.test(ui.dashCalMonth || '') ? ui.dashCalMonth : `${todayKey.slice(0, 7)}-01`;
        const nextMonth = addMonths(cur, dir);
        ui.dashCalMonth = nextMonth;
        if (day.slice(0, 7) !== nextMonth.slice(0, 7)) ui.dashCalDay = nextMonth;
      } else {
        const nextDay = addDays(day, dir * (mode === 'week' ? 7 : 1));
        ui.dashCalDay = nextDay;
        ui.dashCalMonth = `${nextDay.slice(0, 7)}-01`;
      }
      ui.dashCalThoughtId = null;
      app.render();
      break;
    }
    case 'dash-cal-today': {
      ui.dashCalMonth = `${todayKey.slice(0, 7)}-01`;
      ui.dashCalDay = todayKey;
      ui.dashCalThoughtId = null;
      app.render();
      break;
    }
    case 'dash-cal-day': {
      const key = el.dataset.key || '';
      if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return;
      ui.dashCalDay = key;
      ui.dashCalMonth = `${key.slice(0, 7)}-01`;
      ui.dashCalThoughtId = null;
      app.render();
      break;
    }
    case 'dash-cal-thought': {
      const idea = (state.ideas || []).find((i) => i && i.id === el.dataset.id);
      if (!idea) return;
      const day = ideaCalendarDay(idea);
      if (day) {
        ui.dashCalDay = day;
        ui.dashCalMonth = `${day.slice(0, 7)}-01`;
      }
      ui.dashCalThoughtId = idea.id;
      app.render();
      break;
    }
    case 'dash-cal-close': {
      ui.dashCalThoughtId = null;
      app.render();
      break;
    }
    case 'dash-cal-open-month': {
      const day = /^\d{4}-\d{2}-\d{2}$/.test(ui.dashCalDay || '') ? ui.dashCalDay : todayKey;
      ui.dashCalMonth = `${day.slice(0, 7)}-01`;
      ensureDashWidget(app, 'calendarMonth');
      app.render();
      break;
    }
    case 'dash-cal-open-thought': {
      const idea = (state.ideas || []).find((i) => i && i.id === el.dataset.id);
      if (!idea) return;
      const day = ideaCalendarDay(idea);
      if (day) {
        ui.dashCalDay = day;
        ui.dashCalMonth = `${day.slice(0, 7)}-01`;
      }
      ensureDashWidget(app, 'calendarMonth');
      ui.dashCalThoughtId = idea.id;
      app.render();
      break;
    }
    case 'dash-cal-open-inbox': {
      const idea = (state.ideas || []).find((i) => i && i.id === el.dataset.id);
      if (!idea) return;
      ensureDashWidget(app, 'ideas');
      ui.ideaView = idea.noteId ? 'joined' : 'waiting';
      ui.ideaJoinId = null;
      ui.ideaEditId = null;
      ui.ideaMoveId = null;
      ui.ideaFocusId = idea.id;
      app.render();
      focusLater(`idea-${idea.id}`, 120);
      break;
    }

    /* ---------------------------------------------------- thought inbox */
    case 'idea-view': {
      ui.ideaView = el.dataset.view === 'joined' ? 'joined' : 'waiting';
      ui.ideaJoinId = null;
      ui.ideaEditId = null;
      ui.ideaMoveId = null;
      ui.ideaTaskId = null;
      ui.ideaFocusId = null;
      app.render();
      break;
    }
    case 'lib-filter': {
      const filter = ['all', 'todo', 'resting', 'inbox'].includes(el.dataset.filter) ? el.dataset.filter : 'all';
      ui.libFilter = filter;
      app.render();
      break;
    }
    case 'lib-ladder': {
      const ladder = ['workbench', 'boards', 'loose', 'groups', 'folders', 'binders', 'shelves', 'resting'];
      ui.libLadder = ladder.includes(el.dataset.ladder) ? el.dataset.ladder : 'workbench';
      app.render();
      break;
    }
    case 'lib-check-toggle': {
      const res = toggleLibraryCheck(state.syncraft, el.dataset.card || '', el.dataset.source || 'todos', el.dataset.index);
      if (!res) { app.toast('Item not found. It may have changed.'); break; }
      state.syncraft = res.library;
      addHistory(state, 'task', `${res.item.done ? 'Completed' : 'Reopened'} to-do · ${res.item.text}`);
      app.toast(res.item.done ? `To-do done · ${res.card.title}` : `To-do reopened · ${res.card.title}`);
      app.save();
      app.render();
      break;
    }
    case 'card-to-checklist': {
      const res = convertCardToChecklist(state.syncraft, el.dataset.id || '');
      if (!res) { app.toast('Card not found. It may be resting or removed.'); break; }
      if (!res.converted) { app.toast('This card is already a checklist.'); break; }
      state.syncraft = res.library;
      addHistory(state, 'capture', `Turned note into checklist · ${res.card.title}`);
      app.save();
      app.render();
      const dlg = document.getElementById('object-dialog');
      if (dlg && dlg.open) app.openObject('card', res.card.id);
      app.toast(`Checklist ready · ${res.card.title}`);
      break;
    }
    case 'card-promote': {
      const tool = el.closest('.obj-tool');
      const select = tool ? tool.querySelector('[data-card-board]') : null;
      const boardId = select ? select.value : '';
      if (!boardId) { app.toast('Choose a board first.'); break; }
      const res = promoteInboxCard(state.syncraft, el.dataset.id || '', boardId);
      if (!res) { app.toast('Could not move this scrap. Pick a board and try again.'); break; }
      state.syncraft = res.library;
      addHistory(state, 'capture', `Promoted scrap to ${res.page.name} · ${res.card.title}`);
      app.save();
      app.render();
      const dlg = document.getElementById('object-dialog');
      if (dlg && dlg.open) {
        if (ui.objectType === 'card' && ui.objectId === res.card.id) app.openObject('card', res.card.id);
        else app.closeDialog('object-dialog');
      }
      app.toast(`Moved to ${res.page.name}`);
      break;
    }
    case 'idea-join-toggle': {
      const id = el.dataset.id;
      ui.ideaJoinId = ui.ideaJoinId === id ? null : id;
      ui.ideaEditId = null;
      ui.ideaMoveId = null;
      ui.ideaBoardId = null;
      ui.ideaTaskId = null;
      app.render();
      break;
    }
    case 'idea-edit-toggle': {
      const id = el.dataset.id;
      ui.ideaEditId = ui.ideaEditId === id ? null : id;
      ui.ideaJoinId = null;
      ui.ideaMoveId = null;
      ui.ideaBoardId = null;
      ui.ideaTaskId = null;
      app.render();
      break;
    }
    case 'idea-move-toggle': {
      const id = el.dataset.id;
      const idea = ensureIdeas(state).find((i) => i.id === id);
      if (!idea || !idea.noteId) return;
      ui.ideaMoveId = ui.ideaMoveId === id ? null : id;
      ui.ideaEditId = null;
      ui.ideaJoinId = null;
      ui.ideaBoardId = null;
      ui.ideaTaskId = null;
      app.render();
      break;
    }
    case 'idea-board-toggle': {
      const id = el.dataset.id;
      ui.ideaBoardId = ui.ideaBoardId === id ? null : id;
      ui.ideaEditId = null;
      ui.ideaJoinId = null;
      ui.ideaMoveId = null;
      ui.ideaTaskId = null;
      app.render();
      break;
    }
    case 'idea-task-link-toggle': {
      const id = el.dataset.id;
      ui.ideaTaskId = ui.ideaTaskId === id ? null : id;
      ui.ideaEditId = null;
      ui.ideaJoinId = null;
      ui.ideaMoveId = null;
      ui.ideaBoardId = null;
      app.render();
      break;
    }
    case 'idea-open-task': {
      const task = (state.tasks || []).find((t) => t.id === el.dataset.task);
      if (!task) { app.toast('Task not found.'); break; }
      app.openItem(`task:${task.id}`);
      break;
    }
    case 'idea-task-done': {
      const ideas = ensureIdeas(state);
      const idea = ideas.find((i) => i.id === el.dataset.id);
      const task = idea && (state.tasks || []).find((t) => t.id === idea.taskId);
      if (!idea || !task) { app.toast('No linked task.'); break; }
      task.done = !task.done;
      task.doneAt = task.done ? new Date().toISOString() : null;
      for (const room of state.rooms || []) {
        for (const b of room.board || []) if (b.kind === 'todo' && b.taskId === task.id) b.done = task.done;
      }
      touchIdea(idea);
      syncIdeaNote(state, idea);
      addHistory(state, 'task', `${task.done ? 'Completed' : 'Reopened'} task from thought · ${task.title}`);
      app.toast(task.done ? `Task done · ${task.title}` : `Task reopened · ${task.title}`);
      app.save();
      app.render();
      const dlg = document.getElementById('object-dialog');
      if (dlg && dlg.open && ui.objectType === 'idea' && ui.objectId === idea.id) app.openObject('idea', idea.id);
      break;
    }
    case 'idea-unlink-task': {
      const ideas = ensureIdeas(state);
      const idea = ideas.find((i) => i.id === el.dataset.id);
      if (!idea) return;
      if (!idea.taskId) { app.toast('No task is linked.'); break; }
      if (!setIdeaTask(ideas, idea.id, null, state.tasks)) return;
      addHistory(state, 'capture', `Unlinked task from thought · ${idea.text}`);
      app.toast('Task unlinked');
      app.save();
      app.render();
      const dlg = document.getElementById('object-dialog');
      if (dlg && dlg.open && ui.objectType === 'idea') app.openObject('idea', idea.id);
      break;
    }
    case 'item-open-idea': {
      const id = el.dataset.id || '';
      if (!id) break;
      app.closeDialog('item-dialog');
      ui.itemId = null;
      app.openObject('idea', id);
      break;
    }
    case 'task-unlink-idea': {
      const taskId = el.dataset.task || '';
      const ideaId = el.dataset.idea || '';
      const ideas = ensureIdeas(state);
      const idea = ideas.find((i) => i.id === ideaId);
      if (!idea || !setIdeaTask(ideas, ideaId, null, state.tasks)) return;
      addHistory(state, 'capture', `Unlinked thought from task · ${idea.text}`);
      app.toast('Thought unlinked');
      app.save();
      app.render();
      if (taskId) app.openItem(`task:${taskId}`);
      break;
    }
    case 'record-open-related': {
      const type = el.dataset.type || '';
      const id = el.dataset.id || '';
      app.closeDialog('record-edit-dialog');
      ui.recordEdit = null;
      if (type === 'idea' && id) app.openObject('idea', id);
      else if (type === 'task' && id) app.openItem(`task:${id}`);
      break;
    }
    case 'idea-open-board': {
      const room = (state.rooms || []).find((r) => r.id === el.dataset.room);
      if (!room) { app.toast('That whiteboard no longer exists.'); break; }
      ui.roomId = room.id;
      ui.roomTab = 'board';
      ui.docId = null;
      app.go('rooms');
      break;
    }
    case 'idea-open-note': {
      const note = (state.notes || []).find((n) => n.id === el.dataset.note);
      if (!note) return;
      ui.noteId = note.id;
      ui.noteTag = '__all';
      ui.noteQuery = '';
      app.go('notes');
      break;
    }
    case 'idea-unjoin': {
      const ideas = ensureIdeas(state);
      const idea = ideas.find((i) => i.id === el.dataset.id);
      if (!idea || !idea.noteId) return;
      const note = (state.notes || []).find((n) => n.id === idea.noteId);
      if (note) {
        const res = removeIdeaBlock(note.body, idea.id);
        if (res.changed) {
          note.body = res.body;
          note.updatedAt = new Date().toISOString();
        }
      }
      const title = note ? (note.title || 'Untitled note') : 'a note';
      touchIdea(idea);
      idea.noteId = null;
      ui.ideaMoveId = null;
      ui.ideaJoinId = null;
      ui.ideaEditId = null;
      ui.ideaView = 'waiting';
      addHistory(state, 'note', `Moved thought back to Waiting · ${idea.text}`);
      app.toast(`Unjoined from ${title} · back in Waiting`);
      app.save();
      app.render();
      break;
    }
    case 'idea-carry': {
      const ideas = ensureIdeas(state);
      const idea = ideas.find((i) => i.id === el.dataset.id);
      if (!idea || idea.noteId) return;
      const tomorrow = addDays(todayKey, 1);
      if (idea.date && idea.date > todayKey) {
        idea.date = todayKey;
        idea.carriedFrom = '';
        idea.carryCount = 0;
        app.toast('Thought brought back to today');
      } else {
        idea.carriedFrom = idea.date || todayKey;
        idea.date = tomorrow;
        idea.carryCount = (Number(idea.carryCount) || 0) + 1;
        addHistory(state, 'capture', `Carried thought to next day · ${idea.text}`);
        app.toast(`Carried to ${formatDayMonth(tomorrow, true)}`);
      }
      touchIdea(idea);
      ui.ideaEditId = null;
      app.save();
      app.render();
      break;
    }
    case 'idea-check-toggle': {
      const ideas = ensureIdeas(state);
      const idea = ideas.find((i) => i.id === el.dataset.id);
      const item = idea && Array.isArray(idea.checklist) ? idea.checklist.find((c) => c.id === el.dataset.check) : null;
      if (!idea || !item) return;
      item.done = !item.done;
      touchIdea(idea);
      const synced = syncIdeaNote(state, idea);
      app.toast(`${item.done ? 'Step done' : 'Step reopened'}${synced ? ' · note updated' : ''}`);
      app.save();
      app.render();
      break;
    }
    case 'idea-check-del': {
      const ideas = ensureIdeas(state);
      const idea = ideas.find((i) => i.id === el.dataset.id);
      if (!idea || !Array.isArray(idea.checklist)) return;
      const item = idea.checklist.find((c) => c.id === el.dataset.check);
      if (!item) return;
      idea.checklist = idea.checklist.filter((c) => c.id !== item.id);
      touchIdea(idea);
      syncIdeaNote(state, idea);
      app.toast('Checklist item removed');
      app.save();
      app.render();
      break;
    }
    case 'idea-task': {
      const idea = ensureIdeas(state).find((i) => i.id === el.dataset.id);
      if (!idea) return;
      const title = String(idea.next || openChecklistItem(idea) || idea.text || '').trim().slice(0, 160);
      if (!title) return;
      const hasSubject = Boolean(idea.subject && (state.subjects || []).some((s) => s.id === idea.subject));
      const task = makeTask(state, {
        title, subject: hasSubject ? idea.subject : defaultSubject(state), priority: 'medium', due: todayKey, type: 'other',
      });
      if (!hasSubject) task.subject = '';
      if (idea.text && idea.text !== title) task.notes = idea.text;
      state.tasks = state.tasks || [];
      state.tasks.unshift(task);
      idea.taskId = task.id;
      touchIdea(idea);
      addHistory(state, 'capture', `Added task from thought · ${title}`);
      app.toast(`Task added · ${title}`);
      app.save();
      app.render();
      break;
    }
    case 'idea-del': {
      const ideas = ensureIdeas(state);
      const idea = ideas.find((i) => i.id === el.dataset.id);
      if (!idea) return;
      const joined = Boolean(idea.noteId);
      const question = joined
        ? 'Delete this thought? It is joined to a note, so it will be removed from that note too.'
        : 'Delete this staged thought?';
      if (!window.confirm(question)) return;
      if (joined) {
        const note = (state.notes || []).find((n) => n.id === idea.noteId);
        if (note) {
          const res = removeIdeaBlock(note.body, idea.id);
          if (res.changed) {
            note.body = res.body;
            note.updatedAt = new Date().toISOString();
          }
        }
      }
      state.ideas = ideas.filter((i) => i.id !== idea.id);
      if (ui.ideaJoinId === idea.id) ui.ideaJoinId = null;
      if (ui.ideaEditId === idea.id) ui.ideaEditId = null;
      if (ui.ideaMoveId === idea.id) ui.ideaMoveId = null;
      app.toast(joined ? 'Thought deleted from its note and inbox' : 'Thought deleted');
      app.save();
      app.render();
      break;
    }

    /* ---------------------------------------------------------- notes */
    case 'note-new': {
      const now = new Date().toISOString();
      const note = { id: uid('n'), title: '', subject: defaultSubject(state), tags: [], createdAt: now, updatedAt: now, body: '' };
      state.notes = state.notes || [];
      state.notes.unshift(note);
      ui.noteId = note.id;
      ui.noteTag = '__all';
      ui.noteQuery = '';
      app.save();
      app.render();
      setTimeout(() => { const t = document.getElementById('note-title'); if (t) t.focus(); }, 40);
      break;
    }
    case 'note-select': ui.noteId = el.dataset.id; app.render(); break;
    case 'note-view': {
      const view = el.dataset.view === 'map' ? 'map' : 'notebook';
      if (noteViewMode(ui) === view) break;
      ui.noteView = view;
      app.render();
      app.toast(view === 'map' ? 'Notes map · ' + ((currentNote(state, ui) || {}).title || 'No note selected') : 'Notebook view');
      break;
    }
    case 'note-open': {
      const noteId = el.dataset.id || '';
      if (!(state.notes || []).some((n) => n.id === noteId)) break;
      ui.noteId = noteId;
      ui.noteTag = '__all';
      ui.noteQuery = '';
      app.go('notes');
      break;
    }
    case 'note-pin': {
      const note = (state.notes || []).find((n) => n.id === el.dataset.id);
      if (!note) return;
      note.pin = !note.pin;
      app.toast(note.pin ? 'Note pinned to the top' : 'Note unpinned');
      app.save();
      app.render();
      break;
    }
    case 'note-dup': {
      const src = (state.notes || []).find((n) => n.id === el.dataset.id);
      if (!src) return;
      const now = new Date().toISOString();
      const copy = {
        ...src,
        id: uid('n'),
        title: `${src.title || 'Untitled note'} (copy)`,
        tags: [...(src.tags || [])],
        createdAt: now,
        updatedAt: now,
        pin: false,
      };
      state.notes = state.notes || [];
      state.notes.unshift(copy);
      ui.noteId = copy.id;
      ui.noteTag = '__all';
      ui.noteQuery = '';
      app.toast('Note duplicated');
      app.save();
      app.render();
      break;
    }
    case 'note-tag': ui.noteTag = el.dataset.tag || '__all'; app.render(); break;
    case 'note-tag-del': {
      const note = currentNote(state, ui);
      if (!note) return;
      note.tags = (note.tags || []).filter((t) => t !== el.dataset.tag);
      note.updatedAt = new Date().toISOString();
      app.save();
      app.render();
      break;
    }
    case 'note-del': {
      const note = (state.notes || []).find((n) => n.id === el.dataset.id);
      if (!note) return;
      if (!window.confirm(`Delete note “${note.title || 'Untitled note'}”?`)) return;
      const ideas = ensureIdeas(state);
      let detached = 0;
      for (const idea of ideas) {
        if (idea.noteId === note.id) {
          idea.noteId = null;
          detached += 1;
        }
      }
      state.notes = state.notes.filter((n) => n.id !== note.id);
      if (ui.noteId === note.id) ui.noteId = (state.notes[0] && state.notes[0].id) || null;
      app.toast(detached ? `Note deleted · ${detached} thought${detached === 1 ? '' : 's'} moved back to Waiting` : 'Note deleted');
      app.save();
      app.render();
      break;
    }
    case 'note-syncraft': {
      const note = currentNote(state, ui);
      if (!note) return;
      copyText(noteToText(note)).then((ok) => {
        app.toast(ok ? 'Note copied. Paste it onto a Syncraft board.' : 'Copy failed. Select the text and copy it by hand.');
      });
      break;
    }

    /* ----------------------------------------------------- flashcards */
    case 'review-due': {
      const deck = (state.decks || []).find((d) => dueCards(d.cards, todayKey).length);
      if (!deck) { app.toast('No flashcards are due right now.'); break; }
      if (startReview(app, deck.id)) app.go('flashcards');
      break;
    }
    case 'deck-open': {
      ui.deckId = el.dataset.id || null;
      app.review = null;
      app.go('flashcards');
      break;
    }
    case 'deck-back': ui.deckId = null; app.review = null; app.go('flashcards'); break;
    case 'deck-tag': ui.deckTag = el.dataset.tag || '__all'; app.render(); break;
    case 'deck-review': {
      ui.deckId = el.dataset.id || ui.deckId;
      if (startReview(app, ui.deckId)) app.go('flashcards');
      break;
    }
    case 'deck-finish': app.review = null; ui.reviewing = false; app.render(); break;
    case 'deck-del': {
      const deck = (state.decks || []).find((d) => d.id === el.dataset.id);
      if (!deck) return;
      if (!window.confirm(`Delete deck “${deck.name}” and its ${(deck.cards || []).length} cards?`)) return;
      state.decks = state.decks.filter((d) => d.id !== deck.id);
      ui.deckId = null;
      app.review = null;
      app.toast('Deck deleted');
      app.save();
      app.render();
      break;
    }
    case 'deck-export': {
      const deck = (state.decks || []).find((d) => d.id === el.dataset.id);
      if (!deck) return;
      const data = {
        app: 'studyplanner-mock',
        exportedAt: new Date().toISOString(),
        name: deck.name,
        subject: deck.subject,
        tags: deck.tags || [],
        cards: (deck.cards || []).map((c) => ({ front: c.front, back: c.back, tags: c.tags || [], ease: c.ease, interval: c.interval, reps: c.reps, lapses: c.lapses, last: c.last, due: c.due })),
      };
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${String(deck.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'deck'}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      app.toast(`Exported ${deck.name}`);
      break;
    }
    case 'card-flip': {
      const review = app.review;
      if (!review || !review.queue.length || review.flipped) return;
      review.flipped = true;
      app.render();
      break;
    }
    case 'card-grade': {
      const review = app.review;
      if (!review || !review.queue.length || !review.flipped) return;
      const deck = (state.decks || []).find((d) => d.id === review.deckId);
      const cardId = review.queue[0];
      const idx = deck ? (deck.cards || []).findIndex((c) => c.id === cardId) : -1;
      const grade = el.dataset.grade;
      if (idx < 0 || !GRADE_QUALITY[grade]) return;
      const card = deck.cards[idx];
      deck.cards[idx] = reviewCard(card, grade, todayKey);
      state.reviews = state.reviews || [];
      state.reviews.push({ id: uid('rev'), at: new Date().toISOString(), deckId: deck.id, cardId, quality: GRADE_QUALITY[grade] });
      review.done += 1;
      review.flipped = false;
      if (grade === 'again') {
        review.again += 1;
        review.queue = [...review.queue.slice(1), cardId];
      } else {
        review.queue = review.queue.slice(1);
      }
      if (!review.queue.length) logReviewSession(app, review);
      app.save();
      app.render();
      break;
    }
    case 'del-card': {
      const deck = (state.decks || []).find((d) => d.id === ui.deckId);
      const card = deck && (deck.cards || []).find((c) => c.id === el.dataset.id);
      if (!deck || !card) return;
      if (!window.confirm(`Delete this card?\n“${card.front}”`)) return;
      deck.cards = deck.cards.filter((c) => c.id !== card.id);
      if (app.review && app.review.deckId === deck.id) {
        app.review.queue = app.review.queue.filter((id) => id !== card.id);
        if (!app.review.queue.length) app.review = null;
      }
      app.toast('Card deleted');
      app.save();
      app.render();
      break;
    }

    /* -------------------------------------------------------- progress */
    case 'del-goal': {
      state.goals = (state.goals || []).filter((g) => g.id !== el.dataset.id);
      app.toast('Goal deleted');
      app.save();
      app.render();
      break;
    }

    /* ---------------------------------------------------------- grades */
    case 'del-module': {
      const mod = (state.modules || []).find((m) => m.id === el.dataset.id);
      if (!mod) return;
      if (!window.confirm(`Delete module “${mod.name}” and its marks?`)) return;
      state.modules = state.modules.filter((m) => m.id !== mod.id);
      app.toast('Module deleted');
      app.save();
      app.render();
      break;
    }
    case 'del-assess': {
      const mod = (state.modules || []).find((m) => m.id === el.dataset.module);
      if (!mod) return;
      mod.assessments = (mod.assessments || []).filter((a) => a.id !== el.dataset.id);
      app.save();
      app.render();
      break;
    }

    /* ---------------------------------------------------------- videos */
    case 'video-playlist': ui.videoPlaylist = el.dataset.p || 'All'; app.render(); break;
    case 'video-watched': {
      const v = (state.videos || []).find((x) => x.id === el.dataset.id);
      if (!v) return;
      v.watched = !v.watched;
      v.progress = v.watched ? 1 : 0;
      app.toast(v.watched ? `Watched · ${v.title}` : `Marked unwatched · ${v.title}`);
      app.save();
      app.render();
      break;
    }
    case 'del-bookmark': {
      const v = (state.videos || []).find((x) => x.id === el.dataset.video);
      if (!v) return;
      v.bookmarks = (v.bookmarks || []).filter((b) => b.id !== el.dataset.id);
      app.save();
      app.render();
      break;
    }
    case 'del-video': {
      const v = (state.videos || []).find((x) => x.id === el.dataset.id);
      if (!v) return;
      if (!window.confirm(`Remove “${v.title}” from your saved videos?`)) return;
      state.videos = state.videos.filter((x) => x.id !== v.id);
      app.toast('Video removed');
      app.save();
      app.render();
      break;
    }

    /* -------------------------------------------------------------- AI */
    case 'ai-chip': sendAi(app, el.dataset.text || ''); break;
    case 'ai-clear': {
      if (!(state.chat || []).length) { app.toast('Chat is already empty.'); break; }
      if (!window.confirm('Clear the chat history?')) return;
      if (aiTimer) clearTimeout(aiTimer);
      ui.aiPending = false;
      state.chat = [];
      app.toast('Chat cleared');
      app.save();
      app.render();
      break;
    }

    /* ----------------------------------------------------------- rooms */
    case 'room-open': {
      ui.roomId = el.dataset.id || null;
      ui.roomTab = 'chat';
      ui.docId = null;
      app.go('rooms');
      break;
    }
    case 'room-back': ui.roomId = null; ui.docId = null; ui.roomTab = 'chat'; app.render(); break;
    case 'room-tab': ui.roomTab = el.dataset.tab || 'chat'; app.render(); break;
    case 'room-doc': ui.docId = el.dataset.id || null; app.render(); break;
    case 'room-event-del': {
      if (roomGuard(app)) break;
      const room = activeRoom(state, ui);
      if (!room) return;
      room.events = (room.events || []).filter((e) => e.id !== el.dataset.id);
      app.save();
      app.render();
      break;
    }
    case 'room-member-del': {
      if (roomGuard(app, true)) break;
      const room = activeRoom(state, ui);
      if (!room) break;
      const next = removeRoomMember(room, el.dataset.member || '');
      if (!next.members.length) {
        app.toast('A room needs at least one member.');
        break;
      }
      replaceRoom(state, next);
      addHistory(state, 'capture', `Removed ${el.dataset.member || 'member'} from ${room.name}`);
      app.save();
      app.render();
      app.toast('Member removed');
      break;
    }
    case 'room-guest-open': {
      const room = (state.rooms || []).find((r) => r.id === el.dataset.id) || activeRoom(state, ui);
      if (!room) break;
      if (!room.isPublic) { app.toast('Private rooms have no guest view.'); break; }
      ui.guestView = true;
      ui.actor = GUEST;
      ui.roomId = room.id;
      ui.roomTab = 'chat';
      app.go('rooms');
      app.toast('Guest view on · this room is read-only');
      break;
    }
    case 'room-guest-link': {
      const room = activeRoom(state, ui);
      const link = `${location.origin}${location.pathname}?guest=1#rooms`;
      const copy = () => {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(link).then(() => app.toast(`Guest link copied${room ? ` for ${room.name}` : ''}`)).catch(() => app.toast('Could not copy the guest link'));
        } else {
          app.toast('Sharing is not available in this browser');
        }
      };
      copy();
      break;
    }

    /* ---------------------------------------------------------- search */
    case 'search-go': {
      const type = el.dataset.type;
      const id = el.dataset.id;
      if (type === 'view') {
        app.closeDialog('search-dialog');
        app.go(id);
        break;
      }
      if (type === 'library') {
        const object = el.dataset.object || '';
        app.closeDialog('search-dialog');
        app.go('library');
        if (object && id) app.openObject(object, id);
        break;
      }
      if (RECORD_TYPES.includes(type)) {
        app.openRecordEdit(type, id);
        break;
      }
      app.closeDialog('search-dialog');
      if (type === 'deck') { ui.deckId = id; app.review = null; app.go('flashcards'); }
      else if (type === 'room') { ui.roomId = id; ui.roomTab = 'chat'; ui.docId = null; app.go('rooms'); }
      else if (type === 'grades') { app.go('grades'); focusLater('module-' + id); }
      break;
    }
      default: break;
    }
  } finally {
    if (undoLabel && beforeState && JSON.stringify(state) !== beforeJson) {
      app.offerUndo(undoLabel, beforeState);
    }
  }
}

function focusLater(id, delay = 80) {
  setTimeout(() => {
    const el = document.getElementById(id);
    if (!el) return;
    if (el.classList.contains('task-row')) {
      el.classList.add('flash');
      setTimeout(() => el.classList.remove('flash'), 1900);
    }
    if (el.scrollIntoView) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, delay);
}

/* ----------------------------------------------------------------- submits */

export function handleSubmit(app, form, submitter = null) {
  const { state, ui, todayKey } = app;
  const kind = form.dataset.form;
  if (!kind) return;
  if (readOnlyActive(app) && !['journal-print-range', 'gym-print-range'].includes(kind)) {
    blockReadOnly(app);
    return;
  }

  switch (kind) {
    case 'phone-tile-config': {
      const tileId = val(form, 'tile');
      const cfg = normalizePhoneTileConfig(ui.phoneTiles);
      if (!cfg.tiles.some((tile) => tile.id === tileId)) { app.toast('That tile no longer exists'); break; }
      cfg.layout = 'tiles';
      cfg.tiles = cfg.tiles.map((tile) => (tile.id === tileId ? {
        ...tile,
        component: val(form, 'component') || tile.component,
        label: val(form, 'label') || tile.label,
        tone: val(form, 'tone') || tile.tone,
      } : tile));
      ui.phoneTiles = savePhoneTileConfig(cfg);
      ui.phoneTile = tileId;
      app.closeDialog('phone-tile-dialog');
      app.toast(`Tile configured · ${tileId}`);
      app.render();
      break;
    }
    case 'phone-tiles-form': {
      const cfg = normalizePhoneTileConfig(ui.phoneTiles);
      cfg.layout = 'tiles';
      cfg.tiles = cfg.tiles.map((tile) => ({
        ...tile,
        component: val(form, `component-${tile.id}`) || tile.component,
        label: val(form, `label-${tile.id}`) || tile.label,
        tone: val(form, `tone-${tile.id}`) || tile.tone,
      }));
      ui.phoneTiles = savePhoneTileConfig(cfg);
      app.toast('Phone tiles updated');
      app.render();
      break;
    }
    case 'builder-tile': {
      const draft = normalizeBuilderTile(ui.builderDraft || defaultBuilderTile());
      draft.title = val(form, 'title') || draft.title;
      draft.icon = val(form, 'icon') || draft.icon;
      draft.tools = val(form, 'tools') || draft.tools;
      const w = Number(val(form, 'width'));
      const mw = Number(val(form, 'minW'));
      const dh = Number(val(form, 'defaultH'));
      if (Number.isFinite(w)) draft.width = w;
      if (Number.isFinite(mw)) draft.minW = mw;
      if (Number.isFinite(dh)) draft.defaultH = dh;
      draft.cardClass = val(form, 'cardClass');
      draft.meta = val(form, 'meta');
      const headBox = form.querySelector('[name="head"]');
      draft.head = headBox ? headBox.checked : draft.head !== false;
      const dataFields = readBuilderDataForm(form);
      if (dataFields.errors.length) { app.toast(dataFields.errors[0]); break; }
      draft.templateId = dataFields.templateId;
      draft.contentMode = TILE_CONTENT_MODES.includes(dataFields.contentMode) ? dataFields.contentMode : draft.contentMode;
      if (draft.contentMode === 'template' && !draft.templateId) draft.contentMode = 'blocks';
      draft.source = dataFields.source;
      draft.vars = dataFields.vars;
      draft.sample = dataFields.sample;
      draft.body = dataFields.body;
      draft.shortcuts = dataFields.shortcuts;
      recordBuilderUndo(ui, 'Save tile');
      const doc = saveBuilderTile(draft);
      ui.builderEdit = doc.id;
      ui.builderDraft = doc;
      const saveOnly = submitter && submitter.name === 'saveOnly';
      if (!saveOnly) {
        let layout = normalizeDashLayout(ui.dashLayout);
        const target = clamp(Number(ui.dashSlide) || 0, 0, layout.slides - 1);
        layout = addWidget(layout, doc.id, target);
        ui.dashSlide = target;
        ui.dashLayout = layout;
        app.saveDash();
      }
      addHistory(state, 'capture', `Saved tile · ${doc.title}`);
      app.toast(saveOnly ? `Tile saved · ${doc.title}` : `Tile saved and added to dashboard · ${doc.title}`);
      app.render();
      app.renderTileBuilder();
      break;
    }
    case 'weather-place': {
      const place = val(form, 'place');
      if (place) app.findWeatherPlace(place);
      break;
    }
    case 'stat-add': {
      const label = val(form, 'label');
      const target = val(form, 'target');
      if (!label) return;
      ui.statLinks = addStatTile(ui.statLinks, { label, target });
      app.saveStats();
      app.render();
      app.openStatEditor();
      break;
    }
    case 'tile-template': {
      const id = val(form, 'id');
      const { draft, errors } = readTemplateForm(form);
      if (!draft || errors.length) { app.toast(errors[0] || 'Could not read the template.'); break; }
      if (!draft.title) return;
      const savedId = saveTileTemplate(id, draft);
      ui.tileTemplateEdit = savedId;
      ui.tileTemplateDraft = templateDraftWithDefaults(resolveTileTemplate(savedId));
      app.toast(id ? 'Template saved' : 'Template created');
      app.render();
      app.renderTileTemplates();
      break;
    }
    case 'records-filter-save': {
      const name = val(form, 'name').trim().slice(0, 40);
      if (!name) return;
      const before = normalizeRecordFilters({ views: ui.recordFilters || [] }).views;
      const existing = before.find((item) => item.name.toLowerCase() === name.toLowerCase());
      if (!existing && before.length >= RECORD_FILTER_LIMIT) {
        app.toast(`You can keep up to ${RECORD_FILTER_LIMIT} saved filters. Delete one first.`);
        break;
      }
      const filter = recordsFilter(ui);
      const savedList = upsertRecordFilter(before, { id: existing ? existing.id : '', name, type: filter.type, status: filter.status, query: filter.query });
      const saved = savedList.find((item) => item.name.toLowerCase() === name.toLowerCase());
      if (!saved) { app.toast('Could not save the filter.'); break; }
      ui.recordFilters = savedList;
      ui.recordFilter = saved.id;
      ui.recordFilterSave = false;
      app.saveRecordFilters();
      app.toast(`Filter saved · ${saved.name}`);
      app.render();
      break;
    }
    case 'records-helper': {
      const question = val(form, 'question').trim();
      if (!question) return;
      const reply = helperReply(state, todayKey, question);
      ui.recordsHelperReply = reply || 'Ask me about how many notes or tasks you have, open or done records, or your sync status.';
      app.render();
      break;
    }
    case 'account-signin': {
      const res = signIn(state, { name: val(form, 'name'), email: val(form, 'email') });
      if (!res.ok) { app.toast(res.error || 'Could not sign in.'); break; }
      addHistory(state, 'capture', `Account signed in · ${res.account.name}`);
      app.toast('Account saved · local sign-in');
      app.save();
      app.render();
      break;
    }
    case 'room-member-add': {
      if (roomGuard(app, true)) return;
      const room = activeRoom(state, ui);
      const name = val(form, 'name').trim().slice(0, 80);
      const role = val(form, 'role') || 'editor';
      if (!room || !name) return;
      const next = addRoomMember(room, name, role);
      replaceRoom(state, next);
      addHistory(state, 'capture', `Added ${name} to ${room.name} as ${role}`);
      app.toast(`${name} added as ${ROOM_ROLE_LABELS[role] || 'Editor'}`);
      app.save();
      app.render();
      break;
    }
    case 'needed-bulk-add': {
      const catId = val(form, 'cat');
      const text = val(form, 'text');
      const kind = val(form, 'kind') || 'buy';
      const res = bulkAddNeededItems(state.needed, catId, text, kind);
      if (!res.added) {
        app.toast('Add at least one item line first.');
        break;
      }
      state.needed = res.needed;
      if (catId && ui.neededOpen) ui.neededOpen = { ...ui.neededOpen, [catId]: true };
      saveNeededState(ui);
      addHistory(state, 'capture', `Bulk added ${res.added} ${res.added === 1 ? 'item' : 'items'} to Needed list`);
      app.toast(`Added ${res.added} ${res.added === 1 ? 'item' : 'items'}`);
      app.save();
      app.render();
      break;
    }
    case 'needed-view-save': {
      const name = val(form, 'name').trim();
      if (!name) return;
      const checked = Array.from(form.querySelectorAll('input[name="cats"]:checked')).map((input) => input.value);
      if (!checked.length) {
        app.toast('Pick at least one group for this view.');
        break;
      }
      const allCats = normalizeNeeded(state.needed).categories.map((c) => c.id);
      const allChecked = allCats.length > 0 && allCats.every((id) => checked.includes(id));
      const before = normalizeNeededViews({ views: ui.neededViews || [] }).views;
      const existing = before.find((view) => view.name.toLowerCase() === name.toLowerCase());
      if (!existing && before.length >= NEEDED_VIEW_LIMIT) {
        app.toast(`You can keep up to ${NEEDED_VIEW_LIMIT} views. Delete one first.`);
        break;
      }
      const savedList = upsertNeededView(before, {
        id: existing ? existing.id : '',
        name,
        kind: val(form, 'kind') || 'all',
        cats: allChecked ? [] : checked,
        open: { ...(ui.neededOpen || {}) },
      });
      const saved = savedList.find((view) => view.name.toLowerCase() === name.toLowerCase());
      if (!saved) { app.toast('Could not save view.'); break; }
      ui.neededViews = savedList;
      ui.neededView = saved.id;
      ui.neededKind = saved.kind;
      ui.neededCats = saved.cats.slice();
      ui.neededOpen = { ...saved.open };
      ui.neededViewEdit = false;
      saveNeededState(ui);
      addHistory(state, 'capture', `Saved needed view · ${saved.name}`);
      app.toast(`${existing ? 'View updated' : 'View saved'} · ${saved.name}`);
      app.save();
      app.render();
      break;
    }
    case 'needed-rename-cat': {
      const name = val(form, 'name');
      if (!name.trim()) return;
      state.needed = renameNeededCategory(state.needed, form.dataset.cat || '', name);
      ui.neededCatEdit = null;
      addHistory(state, 'capture', `Renamed needed category · ${name.trim().slice(0, 60)}`);
      app.save();
      app.render();
      break;
    }
    case 'needed-edit-item': {
      const text = val(form, 'text');
      if (!text.trim()) return;
      const fromCat = form.dataset.cat || '';
      const toCat = val(form, 'group') || fromCat;
      state.needed = updateNeededItem(state.needed, fromCat, form.dataset.id || '', {
        text, kind: val(form, 'kind'), note: val(form, 'note'),
      });
      if (toCat && toCat !== fromCat) {
        state.needed = moveNeededItemToCategory(state.needed, fromCat, form.dataset.id || '', toCat);
        ui.neededOpen = { ...(ui.neededOpen || {}), [toCat]: true };
        saveNeededState(ui);
      }
      ui.neededItemEdit = null;
      addHistory(state, 'capture', `${toCat !== fromCat ? 'Moved' : 'Updated'} needed item · ${text.trim().slice(0, 120)}`);
      app.toast(toCat !== fromCat ? 'Item moved to another group' : 'Item updated');
      app.save();
      app.render();
      break;
    }
    case 'needed-cat': {
      const name = val(form, 'name');
      if (!name.trim()) return;
      state.needed = addNeededCategory(state.needed, name);
      const newCat = state.needed.categories[state.needed.categories.length - 1];
      if (newCat) ui.neededOpen = { ...(ui.neededOpen || {}), [newCat.id]: true };
      ui.neededView = '';
      ui.neededCats = [];
      saveNeededState(ui);
      addHistory(state, 'capture', `Added needed category · ${name.trim().slice(0, 60)}`);
      app.save();
      app.render();
      break;
    }
    case 'needed-item': {
      const text = val(form, 'text');
      if (!text.trim()) return;
      const targetCat = val(form, 'group') || form.dataset.cat || '';
      state.needed = addNeededItem(state.needed, targetCat, text, val(form, 'kind') || 'buy');
      if (targetCat) ui.neededOpen = { ...(ui.neededOpen || {}), [targetCat]: true };
      saveNeededState(ui);
      app.save();
      app.render();
      break;
    }
    case 'quick-command': {
      const raw = val(form, 'command').trim();
      if (!raw) return;
      let kind = 'thought';
      let text = raw;
      if (raw.startsWith('?')) {
        kind = 'search';
        text = raw.slice(1).trim();
      } else if (raw.startsWith('!') || /^task\s*:/i.test(raw)) {
        kind = 'task';
        text = raw.replace(/^!\s*/, '').replace(/^task\s*:\s*/i, '').trim();
      } else if (raw.startsWith('#') || /^note\s*:/i.test(raw)) {
        kind = 'note';
        text = raw.replace(/^#\s*/, '').replace(/^note\s*:\s*/i, '').trim();
      } else if (/^thought\s*:/i.test(raw)) {
        text = raw.replace(/^thought\s*:\s*/i, '').trim();
      }
      if (kind === 'search') {
        app.openSearch(text);
        return;
      }
      if (!text) return;
      if (kind === 'task') {
        const task = makeTask(state, { title: text.slice(0, 160), subject: defaultSubject(state), priority: 'medium', due: todayKey, type: 'assignment' });
        state.tasks = state.tasks || [];
        state.tasks.unshift(task);
        addHistory(state, 'capture', `Added task · ${task.title}`);
        app.toast(`Task added · ${task.title}`);
      } else if (kind === 'note') {
        const now = new Date().toISOString();
        const title = text.slice(0, 80);
        const note = { id: uid('n'), title, subject: defaultSubject(state), tags: [], createdAt: now, updatedAt: now, body: textToHtml(text) };
        state.notes = state.notes || [];
        state.notes.unshift(note);
        ui.noteId = note.id;
        addHistory(state, 'note', `Saved note · ${title}`);
        app.toast(`Note saved · ${title}`);
      } else {
        const ideas = ensureIdeas(state);
        const now = new Date();
        ideas.unshift({
          id: uid('idea'), text: text.slice(0, 240), subject: '', where: '', how: '', why: '', next: '',
          checklist: [], carriedFrom: '', carryCount: 0,
          createdAt: now.toISOString(), updatedAt: now.toISOString(), date: dateKey(now), noteId: null, taskId: null,
        });
        addHistory(state, 'capture', `Added thought · ${text.slice(0, 240)}`);
        app.toast('Thought added to your inbox');
      }
      app.save();
      app.render();
      break;
    }
    case 'quick-capture': {
      const type = val(form, 'type') === 'todo' ? 'todo' : 'scrap';
      const label = val(form, 'text').slice(0, 160);
      if (!label) return;
      const due = val(form, 'due');
      let res;
      if (type === 'todo') {
        res = addLibraryInboxCard(state.syncraft, {
          id: uid('todo'), title: label, kind: 'note', text: label, subcategory: 'To-dos', tags: ['todo'],
          todos: [{ text: label, done: false, due }], capture: { type: 'To-do', form: 'Idea' },
        });
      } else {
        res = addLibraryInboxCard(state.syncraft, {
          id: uid('scrap'), title: label, kind: 'note', text: label, subcategory: 'Scraps', tags: ['scrap'],
          capture: { type: 'Scrap', form: 'Idea' },
        });
      }
      ui.quickType = type;
      state.syncraft = res.library;
      addHistory(state, 'capture', `Quick capture ${type === 'todo' ? 'to-do' : 'scrap'} · ${label}`);
      app.closeDialog('quick-dialog');
      app.toast(type === 'todo' ? 'To-do saved to Syncraft Inbox' : 'Scrap saved to Syncraft Inbox');
      app.save();
      app.render();
      break;
    }
    case 'quick-task': {
      const title = val(form, 'title');
      if (!title) return;
      const task = makeTask(state, { title, subject: val(form, 'subject'), priority: val(form, 'priority'), due: todayKey, type: 'assignment' });
      state.tasks = state.tasks || [];
      state.tasks.unshift(task);
      addHistory(state, 'capture', `Added task · ${title}`);
      app.toast(`Added to today · ${title}`);
      app.save();
      app.render();
      break;
    }
    case 'add-task': {
      const title = val(form, 'title');
      if (!title) return;
      const task = makeTask(state, { title, subject: val(form, 'subject'), priority: val(form, 'priority'), due: val(form, 'due'), type: val(form, 'type') });
      state.tasks = state.tasks || [];
      state.tasks.unshift(task);
      addHistory(state, 'capture', `Added task · ${title}`);
      app.toast(`Task added${task.due ? ` · ${relativeDue(task.due, todayKey)}` : ''}`);
      app.save();
      app.render();
      break;
    }
    case 'cal-add': {
      const title = val(form, 'title');
      if (!title) return;
      const day = ui.calSelected || todayKey;
      const task = makeTask(state, { title, subject: val(form, 'subject'), priority: val(form, 'priority'), due: day, type: val(form, 'type') });
      state.tasks = state.tasks || [];
      state.tasks.unshift(task);
      addHistory(state, 'capture', `Added task · ${title} (${formatDayMonth(day)})`);
      app.toast(`Added to ${formatDayMonth(day)}`);
      app.save();
      app.render();
      break;
    }
    case 'day-add': {
      const title = val(form, 'title');
      if (!title) return;
      const key = selectedDayKey(ui, todayKey);
      const task = makeTask(state, {
        title,
        subject: val(form, 'subject'),
        priority: val(form, 'priority'),
        due: key,
        time: val(form, 'time'),
        type: 'assignment',
      });
      state.tasks = state.tasks || [];
      state.tasks.unshift(task);
      addHistory(state, 'capture', `Added task · ${title}`);
      app.toast(`Added to ${formatDayMonth(key)}`);
      app.save();
      app.render();
      break;
    }
    case 'week-add': {
      const title = val(form, 'title');
      const day = val(form, 'day');
      if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return;
      const task = makeTask(state, {
        title,
        subject: val(form, 'subject') || defaultSubject(state),
        priority: 'medium',
        due: day,
        time: val(form, 'time'),
        type: 'assignment',
      });
      state.tasks = state.tasks || [];
      state.tasks.unshift(task);
      addHistory(state, 'capture', `Added task · ${title}`);
      app.toast(`Added to ${formatDayMonth(day)}`);
      app.save();
      app.render();
      break;
    }
    case 'prod-todo-add': {
      const text = val(form, 'text');
      if (!text) return;
      const prod = ensureProductivity(state);
      prod.toDo.push({ id: uid('td'), text, done: false });
      app.save();
      app.render();
      break;
    }
    case 'prod-routine-add': {
      const text = val(form, 'text');
      const period = ['morning', 'afternoon', 'evening'].includes(val(form, 'period')) ? val(form, 'period') : 'morning';
      if (!text) return;
      const prod = ensureProductivity(state);
      prod.routines[period].push({ id: uid('rt'), text, done: false });
      app.save();
      app.render();
      break;
    }
    case 'board-add': {
      const title = val(form, 'title');
      if (!title) return;
      const stage = KANBAN_STAGES.find((s) => s.id === val(form, 'stage')) || KANBAN_STAGES[0];
      const task = makeTask(state, {
        title,
        subject: val(form, 'subject') || defaultSubject(state),
        priority: 'medium',
        due: '',
        type: 'assignment',
      });
      setTaskStage(task, stage.id);
      state.tasks = state.tasks || [];
      state.tasks.unshift(task);
      addHistory(state, 'capture', `Added task · ${title}`);
      app.toast(`Added to ${stage.label} · ${title}`);
      app.save();
      app.render();
      break;
    }
    case 'phase-add': {
      const projectId = val(form, 'project');
      const title = val(form, 'title');
      const start = val(form, 'start');
      const end = val(form, 'end');
      const project = ensureProjects(state).find((p) => p.id === projectId);
      if (!project || !title) return;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || !/^\d{4}-\d{2}-\d{2}$/.test(end)) return;
      if (end < start) {
        app.toast('End date must be on or after the start date.');
        return;
      }
      project.phases.push({ id: uid('ph'), title, start, end, progress: 0 });
      if (!project.start || start < project.start) project.start = start;
      if (!project.end || end > project.end) project.end = end;
      addHistory(state, 'capture', `Added phase · ${title} (${project.title})`);
      app.toast(`Phase added · ${title}`);
      app.save();
      app.render();
      break;
    }
    case 'vitamin-add': {
      const name = val(form, 'name');
      if (!name) return;
      const h = ensureHealth(state);
      h.vitamins.push({ id: uid('vit'), name, done: false });
      app.save();
      app.render();
      break;
    }
    case 'run-add': {
      const rawDate = val(form, 'date');
      const date = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : todayKey;
      const km = Number(val(form, 'km'));
      const minutes = Number(val(form, 'minutes'));
      if (!Number.isFinite(km) || km <= 0 || !Number.isFinite(minutes) || minutes <= 0) {
        app.toast('Add a distance and a time for the run.');
        return;
      }
      const h = ensureHealth(state);
      const safeKm = clamp(km, 0.1, 200);
      const safeMin = Math.round(clamp(minutes, 1, 600));
      h.runs.push({ id: uid('run'), date, km: safeKm.toFixed(1), minutes: String(safeMin), note: val(form, 'note') });
      addHistory(state, 'capture', `Logged run · ${safeKm.toFixed(1)} km`);
      app.toast(`Run logged · ${safeKm.toFixed(1)} km`);
      app.save();
      app.render();
      break;
    }
    case 'life-goal-add': {
      const title = val(form, 'title');
      if (!title) return;
      const life = ensureLife(state);
      const area = ['health', 'study', 'personal', 'money', 'people'].includes(val(form, 'area')) ? val(form, 'area') : 'personal';
      const rawStart = val(form, 'start');
      const start = /^\d{4}-\d{2}-\d{2}$/.test(rawStart) ? rawStart : todayKey;
      const rawDue = val(form, 'due');
      const due = /^\d{4}-\d{2}-\d{2}$/.test(rawDue) ? rawDue : '';
      if (due && due < start) {
        app.toast('Target date must be on or after the start date.');
        return;
      }
      const priority = ['high', 'medium', 'low'].includes(val(form, 'priority')) ? val(form, 'priority') : 'medium';
      life.goals.unshift({
        id: uid('lg'), area, title, target: val(form, 'target'), period: goalPeriod(due), priority,
        start, due, motivation: val(form, 'motivation'), milestones: [], steps: [], support: [], notes: '',
      });
      addHistory(state, 'capture', `Added goal · ${title}`);
      app.toast(`Goal added · ${title}`);
      app.save();
      app.render();
      break;
    }
    case 'life-milestone-add': {
      const life = ensureLife(state);
      const goal = life.goals.find((g) => g.id === val(form, 'goal'));
      const text = val(form, 'text');
      if (!goal || !text) return;
      const rawDue = val(form, 'due');
      const due = /^\d{4}-\d{2}-\d{2}$/.test(rawDue) ? rawDue : '';
      goal.milestones.push({ id: uid('lm'), text, done: false, due });
      app.save();
      app.render();
      break;
    }
    case 'life-step-add': {
      const life = ensureLife(state);
      const goal = life.goals.find((g) => g.id === val(form, 'goal'));
      const text = val(form, 'text');
      if (!goal || !text) return;
      const rawDue = val(form, 'due');
      const due = /^\d{4}-\d{2}-\d{2}$/.test(rawDue) ? rawDue : '';
      goal.steps.push({ id: uid('ls'), text, status: 'todo', due });
      app.save();
      app.render();
      break;
    }
    case 'life-support-add': {
      const life = ensureLife(state);
      const goal = life.goals.find((g) => g.id === val(form, 'goal'));
      const text = val(form, 'text');
      if (!goal || !text) return;
      goal.support.push({ id: uid('lsu'), text, done: false });
      app.save();
      app.render();
      break;
    }
    case 'life-vision-add': {
      const title = val(form, 'title');
      if (!title) return;
      const life = ensureLife(state);
      const area = ['health', 'study', 'personal', 'money', 'people'].includes(val(form, 'area')) ? val(form, 'area') : 'personal';
      const year = ['2026', '2027', '2028'].includes(val(form, 'year')) ? val(form, 'year') : '2027';
      const priority = ['high', 'medium', 'low'].includes(val(form, 'priority')) ? val(form, 'priority') : 'medium';
      const themeMap = { health: 'dawn', study: 'study', personal: 'calm', money: 'focus', people: 'travel' };
      const base = {
        title, area, year, priority, caption: val(form, 'caption'), note: val(form, 'note'),
        theme: themeMap[area] || 'dawn', image: '',
      };
      const fileInput = typeof form.querySelector === 'function' ? form.querySelector('input[name="image"]') : null;
      const rawFile = fileInput && fileInput.files && fileInput.files[0];
      const commit = (image) => {
        life.visions.unshift({ id: uid('v'), ...base, image: image || '' });
        addHistory(state, 'capture', `Added vision card · ${title}`);
        app.toast('Vision card added');
        app.save();
        app.render();
      };
      if (rawFile) {
        readImageAsDataUrl(rawFile).then(commit).catch(() => {
          app.toast('Could not use that image. Pick a JPG or PNG under 6 MB.');
        });
      } else {
        commit('');
      }
      break;
    }
    case 'habit-add': {
      const name = val(form, 'name');
      if (!name) return;
      const h = ensureHealth(state);
      const category = ['Health', 'Sleep', 'Mind', 'Study', 'Life'].includes(val(form, 'category')) ? val(form, 'category') : 'Health';
      h.habits.push({ id: uid('h'), name, category, target: val(form, 'target') });
      addHistory(state, 'capture', `Added habit · ${name}`);
      app.toast(`Habit added · ${name}`);
      app.save();
      app.render();
      break;
    }
    case 'obj-edit': {
      const type = val(form, 'object');
      const id = val(form, 'id');
      const info = objectInfo(state, type, id);
      if (!info) {
        app.toast('Item not found.');
        return;
      }
      let error = '';
      for (const field of info.fields) {
        const input = form.querySelector(`[name="${field.name}"]`);
        const htmlInput = field.kind === 'html' ? form.querySelector(`[data-obj-html="${field.name}"]`) : null;
        const raw = field.kind === 'html'
          ? (htmlInput ? htmlInput.innerHTML : '')
          : field.kind === 'checkbox'
            ? (input && input.checked ? '1' : '')
            : (input ? input.value : '');
        const res = applyObjectField(state, type, id, field.name, raw);
        if (!res.ok) {
          error = res.error || 'Could not save this field.';
          break;
        }
      }
      if (error) {
        app.toast(error);
        return;
      }
      const after = objectInfo(state, type, id);
      addHistory(state, 'capture', `Edited ${info.label.toLowerCase()} · ${after ? after.title : info.title}`);
      if (form.closest('dialog')) app.closeDialog('object-dialog');
      ui.objectId = null;
      ui.objectType = null;
      app.save();
      app.render();
      app.toast(`${info.label} saved`);
      break;
    }
    case 'record-edit': {
      const type = val(form, 'type');
      const id = val(form, 'id');
      const rec = findRecord(stateRecords(state, todayKey), type, id);
      if (!rec) { app.toast('Item not found.'); return; }
      const patch = {};
      const titleInput = form.querySelector('[name="title"]');
      const dateInput = form.querySelector('[name="date"]');
      const doneInput = form.querySelector('[name="done"]');
      if (titleInput) {
        patch.title = val(form, 'title');
        if (!patch.title) { app.toast('Add a title first.'); return; }
      }
      if (dateInput) {
        patch.date = val(form, 'date');
        if (!/^\d{4}-\d{2}-\d{2}$/.test(patch.date)) { app.toast('Pick a valid date.'); return; }
      }
      if (doneInput) patch.done = doneInput.checked;
      if (!updateRecord(state, type, id, patch)) { app.toast('Could not save this item.'); return; }
      const label = RECORD_TYPE_LABELS[type] || 'Record';
      const after = findRecord(stateRecords(state, todayKey), type, id) || rec;
      addHistory(state, 'capture', `Edited ${label.toLowerCase()} · ${after.title}`);
      if (form.closest('dialog')) app.closeDialog('record-edit-dialog');
      ui.recordEdit = null;
      app.save();
      app.toast(`${label} saved`);
      openRecordHome(app, type, id, after);
      break;
    }
    case 'item-edit': {
      const kind = val(form, 'kind');
      const id = val(form, 'id');
      const title = val(form, 'title');
      if (!id || !title) {
        app.toast('Add a title first.');
        return;
      }
      const rawDate = val(form, 'date');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
        app.toast('Pick a valid date.');
        return;
      }
      let message = '';
      if (kind === 'task') {
        const task = (state.tasks || []).find((t) => t.id === id);
        if (!task) { app.toast('Task not found.'); return; }
        const startRaw = val(form, 'startDate');
        const timeRaw = val(form, 'time');
        const endRaw = val(form, 'end');
        const time = timeToMinutes(timeRaw) != null ? timeRaw : '';
        const endTime = endRaw && time && timeToMinutes(endRaw) != null && timeToMinutes(endRaw) > timeToMinutes(time) ? endRaw : '';
        const subjectRaw = val(form, 'subject');
        const subject = (state.subjects || []).some((s) => s.id === subjectRaw) ? subjectRaw : defaultSubject(state);
        const priorityRaw = val(form, 'priority');
        const priority = ['high', 'medium', 'low'].includes(priorityRaw) ? priorityRaw : 'medium';
        const catRaw = val(form, 'cat');
        const cat = ['work', 'lecture', 'test', 'quiz', 'deadline'].includes(catRaw) ? catRaw : '';
        const done = val(form, 'done') === '1';
        const wasDone = Boolean(task.done);
        task.title = title.slice(0, 160);
        task.due = rawDate;
        task.start = /^\d{4}-\d{2}-\d{2}$/.test(startRaw) && startRaw <= rawDate ? startRaw : '';
        task.time = time;
        if (endTime) task.end = endTime;
        else delete task.end;
        task.subject = subject;
        task.priority = priority;
        task.cat = cat;
        task.notes = val(form, 'notes').slice(0, 300);
        task.done = done;
        task.doneAt = done ? (wasDone && task.doneAt ? task.doneAt : new Date().toISOString()) : null;
        if (done !== wasDone) {
          for (const room of state.rooms || []) {
            for (const b of room.board || []) if (b.kind === 'todo' && b.taskId === task.id) b.done = done;
          }
        }
        addHistory(state, 'task', `Edited task · ${task.title}`);
        message = `Task saved · ${task.title}`;
      } else if (kind === 'event') {
        const ev = ensureEvents(state).find((e) => e.id === id);
        if (!ev) { app.toast('Event not found.'); return; }
        const endDateRaw = val(form, 'endDate');
        const endDate = /^\d{4}-\d{2}-\d{2}$/.test(endDateRaw) && endDateRaw > rawDate ? endDateRaw : '';
        const startRaw = val(form, 'start');
        const endRaw = val(form, 'end');
        const start = timeToMinutes(startRaw) != null ? startRaw : '';
        const end = timeToMinutes(endRaw) != null ? endRaw : '';
        if (start && end && timeToMinutes(end) <= timeToMinutes(start)) {
          app.toast('End time must be after the start time.');
          return;
        }
        const subjectRaw = val(form, 'subject');
        ev.title = title.slice(0, 160);
        ev.date = rawDate;
        ev.endDate = endDate;
        ev.start = start;
        ev.end = start ? end : '';
        ev.subject = (state.subjects || []).some((s) => s.id === subjectRaw) ? subjectRaw : '';
        ev.priority = ['high', 'medium', 'low'].includes(val(form, 'priority')) ? val(form, 'priority') : 'medium';
        ev.cat = ['work', 'lecture', 'test', 'quiz', 'deadline'].includes(val(form, 'cat')) ? val(form, 'cat') : '';
        ev.location = val(form, 'location').slice(0, 80);
        ev.reminder = val(form, 'reminder');
        ev.notes = val(form, 'notes').slice(0, 300);
        addHistory(state, 'calendar', `Edited event · ${ev.title}`);
        message = `Event saved · ${ev.title}`;
      } else if (kind === 'loose') {
        const stamp = new Date(`${rawDate}T12:00:00`).toISOString();
        const nextLib = updateLibraryCard(state.syncraft, id, { title, createdAt: stamp });
        if (!nextLib) { app.toast('Card not found.'); return; }
        state.syncraft = nextLib;
        addHistory(state, 'note', `Edited library card · ${title}`);
        message = `Library card saved · ${title}`;
      } else {
        return;
      }
      if (form.closest('dialog')) app.closeDialog('item-dialog');
      ui.itemId = null;
      app.save();
      app.render();
      app.toast(message);
      break;
    }
    case 'planner-add': {
      const title = val(form, 'title');
      if (!title) return;
      const kind = val(form, 'kind') === 'task' ? 'task' : 'event';
      const rawDate = val(form, 'date');
      const date = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : (ui.calSelected || todayKey);
      const rawEndDate = val(form, 'endDate');
      const endDate = /^\d{4}-\d{2}-\d{2}$/.test(rawEndDate) && rawEndDate > date ? rawEndDate : '';
      const catRaw = val(form, 'cat');
      const cat = ['work', 'lecture', 'test', 'quiz', 'deadline'].includes(catRaw) ? catRaw : (kind === 'task' ? 'deadline' : 'lecture');
      const start = val(form, 'start');
      const end = val(form, 'end');
      const subjectRaw = val(form, 'subject');
      const subject = (state.subjects || []).some((s) => s.id === subjectRaw) ? subjectRaw : '';
      const priority = ['high', 'medium', 'low'].includes(val(form, 'priority')) ? val(form, 'priority') : 'medium';
      const location = val(form, 'location');
      const reminder = val(form, 'reminder');
      const notes = val(form, 'notes');
      if (kind === 'event' && start && end && end < start) {
        app.toast('End time must be after the start time.');
        return;
      }
      if (kind === 'task') {
        const task = makeTask(state, { title, subject: subject || defaultSubject(state), priority, due: endDate || date, start: endDate ? date : '', time: start, type: 'other', cat });
        if (location || notes) task.notes = [location, notes].filter(Boolean).join(' · ');
        state.tasks = state.tasks || [];
        state.tasks.unshift(task);
        addHistory(state, 'capture', `Added task · ${title} (${formatDayMonth(date)})`);
        app.toast(`Task added · ${formatDayMonth(date)}${endDate ? ` → ${formatDayMonth(endDate)}` : ''}`);
      } else {
        ensureEvents(state).unshift({ id: uid('ev'), title, date, endDate, start, end, subject, priority, cat, location, reminder, notes });
        addHistory(state, 'capture', `Added event · ${title} (${formatDayMonth(date)})`);
        app.toast(`Event added · ${formatDayMonth(date)}${endDate ? ` → ${formatDayMonth(endDate)}` : ''}`);
      }
      const addWeek = val(form, 'weekPlan');
      if (addWeek && addWeek !== 'false') {
        const wk = ensureWeekPlan(state, startOfWeek(date));
        wk.notes = `${(wk.notes || '').trim()}${wk.notes ? '\n' : ''}${title}`;
      }
      ui.calSelected = date;
      ui.calMonth = `${date.slice(0, 7)}-01`;
      ui.tlNotice = '';
      if (form.closest('dialog')) app.closeDialog('item-dialog');
      app.save();
      app.render();
      break;
    }
    case 'life-journal-add': {
      const body = val(form, 'body');
      if (!body) return;
      const life = ensureLife(state);
      const rawDate = val(form, 'date');
      const date = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : todayKey;
      const title = val(form, 'title') || 'Journal entry';
      const mood = ['great', 'good', 'calm', 'low', 'tired'].includes(val(form, 'mood')) ? val(form, 'mood') : 'good';
      life.journal.unshift({ id: uid('j'), date, title, mood, body });
      addHistory(state, 'note', `Saved journal entry · ${title}`);
      app.toast('Journal entry saved');
      app.save();
      app.render();
      break;
    }
    case 'journal-print-range': {
      const from = val(form, 'from');
      const to = val(form, 'to');
      if (!validJournalDay(from) || !validJournalDay(to)) { app.toast('Pick a start and end date to print.'); return; }
      if (from > to) { app.toast('Start date must be on or before the end date.'); return; }
      if (dayDiff(from, to) + 1 > JOURNAL_RANGE_MAX_DAYS) { app.toast(`Pick a range of ${JOURNAL_RANGE_MAX_DAYS} days or less.`); return; }
      openPrintWindow(app, journalPrintRangeHtml(state, from, to, { todayKey }), 'Allow pop-ups to print the diary range');
      break;
    }
    case 'gym-print-range': {
      const from = val(form, 'from');
      const to = val(form, 'to');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to)) { app.toast('Pick a start and end date to print.'); return; }
      if (from > to) { app.toast('Start date must be on or before the end date.'); return; }
      openPrintWindow(app, gymPrintHtml(state.gym, { todayKey, from, to }), 'Allow pop-ups to print the gym range');
      break;
    }
    case 'gym-template-save': {
      const gym = normalizeGym(state.gym);
      const name = val(form, 'name');
      if (!name) { app.toast('Add a template name first.'); return; }
      if (gym.templates.length >= GYM_TEMPLATE_LIMIT) { app.toast(`You can save ${GYM_TEMPLATE_LIMIT} templates. Delete one first.`); return; }
      state.gym = addGymTemplate(state.gym, {
        name, type: val(form, 'type'), minutes: val(form, 'minutes'), intensity: val(form, 'intensity'), details: val(form, 'details'),
      });
      addHistory(state, 'task', `Saved workout template · ${name}`);
      app.toast(`Workout template saved · ${name}`);
      app.save();
      app.render();
      break;
    }
    case 'gym-routine': {
      let next = normalizeGym(state.gym);
      for (const day of GYM_WEEKDAY_IDS) next = setGymRoutineDay(next, day, val(form, `day-${day}`));
      state.gym = next;
      addHistory(state, 'task', 'Updated weekly gym routine');
      app.toast('Weekly routine saved');
      app.save();
      app.render();
      break;
    }
    case 'reminder-save': {
      const fd = new FormData(form);
      const jOn = form.elements && form.elements.journalOn ? Boolean(form.elements.journalOn.checked) : false;
      const gOn = form.elements && form.elements.gymOn ? Boolean(form.elements.gymOn.checked) : false;
      let rem = normalizeReminders(state.reminders);
      rem = setReminder(rem, 'journal', { enabled: jOn, time: val(form, 'journalTime') });
      rem = setReminder(rem, 'gym', { enabled: gOn, time: val(form, 'gymTime'), days: fd.getAll('gymDays') });
      state.reminders = rem;
      app.toast('Reminders saved');
      app.save();
      app.render();
      break;
    }
    case 'journal-save': {
      const body = val(form, 'body');
      if (!body) { app.toast('Write a note first.'); return; }
      const id = val(form, 'id');
      const rawDate = val(form, 'date');
      const date = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : selectedJournalDay(ui, todayKey);
      const title = val(form, 'title') || 'Journal entry';
      const mood = validJournalMood(val(form, 'mood'));
      const life = ensureLife(state);
      state.life = upsertJournalEntry(life, { id, date, title, mood, body });
      addHistory(state, 'note', `${id ? 'Edited' : 'Saved'} journal note · ${title}`);
      ui.journalEdit = '';
      ui.journalTemplate = 'blank';
      ui.journalDay = date;
      app.toast('Journal note saved');
      app.save();
      app.render();
      break;
    }
    case 'gym-save': {
      const id = val(form, 'id');
      const patch = {
        date: val(form, 'date'), title: val(form, 'title'), type: val(form, 'type'),
        minutes: val(form, 'minutes'), intensity: val(form, 'intensity'),
        details: val(form, 'details'), notes: val(form, 'notes'),
      };
      if (!patch.title) { app.toast('Add a workout title first.'); return; }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(patch.date)) { app.toast('Pick a valid workout date.'); return; }
      const next = id ? updateGymSession(state.gym, id, patch) : addGymSession(state.gym, patch);
      if (!next) { app.toast('Workout not found.'); return; }
      state.gym = next;
      addHistory(state, 'task', `${id ? 'Edited' : 'Logged'} workout · ${patch.title}`);
      ui.gymEdit = '';
      app.toast(id ? 'Workout updated' : 'Workout saved');
      app.save();
      app.render();
      break;
    }
    case 'gym-goal': {
      state.gym = setGymGoal(state.gym, {
        sessionsPerWeek: val(form, 'sessionsPerWeek'),
        minutesPerWeek: val(form, 'minutesPerWeek'),
      });
      app.toast('Gym goal saved');
      app.save();
      app.render();
      break;
    }
    case 'life-trip-add': {
      const place = val(form, 'place');
      const start = val(form, 'start');
      const end = val(form, 'end');
      if (!place || !/^\d{4}-\d{2}-\d{2}$/.test(start) || !/^\d{4}-\d{2}-\d{2}$/.test(end)) return;
      if (end < start) {
        app.toast('End date must be on or after the start date.');
        return;
      }
      const life = ensureLife(state);
      const status = ['planning', 'booked', 'done'].includes(val(form, 'status')) ? val(form, 'status') : 'planning';
      life.trips.unshift({ id: uid('tr'), place, start, end, status, note: val(form, 'note') });
      addHistory(state, 'capture', `Added trip · ${place}`);
      app.toast(`Trip added · ${place}`);
      app.save();
      app.render();
      break;
    }
    case 'life-skill-add': {
      const title = val(form, 'title');
      if (!title) return;
      const life = ensureLife(state);
      life.learning.unshift({ id: uid('le'), title, items: [] });
      app.toast(`Skill added · ${title}`);
      app.save();
      app.render();
      break;
    }
    case 'life-skill-item-add': {
      const life = ensureLife(state);
      const skill = life.learning.find((s) => s.id === val(form, 'skill'));
      const text = val(form, 'text');
      if (!skill || !text) return;
      skill.items.push({ id: uid('li'), text, done: false });
      app.save();
      app.render();
      break;
    }
    case 'life-expense-add': {
      const label = val(form, 'label');
      const amount = Number(val(form, 'amount'));
      if (!label || !Number.isFinite(amount) || amount <= 0) {
        app.toast('Add a label and an amount.');
        return;
      }
      const life = ensureLife(state);
      const category = ['Housing', 'Food', 'Books', 'Transport', 'Fun', 'Other'].includes(val(form, 'category')) ? val(form, 'category') : 'Other';
      life.finance.expenses.push({ id: uid('ex'), label, category, amount: Math.round(clamp(amount, 0.01, 100000) * 100) / 100 });
      app.save();
      app.render();
      break;
    }
    case 'ownership-profile': {
      const name = val(form, 'name');
      if (!name) { app.toast('Add your name first.'); return; }
      const current = state.profile && typeof state.profile === 'object' ? state.profile : {};
      state.profile = normalizeProfile({
        ...current,
        name: name.slice(0, 60),
        callMe: val(form, 'callMe').slice(0, 40),
        pronouns: val(form, 'pronouns').slice(0, 24),
        role: val(form, 'role').slice(0, 80),
      });
      addHistory(state, 'capture', `Updated name and details · ${preferredName(state.profile)}`);
      app.toast('Details saved');
      app.save();
      app.render();
      break;
    }
    case 'profile-save': {
      const name = val(form, 'name');
      if (!name) return;
      state.profile = normalizeProfile({ ...(state.profile && typeof state.profile === 'object' ? state.profile : {}), name: name.slice(0, 60) });
      addHistory(state, 'capture', `Updated profile name · ${state.profile.name}`);
      app.toast('Name saved');
      app.save();
      app.render();
      break;
    }
    case 'idea-task-link': {
      const ideas = ensureIdeas(state);
      const idea = ideas.find((i) => i.id === val(form, 'idea'));
      const taskId = val(form, 'task');
      const task = taskId ? (state.tasks || []).find((t) => t.id === taskId) : null;
      if (!idea) return;
      if (taskId && !task) { app.toast('Task not found.'); return; }
      if (!setIdeaTask(ideas, idea.id, task ? task.id : null, state.tasks)) return;
      const changedNote = syncIdeaNote(state, idea);
      ui.ideaTaskId = null;
      addHistory(state, 'capture', task ? `Linked thought to task · ${task.title}` : `Unlinked thought from task · ${idea.text}`);
      app.toast(task ? `Linked to task · ${task.title}${changedNote ? ' · note updated' : ''}` : `Thought unlinked${changedNote ? ' · note updated' : ''}`);
      app.save();
      app.render();
      const dlg = document.getElementById('object-dialog');
      if (dlg && dlg.open && ui.objectType === 'idea' && ui.objectId === idea.id) app.openObject('idea', idea.id);
      break;
    }
    case 'task-link-idea': {
      const taskId = val(form, 'task');
      const ideaId = val(form, 'idea');
      const task = (state.tasks || []).find((t) => t.id === taskId);
      const ideas = ensureIdeas(state);
      const idea = ideas.find((i) => i.id === ideaId);
      if (!task) { app.toast('Task not found.'); return; }
      if (!idea) { app.toast('Thought not found.'); return; }
      if (!setIdeaTask(ideas, idea.id, task.id, state.tasks)) return;
      syncIdeaNote(state, idea);
      addHistory(state, 'capture', `Linked thought to task · ${task.title}`);
      app.toast(`Thought linked · ${idea.text.slice(0, 40)}`);
      app.save();
      app.render();
      app.openItem(`task:${task.id}`);
      break;
    }
    case 'idea-add': {
      const text = val(form, 'text').slice(0, 240);
      if (!text) return;
      const ideas = ensureIdeas(state);
      const now = new Date();
      const rawSubj = val(form, 'subject');
      const subject = (state.subjects || []).some((s) => s.id === rawSubj) ? rawSubj : '';
      ideas.unshift({
        id: uid('idea'), text, subject,
        where: val(form, 'where').slice(0, 60), how: val(form, 'how').slice(0, 120),
        why: val(form, 'why').slice(0, 160), next: val(form, 'next').slice(0, 140),
        checklist: [], carriedFrom: '', carryCount: 0,
        createdAt: now.toISOString(), updatedAt: now.toISOString(), date: dateKey(now), noteId: null, taskId: null,
      });
      addHistory(state, 'capture', `Added thought · ${text}`);
      app.toast('Thought added to your inbox');
      app.save();
      app.render();
      break;
    }
    case 'idea-update': {
      const ideas = ensureIdeas(state);
      const idea = ideas.find((i) => i.id === val(form, 'idea'));
      const text = val(form, 'text').slice(0, 240);
      if (!idea || !text) return;
      const rawSubj = val(form, 'subject');
      idea.text = text;
      idea.where = val(form, 'where').slice(0, 60);
      idea.how = val(form, 'how').slice(0, 120);
      idea.why = val(form, 'why').slice(0, 160);
      idea.next = val(form, 'next').slice(0, 140);
      idea.subject = (state.subjects || []).some((s) => s.id === rawSubj) ? rawSubj : '';
      touchIdea(idea);
      const changedNote = syncIdeaNote(state, idea);
      ui.ideaEditId = null;
      ui.ideaMoveId = null;
      app.toast(changedNote ? 'Thought and joined note updated' : 'Thought details saved');
      app.save();
      app.render();
      break;
    }
    case 'idea-join': {
      const ideas = ensureIdeas(state);
      const idea = ideas.find((i) => i.id === val(form, 'idea'));
      if (!idea || idea.noteId) return;
      const choice = val(form, 'note') || '__new';
      state.notes = state.notes || [];
      let note = choice !== '__new' ? state.notes.find((n) => n.id === choice) : null;
      const nowIso = new Date().toISOString();
      touchIdea(idea, nowIso);
      const block = ideaBlockHtml(idea);
      if (!note) {
        const title = noteTitleFromIdea(idea.text);
        note = {
          id: uid('n'), title, subject: idea.subject || '', tags: ['staged thought'],
          createdAt: nowIso, updatedAt: nowIso, body: block,
        };
        state.notes.unshift(note);
      } else {
        note.body = `${note.body || ''}${note.body ? '<hr>' : ''}${block}`;
        note.updatedAt = nowIso;
      }
      idea.noteId = note.id;
      ui.ideaJoinId = null;
      ui.ideaEditId = null;
      ui.ideaMoveId = null;
      ui.ideaView = 'waiting';
      ui.noteId = note.id;
      ui.noteTag = '__all';
      ui.noteQuery = '';
      addHistory(state, 'note', `Joined thought to note · ${note.title || 'Untitled note'}`);
      app.toast(`Joined to note · ${note.title || 'Untitled note'}`);
      app.save();
      app.go('notes');
      break;
    }
    case 'idea-check-add': {
      const ideas = ensureIdeas(state);
      const idea = ideas.find((i) => i.id === val(form, 'idea'));
      const item = val(form, 'item').slice(0, 140);
      if (!idea || !item) return;
      if (!Array.isArray(idea.checklist)) idea.checklist = [];
      if (idea.checklist.length >= 20) { app.toast('Checklist is full · 20 items max'); return; }
      idea.checklist.push({ id: uid('chk'), text: item, done: false });
      touchIdea(idea);
      syncIdeaNote(state, idea);
      app.save();
      app.render();
      break;
    }
    case 'idea-move': {
      const ideas = ensureIdeas(state);
      const idea = ideas.find((i) => i.id === val(form, 'idea'));
      if (!idea || !idea.noteId) return;
      const choice = val(form, 'note') || '__new';
      state.notes = state.notes || [];
      let target = null;
      if (choice !== '__new') {
        target = state.notes.find((n) => n.id === choice && n.id !== idea.noteId);
        if (!target) { app.toast('Pick another note to move this thought.'); return; }
      }
      const oldNote = state.notes.find((n) => n.id === idea.noteId);
      if (oldNote) {
        const res = removeIdeaBlock(oldNote.body, idea.id);
        if (res.changed) {
          oldNote.body = res.body;
          oldNote.updatedAt = new Date().toISOString();
        }
      }
      const nowIso = new Date().toISOString();
      touchIdea(idea, nowIso);
      const block = ideaBlockHtml(idea);
      if (!target) {
        target = {
          id: uid('n'), title: noteTitleFromIdea(idea.text), subject: idea.subject || '', tags: ['staged thought'],
          createdAt: nowIso, updatedAt: nowIso, body: block,
        };
        state.notes.unshift(target);
      } else {
        target.body = `${target.body || ''}${target.body ? '<hr>' : ''}${block}`;
        target.updatedAt = nowIso;
      }
      idea.noteId = target.id;
      ui.ideaMoveId = null;
      ui.ideaEditId = null;
      ui.ideaJoinId = null;
      ui.ideaView = 'joined';
      ui.noteId = target.id;
      addHistory(state, 'note', `Moved thought to note · ${target.title || 'Untitled note'}`);
      app.toast(`Moved to note · ${target.title || 'Untitled note'}`);
      app.save();
      app.render();
      break;
    }
    case 'idea-board': {
      const ideas = ensureIdeas(state);
      const idea = ideas.find((i) => i.id === val(form, 'idea'));
      const room = (state.rooms || []).find((r) => r.id === val(form, 'room'));
      if (!idea) return;
      if (!room) { app.toast('Pick a whiteboard first.'); return; }
      if (idea.boardId && idea.boardId !== room.id) {
        const old = (state.rooms || []).find((r) => r.id === idea.boardId);
        if (old) old.board = (old.board || []).filter((b) => b.ideaId !== idea.id);
      }
      if (!(room.board || []).some((b) => b.ideaId === idea.id)) {
        pushBoardSticky(state, room, idea.text, idea.id);
      }
      idea.boardId = room.id;
      touchIdea(idea);
      ui.ideaBoardId = null;
      addHistory(state, 'capture', `Placed thought on ${room.name} whiteboard · ${idea.text}`);
      app.toast(`Placed on ${room.name} whiteboard`);
      app.save();
      app.render();
      break;
    }
    case 'capture': {
      const ctype = val(form, 'kind');
      const now = new Date().toISOString();
      if (ctype === 'task') {
        const title = val(form, 'title');
        if (!title) return;
        const task = makeTask(state, { title, subject: val(form, 'subject'), priority: val(form, 'priority'), due: val(form, 'due'), type: val(form, 'type'), cat: val(form, 'cat') });
        state.tasks = state.tasks || [];
        state.tasks.unshift(task);
        addHistory(state, 'capture', `Added task · ${title}`);
        app.toast(`Task added · ${relativeDue(task.due, todayKey)}`);
      } else if (ctype === 'note') {
        const title = val(form, 'title');
        if (!title) return;
        const note = { id: uid('n'), title, subject: val(form, 'subject') || defaultSubject(state), tags: parseTags(val(form, 'tags')), createdAt: now, updatedAt: now, body: textToHtml(val(form, 'body')) };
        state.notes = state.notes || [];
        state.notes.unshift(note);
        ui.noteId = note.id;
        addHistory(state, 'note', `Saved note · ${title}`);
        app.toast(`Note saved · ${title}`);
      } else if (ctype === 'board') {
        const text = val(form, 'text').slice(0, 120);
        const room = (state.rooms || []).find((r) => r.id === val(form, 'board'));
        if (!text) return;
        if (!room) { app.toast('Create a shared room first to get a whiteboard.'); return; }
        const ideas = ensureIdeas(state);
        const idea = {
          id: uid('idea'), text, subject: '', where: '', how: '', why: '', next: '',
          checklist: [], carriedFrom: '', carryCount: 0,
          createdAt: now, updatedAt: now, date: dateKey(new Date(now)), noteId: null, taskId: null, boardId: room.id,
        };
        ideas.unshift(idea);
        pushBoardSticky(state, room, text, idea.id);
        addHistory(state, 'capture', `Added whiteboard thought in ${room.name} · ${text}`);
        app.toast(`Thought placed on ${room.name} whiteboard`);
      } else if (ctype === 'card') {
        const deck = (state.decks || []).find((d) => d.id === val(form, 'deck'));
        const front = val(form, 'front');
        const back = val(form, 'back');
        if (!deck) { app.toast('Make a deck in Flashcards first.'); return; }
        if (!front || !back) return;
        deck.cards = deck.cards || [];
        deck.cards.push(makeCard({ front, back, tags: val(form, 'tags') }, todayKey));
        addHistory(state, 'capture', `Added flashcard · ${front}`);
        app.toast(`Flashcard added to ${deck.name}`);
      } else if (ctype === 'log') {
        const minutes = clamp(Math.round(Number(val(form, 'minutes')) || 0), 1, 600);
        const subject = val(form, 'subject') || defaultSubject(state);
        const note = val(form, 'note');
        const subj = subjectOf(state, subject);
        state.sessions = state.sessions || [];
        state.sessions.push({ id: uid('s'), subject, minutes, at: now });
        addHistory(state, 'focus', `Focus session · ${minutes} min ${subj.name}${note ? ` · ${note}` : ''}`);
        app.toast(`Logged ${minutes} min of ${subj.name}`);
      } else {
        return;
      }
      app.closeDialog('capture-dialog');
      app.save();
      app.render();
      break;
    }
    case 'add-goal': {
      const label = val(form, 'label');
      const metric = val(form, 'metric');
      const target = clamp(Math.round(Number(val(form, 'target')) || 0), 1, 10000);
      if (!label || !metric) return;
      state.goals = state.goals || [];
      state.goals.push({ id: uid('g'), label, metric, target });
      app.toast('Goal added');
      app.save();
      app.render();
      break;
    }
    case 'new-deck': {
      const name = val(form, 'name');
      if (!name) return;
      state.decks = state.decks || [];
      const deck = { id: uid('deck'), name, subject: val(form, 'subject') || defaultSubject(state), tags: parseTags(val(form, 'tags')), createdAt: new Date().toISOString(), cards: [] };
      state.decks.push(deck);
      ui.deckId = deck.id;
      ui.deckTag = '__all';
      addHistory(state, 'capture', `Created deck · ${name}`);
      app.toast(`Deck created · ${name}`);
      app.save();
      app.go('flashcards');
      break;
    }
    case 'add-card': {
      const deck = (state.decks || []).find((d) => d.id === ui.deckId);
      if (!deck) return;
      const front = val(form, 'front');
      const back = val(form, 'back');
      if (!front || !back) return;
      deck.cards = deck.cards || [];
      deck.cards.push(makeCard({ front, back, tags: val(form, 'tags') }, todayKey));
      addHistory(state, 'capture', `Added flashcard · ${front}`);
      app.toast('Card added to the deck');
      app.save();
      app.render();
      break;
    }
    case 'add-assess': {
      const mod = (state.modules || []).find((m) => m.id === form.dataset.module);
      const name = val(form, 'name');
      if (!mod || !name) return;
      const weight = clamp(Math.round(Number(val(form, 'weight')) || 0), 1, 100);
      const rawMark = val(form, 'mark');
      const mark = rawMark === '' || !Number.isFinite(Number(rawMark)) ? null : clamp(Number(rawMark), 0, 100);
      mod.assessments = mod.assessments || [];
      mod.assessments.push({ id: uid('a'), name, type: val(form, 'type') || 'assignment', weight, mark });
      app.toast('Assessment added');
      app.save();
      app.render();
      break;
    }
    case 'add-module': {
      const name = val(form, 'name');
      if (!name) return;
      state.modules = state.modules || [];
      state.modules.push({ id: uid('mod'), name, code: val(form, 'code'), credits: clamp(Math.round(Number(val(form, 'credits')) || 0), 0, 120), assessments: [] });
      app.toast(`Module added · ${name}`);
      app.save();
      app.render();
      break;
    }
    case 'add-bookmark': {
      const video = (state.videos || []).find((v) => v.id === form.dataset.video);
      if (!video) return;
      const time = val(form, 'time') || '0:00';
      const label = val(form, 'label') || 'Bookmark';
      video.bookmarks = video.bookmarks || [];
      video.bookmarks.push({ id: uid('bm'), time, label });
      app.save();
      app.render();
      break;
    }
    case 'add-video': {
      const title = val(form, 'title');
      if (!title) return;
      const channel = val(form, 'channel');
      const duration = val(form, 'duration') || '0:00';
      const parts = duration.split(':').map(Number);
      const secs = parts.length === 2 ? parts[0] * 60 + parts[1] : parts.length === 3 ? parts[0] * 3600 + parts[1] * 60 + parts[2] : 0;
      const minutes = Number.isFinite(secs) && secs > 0 ? Math.max(1, Math.ceil(secs / 60)) : 0;
      const query = `${title} ${channel}`.trim();
      state.videos = state.videos || [];
      const video = {
        id: uid('v'), title, channel: channel || 'Unknown channel', duration, minutes,
        subject: val(form, 'subject') || defaultSubject(state),
        playlist: val(form, 'playlist') || 'Watch later',
        progress: 0, watched: false,
        url: 'https://www.youtube.com/results?search_query=' + encodeURIComponent(query),
        createdAt: new Date().toISOString(), bookmarks: [],
      };
      state.videos.unshift(video);
      ui.videoPlaylist = 'All';
      ui.videoQuery = '';
      app.toast(`Video saved · ${title}`);
      app.save();
      app.render();
      break;
    }
    case 'ai-send': {
      const text = val(form, 'text');
      if (!text) return;
      form.reset();
      sendAi(app, text);
      break;
    }
    case 'create-room': {
      const name = val(form, 'name');
      if (!name) return;
      const me = (state.profile && state.profile.name) || 'You';
      const room = {
        id: uid('room'), name, subject: val(form, 'subject') || defaultSubject(state),
        isPublic: val(form, 'visibility') !== 'private', desc: val(form, 'desc'),
        members: [me], roles: { [me]: 'owner' }, online: 1, createdAt: new Date().toISOString(),
        chat: [], board: [], docs: [], events: [],
      };
      state.rooms = state.rooms || [];
      state.rooms.push(room);
      ui.roomId = room.id;
      ui.roomTab = 'chat';
      ui.docId = null;
      app.toast(`Room created · ${name}`);
      app.save();
      app.go('rooms');
      break;
    }
    case 'room-chat': {
      if (roomGuard(app)) return;
      const room = activeRoom(state, ui);
      const text = val(form, 'text');
      if (!room || !text) return;
      room.chat = room.chat || [];
      room.chat.push({ id: uid('rc'), who: (state.profile && state.profile.name) || 'You', at: new Date().toISOString(), text });
      app.save();
      app.render();
      setTimeout(() => { const inp = document.querySelector('[data-form="room-chat"] input[name="text"]'); if (inp) inp.focus(); }, 40);
      break;
    }
    case 'room-sticky': {
      if (roomGuard(app)) return;
      const room = activeRoom(state, ui);
      const text = val(form, 'text');
      if (!room || !text) return;
      pushBoardSticky(state, room, text);
      addHistory(state, 'capture', `Sticky note in ${room.name} · ${text}`);
      app.save();
      app.render();
      break;
    }
    case 'wb-todo-add': {
      if (roomGuard(app)) return;
      const room = activeRoom(state, ui);
      const text = val(form, 'text').slice(0, 120);
      if (!room || !text) return;
      const task = makeTask(state, { title: text, subject: defaultSubject(state), priority: 'medium', due: todayKey, type: 'other', cat: 'work' });
      state.tasks = state.tasks || [];
      state.tasks.unshift(task);
      pushBoardSticky(state, room, text, null, { kind: 'todo', taskId: task.id, color: 'green' });
      addHistory(state, 'capture', `To-do scrap in ${room.name} · ${text}`);
      app.toast('To-do scrap added and linked to a task');
      app.save();
      app.render();
      break;
    }
    case 'wb-pin': {
      if (roomGuard(app)) return;
      const room = activeRoom(state, ui);
      const raw = val(form, 'ref');
      const cutAt = raw.indexOf(':');
      const refType = cutAt > 0 ? raw.slice(0, cutAt) : '';
      const refId = cutAt > 0 ? raw.slice(cutAt + 1) : '';
      if (!room || !refId || !['task', 'event', 'loose'].includes(refType)) return;
      room.board = room.board || [];
      const item = calendarItems(state).find((it) => it.refType === refType && it.refId === refId);
      if (!item) { app.toast('That item is no longer on the dashboard'); return; }
      if (refType === 'task' && room.board.some((b) => b.kind === 'todo' && b.taskId === refId)) {
        app.toast('That task already has a to-do scrap here');
        return;
      }
      if (refType !== 'task' && room.board.some((b) => b.refType === refType && b.refId === refId)) {
        app.toast('That item is already pinned on this whiteboard');
        return;
      }
      if (refType === 'task') {
        pushBoardSticky(state, room, item.title, null, { kind: 'todo', taskId: refId, color: item.done ? 'yellow' : 'green', done: Boolean(item.done) });
        app.toast('Task pinned as a to-do scrap');
      } else {
        const color = refType === 'event' ? (item.cat === 'work' ? 'blue' : 'violet') : 'orange';
        pushBoardSticky(state, room, item.title, null, { kind: 'item', refType, refId, color });
        app.toast(`${calCatLabel(item.cat)} pinned to the whiteboard`);
      }
      addHistory(state, 'capture', `Pinned ${item.title} on ${room.name} whiteboard`);
      app.save();
      app.render();
      break;
    }
    case 'dash-todo-add': {
      const label = val(form, 'text').slice(0, 140);
      if (!label) return;
      const res = addLibraryInboxCard(state.syncraft, {
        id: uid('todo'), title: label, kind: 'note', text: label, subcategory: 'To-dos', tags: ['todo'],
        todos: [{ text: label, done: false }], capture: { type: 'To-do', form: 'Idea' },
      });
      state.syncraft = res.library;
      addHistory(state, 'capture', `Added to-do · ${label}`);
      app.toast('To-do added · saved in Syncraft Inbox');
      app.save();
      app.render();
      break;
    }
    case 'dash-loose-add': {
      const label = val(form, 'text').slice(0, 160);
      if (!label) return;
      const res = addLibraryInboxCard(state.syncraft, {
        id: uid('scrap'), title: label, kind: 'note', text: label, subcategory: 'Scraps', tags: ['scrap'],
        capture: { type: 'Scrap', form: 'Idea' },
      });
      state.syncraft = res.library;
      addHistory(state, 'capture', `Added loose note or scrap · ${label}`);
      app.toast('Loose note saved in Syncraft Inbox');
      app.save();
      app.render();
      break;
    }
    case 'dash-checklist-add': {
      const label = val(form, 'text').slice(0, 160);
      if (!label) return;
      const res = addLibraryInboxCard(state.syncraft, {
        id: uid('chk'), title: label, kind: 'list', text: '', subcategory: 'Checklists', tags: ['checklist'],
        list: { items: [] }, capture: { type: 'Checklist', form: 'Outline' },
      });
      state.syncraft = res.library;
      addHistory(state, 'capture', `Added checklist · ${label}`);
      app.toast('Checklist added · open it to add items');
      app.save();
      app.render();
      break;
    }
    case 'loose-todo-add': {
      const cardId = val(form, 'card');
      const text = val(form, 'text').slice(0, 140);
      if (!cardId || !text) return;
      const card = findSyncraftCard(state.syncraft, cardId);
      if (!card) { app.toast('Card not found. It may be resting or removed.'); return; }
      card.todos = Array.isArray(card.todos) ? card.todos : [];
      card.todos.push({ id: uid('td'), text, done: false });
      card.updatedAt = new Date().toISOString();
      addHistory(state, 'capture', `Added to-do to loose card · ${card.title || 'Untitled'} · ${text}`);
      app.toast('To-do added to the loose card');
      app.save();
      app.render();
      break;
    }
    case 'room-doc-add': {
      if (roomGuard(app)) return;
      const room = activeRoom(state, ui);
      const title = val(form, 'title');
      if (!room || !title) return;
      room.docs = room.docs || [];
      const doc = { id: uid('rd'), title, author: (state.profile && state.profile.name) || 'You', updatedAt: new Date().toISOString(), body: '' };
      room.docs.unshift(doc);
      ui.docId = doc.id;
      ui.roomTab = 'docs';
      app.save();
      app.render();
      setTimeout(() => { const ta = document.querySelector('[data-room-doc-body]'); if (ta) ta.focus(); }, 40);
      break;
    }
    case 'room-event-add': {
      if (roomGuard(app)) return;
      const room = activeRoom(state, ui);
      const title = val(form, 'title');
      const date = val(form, 'date');
      if (!room || !title || !date) return;
      room.events = room.events || [];
      room.events.push({ id: uid('re'), date, title, by: (state.profile && state.profile.name) || 'You' });
      app.toast(`Added to the shared calendar · ${formatDayMonth(date)}`);
      app.save();
      app.render();
      break;
    }
    case 'note-tag-add': {
      const note = currentNote(state, ui);
      const tag = val(form, 'tag');
      if (!note || !tag) return;
      note.tags = note.tags || [];
      if (!note.tags.some((t) => t.toLowerCase() === tag.toLowerCase())) note.tags.push(tag.slice(0, 24));
      note.updatedAt = new Date().toISOString();
      app.save();
      app.render();
      break;
    }
    case 'wd-matrix-add': {
      const text = val(form, 'text');
      if (!text) return;
      state.workday = addMatrixItem(state.workday, form.dataset.q || '', text);
      app.save(); app.render(); break;
    }
    case 'wd-meeting-add': {
      const topic = val(form, 'topic');
      if (!topic) return;
      state.workday = addMeeting(state.workday, { topic, date: val(form, 'date'), time: val(form, 'time') });
      addHistory(state, 'capture', `Added meeting note · ${topic.slice(0, 120)}`);
      app.toast('Meeting note added');
      app.save(); app.render(); break;
    }
    case 'wd-meeting-action': {
      const text = val(form, 'text');
      if (!text) return;
      state.workday = addMeetingAction(state.workday, form.dataset.id || '', text, val(form, 'due'));
      app.save(); app.render(); break;
    }
    case 'wd-project-add': {
      const name = val(form, 'name');
      if (!name) return;
      state.workday = addProject(state.workday, { name, due: val(form, 'due') });
      app.toast('Project added');
      app.save(); app.render(); break;
    }
    case 'wd-project-task': {
      const text = val(form, 'text');
      if (!text) return;
      state.workday = addProjectTask(state.workday, form.dataset.id || '', text);
      app.save(); app.render(); break;
    }
    case 'wd-project-milestone': {
      const text = val(form, 'text');
      if (!text) return;
      state.workday = addProjectMilestone(state.workday, form.dataset.id || '', text, val(form, 'date'));
      app.save(); app.render(); break;
    }
    case 'wd-breakdown-add': {
      const title = val(form, 'title');
      if (!title) return;
      state.workday = addBreakdown(state.workday, { title, due: val(form, 'due') });
      app.save(); app.render(); break;
    }
    case 'wd-breakdown-step': {
      const text = val(form, 'text');
      if (!text) return;
      state.workday = addBreakdownStep(state.workday, form.dataset.id || '', text, val(form, 'minutes'));
      app.save(); app.render(); break;
    }
    case 'wd-deadline-add': {
      const title = val(form, 'title');
      if (!title) return;
      state.workday = addDeadline(state.workday, { title, date: val(form, 'date'), priority: val(form, 'priority') });
      app.save(); app.render(); break;
    }
    case 'pp-month-todo': {
      const text = val(form, 'text');
      if (!text) return;
      state.plannerPages = addMonthTodo(state.plannerPages, form.dataset.month || '', text);
      app.save(); app.render(); break;
    }
    case 'pp-budget-add': {
      const label = val(form, 'label');
      if (!label) return;
      state.plannerPages = addBudgetRow(state.plannerPages, form.dataset.month || '', form.dataset.kind || '', label, val(form, 'amount'));
      app.save(); app.render(); break;
    }
    case 'pp-custom-add': {
      const title = val(form, 'title');
      if (!title) return;
      state.plannerPages = addCustomPage(state.plannerPages, { title, section: val(form, 'section'), template: val(form, 'template') });
      const added = state.plannerPages.custom[state.plannerPages.custom.length - 1];
      if (added) ui.customPageId = added.id;
      app.save(); app.render(); break;
    }
    case 'life-book-add': {
      const title = val(form, 'title');
      if (!title) return;
      state.lifestyle = addBook(state.lifestyle, { title, author: val(form, 'author') });
      const added = state.lifestyle.books[state.lifestyle.books.length - 1];
      const status = val(form, 'status');
      if (added && status) state.lifestyle = updateBook(state.lifestyle, added.id, { status });
      app.save(); app.render(); break;
    }
    case 'life-bucket-add': {
      const text = val(form, 'text');
      if (!text) return;
      state.lifestyle = addBucketItem(state.lifestyle, { text, category: val(form, 'category') });
      app.save(); app.render(); break;
    }
    case 'life-date-add': {
      const name = val(form, 'name');
      const date = val(form, 'date');
      if (!name || !date) return;
      state.lifestyle = addDate(state.lifestyle, { name, date, yearly: val(form, 'yearly') !== '0' });
      app.save(); app.render(); break;
    }
    case 'life-selfcare-add': {
      const text = val(form, 'text');
      if (!text) return;
      state.lifestyle = addSelfcareItem(state.lifestyle, text);
      app.save(); app.render(); break;
    }
    case 'life-clean-add': {
      const task = val(form, 'task');
      if (!task) return;
      state.lifestyle = addCleaningTask(state.lifestyle, { task, area: val(form, 'area'), freq: val(form, 'freq') });
      app.save(); app.render(); break;
    }
    case 'life-grocery-add': {
      const text = val(form, 'text');
      if (!text) return;
      state.lifestyle = addGroceryItem(state.lifestyle, { text, qty: val(form, 'qty') });
      app.save(); app.render(); break;
    }
    case 'life-bill-add': {
      const name = val(form, 'name');
      if (!name) return;
      state.lifestyle = addBill(state.lifestyle, { name, amount: val(form, 'amount'), dueDay: val(form, 'dueDay') });
      app.save(); app.render(); break;
    }
    default: break;
  }
}

/* ------------------------------------------------------------ live inputs */

function markSaved() {
  const el = document.getElementById('note-saved');
  if (el) el.textContent = 'Saved just now';
}

function setBuilderJsonStatus(text, isError) {
  const el = typeof document !== 'undefined' ? document.getElementById('builder-json-status') : null;
  if (!el) return;
  el.textContent = text;
  el.classList.toggle('tpl-error', Boolean(isError));
}

function updateBuilderPreview(ui) {
  const doc = normalizeBuilderTile(ui.builderDraft || defaultBuilderTile());
  const size = BUILDER_SIZES.includes(ui.builderSize) ? ui.builderSize : 'regular';
  const panes = typeof document !== 'undefined' ? document.querySelectorAll('[data-builder-preview-size]') : [];
  if (panes.length) {
    panes.forEach((pane) => {
      const s = pane.dataset.builderPreviewSize;
      if (!BUILDER_SIZES.includes(s)) return;
      pane.innerHTML = builderDocCard(doc, s, { editable: s === size });
    });
    return;
  }
  const pane = typeof document !== 'undefined' ? document.getElementById('builder-preview-pane') : null;
  if (pane) pane.innerHTML = builderDocCard(doc, size, { editable: true });
}

function readBuilderDataForm(form) {
  const varsRaw = formText(form, 'vars');
  const sampleRaw = formText(form, 'sample');
  const errors = [];
  let vars = {};
  if (varsRaw.trim()) {
    try {
      const parsed = JSON.parse(varsRaw);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) errors.push('Variables must be a JSON object.');
      else vars = parsed;
    } catch (err) { errors.push('Variables must be valid JSON.'); }
  }
  if (sampleRaw.trim()) {
    try { JSON.parse(sampleRaw); } catch (err) { errors.push('Sample data must be valid JSON.'); }
  }
  return {
    templateId: formText(form, 'templateId').trim(),
    contentMode: formText(form, 'contentMode').trim(),
    source: formText(form, 'source').trim().slice(0, 500),
    vars,
    sample: sampleRaw.trim(),
    body: formText(form, 'body').trim(),
    shortcuts: formText(form, 'shortcuts').trim().slice(0, 2000),
    errors,
  };
}

function applyBuilderField(ui, target) {
  if (!target || !target.matches) return false;
  if (target.matches('[data-builder-field]')) {
    const field = target.dataset.builderField;
    const tag = String(target.tagName || '').toUpperCase();
    const coalesce = target.type === 'checkbox' || tag === 'SELECT' ? '' : `field:${field}`;
    recordBuilderUndo(ui, `Edit ${field === 'title' ? 'name' : field}`, coalesce);
    const draft = normalizeBuilderTile(ui.builderDraft || defaultBuilderTile());
    if (field === 'templateId') {
      draft.templateId = target.value || '';
      if (draft.templateId && draft.contentMode === 'blocks') draft.contentMode = 'template';
      if (!draft.templateId && draft.contentMode === 'template') draft.contentMode = 'blocks';
    } else if (field === 'contentMode') {
      draft.contentMode = TILE_CONTENT_MODES.includes(target.value) ? target.value : 'blocks';
      if (draft.contentMode === 'template' && !draft.templateId) draft.contentMode = 'blocks';
    } else if (field === 'vars' || field === 'sample') {
      const raw = String(target.value || '');
      if (!raw.trim()) {
        draft[field] = field === 'vars' ? {} : '';
        setBuilderJsonStatus('JSON fields are checked as you type. The preview uses the sample data.', false);
      } else {
        try {
          const parsed = JSON.parse(raw);
          if (field === 'vars' && (!parsed || typeof parsed !== 'object' || Array.isArray(parsed))) throw new Error('Variables must be a JSON object.');
          draft[field] = field === 'vars' ? parsed : raw.trim();
          setBuilderJsonStatus('JSON fields are checked as you type. The preview uses the sample data.', false);
        } catch (err) {
          setBuilderJsonStatus(field === 'vars' ? 'Variables must be a JSON object.' : 'Sample data must be valid JSON.', true);
          return true;
        }
      }
    } else if (field === 'source' || field === 'body' || field === 'shortcuts') {
      draft[field] = target.value;
    } else if (target.type === 'checkbox') draft[field] = target.checked;
    else if (['width', 'minW', 'defaultH'].includes(field)) draft[field] = Number(target.value);
    else draft[field] = target.value;
    ui.builderDraft = normalizeBuilderTile(draft);
    updateBuilderPreview(ui);
    return true;
  }
  if (target.matches('[data-builder-block]')) {
    const draft = normalizeBuilderTile(ui.builderDraft || defaultBuilderTile());
    const block = draft.blocks.find((b) => b.id === target.dataset.builderBlock);
    if (!block) return false;
    const field = target.dataset.builderBlockField;
    recordBuilderUndo(ui, 'Edit block', `block:${block.id}:${field}`);
    const raw = target.value;
    if (field === 'value' || field === 'max') block[field] = Number(raw) || 0;
    else if (field === 'lines') block.lines = String(raw).split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
    else if (field === 'items') block.items = parseChecklistLines(raw);
    else if (field === 'links') block.links = parseLinkLines(raw);
    else block[field] = String(raw);
    ui.builderDraft = normalizeBuilderTile(draft);
    updateBuilderPreview(ui);
    return true;
  }
  if (target.matches('[data-builder-variant]')) {
    recordBuilderUndo(ui, 'Edit size variant');
    const draft = normalizeBuilderTile(ui.builderDraft || defaultBuilderTile());
    const size = target.dataset.builderVariant;
    if (!BUILDER_SIZES.includes(size) || !draft.variants[size]) return false;
    if (target.dataset.builderHide) {
      const id = target.dataset.builderHide;
      const hide = new Set(draft.variants[size].hide || []);
      if (target.checked) hide.delete(id);
      else hide.add(id);
      draft.variants[size].hide = Array.from(hide);
    } else if (target.dataset.builderVariantField === 'columns') {
      draft.variants[size].columns = Number(target.value) === 2 ? 2 : 1;
    } else if (['showShortcuts', 'showContent', 'clickable'].includes(target.dataset.builderVariantField)) {
      draft.variants[size][target.dataset.builderVariantField] = target.type === 'checkbox' ? target.checked : Boolean(target.value);
    }
    ui.builderDraft = normalizeBuilderTile(draft);
    updateBuilderPreview(ui);
    return true;
  }
  return false;
}

function applyBuilderInline(ui, target) {
  if (!target || !target.matches || !target.matches('[data-builder-inline]')) return false;
  const draft = normalizeBuilderTile(ui.builderDraft || defaultBuilderTile());
  const block = draft.blocks.find((b) => b.id === target.dataset.builderInline);
  if (!block) return false;
  const field = target.dataset.builderInlineField || '';
  const index = Number(target.dataset.builderInlineIndex);
  const raw = String(target.innerText || '').replace(/\u00a0/g, ' ').replace(/\r/g, '');
  recordBuilderUndo(ui, 'Edit block', `inline:${block.id}:${field}:${Number.isFinite(index) ? index : ''}`);
  if (field === 'heading') block.heading = raw.replace(/\n+/g, ' ').trim().slice(0, 80);
  else if (field === 'text') block.text = raw.slice(0, 2000);
  else if (field === 'lines') {
    const lines = (block.lines || []).slice();
    if (Number.isInteger(index) && index >= 0 && index < lines.length) {
      const value = raw.replace(/\n+/g, ' ').trim().slice(0, 240);
      if (value) lines[index] = value;
      else lines.splice(index, 1);
      block.lines = lines;
    }
  } else if (field === 'itemText') {
    if (block.items && block.items[index]) {
      const value = raw.replace(/\n+/g, ' ').trim().slice(0, 160);
      if (value) block.items[index].text = value;
      else block.items.splice(index, 1);
    }
  } else if (field === 'label') block.label = raw.replace(/\n+/g, ' ').trim().slice(0, 60);
  else if (field === 'value') block.value = raw.replace(/\n+/g, ' ').trim().slice(0, 40);
  else if (field === 'note') block.note = raw.replace(/\n+/g, ' ').trim().slice(0, 120);
  else return false;
  ui.builderDraft = normalizeBuilderTile(draft);
  const editorField = field === 'itemText' ? 'items' : field;
  const editor = typeof document !== 'undefined' ? document.querySelector(`#tile-builder-dialog [data-builder-block="${block.id}"][data-builder-block-field="${editorField}"]`) : null;
  if (editor) {
    if (field === 'itemText') editor.value = checklistToLines(block.items);
    else if (field === 'lines') editor.value = (block.lines || []).join('\n');
    else editor.value = block[field] || '';
  }
  return true;
}

function syncTemplateField(app, target) {
  if (!target || !target.matches || !target.matches('[data-tpl-field],[data-tpl-variant]')) return false;
  const form = target.closest ? target.closest('form[data-form="tile-template"]') : null;
  if (!form) return false;
  syncTemplateDraft(app.ui, form);
  return true;
}

export function handleInput(app, target) {
  const { state, ui, todayKey } = app;
  const id = target.id;
  if (readOnlyActive(app) && !isReadOnlyUiTarget(target)) return;
  if (applyBuilderField(ui, target)) return;
  if (applyBuilderInline(ui, target)) return;
  if (syncTemplateField(app, target)) return;

  if (target.matches('[data-day-field]')) {
    const plan = ensureDayPlan(state, selectedDayKey(ui, todayKey));
    const field = target.dataset.dayField;
    if (field === 'priority') {
      const i = Number(target.dataset.index);
      if (plan.priorities[i]) plan.priorities[i].text = target.value;
    } else if (['reminder', 'affirmation', 'tomorrow', 'notes'].includes(field)) {
      plan[field] = target.value;
    }
    app.save();
    markSaved();
    return;
  }
  if (target.matches('[data-day-block]')) {
    const plan = ensureDayPlan(state, selectedDayKey(ui, todayKey));
    const hour = target.dataset.dayBlock;
    if (hour) plan.blocks[hour] = target.value;
    app.save();
    markSaved();
    return;
  }
  if (target.matches('[data-week-field]')) {
    const plan = ensureWeekPlan(state, selectedWeekKey(ui, todayKey));
    const field = target.dataset.weekField;
    if (field === 'priority') {
      const i = Number(target.dataset.index);
      if (plan.priorities[i]) plan.priorities[i].text = target.value;
    } else if (['reminder', 'nextWeek', 'notes'].includes(field)) {
      plan[field] = target.value;
    }
    app.save();
    markSaved();
    return;
  }
  if (target.matches('[data-prod-field]')) {
    const prod = ensureProductivity(state);
    const field = target.dataset.prodField;
    if (field === 'priority') {
      prod.priorities[Number(target.dataset.index)] = target.value;
    } else if (['motivation', 'note'].includes(field)) {
      prod[field] = target.value;
    }
    app.save();
    markSaved();
    return;
  }
  if (target.matches('[data-wd-matrix-field]')) {
    state.workday = setMatrixField(state.workday, target.dataset.wdMatrixField, target.value, target.dataset.index);
    app.save();
    markSaved();
    return;
  }
  if (target.matches('[data-wd-slot]')) {
    state.workday = setScheduleSlot(state.workday, target.dataset.day, target.dataset.time, target.value);
    app.save();
    markSaved();
    return;
  }
  if (target.matches('[data-wd-meeting]')) {
    state.workday = updateMeeting(state.workday, target.dataset.wdMeeting, { [target.dataset.field]: target.value });
    app.save();
    markSaved();
    return;
  }
  if (target.matches('[data-wd-project]')) {
    const field = target.dataset.field;
    if (field && field !== 'status') {
      state.workday = updateProject(state.workday, target.dataset.wdProject, { [field]: target.value });
      app.save();
      markSaved();
    }
    return;
  }
  if (target.matches('[data-wd-breakdown]')) {
    state.workday = updateBreakdown(state.workday, target.dataset.wdBreakdown, { [target.dataset.field]: target.value });
    app.save();
    markSaved();
    return;
  }
  if (target.matches('[data-wd-deadline]')) {
    const field = target.dataset.field;
    if (field === 'title' || field === 'date') {
      state.workday = updateDeadline(state.workday, target.dataset.wdDeadline, { [field]: target.value });
      app.save();
      markSaved();
    }
    return;
  }
  if (target.matches('[data-wd-review-field]')) {
    state.workday = setReviewField(state.workday, target.dataset.week, target.dataset.wdReviewField, target.value, target.dataset.index);
    app.save();
    markSaved();
    return;
  }
  if (target.matches('[data-pp-month-notes]')) {
    state.plannerPages = setMonthNotes(state.plannerPages, target.dataset.month, target.value);
    app.save();
    markSaved();
    return;
  }
  if (target.matches('[data-pp-budget]')) {
    const patch = target.dataset.field === 'amount' ? { amount: target.value } : { label: target.value };
    state.plannerPages = updateBudgetRow(state.plannerPages, target.dataset.month, target.dataset.ppBudget, target.dataset.id, patch);
    app.save();
    markSaved();
    return;
  }
  if (target.matches('[data-pp-review-field]')) {
    state.plannerPages = setPlannerReviewField(state.plannerPages, target.dataset.month, target.dataset.ppReviewField, target.value);
    app.save();
    markSaved();
    return;
  }
  if (target.matches('[data-pp-quarter]')) {
    state.plannerPages = setQuarterField(state.plannerPages, target.dataset.year, target.dataset.ppQuarter, target.dataset.field, target.value, target.dataset.index);
    app.save();
    markSaved();
    return;
  }
  if (target.matches('[data-pp-year]')) {
    state.plannerPages = setYearField(state.plannerPages, target.dataset.ppYear, target.dataset.field, target.value, target.dataset.index);
    app.save();
    markSaved();
    return;
  }
  if (target.matches('[data-pp-custom-field]')) {
    state.plannerPages = setCustomField(state.plannerPages, target.dataset.ppPage || '', target.dataset.ppCustomField || '', target.value, target.dataset.index);
    app.save();
    markSaved();
    return;
  }
  if (target.matches('[data-pp-custom-cell]')) {
    state.plannerPages = setCustomTableCell(state.plannerPages, target.dataset.ppPage || '', target.dataset.row, target.dataset.col, target.value);
    app.save();
    markSaved();
    return;
  }
  if (target.matches('[data-pp-custom-check-text]')) {
    state.plannerPages = setCustomChecklistItem(state.plannerPages, target.dataset.ppPage || '', target.dataset.index, target.value);
    app.save();
    markSaved();
    return;
  }
  if (target.matches('[data-pp-custom-rating]')) {
    state.plannerPages = setCustomRating(state.plannerPages, target.dataset.ppPage || '', target.dataset.index, target.value);
    const row = target.closest ? target.closest('.pp-tpl-l10-row') : null;
    const out = row ? row.querySelector('.pp-tpl-l10-val') : null;
    if (out) out.textContent = target.value;
    app.save();
    markSaved();
    return;
  }
  if (target.matches('[data-pp-custom]')) {
    state.plannerPages = updateCustomPage(state.plannerPages, target.dataset.ppCustom, { [target.dataset.field]: target.value });
    app.save();
    markSaved();
    return;
  }
  if (target.matches('[data-ht-sleep]')) {
    const day = selectedTrackerDay(ui, todayKey);
    state.healthTrackers = setSleep(state.healthTrackers, day, { [target.dataset.htSleep]: target.value });
    app.save();
    markSaved();
    const s = sleepFor(state.healthTrackers, day);
    if (target.dataset.htSleep !== 'hours') {
      const hoursInput = document.querySelector('[data-ht-sleep="hours"]');
      if (hoursInput) hoursInput.value = s.hours ? String(s.hours) : '';
    }
    const sum = sleepSummary(state.healthTrackers, todayKey);
    setStatTile('Last night', `${s.hours ? esc(String(s.hours)) : '—'}${s.hours ? '<small>h</small>' : ''}`);
    setStatTile('7-night average', `${sum.avg7 ? esc(String(sum.avg7)) : '—'}${sum.avg7 ? '<small>h</small>' : ''}`);
    return;
  }
  if (target.matches('[data-ht-sleep-note]')) {
    const day = selectedTrackerDay(ui, todayKey);
    state.healthTrackers = setSleep(state.healthTrackers, day, { note: target.value });
    app.save();
    markSaved();
    return;
  }
  if (target.matches('[data-ht-water-target]')) {
    state.healthTrackers = setWaterTarget(state.healthTrackers, target.value);
    app.save();
    markSaved();
    const targetVal = waterTarget(state.healthTrackers);
    const day = selectedTrackerDay(ui, todayKey);
    const count = waterFor(state.healthTrackers, day);
    const dots = document.querySelector('.ht-water-dots');
    if (dots) dots.innerHTML = Array.from({ length: Math.min(targetVal, 16) }, (_, i) => `<i class="${i < count ? 'on' : ''}"></i>`).join('');
    const hint = document.querySelector('.ht-water-big .hint');
    if (hint) hint.textContent = `of ${targetVal} glasses`;
    setStatTile('Daily target', `${targetVal}<small>glasses</small>`);
    setStatTile('Days met this week', `${waterSummary(state.healthTrackers, todayKey).met7}<small>of 7</small>`);
    return;
  }
  if (target.matches('[data-ht-water-glass]')) {
    state.healthTrackers = setWaterGlass(state.healthTrackers, target.value);
    app.save();
    markSaved();
    const glass = waterGlass(state.healthTrackers);
    const day = selectedTrackerDay(ui, todayKey);
    const count = waterFor(state.healthTrackers, day);
    const litres = Math.round((count * glass) / 10) / 100;
    const goal = Math.round((waterTarget(state.healthTrackers) * glass) / 10) / 100;
    const litresEl = document.querySelector('.ht-water-litres');
    if (litresEl) litresEl.textContent = `${litres} of ${goal} L`;
    return;
  }
  if (target.matches('[data-ht-meal]')) {
    const day = selectedTrackerDay(ui, todayKey);
    state.healthTrackers = setMeal(state.healthTrackers, day, target.dataset.htMeal, target.value);
    app.save();
    markSaved();
    const d = mealsFor(state.healthTrackers, day);
    const n = MEAL_SLOT_IDS.filter((slot) => d[slot]).length;
    const cell = document.querySelector(`.ht-week .ht-day[data-key="${day}"]`);
    if (cell) {
      const val = cell.querySelector('.ht-day-val');
      if (val) val.textContent = `${n}/4`;
      cell.classList.toggle('full', n === 4);
      cell.classList.toggle('met', n === 4);
    }
    const sum = mealsSummary(state.healthTrackers, todayKey);
    setStatTile('Meals today', `${sum.today}<small>of 4</small>`);
    setStatTile('Meals this week', String(sum.week));
    setStatTile('Full days this week', `${sum.fullDays7}<small>of 7</small>`);
    setStatTile('Days tracked', `${sum.days7}<small>of 7</small>`);
    return;
  }
  if (target.matches('[data-ht-daily]')) {
    const day = selectedTrackerDay(ui, todayKey);
    const field = target.dataset.htDaily || '';
    state.healthTrackers = setDaily(state.healthTrackers, day, { [field]: target.value });
    app.save();
    markSaved();
    if (field === 'sorenessArea') return;
    const d = dailyFor(state.healthTrackers, day);
    const sum = dailySummary(state.healthTrackers, todayKey);
    const valHtml = (v, unit) => (v ? `${esc(String(v))}${unit ? `<small>${esc(unit)}</small>` : ''}` : '—');
    setStatTile('Steps today', valHtml(d.steps, 'steps'));
    setStatTile('Steps · 7-day average', sum.stepsAvg7 ? esc(String(Math.round(sum.stepsAvg7))) : '—');
    setStatTile('Heart rate', valHtml(d.heartRate, 'bpm'));
    setStatTile('Calories today', valHtml(d.calories, 'kcal'));
    setStatTile('Weight', sum.weight ? esc(String(sum.weight)) + '<small>kg</small>' : '—');
    setStatTile('Weight change', `${sum.weightChange > 0 ? '+' : ''}${sum.weightChange}<small>kg</small>`);
    setStatTile('Waist', sum.waist ? esc(String(sum.waist)) + '<small>cm</small>' : '—');
    setStatTile('Soreness today', valHtml(d.soreness, d.soreness ? 'of 5' : ''));
    return;
  }
  if (target.matches('[data-life-yg]')) {
    const year = target.dataset.year || '';
    state.lifestyle = setYearlyGoalField(state.lifestyle, year, target.dataset.lifeYg, target.value, target.dataset.area || '');
    app.save(); markSaved();
    const yg = yearlyGoalsFor(state.lifestyle, year);
    setStatTile('Word for the year', yg.word ? esc(yg.word) : '—');
    setStatTile('This year I want to feel', yg.feel ? esc(yg.feel) : '—');
    setStatTile('Areas set', `${GOAL_AREAS.filter((a) => yg.areas[a.id].trim()).length}<small>of 7</small>`);
    return;
  }
  if (target.matches('[data-life-yr]')) {
    const year = target.dataset.year || '';
    state.lifestyle = setYearlyReviewField(state.lifestyle, year, target.dataset.lifeYr, target.value, target.dataset.index);
    app.save(); markSaved();
    const yr = yearlyReviewFor(state.lifestyle, year);
    setStatTile('Top accomplishments', `${yr.accomplishments.filter((x) => x.trim()).length}<small>of 5</small>`);
    setStatTile('Reflection filled', `${REVIEW_FIELDS.filter((f) => yr[f].trim()).length}<small>of 6</small>`);
    setStatTile('Goals for next year', `${REVIEW_GOALS.filter((g) => yr.goals[g.id].trim()).length}<small>of 4</small>`);
    return;
  }
  if (target.matches('[data-life-yrg]')) {
    const year = target.dataset.year || '';
    state.lifestyle = setYearlyReviewGoal(state.lifestyle, year, target.dataset.lifeYrg, target.value);
    app.save(); markSaved();
    const yr = yearlyReviewFor(state.lifestyle, year);
    setStatTile('Goals for next year', `${REVIEW_GOALS.filter((g) => yr.goals[g.id].trim()).length}<small>of 4</small>`);
    return;
  }
  if (target.matches('[data-life-letter]')) {
    state.lifestyle = setLetterField(state.lifestyle, target.dataset.lifeLetter, target.value);
    app.save(); markSaved();
    const body = state.lifestyle.letter.body.trim();
    setStatTile('Words', String(body ? body.split(/\s+/).length : 0));
    return;
  }
  if (target.matches('[data-life-book]')) {
    const field = target.dataset.lifeBook;
    if (field === 'status') return;
    state.lifestyle = updateBook(state.lifestyle, target.dataset.id || '', { [field]: target.value });
    app.save(); markSaved(); return;
  }
  if (target.matches('[data-life-bill]')) {
    const field = target.dataset.lifeBill;
    state.lifestyle = updateBill(state.lifestyle, target.dataset.id || '', { [field]: target.value });
    app.save(); markSaved();
    const sum = billsSummary(state.lifestyle);
    setStatTile('Paid', `${sum.paidCount}<small>of ${(state.lifestyle.bills || []).length}</small>`);
    setStatTile('Left to pay', `£${sum.unpaid.toFixed(2)}`);
    setStatTile('Total', `£${sum.total.toFixed(2)}`);
    return;
  }
  if (target.matches('[data-life-goal-notes]')) {
    const life = ensureLife(state);
    const goal = life.goals.find((g) => g.id === target.dataset.lifeGoalNotes);
    if (!goal) return;
    goal.notes = target.value.slice(0, 500);
    app.save();
    markSaved();
    return;
  }
  if (target.matches('[data-health-journey]')) {
    const h = ensureHealth(state);
    const field = target.dataset.healthJourney;
    if (['monthlyGoal', 'wentWell', 'changeNext', 'win'].includes(field)) {
      h.journey[field] = target.value;
      app.save();
      markSaved();
    }
    return;
  }

  if (id === 'note-search') {
    ui.noteQuery = target.value;
    const box = document.getElementById('notes-map') || document.getElementById('note-list');
    if (box) {
      const html = box.id === 'notes-map' ? notesMapHtml(ctx(app)) : notesListHtml(ctx(app));
      box.innerHTML = html;
    }
    return;
  }
  if (id === 'video-search') {
    ui.videoQuery = target.value;
    const box = document.getElementById('video-results');
    if (box) box.innerHTML = videoGridHtml(ctx(app));
    return;
  }
  if (id === 'records-search') {
    ui.recordQuery = target.value;
    ui.recordSelected = [];
    ui.recordLastKey = '';
    ui.recordFilter = '';
    const box = document.getElementById('records-list');
    if (box) box.innerHTML = recordListHtml(ctx(app));
    return;
  }
  if (id === 'search-input') {
    ui.searchQuery = target.value;
    const box = document.getElementById('search-results');
    if (box) box.innerHTML = searchResultsHtml(ctx(app), target.value);
    return;
  }
  if (id === 'note-title') {
    const note = currentNote(state, ui);
    if (!note) return;
    note.title = target.value;
    note.updatedAt = new Date().toISOString();
    app.save();
    markSaved();
    return;
  }
  if (id === 'note-body') {
    const note = currentNote(state, ui);
    if (!note) return;
    note.body = target.innerHTML;
    note.updatedAt = new Date().toISOString();
    const count = document.getElementById('note-count');
    if (count) {
      const words = noteWordCount(note.body);
      count.textContent = `${words} ${words === 1 ? 'word' : 'words'} · ${noteCharCount(note.body)} characters`;
    }
    app.save();
    markSaved();
    return;
  }
  if (id === 'grade-assume') {
    ui.assumed = clamp(Number(target.value) || 0, 0, 100);
    const out = document.getElementById('assume-out');
    if (out) out.textContent = `${ui.assumed}%`;
    return;
  }
  if (target.matches('[data-room-doc-body]')) {
    if (roomGuard(app)) return;
    const room = activeRoom(state, ui);
    const doc = room && (room.docs || []).find((d) => d.id === target.dataset.roomDocBody);
    if (!doc) return;
    doc.body = target.value;
    doc.updatedAt = new Date().toISOString();
    app.save();
  }
}

export function handleDrop(app, taskId, stage) {
  const { state, todayKey } = app;
  const meta = KANBAN_STAGES.find((s) => s.id === stage);
  if (!meta) return;
  const task = (state.tasks || []).find((t) => t.id === taskId);
  if (!task) return;
  if (taskStage(task, todayKey) === stage) return;
  setTaskStage(task, stage);
  if (stage === 'done') addHistory(state, 'task', `Completed task · ${task.title}`);
  app.toast(`Moved to ${meta.label} · ${task.title}`);
  app.save();
  app.render();
}

export function handleCmd(app, btn) {
  const toolbar = btn.closest('.note-toolbar');
  const body = toolbar ? toolbar.parentElement.querySelector('.note-body') : document.getElementById('note-body');
  if (!body) return;
  const cmd = btn.dataset.cmd;
  const value = btn.dataset.value || '';
  body.focus();
  const inserts = {
    insertTable: '<table class="note-table"><thead><tr><th>Column 1</th><th>Column 2</th><th>Column 3</th></tr></thead><tbody><tr><td>…</td><td>…</td><td>…</td></tr><tr><td>…</td><td>…</td><td>…</td></tr><tr><td>…</td><td>…</td><td>…</td></tr></tbody></table><p><br></p>',
    insertChecklist: '<ul class="note-checklist"><li>☐ </li><li>☐ </li><li>☐ </li></ul><p><br></p>',
    insertDivider: '<hr><p><br></p>',
  };
  try {
    if (inserts[cmd]) document.execCommand('insertHTML', false, inserts[cmd]);
    else if (cmd === 'formatBlock' && value) document.execCommand('formatBlock', false, `<${value}>`);
    else document.execCommand(cmd, false, value || null);
  } catch (err) {
    // execCommand is best effort; the note stays as it was.
  }
  if (body.id !== 'note-body') return;
  const note = currentNote(app.state, app.ui);
  if (note) {
    note.body = body.innerHTML;
    note.updatedAt = new Date().toISOString();
    const count = document.getElementById('note-count');
    if (count) {
      const words = noteWordCount(note.body);
      count.textContent = `${words} ${words === 1 ? 'word' : 'words'} · ${noteCharCount(note.body)} characters`;
    }
    app.save();
    markSaved();
  }
}

/* ----------------------------------------------------------------- changes */

export async function handleChange(app, target, evt = null) {
  const { state, ui, todayKey } = app;
  const id = target.id;
  if (readOnlyActive(app) && !isReadOnlyUiTarget(target)) {
    blockReadOnly(app);
    return;
  }
  if (applyBuilderField(ui, target)) {
    if (target.matches && target.matches('[data-builder-field="templateId"],[data-builder-field="contentMode"]')) app.renderTileBuilder();
    return;
  }
  if (target.matches && target.matches('[data-change="front-match"]')) {
    app.setFrontMatch(Boolean(target.checked));
    return;
  }
  if (syncTemplateField(app, target)) return;
  if (await handleTemplateShareChange(app, target)) return;
  if (target.matches('[data-owner-view]')) {
    const owner = String(target.value || 'all');
    const labels = ownerLabelList(state.pageOwners).map((o) => o.label);
    ui.ownerView = owner === 'all' || labels.includes(owner) ? owner : 'all';
    app.render();
    return;
  }
  if (target.matches('[data-actor-select]')) {
    const wanted = String(target.value || SELF);
    const next = actorChoices(state).includes(wanted) ? wanted : SELF;
    ui.actor = next;
    ui.guestView = next === GUEST;
    app.render();
    app.toast(next === GUEST ? 'Guest view on · read-only' : `Viewing as ${next === SELF ? 'Me' : next}`);
    return;
  }
  if (target.matches('[data-page-access]')) {
    state.pageAccess = setPageAccess(state.pageAccess, target.dataset.pageAccess || '', target.value);
    app.save();
    app.render();
    app.toast('Guest access saved');
    return;
  }
  if (target.matches('[data-room-role]')) {
    if (roomGuard(app, true)) { app.render(); return; }
    const room = activeRoom(state, ui);
    if (!room) return;
    const next = setRoomMemberRole(room, target.dataset.member || '', target.value);
    replaceRoom(state, next);
    app.save();
    app.render();
    app.toast('Room role updated');
    return;
  }
  if (target.matches('[data-needed-layout]')) {
    ui.neededLayout = normalizeNeededPrintLayout(target.value);
    saveNeededState(ui);
    app.render();
    return;
  }
  if (target.matches('[data-record-select]')) {
    const existing = stateRecords(state, todayKey);
    const shownList = filterRecords(existing, recordsFilter(ui));
    const shown = new Set(shownList.map((r) => r.key));
    const keys = new Set(normalizeRecordSelection(ui.recordSelected, existing).filter((key) => shown.has(key)));
    const key = target.dataset.key || '';
    const shift = Boolean(evt && evt.shiftKey);
    if (shift && ui.recordLastKey && shown.has(key) && shown.has(ui.recordLastKey)) {
      for (const rangeKey of recordRangeKeys(shownList, ui.recordLastKey, key)) {
        if (target.checked) keys.add(rangeKey);
        else keys.delete(rangeKey);
      }
    } else if (target.checked && shown.has(key)) {
      keys.add(key);
    } else {
      keys.delete(key);
    }
    ui.recordLastKey = key;
    ui.recordSelected = Array.from(keys);
    app.render();
    return;
  }
  if (target.matches('[data-records-select-all]')) {
    const existing = stateRecords(state, todayKey);
    const shown = filterRecords(existing, recordsFilter(ui));
    const keys = new Set(normalizeRecordSelection(ui.recordSelected, existing).filter((key) => shown.some((r) => r.key === key)));
    for (const r of shown) {
      if (target.checked) keys.add(r.key);
      else keys.delete(r.key);
    }
    ui.recordSelected = Array.from(keys);
    ui.recordLastKey = '';
    app.render();
    return;
  }
  if (target.matches('[data-page-owner]')) {
    state.pageOwners = setPageOwner(state.pageOwners, target.dataset.pageOwner || '', target.value);
    app.save();
    app.render();
    return;
  }
  if (target.matches('[data-pp-custom-select]')) {
    const key = target.dataset.ppCustomSelect || '';
    if (key === 'template' || key === 'paper' || key === 'border' || key === 'accent') {
      state.plannerPages = updateCustomPage(state.plannerPages, target.dataset.ppPage || '', { [key]: target.value });
      app.save();
      app.render();
    }
    return;
  }
  if (target.matches('[data-wd-matrix-move]')) {
    state.workday = moveMatrixItem(state.workday, target.dataset.from || '', target.dataset.id || '', target.value);
    app.save();
    app.render();
    return;
  }
  if (target.matches('[data-wd-deadline][data-field="priority"]')) {
    state.workday = updateDeadline(state.workday, target.dataset.wdDeadline || '', { priority: target.value });
    app.save();
    app.render();
    return;
  }
  if (target.matches('[data-wd-project][data-field="status"]')) {
    state.workday = updateProject(state.workday, target.dataset.wdProject || '', { status: target.value });
    app.save();
    app.render();
    return;
  }
  if (id === 'tile-template-sample-file') {
    const file = target.files && target.files[0];
    target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      JSON.parse(text);
      const form = target.closest ? target.closest('form[data-form="tile-template"]') : null;
      if (!form) return;
      const area = form.elements ? form.elements['sample'] : null;
      if (!area) return;
      area.value = text.trim().slice(0, 20000);
      syncTemplateDraft(ui, form);
      app.toast('Sample data loaded');
    } catch (err) {
      app.toast('Pick a .json file with valid JSON.');
    }
    return;
  }

  if (target.matches('[data-stat-label]')) {
    const tileId = target.dataset.statLabel;
    ui.statLinks = setStatLabel(ui.statLinks, tileId, target.value);
    const tile = normalizeStatLinks(ui.statLinks).find((item) => item.id === tileId);
    if (tile) target.value = tile.label;
    app.saveStats();
    app.render();
    return;
  }
  if (target.matches('[data-stat-target]')) {
    const tileId = target.dataset.statTarget;
    ui.statLinks = setStatTarget(ui.statLinks, tileId, target.value);
    app.saveStats();
    app.render();
    app.toast(`Tile connected to ${statTargetLabel(target.value)}`);
    return;
  }
  if (target.matches('[data-email-count]')) {
    ui.dashLayout = setDashEmailCount(ui.dashLayout, target.value);
    app.saveDash();
    app.render();
    return;
  }
  if (target.matches('[data-tile-template-select]')) {
    const widgetId = target.dataset.widget || '';
    const templateId = target.value || '';
    assignTileTemplate(widgetId, templateId === widgetId ? '' : templateId);
    app.render();
    app.toast(templateId === widgetId ? 'Tile uses its default template' : 'Tile template changed');
    return;
  }
  if (target.matches('[data-clock-style],[data-clock-font],[data-clock-time],[data-clock-date],[data-clock-seconds]')) {
    const patch = {};
    if (target.matches('[data-clock-style]')) patch.style = target.value;
    if (target.matches('[data-clock-font]')) patch.font = target.value;
    if (target.matches('[data-clock-time]')) patch.time = target.value;
    if (target.matches('[data-clock-date]')) patch.date = target.value;
    if (target.matches('[data-clock-seconds]')) patch.seconds = target.checked;
    ui.dashLayout = setDashClock(ui.dashLayout, patch);
    app.saveDash();
    app.render();
    return;
  }
  if (target.matches('[data-weather-mode]')) {
    ui.dashLayout = setDashWeatherMode(ui.dashLayout, target.value);
    app.saveDash();
    app.render();
    return;
  }
  if (id === 'task-subject-filter') {
    ui.taskSubject = target.value || 'all';
    app.render();
    return;
  }
  if (id === 'note-subject') {
    const note = currentNote(state, ui);
    if (!note) return;
    note.subject = target.value;
    note.updatedAt = new Date().toISOString();
    app.save();
    app.render();
    return;
  }
  if (target.matches('[data-pp-budget]')) {
    // Refresh the budget totals on blur or spinner change.
    app.render();
    return;
  }
  if (target.matches('[data-ht-water-target]')) {
    // Keep the field in line with the saved target when the edit is not valid.
    target.value = String(waterTarget(state.healthTrackers));
    return;
  }
  if (target.matches('[data-ht-water-glass]')) {
    // Save valid sizes, then refresh the page so litres and hints agree.
    state.healthTrackers = setWaterGlass(state.healthTrackers, target.value);
    app.save();
    if (document.querySelector('[data-ht-water-glass]')) app.render();
    return;
  }
  if (target.matches('[data-life-book="status"]')) {
    state.lifestyle = updateBook(state.lifestyle, target.dataset.id || '', { status: target.value });
    app.save();
    app.render();
    return;
  }
  if (target.matches('[data-life-letter="openOn"]')) {
    state.lifestyle = setLetterField(state.lifestyle, 'openOn', target.value);
    app.save();
    app.render();
    return;
  }
  if (target.matches('[data-life-bill]')) {
    const bill = (state.lifestyle.bills || []).find((b) => b.id === target.dataset.id);
    if (bill) target.value = target.dataset.lifeBill === 'amount' ? String(bill.amount) : target.dataset.lifeBill === 'dueDay' ? String(bill.dueDay) : bill.name;
    return;
  }
  if (id === 'note-paper') {
    const note = currentNote(state, ui);
    if (!note) return;
    note.paper = ['line', 'grid', 'table', 'graph'].includes(target.value) ? target.value : '';
    note.updatedAt = new Date().toISOString();
    app.save();
    app.render();
    return;
  }
  if (id === 'deck-import') {
    const file = target.files && target.files[0];
    target.value = '';
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      const rawCards = Array.isArray(data && data.cards) ? data.cards : [];
      const cards = rawCards.map((c) => ({
        id: uid('c'),
        front: String((c && c.front) || '').trim(),
        back: String((c && c.back) || '').trim(),
        tags: Array.isArray(c && c.tags) ? c.tags.map(String).filter(Boolean).slice(0, 6) : [],
        ease: Number(c && c.ease) > 1 ? Number(c.ease) : 2.5,
        interval: Math.max(0, Number(c && c.interval) || 0),
        reps: Math.max(0, Number(c && c.reps) || 0),
        lapses: Math.max(0, Number(c && c.lapses) || 0),
        last: c && typeof c.last === 'string' ? c.last : null,
        due: c && typeof c.due === 'string' && c.due ? c.due : todayKey,
      })).filter((c) => c.front && c.back);
      if (!cards.length) throw new Error('No cards in file');
      const subjectOk = (state.subjects || []).some((s) => s.id === data.subject);
      const deck = {
        id: uid('deck'),
        name: String((data && data.name) || 'Imported deck').trim().slice(0, 80) || 'Imported deck',
        subject: subjectOk ? data.subject : defaultSubject(state),
        tags: Array.isArray(data && data.tags) ? data.tags.map(String).filter(Boolean).slice(0, 6) : [],
        createdAt: new Date().toISOString(),
        cards,
      };
      state.decks = state.decks || [];
      state.decks.push(deck);
      addHistory(state, 'capture', `Imported deck · ${deck.name}`);
      app.toast(`Imported ${cards.length} ${cards.length === 1 ? 'card' : 'cards'} · ${deck.name}`);
      app.save();
      app.render();
    } catch (err) {
      app.toast('Import failed. Pick a JSON file exported from a deck.');
    }
    return;
  }
  if (id === 'timer-subject') {
    app.setTimerSubject(target.value);
    return;
  }
  if (target.matches('[data-timer-setting]')) {
    app.setTimerSetting(target.dataset.timerSetting, target.value);
    return;
  }
  if (id === 'grade-assume') {
    app.render();
    return;
  }
  if (target.matches('[data-assess-mark]')) {
    const mod = (state.modules || []).find((m) => m.id === target.dataset.module);
    const a = mod && (mod.assessments || []).find((x) => x.id === target.dataset.assessMark);
    if (!mod || !a) return;
    const raw = target.value.trim();
    const mark = raw === '' || !Number.isFinite(Number(raw)) ? null : clamp(Number(raw), 0, 100);
    a.mark = mark;
    if (mark !== null) addHistory(state, 'grade', `Saved mark · ${a.name} (${mod.name}) ${mark}%`);
    app.save();
    app.render();
    return;
  }
  if (target.matches('[data-health-checkin]')) {
    if (target.dataset.healthCheckin === 'sleep') {
      const check = todayCheckin(state, todayKey);
      const raw = target.value.trim();
      check.sleep = raw === '' || !Number.isFinite(Number(raw)) ? '' : clamp(Number(raw), 0, 24);
      app.save();
      app.render();
    }
    return;
  }
  if (target.matches('[data-health-measure]')) {
    const h = ensureHealth(state);
    const [rowId, metric] = String(target.dataset.healthMeasure || '').split(':');
    const row = h.measurements.find((m) => m.id === rowId);
    if (!row || !metric) return;
    row[metric] = target.value.trim().slice(0, 12);
    app.save();
    return;
  }
  if (target.matches('[data-health-workout]')) {
    const h = ensureHealth(state);
    const w = h.workouts.find((x) => x.id === target.dataset.healthWorkout);
    if (!w) return;
    w.plan = target.value.trim().slice(0, 80);
    app.save();
    return;
  }
  if (id === 'spreadsheet-import') {
    const file = target.files && target.files[0];
    target.value = '';
    if (!file) return;
    try {
      app.toast('Reading the spreadsheet…');
      const sheets = await readXlsxSheets(await file.arrayBuffer());
      const summary = importSpreadsheet(state, sheets, file.name || 'spreadsheet.xlsx', todayKey);
      ui.sheetImport = { ...summary, fileName: file.name || 'spreadsheet.xlsx', at: new Date().toISOString() };
      addHistory(state, 'capture', `Imported spreadsheet ${file.name || ''}`.trim());
      app.save();
      app.render();
      if (summary.kind === 'task-tracker' && !summary.tasks) app.toast('Task Tracker read, but no task text was found.');
      else if (summary.kind === 'generic') app.toast('Spreadsheet saved as a note');
      else app.toast(`${summary.kindLabel} imported`);
    } catch (err) {
      app.toast(err && err.message ? err.message : 'The spreadsheet could not be read.');
    }
    return;
  }
  if (id === 'backup-import') {
    const file = target.files && target.files[0];
    target.value = '';
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!data || typeof data !== 'object' || !Array.isArray(data.tasks) || !Array.isArray(data.subjects) || !Array.isArray(data.decks)) {
        throw new Error('Not a planner backup');
      }
      const summary = backupSummary(data);
      const next = normalizeState(data);
      for (const key of Object.keys(state)) delete state[key];
      Object.assign(state, next);
      if (data.settings && data.settings.tileTemplates) saveTileTemplateStore(data.settings.tileTemplates);
      else resetTileTemplates();
      // Load custom tile definitions before the layout so custom tile widgets
      // in the saved layout are recognized on a fresh browser.
      if (data.settings && data.settings.tileBuilder) saveBuilderStore(data.settings.tileBuilder);
      else resetBuilderStore();
      if (data.settings && data.settings.revisions) saveRevisionStore(data.settings.revisions);
      else resetRevisions();
      if (data.settings && data.settings.profiles) saveProfiles(data.settings.profiles);
      else saveProfiles(defaultProfiles());
      if (data.settings && data.settings.plannerTemplates) saveUserTemplates(data.settings.plannerTemplates);
      else saveUserTemplates([]);
      if (data.settings && data.settings.statLinks) ui.statLinks = normalizeStatLinks(data.settings.statLinks);
      else ui.statLinks = defaultStatLinks();
      saveStatLinks(ui.statLinks);
      const savedDash = data.settings && data.settings.dashLayout;
      if (savedDash && Array.isArray(savedDash.pages)) {
        const layout = normalizeDashLayout(savedDash);
        ui.dashLayout = layout;
        ui.dashCalMode = layout.calMode;
        ui.dashSlide = 0;
        app.saveDash();
      }
      ui.itemId = null;
      ui.tlNotice = '';
      ui.backupSummary = { ...summary, fileName: file.name || 'backup.json', at: new Date().toISOString() };
      addHistory(state, 'capture', 'Restored planner from a backup');
      app.save();
      app.toast('Backup restored');
      app.render();
    } catch (err) {
      app.toast('Import failed. Pick a JSON backup from this planner.');
    }
    return;
  }
  if (id === 'board-subject') {
    ui.boardSubject = target.value || 'all';
    app.render();
    return;
  }
  if (target.matches('[data-health-fast]')) {
    const h = ensureHealth(state);
    const field = target.dataset.healthFast;
    if (field === 'goal') {
      const n = Number(target.value);
      h.fasting.goal = Number.isFinite(n) ? clamp(Math.round(n), 8, 24) : 16;
    } else if (field === 'start' || field === 'end') {
      h.fasting[field] = target.value || '';
    } else {
      return;
    }
    app.save();
    app.render();
    return;
  }
  if (target.matches('[data-health-period]')) {
    const h = ensureHealth(state);
    const field = target.dataset.healthPeriod;
    if (field === 'lastStart') {
      h.period.lastStart = /^\d{4}-\d{2}-\d{2}$/.test(target.value) ? target.value : '';
    } else if (field === 'cycleLength') {
      const n = Number(target.value);
      h.period.cycleLength = Number.isFinite(n) ? String(clamp(Math.round(n), 15, 60)) : '28';
    } else if (field === 'notes') {
      h.period.notes = target.value.slice(0, 400);
    } else {
      return;
    }
    app.save();
    app.render();
    return;
  }
  if (target.matches('[data-life-field]')) {
    const life = ensureLife(state);
    if (target.dataset.lifeField === 'income') {
      const n = Number(target.value);
      life.finance.income = Number.isFinite(n) ? clamp(Math.round(n * 100) / 100, 0, 100000) : 0;
      app.save();
      app.render();
    }
  }
}
