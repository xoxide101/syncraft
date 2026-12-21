// Pure-logic tests for the day planner mockup. Run with `npm test`
// (node --test) inside mockups/student-planner.

import test from 'node:test';
import assert from 'node:assert/strict';
import { deflateRawSync } from 'node:zlib';

import {
  pad2, esc, clamp, dateKey, parseKey, addDays, addMonths, dayDiff, startOfWeek, weekDates, monthGrid,
  formatDayLong, formatDayMonth, monthName, relativeDue, timeAgo, greetingFor,
  reviewCard, dueCards, nextIntervalLabel, GRADE_QUALITY,
  moduleStats, letterGrade, overallAverage,
  openTasks, tasksDueOn, sortTasks, nextOpenTasks, completionRate,
  minutesOn, minutesInRange, studyStreak, bestStreak, minutesBySubject, goalValue, GOAL_METRICS,
  initials, colorForName, monthWeeks, dayHours, blankDayPlan, blankWeekPlan,
  taskStage, KANBAN_STAGES, decisionQuadrant, projectProgress, phaseStatus,
  goalProgressPct, lifeGoalCompleted, nextStepStatus, habitStreak, habitConsistency,
  noteTitleFromIdea, ideaWhen,
} from '../js/logic.js';
import { makeSeed } from '../js/seed.js';
import { normalizeIdeas, pruneIdeaLinks, ideaFacts, ideaFactsHtml, ideaBlockHtml, syncIdeaBlock, removeIdeaBlock, openChecklistItem, ideaChecklistReadHtml, ideaCarryState, touchIdea, ideaCalendarDay, taskForIdea, ideasForTask, setIdeaTask, notePreview } from '../js/ideas.js';
import {
  normalizeLibrary, cardChecklist, cardTypeLabel, cardFormLabel, librarySummary, libraryStructure, libraryCards, libraryLadder, LIB_LADDER,
  cardCheckItems, libraryTodoItems, libraryLooseNotes, libraryChecklists, toggleLibraryCheck, addLibraryInboxCard,
  cleanDue, libraryFolderBoards, promoteInboxCard, convertCardToChecklist,
} from '../js/library.js';
import {
  DASH_KEY, DASH_VERSION, DASH_WIDGETS, LAUNCH_WIDGETS, DASH_PRIORITY, defaultDashLayout, normalizeDashLayout, widgetDef, placedWidgets, missingWidgets,
  setSlideCount, moveWidget, shiftWidget, removeWidget, addWidget, loadDashLayout, saveDashLayout, pagerTarget,
  resizeWidget, widgetSize, widthLabel, heightLabel, WIDTH_STEPS, HEIGHT_MIN, HEIGHT_MAX, DASH_CAL_MODES, setDashCalMode,
  DASH_EMAIL_COUNTS, setDashEmailCount, DASH_WEATHER_MODES, setDashClock, setDashWeatherMode, CLOCK_WEATHER_DEFAULTS,
  setWidgetSize, setWidgetColumn, packGrid, placeWidget, setDashWeatherPlace, setDashWeatherUnit, WIDGET_MIN_W, WIDGET_MAX_W, TILE_MIN_H,
  DASH_COLUMNS, widgetMinW, tidyScreenSizes, screenEmptyRatio, HEIGHT_STEP_PX, DASH_STACKS, addStack, availableStacks, focusDashLayout,
  sortPageByPriority, saveTidySnapshot, restoreTidySnapshot, hasTidySnapshot, tileAutoScrollStep,
} from '../js/dashboard.js';
import {
  NEEDED_DEFAULT, normalizeNeeded, neededSummary, addNeededCategory, removeNeededCategory, addNeededItem,
  toggleNeededItem, removeNeededItem, clearDoneNeeded, neededText, neededPrintHtml, neededForView, NEEDED_KINDS, neededKindLabel,
  updateNeededItem, renameNeededCategory, moveNeededCategory, moveNeededItem, moveNeededItemToCategory, filterNeededByKind, neededFlatItems,
  NEEDED_UI_KEY, normalizeNeededUi, loadNeededUi, saveNeededUi,
  NEEDED_VIEWS_KEY, normalizeNeededViews, loadNeededViews, saveNeededViews, filterNeededByCategories,
  upsertNeededView, removeNeededView,
  NEEDED_PRINT_LAYOUTS, NEEDED_PRINT_LAYOUT_LABELS, normalizeNeededPrintLayout, parseNeededBulk, bulkAddNeededItems,
} from '../js/needed.js';
import {
  defaultWorkday, normalizeWorkday, addMatrixItem, toggleMatrixItem, moveMatrixItem, removeMatrixItem, setMatrixField,
  setScheduleSlot, clearScheduleDay, addMeeting, updateMeeting, removeMeeting, addMeetingAction, toggleMeetingAction, removeMeetingAction,
  addProject, updateProject, removeProject, addProjectTask, toggleProjectTask, removeProjectTask, addProjectMilestone, toggleProjectMilestone, removeProjectMilestone,
  addBreakdown, updateBreakdown, removeBreakdown, addBreakdownStep, toggleBreakdownStep, removeBreakdownStep,
  addDeadline, updateDeadline, toggleDeadline, removeDeadline, setReviewField, reviewFor, workdaySummary,
  MATRIX_QUADRANTS, SLOT_TIMES, PROJECT_STATUSES,
} from '../js/workday.js';
import {
  defaultPlannerPages, normalizePlannerPages, addMonthTodo, toggleMonthTodo, removeMonthTodo, setMonthNotes,
  addBudgetRow, updateBudgetRow, removeBudgetRow, budgetTotals, reviewFor as plannerReviewFor, setReviewField as setPlannerReviewField,
  setReviewRating, quarterFor, setQuarterField, yearFor, setYearField, addCustomPage, updateCustomPage, removeCustomPage,
  validMonth, shiftMonth, plannerPagesSummary, NOTE_PAPERS, PAGE_SECTIONS,
  CUSTOM_TEMPLATES, customTemplate, setCustomField, setCustomTableCell, setCustomChecklistItem,
  toggleCustomChecklistItem, toggleCustomChallengeDay, setCustomRating, LEVEL10_AREAS, WEEK_DAYS,
  TABLE_ROWS, TABLE_COLS, CHECKLIST_COUNT, CHALLENGE_DAYS, PHOTO_COUNT,
} from '../js/planner-pages.js';
import { BORDER_STYLES, ACCENTS, accentColor, edgeSvg, cornerSvg, borderHtml } from '../js/ornaments.js';
import { NOTE_TEMPLATES, NOTE_TEMPLATE_IDS, noteTemplate, noteFromTemplate, notePlainText, noteWordCount, noteCharCount, sortNotes } from '../js/note-templates.js';
import {
  defaultHealthTrackers, normalizeHealthTrackers, validDay, sleepHoursFrom, sleepFor, setSleep, sleepSummary, sleepScore, sleepInsights, sleepStreak,
  waterFor, waterTarget, waterGlass, setWaterGlass, waterLitresFor, waterGoalLitres, setWater, stepWater, setWaterTarget, waterSummary, moodFor, setMood, moodSummary,
  mealsFor, setMeal, mealsSummary, healthTrackersSummary, healthTrends, sleepMoodTrend, waterStreaks, sleepDebt, moodByWeekday, hydrationTrend, mealTrend, TRACKER_TABS, SLEEP_QUALITIES, MOOD_PARTS, MOOD_LABELS, MEAL_SLOTS,
  setDaily, dailyFor, dailySummary, stepsTrend, weightTrend, SORENESS_LABELS, STEPS_GOAL_DEFAULT, CALORIES_GOAL_DEFAULT,
} from '../js/health-trackers.js';
import { viewHealthTrackers } from '../js/views-health-trackers.js';
import { defaultGym, normalizeGym, gymSummary, gymWeekRows, gymSessionsFor, addGymSession, updateGymSession, deleteGymSession, setGymGoal, gymPrintHtml, GYM_TYPE_IDS, GYM_INTENSITY_IDS, GYM_WEEKDAY_IDS, GYM_REST, GYM_TEMPLATE_LIMIT, gymRoutineWeek, addGymTemplate, deleteGymTemplate, setGymRoutineDay, parseGymExercises, gymExerciseHistory, gymPersonalBests, gymVolumeTrend } from '../js/gym.js';
import { viewGym } from '../js/views-gym.js';
import { JOURNAL_MOODS, JOURNAL_MOOD_IDS, journalMoodLabel, validJournalDay, journalEntriesFor, journalDaysWithEntries, journalStreak, upsertJournalEntry, removeJournalEntry, journalDayData, journalPrintHtml, JOURNAL_TEMPLATES, JOURNAL_TEMPLATE_IDS, journalTemplate, journalRange, journalPrintRangeHtml, journalMoodTrend, JOURNAL_RANGE_MAX_DAYS } from '../js/journal.js';
import { DEFAULT_REMINDERS, normalizeReminders, setReminder, toggleReminderDay, reminderStatus, dueReminders, weeklySummary, weeklySummaryHtml } from '../js/reminders.js';
import { viewJournal } from '../js/views-journal.js';
import {
  defaultLifestyle, normalizeLifestyle, validYearKey, yearlyGoalsFor, setYearlyGoalField, yearlyReviewFor,
  setYearlyReviewField, setYearlyReviewGoal, letterFor, setLetterField, daysUntil, addBook, updateBook, removeBook,
  booksSummary, addBucketItem, toggleBucketItem, removeBucketItem, bucketSummary, addDate, removeDate, nextOccurrence,
  daysUntilDate, upcomingDates, addSelfcareItem, removeSelfcareItem, toggleSelfcare, selfcareSummary, addCleaningTask,
  toggleCleaningTask, removeCleaningTask, resetCleaning, cleaningSummary, addGroceryItem, toggleGroceryItem, removeGroceryItem,
  clearDoneGrocery, grocerySummary, addBill, updateBill, toggleBill, removeBill, billsSummary, GOAL_AREAS, REVIEW_GOALS,
  BOOK_STATUSES, BUCKET_CATS, CLEAN_AREAS, CLEAN_FREQS, LIFE_TABS,
} from '../js/lifestyle.js';
import { PROFILES_KEY, PROFILE_IDS, defaultProfiles, normalizeProfiles, loadProfiles, saveProfile, saveProfiles } from '../js/profiles.js';
import { searchEverything, searchResultsHtml, recordEditDialogHtml, itemDialogHtml, VIEW_META, NAV_GROUPS, normalizeNavGroup, navGroupOf, sidebarHtml, topbarHtml, themeDialogHtml, activeFrontEnd, frontEndBarHtml, dayViewToggleHtml } from '../js/views-core.js';
import { viewToday, viewLibrary, viewCalendar, viewDaily } from '../js/views-plan.js';
import { viewMinimap, phoneTilesHtml, phoneTileDialogHtml } from '../js/views-launcher.js';
import {
  FRONT_ENDS, FRONT_STYLES, FRONT_IDS, FRONT_ENDS_KEY, frontEndDef, normalizeFrontEnd, normalizeFrontStyle, frontStyleDef, frontEndNext,
  frontEndForView, defaultFrontEndState, normalizeFrontEndState, loadFrontEnds, saveFrontEnds, frontEndTheme, frontEndStyle,
  setFrontEndTheme, setFrontEndStyle, setFrontEndMatch, applyFrontEndLook,
} from '../js/front-ends.js';
import { objectDialogHtml } from '../js/views-object.js';
import { WIDGET_REGISTRY, registryWidget, REGISTRY_LAUNCH_IDS, REGISTRY_PRIORITY_IDS, widgetPage } from '../js/widget-registry.js';
import { miniMapModel, miniTileStyle, miniScreenRatio, miniTileRows } from '../js/mini-map.js';
import { PLANNER_TEMPLATE_IDS, USER_TEMPLATES_KEY, USER_TEMPLATE_LIMIT, defaultPlannerTemplates, plannerTemplate, loadUserTemplates, saveUserTemplates, saveUserTemplate, deleteUserTemplate, allPlannerTemplates, normalizeUserTemplates, renameUserTemplate, overwriteUserTemplate, templateShareLink, templateShareFile, decodeTemplateShare, importSharedTemplate } from '../js/planner-templates.js';
import { START_ON_MINIMAP_KEY, PHONE_MAX_WIDTH, loadStartOnMinimap, saveStartOnMinimap, startViewFor } from '../js/start-pref.js';
import {
  PHONE_TILES_KEY, PHONE_TILE_VERSION, PHONE_TILE_GRID, PHONE_TILE_TONES, PHONE_TILE_SLOTS, PHONE_TILE_COMPONENTS,
  defaultPhoneTileConfig, normalizePhoneTileConfig, loadPhoneTileConfig, savePhoneTileConfig, resetPhoneTileConfig,
  phoneTileComponent, phoneTileToneColor, phoneTilesFromLayout, phoneTilesConfigJson, PHONE_TILE_HOLD_MS, phoneTileNeighbor,
} from '../js/phone-tiles.js';
import { PAGE_REGISTRY, PAGE_GROUP_DEFS, PAGE_GROUP_ITEMS, pageEntry, pageGroupLabel, pageNavGroup } from '../js/page-registry.js';
import { RECORD_TYPES, RECORD_TYPE_LABELS, RECORD_EDIT_FIELDS, makeRecord, taskRecord, noteRecord, eventRecord, trackerRecords, gymRecord, stateRecords, summarizeRecords, filterRecords, updateRecord, recordsOn, findRecord, bookRecord, bucketRecord, billRecord, groceryRecord, projectRecord, meetingRecord, habitRecords, subjectRecord, bulkDoneEligible, normalizeRecordSelection, bulkSetRecordsDone, deleteRecord, bulkDeleteRecords, RECORD_FILTERS_KEY, RECORD_FILTER_LIMIT, normalizeRecordFilters, loadRecordFilters, saveRecordFilters, upsertRecordFilter, removeRecordFilter, recordRangeKeys } from '../js/record-model.js';
import {
  SELF, GUEST, GUEST_ACCESS, GUEST_ACCESS_LABELS, ROOM_ROLES, ROOM_ROLE_LABELS, youLabels, currentActor, isGuest, actorChoices, actorLabel,
  normalizePageAccess, setPageAccess, pageGuestAccess, canViewPage, canEditPage, pageAccessInfo, readOnlyMessage, isReadOnlyAllowedAct, isReadOnlyUiTarget,
  normalizeRooms, actorRoomName, roomRole, canEditRoom, canManageRoom, roomRoleLabel, addRoomMember, setRoomMemberRole, removeRoomMember,
} from '../js/permissions.js';
import { ACCOUNT_DEFAULT, validEmail, normalizeAccount, signIn, signOut, normalizeSync, recordFingerprint, syncSummary, syncNow } from '../js/account.js';
import { helperRecordSummary, helperReply } from '../js/helper.js';
import { viewRooms } from '../js/views-connect.js';
import { renderView } from '../js/views.js';
import { viewNotes, notesMapHtml, notesListHtml, noteViewMode } from '../js/views-know.js';
import { normalizeProfile, preferredName, normalizePageOwners, pageOwner, setPageOwner, setAllPageOwners, ownerCount, ownerLabelFor, ownerLabelList, pageOwnerMatches } from '../js/ownership.js';
import { viewRecords, viewOwnership, recordListHtml, recordsFilter } from '../js/views-records.js';
import {
  BUILTIN_TILE_SPECS, builtinTileSpec, normalizeBuilderTile, defaultBuilderTile, saveBuilderTile, deleteBuilderTile,
  duplicateBuilderTile, getCustomTileWidgets, toggleBuilderCheck, builderDocCard, builderBodyHtml, parseChecklistLines,
  checklistToLines, parseLinkLines, linksToLines, resetBuilderStore, getBuilderTile, moveBuilderBlock, duplicateBuilderBlock, saveBuilderStore, getBuilderStore, BUILDER_KEY,
} from '../js/tile-builder.js';
import {
  clockTimeParts, formatClockDate, clockAngles, clockWeek, CLOCK_STYLES, CLOCK_TIME_FORMATS, CLOCK_DATE_FORMATS, CLOCK_FONTS,
} from '../js/clocktile.js';
import {
  makeWeatherSeed, normalizeWeather, weatherOutlook, WEATHER_MODES, WEATHER_UNITS, DEFAULT_WEATHER_PLACE, convertTempF,
  wmoInfo, buildWeatherFromOpenMeteo, fetchLiveWeather, searchWeatherPlace,
} from '../js/weather.js';
import { timelinePatch, timelineOverlaps, snapMinutes, timeFromMinutes, calendarItems, itemTimeRange } from '../js/calendar.js';
import { updateLibraryCard } from '../js/library.js';
import { makeEmailcraftSeed, normalizeEmailcraft, emailcraftInbox } from '../js/emailcraft.js';
import { objectTypes, objectInfo, applyObjectField } from '../js/objects.js';
import { readXlsxSheets, parseDigitalCalendar, parseTaskTracker, importSpreadsheet, parseDateValue } from '../js/sheet-import.js';
import { normalizeState } from '../js/store.js';
import { THEMES, THEME_KEY, normalizeTheme, loadTheme, saveTheme, applyTheme, themeDef } from '../js/theme.js';
import {
  STAT_KEY, STAT_TARGETS, STAT_BUILTINS, defaultStatLinks, normalizeStatLinks, loadStatLinks, saveStatLinks,
  statTarget, statTargetLabel, setStatLabel, setStatTarget, addStatTile, removeStatTile,
} from '../js/stat-links.js';
import {
  calcInitial, calcPress, formatCalcNumber, normalizeCalcState, calcKeyFromKeyboard, CALC_KEYS,
} from '../js/calculator.js';
import {
  TILE_TEMPLATES, TILE_TEMPLATE_VARIABLES, TILE_TEMPLATE_KEY, tileDensity, resolveTileTemplate, tileCard,
  createTileTemplate, saveTileTemplate, duplicateTileTemplate, deleteTileTemplate, resetTileTemplates,
  listTileTemplates, assignTileTemplate, getAssignedTemplate, loadTileTemplateStore, getTileTemplateStore,
  normalizeTileTemplate, normalizeTemplateVars, parseTemplateData, templateJsonError, templateContext,
  interpolateTemplate, renderTemplateBody, TILE_TEMPLATE_FIELDS,
} from '../js/tile-templates.js';
import {
  REVISIONS_KEY, normalizeRevisionStore, loadRevisionStore, saveRevisionStore, getRevisionStore, resetRevisions,
  listRevisions, getRevision, saveRevision, deleteRevision, countRevisions,
} from '../js/revisions.js';
import { backupSummary, backupSummaryRows } from '../js/backup.js';
import {
  TILE_LANGUAGE_FIELDS, TILE_CONTENT_MODES, TILE_SIZES, TILE_SIZE_RULES, tileSizeForWidth,
  normalizeTileVariant, resolveTileVariant, parseShortcutLines, shortcutsToLines,
} from '../js/tile-language.js';

const T = '2026-12-15';

test('small helpers: pad2, esc, clamp, initials, colorForName', () => {
  assert.equal(pad2(3), '03');
  assert.equal(pad2(12), '12');
  assert.equal(esc('<b>"Tom" & \'Ann\'</b>'), '&lt;b&gt;&quot;Tom&quot; &amp; &#39;Ann&#39;&lt;/b&gt;');
  assert.equal(clamp(5, 0, 3), 3);
  assert.equal(clamp(-2, 0, 3), 0);
  assert.equal(initials('Maya Chen'), 'MC');
  assert.equal(initials('  '), '?');
  assert.equal(colorForName('Maya Chen'), colorForName('Maya Chen'));
  assert.match(colorForName('Jonas Weber'), /^#[0-9a-f]{6}$/);
});

test('dates: round trips, month and year edges', () => {
  assert.equal(dateKey(parseKey(T)), T);
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2026-03-01', -1), '2026-02-28');
  assert.equal(addDays('2024-03-01', -1), '2024-02-29');
  assert.equal(addMonths('2026-12-01', 1), '2027-01-01');
  assert.equal(addMonths('2026-01-31', 1), '2026-02-01');
  assert.equal(dayDiff(T, '2026-12-20'), 5);
  assert.equal(dayDiff('2026-12-20', T), -5);
});

test('dates: study week starts on Monday and month grid has 42 days', () => {
  const week = weekDates(T);
  assert.equal(week.length, 7);
  assert.equal(parseKey(week[0]).getDay(), 1);
  assert.ok(week.includes(T));
  assert.equal(week[0], startOfWeek(T));
  for (let i = 1; i < week.length; i += 1) assert.equal(dayDiff(week[i - 1], week[i]), 1);

  const grid = monthGrid(2026, 11);
  assert.equal(grid.length, 42);
  assert.equal(parseKey(grid[0]).getDay(), 1);
  assert.ok(grid.includes(T));
  for (let i = 1; i < grid.length; i += 1) assert.equal(dayDiff(grid[i - 1], grid[i]), 1);
});

test('dates: readable labels and relative due text', () => {
  assert.equal(formatDayLong(T), 'Tuesday 15 December');
  assert.equal(formatDayMonth(T), '15 Dec');
  assert.equal(formatDayMonth(T, true), '15 Dec 2026');
  assert.equal(monthName(T), 'December 2026');
  assert.equal(relativeDue(T, T), 'Today');
  assert.equal(relativeDue('2026-12-16', T), 'Tomorrow');
  assert.equal(relativeDue('2026-12-14', T), 'Yesterday');
  assert.equal(relativeDue('2026-12-10', T), '5 days late');
  assert.equal(relativeDue('2026-12-20', T), 'In 5 days');
  assert.equal(relativeDue('2026-12-22', T), '22 Dec');
  assert.equal(relativeDue('', T), 'No date');
});

test('times: formatting, timeAgo and greeting', () => {
  const iso = new Date(2026, 11, 15, 9, 5).toISOString();
  assert.equal(greetingFor(new Date(2026, 11, 15, 9, 5)), 'Good morning');
  assert.equal(greetingFor(new Date(2026, 11, 15, 14, 0)), 'Good afternoon');
  assert.equal(greetingFor(new Date(2026, 11, 15, 21, 0)), 'Good evening');
  const now = new Date(new Date(iso).getTime() + 3 * 3600 * 1000 + 5000);
  assert.equal(timeAgo(iso, now), '3h ago');
  assert.equal(timeAgo(iso, new Date(new Date(iso).getTime() + 30 * 1000)), 'just now');
});

test('SM-2: a pass grows the gap, a miss resets the run', () => {
  const base = { id: 'c1', ease: 2.5, interval: 0, reps: 0, lapses: 0, due: T };
  const r1 = reviewCard(base, 'good', T);
  assert.equal(r1.reps, 1);
  assert.equal(r1.interval, 1);
  assert.equal(r1.ease, 2.5);
  assert.equal(r1.due, '2026-12-16');

  const r2 = reviewCard(r1, 'good', '2026-12-16');
  assert.equal(r2.reps, 2);
  assert.equal(r2.interval, 3);
  assert.equal(r2.due, '2026-12-19');

  const r3 = reviewCard(r2, 'good', '2026-12-19');
  assert.equal(r3.reps, 3);
  assert.equal(r3.interval, 8);
  assert.equal(r3.due, '2026-12-27');

  const easy = reviewCard(base, 'easy', T);
  assert.equal(easy.ease, 2.6);

  const hard = reviewCard(base, 'hard', T);
  assert.equal(hard.interval, 1);
  assert.equal(hard.ease, 2.36);

  const miss = reviewCard({ ...r3, due: T }, 'again', T);
  assert.equal(miss.reps, 0);
  assert.equal(miss.interval, 1);
  assert.equal(miss.lapses, 1);
  assert.equal(miss.ease, 2.3);
  assert.equal(miss.due, '2026-12-16');

  let low = base;
  for (let i = 0; i < 12; i += 1) low = reviewCard(low, 'again', T);
  assert.equal(low.ease, 1.3);
  assert.equal(GRADE_QUALITY.good, 4);
});

test('SM-2: due queue and next interval labels', () => {
  const cards = [
    { id: 'a', due: '2026-12-14', ease: 2.5, interval: 0, reps: 0 },
    { id: 'b', due: T, ease: 2.5, interval: 0, reps: 0 },
    { id: 'c', due: '2026-12-20', ease: 2.5, interval: 0, reps: 0 },
    { id: 'd', due: '', ease: 2.5, interval: 0, reps: 0 },
  ];
  assert.deepEqual(dueCards(cards, T).map((c) => c.id), ['a', 'b']);
  assert.equal(nextIntervalLabel({ ease: 2.5, interval: 0, reps: 0 }, 'again', T), '1 day');
  assert.equal(nextIntervalLabel({ ease: 2.5, interval: 0, reps: 0 }, 'good', T), '1 day');
  assert.equal(nextIntervalLabel({ ease: 2.5, interval: 3, reps: 2 }, 'good', T), '8 days');
});

test('grades: weight management, current mark and projection', () => {
  const simple = {
    assessments: [
      { weight: 50, mark: 80 },
      { weight: 50, mark: null },
      { weight: 0, mark: '' },
    ],
  };
  const s = moduleStats(simple, 80);
  assert.equal(s.totalWeight, 100);
  assert.equal(s.gradedWeight, 50);
  assert.equal(s.remaining, 50);
  assert.equal(s.current, 80);
  assert.equal(s.projected, 80);

  const s60 = moduleStats(simple, 60);
  assert.equal(s60.current, 80);
  assert.equal(s60.projected, 70);

  const unmarked = moduleStats({ assessments: [{ weight: 100, mark: null }] }, 80);
  assert.equal(unmarked.current, null);
  assert.equal(unmarked.projected, 80);

  const empty = moduleStats({ assessments: [] }, 80);
  assert.equal(empty.current, null);
  assert.equal(empty.projected, null);
});

test('grades: letter boundaries and credit-weighted average', () => {
  assert.equal(letterGrade(93), 'A');
  assert.equal(letterGrade(92.9), 'A-');
  assert.equal(letterGrade(90), 'A-');
  assert.equal(letterGrade(89.9), 'B+');
  assert.equal(letterGrade(83), 'B');
  assert.equal(letterGrade(80), 'B-');
  assert.equal(letterGrade(77), 'C+');
  assert.equal(letterGrade(73), 'C');
  assert.equal(letterGrade(70), 'C-');
  assert.equal(letterGrade(67), 'D+');
  assert.equal(letterGrade(63), 'D');
  assert.equal(letterGrade(60), 'D-');
  assert.equal(letterGrade(59.9), 'F');
  assert.equal(letterGrade(null), '—');

  const modules = [
    { credits: 30, assessments: [{ weight: 100, mark: 90 }] },
    { credits: 10, assessments: [{ weight: 100, mark: 50 }] },
    { credits: 10, assessments: [{ weight: 100, mark: null }] },
  ];
  assert.equal(overallAverage(modules, 80, false), 80);
  assert.equal(overallAverage(modules, 100, true), 84);
  assert.equal(overallAverage([], 80), null);
});

test('tasks: sorting, filtering, next up and completion rate', () => {
  const tasks = [
    { id: 'done1', title: 'Done', done: true, due: '2026-12-10', priority: 'high' },
    { id: 'late-low', title: 'A', done: false, due: '2026-12-10', priority: 'low' },
    { id: 'today-high', title: 'Z', done: false, due: T, priority: 'high' },
    { id: 'today-med', title: 'B', done: false, due: T, priority: 'medium' },
    { id: 'nodate', title: 'N', done: false, due: '', priority: 'high' },
  ];
  assert.equal(openTasks(tasks).length, 4);
  assert.deepEqual(tasksDueOn(tasks, T).map((t) => t.id), ['today-high', 'today-med']);

  const sorted = sortTasks(tasks).map((t) => t.id);
  assert.deepEqual(sorted, ['late-low', 'today-high', 'today-med', 'nodate', 'done1']);
  assert.deepEqual(nextOpenTasks(tasks, 2).map((t) => t.id), ['late-low', 'today-high']);
  assert.equal(completionRate(tasks), 20);
  assert.equal(completionRate([]), 0);
});

test('study: minutes, streaks and subject totals', () => {
  const seed = makeSeed(T);
  assert.equal(minutesOn(seed.sessions, T), 55);
  assert.equal(studyStreak(seed.sessions, T), 6);
  assert.equal(studyStreak(seed.sessions, '2026-12-16'), 6);
  assert.equal(bestStreak(seed.sessions), 6);

  const week = weekDates(T);
  assert.equal(minutesInRange(seed.sessions, week), 120);

  const bySubject = minutesBySubject(seed.sessions, [T]);
  assert.equal(bySubject.get('math'), 25);
  assert.equal(bySubject.get('bio'), 30);
  assert.equal(bySubject.size, 2);

  const all = minutesBySubject(seed.sessions, null);
  assert.ok(all.get('math') > 25);
});

test('goals: measured from the right window and metric', () => {
  const state = {
    sessions: [
      { subject: 'bio', minutes: 25, at: new Date(2026, 11, 15, 9, 0).toISOString() },
      { subject: 'math', minutes: 40, at: new Date(2026, 11, 14, 9, 0).toISOString() },
      { subject: 'bio', minutes: 30, at: new Date(2026, 11, 10, 9, 0).toISOString() },
    ],
    tasks: [
      { done: true, doneAt: new Date(2026, 11, 15, 12, 0).toISOString() },
      { done: true, doneAt: new Date(2026, 11, 14, 12, 0).toISOString() },
      { done: true, doneAt: new Date(2026, 11, 10, 12, 0).toISOString() },
      { done: false, doneAt: null },
    ],
    reviews: [
      { at: new Date(2026, 11, 15, 18, 0).toISOString() },
      { at: new Date(2026, 11, 10, 18, 0).toISOString() },
    ],
  };
  assert.equal(goalValue({ metric: 'minutesToday' }, state, T), 25);
  assert.equal(goalValue({ metric: 'minutesWeek' }, state, T), 65);
  assert.equal(goalValue({ metric: 'tasksWeek' }, state, T), 2);
  assert.equal(goalValue({ metric: 'sessionsWeek' }, state, T), 2);
  assert.equal(goalValue({ metric: 'cardsWeek' }, state, T), 1);
  assert.equal(goalValue({ metric: 'unknown' }, state, T), 0);
  assert.ok(GOAL_METRICS.minutesToday.label.includes('today'));
});

test('seed: sample data is complete and alive around today', () => {
  const seed = makeSeed(T);
  assert.equal(seed.subjects.length, 5);
  assert.equal(seed.tasks.length, 14);
  assert.equal(seed.notes.length, 5);
  assert.equal(seed.decks.length, 3);
  assert.equal(seed.modules.length, 3);
  assert.equal(seed.videos.length, 6);
  assert.equal(seed.rooms.length, 3);
  assert.equal(seed.goals.length, 3);
  assert.equal(seed.history.length, 18);
  assert.equal(seed.profile.name, 'Maya Chen');
  assert.equal(seed.profile.cover, 'floral');
  assert.equal(seed.timer.focusMin, 25);
  assert.equal(seed.planner.days[T].priorities.length, 3);
  assert.equal(seed.planner.weeks[startOfWeek(T)].priorities.length, 5);
  assert.equal(seed.productivity.routines.morning.length, 3);
  assert.equal(seed.health.measurements.length, 4);
  assert.equal(seed.health.workouts.length, 7);
  assert.equal(seed.health.habits.length, 4);
  assert.equal(seed.health.checkins[T].water, 6);
  assert.equal(seed.health.vitamins.length, 4);
  assert.equal(seed.health.runs.length, 3);
  assert.ok(seed.health.period.lastStart);
  assert.equal(seed.projects.length, 3);
  assert.equal(seed.projects[0].phases.length, 3);
  assert.equal(seed.life.goals.length, 4);
  assert.equal(seed.life.visions.length, 4);
  assert.equal(seed.life.journal.length, 2);
  assert.equal(seed.life.trips.length, 2);
  assert.equal(seed.life.learning.length, 2);
  assert.equal(seed.life.finance.expenses.length, 5);
  assert.equal(seed.life.goals[0].steps.length, 3);
  assert.equal(seed.life.goals[0].support.length, 3);
  assert.equal(seed.life.visions[0].area, 'health');
  assert.equal(seed.planner.events.length, 3);
  assert.equal(seed.health.habits[0].category, 'Health');
  assert.equal(seed.ideas.length, 4);
  assert.equal(seed.ideas.filter((i) => i.noteId).length, 1);
  assert.equal(seed.ideas[0].where, 'Library, 2nd floor');
  assert.equal(taskStage(seed.tasks[0], T), 'todo');

  assert.equal(tasksDueOn(seed.tasks, T).length, 5);
  assert.equal(tasksDueOn(seed.tasks, T).filter((t) => t.done).length, 2);
  assert.equal(dueCards(seed.decks[0].cards, T).length, 4);
  assert.equal(dueCards(seed.decks[1].cards, T).length, 2);
  assert.equal(dueCards(seed.decks[2].cards, T).length, 1);
  assert.equal(seed.history.filter((h) => dateKey(new Date(h.at)) === T).length, 4);
  assert.equal(new Set(seed.tasks.map((t) => t.id)).size, seed.tasks.length);
  assert.equal(new Set(seed.rooms.flatMap((r) => r.chat.map((m) => m.id))).size, 7);
});

test('planner pages: month week links, hour slots and blank plans', () => {
  const decWeeks = monthWeeks('2026-12-01');
  assert.equal(decWeeks.length, 5);
  assert.equal(decWeeks[0], '2026-11-30');
  assert.equal(decWeeks[4], '2026-12-28');
  assert.equal(decWeeks.every((k) => k === startOfWeek(k)), true);
  assert.ok(decWeeks.includes(startOfWeek(T)));

  const augWeeks = monthWeeks('2026-08-01');
  assert.equal(augWeeks.length, 6);
  assert.equal(augWeeks[0], '2026-07-27');
  assert.equal(augWeeks[5], '2026-08-31');

  const hours = dayHours();
  assert.equal(hours.length, 18);
  assert.equal(hours[0], '06:00');
  assert.equal(hours[17], '23:00');

  const day = blankDayPlan();
  const week = blankWeekPlan();
  assert.equal(day.priorities.length, 3);
  assert.equal(week.priorities.length, 5);
  day.priorities[0].text = 'One';
  week.priorities[0].text = 'Two';
  assert.equal(blankDayPlan().priorities[0].text, '');
  assert.equal(blankWeekPlan().priorities[0].text, '');
});

test('task tracker: kanban stage, decision matrix and project progress', () => {
  assert.equal(KANBAN_STAGES.length, 5);
  assert.equal(taskStage({ done: true }, T), 'done');
  assert.equal(taskStage({ done: false, due: T, stage: 'review' }, T), 'review');
  assert.equal(taskStage({ done: false, due: T }, T), 'todo');
  assert.equal(taskStage({ done: false, due: addDays(T, 5) }, T), 'backlog');

  const urgentImportant = { priority: 'high', due: T, done: false };
  const laterImportant = { priority: 'medium', due: addDays(T, 6), done: false };
  const urgentLow = { priority: 'low', due: addDays(T, 1), done: false };
  const laterLow = { priority: 'low', due: addDays(T, 9), done: false };
  assert.equal(decisionQuadrant(urgentImportant, T), 'do');
  assert.equal(decisionQuadrant(laterImportant, T), 'decide');
  assert.equal(decisionQuadrant(urgentLow, T), 'delegate');
  assert.equal(decisionQuadrant(laterLow, T), 'delete');
  assert.equal(decisionQuadrant({ ...urgentImportant, done: true }, T), 'done');

  assert.equal(projectProgress([{ progress: 100 }, { progress: 50 }]), 75);
  assert.equal(projectProgress([]), 0);
  assert.equal(phaseStatus({ progress: 100, end: T }, T), 'done');
  assert.equal(phaseStatus({ progress: 40, end: addDays(T, -1) }, T), 'late');
  assert.equal(phaseStatus({ progress: 40, start: addDays(T, -1), end: addDays(T, 2) }, T), 'active');
  assert.equal(phaseStatus({ progress: 0, start: addDays(T, 2), end: addDays(T, 5) }, T), 'upcoming');
});

test('life planner: goal progress from milestones and completion', () => {
  assert.equal(goalProgressPct({ milestones: [{ done: true }, { done: false }, { done: true }] }), 67);
  assert.equal(goalProgressPct({ milestones: [] }), 0);
  assert.equal(goalProgressPct(null), 0);
  assert.equal(lifeGoalCompleted({ milestones: [{ done: true }, { done: true }] }), true);
  assert.equal(lifeGoalCompleted({ milestones: [{ done: true }, { done: false }] }), false);
  assert.equal(lifeGoalCompleted({ milestones: [] }), false);
});

test('life planner: action step cycle and habit streaks', () => {
  assert.equal(nextStepStatus('todo'), 'doing');
  assert.equal(nextStepStatus('doing'), 'done');
  assert.equal(nextStepStatus('done'), 'todo');
  assert.equal(nextStepStatus(undefined), 'doing');

  const log = {
    [addDays(T, -3)]: { water: true },
    [addDays(T, -2)]: { water: true },
    [addDays(T, -1)]: { water: true },
    [T]: { water: false },
  };
  assert.equal(habitStreak('water', log, T), 3);
  assert.equal(habitStreak('move', log, T), 0);
  log[T].water = true;
  assert.equal(habitStreak('water', log, T), 4);
  assert.equal(habitStreak('water', null, T), 0);

  assert.equal(habitConsistency(['water'], log, [addDays(T, -3), addDays(T, -2), addDays(T, -1), T]), 100);
  assert.equal(habitConsistency(['water', 'move'], log, [T]), 50);
  assert.equal(habitConsistency([], log, [T]), 0);
  assert.equal(habitConsistency(['water'], log, []), 0);
});

test('thought inbox: note title from a thought and time label', () => {
  assert.equal(noteTitleFromIdea('  Ask   about the lab report '), 'Ask about the lab report');
  assert.equal(noteTitleFromIdea(''), 'Staged thought');
  const long = noteTitleFromIdea('a'.repeat(80));
  assert.ok(long.endsWith('…') && long.length <= 64);

  const iso = new Date(2026, 11, 15, 9, 40).toISOString();
  assert.ok(ideaWhen({ createdAt: iso }, '2026-12-15').startsWith('Today '));
  assert.ok(ideaWhen({ createdAt: iso }, '2026-12-16').includes('Dec'));
  assert.equal(ideaWhen({}, '2026-12-15'), '');
  assert.equal(ideaWhen({ createdAt: 'not a date' }, '2026-12-15'), '');
});

test('thought inbox: normalization filters bad entries and keeps a safe id', () => {
  const list = normalizeIdeas([
    null,
    'not an object',
    { id: '<bad>', text: '  Keep   this  ', createdAt: 'not a date', noteId: 'missing', taskId: 'missing' },
    { text: '   ' },
  ]);
  assert.equal(list.length, 1);
  assert.notEqual(list[0].id, '<bad>');
  assert.match(list[0].id, /^[A-Za-z0-9_-]+$/);
  assert.equal(list[0].text, 'Keep this');
  assert.ok(!Number.isNaN(new Date(list[0].createdAt).getTime()));
  assert.match(list[0].date, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(list[0].where, '');
  assert.equal(list[0].noteId, 'missing');

  pruneIdeaLinks(list, [{ id: 'n1' }], []);
  assert.equal(list[0].noteId, null);
  assert.equal(list[0].taskId, null);

  const kept = normalizeIdeas([{ id: 'id1', text: 'A', createdAt: '2026-12-15T09:00:00.000Z' }, { id: 'id1', text: 'B', createdAt: '2026-12-15T10:00:00.000Z' }]);
  assert.equal(kept.length, 2);
  assert.notEqual(kept[0].id, kept[1].id);

  const norm = normalizeState({ ideas: [null, { text: 'bare' }] });
  assert.equal(norm.ideas.length, 1);
  assert.ok(norm.ideas[0].id);
});

test('thought inbox: facts and note block stay in sync', () => {
  const idea = {
    id: 'idea-1', text: 'Check <this> & that', where: 'Library', how: '', why: 'It matters', next: 'Ask Sam',
    createdAt: '2026-12-15T09:40:00.000Z', date: '2026-12-15',
  };
  assert.deepEqual(ideaFacts(idea).map(([label]) => label), ['Where', 'Why', 'Next']);
  assert.ok(ideaFactsHtml({ where: 'A < B' }).includes('A &lt; B'));
  assert.ok(ideaFactsHtml(idea).includes('Library'));
  assert.equal(ideaFactsHtml({ text: 'Only a thought' }), '');

  const block = ideaBlockHtml(idea);
  assert.ok(block.startsWith('<!--idea:idea-1-->'));
  assert.ok(block.endsWith('<!--/idea:idea-1-->'));
  assert.ok(block.includes('Check &lt;this&gt; &amp; that'));
  assert.ok(block.includes('Where:</strong> Library'));
  assert.ok(block.includes('Next step:</strong> Ask Sam'));

  const body = `<p>Old notes</p><hr>${block}`;
  const updated = syncIdeaBlock(body, { ...idea, text: 'New words', where: 'Bus' });
  assert.equal(updated.changed, true);
  assert.ok(updated.body.includes('New words'));
  assert.ok(updated.body.includes('Where:</strong> Bus'));
  assert.ok(!updated.body.includes('Check &lt;this&gt;'));
  assert.ok(updated.body.startsWith('<p>Old notes</p><hr>'));

  const unchanged = syncIdeaBlock('<p>No block here</p>', idea);
  assert.equal(unchanged.changed, false);
  assert.equal(unchanged.body, '<p>No block here</p>');

  const other = `<p>Other</p><hr>${ideaBlockHtml({ ...idea, id: 'idea-2', text: 'Stay' })}`;
  const removed = removeIdeaBlock(`${body}<hr>${other}`, 'idea-1');
  assert.equal(removed.changed, true);
  assert.ok(!removed.body.includes('idea-1'));
  assert.ok(removed.body.includes('Old notes'));
  assert.ok(removed.body.includes('Other'));
  assert.ok(removed.body.includes('Stay'));
  assert.ok(!removed.body.startsWith('<hr>'));
  assert.equal(removeIdeaBlock(removed.body, 'idea-2').body, '<p>Old notes</p><hr><p>Other</p>');
});

test('thought inbox: checklists, carry state and checklist note blocks', () => {
  const list = normalizeIdeas([{
    id: 'a', text: 'A', carriedFrom: '2026-12-14', carryCount: '2',
    checklist: [
      null, '  First step  ', { id: 'c1', text: 'Second', done: true },
      { id: 'c1', text: 'Dup' }, { id: '<bad>', text: 'Bad id' }, { text: '   ' },
    ],
  }]);
  assert.equal(list.length, 1);
  assert.deepEqual(list[0].checklist.map((item) => item.text), ['First step', 'Second', 'Dup', 'Bad id']);
  assert.equal(list[0].checklist[0].done, false);
  assert.equal(list[0].checklist[1].done, true);
  assert.equal(list[0].checklist[1].id, 'c1');
  assert.equal(list[0].checklist[2].id, 'chk-3');
  assert.match(list[0].checklist[3].id, /^chk-/);
  assert.equal(new Set(list[0].checklist.map((item) => item.id)).size, 4);
  assert.equal(list[0].carriedFrom, '2026-12-14');
  assert.equal(list[0].carryCount, 2);
  assert.equal(openChecklistItem(list[0]), 'First step');
  assert.equal(openChecklistItem({ checklist: [{ text: 'Done', done: true }] }), '');

  const many = normalizeIdeas([{ text: 'Big', checklist: Array.from({ length: 25 }, (_, i) => ({ id: `c${i}`, text: `Item ${i}` })) }]);
  assert.equal(many[0].checklist.length, 20);

  assert.deepEqual(ideaCarryState({ date: '2026-12-15', noteId: null }, '2026-12-15'), { state: '', label: '' });
  assert.equal(ideaCarryState({ date: '2026-12-16', noteId: null }, '2026-12-15').state, 'future');
  assert.ok(ideaCarryState({ date: '2026-12-16', noteId: null }, '2026-12-15').label.includes('16 Dec'));
  const past = ideaCarryState({ date: '2026-12-14', noteId: null }, '2026-12-15');
  assert.equal(past.state, 'past');
  assert.ok(past.label.includes('14 Dec'));
  assert.equal(ideaCarryState({ date: '2026-12-14', noteId: 'n1' }, '2026-12-15').label, '');
  assert.equal(ideaCarryState({ date: '2026-12-15', carryCount: 1, noteId: null }, '2026-12-15').state, 'today');

  const idea = {
    id: 'idea-9', text: 'With checks', createdAt: '2026-12-15T09:40:00.000Z', date: '2026-12-15',
    checklist: [{ id: 'c1', text: 'One', done: false }, { id: 'c2', text: 'Two <x>', done: true }],
  };
  const block = ideaBlockHtml(idea);
  assert.ok(block.includes('<h4>Checklist</h4>'));
  assert.ok(block.includes('☐ One'));
  assert.ok(block.includes('☑ Two &lt;x&gt;'));
  const body = `<p>Notes</p><hr>${block}`;
  const synced = syncIdeaBlock(body, { ...idea, checklist: [{ id: 'c1', text: 'One', done: true }, { id: 'c2', text: 'Two <x>', done: true }] });
  assert.equal(synced.changed, true);
  assert.ok(synced.body.includes('☑ One'));
  assert.ok(!synced.body.includes('☐ One'));
  const read = ideaChecklistReadHtml(idea);
  assert.ok(read.includes('idea-checklist-read'));
  assert.ok(read.includes('Two &lt;x&gt;'));
  assert.equal(ideaChecklistReadHtml({}), '');

  const seed = makeSeed(T);
  assert.equal(seed.ideas[0].checklist.length, 2);
  assert.equal(ideaCarryState(seed.ideas[3], T).state, 'today');
});

test('thought inbox: updatedAt, touchIdea and calendar day', () => {
  const ideas = normalizeIdeas([
    { id: 'a', text: 'first', createdAt: '2026-12-15T09:00:00', updatedAt: '2026-12-15T10:05:00', date: '2026-12-15' },
    { id: 'b', text: 'second', createdAt: '2026-12-15T11:15:00', updatedAt: 'not a date', date: '2026-12-16' },
    { id: 'c', text: 'third', createdAt: '2026-12-14T12:00:00' },
  ]);
  assert.equal(ideas[0].updatedAt, '2026-12-15T10:05:00');
  assert.equal(ideas[1].updatedAt, '2026-12-15T11:15:00');
  assert.equal(ideas[2].updatedAt, '2026-12-14T12:00:00');
  touchIdea(ideas[0], '2026-12-15T15:30:00');
  assert.equal(ideas[0].updatedAt, '2026-12-15T15:30:00');
  assert.equal(ideaCalendarDay(ideas[0]), '2026-12-15');
  assert.equal(ideaCalendarDay({ date: '', createdAt: '2026-12-14T12:00:00' }), '2026-12-14');
  assert.equal(ideaCalendarDay(null), '');
});

test('dashboard tidy: stretches tiles into empty space below and to the right', () => {
  const layout = defaultDashLayout();
  layout.pages = [['calendarMonth', 'library', 'emails'], []];
  layout.sizes.calendarMonth = { w: 11, h: 1, x: 0 };
  layout.sizes.library = { w: 13, h: 2, x: 11 };
  layout.sizes.emails = { w: 9, h: -4, x: 11 };
  const boxes = [
    { id: 'calendarMonth', x: 0, y: 0, w: 544, cardH: 437, h: 1 },
    { id: 'library', x: 552, y: 0, w: 645, cardH: 411, h: 2 },
    { id: 'emails', x: 552, y: 420, w: 444, cardH: 288, h: -4 },
  ];
  assert.ok(Math.abs(screenEmptyRatio(boxes, 1197) - 0.26) < 0.01);
  const res = tidyScreenSizes(layout, 0, boxes, 1197);
  assert.equal(res.changed, true);
  assert.equal(res.layout.sizes.calendarMonth.h, 24);
  assert.equal(res.layout.sizes.calendarMonth.w, 11);
  assert.equal(res.layout.sizes.emails.w, 13);
  assert.equal(res.layout.sizes.emails.h, -4);
  assert.equal(res.layout.sizes.library.w, 13);
  assert.equal(res.layout.sizes.library.h, 2);
  const again = tidyScreenSizes(res.layout, 0, [
    { id: 'calendarMonth', x: 0, y: 0, w: 544, cardH: 701, h: 24 },
    { id: 'library', x: 552, y: 0, w: 645, cardH: 411, h: 2 },
    { id: 'emails', x: 552, y: 420, w: 645, cardH: 288, h: -4 },
  ], 1197);
  assert.equal(again.changed, false);
});

test('dashboard stacks and focus layout', () => {
  const base = defaultDashLayout();
  assert.equal(HEIGHT_STEP_PX, 12);
  assert.equal(DASH_STACKS.length, 2);
  assert.equal(availableStacks(base).length, 2);
  const stacked = addStack(base, 'stackClockTimer', 0);
  assert.ok(stacked.pages[0].includes('stackClockTimer'));
  assert.ok(!stacked.pages[0].includes('timeDate'));
  assert.ok(!stacked.pages[0].includes('timer'));
  assert.equal(availableStacks(stacked).length, 1);
  assert.deepEqual(stacked.sizes.stackClockTimer, { w: 6, h: 0 });
  const restored = addWidget(stacked, 'timer', 0);
  assert.ok(!restored.pages[0].includes('stackClockTimer'));
  assert.ok(restored.pages[0].includes('timer'));
  const focus = focusDashLayout();
  assert.equal(focus.slides, 1);
  assert.deepEqual(focus.pages[0], ['timeDate', 'timer', 'plan', 'due', 'ideas']);
  assert.equal(focus.sizes.plan.w, 12);
  assert.equal(focus.sizes.due.w, 12);
});

test('dashboard layout: screens, widget moves, removal and local storage', () => {
  const base = defaultDashLayout();
  assert.equal(base.slides, 3);
  assert.deepEqual(base.pages[0].slice(0, 4), ['ideas', 'calendarMini', 'due', 'plan']);
  assert.equal(base.pages[0].length + base.pages[1].length + base.pages[2].length, DASH_WIDGETS.length);
  assert.deepEqual(base.pages[2], LAUNCH_WIDGETS);
  assert.equal(LAUNCH_WIDGETS.length, 15);
  for (const id of LAUNCH_WIDGETS) {
    assert.ok(widgetDef(id), `${id} is a widget`);
    assert.equal(widgetDef(id).span, 6);
    assert.equal(widgetMinW(id), 4);
    assert.deepEqual(base.sizes[id], { w: 6, h: 0 });
  }
  assert.equal(DASH_COLUMNS, 24);
  assert.equal(widgetDef('calendarMonth').span, 16);
  assert.equal(widgetDef('missing'), null);
  assert.deepEqual(base.pages[0].slice(4), ['timer', 'timeDate', 'capture', 'calculator', 'weather', 'todos', 'loose', 'checklists', 'needed']);
  assert.equal(base.pages[0].length, 13);
  assert.equal(widgetDef('needed').title, 'Needed list');
  assert.deepEqual(base.sizes.needed, { w: 8, h: 0 });
  assert.equal(widgetDef('loose').title, 'Loose notes & scraps');
  assert.equal(widgetDef('calculator').title, 'Calculator');
  assert.equal(widgetDef('calculator').span, 6);
  assert.deepEqual(base.sizes.calculator, { w: 6, h: 0 });
  assert.ok(base.pages[0].includes('calculator'));
  assert.equal(widgetMinW('calculator'), 3);
  assert.equal(widgetDef('cards').span, 8);
  assert.equal(widgetDef('pulse').span, 8);
  assert.equal(widgetDef('todos').span, 8);
  assert.deepEqual(base.sizes.todos, { w: 8, h: 0 });
  assert.deepEqual(base.sizes.checklists, { w: 8, h: 0 });
  assert.equal(widgetDef('emails').title, 'Emails');
  assert.equal(widgetDef('emails').span, 24);
  assert.deepEqual(base.pages[1].slice(-1), ['emails']);
  assert.deepEqual(base.sizes.emails, { w: 24, h: 0 });
  assert.equal(base.emailCount, 10);
  assert.deepEqual(DASH_EMAIL_COUNTS, [5, 10, 15, 20, 30]);
  assert.equal(widgetDef('timeDate').title, 'Time & date');
  assert.equal(widgetDef('timeDate').span, 12);
  assert.equal(widgetDef('weather').title, 'Weather');
  assert.equal(widgetDef('weather').span, 12);
  assert.deepEqual(base.sizes.timeDate, { w: 12, h: 0 });
  assert.deepEqual(base.sizes.weather, { w: 12, h: 0 });
  assert.equal(widgetMinW('timeDate'), 3);
  assert.equal(widgetMinW('timer'), 3);
  assert.equal(widgetMinW('pulse'), 3);
  assert.equal(widgetMinW('todos'), 3);
  assert.equal(widgetMinW('checklists'), 3);
  assert.equal(widgetMinW('weather'), 6);
  assert.equal(widgetMinW('missing'), WIDGET_MIN_W);
  assert.deepEqual(base.weatherPlace, DEFAULT_WEATHER_PLACE);
  assert.equal(WIDGET_MIN_W, 3);
  assert.equal(WIDGET_MAX_W, 24);
  assert.equal(TILE_MIN_H, 96);
  assert.equal(base.clockStyle, 'ios');
  assert.equal(base.clockTime, '12h');
  assert.equal(base.clockDate, 'long');
  assert.equal(base.clockSeconds, false);
  assert.equal(base.weatherMode, 'todayTomorrow');
  assert.equal(base.weatherUnit, 'f');
  assert.deepEqual(DASH_WEATHER_MODES, ['today', 'todayTomorrow', '5day', '7day', '14day']);
  assert.deepEqual(CLOCK_WEATHER_DEFAULTS, { clockStyle: 'ios', clockTime: '12h', clockDate: 'long', clockSeconds: false, clockFont: 'default', weatherMode: 'todayTomorrow', weatherPlace: DEFAULT_WEATHER_PLACE, weatherUnit: 'f' });
  assert.deepEqual(missingWidgets(base), []);
  assert.equal(placedWidgets(base).filter((id) => id === 'ideas').length, 1);

  const norm = normalizeDashLayout({ slides: 3, pages: [['ideas', 'ideas', 'bogus'], ['plan'], null] });
  assert.deepEqual(norm, {
    slides: 3,
    pages: [['ideas'], ['plan'], []],
    sizes: base.sizes,
    calMode: 'month',
    emailCount: 10,
    clockStyle: 'ios',
    clockTime: '12h',
    clockDate: 'long',
    clockSeconds: false,
    clockFont: 'default',
    weatherMode: 'todayTomorrow',
    weatherPlace: DEFAULT_WEATHER_PLACE,
    weatherUnit: 'f',
  });
  assert.deepEqual(normalizeDashLayout(null), base);
  assert.equal(normalizeDashLayout({ slides: 9, pages: [['ideas']] }).slides, 1);

  let layout = moveWidget(base, 'plan', -1);
  assert.deepEqual(layout.pages[0].slice(0, 4), ['ideas', 'calendarMini', 'plan', 'due']);
  layout = moveWidget(layout, 'plan', 1);
  assert.deepEqual(layout.pages[0].slice(0, 4), ['ideas', 'calendarMini', 'due', 'plan']);
  layout = moveWidget(base, 'ideas', -1);
  assert.deepEqual(layout.pages[0][0], 'ideas');

  const shifted = shiftWidget(base, 'ideas', 1);
  assert.ok(!shifted.pages[0].includes('ideas'));
  assert.equal(shifted.pages[1][shifted.pages[1].length - 1], 'ideas');
  assert.deepEqual(shiftWidget(base, 'ideas', -1).pages, base.pages);

  let hidden = removeWidget(base, 'calendarMonth');
  assert.ok(missingWidgets(hidden).some((w) => w.id === 'calendarMonth'));
  hidden = addWidget(hidden, 'calendarMonth', 0);
  assert.ok(hidden.pages[0].includes('calendarMonth'));
  assert.deepEqual(addWidget(hidden, 'calendarMonth', 0), hidden);

  const one = setSlideCount(base, 1);
  assert.equal(one.slides, 1);
  assert.equal(one.pages.length, 1);
  assert.equal(placedWidgets(one).length, DASH_WIDGETS.length);
  const three = setSlideCount(one, 3);
  assert.equal(three.slides, 3);
  assert.deepEqual(three.pages[1], []);
  assert.equal(placedWidgets(three).length, DASH_WIDGETS.length);

  // Tile sizes: defaults give timer and capture a quarter width, due next a half.
  assert.deepEqual(base.sizes.ideas, { w: 6, h: 0 });
  assert.deepEqual(base.sizes.timer, { w: 6, h: 0 });
  assert.deepEqual(base.sizes.capture, { w: 6, h: 0 });
  assert.deepEqual(base.sizes.due, { w: 12, h: 0 });
  assert.deepEqual(base.sizes.calendarMini, { w: 6, h: 0 });
  assert.equal(widthLabel(3), '1/8');
  assert.equal(widthLabel(6), '1/4');
  assert.equal(widthLabel(12), '1/2');
  assert.equal(widthLabel(24), 'Full');
  assert.equal(heightLabel(0), 'snug');
  assert.equal(heightLabel(2), '+2 longer');
  assert.equal(heightLabel(-1), '1 shorter');

  const rawSizes = normalizeDashLayout({ pages: base.pages, sizes: { ideas: { w: 99, h: 99 }, due: { w: 1, h: -99 } } });
  assert.deepEqual(rawSizes.sizes.ideas, { w: 24, h: HEIGHT_MAX });
  assert.deepEqual(rawSizes.sizes.due, { w: 6, h: HEIGHT_MIN });
  assert.deepEqual(rawSizes.sizes.timer, { w: 6, h: 0 });

  let resized = resizeWidget(base, 'timer', 'w', 1);
  assert.equal(widgetSize(resized, 'timer').w, 8);
  resized = resizeWidget(resized, 'timer', 'w', 1);
  assert.equal(widgetSize(resized, 'timer').w, 9);
  resized = resizeWidget(resized, 'timer', 'w', -1);
  assert.equal(widgetSize(resized, 'timer').w, 8);
  resized = resizeWidget(base, 'timer', 'w', -1);
  assert.equal(widgetSize(resized, 'timer').w, 5);
  for (let i = 0; i < 5; i += 1) resized = resizeWidget(resized, 'timer', 'w', -1);
  assert.equal(widgetSize(resized, 'timer').w, WIDGET_MIN_W);
  resized = resizeWidget(base, 'capture', 'w', 1);
  resized = resizeWidget(resized, 'capture', 'h', 1);
  resized = resizeWidget(resized, 'capture', 'h', 1);
  assert.deepEqual(widgetSize(resized, 'capture'), { w: 8, h: 2 });
  resized = resizeWidget(resized, 'capture', 'h', -1);
  assert.deepEqual(widgetSize(resized, 'capture'), { w: 8, h: 1 });
  for (let i = 0; i < 20; i += 1) resized = resizeWidget(resized, 'capture', 'h', -1);
  assert.equal(widgetSize(resized, 'capture').h, HEIGHT_MIN);
  for (let i = 0; i < 40; i += 1) resized = resizeWidget(resized, 'capture', 'h', 1);
  assert.equal(widgetSize(resized, 'capture').h, HEIGHT_MAX);
  assert.equal(resizeWidget(base, 'missing', 'w', 1).sizes.ideas.w, 6);

  // Sizes survive moves, screen shifts, slide count changes and removal.
  const sized = resizeWidget(resizeWidget(base, 'due', 'h', 1), 'plan', 'w', 1);
  assert.deepEqual(widgetSize(shiftWidget(sized, 'plan', 1), 'plan'), { w: 15, h: 0 });
  assert.deepEqual(widgetSize(moveWidget(sized, 'due', -1), 'due'), { w: 12, h: 1 });
  assert.deepEqual(widgetSize(setSlideCount(sized, 1), 'due'), { w: 12, h: 1 });
  const removed = removeWidget(sized, 'due');
  assert.deepEqual(widgetSize(addWidget(removed, 'due', 0), 'due'), { w: 12, h: 1 });
  assert.deepEqual(widgetSize(normalizeDashLayout({ pages: base.pages, sizes: { timer: { w: 8, h: 2 } } }), 'timer'), { w: 8, h: 2 });

  const store = { data: {}, getItem(k) { return Object.prototype.hasOwnProperty.call(this.data, k) ? this.data[k] : null; }, setItem(k, v) { this.data[k] = String(v); }, removeItem(k) { delete this.data[k]; } };
  assert.equal(base.calMode, 'month');
  assert.deepEqual(DASH_CAL_MODES, ['month', 'week', 'day']);
  const withMode = setDashCalMode(three, 'week');
  assert.equal(withMode.calMode, 'week');
  assert.equal(setSlideCount(withMode, 1).calMode, 'week');
  assert.equal(resizeWidget(withMode, 'plan', 'w', 1).calMode, 'week');
  assert.equal(normalizeDashLayout({ pages: base.pages, calMode: 'day' }).calMode, 'day');
  assert.equal(normalizeDashLayout({ pages: base.pages, calMode: 'bad' }).calMode, 'month');
  assert.equal(normalizeDashLayout({ pages: base.pages, emailCount: 20 }).emailCount, 20);
  assert.equal(normalizeDashLayout({ pages: base.pages, emailCount: 7 }).emailCount, 10);
  const withEmails = setDashEmailCount(three, '30');
  assert.equal(withEmails.emailCount, 30);
  assert.equal(setDashEmailCount(withEmails, 15).emailCount, 15);
  assert.equal(setDashEmailCount(withEmails, 99).emailCount, 10);
  assert.equal(setSlideCount(withEmails, 1).emailCount, 30);
  assert.equal(resizeWidget(withEmails, 'plan', 'w', 1).emailCount, 30);
  assert.equal(setDashCalMode(withEmails, 'week').emailCount, 30);

  // Clock and weather settings validate, persist and survive other layout edits.
  const rawSettings = normalizeDashLayout({ pages: base.pages, clockStyle: 'android', clockTime: '24h', clockDate: 'dmy', clockSeconds: true, clockFont: 'serif', weatherMode: '14day', weatherUnit: 'c' });
  assert.equal(rawSettings.clockStyle, 'android');
  assert.equal(rawSettings.clockTime, '24h');
  assert.equal(rawSettings.clockDate, 'dmy');
  assert.equal(rawSettings.clockSeconds, true);
  assert.equal(rawSettings.clockFont, 'serif');
  assert.equal(rawSettings.weatherMode, '14day');
  assert.equal(rawSettings.weatherUnit, 'c');
  const badSettings = normalizeDashLayout({ pages: base.pages, clockStyle: 'bad', clockTime: 'bad', weatherUnit: 'kelvin', clockDate: 'bad', clockSeconds: 'yes', clockFont: 'bad', weatherMode: 'bad' });
  assert.equal(badSettings.clockStyle, 'ios');
  assert.equal(badSettings.clockTime, '12h');
  assert.equal(badSettings.clockDate, 'long');
  assert.equal(badSettings.clockSeconds, false);
  assert.equal(badSettings.clockFont, 'default');
  assert.equal(badSettings.weatherMode, 'todayTomorrow');
  assert.equal(badSettings.weatherUnit, 'f');
  const withClock = setDashClock(withEmails, { style: 'analogLarge', time: '24h', date: 'mdy', seconds: true, font: 'hand' });
  assert.equal(withClock.clockStyle, 'analogLarge');
  assert.equal(withClock.clockTime, '24h');
  assert.equal(withClock.clockDate, 'mdy');
  assert.equal(withClock.clockSeconds, true);
  assert.equal(withClock.clockFont, 'hand');
  assert.equal(withClock.emailCount, 30);
  assert.equal(withClock.weatherMode, 'todayTomorrow');
  assert.equal(setDashClock(withClock, { style: 'bogus', time: 'bogus', date: 'bogus', font: 'bogus' }).clockStyle, 'analogLarge');
  assert.equal(setDashClock(withClock, { style: 'bogus', font: 'bogus' }).clockFont, 'hand');
  assert.equal(setDashClock(withClock, { seconds: false }).clockSeconds, false);
  const withWeather = setDashWeatherMode(withClock, '14day');
  assert.equal(withWeather.weatherMode, '14day');
  assert.equal(withWeather.clockStyle, 'analogLarge');
  assert.equal(withWeather.clockFont, 'hand');
  assert.equal(setDashWeatherMode(withWeather, 'bogus').weatherMode, 'todayTomorrow');
  assert.equal(setSlideCount(withWeather, 1).weatherMode, '14day');
  assert.equal(setSlideCount(withWeather, 1).clockStyle, 'analogLarge');
  assert.equal(setSlideCount(withWeather, 1).clockFont, 'hand');
  assert.equal(setSlideCount(withWeather, 1).clockSeconds, true);
  assert.equal(resizeWidget(withWeather, 'plan', 'w', 1).clockDate, 'mdy');
  assert.equal(setDashCalMode(withWeather, 'week').weatherMode, '14day');
  const withUnit = setDashWeatherUnit(withWeather, 'c');
  assert.equal(withUnit.weatherUnit, 'c');
  assert.equal(withUnit.weatherMode, '14day');
  assert.equal(withUnit.clockStyle, 'analogLarge');
  assert.equal(withUnit.clockFont, 'hand');
  assert.equal(setSlideCount(withUnit, 1).weatherUnit, 'c');
  assert.equal(resizeWidget(withUnit, 'plan', 'w', 1).weatherUnit, 'c');
  assert.equal(setDashWeatherMode(withUnit, '5day').weatherUnit, 'c');
  assert.equal(setDashWeatherPlace(withUnit, { id: 'geo-2', name: 'Austin, Texas', lat: 30.27, lon: -97.74 }).weatherUnit, 'c');
  assert.equal(setDashWeatherUnit(withUnit, 'kelvin').weatherUnit, 'f');
  // Corner-style exact sizes and drag placement.
  const corner = setWidgetSize(base, 'timer', { w: 5, h: 2 });
  assert.deepEqual(widgetSize(corner, 'timer'), { w: 5, h: 2 });
  assert.deepEqual(widgetSize(setWidgetSize(corner, 'timer', { w: 99, h: -99 }), 'timer'), { w: 24, h: HEIGHT_MIN });
  assert.deepEqual(widgetSize(setWidgetSize(corner, 'timer', { w: 1, h: 99 }), 'timer'), { w: 3, h: HEIGHT_MAX });
  assert.deepEqual(widgetSize(setWidgetSize(base, 'weather', { w: 1, h: 2 }), 'weather'), { w: 6, h: 2 });
  assert.deepEqual(widgetSize(setWidgetSize(corner, 'missing', { w: 5, h: 2 }), 'timer'), { w: 5, h: 2 });
  assert.equal(widgetSize(setSlideCount(corner, 1), 'timer').w, 5);
  assert.equal(widgetSize(resizeWidget(corner, 'plan', 'w', 1), 'plan').w, 15);
  const placed = placeWidget(base, 'weather', 0, 'plan');
  assert.equal(placed.pages[0].indexOf('weather'), placed.pages[0].indexOf('plan') - 1);
  assert.equal(placed.pages[0].filter((id) => id === 'weather').length, 1);
  const movedPage = placeWidget(placed, 'weather', 1, 'emails');
  assert.ok(!movedPage.pages[0].includes('weather'));
  assert.equal(movedPage.pages[1][movedPage.pages[1].indexOf('emails') - 1], 'weather');
  assert.equal(placeWidget(movedPage, 'weather', 1, null).pages[1].slice(-1)[0], 'weather');
  // Column-aware dense packing: saved columns keep tiles in place on drop.
  const sixCols = packGrid(['a', 'b', 'c', 'd', 'e'], { a: { w: 6, h: 1 }, b: { w: 6, h: 1 }, c: { w: 6, h: 1 }, d: { w: 6, h: 1 }, e: { w: 6, h: 1 } });
  assert.deepEqual(sixCols, { a: { x: 0, row: 0 }, b: { x: 6, row: 0 }, c: { x: 12, row: 0 }, d: { x: 18, row: 0 }, e: { x: 0, row: 1 } });
  const colDims = {
    a: { w: 6, h: 10, x: 0 }, b: { w: 6, h: 10, x: 6 }, c: { w: 6, h: 10, x: 12 }, d: { w: 6, h: 10, x: 18 },
    e: { w: 6, h: 5, x: 12 }, f: { w: 6, h: 7, x: 0 },
  };
  const packed = packGrid(['a', 'b', 'c', 'd', 'e', 'f'], colDims);
  assert.deepEqual(packed.c, { x: 12, row: 0 });
  assert.deepEqual(packed.e, { x: 12, row: 10 });
  assert.deepEqual(packed.f, { x: 0, row: 10 });
  // Move f into column 12 after c; other columns keep their tiles in place.
  const colMove = { ...colDims, f: { w: 6, h: 7, x: 12 } };
  const afterMove = packGrid(['a', 'b', 'c', 'f', 'd', 'e'], colMove);
  assert.deepEqual(afterMove.f, { x: 12, row: 10 });
  assert.deepEqual(afterMove.e, { x: 12, row: 17 });
  assert.deepEqual(afterMove.a, { x: 0, row: 0 });
  assert.deepEqual(afterMove.b, { x: 6, row: 0 });
  assert.deepEqual(afterMove.d, { x: 18, row: 0 });
  assert.equal(packGrid(['a'], { a: { w: 3, h: 2, x: 23 } }).a.x, 21);
  assert.deepEqual(packGrid([], {}), {});
  const pinned = setWidgetColumn(base, 'weather', 18);
  assert.equal(widgetSize(pinned, 'weather').x, 18);
  assert.equal(widgetSize(pinned, 'weather').w, 12);
  assert.equal(widgetSize(setWidgetSize(pinned, 'weather', { w: 8, h: 2 }), 'weather').x, 18);
  assert.equal(widgetSize(resizeWidget(pinned, 'weather', 'h', 1), 'weather').x, 18);
  assert.equal(widgetSize(setWidgetColumn(base, 'weather', 'bad'), 'weather').x, undefined);
  assert.equal(widgetSize(setWidgetColumn(base, 'weather', 99), 'weather').x, 23);
  assert.equal(normalizeDashLayout({ pages: base.pages, sizes: { weather: { w: 12, h: 0, x: 99 } } }).sizes.weather.x, 23);
  assert.equal(normalizeDashLayout({ pages: base.pages, sizes: { weather: { w: 6, h: 0, x: 'bad' } } }).sizes.weather.x, undefined);
  assert.equal(loadDashLayout(store).sizes.weather.x, undefined);
  assert.equal(normalizeDashLayout({ pages: base.pages, sizes: { weather: { w: 12, h: 0, x: 'bad' } } }).sizes.weather.x, undefined);
  const denver = setDashWeatherPlace(base, { id: 'geo-1', name: 'Denver, Colorado', lat: 39.73915, lon: -104.9847 });
  assert.equal(denver.weatherPlace.name, 'Denver, Colorado');
  assert.equal(setDashWeatherPlace(base, { lat: 'bad', lon: 2 }).weatherPlace.id, DEFAULT_WEATHER_PLACE.id);
  assert.equal(setDashWeatherPlace(base, { lat: 200, lon: 2 }).weatherPlace.name, DEFAULT_WEATHER_PLACE.name);
  assert.deepEqual(loadDashLayout(store), base);
  saveDashLayout(withEmails, store);
  assert.deepEqual(loadDashLayout(store), withEmails);
  saveDashLayout(denver, store);
  assert.equal(loadDashLayout(store).weatherPlace.name, 'Denver, Colorado');
  saveDashLayout(withUnit, store);
  assert.equal(loadDashLayout(store).weatherUnit, 'c');
  saveDashLayout(pinned, store);
  assert.equal(loadDashLayout(store).sizes.weather.x, 18);
  saveDashLayout(withMode, store);
  assert.equal(store.data[DASH_KEY], JSON.stringify({ ...withMode, v: DASH_VERSION }));
  assert.deepEqual(loadDashLayout(store), withMode);
  store.data[DASH_KEY] = '{bad json';
  assert.deepEqual(loadDashLayout(store), base);

  // An old sessionStorage layout moves to localStorage on the next load.
  const local = { data: {}, getItem(k) { return Object.prototype.hasOwnProperty.call(this.data, k) ? this.data[k] : null; }, setItem(k, v) { this.data[k] = String(v); }, removeItem(k) { delete this.data[k]; } };
  const oldSession = { data: { [DASH_KEY]: JSON.stringify({ ...three, v: DASH_VERSION }) }, getItem(k) { return Object.prototype.hasOwnProperty.call(this.data, k) ? this.data[k] : null; }, setItem(k, v) { this.data[k] = String(v); }, removeItem(k) { delete this.data[k]; } };
  const oldLocal = globalThis.localStorage;
  const oldSessionStorage = globalThis.sessionStorage;
  try {
    globalThis.localStorage = local;
    globalThis.sessionStorage = oldSession;
    assert.deepEqual(loadDashLayout(), three);
    assert.deepEqual(JSON.parse(local.data[DASH_KEY]), { ...three, v: DASH_VERSION });
    assert.equal(oldSession.data[DASH_KEY], undefined);
  } finally {
    globalThis.localStorage = oldLocal;
    globalThis.sessionStorage = oldSessionStorage;
  }
});

test('dashboard layout: older saves gain the new note tiles on screen 1', () => {
  const makeStore = (value) => ({
    data: { [DASH_KEY]: JSON.stringify(value) },
    getItem(k) { return Object.prototype.hasOwnProperty.call(this.data, k) ? this.data[k] : null; },
    setItem(k, v) { this.data[k] = String(v); },
    removeItem(k) { delete this.data[k]; },
  });

  const oldStore = makeStore({ slides: 2, pages: [['ideas', 'plan'], ['library']], sizes: { plan: { w: 8, h: 1, x: 3 } }, calMode: 'day' });
  const migrated = loadDashLayout(oldStore);
  assert.deepEqual(migrated.pages[0], ['ideas', 'plan', 'todos', 'loose', 'checklists', 'needed', 'timeDate', 'weather', 'calculator']);
  assert.deepEqual(migrated.pages[1], ['library', 'emails']);
  assert.deepEqual(migrated.pages[2], LAUNCH_WIDGETS);
  assert.equal(migrated.slides, 3);
  assert.deepEqual(migrated.sizes.plan, { w: 16, h: 2, x: 6 });
  assert.equal(migrated.sizes.todos.w, 8);
  assert.equal(migrated.sizes.calculator.w, 6);
  assert.equal(migrated.calMode, 'day');
  assert.equal(migrated.clockStyle, 'ios');
  assert.equal(migrated.weatherMode, 'todayTomorrow');
  assert.equal(JSON.parse(oldStore.data[DASH_KEY]).v, DASH_VERSION);
  assert.deepEqual(loadDashLayout(oldStore), migrated);

  // A save that already has one new tile keeps it in place and gains the rest.
  const partial = makeStore({ slides: 1, pages: [['loose', 'ideas']] });
  assert.deepEqual(loadDashLayout(partial).pages[0], ['loose', 'ideas', 'todos', 'checklists', 'needed', 'timeDate', 'weather', 'emails', 'calculator']);
  assert.deepEqual(loadDashLayout(partial).pages[1], LAUNCH_WIDGETS);
  assert.equal(loadDashLayout(partial).slides, 2);

  // Version 6 saves already use 24 columns: keep sizes and add the calculator.
  const v6Store = makeStore({ slides: 1, pages: [['timer', 'capture']], sizes: { timer: { w: 3, h: 0, x: 0 }, capture: { w: 6, h: 0 } }, v: 6 });
  const v6 = loadDashLayout(v6Store);
  assert.deepEqual(v6.sizes.timer, { w: 3, h: 0, x: 0 });
  assert.deepEqual(v6.sizes.capture, { w: 6, h: 0 });
  assert.deepEqual(v6.pages[0], ['timer', 'capture', 'calculator', 'todos', 'loose', 'checklists', 'needed', 'timeDate', 'weather', 'emails']);
  assert.deepEqual(v6.pages[1], LAUNCH_WIDGETS);
  assert.equal(JSON.parse(v6Store.data[DASH_KEY]).v, DASH_VERSION);
  assert.deepEqual(loadDashLayout(v6Store), v6);

  // A save at the current version is never changed or rescaled.
  const current = makeStore({ slides: 3, pages: [['ideas'], ['plan'], []], sizes: { timer: { w: 3, h: 0, x: 6 } }, v: DASH_VERSION });
  assert.deepEqual(loadDashLayout(current).pages, [['ideas'], ['plan'], []]);
  assert.deepEqual(loadDashLayout(current).sizes.timer, { w: 3, h: 0, x: 6 });
});

test('calculator: Google-style keys, arithmetic, percent, sign, repeat equals and errors', () => {
  assert.deepEqual(calcInitial(), {
    display: '0', expression: '', acc: null, op: null, overwrite: true, lastOp: null, lastOperand: null, error: false,
  });
  const run = (...keys) => {
    let s = calcInitial();
    for (const key of keys) s = calcPress(s, key);
    return s;
  };
  assert.ok(CALC_KEYS.some((k) => k.key === 'equals' && k.label === '='));
  assert.equal(CALC_KEYS.length, 20);
  assert.equal(formatCalcNumber(0.1 + 0.2), '0.3');
  assert.equal(formatCalcNumber(1 / 3), '0.333333333333');
  assert.equal(formatCalcNumber(-0), '0');
  assert.equal(formatCalcNumber(1e12), '1e12');
  assert.equal(formatCalcNumber(NaN), null);

  let s = run('1', '2', 'decimal', '5', 'add', '7');
  assert.equal(s.display, '7');
  assert.equal(s.expression, '12.5 +');
  s = calcPress(s, 'equals');
  assert.equal(s.display, '19.5');
  assert.equal(s.expression, '12.5 + 7 =');
  s = calcPress(s, 'equals');
  assert.equal(s.display, '26.5');
  assert.equal(s.expression, '19.5 + 7 =');
  s = calcPress(s, 'equals');
  assert.equal(s.display, '33.5');

  assert.equal(run('9', 'multiply', '9', 'equals').display, '81');
  assert.equal(run('8', 'divide', '2', 'equals').display, '4');
  assert.equal(run('9', 'subtract', '1', '2', 'equals').display, '-3');
  assert.equal(run('5', 'add', 'multiply', '2', 'equals').display, '10');
  assert.equal(run('decimal', '5', 'equals').display, '0.5');
  assert.equal(run('0', '0', '7').display, '7');
  assert.equal(run('1', '2', '3', 'back').display, '12');
  assert.equal(run('1', '2', '3', 'back', 'back', 'back', 'back').display, '0');
  assert.equal(run('5', 'equals', 'back').display, '0');
  assert.equal(run('1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '1', '2', '3', '4', '5', '6').display, '12345678901234');

  assert.equal(run('7', 'sign').display, '-7');
  assert.equal(run('7', 'sign', 'sign').display, '7');
  assert.equal(run('0', 'sign').display, '0');
  assert.equal(run('1', 'add', '2', 'sign', 'equals').display, '-1');

  s = run('5', '0', 'add', '1', '0', 'percent');
  assert.equal(s.display, '5');
  assert.equal(s.expression, '50 + 10%');
  s = calcPress(s, 'equals');
  assert.equal(s.display, '55');
  assert.equal(s.expression, '50 + 10% =');
  s = run('2', '0', '0', 'multiply', '1', '0', 'percent', 'equals');
  assert.equal(s.display, '20');
  assert.equal(s.expression, '200 × 10% =');
  assert.equal(run('5', '0', 'percent').display, '0.5');

  s = run('9', 'divide', '0', 'equals');
  assert.equal(s.display, 'Error');
  assert.equal(s.expression, 'Cannot divide by 0');
  assert.equal(s.error, true);
  assert.equal(calcPress(s, 'clear').display, '0');
  s = calcPress(s, '5');
  assert.equal(s.display, '5');
  assert.equal(s.error, false);

  const norm = normalizeCalcState({ display: '12', expression: 'x', acc: 'bad', op: 'bad', overwrite: false });
  assert.equal(norm.acc, null);
  assert.equal(norm.op, null);
  assert.equal(norm.overwrite, false);
  assert.deepEqual(normalizeCalcState(null), calcInitial());

  assert.equal(calcKeyFromKeyboard('7'), '7');
  assert.equal(calcKeyFromKeyboard('.'), 'decimal');
  assert.equal(calcKeyFromKeyboard('+'), 'add');
  assert.equal(calcKeyFromKeyboard('-'), 'subtract');
  assert.equal(calcKeyFromKeyboard('*'), 'multiply');
  assert.equal(calcKeyFromKeyboard('/'), 'divide');
  assert.equal(calcKeyFromKeyboard('%'), 'percent');
  assert.equal(calcKeyFromKeyboard('Enter'), 'equals');
  assert.equal(calcKeyFromKeyboard('Backspace'), 'back');
  assert.equal(calcKeyFromKeyboard('Delete'), 'clear');
  assert.equal(calcKeyFromKeyboard('Escape'), null);
  assert.equal(calcKeyFromKeyboard('a'), null);
});

test('touch planning: snap, timeline patch and overlap warning', () => {
  assert.equal(snapMinutes(67), 60);
  assert.equal(snapMinutes(68), 75);
  assert.equal(snapMinutes(-5), 0);
  assert.equal(snapMinutes(2000), 1440);
  assert.equal(timeFromMinutes(9 * 60 + 15), '09:15');
  assert.equal(timeFromMinutes(24 * 60), '23:59');

  const evItem = {
    id: 'event:ev1', refType: 'event', refId: 'ev1', title: 'Study group', start: '2026-12-15', end: '2026-12-16', time: '16:00',
    item: { id: 'ev1', title: 'Study group', date: '2026-12-15', endDate: '2026-12-16', start: '16:00', end: '17:30' },
  };
  assert.deepEqual(itemTimeRange(evItem), { start: 960, end: 1050 });
  assert.deepEqual(timelinePatch(evItem, { day: '2026-12-15', startMin: 16 * 60 + 15, endMin: 17 * 60 + 45 }), {
    date: '2026-12-15', endDate: '2026-12-16', start: '16:15', end: '17:45',
  });
  assert.deepEqual(timelinePatch(evItem, { day: '2026-12-16', startMin: 16 * 60, endMin: 17 * 60 + 30 }), {
    date: '2026-12-16', endDate: '2026-12-17', start: '16:00', end: '17:30',
  });

  const taskItem = {
    id: 'task:t1', refType: 'task', refId: 't1', title: 'Lab report', start: '2026-12-15', end: '2026-12-15', time: '17:00',
    item: { id: 't1', title: 'Lab report', due: '2026-12-15', time: '17:00' },
  };
  assert.deepEqual(timelinePatch(taskItem, { day: '2026-12-18', startMin: 17 * 60 + 30, endMin: 19 * 60 }), {
    start: '', due: '2026-12-18', time: '17:30', end: '19:00',
  });
  assert.deepEqual(timelinePatch({ ...taskItem, start: '2026-12-14', end: '2026-12-15' }, { day: '2026-12-15' }), {
    start: '2026-12-14', due: '2026-12-15', time: '17:00', end: '17:30',
  });

  const moved = { ...taskItem, time: '16:00', item: { ...taskItem.item, time: '16:00', end: '17:00' } };
  const items = [moved, evItem, { id: 'task:t2', refType: 'task', title: 'Later', start: '2026-12-15', end: '2026-12-15', time: '20:00', item: { id: 't2', title: 'Later', due: '2026-12-15', time: '20:00' } }];
  const hits = timelineOverlaps(items, moved.id);
  assert.equal(hits.length, 1);
  assert.equal(hits[0].title, 'Study group');
  assert.equal(timelineOverlaps(items, 'task:t2').length, 0);
});

test('loose item edit: title and day update in a normalized library', () => {
  const seed = makeSeed();
  const loose = libraryLadder(seed.syncraft).lists.loose[0];
  assert.ok(loose);
  const before = calendarItems(seed).find((it) => it.id === `loose:${loose.id}`);
  assert.ok(before);
  const next = updateLibraryCard(seed.syncraft, loose.id, { title: 'Renamed loose item', createdAt: '2026-12-18T12:00:00.000Z' });
  assert.ok(next);
  const state = { ...seed, syncraft: next };
  const after = calendarItems(state).find((it) => it.id === `loose:${loose.id}`);
  assert.equal(after.title, 'Renamed loose item');
  assert.equal(after.start, '2026-12-18');
  assert.equal(updateLibraryCard(seed.syncraft, 'missing', { title: 'Nope' }), null);
});

test('calendar: every Syncraft library card sits on its creation day', () => {
  const seed = makeSeed(T);
  const cards = libraryCards(seed.syncraft, 'all', 0);
  const items = calendarItems(seed);
  const cardItems = items.filter((it) => it.refType === 'loose');
  assert.equal(cardItems.length, cards.filter((c) => c.createdAt).length);
  const grouped = cards.find((c) => c.parentId);
  const inbox = cards.find((c) => c.isInbox);
  assert.ok(grouped && inbox);
  for (const card of [grouped, inbox]) {
    const it = items.find((x) => x.id === `loose:${card.id}`);
    assert.ok(it, `calendar item for ${card.title}`);
    assert.equal(it.cat, 'loose');
    assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(it.start));
    assert.ok(it.subtitle.includes(card.typeLabel));
  }
});

test('stat tiles: clickable targets, edits, add and remove, and saved connections', () => {
  const base = defaultStatLinks();
  assert.equal(base.length, STAT_BUILTINS.length);
  assert.equal(base.length, 16);
  assert.deepEqual(base[0], { id: 'focus', label: 'Focus today', target: 'view:timer' });
  assert.deepEqual(base.find((t) => t.id === 'workbench'), { id: 'workbench', label: 'Workbench', target: 'ladder:workbench' });
  assert.deepEqual(base.find((t) => t.id === 'boards'), { id: 'boards', label: 'Boards', target: 'ladder:boards' });
  assert.deepEqual(base.find((t) => t.id === 'resting'), { id: 'resting', label: 'Resting', target: 'ladder:resting' });
  assert.deepEqual(base.find((t) => t.id === 'thoughts'), { id: 'thoughts', label: 'Thoughts', target: 'spot:ideas' });
  assert.deepEqual(base.find((t) => t.id === 'flashcards'), { id: 'flashcards', label: 'Flashcards due', target: 'view:flashcards' });
  for (const tile of base) assert.ok(statTarget(tile.target), `${tile.id} needs a valid target`);
  assert.ok(STAT_TARGETS.some((t) => t.id === 'view:tasks' && t.kind === 'page'));
  assert.ok(STAT_TARGETS.some((t) => t.id === 'spot:library' && t.kind === 'spot'));
  assert.ok(STAT_TARGETS.some((t) => t.id === 'ladder:boards' && t.kind === 'ladder'));
  assert.equal(statTargetLabel('ladder:shelves'), 'Library · Shelves');
  assert.equal(statTargetLabel('view:timer'), 'Focus timer');
  assert.equal(statTargetLabel('missing'), 'Not connected');
  assert.equal(statTarget('view:missing'), null);

  let tiles = setStatTarget(base, 'tasks', 'view:calendar');
  assert.equal(tiles.find((t) => t.id === 'tasks').target, 'view:calendar');
  assert.equal(setStatTarget(tiles, 'tasks', 'bad:target').find((t) => t.id === 'tasks').target, 'view:calendar');
  tiles = setStatLabel(tiles, 'tasks', '  My   tasks  ');
  assert.equal(tiles.find((t) => t.id === 'tasks').label, 'My tasks');
  assert.equal(normalizeStatLinks(setStatLabel(tiles, 'tasks', '   ')).find((t) => t.id === 'tasks').label, 'My tasks');
  assert.equal(setStatLabel(tiles, 'missing', 'Nope').find((t) => t.id === 'missing'), undefined);

  tiles = addStatTile(tiles, { label: 'Study timer', target: 'view:timer' });
  const custom = tiles[tiles.length - 1];
  assert.ok(custom.id.startsWith('c-'));
  assert.deepEqual({ label: custom.label, target: custom.target }, { label: 'Study timer', target: 'view:timer' });
  tiles = addStatTile(tiles, { label: '', target: 'bad:target' });
  assert.equal(tiles[tiles.length - 1].label, 'Shortcut');
  assert.equal(tiles[tiles.length - 1].target, 'view:tasks');
  tiles = removeStatTile(tiles, custom.id);
  assert.equal(tiles.some((t) => t.id === custom.id), false);
  assert.equal(removeStatTile(base, 'deadline').length, base.length - 1);

  const norm = normalizeStatLinks([null, { id: 'focus', label: 'A', target: 'view:notes' }, { id: 'focus', label: 'Dup', target: 'view:tasks' }, { id: 'bad id!', label: 'X', target: 'view:tasks' }, { id: 'c-ok', label: '', target: 'nope' }, { id: 'c-ok', label: 'Dup', target: 'view:tasks' }]);
  assert.deepEqual(norm, [
    { id: 'focus', label: 'A', target: 'view:notes' },
    { id: 'c-ok', label: 'Shortcut', target: 'view:today' },
  ]);
  assert.deepEqual(normalizeStatLinks(null), base);
  assert.deepEqual(normalizeStatLinks([]), []);

  const store = { data: {}, getItem(k) { return Object.prototype.hasOwnProperty.call(this.data, k) ? this.data[k] : null; }, setItem(k, v) { this.data[k] = String(v); } };
  assert.deepEqual(loadStatLinks(store), base);
  saveStatLinks(norm, store);
  assert.deepEqual(JSON.parse(store.data[STAT_KEY]).tiles, norm);
  assert.deepEqual(loadStatLinks(store), norm);
  store.data[STAT_KEY] = JSON.stringify([{ id: 'focus', label: 'Mine', target: 'view:timer' }]);
  const migrated = loadStatLinks(store);
  assert.equal(migrated.length, 9);
  assert.equal(migrated[0].label, 'Mine');
  assert.ok(migrated.some((t) => t.id === 'workbench' && t.target === 'ladder:workbench'));
  assert.ok(migrated.some((t) => t.id === 'resting' && t.target === 'ladder:resting'));
  store.data[STAT_KEY] = '{bad json';
  assert.deepEqual(loadStatLinks(store), base);
  store.data[STAT_KEY] = '{"nope":1}';
  assert.deepEqual(loadStatLinks(store), base);
});

test('syncraft library: normalization handles malformed data and safe ids', () => {
  const empty = normalizeLibrary(null);
  assert.deepEqual(empty.binders, []);
  assert.deepEqual(empty.notebooks, []);
  assert.deepEqual(empty.inbox.notes, []);
  const summary = librarySummary(null);
  assert.equal(summary.cards, 0);
  assert.equal(summary.checksTotal, 0);
  assert.equal(summary.tagCount, 0);

  const raw = {
    binders: [{ id: 's1', name: 'Studio', color: '#112233' }, null, { name: '' }],
    notebooks: [
      {
        id: 'nb1', name: 'Book', binderId: 's1',
        sections: [{
          name: 'Sec',
          pages: [{
            name: 'Page', updatedAt: 'not-a-date',
            notes: [
              {
                id: 'c1', title: ' Card ', tags: 'a, A, b, c, d, e, f, g, h, i',
                todos: [{ text: 'One', done: true, due: '2026-12-20' }, { text: '' }, 'Two'],
                list: { items: [{ id: 'l1', text: 'List one', done: false, due: '2026-12-21' }] },
                restedAt: 'not-a-time', capture: { type: 'Link', form: 'Library' },
                updatedAt: '2026-12-15T10:00:00.000Z',
              },
              { id: 'g1', class: 'index' },
              { id: 'c1', title: 'Duplicate id' },
              null,
            ],
          }],
        }],
      },
      { id: 'nb2', name: 'Loose', binderId: 'missing', sections: [] },
    ],
    inbox: { notes: [{ id: 'i1', text: 'Inbox thought\nsecond line' }, 'bad'] },
    deleted: [{ id: 'd1', label: 'Old', kind: 'card', at: '2026-12-14T09:00:00.000Z' }, null],
  };
  const lib = normalizeLibrary(raw);
  assert.equal(lib.binders.length, 2);
  assert.equal(lib.binders[1].id, 'shelf-2');
  assert.equal(lib.notebooks.length, 2);
  const page = lib.notebooks[0].sections[0].pages[0];
  assert.equal(page.updatedAt, '2026-12-15T10:00:00.000Z');
  assert.equal(page.notes.length, 3);
  assert.equal(page.notes[0].title, 'Card');
  assert.deepEqual(page.notes[0].tags, ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']);
  assert.equal(page.notes[0].restedAt, null);
  assert.equal(page.notes[1].title, 'Untitled group');
  assert.notEqual(page.notes[2].id, 'c1');
  assert.equal(cardTypeLabel(page.notes[0]), 'Link');
  assert.equal(cardFormLabel(page.notes[0]), 'Library');
  const checks = cardChecklist(page.notes[0]);
  assert.equal(checks.total, 3);
  assert.equal(checks.done, 1);
  assert.equal(checks.open, 2);
  assert.equal(checks.next, 'Two');
  assert.equal(page.notes[0].todos[0].due, '2026-12-20');
  assert.equal(page.notes[0].todos[1].due, '');
  assert.equal(page.notes[0].list.items[0].due, '2026-12-21');
  assert.equal(checks.items[0].due, '2026-12-20');
  assert.equal(cleanDue('2026-12-20'), '2026-12-20');
  assert.equal(cleanDue('2026-02-30'), '');
  assert.equal(cleanDue('soon'), '');
  assert.equal(cardTypeLabel({ kind: 'doc' }), 'Document');
  assert.equal(cardTypeLabel({ class: 'index' }), 'Group');
  assert.equal(cardFormLabel({ kind: 'list' }), 'Outline');
  assert.equal(lib.inbox.notes.length, 1);
  assert.equal(lib.inbox.notes[0].title, 'Inbox thought');
  assert.equal(lib.deleted.length, 1);
});

test('syncraft library: seed summary, tree and card filters', () => {
  const seed = makeSeed(T);
  const lib = seed.syncraft;
  assert.ok(lib, 'seed has Syncraft data');
  const summary = librarySummary(lib);
  assert.equal(summary.shelves, 3);
  assert.equal(summary.binders, 5);
  assert.equal(summary.folders, 7);
  assert.equal(summary.boards, 9);
  assert.equal(summary.cards, 24);
  assert.equal(summary.groups, 4);
  assert.equal(summary.inbox, 2);
  assert.equal(summary.resting, 4);
  assert.equal(summary.links, 7);
  assert.equal(summary.checksOpen, 20);
  assert.equal(summary.checksTotal, 32);
  assert.equal(summary.lists, 3);
  assert.equal(summary.docs, 2);
  assert.equal(summary.tagCount, 29);
  assert.equal(summary.deleted, 2);
  assert.ok(summary.types.some((row) => row.name === 'Sketch'));
  assert.ok(summary.forms.some((row) => row.name === 'Product'));

  const tree = libraryStructure(lib);
  assert.equal(tree.shelves.length, 3);
  assert.equal(tree.shelves[0].counts.binders, 2);
  assert.equal(tree.shelves.reduce((n, shelf) => n + shelf.counts.boards, 0), 8);
  assert.equal(tree.looseBinders.length, 1);
  assert.equal(tree.looseBinders[0].name, 'Unsorted');
  assert.equal(tree.looseBinders[0].counts.boards, 1);

  const all = libraryCards(lib, 'all', 0);
  assert.equal(all.length, 24);
  assert.equal(all.filter((row) => row.isInbox).length, 2);
  assert.equal(all[0].title, 'Launch brief');
  assert.equal(all[0].path, 'Studio / Field Notes / Research / Launch board');
  assert.equal(all[0].checkOpen, 1);
  assert.equal(all[0].checkTotal, 2);
  assert.equal(all[0].nextTask, 'Post first photos');
  assert.equal(libraryCards(lib, 'all', 5).length, 5);

  const todo = libraryCards(lib, 'todo', 0);
  assert.equal(todo.length, 13);
  assert.ok(todo.every((row) => row.checkOpen > 0));
  const resting = libraryCards(lib, 'resting', 0);
  assert.equal(resting.length, 4);
  assert.ok(resting.every((row) => row.restedAt));
  const inbox = libraryCards(lib, 'inbox', 0);
  assert.equal(inbox.length, 2);
  assert.ok(inbox.every((row) => row.isInbox && row.path === 'Inbox'));
  const docRow = all.find((row) => row.title === 'Launch minutes');
  assert.equal(docRow.typeLabel, 'Document');
  assert.equal(docRow.formLabel, 'Collection');

  const ladder = libraryLadder(lib);
  assert.deepEqual(LIB_LADDER.map((step) => step.key), ['workbench', 'boards', 'loose', 'groups', 'folders', 'binders', 'shelves', 'resting']);
  assert.deepEqual(ladder.counts, { workbench: 52, boards: 9, loose: 17, groups: 4, folders: 7, binders: 5, shelves: 3, resting: 4 });
  assert.equal(ladder.lists.boards.length, 9);
  assert.equal(ladder.lists.loose.length, 17);
  assert.ok(ladder.lists.loose.every((row) => row.path && row.title));
  assert.equal(ladder.lists.groups.length, 4);
  assert.equal(ladder.lists.folders.length, 7);
  assert.equal(ladder.lists.binders.length, 5);
  assert.equal(ladder.lists.shelves.length, 3);
  assert.equal(ladder.lists.resting.length, 4);
  assert.ok(ladder.lists.shelves.every((row) => row.meta.includes('binder')));
});

test('syncraft library: state normalization fills old saves and keeps custom data', () => {
  const legacy = makeSeed(T);
  delete legacy.syncraft;
  const filled = normalizeState(legacy);
  assert.equal(filled.syncraft.notebooks.length, 5);
  assert.equal(librarySummary(filled.syncraft).boards, 9);

  const custom = makeSeed(T);
  custom.syncraft = { binders: [{ id: 's', name: 'Only shelf' }], notebooks: [], inbox: { notes: [] } };
  const kept = normalizeState(custom);
  assert.equal(kept.syncraft.binders.length, 1);
  assert.equal(kept.syncraft.binders[0].name, 'Only shelf');
  assert.equal(kept.syncraft.notebooks.length, 0);
});

test('syncraft library: to-dos, loose notes and checklists for the dashboard', () => {
  const lib = makeSeed(T).syncraft;
  const todos = libraryTodoItems(lib);
  assert.equal(todos.length, 20);
  assert.deepEqual(todos[0], {
    cardId: 'c-brief', cardTitle: 'Launch brief', path: 'Studio / Field Notes / Research / Launch board',
    isInbox: false, text: 'Post first photos', done: false, due: '2026-12-17', source: 'todos', index: 1,
  });
  assert.ok(todos.every((item) => item.text && item.cardId));
  assert.ok(todos.some((item) => item.cardId === 'c-soft' && item.due === '2026-12-16'));
  assert.equal(libraryTodoItems(lib, 3).length, 3);
  const withDone = libraryTodoItems(lib, 0, true);
  assert.equal(withDone.length, 32);
  assert.ok(withDone.some((item) => item.done));
  assert.ok(withDone.some((item) => !item.done));
  assert.equal(libraryTodoItems(lib, 0).length, 20);

  const first = todos[0];
  const off = toggleLibraryCheck(lib, first.cardId, first.source, first.index);
  assert.equal(off.item.done, true);
  assert.equal(librarySummary(off.library).checksOpen, 19);
  assert.ok(!libraryTodoItems(off.library).some((item) => item.cardId === first.cardId && item.text === first.text));
  assert.ok(libraryTodoItems(off.library, 0, true).some((item) => item.cardId === first.cardId && item.text === first.text && item.done));
  const on = toggleLibraryCheck(off.library, first.cardId, first.source, first.index);
  assert.equal(on.item.done, false);
  assert.equal(librarySummary(on.library).checksOpen, 20);
  assert.equal(toggleLibraryCheck(lib, 'missing', 'todos', 0), null);
  assert.equal(toggleLibraryCheck(lib, 'c-checklist', 'list', 99), null);
  const listToggle = toggleLibraryCheck(lib, 'c-checklist', 'list', 2);
  assert.ok(listToggle);
  assert.equal(listToggle.item.done, !libraryChecklists(lib)[0].items[2].done);
  assert.equal(listToggle.card.list.items[2].done, listToggle.item.done);
  assert.equal(librarySummary(listToggle.library).checksOpen, listToggle.item.done ? 19 : 21);

  const loose = libraryLooseNotes(lib);
  assert.equal(loose.length, 12);
  assert.ok(loose.every((row) => !row.parentId && !row.restedAt && row.kind !== 'list'));
  assert.ok(loose.some((row) => row.id === 'in-idea' && row.isInbox));
  assert.ok(loose.some((row) => row.id === 'c-minutes' && row.kind === 'doc'));
  assert.ok(!loose.some((row) => row.id === 'c-checklist'));

  const lists = libraryChecklists(lib);
  assert.deepEqual(lists.map((row) => row.id), ['c-checklist', 'c-quiz-qs', 'c-budget']);
  assert.equal(lists[0].checkDone, 2);
  assert.equal(lists[0].checkTotal, 4);
  assert.equal(lists[0].items.length, 4);
  assert.ok(lists[0].items.every((item) => item.source === 'list'));
  assert.equal(lists[0].items[2].due, '2026-12-16');
  assert.equal(lists[0].items[3].due, '2026-12-14');
  const dueToggle = toggleLibraryCheck(lib, 'c-checklist', 'list', 2);
  assert.equal(dueToggle.item.due, '2026-12-16');
  assert.equal(cardCheckItems({ todos: [{ text: 'A', done: true }], list: { items: [{ id: 'i1', text: 'B', done: false }] } }).length, 2);

  const scrap = addLibraryInboxCard(lib, { id: 'scrap-new', title: 'Scrap title', text: 'Scrap body', capture: { type: 'Scrap', form: 'Idea' } }, '2026-12-15T18:00:00.000Z');
  assert.equal(scrap.card.id, 'scrap-new');
  assert.equal(scrap.card.kind, 'note');
  assert.equal(librarySummary(scrap.library).inbox, 3);
  assert.ok(libraryLooseNotes(scrap.library).some((row) => row.id === 'scrap-new' && row.isInbox));
  const again = addLibraryInboxCard(scrap.library, { id: 'scrap-new', title: 'Second scrap' }, '2026-12-15T18:01:00.000Z');
  assert.equal(again.card.id, 'scrap-new-2');

  const cl = addLibraryInboxCard(lib, { id: 'chk-new', title: 'Lab safety checklist', kind: 'list', list: { items: [] }, capture: { type: 'Checklist', form: 'Outline' } });
  const clRow = libraryChecklists(cl.library).find((row) => row.id === 'chk-new');
  assert.ok(clRow);
  assert.equal(clRow.checkTotal, 0);
  assert.ok(!libraryLooseNotes(cl.library).some((row) => row.id === 'chk-new'));

  const todo = addLibraryInboxCard(lib, { id: 'todo-new', title: 'Email tutor', text: 'Email tutor', todos: [{ text: 'Email tutor', done: false }], capture: { type: 'To-do', form: 'Idea' } });
  assert.ok(libraryTodoItems(todo.library).some((item) => item.cardId === 'todo-new' && item.text === 'Email tutor'));
  assert.ok(!libraryLooseNotes(todo.library).some((row) => row.id === 'todo-new'));
  assert.equal(addLibraryInboxCard(null, { title: '' }).card.title, 'Untitled note');
});

test('syncraft library: promote inbox scraps, convert notes and list folders', () => {
  const lib = makeSeed(T).syncraft;
  const folders = libraryFolderBoards(lib);
  assert.equal(folders.length, 7);
  const research = folders.find((folder) => folder.path === 'Studio / Field Notes / Research');
  assert.deepEqual(research.boards.map((board) => board.id), ['pg-cork', 'pg-launch']);
  assert.equal(research.boards[1].path, 'Studio / Field Notes / Research / Launch board');

  const moved = promoteInboxCard(lib, 'in-idea', 'pg-launch');
  assert.ok(moved);
  assert.equal(moved.page.id, 'pg-launch');
  assert.equal(moved.page.name, 'Launch board');
  assert.equal(librarySummary(moved.library).inbox, 1);
  const row = libraryCards(moved.library, 'all', 0).find((item) => item.id === 'in-idea');
  assert.equal(row.isInbox, false);
  assert.equal(row.path, 'Studio / Field Notes / Research / Launch board');
  assert.ok(moved.library.inbox.notes.every((item) => item.id !== 'in-idea'));
  assert.ok(moved.library.notebooks.some((book) => book.sections.some((section) => section.pages.some((page) => page.id === 'pg-launch' && page.notes.some((card) => card.id === 'in-idea')))));
  assert.ok(libraryLooseNotes(moved.library).some((item) => item.id === 'in-idea' && !item.isInbox));
  assert.equal(promoteInboxCard(lib, 'in-idea', 'missing'), null);
  assert.equal(promoteInboxCard(lib, 'c-brief', 'pg-launch'), null);
  assert.equal(librarySummary(lib).inbox, 2);

  const brief = convertCardToChecklist(lib, 'c-brief');
  assert.ok(brief && brief.converted);
  assert.equal(brief.card.kind, 'list');
  assert.equal(brief.card.capture.type, 'Checklist');
  assert.deepEqual(brief.card.todos, []);
  assert.deepEqual(brief.card.list.items.map((item) => [item.text, item.done, item.due]), [
    ['Pick launch date', true, ''],
    ['Post first photos', false, '2026-12-17'],
  ]);
  assert.equal(librarySummary(brief.library).lists, 4);
  assert.equal(librarySummary(brief.library).checksTotal, 32);
  assert.ok(!libraryLooseNotes(brief.library).some((item) => item.id === 'c-brief'));
  assert.ok(libraryChecklists(brief.library).some((item) => item.id === 'c-brief'));
  assert.equal(convertCardToChecklist(brief.library, 'c-brief').converted, false);

  // A note without to-dos turns its text lines into open checklist items.
  const scrap = convertCardToChecklist(lib, 'in-idea');
  assert.ok(scrap && scrap.converted);
  assert.equal(scrap.card.capture.type, 'Checklist');
  assert.deepEqual(scrap.card.list.items.map((item) => [item.text, item.done, item.due]), [['Catch a thought, then drag it onto a board.', false, '']]);
  assert.ok(!libraryLooseNotes(scrap.library).some((item) => item.id === 'in-idea'));
  assert.ok(libraryChecklists(scrap.library).some((item) => item.id === 'in-idea'));
  assert.equal(convertCardToChecklist(lib, 'missing'), null);

  const blankLib = normalizeLibrary({ inbox: { notes: [{ id: 'blank', title: 'Blank note' }] } });
  const blank = convertCardToChecklist(blankLib, 'blank');
  assert.ok(blank && blank.converted);
  assert.equal(blank.card.list, null);
  assert.equal(libraryChecklists(blank.library).find((item) => item.id === 'blank').checkTotal, 0);
});

test('emailcraft: mailbox normalization, inbox sort and newest limit', () => {
  const seed = makeSeed(T).emailcraft;
  assert.equal(seed.messages.length, 33);
  const inbox = emailcraftInbox(seed, 0);
  assert.equal(inbox.length, 32);
  assert.ok(inbox.every((msg) => msg.folder === 'inbox'));
  assert.equal(inbox[0].id, 'em-01');
  for (let i = 1; i < inbox.length; i += 1) assert.ok(Date.parse(inbox[i - 1].receivedAt) >= Date.parse(inbox[i].receivedAt));
  for (const n of [5, 10, 15, 20, 30]) assert.equal(emailcraftInbox(seed, n).length, n);
  assert.equal(emailcraftInbox(seed, 1)[0].from, 'Dr. Lena Ortiz');
  assert.equal(emailcraftInbox(seed, 1)[0].subject, 'Lab report feedback');
  assert.ok(seed.messages.some((msg) => msg.unread));

  const raw = normalizeEmailcraft({
    account: { address: 'me@example.com' },
    messages: [
      { id: 'old', from: 'Old Sender', subject: 'Old', receivedAt: '2026-12-10T09:00:00Z' },
      { id: 'new', fromEmail: 'new@example.com', subject: '', preview: 'Hello  there', receivedAt: '2026-12-12T09:00:00Z', unread: 1 },
      { id: 'sent', from: 'Me', subject: 'Sent copy', receivedAt: '2026-12-13T09:00:00Z', folder: 'sent' },
      { id: 'old', from: 'Duplicate', subject: 'Dup', receivedAt: '2026-12-11T09:00:00Z' },
      null,
      { id: 'nodate', from: 'No Date', subject: 'No date here' },
    ],
  }, makeSeed(T).emailcraft);
  assert.equal(raw.account.address, 'me@example.com');
  assert.equal(raw.account.name, 'Maya Chen');
  assert.equal(raw.messages.length, 5);
  const sorted = emailcraftInbox(raw, 0);
  assert.deepEqual(sorted.map((msg) => msg.id), ['new', 'old-4', 'old', 'nodate']);
  assert.equal(sorted[0].from, 'new@example.com');
  assert.equal(sorted[0].subject, '(No subject)');
  assert.equal(sorted[0].preview, 'Hello there');
  assert.equal(sorted[0].unread, true);
  assert.equal(sorted[3].receivedAt, '');
  assert.equal(normalizeEmailcraft({ messages: [] }, makeSeed(T).emailcraft).messages.length, 0);
  assert.equal(emailcraftInbox({ messages: [] }, 5).length, 0);
  assert.equal(normalizeEmailcraft(null, makeSeed(T).emailcraft).messages.length, 33);
  assert.equal(makeEmailcraftSeed('2026-12-15').messages[0].receivedAt.startsWith('2026-12-15'), true);
});

test('themes: six palettes, normalization and persistence', () => {
  assert.equal(THEMES.length, 6);
  assert.deepEqual(THEMES.map((t) => t.id), ['light', 'dark', 'grey-slate', 'night-slate', 'blue-sapphire', 'ruby-red-dark']);
  assert.equal(normalizeTheme('bogus'), 'light');
  assert.equal(normalizeTheme('night-slate'), 'night-slate');
  assert.equal(themeDef('blue-sapphire').name, 'Blue Sapphire');
  assert.equal(themeDef('missing').id, 'light');

  const mem = new Map();
  const storage = {
    getItem: (key) => (mem.has(key) ? mem.get(key) : null),
    setItem: (key, value) => mem.set(key, String(value)),
  };
  assert.equal(loadTheme(storage), 'light');
  assert.equal(saveTheme('ruby-red-dark', storage), 'ruby-red-dark');
  assert.equal(mem.get(THEME_KEY), 'ruby-red-dark');
  assert.equal(loadTheme(storage), 'ruby-red-dark');
  assert.equal(saveTheme('nope', storage), 'light');

  const attrs = {};
  const root = { setAttribute: (key, value) => { attrs[key] = value; } };
  assert.equal(applyTheme('blue-sapphire', root), 'blue-sapphire');
  assert.equal(attrs['data-theme'], 'blue-sapphire');
  assert.equal(applyTheme('nonsense', root), 'light');
  assert.equal(attrs['data-theme'], 'light');
  assert.equal(loadTheme({ getItem: () => { throw new Error('blocked'); } }), 'light');
});

test('front ends: Mini Map, Map, Glance and Core can match or use their own theme and style', () => {
  assert.deepEqual(FRONT_IDS, ['mini-map', 'map', 'glance', 'core']);
  assert.deepEqual(FRONT_ENDS.map((f) => f.name), ['Mini Map', 'Map', 'Glance', 'Core']);
  assert.deepEqual(FRONT_STYLES.map((s) => s.id), ['classic', 'flat', 'bold']);
  assert.equal(frontEndDef('map').name, 'Map');
  assert.equal(normalizeFrontEnd('nope'), 'glance');
  assert.equal(normalizeFrontStyle('nope'), 'classic');
  assert.equal(frontStyleDef('bold').name, 'Bold');
  assert.equal(frontEndNext('mini-map'), 'map');
  assert.equal(frontEndNext('map'), 'glance');
  assert.equal(frontEndNext('glance'), 'core');
  assert.equal(frontEndNext('core'), 'mini-map');
  assert.equal(frontEndForView('today'), 'glance');
  assert.equal(frontEndForView('minimap', 'mini'), 'mini-map');
  assert.equal(frontEndForView('minimap', 'map'), 'map');
  assert.equal(frontEndForView('tasks'), 'core');
  assert.equal(activeFrontEnd({ view: 'minimap', miniMode: 'map' }), 'map');
  assert.equal(activeFrontEnd({ view: 'minimap' }), 'mini-map');

  // Default: every front end matches the same theme and the classic style.
  const base = defaultFrontEndState('night-slate');
  assert.equal(base.match, true);
  assert.deepEqual(Object.values(base.themes), ['night-slate', 'night-slate', 'night-slate', 'night-slate']);
  assert.deepEqual(Object.values(base.styles), ['classic', 'classic', 'classic', 'classic']);
  assert.equal(base.coreView, 'index');

  // Match on: a new theme or style changes every front end.
  const matched = setFrontEndTheme(base, 'glance', 'ruby-red-dark');
  assert.equal(FRONT_IDS.every((id) => frontEndTheme(matched, id) === 'ruby-red-dark'), true);
  const matchedStyle = setFrontEndStyle(matched, 'map', 'bold');
  assert.equal(FRONT_IDS.every((id) => frontEndStyle(matchedStyle, id) === 'bold'), true);

  // Match off: each front end keeps its own theme and style.
  const split = setFrontEndMatch(matchedStyle, false, 'glance');
  assert.equal(split.match, false);
  const glanceBlue = setFrontEndTheme(split, 'glance', 'blue-sapphire');
  const coreFlat = setFrontEndStyle(glanceBlue, 'core', 'flat');
  const miniDark = setFrontEndTheme(coreFlat, 'mini-map', 'dark');
  assert.equal(frontEndTheme(miniDark, 'mini-map'), 'dark');
  assert.equal(frontEndTheme(miniDark, 'glance'), 'blue-sapphire');
  assert.equal(frontEndTheme(miniDark, 'core'), 'ruby-red-dark');
  assert.equal(frontEndStyle(miniDark, 'core'), 'flat');
  assert.equal(frontEndStyle(miniDark, 'glance'), 'bold');

  // Match on again: the active front end's look goes to all.
  const back = setFrontEndMatch(miniDark, true, 'glance');
  assert.equal(back.match, true);
  assert.equal(FRONT_IDS.every((id) => frontEndTheme(back, id) === 'blue-sapphire'), true);
  assert.equal(FRONT_IDS.every((id) => frontEndStyle(back, id) === 'bold'), true);

  // Bad saved values are cleaned; an old theme seeds every front end.
  const cleaned = normalizeFrontEndState({ match: false, themes: { map: 'bogus', glance: 'dark' }, styles: { core: 'nope' }, coreView: 'today' }, 'light');
  assert.equal(frontEndTheme(cleaned, 'glance'), 'dark');
  assert.equal(frontEndTheme(cleaned, 'map'), 'light');
  assert.equal(frontEndStyle(cleaned, 'core'), 'classic');
  assert.equal(cleaned.coreView, 'index');

  // Persistence round trip.
  const mem = new Map();
  const storage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)) };
  assert.equal(loadFrontEnds(storage, 'grey-slate').themes.core, 'grey-slate');
  saveFrontEnds(miniDark, storage);
  assert.ok(mem.get(FRONT_ENDS_KEY).includes('blue-sapphire'));
  const loaded = loadFrontEnds(storage, 'light');
  assert.equal(frontEndTheme(loaded, 'mini-map'), 'dark');
  assert.equal(frontEndTheme(loaded, 'glance'), 'blue-sapphire');
  assert.equal(frontEndStyle(loaded, 'core'), 'flat');

  // Applying the active front end sets the theme, front end and style attributes.
  const attrs = {};
  const root = { setAttribute: (k, v) => { attrs[k] = v; } };
  const look = applyFrontEndLook(miniDark, 'core', root);
  assert.equal(look.theme, 'ruby-red-dark');
  assert.equal(look.style, 'flat');
  assert.equal(attrs['data-theme'], 'ruby-red-dark');
  assert.equal(attrs['data-front'], 'core');
  assert.equal(attrs['data-front-style'], 'flat');

  // The menu and top bar list the four front ends in the same order.
  const seed = makeSeed(T);
  const ui = { view: 'tasks', navGroup: 'all', theme: 'light', frontEnds: miniDark, miniMode: 'mini' };
  const side = sidebarHtml({ state: seed, ui, todayKey: T });
  const order = [...side.matchAll(/class="fe-nav-btn[^"]*" data-act="front-end" data-front="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(order, ['mini-map', 'map', 'glance', 'core']);
  assert.ok(side.includes('class="fe-nav-btn on" data-act="front-end" data-front="core"'));
  const top = topbarHtml({ state: seed, ui, todayKey: T });
  // The corner section switch lists the same four front ends, in the same order.
  assert.ok(!top.includes('fe-bar-btn'));
  const switchOrder = [...top.matchAll(/class="fe-sw-item[^"]*" data-act="front-pick" data-front="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(switchOrder, ['mini-map', 'map', 'glance', 'core']);
  assert.ok(top.includes('class="fe-sw-btn"'));
  assert.ok(top.includes('<span class="fe-sw-name">Dashboard</span>') || top.includes('<span class="fe-sw-name">Core</span>'));
  assert.ok(top.includes('id="fe-sw-menu" role="menu" aria-label="Sections" hidden>'));
  assert.ok(!top.includes('fe-bar'));
  const topOpen = topbarHtml({ state: seed, ui: { ...ui, frontMenu: true }, todayKey: T });
  assert.ok(topOpen.includes('class="fe-sw open"'));
  assert.ok(!topOpen.includes('id="fe-sw-menu" role="menu" aria-label="Sections" hidden>'));
  assert.deepEqual([...frontEndBarHtml(ui).matchAll(/data-front="([^"]+)"/g)].map((m) => m[1]), ['mini-map', 'map', 'glance', 'core']);
  assert.ok(top.includes('data-act="view-format-toggle"'));
  assert.ok(top.includes('data-next="mini-map"'));
  assert.equal(dayViewToggleHtml({ view: 'today' }).includes('Next: Core'), true);

  // The theme dialog picks a front end, switches match, and offers themes and styles.
  const dlg = themeDialogHtml({ ui });
  const pickOrder = [...dlg.matchAll(/class="fe-pick[^"]*" data-act="front-end" data-front="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(pickOrder, ['mini-map', 'map', 'glance', 'core']);
  assert.ok(dlg.includes('data-act="front-style" data-style="flat"'));
  assert.ok(dlg.includes('Setting theme and style for <b>Core</b>'));
  assert.ok(dlg.includes('class="theme-card on" data-act="theme-set" data-theme="ruby-red-dark"'));
  assert.ok(dlg.includes('class="fe-style on" data-act="front-style" data-style="flat"'));
  assert.ok(dlg.includes('data-change="front-match" /><span><b>Match all front ends</b>'));
  const matchOn = themeDialogHtml({ ui: { ...ui, frontEnds: back } });
  assert.ok(matchOn.includes('data-change="front-match" checked'));
  assert.ok(matchOn.includes('class="theme-card on" data-act="theme-set" data-theme="blue-sapphire"'));

  // Mini Map and Map are two front ends that share the Mini map page.
  const layout = defaultDashLayout();
  const phone = defaultPhoneTileConfig();
  const mapHtml = viewMinimap({ state: seed, ui: { dashLayout: layout, phoneTiles: phone, miniMode: 'map' }, todayKey: T });
  assert.ok(mapHtml.includes('class="mini-map has-labels"'));
  assert.ok(mapHtml.includes('Front end · Map'));
  assert.equal(mapHtml.includes('Phone-size mini map'), false);
  // Every tile on the Map front end shows its name inside the tile.
  const mapTiles = [...mapHtml.matchAll(/<button type="button" class="mini-tile[^"]*"[^>]*>([\s\S]*?)<\/button>/g)];
  assert.ok(mapTiles.length > 0);
  assert.equal(mapTiles.every((m) => m[1].includes('class="mini-tile-label"')), true);
  assert.ok(mapHtml.includes('<span class="mini-tile-label">Thought inbox</span>'));
  assert.ok(mapHtml.includes('<span class="mini-tile-label">To-dos</span>'));
  const miniHtml = viewMinimap({ state: seed, ui: { dashLayout: layout, phoneTiles: phone, miniMode: 'mini' }, todayKey: T });
  assert.ok(miniHtml.includes('Front end · Mini Map'));
  assert.ok(miniHtml.includes('Phone-size mini map'));
  assert.equal(miniHtml.includes('class="mini-map"'), false);
});

test('phone tiles: tap opens the page, long press configures, expand opens the widget, and keys match touch', () => {
  const state = makeSeed(T);
  const cfg = defaultPhoneTileConfig();
  assert.equal(PHONE_TILE_HOLD_MS, 600);
  // Arrow keys move focus between tiles on the 4 x 7 grid.
  assert.equal(phoneTileNeighbor(cfg.tiles, 'today', 'right'), 'tasks');
  assert.equal(phoneTileNeighbor(cfg.tiles, 'today', 'down'), 'habits');
  assert.equal(phoneTileNeighbor(cfg.tiles, 'tasks', 'down'), 'notes');
  assert.equal(phoneTileNeighbor(cfg.tiles, 'habits', 'right'), 'notes');
  assert.equal(phoneTileNeighbor(cfg.tiles, 'notes', 'left'), 'habits');
  assert.equal(phoneTileNeighbor(cfg.tiles, 'week', 'right'), 'calendar');
  assert.equal(phoneTileNeighbor(cfg.tiles, 'calendar', 'left'), 'week');
  assert.equal(phoneTileNeighbor(cfg.tiles, 'ideas', 'right'), 'map');
  assert.equal(phoneTileNeighbor(cfg.tiles, 'map', 'up'), 'week');
  assert.equal(phoneTileNeighbor(cfg.tiles, 'today', 'left'), null);
  assert.equal(phoneTileNeighbor(cfg.tiles, 'today', 'up'), null);
  assert.equal(phoneTileNeighbor(cfg.tiles, 'calendar', 'down'), null);
  assert.equal(phoneTileNeighbor(cfg.tiles, 'calendar', 'right'), null);
  assert.equal(phoneTileNeighbor(cfg.tiles, 'nope', 'down'), null);
  assert.equal(phoneTileNeighbor(cfg.tiles, 'today', 'sideways'), null);

  // Each tile keeps its page for tap and carries its id and grid place for keys.
  const html = phoneTilesHtml({ state, ui: { phoneTiles: cfg, phoneTile: 'tasks' }, todayKey: T }, cfg);
  const todayComp = phoneTileComponent('plan');
  const tasksTile = cfg.tiles.find((t) => t.id === 'tasks');
  const tasksComp = phoneTileComponent(tasksTile.component);
  assert.ok(html.includes(`data-tile-id="today" data-nav="${todayComp.page}" data-comp="plan"`));
  assert.equal((html.match(/class="pt-tile /g) || []).length, cfg.tiles.length);
  assert.ok(html.includes('data-gx="1" data-gy="1" data-gw="2" data-gh="2"'));
  // The action bar shows the three actions for the current tile (tap, long press, expand).
  assert.ok(html.includes('data-pt-actions data-tile="tasks"'));
  assert.ok(html.includes('data-act="phone-tile-open" data-tile="tasks"'));
  assert.ok(html.includes('data-act="phone-tile-config" data-tile="tasks"'));
  assert.ok(html.includes('data-act="phone-tile-expand" data-tile="tasks"'));
  assert.ok(html.includes(`Tile: ${esc(tasksTile.label)} · ${esc(tasksComp.title)}`));

  // Long press and the Configure button open one tile's settings.
  const dlg = phoneTileDialogHtml({ state, ui: { phoneTiles: cfg }, todayKey: T }, 'tasks');
  assert.ok(dlg.includes('Configure tile · tasks'));
  assert.ok(dlg.includes('data-form="phone-tile-config"'));
  assert.ok(dlg.includes('<input type="hidden" name="tile" value="tasks" />'));
  assert.ok(dlg.includes('name="component"') && dlg.includes('name="label"') && dlg.includes('name="tone"'));
  assert.ok(dlg.includes('Save tile'));

  // Guests and read-only owners can open pages, expand widgets and open the dialog.
  assert.equal(isReadOnlyAllowedAct('phone-tile-open'), true);
  assert.equal(isReadOnlyAllowedAct('phone-tile-expand'), true);
  assert.equal(isReadOnlyAllowedAct('phone-tile-config'), true);
});

test('daily page: the page-tree path goes back to the previous page and up to the Plan section', () => {
  const state = makeSeed(T);
  const html = viewDaily({ state, ui: { view: 'daily', theme: 'light', daySelected: '2026-01-10', pageTrail: ['weekly'] }, todayKey: T });
  assert.ok(html.includes('class="eyebrow page-tree"'));
  assert.ok(html.includes('<h1 class="page-title">Saturday 10 January</h1>'));
  // Back returns to the page you came from.
  assert.ok(html.includes('class="eyebrow-back" data-act="nav-back" title="Back to the previous page: Weekly page"'));
  assert.ok(html.includes('Back<span class="eyebrow-back-to"> to Weekly page</span>'));
  // Plan is the parent crumb and opens the Planner index; Daily page is where you are.
  assert.ok(html.includes('class="eyebrow-crumb" data-nav="index" title="Go up to Planner index (Plan section)">Plan</button>'));
  assert.ok(html.includes('<span class="eyebrow-now" aria-current="page">Daily page</span>'));
  assert.equal(html.includes('<div class="eyebrow">Plan · Daily page</div>'), false);

  // No earlier page: Back leads out to the Plan hub, Planner index.
  const fresh = viewDaily({ state, ui: { view: 'daily', theme: 'light', daySelected: '2026-01-10' }, todayKey: T });
  assert.ok(fresh.includes('class="eyebrow-back" data-nav="index" title="Back to Planner index"'));
  assert.ok(fresh.includes('Back<span class="eyebrow-back-to"> to Planner index</span>'));
  assert.equal(fresh.includes('data-act="nav-back"'), false);

  // A read-only or guest view can use Back.
  assert.equal(isReadOnlyAllowedAct('nav-back'), true);
});

test('objects: registry resolves top-level and nested records with storage', () => {
  const state = makeSeed(T);
  assert.ok(objectTypes().includes('idea'));
  const idea = objectInfo(state, 'idea', 'id1');
  assert.equal(idea.path, 'state.ideas');
  assert.equal(idea.place, 'Thought inbox · Dashboard');
  assert.equal(idea.obj, state.ideas.find((i) => i.id === 'id1'));
  const check = objectInfo(state, 'idea-check', 'chk-2');
  assert.equal(check.parent.id, 'id1');
  assert.equal(check.refId, 'id1 · chk-2');
  assert.ok(check.parentLabel.includes('Priya'));
  const phase = objectInfo(state, 'phase', 'ph-l2');
  assert.equal(phase.path, 'state.projects[].phases');
  assert.equal(phase.parentLabel, 'Cell division lab report');
  assert.equal(phase.refId, 'proj-lab · ph-l2');
  assert.equal(objectInfo(state, 'idea', 'missing'), null);
  assert.equal(objectInfo(state, 'not-a-type', 'id1'), null);
});

test('objects: applyObjectField updates the real record and normalizes values', () => {
  const state = makeSeed(T);
  let res = applyObjectField(state, 'idea', 'id1', 'text', '  New thought  ');
  assert.equal(res.ok, true);
  assert.equal(state.ideas.find((i) => i.id === 'id1').text, 'New thought');
  res = applyObjectField(state, 'idea', 'id1', 'text', '   ');
  assert.equal(res.ok, false);
  assert.equal(res.error, 'Thought is required.');
  res = applyObjectField(state, 'idea', 'id1', 'date', '2026-12-30');
  assert.equal(state.ideas.find((i) => i.id === 'id1').date, '2026-12-30');
  const mod = state.modules[0];
  const a = () => state.modules[0].assessments.find((x) => x.id === 'a-b4');
  res = applyObjectField(state, 'assessment', 'a-b4', 'mark', '77.5');
  assert.equal(res.ok, true);
  assert.equal(a().mark, 77.5);
  res = applyObjectField(state, 'assessment', 'a-b4', 'mark', '');
  assert.equal(res.ok, true);
  assert.equal(a().mark, null);
  res = applyObjectField(state, 'assessment', 'a-b4', 'mark', 'nope');
  assert.equal(res.ok, false);
  assert.ok(mod);
  res = applyObjectField(state, 'life-goal', 'lg1', 'area', 'money');
  assert.equal(res.ok, true);
  assert.equal(state.life.goals.find((g) => g.id === 'lg1').area, 'money');
  res = applyObjectField(state, 'note', 'n1', 'tags', ' exam, revision, exam , ');
  assert.deepEqual(state.notes.find((n) => n.id === 'n1').tags, ['exam', 'revision']);
  res = applyObjectField(state, 'video', 'v1', 'watched', '1');
  assert.equal(state.videos.find((v) => v.id === 'v1').watched, true);
  res = applyObjectField(state, 'idea', 'id1', 'nope', 'x');
  assert.equal(res.ok, false);
  assert.equal(res.error, 'Field not found.');
  res = applyObjectField(state, 'idea', 'missing', 'text', 'x');
  assert.equal(res.ok, false);
});

test('objects: card checklists and to-dos edit as one item per line', () => {
  const state = makeSeed(T);
  const info = objectInfo(state, 'card', 'c-checklist');
  const itemsField = info.fields.find((f) => f.name === '_listItems');
  assert.ok(itemsField);
  assert.equal(itemsField.kind, 'lines');
  const before = itemsField.get(info.obj);
  assert.ok(before.split('\n').some((line) => line.startsWith('[x] ')));
  assert.ok(before.split('\n').some((line) => line && !line.startsWith('[x] ')));
  const firstItem = info.obj.list.items[0];
  const secondItem = info.obj.list.items[1];
  assert.ok(before.includes(' @2026-12-16'));
  let res = applyObjectField(state, 'card', 'c-checklist', '_listItems', `[x] ${firstItem.text} @2026-12-30\n[x] ${secondItem.text}\nNew item @2026-12-31\nnew item\n\n`);
  assert.equal(res.ok, true);
  const after = objectInfo(state, 'card', 'c-checklist').obj.list.items;
  assert.equal(after.length, 3);
  assert.equal(after[0].id, firstItem.id);
  assert.equal(after[0].done, true);
  assert.equal(after[0].due, '2026-12-30');
  assert.equal(after[1].id, secondItem.id);
  assert.equal(after[1].done, true);
  assert.equal(after[1].due, '');
  assert.equal(after[2].text, 'New item');
  assert.equal(after[2].done, false);
  assert.equal(after[2].due, '2026-12-31');
  assert.notEqual(after[2].id, after[0].id);
  res = applyObjectField(state, 'card', 'c-checklist', '_listItems', 'Keep @2026-02-31');
  assert.equal(res.ok, true);
  assert.equal(objectInfo(state, 'card', 'c-checklist').obj.list.items[0].text, 'Keep @2026-02-31');
  assert.equal(objectInfo(state, 'card', 'c-checklist').obj.list.items[0].due, '');
  res = applyObjectField(state, 'card', 'c-checklist', '_listItems', '\n  \n');
  assert.equal(res.ok, true);
  assert.equal(objectInfo(state, 'card', 'c-checklist').obj.list.items.length, 0);

  const brief = objectInfo(state, 'card', 'c-brief');
  const todosField = brief.fields.find((f) => f.name === '_todos');
  assert.ok(todosField);
  assert.equal(todosField.kind, 'lines');
  assert.ok(todosField.get(brief.obj).includes('Post first photos @2026-12-17'));
  res = applyObjectField(state, 'card', 'c-brief', '_todos', '[x] Post first photos @2026-12-30\nCall printer');
  assert.equal(res.ok, true);
  assert.deepEqual(objectInfo(state, 'card', 'c-brief').obj.todos.map((t) => [t.text, t.done, t.due]), [['Post first photos', true, '2026-12-30'], ['Call printer', false, '']]);
  assert.ok(!objectInfo(state, 'card', 'in-idea').fields.some((f) => f.name === '_todos' || f.name === '_listItems'));
});

test('objects: library tree records resolve and save without losing structure', () => {
  const state = makeSeed(T);
  const shelf = objectInfo(state, 'shelf', 'sh-studio');
  assert.equal(shelf.path, 'state.syncraft.binders');
  assert.equal(shelf.obj, state.syncraft.binders.find((s) => s.id === 'sh-studio'));
  const binder = objectInfo(state, 'binder', 'nb-field');
  assert.equal(binder.path, 'state.syncraft.notebooks');
  assert.equal(binder.parentLabel, 'Studio');
  assert.equal(binder.refId, 'sh-studio · nb-field');
  const folder = objectInfo(state, 'folder', 'sec-research');
  assert.equal(folder.path, 'state.syncraft.notebooks[].sections');
  assert.equal(folder.parentLabel, 'Studio / Field Notes');
  const board = objectInfo(state, 'board', 'pg-launch');
  assert.equal(board.path, 'state.syncraft.notebooks[].sections[].pages');
  assert.equal(board.parentLabel, 'Studio / Field Notes / Research');
  assert.equal(objectInfo(state, 'shelf', 'missing'), null);
  assert.equal(objectInfo(state, 'board', 'missing'), null);

  assert.equal(applyObjectField(state, 'shelf', 'sh-studio', 'name', 'Studio 2').ok, true);
  assert.equal(state.syncraft.binders.find((s) => s.id === 'sh-studio').name, 'Studio 2');
  assert.equal(applyObjectField(state, 'binder', 'nb-unsorted', 'binderId', 'sh-life').ok, true);
  assert.equal(state.syncraft.notebooks.find((b) => b.id === 'nb-unsorted').binderId, 'sh-life');
  assert.equal(applyObjectField(state, 'folder', 'sec-research', 'name', 'Discovery').ok, true);
  assert.equal(state.syncraft.notebooks[0].sections[1].name, 'Discovery');
  assert.equal(applyObjectField(state, 'board', 'pg-launch', 'name', 'Launch plan').ok, true);
  assert.equal(state.syncraft.notebooks[0].sections[1].pages[1].name, 'Launch plan');
});

test('objects: note html body keeps formatting and saves changed HTML', () => {
  const state = makeSeed(T);
  const note = () => state.notes.find((n) => n.id === 'n1');
  const original = note().body;
  let res = applyObjectField(state, 'note', 'n1', 'body', original);
  assert.equal(res.ok, true);
  assert.equal(note().body, original);
  const changed = original.replace('Most of a cell', '<strong>Bold</strong> and <em>italic</em>. Most of a cell');
  res = applyObjectField(state, 'note', 'n1', 'body', changed);
  assert.equal(res.ok, true);
  assert.equal(note().body, changed);
  assert.ok(note().body.includes('<h2>The cell cycle</h2>'));
  assert.ok(note().body.includes('<blockquote>'));
  res = applyObjectField(state, 'note', 'n1', 'body', '');
  assert.equal(res.ok, true);
  assert.equal(note().body, '');
});

test('clock tile: 12h/24h time, date formats, analog angles and ISO week', () => {
  const d = new Date(2026, 11, 16, 21, 5, 9);
  assert.deepEqual(CLOCK_STYLES, ['ios', 'android', 'minimal', 'bold', 'serif', 'analog', 'analogLarge']);
  assert.deepEqual(CLOCK_TIME_FORMATS, ['12h', '24h']);
  assert.deepEqual(CLOCK_DATE_FORMATS, ['long', 'medium', 'dmy', 'mdy']);
  assert.deepEqual(CLOCK_FONTS, ['default', 'rounded', 'serif', 'hand', 'mono', 'condensed']);
  assert.deepEqual(clockTimeParts(d, '12h', false), { main: '9:05', seconds: '', period: 'PM', text: '9:05 PM' });
  assert.deepEqual(clockTimeParts(d, '12h', true), { main: '9:05', seconds: '09', period: 'PM', text: '9:05:09 PM' });
  assert.deepEqual(clockTimeParts(d, '24h', true), { main: '21:05', seconds: '09', period: '', text: '21:05:09' });
  const midnight = new Date(2026, 11, 16, 0, 7, 3);
  assert.equal(clockTimeParts(midnight, '12h', false).main, '12:07');
  assert.equal(clockTimeParts(midnight, '12h', false).period, 'AM');
  assert.equal(clockTimeParts(midnight, '24h', false).main, '00:07');
  assert.equal(clockTimeParts(null, '12h', false).main, '');
  assert.equal(clockTimeParts(new Date('bad'), '12h', false).main, '');
  assert.equal(formatClockDate(d, 'long'), 'Wednesday, 16 December');
  assert.equal(formatClockDate(d, 'medium'), 'Wed 16 Dec');
  assert.equal(formatClockDate(d, 'dmy'), '16/12/2026');
  assert.equal(formatClockDate(d, 'mdy'), '12/16/2026');
  assert.equal(formatClockDate(d, 'unknown'), 'Wednesday, 16 December');
  assert.equal(clockWeek(d), 51);
  const angles = clockAngles(new Date(2026, 11, 16, 3, 30, 15));
  assert.ok(Math.abs(angles.hour - 105.125) < 1e-6);
  assert.ok(Math.abs(angles.minute - 181.5) < 1e-6);
  assert.equal(angles.second, 90);
  assert.deepEqual(clockAngles('bad'), { hour: 0, minute: 0, second: 0 });
});

test('weather tile: PluginsCraft-shaped seed, outlook modes and normalization', () => {
  const seed = makeWeatherSeed(T);
  const place = seed.places['castle-rock-co'];
  assert.equal(place.place.name, 'Castle Rock, CO');
  assert.equal(place.place.lat, 39.3722);
  assert.equal(place.days.length, 30);
  assert.equal(place.days[0].date, T);
  assert.equal(place.days[29].date, addDays(T, 29));
  assert.equal(place.alerts.length, 1);
  assert.equal(place.alerts[0].event, 'Winter Weather Advisory');
  assert.equal(place.sources.nws, true);
  assert.equal(place.days[0].normal.hi, 45);
  assert.ok(Array.isArray(place.days[0].hiR) && place.days[0].hiR.length === 2);
  assert.ok(place.days.some((d) => d.snow > 0));
  assert.ok(place.days.some((d) => d.conf === 'outlook'));
  assert.ok(place.days[0].flags.length > 0);
  assert.deepEqual(WEATHER_MODES, ['today', 'todayTomorrow', '5day', '7day', '14day']);
  assert.deepEqual(WEATHER_UNITS, ['f', 'c']);
  assert.equal(convertTempF(32, 'c'), 0);
  assert.equal(convertTempF(212, 'c'), 100);
  assert.equal(convertTempF(0, 'c'), (-32 * 5) / 9);
  assert.equal(Math.round(convertTempF(0, 'c')), -18);
  assert.equal(convertTempF(72), 72);
  assert.equal(Math.round(convertTempF(36.3, 'c')), 2);
  assert.equal(Math.round(convertTempF(-40, 'c')), -40);
  assert.equal(convertTempF(null, 'c'), null);
  assert.equal(convertTempF('bad', 'c'), null);
  for (const [mode, limit] of [['today', 1], ['todayTomorrow', 2], ['5day', 5], ['7day', 7], ['14day', 14]]) {
    const o = weatherOutlook(seed, mode);
    assert.equal(o.mode, mode);
    assert.equal(o.limit, limit);
    assert.equal(o.days.length, limit);
    assert.equal(o.days[0].date, T);
    assert.equal(o.place.id, 'castle-rock-co');
    assert.equal(o.alerts.length, 1);
    assert.equal(o.sources.models, true);
  }
  const bogus = weatherOutlook(seed, 'bogus');
  assert.equal(bogus.mode, 'todayTomorrow');
  assert.equal(bogus.days.length, 2);
  assert.equal(normalizeWeather(null, seed).places['castle-rock-co'].days.length, 30);
  const fallback = normalizeWeather({ places: {} }, seed);
  assert.equal(Object.keys(fallback.places).length, 1);
  const norm = normalizeWeather({
    at: 123,
    places: {
      x: {
        place: { name: 'Test' },
        days: [
          { date: T, hi: '50', lo: 20, hiR: [40, 60], conf: 'weird', flags: ['a'] },
          { date: 'bad' },
        ],
        alerts: [{ event: 'Wind' }],
        sources: { nws: 1 },
      },
    },
  }, seed);
  assert.equal(norm.places.x.place.id, 'x');
  assert.equal(norm.places.x.place.name, 'Test');
  assert.equal(norm.places.x.at, 123);
  assert.equal(norm.places.x.days.length, 1);
  assert.equal(norm.places.x.days[0].hi, 50);
  assert.equal(norm.places.x.days[0].lo, 20);
  assert.deepEqual(norm.places.x.days[0].hiR, [40, 60]);
  assert.equal(norm.places.x.days[0].conf, 'fair');
  assert.deepEqual(norm.places.x.days[0].loR, [17, 23]);
  assert.deepEqual(norm.places.x.days[0].flags, ['a']);
  assert.equal(norm.places.x.alerts[0].event, 'Wind');
  assert.equal(norm.places.x.sources.nws, true);
  const empty = weatherOutlook({ places: { e: { place: { id: 'e', name: 'Empty' }, days: [] } } }, '5day');
  assert.equal(empty.place.name, 'Empty');
  assert.equal(empty.days.length, 0);
});

test('weather tile: live Open-Meteo data converts to the weather shape', async () => {
  assert.deepEqual(wmoInfo(0, 1), { icon: '☀️', text: 'Clear' });
  assert.deepEqual(wmoInfo(0, 0), { icon: '🌙', text: 'Clear' });
  assert.deepEqual(wmoInfo(999, 1), { icon: '·', text: 'Weather' });
  const sample = {
    timezone: 'America/Denver',
    current: { temperature_2m: 34.1, apparent_temperature: 22, relative_humidity_2m: 24, weather_code: 1, wind_speed_10m: 12.9, wind_gusts_10m: 26.6, precipitation: 0, is_day: 1 },
    daily: {
      time: ['2026-12-16', '2026-12-17', '2026-12-18'],
      weather_code: [3, 71, 95],
      temperature_2m_max: [36.3, 28.4, 44.2],
      temperature_2m_min: [25, 10.2, 20.2],
      precipitation_sum: [0, 0.449, 0.1],
      snowfall_sum: [0, 3.142, 0],
      precipitation_probability_max: [12, 67, 55],
      wind_speed_10m_max: [22.2, 13.2, 30.7],
      wind_gusts_10m_max: [40.5, 21, 45.2],
    },
  };
  const live = buildWeatherFromOpenMeteo(sample, { id: 'denver', name: 'Denver, Colorado', lat: 39.7392, lon: -104.9847 });
  const place = live.places.denver;
  assert.equal(place.live, true);
  assert.equal(place.provider, 'Open-Meteo');
  assert.equal(place.timezone, 'America/Denver');
  assert.equal(place.place.name, 'Denver, Colorado');
  assert.equal(place.current.temp, 34.1);
  assert.equal(place.current.feels, 22);
  assert.equal(place.current.humidity, 24);
  assert.equal(place.current.icon, '🌤');
  assert.equal(place.current.text, 'Mainly clear');
  assert.equal(place.days.length, 3);
  assert.equal(place.days[0].hi, 36.3);
  assert.equal(place.days[0].lo, 25);
  assert.equal(place.days[0].conf, 'high');
  assert.equal(place.days[1].icon, '🌨');
  assert.equal(place.days[1].conf, 'high');
  assert.equal(place.days[2].conf, 'good');
  assert.ok(place.days[1].flags.some((f) => f.includes('snow')));
  assert.equal(place.days[2].icon, '⛈');
  assert.equal(place.sources.models, true);
  assert.equal(place.alerts.length, 0);
  const normalized = normalizeWeather(live, makeWeatherSeed(T));
  assert.equal(normalized.places.denver.live, true);
  assert.equal(normalized.places.denver.current.temp, 34.1);
  assert.equal(normalized.places.denver.provider, 'Open-Meteo');
  const outlook = weatherOutlook(normalized, '5day');
  assert.equal(outlook.live, true);
  assert.equal(outlook.provider, 'Open-Meteo');
  assert.equal(outlook.current.temp, 34.1);
  assert.equal(outlook.days.length, 3);

  let called = '';
  const mockFetch = async (url) => {
    called = String(url);
    return { ok: true, json: async () => sample };
  };
  const fetched = await fetchLiveWeather({ id: 'denver', name: 'Denver', lat: 39.74, lon: -104.98 }, { fetchImpl: mockFetch });
  assert.ok(called.startsWith('https://api.open-meteo.com/v1/forecast?'));
  assert.ok(called.includes('latitude=39.74'));
  assert.ok(called.includes('longitude=-104.98'));
  assert.ok(called.includes('forecast_days=14'));
  assert.ok(called.includes('temperature_unit=fahrenheit'));
  assert.equal(fetched.places.denver.live, true);
  await assert.rejects(() => fetchLiveWeather({ id: 'x', name: 'X' }, { fetchImpl: mockFetch }));
  await assert.rejects(() => fetchLiveWeather(DEFAULT_WEATHER_PLACE, { fetchImpl: async () => ({ ok: false, json: async () => ({}) }) }));
  await assert.rejects(() => fetchLiveWeather(DEFAULT_WEATHER_PLACE, { fetchImpl: async () => ({ ok: true, json: async () => ({ daily: { time: [] } }) }) }));

  let geoUrl = '';
  const geoFetch = async (url) => {
    geoUrl = String(url);
    return { ok: true, json: async () => ({ results: [{ id: 5419384, name: 'Denver', admin1: 'Colorado', latitude: 39.73915, longitude: -104.9847 }] }) };
  };
  const found = await searchWeatherPlace('Denver', { fetchImpl: geoFetch });
  assert.equal(found.name, 'Denver, Colorado');
  assert.equal(found.lat, 39.73915);
  assert.equal(found.lon, -104.9847);
  assert.ok(geoUrl.startsWith('https://geocoding-api.open-meteo.com/v1/search?'));
  assert.equal(await searchWeatherPlace('D', { fetchImpl: geoFetch }), null);
  assert.equal(await searchWeatherPlace('Nowhere', { fetchImpl: async () => ({ ok: true, json: async () => ({}) }) }), null);
});

test('dashboard pager: distance, flick speed and edge resistance targets', () => {
  assert.equal(pagerTarget({ index: 0, slides: 2, dx: -90, vx: 0, width: 390 }), 1);
  assert.equal(pagerTarget({ index: 0, slides: 2, dx: -30, vx: 0, width: 390 }), 0);
  assert.equal(pagerTarget({ index: 0, slides: 2, dx: -30, vx: -0.8, width: 390 }), 1);
  assert.equal(pagerTarget({ index: 1, slides: 2, dx: 30, vx: 0.8, width: 390 }), 0);
  assert.equal(pagerTarget({ index: 0, slides: 3, dx: 140, vx: 1.2, width: 390 }), 0);
  assert.equal(pagerTarget({ index: 2, slides: 3, dx: -140, vx: -1.2, width: 390 }), 2);
  assert.equal(pagerTarget({ index: 1, slides: 3, dx: 16, vx: 0.9, width: 390 }), 0);
  assert.equal(pagerTarget({ index: 1, slides: 3, dx: -16, vx: -0.9, width: 390 }), 2);
});

test('tile templates: every widget has defaults, variables merge, and cards build from templates', () => {
  assert.deepEqual(Object.keys(TILE_TEMPLATES).sort(), DASH_WIDGETS.map((w) => w.id).sort());
  for (const w of DASH_WIDGETS) {
    const tpl = TILE_TEMPLATES[w.id];
    assert.ok(tpl.title, `${w.id} has a title`);
    assert.ok(tpl.icon, `${w.id} has an icon`);
  }
  assert.equal(tileDensity(3), 'micro');
  assert.equal(tileDensity(4), 'micro');
  assert.equal(tileDensity(6), 'compact');
  assert.equal(tileDensity(8), 'regular');
  assert.equal(tileDensity(12), 'regular');
  assert.equal(tileDensity(15), 'wide');
  assert.equal(tileDensity(24), 'wide');

  // Variables can override one tile without touching template defaults.
  const custom = resolveTileTemplate('capture', { title: 'Quick add', icon: 'notes' });
  assert.equal(custom.title, 'Quick add');
  assert.equal(custom.icon, 'notes');
  assert.equal(custom.tools, 'head');
  assert.equal(TILE_TEMPLATES.capture.title, 'Add a thought');
  assert.equal(TILE_TEMPLATES.capture.icon, 'spark');
  assert.ok(TILE_TEMPLATE_VARIABLES.includes('body'));

  const plan = tileCard('plan', {
    meta: '<span class="hint">2 open</span>',
    links: [
      { label: 'Calendar', icon: 'calendar', nav: 'calendar', title: 'Open the calendar' },
      { label: 'Open Syncraft', icon: 'external', href: 'https://example.com', external: true },
    ],
    body: '<div class="plan-body">x</div>',
  });
  assert.match(plan, /<section class="card" data-tile-template="plan">/);
  assert.match(plan, /class="card-title" title="Today’s plan"/);
  assert.match(plan, /class="tile-title-text">Today’s plan<\/span>/);
  assert.match(plan, /class="hint">2 open<\/span>/);
  assert.match(plan, /class="tile-head-links"/);
  assert.match(plan, /<span class="tile-link-label">Calendar<\/span>/);
  assert.match(plan, /data-nav="calendar" title="Open the calendar"/);
  assert.match(plan, /<a class="card-link" href="https:\/\/example.com" target="_blank" rel="noopener noreferrer" title="Open Syncraft"/);
  assert.match(plan, /<div class="plan-body">x<\/div>/);

  const library = tileCard('library', { attrs: 'id="syncraft-library"', body: '' });
  assert.match(library, /class="card lib-card" data-tile-template="library" id="syncraft-library"/);
  assert.match(library, /class="card-head lib-head"/);

  // Headless content-first tiles put their gear slot in the corner.
  const clock = tileCard('timeDate', { body: '<div class="dash-clock-body">clock</div>' });
  assert.match(clock, /class="card dash-clock-card" data-tile-template="timeDate"/);
  assert.doesNotMatch(clock, /card-head/);
  assert.match(clock, /class="tile-corner-tools" data-tile-tools/);
  assert.match(clock, /dash-clock-body/);
  const timer = tileCard('timer', { body: '<div class="timer-compact">25:00</div>' });
  assert.doesNotMatch(timer, /card-head/);
  assert.match(timer, /data-tile-tools/);

  // Any template can switch back to a head row or custom title.
  const withHead = tileCard('timer', { head: true, tools: 'head', title: 'Timer', meta: 'hi', body: '<div>t</div>' });
  assert.match(withHead, /class="card-head"/);
  assert.doesNotMatch(withHead, /data-tile-tools/);
  assert.match(withHead, /tile-title-text">Timer<\/span>/);
  const escaped = tileCard('ideas', { title: 'A <b> & "B"', body: '' });
  assert.match(escaped, /title="A &lt;b&gt; &amp; &quot;B&quot;"/);
  assert.match(escaped, /class="tile-title-text">A &lt;b&gt; &amp; &quot;B&quot;<\/span>/);
});


test('tile templates: custom templates save, load, assign and call by id', () => {
  const data = new Map();
  const storage = {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => { data.set(key, String(value)); },
    removeItem: (key) => { data.delete(key); },
  };
  resetTileTemplates(storage);

  // Create a custom shell and store it.
  const id = createTileTemplate({ title: 'Compact shell', icon: 'notes', head: false, tools: 'corner', className: 'my-shell' }, storage);
  assert.equal(id, 'custom-1');
  assert.ok(data.has(TILE_TEMPLATE_KEY));
  const saved = loadTileTemplateStore(storage);
  assert.equal(saved.templates[id].title, 'Compact shell');
  assert.equal(saved.templates[id].head, false);
  assert.equal(saved.templates[id].tools, 'corner');
  assert.ok(listTileTemplates().some((t) => t.id === id && !t.builtin && t.title === 'Compact shell'));

  // Call the template directly for one tile.
  const direct = tileCard('plan', { template: id, body: '<div class="plan-body">x</div>' });
  assert.match(direct, /class="card my-shell" data-tile-template="custom-1" data-tile-widget="plan"/);
  assert.doesNotMatch(direct, /card-head/);
  assert.match(direct, /class="tile-corner-tools" data-tile-tools/);
  assert.match(direct, /class="plan-body">x<\/div>/);

  // Assign it to a widget, then reset the assignment.
  assignTileTemplate('plan', id, storage);
  assert.equal(getAssignedTemplate('plan'), id);
  const assigned = tileCard('plan', { body: '<div>y</div>' });
  assert.match(assigned, /data-tile-template="custom-1" data-tile-widget="plan"/);
  assignTileTemplate('plan', '', storage);
  assert.equal(getAssignedTemplate('plan'), '');
  assert.match(tileCard('plan', { body: '' }), /data-tile-template="plan"/);

  // Override a built-in template, then remove the override.
  saveTileTemplate('ideas', { title: 'Inbox' }, storage);
  assert.equal(resolveTileTemplate('ideas').title, 'Inbox');
  assert.equal(TILE_TEMPLATES.ideas.title, 'Thought inbox');
  assert.ok(listTileTemplates().some((t) => t.id === 'ideas' && t.overridden));
  assert.equal(deleteTileTemplate('ideas', storage), true);
  assert.equal(resolveTileTemplate('ideas').title, 'Thought inbox');

  // Copy a built-in into a new custom template.
  const copyId = duplicateTileTemplate('timer', storage);
  assert.equal(copyId, 'timer-copy');
  assert.equal(resolveTileTemplate(copyId).title, 'Focus timer copy');
  assert.equal(resolveTileTemplate(copyId).head, false);
  assert.equal(deleteTileTemplate(copyId, storage), true);

  // Stored templates load back into a fresh store.
  const loaded = loadTileTemplateStore(storage);
  assert.equal(loaded.templates['custom-1'].title, 'Compact shell');
  assert.equal(getTileTemplateStore().templates['custom-1'].title, 'Compact shell');

  resetTileTemplates(storage);
  assert.equal(data.has(TILE_TEMPLATE_KEY), false);
  assert.equal(resolveTileTemplate('plan').title, 'Today’s plan');
});

test('needed list: categories, items, summary, text and print html', () => {
  const seed = makeSeed(T);
  assert.ok(seed.needed.categories.length >= 5);
  assert.ok(NEEDED_DEFAULT.some((c) => c.name === 'Groceries'));
  const norm = normalizeNeeded(seed.needed);
  const sum = neededSummary(norm);
  assert.ok(sum.open > 0);
  assert.ok(sum.categories >= 5);
  let n = addNeededCategory(norm, 'Gym gear');
  assert.equal(n.categories.at(-1).name, 'Gym gear');
  const catId = n.categories.at(-1).id;
  n = addNeededItem(n, catId, 'Lifting belt');
  assert.equal(n.categories.at(-1).items.at(-1).text, 'Lifting belt');
  const itemId = n.categories.at(-1).items.at(-1).id;
  n = toggleNeededItem(n, catId, itemId);
  assert.equal(n.categories.at(-1).items.at(-1).done, true);
  n = removeNeededItem(n, catId, itemId);
  assert.equal(n.categories.at(-1).items.length, 0);
  n = addNeededItem(n, catId, 'Chalk');
  n = toggleNeededItem(n, catId, n.categories.at(-1).items.at(-1).id);
  n = clearDoneNeeded(n, catId);
  assert.equal(n.categories.at(-1).items.length, 0);
  n = removeNeededCategory(n, catId);
  assert.ok(!n.categories.some((c) => c.id === catId));
  const text = neededText(norm);
  assert.match(text, /NEEDED LIST/);
  assert.match(text, /GROCERIES/);
  assert.match(text, /\[x\] Oats/);
  const html = neededPrintHtml(norm);
  assert.match(html, /<!doctype html>/);
  assert.match(html, /Toothpaste/);
  assert.match(html, /class="done"/);
});

test('layout profiles: defaults, save and load', () => {
  const mem = new Map();
  const storage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)) };
  const defs = defaultProfiles();
  assert.deepEqual(PROFILE_IDS, ['work', 'study', 'evening', 'launch']);
  assert.ok(defs.work.pages[0].includes('plan'));
  assert.ok(defs.study.pages[0].includes('cards'));
  assert.ok(defs.evening.pages[0].includes('needed'));
  assert.equal(defs.launch.slides, 1);
  assert.deepEqual(defs.launch.pages, [LAUNCH_WIDGETS]);
  for (const id of LAUNCH_WIDGETS) assert.deepEqual(defs.launch.sizes[id], { w: 6, h: 0 });
  const layout = defaultDashLayout();
  layout.pages[0] = ['timer', 'plan'];
  saveProfile('work', layout, storage);
  assert.ok(mem.has(PROFILES_KEY));
  const loaded = loadProfiles(storage);
  assert.deepEqual(loaded.work.pages[0], ['timer', 'plan']);
  assert.ok(loaded.study.pages[0].includes('cards'));
});

test('smart tidy: priority sort clears columns and snapshots restore', () => {
  const base = defaultDashLayout();
  const sorted = sortPageByPriority(base, 0);
  assert.equal(sorted.pages[0][0], 'plan');
  assert.equal(sorted.pages[0][1], 'due');
  assert.equal(sorted.sizes.plan.x, undefined);
  const mem = new Map();
  const storage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)) };
  saveTidySnapshot(base, 0, storage);
  assert.equal(hasTidySnapshot(0, storage), true);
  const changed = defaultDashLayout();
  changed.pages[0] = ['timer', 'plan'];
  changed.sizes.timer = { w: 6, h: 0, x: 0 };
  const restored = restoreTidySnapshot(changed, 0, storage);
  assert.deepEqual(restored.pages[0], base.pages[0]);
  assert.equal(restored.sizes.timer.w, base.sizes.timer.w);
  assert.equal(restored.sizes.timer.h, base.sizes.timer.h);
});

test('search: needed list items appear in global search', () => {
  const seed = makeSeed(T);
  const groups = searchEverything(seed, 'toothpaste', T);
  const records = groups.find((g) => g.label === 'Records');
  assert.ok(records);
  const tooth = records.items.find((r) => r.type === 'needed' && r.title === 'Toothpaste');
  assert.ok(tooth);
  assert.match(tooth.sub, /Toiletries/);
  assert.equal(tooth.id, 'toiletries:t1');
  const byCat = searchEverything(seed, 'groceries', T).find((g) => g.label === 'Records').items.filter((r) => r.type === 'needed');
  assert.ok(byCat.length >= 3);
});

test('dashboard layout: version 9 saves gain the Needed list tile without height changes', () => {
  const makeStore = (value) => ({
    data: { [DASH_KEY]: JSON.stringify(value) },
    getItem(k) { return Object.prototype.hasOwnProperty.call(this.data, k) ? this.data[k] : null; },
    setItem(k, v) { this.data[k] = String(v); },
    removeItem(k) { delete this.data[k]; },
  });
  const v9 = makeStore({
    slides: 2,
    pages: [
      ['timeDate', 'weather', 'calculator', 'timer', 'pulse', 'capture', 'history', 'cards', 'calendarMini', 'plan', 'ideas', 'todos', 'loose', 'checklists', 'due'],
      ['calendarMonth', 'library', 'emails'],
    ],
    sizes: { plan: { w: 6, h: 6, x: 6 }, library: { w: 13, h: 4, x: 11 } },
    v: 9,
  });
  const migrated = loadDashLayout(v9);
  assert.ok(migrated.pages[0].includes('needed'));
  assert.equal(migrated.pages[0].length, 16);
  assert.deepEqual(migrated.sizes.plan, { w: 6, h: 6, x: 6 });
  assert.deepEqual(migrated.sizes.library, { w: 13, h: 4, x: 11 });
  assert.equal(JSON.parse(v9.data[DASH_KEY]).v, DASH_VERSION);
});

test('tile builder: built-in specs match dashboard widgets exactly', () => {
  assert.deepEqual(
    BUILTIN_TILE_SPECS.map(({ id, title, span, minW }) => ({ id, title, span, minW })),
    DASH_WIDGETS,
  );
  for (const spec of BUILTIN_TILE_SPECS) {
    assert.ok(spec.icon, `${spec.id} has an icon`);
    assert.ok(builtinTileSpec(spec.id));
  }
  assert.equal(builtinTileSpec('needed').title, 'Needed list');
  assert.equal(builtinTileSpec('needed').minW, 3);
  assert.equal(builtinTileSpec('timeDate').span, 12);
  assert.equal(builtinTileSpec('missing'), null);
});

test('tile builder: custom blocks, size variants, checklist toggle and dashboard add', () => {
  const mem = new Map();
  const storage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
  resetBuilderStore(storage);
  const doc = saveBuilderTile({
    title: 'Gym plan', icon: 'check', width: 12, minW: 4,
    blocks: [
      { id: 'b1', type: 'checklist', heading: 'Today', items: [{ text: 'Stretch', done: false }, { text: 'Run', done: true }] },
      { id: 'b2', type: 'stat', label: 'Water', value: '4 cups', note: 'Half way' },
      { id: 'b3', type: 'links', heading: 'Links', links: [{ label: 'Dashboard', act: 'nav-today' }, { label: 'Docs', href: 'https://example.com' }] },
    ],
    variants: { micro: { columns: 1, hide: ['b2', 'b3'] }, wide: { columns: 2, hide: [] } },
  }, storage);
  assert.match(doc.id, /^tile-/);
  assert.equal(doc.title, 'Gym plan');
  assert.equal(doc.width, 12);
  assert.equal(doc.minW, 4);
  assert.equal(doc.variants.micro.hide.length, 2);
  assert.equal(doc.variants.wide.columns, 2);
  assert.ok(mem.has(BUILDER_KEY));
  const wide = builderBodyHtml(doc, 'wide');
  assert.match(wide, /tb-cols-2/);
  assert.match(wide, /Gym plan|Today|Stretch/);
  assert.match(wide, /4 cups/);
  assert.match(wide, /href="https:\/\/example.com"/);
  const micro = builderBodyHtml(doc, 'micro');
  assert.match(micro, /Stretch/);
  assert.ok(!micro.includes('4 cups'));
  assert.ok(!micro.includes('example.com'));
  const card = builderDocCard(doc, 'compact');
  assert.match(card, /Gym plan/);
  assert.match(card, /builder-card/);
  toggleBuilderCheck(doc.id, 'b1', 0, storage);
  assert.equal(getBuilderTile(doc.id).blocks[0].items[0].done, true);
  assert.equal(checklistToLines(getBuilderTile(doc.id).blocks[0].items).split('\n')[0], '[x] Stretch');
  assert.deepEqual(parseChecklistLines('[x] Done\n[ ] Open\nPlain'), [{ text: 'Done', done: true }, { text: 'Open', done: false }, { text: 'Plain', done: false }]);
  assert.equal(linksToLines(parseLinkLines('Docs | https://example.com\nEdit | act:dash-edit\nToday | nav:today')), 'Docs | https://example.com\nEdit | act:dash-edit\nToday | nav:today');

  // Custom tiles join the dashboard widget list and keep their size.
  assert.ok(getCustomTileWidgets().some((w) => w.id === doc.id && w.custom === true));
  assert.equal(widgetDef(doc.id).title, 'Gym plan');
  assert.equal(widgetDef(doc.id).custom, true);
  assert.equal(widgetMinW(doc.id), 4);
  const layout = addWidget(defaultDashLayout(), doc.id, 0);
  assert.ok(layout.pages[0].includes(doc.id));
  assert.equal(widgetSize(layout, doc.id).w, 12);
  const roundTrip = normalizeDashLayout(JSON.parse(JSON.stringify(layout)));
  assert.ok(roundTrip.pages[0].includes(doc.id));
  const copy = duplicateBuilderTile(doc.id, storage);
  assert.notEqual(copy.id, doc.id);
  assert.match(copy.title, /copy/);
  assert.equal(deleteBuilderTile(copy.id, storage), true);
  assert.ok(!getCustomTileWidgets().some((w) => w.id === copy.id));
  resetBuilderStore(storage);
});

test('needed list editor: kinds, notes, edit, rename, move and filter', () => {
  const seed = makeSeed(T);
  assert.deepEqual(NEEDED_KINDS, ['buy', 'get', 'lookinto', 'do', 'ask', 'check']);
  assert.equal(neededKindLabel('lookinto'), 'Look into');
  assert.equal(neededKindLabel('other'), 'Buy');
  const norm = normalizeNeeded(seed.needed);
  const stand = norm.categories.find((c) => c.id === 'computers').items.find((i) => i.text === 'Laptop stand');
  assert.equal(stand.kind, 'lookinto');
  assert.equal(stand.note, 'Check second-hand shops');
  const milk = norm.categories.find((c) => c.id === 'groceries').items[0];
  assert.equal(milk.kind, 'buy');
  assert.equal(milk.note, '2% if in stock');
  // Old saves without kind or note get safe defaults.
  const old = normalizeNeeded({ categories: [{ id: 'old', name: 'Old list', items: [{ id: 'a', text: 'Bread', done: false }] }] });
  assert.equal(old.categories[0].items[0].kind, 'buy');
  assert.equal(old.categories[0].items[0].note, '');
  const sum = neededSummary(norm);
  assert.ok(sum.kinds.buy.open >= 4);
  assert.ok(sum.kinds.lookinto.open >= 1);
  let n = addNeededCategory(norm, 'Pharmacy');
  const catId = n.categories.at(-1).id;
  n = addNeededItem(n, catId, 'Bandages', 'get', 'Large box');
  let item = n.categories.at(-1).items.at(-1);
  assert.equal(item.kind, 'get');
  assert.equal(item.note, 'Large box');
  n = updateNeededItem(n, catId, item.id, { text: 'Plasters', kind: 'lookinto', note: 'Ask the chemist' });
  item = n.categories.at(-1).items.at(-1);
  assert.equal(item.text, 'Plasters');
  assert.equal(item.kind, 'lookinto');
  assert.equal(item.note, 'Ask the chemist');
  n = addNeededItem(n, catId, 'Vitamins', 'buy');
  const beforeMove = n.categories.at(-1).items.map((i) => i.text);
  n = moveNeededItem(n, catId, n.categories.at(-1).items[1].id, -1);
  assert.deepEqual(n.categories.at(-1).items.map((i) => i.text), [beforeMove[1], beforeMove[0]]);
  // Move an item to another group and keep its text, kind and note.
  const moving = n.categories.at(-1).items[0];
  n = moveNeededItemToCategory(n, catId, moving.id, 'computers');
  const movedTo = n.categories.find((c) => c.id === 'computers').items.at(-1);
  assert.equal(movedTo.id, moving.id);
  assert.equal(movedTo.text, moving.text);
  assert.equal(movedTo.kind, moving.kind);
  assert.equal(movedTo.note, moving.note);
  assert.ok(!n.categories.find((c) => c.id === catId).items.some((i) => i.id === moving.id));
  const sameGroup = moveNeededItemToCategory(n, 'computers', movedTo.id, 'computers');
  assert.equal(sameGroup.categories.find((c) => c.id === 'computers').items.length, n.categories.find((c) => c.id === 'computers').items.length);
  n = renameNeededCategory(n, catId, 'Health');
  assert.equal(n.categories.at(-1).name, 'Health');
  const beforeCat = n.categories.map((c) => c.id);
  n = moveNeededCategory(n, catId, -1);
  assert.equal(n.categories.at(-2).id, catId);
  assert.equal(n.categories.length, beforeCat.length);
  const onlyLook = filterNeededByKind(norm, 'lookinto');
  assert.ok(onlyLook.categories.every((c) => c.items.every((i) => i.kind === 'lookinto')));
  assert.ok(onlyLook.categories.some((c) => c.items.some((i) => i.text === 'Laptop stand')));
  assert.equal(filterNeededByKind(norm, 'all').categories.length, norm.categories.length);
  const text = neededText(norm);
  assert.match(text, /Milk \(Buy\)/);
  assert.match(text, /Laptop stand \(Look into\) — Check second-hand shops/);
  const html = neededPrintHtml(norm);
  assert.match(html, /Look into/);
  assert.match(html, /Check second-hand shops/);
  // Grand list: every item once, open items first, with its group name and kind filter.
  const flat = neededFlatItems(norm);
  assert.equal(flat.length, neededSummary(norm).total);
  const firstDone = flat.findIndex((r) => r.done);
  assert.ok(firstDone > 0);
  assert.ok(flat.slice(firstDone).every((r) => r.done));
  assert.ok(flat.slice(0, firstDone).every((r) => !r.done));
  const standRow = flat.find((r) => r.text === 'Laptop stand');
  assert.equal(standRow.categoryId, 'computers');
  assert.equal(standRow.categoryName, 'Computers');
  assert.equal(standRow.kind, 'lookinto');
  const flatLook = neededFlatItems(norm, 'lookinto');
  assert.ok(flatLook.length >= 1);
  assert.ok(flatLook.every((r) => r.kind === 'lookinto'));
});

test('needed list: tile supports every dashboard width from 3 to 24 columns', () => {
  const spec = builtinTileSpec('needed');
  assert.ok(spec);
  assert.equal(spec.span, 8);
  assert.equal(spec.minW, 3);
  assert.ok(spec.options.some((o) => /Categories/.test(o)));
  assert.equal(widgetMinW('needed'), 3);
  let layout = defaultDashLayout();
  assert.ok(layout.pages[0].includes('needed'));
  for (const width of WIDTH_STEPS) {
    if (width < 3) continue;
    layout = setWidgetSize(layout, 'needed', { w: width, h: 0 });
    assert.equal(widgetSize(layout, 'needed').w, width);
    const density = tileDensity(width);
    assert.ok(['micro', 'compact', 'regular', 'wide'].includes(density));
  }
  assert.equal(tileDensity(3), 'micro');
  assert.equal(tileDensity(6), 'compact');
  assert.equal(tileDensity(8), 'regular');
  assert.equal(tileDensity(12), 'regular');
  assert.equal(tileDensity(16), 'wide');
  assert.equal(tileDensity(24), 'wide');
});

test('workday pages: matrix, 15-minute schedule, meetings, projects, breakdown, deadlines, reviews', () => {
  const w0 = defaultWorkday(T);
  assert.equal(MATRIX_QUADRANTS.length, 4);
  assert.equal(SLOT_TIMES[0], '07:00');
  assert.equal(SLOT_TIMES.at(-1), '21:45');
  assert.equal(SLOT_TIMES.length, 60);
  assert.equal(w0.meetings.length, 1);
  assert.equal(w0.projects.length, 1);
  assert.equal(w0.deadlines.length, 4);
  const sum0 = workdaySummary(w0, T);
  assert.ok(sum0.matrixOpen >= 5);
  assert.equal(sum0.daySlots, 3);
  assert.equal(sum0.deadlinesOpen, 4);

  // Matrix: add, tick, move between boxes, remove and edit fields.
  let w = addMatrixItem(w0, 'do', 'Write the conclusion');
  const added = w.matrix.quadrants.do.at(-1);
  assert.equal(added.text, 'Write the conclusion');
  w = toggleMatrixItem(w, 'do', added.id);
  assert.equal(w.matrix.quadrants.do.at(-1).done, true);
  w = moveMatrixItem(w, 'do', added.id, 'schedule');
  assert.ok(!w.matrix.quadrants.do.some((i) => i.id === added.id));
  assert.equal(w.matrix.quadrants.schedule.at(-1).text, 'Write the conclusion');
  assert.equal(moveMatrixItem(w, 'schedule', added.id, 'schedule').matrix.quadrants.schedule.length, w.matrix.quadrants.schedule.length);
  w = removeMatrixItem(w, 'schedule', added.id);
  assert.ok(!w.matrix.quadrants.schedule.some((i) => i.id === added.id));
  w = setMatrixField(w, 'goal', 'Ship the essay plan');
  w = setMatrixField(w, 'notes', 'One block before lunch.');
  w = setMatrixField(w, 'priority', 'Essay outline', 1);
  w = setMatrixField(w, 'date', addDays(T, 1));
  assert.equal(w.matrix.goal, 'Ship the essay plan');
  assert.equal(w.matrix.priorities[1], 'Essay outline');
  assert.equal(w.matrix.date, addDays(T, 1));

  // 15-minute schedule: set, clear and ignore bad input.
  w = setScheduleSlot(w, T, '08:15', 'Read notes');
  assert.equal(w.schedule.days[T]['08:15'], 'Read notes');
  assert.equal(workdaySummary(w, T).daySlots, 4);
  w = setScheduleSlot(w, T, '08:15', '');
  assert.ok(!w.schedule.days[T]['08:15']);
  assert.equal(setScheduleSlot(w, T, '99:99', 'x').schedule.days[T]['99:99'], undefined);
  w = clearScheduleDay(w, T);
  assert.ok(!w.schedule.days[T]);

  // Meetings and action items.
  w = addMeeting(w0, { topic: 'Project sync', date: addDays(T, 1), time: '10:30' });
  const meeting = w.meetings[0];
  assert.equal(meeting.topic, 'Project sync');
  assert.equal(meeting.time, '10:30');
  w = updateMeeting(w, meeting.id, { discussion: 'Talked about scope', takeaways: 'Cut two features', followUp: 'Send plan' });
  const updated = w.meetings.find((m) => m.id === meeting.id);
  assert.equal(updated.discussion, 'Talked about scope');
  assert.equal(updated.followUp, 'Send plan');
  w = addMeetingAction(w, meeting.id, 'Draft the plan', addDays(T, 2));
  const action = w.meetings.find((m) => m.id === meeting.id).actions.at(-1);
  assert.equal(action.text, 'Draft the plan');
  w = toggleMeetingAction(w, meeting.id, action.id);
  assert.equal(w.meetings.find((m) => m.id === meeting.id).actions.at(-1).done, true);
  w = removeMeetingAction(w, meeting.id, action.id);
  assert.equal(w.meetings.find((m) => m.id === meeting.id).actions.length, 0);
  w = removeMeeting(w, meeting.id);
  assert.equal(w.meetings.length, 1);

  // Project planner.
  w = addProject(w0, { name: 'Revision timetable', due: addDays(T, 3) });
  const proj = w.projects[0];
  assert.equal(proj.name, 'Revision timetable');
  assert.equal(proj.status, 'Planning');
  assert.ok(PROJECT_STATUSES.includes('In progress'));
  w = updateProject(w, proj.id, { status: 'In progress', objective: 'Cover every week', budget: '£5', people: 'Sam', challenges: 'Time', notes: 'Start Monday', resources: 'Textbook', due: addDays(T, 4) });
  const up = w.projects.find((p) => p.id === proj.id);
  assert.equal(up.status, 'In progress');
  assert.equal(up.objective, 'Cover every week');
  assert.equal(up.budget, '£5');
  assert.equal(updateProject(w, proj.id, { status: 'Bogus' }).projects.find((p) => p.id === proj.id).status, 'In progress');
  w = addProjectTask(w, proj.id, 'List topics');
  const task = w.projects.find((p) => p.id === proj.id).tasks.at(-1);
  w = toggleProjectTask(w, proj.id, task.id);
  assert.equal(w.projects.find((p) => p.id === proj.id).tasks.at(-1).done, true);
  w = removeProjectTask(w, proj.id, task.id);
  assert.equal(w.projects.find((p) => p.id === proj.id).tasks.length, 0);
  w = addProjectMilestone(w, proj.id, 'Timetable draft', addDays(T, 2));
  const ms = w.projects.find((p) => p.id === proj.id).milestones.at(-1);
  w = toggleProjectMilestone(w, proj.id, ms.id);
  assert.equal(w.projects.find((p) => p.id === proj.id).milestones.at(-1).done, true);
  w = removeProjectMilestone(w, proj.id, ms.id);
  w = removeProject(w, proj.id);
  assert.equal(w.projects.length, 1);

  // Task breakdown.
  w = addBreakdown(w0, { title: 'Lab report', due: addDays(T, 2) });
  const bd = w.breakdown[0];
  w = updateBreakdown(w, bd.id, { title: 'Cell division lab report', due: addDays(T, 3) });
  assert.equal(w.breakdown.find((b) => b.id === bd.id).due, addDays(T, 3));
  w = addBreakdownStep(w, bd.id, 'Write intro', 15);
  const step = w.breakdown.find((b) => b.id === bd.id).steps.at(-1);
  assert.equal(step.minutes, 15);
  w = toggleBreakdownStep(w, bd.id, step.id);
  assert.equal(w.breakdown.find((b) => b.id === bd.id).steps.at(-1).done, true);
  w = removeBreakdownStep(w, bd.id, step.id);
  assert.equal(w.breakdown.find((b) => b.id === bd.id).steps.length, 0);
  w = removeBreakdown(w, bd.id);
  assert.equal(w.breakdown.length, 1);

  // Deadline tracker.
  w = addDeadline(w0, { title: 'Essay draft', date: addDays(T, 2), priority: 'high' });
  const dl = w.deadlines.at(-1);
  assert.equal(dl.priority, 'high');
  w = updateDeadline(w, dl.id, { title: 'Essay first draft', date: addDays(T, 3), priority: 'low' });
  const upDl = w.deadlines.find((d) => d.id === dl.id);
  assert.equal(upDl.title, 'Essay first draft');
  assert.equal(upDl.priority, 'low');
  w = toggleDeadline(w, dl.id);
  assert.equal(w.deadlines.find((d) => d.id === dl.id).done, true);
  w = removeDeadline(w, dl.id);
  assert.ok(!w.deadlines.some((d) => d.id === dl.id));

  // Weekly review saves per week.
  const wk = startOfWeek(T);
  let rw = setReviewField(w0, wk, 'wins', 'Finished two chapters');
  rw = setReviewField(rw, wk, 'priority', 'Start essay', 0);
  rw = setReviewField(rw, wk, 'notes', 'Keep gym mornings');
  assert.equal(reviewFor(rw, wk).wins, 'Finished two chapters');
  assert.equal(reviewFor(rw, wk).priorities[0], 'Start essay');
  assert.equal(workdaySummary(rw, T).reviews, 1);
  assert.equal(reviewFor(rw, addDays(wk, 7)).wins, '');
  assert.equal(reviewFor(rw, wk).notes, 'Keep gym mornings');

  // Old saves without a workday block fall back to the seed default; bad data is cleaned.
  const fallback = normalizeWorkday(undefined, w0);
  assert.equal(fallback.meetings.length, 1);
  const dirty = normalizeWorkday({ matrix: { quadrants: { do: [{ text: '' }, { text: 'Real task', done: 'yes' }] } }, deadlines: [{ title: 'Bad date', date: 'nope', priority: 'urgent' }], reviews: { bad: {} } });
  assert.equal(dirty.matrix.quadrants.do.length, 1);
  assert.equal(dirty.matrix.quadrants.do[0].done, false);
  assert.equal(dirty.deadlines[0].date, '');
  assert.equal(dirty.deadlines[0].priority, 'medium');
  assert.equal(Object.keys(dirty.reviews).length, 0);
});

test('planner pages: index data, monthly planner, budget, review, quarterly, year, templates and custom pages', () => {
  const p0 = defaultPlannerPages(T);
  const month = T.slice(0, 7);
  const year = T.slice(0, 4);
  assert.equal(NOTE_PAPERS.length, 5);
  assert.ok(NOTE_PAPERS.some((t) => t.id === 'grid'));
  assert.ok(PAGE_SECTIONS.includes('Personal'));
  assert.equal(validMonth('2026-12'), '2026-12');
  assert.equal(validMonth('bad'), '');
  assert.equal(shiftMonth('2026-12', 1), '2027-01');
  assert.equal(shiftMonth('2026-01', -1), '2025-12');

  // Monthly planner to-dos and notes.
  let p = addMonthTodo(p0, month, 'Print the revision timetable');
  const todo = p.months[month].todos.at(-1);
  assert.equal(todo.text, 'Print the revision timetable');
  p = toggleMonthTodo(p, month, todo.id);
  assert.equal(p.months[month].todos.at(-1).done, true);
  p = removeMonthTodo(p, month, todo.id);
  assert.ok(!p.months[month].todos.some((t) => t.id === todo.id));
  p = setMonthNotes(p, month, 'Quiet week planned.');
  assert.equal(p.months[month].notes, 'Quiet week planned.');
  assert.equal(addMonthTodo(p, 'bad', 'x').months[month].todos.length, p.months[month].todos.length);

  // Budget planner totals and rows.
  const base = budgetTotals(p.budgets[month]);
  assert.equal(base.income, 1380);
  assert.equal(base.expenses, 902);
  assert.equal(base.balance, 478);
  p = addBudgetRow(p0, month, 'expenses', 'Coffee', '5.50');
  let row = p.budgets[month].expenses.at(-1);
  assert.equal(row.amount, 5.5);
  p = updateBudgetRow(p, month, 'expenses', row.id, { label: 'Coffee and snacks', amount: 9 });
  row = p.budgets[month].expenses.find((r) => r.id === row.id);
  assert.equal(row.label, 'Coffee and snacks');
  assert.equal(row.amount, 9);
  assert.equal(budgetTotals(p.budgets[month]).balance, 478 - 9);
  p = removeBudgetRow(p, month, 'expenses', row.id);
  assert.ok(!p.budgets[month].expenses.some((r) => r.id === row.id));

  // Monthly review fields and rating.
  const prev = shiftMonth(month, -1);
  assert.equal(plannerReviewFor(p0, prev).rating, 4);
  p = setPlannerReviewField(p0, month, 'achievements', 'Finished the lab report');
  p = setPlannerReviewField(p, month, 'focus', 'Keep mornings for essays');
  p = setReviewRating(p, month, 5);
  assert.equal(plannerReviewFor(p, month).achievements, 'Finished the lab report');
  assert.equal(plannerReviewFor(p, month).focus, 'Keep mornings for essays');
  assert.equal(plannerReviewFor(p, month).rating, 5);
  p = setReviewRating(p, month, 5);
  assert.equal(plannerReviewFor(p, month).rating, 0);
  assert.equal(plannerReviewFor(p, 'bad').achievements, '');

  // Quarterly and year overviews.
  p = setQuarterField(p0, year, 2, 'theme', 'Exams and essays');
  p = setQuarterField(p, year, 2, 'goal', 'Finish the essay', 0);
  p = setQuarterField(p, year, 2, 'notes', 'Weekly check-in');
  assert.equal(quarterFor(p, year, 2).theme, 'Exams and essays');
  assert.equal(quarterFor(p, year, 2).goals[0], 'Finish the essay');
  assert.equal(quarterFor(p, year, 2).notes, 'Weekly check-in');
  assert.equal(quarterFor(p, year, 3).theme, '');
  p = setYearField(p, year, 'word', 'Calm');
  p = setYearField(p, year, 'goal', 'Read every day', 2);
  assert.equal(yearFor(p, year).word, 'Calm');
  assert.equal(yearFor(p, year).goals[2], 'Read every day');
  assert.equal(yearFor(p, '2030').word, '');

  // Custom pages.
  p = addCustomPage(p0, { title: 'Reading list', section: 'Education' });
  const custom = p.custom.at(-1);
  assert.equal(custom.title, 'Reading list');
  assert.equal(custom.section, 'Education');
  p = updateCustomPage(p, custom.id, { title: 'Reading list 2027', body: 'Two books a month', section: 'Personal' });
  const updated = p.custom.find((c) => c.id === custom.id);
  assert.equal(updated.title, 'Reading list 2027');
  assert.equal(updated.body, 'Two books a month');
  assert.equal(updated.section, 'Personal');
  p = removeCustomPage(p, custom.id);
  assert.ok(!p.custom.some((c) => c.id === custom.id));

  // Summary and old-save fallback.
  const sum = plannerPagesSummary(p0, T);
  assert.equal(sum.monthTodosOpen, 2);
  assert.equal(sum.customPages, 1);
  assert.equal(sum.budgetBalance, 478);
  const fallback = normalizePlannerPages(undefined, p0);
  assert.equal(fallback.months[month].todos.length, 3);
  const dirty = normalizePlannerPages({ months: { bad: { todos: [{ text: 'x' }] } }, budgets: { '2026-12': { income: [{ label: '', amount: 5 }, { label: 'Gift', amount: '12.5' }] } }, reviews: { bad: {} }, custom: [{ title: '' }, { title: 'Ideas' }] });
  assert.equal(Object.keys(dirty.months).length, 0);
  assert.equal(dirty.budgets['2026-12'].income.length, 1);
  assert.equal(dirty.budgets['2026-12'].income[0].amount, 12.5);
  assert.equal(Object.keys(dirty.reviews).length, 0);
  assert.equal(dirty.custom.length, 1);
  assert.equal(dirty.custom[0].section, 'Personal');
});

test('health trackers: sleep monitor, water intake, mood for 5 parts of the day and meal tracking', () => {
  const t0 = defaultHealthTrackers(T);
  const prev = addDays(T, -1);
  assert.equal(TRACKER_TABS.length, 6);
  assert.deepEqual(TRACKER_TABS, ['sleep', 'water', 'mood', 'meals', 'activity', 'body']);
  assert.equal(SLEEP_QUALITIES.length, 3);
  assert.equal(MOOD_PARTS.length, 5);
  assert.equal(MOOD_LABELS.length, 5);
  assert.equal(MEAL_SLOTS.length, 4);
  assert.equal(validDay('2026-12-17'), '2026-12-17');
  assert.equal(validDay('bad'), '');

  // Sleep monitor: hours from bedtime and wake time, quality and weekly summary.
  assert.equal(sleepHoursFrom('23:00', '07:00'), 8);
  assert.equal(sleepHoursFrom('23:30', '07:00'), 7.5);
  assert.equal(sleepHoursFrom('01:00', '07:00'), 6);
  assert.equal(sleepHoursFrom('', '07:00'), 0);
  let p = setSleep(t0, T, { bedtime: '22:30', wake: '06:30' });
  assert.equal(sleepFor(p, T).hours, 8);
  p = setSleep(p, T, { quality: 'average' });
  assert.equal(sleepFor(p, T).quality, 'average');
  p = setSleep(p, T, { hours: 7.5 });
  assert.equal(sleepFor(p, T).hours, 7.5);
  const ss = sleepSummary(p, T);
  assert.equal(ss.lastNight, 7.5);
  assert.equal(ss.quality, 'average');
  assert.equal(ss.nights7, 4);
  assert.equal(ss.good, 1);
  assert.equal(ss.average, 2);
  assert.equal(ss.poor, 1);
  assert.equal(ss.avg7, 6.9);
  assert.equal(sleepFor(p, 'bad').hours, 0);

  // Sleep note, score, insights and 7+ hour streak.
  p = setSleep(p, T, { note: '  Late coffee  ' });
  assert.equal(sleepFor(p, T).note, 'Late coffee');
  assert.equal(sleepFor(t0, T).note, 'Felt rested and up on time.');
  assert.equal(sleepScore(sleepFor(t0, T)), 100);
  assert.equal(sleepScore({ hours: 5.75, quality: 'poor' }), 53);
  assert.equal(sleepScore({}), 0);
  const si = sleepInsights(t0, T);
  assert.equal(si.logged, 4);
  assert.equal(si.avgHours, 7);
  assert.equal(si.nights7h, 2);
  assert.equal(si.avgBedtime, '00:00');
  assert.equal(si.avgWake, '07:00');
  assert.equal(si.avgScore, 81);
  assert.equal(si.notes, 3);
  const st0 = sleepStreak(t0, T);
  assert.equal(st0.current, 1);
  assert.equal(st0.best, 1);
  let stp = setSleep(t0, addDays(T, -1), { hours: 7.5 });
  stp = sleepStreak(stp, T);
  assert.equal(stp.current, 2);
  assert.equal(stp.best, 2);

  // Water monitor: steps, target, achieved days and average.
  assert.equal(waterFor(t0, T), 5);
  assert.equal(waterTarget(t0), 8);
  let w = stepWater(t0, T, 1);
  assert.equal(waterFor(w, T), 6);
  w = stepWater(w, T, -1);
  assert.equal(waterFor(w, T), 5);
  w = setWater(w, T, 0);
  assert.equal(waterFor(w, T), 0);
  w = setWater(w, T, 9);
  assert.equal(waterFor(w, T), 9);
  w = setWaterTarget(w, 10);
  assert.equal(waterTarget(w), 10);
  const ws = waterSummary(w, T);
  assert.equal(ws.today, 9);
  assert.equal(ws.target, 10);
  assert.equal(ws.met7, 0);
  assert.equal(ws.days7, 4);
  assert.equal(ws.avg7, 8);
  const ws2 = waterSummary(t0, T);
  assert.equal(ws2.met7, 2);
  assert.equal(ws2.avg7, 7);

  // Water glass size, litres and goal litres.
  assert.equal(waterGlass(t0), 250);
  const wg = setWaterGlass(t0, 400);
  assert.equal(waterGlass(wg), 400);
  assert.equal(waterGlass(setWaterGlass(t0, 50)), 100);
  assert.equal(waterGlass(setWaterGlass(t0, 5000)), 1000);
  assert.equal(waterLitresFor(wg, T), 2);
  assert.equal(waterGoalLitres(wg), 3.2);
  const wsum = waterSummary(wg, T);
  assert.equal(wsum.glassMl, 400);
  assert.equal(wsum.todayLitres, 2);
  assert.equal(wsum.goalLitres, 3.2);
  assert.equal(waterLitresFor(t0, 'bad'), 0);

  // Mood for 5 parts of the day: set, toggle off and summaries.
  const mf = moodFor(t0, T);
  assert.equal(mf.morning, 4);
  assert.equal(mf.night, 0);
  let m = setMood(t0, T, 'night', 5);
  assert.equal(moodFor(m, T).night, 5);
  m = setMood(m, T, 'night', 5);
  assert.equal(moodFor(m, T).night, 0);
  m = setMood(m, T, 'midday', 2);
  assert.equal(moodFor(m, T).midday, 2);
  const ms = moodSummary(m, T);
  assert.equal(ms.partsToday, 4);
  assert.equal(ms.avgToday, 3.5);
  assert.equal(ms.entries7, 9);
  assert.equal(ms.avg7, 3.6);
  assert.equal(moodSummary(t0, T).partsToday, 4);
  assert.equal(moodSummary(t0, T).avgToday, 4);
  assert.equal(moodFor(m, 'bad').morning, 0);

  // Meal tracking: slots, clearing and weekly counts.
  assert.equal(mealsFor(t0, T).breakfast, 'Toast and tea');
  assert.equal(mealsFor(t0, T).dinner, '');
  let me = setMeal(t0, T, 'dinner', 'Rice and beans');
  me = setMeal(me, T, 'snacks', 'Yoghurt');
  assert.equal(mealsFor(me, T).dinner, 'Rice and beans');
  const mes = mealsSummary(me, T);
  assert.equal(mes.today, 4);
  assert.equal(mes.fullDays7, 2);
  assert.equal(mes.days7, 2);
  assert.equal(mes.week, 8);
  me = setMeal(me, T, 'dinner', '');
  assert.equal(mealsFor(me, T).dinner, '');
  assert.equal(mealsSummary(me, T).today, 3);
  assert.equal(mealsFor(t0, prev).dinner, 'Pasta with veg');

  // Summary and old-save fallback.
  const sum = healthTrackersSummary(t0, T);
  assert.equal(sum.sleepHours, 8);
  assert.equal(sum.sleepQuality, 'good');
  assert.equal(sum.water, 5);
  assert.equal(sum.waterTarget, 8);
  assert.equal(sum.moodAvg, 4);
  assert.equal(sum.moodParts, 4);
  assert.equal(sum.meals, 2);
  assert.equal(sum.sleepScore, 100);
  assert.equal(sum.waterLitres, 1.25);
  assert.equal(sum.waterGoalLitres, 2);
  const fallback = normalizeHealthTrackers(undefined, t0);
  assert.equal(fallback.water.target, 8);
  const dirty = normalizeHealthTrackers({ sleep: { bad: {}, [T]: { bedtime: '25:00', wake: '07:00', quality: 'great' } }, water: { target: 0, log: { bad: 4, [T]: 3 } }, mood: { [T]: { morning: 9, midday: 4 } }, meals: { [T]: { breakfast: '  Oats  ', lunch: '' } } });
  assert.equal(Object.keys(dirty.sleep).length, 1);
  assert.equal(dirty.sleep[T].bedtime, '');
  assert.equal(dirty.sleep[T].hours, 0);
  assert.equal(dirty.sleep[T].quality, '');
  assert.equal(dirty.water.target, 8);
  assert.equal(dirty.water.glassMl, 250);
  assert.equal(dirty.water.log[T], 3);
  assert.equal(dirty.sleep[T].note, '');
  assert.equal(dirty.mood[T].morning, undefined);
  assert.equal(dirty.mood[T].midday, 4);
  assert.equal(dirty.meals[T].breakfast, 'Oats');
  assert.equal(dirty.meals[T].lunch, undefined);
  const sleepHtml = viewHealthTrackers({ state: makeSeed(T), ui: { trackerTab: 'sleep', trackerDay: T }, todayKey: T });
  assert.ok(sleepHtml.includes('data-ht-sleep-note'));
  assert.ok(sleepHtml.includes('Sleep insights'));
  assert.ok(sleepHtml.includes('average bedtime'));
  assert.ok(sleepHtml.includes('sleep score'));
  const waterHtml = viewHealthTrackers({ state: makeSeed(T), ui: { trackerTab: 'water', trackerDay: T }, todayKey: T });
  assert.ok(waterHtml.includes('data-ht-water-glass'));
  assert.ok(waterHtml.includes('ht-water-litres'));
  assert.ok(waterHtml.includes('Glass size (ml)'));
});

test('gym log: sessions, details, weekly goal and page views', () => {
  const g0 = defaultGym(T);
  assert.equal(g0.sessions.length, 4);
  assert.equal(GYM_TYPE_IDS.includes('strength'), true);
  assert.equal(GYM_INTENSITY_IDS.includes('hard'), true);
  assert.equal(gymSessionsFor(g0, T).length, 1);
  const g = normalizeGym(g0);
  const sum = gymSummary(g, T);
  assert.equal(sum.weekSessions, 1);
  assert.equal(sum.weekMinutes, 45);
  assert.equal(sum.goalSessions, 4);
  assert.equal(sum.goalMinutes, 150);
  assert.equal(sum.totalSessions, 4);
  assert.equal(sum.totalMinutes, 153);
  assert.equal(sum.avgMinutes, 38);
  assert.equal(sum.topTypeLabel, 'Strength');
  assert.equal(sum.last.title, 'Upper body strength');
  assert.equal(sum.sessionsPct, 25);
  let g2 = addGymSession(g, { date: T, title: 'Core and stretch', type: 'mobility', minutes: 20, intensity: 'easy', details: 'Planks\nStretch' });
  assert.equal(g2.sessions.length, 5);
  const added = g2.sessions.find((s) => s.title === 'Core and stretch');
  assert.ok(added);
  assert.equal(added.id.startsWith('gym-'), true);
  assert.equal(added.details, 'Planks\nStretch');
  assert.equal(gymSummary(g2, T).weekMinutes, 65);
  const upd = updateGymSession(g2, added.id, { minutes: 25, notes: 'Good session' });
  assert.equal(upd.sessions.find((s) => s.id === added.id).minutes, 25);
  assert.equal(upd.sessions.find((s) => s.id === added.id).notes, 'Good session');
  assert.ok(upd.sessions.find((s) => s.id === added.id).updatedAt);
  assert.equal(updateGymSession(g2, 'missing', { minutes: 10 }), null);
  const del = deleteGymSession(g2, added.id);
  assert.equal(del.sessions.length, 4);
  assert.equal(deleteGymSession(g2, 'missing'), null);
  const goal = setGymGoal(g, { sessionsPerWeek: 5, minutesPerWeek: 200 });
  assert.deepEqual(goal.goal, { sessionsPerWeek: 5, minutesPerWeek: 200 });
  assert.equal(setGymGoal(g, { sessionsPerWeek: 99 }).goal.sessionsPerWeek, 14);
  assert.equal(setGymGoal(g, { minutesPerWeek: 1 }).goal.minutesPerWeek, 150);
  const norm = normalizeGym({ sessions: [{ id: 'x', date: T, title: '  Run ', type: 'bad', minutes: 999, intensity: 'bad' }], goal: { sessionsPerWeek: 0 } });
  assert.equal(norm.sessions.length, 1);
  assert.equal(norm.sessions[0].title, 'Run');
  assert.equal(norm.sessions[0].type, 'other');
  assert.equal(norm.sessions[0].minutes, 600);
  assert.equal(norm.sessions[0].intensity, 'moderate');
  assert.equal(norm.goal.sessionsPerWeek, 4);
  assert.deepEqual(normalizeGym(null).sessions, []);
  const week = gymWeekRows(g, T);
  assert.equal(week.length, 7);
  assert.equal(week.find((d) => d.day === T).count, 1);
  assert.equal(week.find((d) => d.day === T).minutes, 45);
  const seed = makeSeed(T);
  assert.equal(seed.gym.sessions.length, 4);
  const html = viewGym({ state: seed, ui: { gymEdit: '' }, todayKey: T });
  assert.ok(html.includes('Upper body strength'));
  assert.ok(html.includes('data-form="gym-save"'));
  assert.ok(html.includes('data-form="gym-goal"'));
  assert.ok(html.includes('Sessions this week'));
  const editHtml = viewGym({ state: seed, ui: { gymEdit: 'gym1' }, todayKey: T });
  assert.ok(editHtml.includes('Save changes'));
  assert.ok(editHtml.includes('Bench press'));
  assert.ok(html.includes('data-act="gym-print"'));

  // Gym print sheet: weekly progress, every workout and clean escaping.
  const printHtml = gymPrintHtml(g, { todayKey: T });
  assert.ok(printHtml.includes('Gym log'));
  assert.ok(printHtml.includes('1 of 4'));
  assert.ok(printHtml.includes('Upper body strength'));
  assert.ok(printHtml.includes('Bench press'));
  assert.ok(printHtml.includes('Felt strong'));
  assert.equal(printHtml.includes('<script'), false);
  assert.ok(gymPrintHtml(null).includes('No workouts logged yet.'));
  const unsafe = normalizeGym({ sessions: [{ id: 'x', date: T, title: '<b>Run</b>', details: '<script>alert(1)</script>' }] });
  const safePrint = gymPrintHtml(unsafe, { todayKey: T });
  assert.equal(safePrint.includes('<script>alert'), false);
  assert.ok(safePrint.includes('&lt;script&gt;'));
});

test('journal: daily diary gathers day data and saves, edits and deletes notes', () => {
  const seed = makeSeed(T);
  assert.equal(JOURNAL_MOOD_IDS.length, 5);
  assert.equal(journalMoodLabel('calm'), 'Calm');
  assert.equal(validJournalDay(T), T);
  assert.equal(validJournalDay('bad'), '');
  const data = journalDayData(seed, T);
  assert.equal(data.sleep.hours, 8);
  assert.equal(data.sleep.quality, 'good');
  assert.equal(data.sleep.note, 'Felt rested and up on time.');
  assert.equal(data.sleep.score, 100);
  assert.equal(data.water.glasses, 5);
  assert.equal(data.water.target, 8);
  assert.equal(data.water.litres, 1.25);
  assert.equal(data.water.glassMl, 250);
  assert.equal(data.mood.avg, 4);
  assert.equal(data.mood.parts.length, 4);
  assert.equal(data.mood.parts[0].label, 'Morning');
  assert.equal(data.mood.parts[0].word, 'Good');
  assert.equal(data.meals.length, 2);
  assert.equal(data.meals[0].text, 'Toast and tea');
  assert.equal(data.habits.length, 4);
  assert.equal(data.habits.find((h) => h.id === 'water').done, true);
  assert.equal(data.habits.find((h) => h.id === 'sleep').done, false);
  assert.equal(data.checkin.mood, 4);
  assert.equal(data.gym.sessions.length, 1);
  assert.equal(data.gym.minutes, 45);
  assert.ok(data.tasks.due.length > 0);
  assert.equal(data.tasks.total, data.tasks.due.length);
  assert.equal(data.events.length, 1);
  assert.equal(data.events[0].title, 'Cell cycle study group');
  assert.ok(data.priorities.length >= 3);
  assert.equal(data.entries.length, 0);
  const prev = journalDayData(seed, addDays(T, -1));
  assert.equal(prev.entries.length, 1);
  assert.equal(prev.entries[0].title, 'A small win');
  assert.equal(prev.gym.sessions.length, 0);
  let life = JSON.parse(JSON.stringify(seed.life));
  life = upsertJournalEntry(life, { date: T, title: 'Morning note', mood: 'calm', body: 'Slept well and went to the gym.' });
  assert.equal(journalEntriesFor(life, T).length, 1);
  const entry = journalEntriesFor(life, T)[0];
  assert.ok(entry.id);
  assert.equal(entry.mood, 'calm');
  assert.ok(entry.updatedAt);
  const streak = journalStreak(life, T);
  assert.equal(streak.current, 2);
  assert.equal(streak.best, 2);
  assert.equal(journalDaysWithEntries(life)[T], 1);
  life = upsertJournalEntry(life, { id: entry.id, date: T, title: 'Morning note (edited)', mood: 'good', body: 'Added more details about the workout.' });
  assert.equal(journalEntriesFor(life, T).length, 1);
  assert.equal(journalEntriesFor(life, T)[0].title, 'Morning note (edited)');
  assert.equal(journalEntriesFor(life, T)[0].body, 'Added more details about the workout.');
  life = upsertJournalEntry(life, { id: 'missing', date: T, title: '', mood: 'bad', body: 'Second note' });
  assert.equal(journalEntriesFor(life, T).length, 2);
  const second = journalEntriesFor(life, T).find((e) => e.body === 'Second note');
  assert.equal(second.title, 'Journal entry');
  assert.equal(second.mood, 'good');
  assert.notEqual(second.id, 'missing');
  const skipped = upsertJournalEntry(life, { date: T, body: '   ' });
  assert.equal(journalEntriesFor(skipped, T).length, 2);
  life = removeJournalEntry(life, entry.id);
  assert.equal(journalEntriesFor(life, T).length, 1);
  assert.equal(journalEntriesFor(removeJournalEntry(life, 'nope'), T).length, 1);
  const html = viewJournal({ state: seed, ui: { journalDay: T }, todayKey: T });
  assert.ok(html.includes('Journal'));
  assert.ok(html.includes('Day at a glance'));
  assert.ok(html.includes('data-act="journal-day-pick"'));
  assert.ok(html.includes('data-form="journal-save"'));
  assert.ok(html.includes('Upper body strength'));
  assert.ok(html.includes('Toast and tea'));
  assert.ok(html.includes('No notes for this day yet'));
  assert.ok(html.includes('Cell cycle study group'));
  const prevHtml = viewJournal({ state: seed, ui: { journalDay: addDays(T, -1) }, todayKey: T });
  assert.ok(prevHtml.includes('A small win'));
  assert.ok(prevHtml.includes('data-act="journal-edit"'));
  assert.ok(prevHtml.includes('data-act="journal-del"'));
  const entryId = prevHtml.match(/data-act="journal-edit" data-id="([^"]+)"/)[1];
  const editHtml = viewJournal({ state: seed, ui: { journalDay: addDays(T, -1), journalEdit: entryId }, todayKey: T });
  assert.ok(editHtml.includes('Save changes'));
  assert.ok(editHtml.includes('data-act="journal-cancel-edit"'));
  assert.ok(editHtml.includes('I finished the first full draft'));
  assert.equal(seed.life.journal.length, 2);
  assert.ok(html.includes('data-act="journal-print"'));

  // Diary print sheet: the day summary and its notes, with clean escaping.
  const printToday = journalPrintHtml(seed, T, { todayKey: T });
  assert.ok(printToday.includes('Journal · '));
  assert.ok(printToday.includes(formatDayLong(T)));
  assert.ok(printToday.includes('8 h'));
  assert.ok(printToday.includes('Toast and tea'));
  assert.ok(printToday.includes('Upper body strength'));
  assert.ok(printToday.includes('Cell cycle study group'));
  assert.ok(printToday.includes('Top priorities'));
  assert.ok(printToday.includes('No notes for this day.'));
  assert.equal(printToday.includes('<script'), false);
  const printPrev = journalPrintHtml(seed, addDays(T, -1), { todayKey: T });
  assert.ok(printPrev.includes('A small win'));
  assert.ok(printPrev.includes('I finished the first full draft'));
  assert.equal(printPrev.includes('Top priorities'), false);
  const unsafeState = JSON.parse(JSON.stringify(seed));
  unsafeState.life.journal = [{ id: 'x', date: T, title: '<b>Note</b>', mood: 'good', body: '<script>alert(1)</script>' }];
  const safePrint = journalPrintHtml(unsafeState, T, { todayKey: T });
  assert.equal(safePrint.includes('<script>alert'), false);
  assert.ok(safePrint.includes('&lt;script&gt;'));
});

test('lifestyle pages: yearly goals, review, letter, reading, bucket, dates, self-care, cleaning, grocery and bills', () => {
  const l0 = defaultLifestyle(T);
  const year = T.slice(0, 4);
  assert.equal(LIFE_TABS.length, 10);
  assert.equal(GOAL_AREAS.length, 7);
  assert.equal(REVIEW_GOALS.length, 4);
  assert.equal(BOOK_STATUSES.length, 3);
  assert.equal(BUCKET_CATS.length, 5);
  assert.equal(CLEAN_AREAS.length, 7);
  assert.equal(CLEAN_FREQS.length, 3);
  assert.equal(validYearKey('2026'), '2026');
  assert.equal(validYearKey('bad'), '');

  // Yearly goals.
  const yg = yearlyGoalsFor(l0, year);
  assert.equal(yg.word, 'Steady');
  assert.ok(yg.areas.health.length > 0);
  let l = setYearlyGoalField(l0, year, 'word', 'Focus');
  l = setYearlyGoalField(l, year, 'feel', 'Calm and brave');
  l = setYearlyGoalField(l, year, 'area', 'Sleep 8 hours', 'health');
  assert.equal(yearlyGoalsFor(l, year).word, 'Focus');
  assert.equal(yearlyGoalsFor(l, year).feel, 'Calm and brave');
  assert.equal(yearlyGoalsFor(l, year).areas.health, 'Sleep 8 hours');
  assert.equal(yearlyGoalsFor(l, '2030').word, '');
  assert.equal(setYearlyGoalField(l, 'bad', 'word', 'x').yearlyGoals[year].word, 'Focus');

  // Yearly review.
  const yr = yearlyReviewFor(l0, year);
  assert.equal(yr.accomplishments.length, 5);
  assert.equal(yr.accomplishments[0], 'Passed all first-year modules');
  l = setYearlyReviewField(l0, year, 'accomplishment', 'Finished the year', 0);
  l = setYearlyReviewField(l, year, 'hardest', 'Exams and work');
  l = setYearlyReviewField(l, year, 'grateful', 'Good friends');
  l = setYearlyReviewGoal(l, year, 'health', 'Run 10K');
  assert.equal(yearlyReviewFor(l, year).accomplishments[0], 'Finished the year');
  assert.equal(yearlyReviewFor(l, year).hardest, 'Exams and work');
  assert.equal(yearlyReviewFor(l, year).grateful, 'Good friends');
  assert.equal(yearlyReviewFor(l, year).goals.health, 'Run 10K');
  assert.equal(yearlyReviewFor(l, year).goals.financial, 'Save £500');
  assert.equal(yearlyReviewFor(l, '2030').hardest, '');
  assert.equal(yearlyReviewFor(l, '2030').goals.financial, '');

  // Letter to myself.
  assert.equal(letterFor(l0).openOn, `${year}-12-31`);
  l = setLetterField(l0, 'openOn', '2027-06-01');
  l = setLetterField(l, 'body', 'Dear future me, keep going.');
  assert.equal(letterFor(l).openOn, '2027-06-01');
  assert.equal(letterFor(l).body, 'Dear future me, keep going.');
  assert.equal(daysUntil('2026-12-20', T), 5);
  assert.equal(daysUntil('bad', T), null);

  // Reading list.
  assert.equal(booksSummary(l0).total, 3);
  assert.equal(booksSummary(l0).finished, 1);
  assert.equal(booksSummary(l0).reading, 1);
  assert.equal(booksSummary(l0).avgRating, 5);
  l = addBook(l0, { title: 'Educated', author: 'Tara Westover' });
  const book = l.books[l.books.length - 1];
  assert.equal(book.title, 'Educated');
  assert.equal(book.status, 'toread');
  l = updateBook(l, book.id, { status: 'finished', rating: 4, notes: 'Great read' });
  assert.equal(l.books.find((b) => b.id === book.id).status, 'finished');
  assert.equal(l.books.find((b) => b.id === book.id).rating, 4);
  assert.equal(l.books.find((b) => b.id === book.id).notes, 'Great read');
  l = removeBook(l, book.id);
  assert.ok(!l.books.some((b) => b.id === book.id));
  assert.equal(addBook(l, { title: '  ' }).books.length, l.books.length);

  // Bucket list.
  assert.equal(bucketSummary(l0).total, 4);
  assert.equal(bucketSummary(l0).done, 1);
  l = addBucketItem(l0, { text: 'Learn to surf', category: 'Adventure' });
  const bucket = l.bucket[l.bucket.length - 1];
  assert.equal(bucket.category, 'Adventure');
  l = toggleBucketItem(l, bucket.id);
  assert.equal(bucketSummary(l).done, 2);
  l = removeBucketItem(l, bucket.id);
  assert.equal(bucketSummary(l).total, 4);

  // Birthdays and dates.
  assert.equal(nextOccurrence('2026-03-14', true, T), '2027-03-14');
  assert.equal(nextOccurrence('2026-12-20', true, T), '2026-12-20');
  assert.equal(nextOccurrence('2026-12-01', false, T), '');
  assert.equal(daysUntilDate('2026-12-20', false, T), 5);
  assert.equal(daysUntilDate('2026-03-14', true, T), 89);
  const up = upcomingDates(l0, T);
  assert.equal(up[0].name, 'Course enrolment');
  assert.equal(up[0].days, 21);
  l = addDate(l0, { name: 'Exam results', date: '2026-12-20', yearly: false });
  assert.equal(upcomingDates(l, T)[0].name, 'Exam results');
  assert.equal(upcomingDates(l, T)[0].days, 5);
  const examId = l.dates[l.dates.length - 1].id;
  l = removeDate(l, examId);
  assert.ok(!l.dates.some((d) => d.id === examId));

  // Self-care checklist.
  const sc0 = selfcareSummary(l0, T);
  assert.equal(sc0.items, 5);
  assert.equal(sc0.todayDone, 3);
  l = addSelfcareItem(l0, 'Stretch');
  const scItem = l.selfcare.items[l.selfcare.items.length - 1];
  assert.equal(scItem.text, 'Stretch');
  l = toggleSelfcare(l, T, scItem.id);
  assert.equal(selfcareSummary(l, T).todayDone, 4);
  l = toggleSelfcare(l, T, scItem.id);
  assert.equal(selfcareSummary(l, T).todayDone, 3);
  l = toggleSelfcare(l, T, scItem.id);
  l = removeSelfcareItem(l, scItem.id);
  assert.equal(selfcareSummary(l, T).items, 5);
  assert.equal(selfcareSummary(l, T).todayDone, 3);
  assert.equal(toggleSelfcare(l, 'bad', 'sc1').selfcare.log[T].sc1, true);

  // Cleaning planner.
  const cl0 = cleaningSummary(l0);
  assert.equal(cl0.total, 6);
  assert.equal(cl0.done, 1);
  assert.equal(cl0.areas, 4);
  l = addCleaningTask(l0, { task: 'Clean windows', area: 'Living room', freq: 'Monthly' });
  const clean = l.cleaning[l.cleaning.length - 1];
  assert.equal(clean.area, 'Living room');
  l = toggleCleaningTask(l, clean.id);
  assert.equal(cleaningSummary(l).done, 2);
  l = resetCleaning(l);
  assert.equal(cleaningSummary(l).done, 0);
  l = removeCleaningTask(l, clean.id);
  assert.equal(cleaningSummary(l).total, 6);

  // Grocery list.
  const gr0 = grocerySummary(l0);
  assert.equal(gr0.total, 5);
  assert.equal(gr0.done, 1);
  assert.equal(gr0.open, 4);
  l = addGroceryItem(l0, { text: 'Eggs', qty: '12' });
  const groc = l.grocery[l.grocery.length - 1];
  assert.equal(groc.qty, '12');
  l = toggleGroceryItem(l, groc.id);
  assert.equal(grocerySummary(l).done, 2);
  l = clearDoneGrocery(l);
  assert.equal(grocerySummary(l).total, 4);
  assert.equal(grocerySummary(l).done, 0);
  l = removeGroceryItem(l, groc.id);
  assert.equal(grocerySummary(l).total, 4);

  // Bill tracker.
  const bl0 = billsSummary(l0);
  assert.equal(bl0.total, 693.99);
  assert.equal(bl0.paid, 650);
  assert.equal(bl0.unpaid, 43.99);
  assert.equal(bl0.paidCount, 1);
  assert.equal(bl0.unpaidCount, 3);
  l = addBill(l0, { name: 'Internet', amount: '30.50', dueDay: 15 });
  const bill = l.bills[l.bills.length - 1];
  assert.equal(bill.amount, 30.5);
  assert.equal(bill.dueDay, 15);
  l = updateBill(l, bill.id, { amount: 35, dueDay: 16 });
  assert.equal(l.bills.find((b) => b.id === bill.id).amount, 35);
  assert.equal(l.bills.find((b) => b.id === bill.id).dueDay, 16);
  l = toggleBill(l, bill.id);
  assert.equal(billsSummary(l).paidCount, 2);
  l = removeBill(l, bill.id);
  assert.equal(billsSummary(l).total, 693.99);

  // Old-save fallback and dirty data.
  const fallback = normalizeLifestyle(undefined, l0);
  assert.equal(fallback.books.length, 3);
  const dirty = normalizeLifestyle({ books: [{ title: '' }, { title: 'Dune', status: 'lost', rating: 9 }], bucket: [{ text: 'x', category: 'Nope' }], dates: [{ name: 'Bad', date: 'nope' }], cleaning: [{ task: 'Sweep', area: 'Attic', freq: 'Hourly' }], grocery: [{ text: 'Tea', qty: 5 }], bills: [{ name: 'Gas', amount: '12.5', dueDay: 99 }], selfcare: { items: [{ id: 'a', text: 'Walk' }], log: { [T]: { a: true, gone: true }, bad: { a: true } } } });
  assert.equal(dirty.books.length, 1);
  assert.equal(dirty.books[0].status, 'toread');
  assert.equal(dirty.books[0].rating, 5);
  assert.equal(dirty.bucket[0].category, 'Life');
  assert.equal(dirty.dates.length, 0);
  assert.equal(dirty.cleaning[0].area, 'Other');
  assert.equal(dirty.cleaning[0].freq, 'Weekly');
  assert.equal(dirty.grocery[0].qty, '5');
  assert.equal(dirty.bills[0].dueDay, 31);
  assert.equal(dirty.bills[0].amount, 12.5);
  assert.equal(Object.keys(dirty.selfcare.log).length, 1);
  assert.equal(dirty.selfcare.log[T].gone, undefined);
});

test('tile builder: reorder blocks keeps variants and backup data roundtrips', () => {
  const mem = new Map();
  const storage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
  resetBuilderStore(storage);
  const doc = saveBuilderTile({
    id: 'tile-order', title: 'Order test', width: 10, minW: 4,
    blocks: [
      { id: 'b1', type: 'text', heading: 'First', text: 'One' },
      { id: 'b2', type: 'list', heading: 'Second', lines: ['A', 'B'] },
      { id: 'b3', type: 'divider' },
    ],
    variants: { micro: { columns: 1, hide: ['b3'] } },
  }, storage);
  let moved = moveBuilderBlock(doc, 'b1', 1);
  assert.deepEqual(moved.blocks.map((b) => b.id), ['b2', 'b1', 'b3']);
  assert.deepEqual(moved.variants.micro.hide, ['b3']);
  moved = moveBuilderBlock(moved, 'b3', -1);
  assert.deepEqual(moved.blocks.map((b) => b.id), ['b2', 'b3', 'b1']);
  assert.deepEqual(moveBuilderBlock(moved, 'b2', -1).blocks.map((b) => b.id), ['b2', 'b3', 'b1']);
  assert.deepEqual(moveBuilderBlock(moved, 'b1', 1).blocks.map((b) => b.id), ['b2', 'b3', 'b1']);
  assert.deepEqual(moveBuilderBlock(moved, 'missing', 1).blocks.map((b) => b.id), ['b2', 'b3', 'b1']);

  // Backup payload keeps Needed types and notes, layout, templates and custom tiles.
  const seed = makeSeed(T);
  let needed = addNeededCategory(seed.needed, 'Pharmacy');
  const catId = needed.categories.at(-1).id;
  needed = addNeededItem(needed, catId, 'Plasters', 'get', 'Large box');
  const dup = duplicateBuilderBlock(moved, 'b2');
  assert.deepEqual(dup.blocks.map((b) => b.id), ['b2', 'b2-copy', 'b3', 'b1']);
  assert.notEqual(dup.blocks[1], dup.blocks[0]);
  assert.deepEqual(dup.blocks[1].lines, ['A', 'B']);
  assert.equal(duplicateBuilderBlock(dup, 'b2').blocks[1].id, 'b2-copy-2');
  const hiddenCopy = duplicateBuilderBlock(doc, 'b3');
  assert.deepEqual(hiddenCopy.blocks.map((b) => b.id), ['b1', 'b2', 'b3', 'b3-copy']);
  assert.deepEqual(hiddenCopy.variants.micro.hide, ['b3', 'b3-copy']);
  assert.deepEqual(duplicateBuilderBlock(doc, 'missing').blocks.map((b) => b.id), ['b1', 'b2', 'b3']);

  const layout = addWidget(defaultDashLayout(), doc.id, 0);
  layout.sizes[doc.id] = { w: 14, h: 2 };
  const customProfiles = defaultProfiles();
  customProfiles.work = normalizeDashLayout({ ...customProfiles.work, pages: [[doc.id, 'plan']], slides: 1 });
  const customStats = addStatTile(defaultStatLinks(), { label: 'Order link', target: 'view:tasks' });
  const payload = JSON.parse(JSON.stringify({
    ...seed,
    needed,
    settings: {
      dashLayout: layout,
      dashCalMode: 'week',
      tileTemplates: { v: 1, templates: { 'my-card': { title: 'My card' } }, assignments: {} },
      tileBuilder: getBuilderStore(),
      profiles: customProfiles,
      statLinks: customStats,
    },
  }));
  const restored = normalizeState(payload);
  const restoredItem = restored.needed.categories.find((c) => c.name === 'Pharmacy').items[0];
  assert.equal(restoredItem.text, 'Plasters');
  assert.equal(restoredItem.kind, 'get');
  assert.equal(restoredItem.note, 'Large box');

  // Fresh browser restore: load custom tiles before the layout.
  const fresh = new Map();
  const freshStorage = { getItem: (k) => (fresh.has(k) ? fresh.get(k) : null), setItem: (k, v) => fresh.set(k, String(v)), removeItem: (k) => fresh.delete(k) };
  resetBuilderStore(freshStorage);
  saveBuilderStore(payload.settings.tileBuilder, freshStorage);
  const restoredLayout = normalizeDashLayout(payload.settings.dashLayout);
  assert.ok(restoredLayout.pages[0].includes(doc.id));
  assert.deepEqual(widgetSize(restoredLayout, doc.id), { w: 14, h: 2 });
  assert.equal(getBuilderTile(doc.id).title, 'Order test');
  assert.deepEqual(getBuilderTile(doc.id).blocks.map((b) => b.id), ['b1', 'b2', 'b3']);
  assert.equal(getCustomTileWidgets().length, 1);
  saveProfiles(payload.settings.profiles, freshStorage);
  assert.deepEqual(loadProfiles(freshStorage).work.pages[0], [doc.id, 'plan']);
  saveStatLinks(payload.settings.statLinks, freshStorage);
  assert.equal(loadStatLinks(freshStorage).at(-1).label, 'Order link');
  assert.equal(loadStatLinks(freshStorage).at(-1).target, 'view:tasks');
  resetBuilderStore(storage);
  resetBuilderStore(freshStorage);
});

test('tile templates: content layout, variable map, sample data and script fields', () => {
  const mem = new Map();
  const storage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
  resetTileTemplates(storage);
  const norm = normalizeTileTemplate({
    title: 'Snapshot',
    source: 'bash scripts/tile-data-example.sh',
    vars: '{"heading":"data.title","rows":"data.items"}',
    sample: JSON.stringify({ data: { title: 'Study <b>now</b>', items: [{ label: 'Tasks', value: 4 }, { label: 'Cards', value: 12 }] } }),
    body: '<h3>{{heading}}</h3><ul>{{#rows}}<li>{{label}}: {{value}}</li>{{/rows}}</ul><p>{{missing}}</p>',
  });
  assert.equal(norm.source, 'bash scripts/tile-data-example.sh');
  assert.deepEqual(norm.vars, { heading: 'data.title', rows: 'data.items' });
  assert.deepEqual(normalizeTemplateVars('{"a":"b.c"}'), { a: 'b.c' });
  assert.equal(parseTemplateData(norm.sample).data.items.length, 2);
  assert.equal(templateJsonError('vars', '{"a":"b"}'), '');
  assert.match(templateJsonError('vars', '[1,2]'), /JSON object/);
  assert.match(templateJsonError('sample', '{bad'), /valid JSON/);
  assert.ok(TILE_TEMPLATE_FIELDS.some(([name]) => name === 'source'));
  assert.ok(TILE_TEMPLATE_FIELDS.some(([name]) => name === 'vars'));
  const html = renderTemplateBody(norm);
  assert.match(html, /<h3>Study &lt;b&gt;now&lt;\/b&gt;<\/h3>/);
  assert.match(html, /<li>Tasks: 4<\/li><li>Cards: 12<\/li>/);
  assert.match(html, /\{\{missing\}\}/);
  assert.equal(interpolateTemplate('Hi {{name}}', { name: '<Ann>' }), 'Hi &lt;Ann&gt;');
  assert.equal(templateContext({ title: 'Fallback', sample: '{"title":"From data"}' }).title, 'From data');
  assert.equal(templateContext({ title: 'Fallback' }).title, 'Fallback');

  const id = createTileTemplate({ title: 'Data card', body: norm.body, vars: norm.vars, sample: norm.sample, source: norm.source }, storage);
  const card = tileCard('ideas', { template: id });
  assert.match(card, /Study &lt;b&gt;now&lt;\/b&gt;/);
  assert.match(card, /<li>Cards: 12<\/li>/);
  assert.equal(getTileTemplateStore().templates[id].sample, norm.sample);
  assert.equal(getTileTemplateStore().templates[id].source, 'bash scripts/tile-data-example.sh');
  resetTileTemplates(storage);
});

test('revisions: save, list, use and delete per template and tile target', () => {
  const mem = new Map();
  const storage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
  resetRevisions(storage);
  const first = saveRevision('template', 'custom-1', 'Compact test', { title: 'A', body: '{{x}}' }, storage);
  assert.ok(first && first.id);
  const second = saveRevision('template', 'custom-1', '', { title: 'B' }, storage);
  assert.equal(second.label, 'Revision 2');
  const list = listRevisions('template', 'custom-1', storage);
  assert.equal(list.length, 2);
  assert.equal(list[0].label, 'Revision 2');
  assert.equal(list[1].label, 'Compact test');
  assert.equal(getRevision('template', 'custom-1', first.id, storage).data.title, 'A');
  assert.equal(saveRevision('tile', 'tile-1', 'Tile rev', { id: 'tile-1', blocks: [] }, storage).label, 'Tile rev');
  assert.equal(listRevisions('template', 'custom-1', storage).length, 2);
  assert.equal(listRevisions('tile', 'tile-1', storage).length, 1);
  assert.equal(countRevisions(storage), 3);
  assert.equal(deleteRevision('template', 'custom-1', first.id, storage), true);
  assert.equal(listRevisions('template', 'custom-1', storage).length, 1);
  assert.ok(mem.has(REVISIONS_KEY));
  const saved = loadRevisionStore(storage);
  assert.equal(saved.targets['tile:tile-1'].length, 1);
  const payload = getRevisionStore();
  resetRevisions(storage);
  assert.equal(listRevisions('template', 'custom-1', storage).length, 0);
  saveRevisionStore(payload, storage);
  assert.equal(listRevisions('tile', 'tile-1', storage)[0].label, 'Tile rev');
  assert.deepEqual(normalizeRevisionStore(saved).targets['template:custom-1'][0].data, { title: 'B' });
  resetRevisions(storage);
});

test('backup summary: counts restored data, layout, templates, tiles and revisions', () => {
  const seed = makeSeed(T);
  const needed = normalizeNeeded(seed.needed);
  const layout = defaultDashLayout();
  const data = {
    ...seed,
    needed,
    settings: {
      dashLayout: layout,
      tileTemplates: { v: 1, templates: { 'custom-1': { title: 'X' } }, assignments: { plan: 'custom-1' } },
      tileBuilder: { v: 1, tiles: { 'tile-1': { title: 'Y' } } },
      revisions: { v: 1, targets: { 'template:custom-1': [{ id: 'r1', label: 'R', data: { title: 'X' } }] } },
      profiles: defaultProfiles(),
      statLinks: defaultStatLinks(),
    },
  };
  const s = backupSummary(data);
  assert.equal(s.tasks, seed.tasks.length);
  assert.equal(s.notes, seed.notes.length);
  assert.equal(s.customTiles, 1);
  assert.equal(s.templates, 1);
  assert.equal(s.templateAssignments, 1);
  assert.equal(s.revisions, 1);
  assert.equal(s.profiles, 4);
  assert.ok(s.statLinks > 0);
  assert.equal(s.screens, layout.pages.length);
  assert.ok(s.widgets > 0);
  const totalNeeded = needed.categories.reduce((n, c) => n + c.items.length, 0);
  assert.equal(s.neededItems, totalNeeded);
  assert.ok(backupSummaryRows(s).some(([label, value]) => label === 'Saved revisions' && value === 1));
});

test('tile language: custom tiles share template data, layout and inline editing', () => {
  const mem = new Map();
  const storage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
  resetBuilderStore(storage);
  resetTileTemplates(storage);
  const tplId = createTileTemplate({
    title: 'Snapshot template',
    body: '<h3>{{heading}}</h3><ul>{{#rows}}<li>{{label}}: {{value}}</li>{{/rows}}</ul>',
    vars: { heading: 'title', rows: 'items' },
    sample: '{"title":"Today","items":[{"label":"Tasks","value":4}]}',
    source: 'bash scripts/tile-data-example.sh',
  }, storage);
  const doc = saveBuilderTile({
    title: 'Linked tile', templateId: tplId, contentMode: 'template',
    blocks: [{ id: 'b1', type: 'text', text: 'fallback' }],
    variants: { micro: { columns: 1, hide: [] } },
  }, storage);
  assert.equal(doc.templateId, tplId);
  assert.equal(doc.contentMode, 'template');
  const tplDef = resolveTileTemplate(tplId);
  const html = builderBodyHtml(doc, 'regular', { templateDef: tplDef });
  assert.match(html, /data-builder-mode="template"/);
  assert.match(html, /<h3>Today<\/h3>/);
  assert.match(html, /<li>Tasks: 4<\/li>/);
  // Editing the template updates every linked custom tile.
  saveTileTemplate(tplId, { title: 'Snapshot template', body: '<p>{{heading}}!</p>', vars: { heading: 'title' }, sample: '{"title":"Now"}' }, storage);
  assert.match(builderBodyHtml(getBuilderTile(doc.id), 'regular', { templateDef: resolveTileTemplate(tplId) }), /<p>Now!<\/p>/);
  // A custom tile can also use its own layout and data.
  const own = saveBuilderTile({ title: 'Own layout', contentMode: 'layout', body: '<b>{{n}}</b>', vars: { n: 'count' }, sample: '{"count":7}', blocks: [] }, storage);
  assert.match(builderBodyHtml(own, 'micro'), /<b>7<\/b>/);
  // Inline editing markup appears only in the editable size preview.
  const blocksDoc = saveBuilderTile({ title: 'Inline', blocks: [{ id: 'b1', type: 'text', text: 'Hello' }, { id: 'b2', type: 'stat', label: 'Water', value: '4 cups', note: 'Half' }] }, storage);
  const editable = builderDocCard(blocksDoc, 'regular', { editable: true });
  assert.match(editable, /contenteditable="true"/);
  assert.match(editable, /data-builder-inline="b1" data-builder-inline-field="text"/);
  assert.match(editable, /data-builder-inline="b2" data-builder-inline-field="value"/);
  assert.doesNotMatch(builderDocCard(blocksDoc, 'regular'), /contenteditable/);
  assert.ok(TILE_LANGUAGE_FIELDS.some(([name]) => name === 'templateId'));
  assert.ok(TILE_LANGUAGE_FIELDS.some(([name]) => name === 'contentMode'));
  assert.ok(TILE_LANGUAGE_FIELDS.some(([name]) => name === 'blocks'));
  assert.ok(TILE_LANGUAGE_FIELDS.some(([name]) => name === 'shortcuts'));
  assert.ok(TILE_LANGUAGE_FIELDS.some(([name]) => name === 'variants'));
  assert.deepEqual(TILE_CONTENT_MODES, ['blocks', 'layout', 'template']);
  resetBuilderStore(storage);
  resetTileTemplates(storage);
});

test('tile language: size conditions, shortcuts and template size previews', () => {
  assert.deepEqual(TILE_SIZES, ['micro', 'compact', 'regular', 'wide']);
  assert.equal(TILE_SIZE_RULES.length, 4);
  assert.equal(tileSizeForWidth(3), 'micro');
  assert.equal(tileSizeForWidth(4), 'micro');
  assert.equal(tileSizeForWidth(5), 'compact');
  assert.equal(tileSizeForWidth(6), 'compact');
  assert.equal(tileSizeForWidth(7), 'regular');
  assert.equal(tileSizeForWidth(12), 'regular');
  assert.equal(tileSizeForWidth(13), 'wide');
  assert.equal(tileSizeForWidth(24), 'wide');
  assert.equal(parseShortcutLines('Today | nav:today\nDocs | https://example.com\nEdit | act:dash-edit').length, 3);
  assert.equal(shortcutsToLines(parseShortcutLines('Today | nav:today\nDocs | https://example.com')), 'Today | nav:today\nDocs | https://example.com');
  assert.equal(normalizeTileVariant({ showShortcuts: true, showContent: false, clickable: false, columns: 2 }).showShortcuts, true);
  assert.equal(normalizeTileVariant({}).showShortcuts, null);
  assert.deepEqual(
    resolveTileVariant({ showShortcuts: true }, { showShortcuts: false, showContent: false, clickable: false }),
    { columns: 1, hide: [], showShortcuts: true, showContent: false, clickable: false },
  );
  assert.equal(resolveTileVariant(null, { columns: 2, showShortcuts: true }).columns, 2);

  const mem = new Map();
  const storage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
  resetTileTemplates(storage);
  resetBuilderStore(storage);
  const tplId = createTileTemplate({
    title: 'Shortcut template',
    body: '<p class="tpl-content">Full content</p>',
    shortcuts: 'Today | nav:today\nDocs | https://example.com',
    variants: {
      micro: { columns: 1, showShortcuts: true, showContent: false, clickable: false },
      wide: { columns: 2, showShortcuts: true, showContent: true },
    },
  }, storage);
  const savedTpl = resolveTileTemplate(tplId);
  assert.equal(savedTpl.variants.micro.showShortcuts, true);
  assert.equal(savedTpl.variants.micro.showContent, false);
  assert.equal(savedTpl.variants.micro.clickable, false);
  assert.equal(savedTpl.shortcuts.includes('Today | nav:today'), true);

  const microCard = tileCard('ideas', { template: tplId, density: 'micro' });
  assert.match(microCard, /data-tile-density="micro"/);
  assert.match(microCard, /data-tile-clickable="false"/);
  assert.match(microCard, /tb-shortcuts/);
  assert.match(microCard, /Today/);
  assert.doesNotMatch(microCard, /Full content/);
  const regularCard = tileCard('ideas', { template: tplId, density: 'regular' });
  assert.match(regularCard, /Full content/);
  assert.doesNotMatch(regularCard, /data-show-shortcuts="true"/);
  assert.match(regularCard, /data-tile-clickable="true"/);
  const wideCard = tileCard('ideas', { template: tplId, density: 'wide' });
  assert.match(wideCard, /tb-cols-2/);
  assert.match(wideCard, /tb-shortcuts/);
  assert.match(wideCard, /Full content/);

  // Custom tiles inherit template conditions and can override them.
  const doc = saveBuilderTile({
    title: 'Shortcut tile',
    templateId: tplId,
    contentMode: 'template',
    shortcuts: 'Own | nav:today',
    blocks: [{ id: 'b1', type: 'text', text: 'Block content' }],
    variants: { micro: { showContent: true } },
  }, storage);
  const tplDef = resolveTileTemplate(tplId);
  const microBody = builderBodyHtml(doc, 'micro', { templateDef: tplDef });
  assert.match(microBody, /data-show-shortcuts="true"/);
  assert.match(microBody, /data-show-content="true"/);
  assert.match(microBody, /Own/);
  assert.match(microBody, /Full content/);
  assert.match(builderDocCard(doc, 'micro', { templateDef: tplDef }), /data-tile-clickable="false"/);
  const regularBody = builderBodyHtml(doc, 'regular', { templateDef: tplDef });
  assert.match(regularBody, /Full content/);
  assert.doesNotMatch(regularBody, /Own/);

  // Links blocks also feed the shortcut row.
  const linksDoc = saveBuilderTile({
    title: 'Links tile',
    blocks: [
      { id: 'b1', type: 'links', links: [{ label: 'Open', nav: 'today' }] },
      { id: 'b2', type: 'text', text: 'Body text' },
    ],
    variants: { micro: { showShortcuts: true, showContent: false } },
  }, storage);
  const linksMicro = builderBodyHtml(linksDoc, 'micro');
  assert.match(linksMicro, /Open/);
  assert.doesNotMatch(linksMicro, /Body text/);
  assert.match(builderBodyHtml(linksDoc, 'regular'), /Body text/);
  resetBuilderStore(storage);
  resetTileTemplates(storage);
});

test('custom pages: templates, fields and parametric borders', () => {
  // Ornament generators.
  assert.equal(CUSTOM_TEMPLATES.length, 16);
  assert.equal(customTemplate('cornell').kind, 'cornell');
  assert.equal(customTemplate('nope').id, 'blank');
  assert.equal(BORDER_STYLES.length, 8);
  assert.equal(ACCENTS.length, 6);
  assert.equal(accentColor('rose'), '#c97488');
  assert.equal(accentColor('nope'), '#8b8171');
  assert.equal(borderHtml('none', 'ink'), '');
  for (const b of BORDER_STYLES) {
    if (b.id === 'none') continue;
    const edge = edgeSvg(b.id, '#c97488');
    const corner = cornerSvg(b.id, '#c97488');
    assert.ok(edge.includes('<svg') && edge.includes('</svg>'), b.id);
    assert.ok(corner.includes('<svg') && corner.includes('</svg>'), b.id);
    assert.ok(!/script/i.test(edge + corner), b.id);
    const html = borderHtml(b.id, 'rose');
    assert.ok(html.includes('pp-frame-top') && html.includes('pp-frame-corner'), b.id);
  }
  assert.ok(edgeSvg('wave', '#000', true).includes('viewBox="0 0 24 240"'));
  assert.ok(edgeSvg('wave', '#000', false).includes('viewBox="0 0 240 24"'));
  assert.ok(cornerSvg('rosette', '#000').includes('<path'));

  // Cornell notes and look options.
  let p = addCustomPage(defaultPlannerPages(T), { title: 'Lecture notes', section: 'Education', template: 'cornell' });
  let page = p.custom[p.custom.length - 1];
  assert.equal(page.template, 'cornell');
  assert.equal(page.paper, 'plain');
  assert.equal(page.border, 'none');
  assert.equal(page.accent, 'ink');
  p = setCustomField(p, page.id, 'cue', 'What is a cell?');
  p = setCustomField(p, page.id, 'notes', 'Cells are the unit of life.');
  p = setCustomField(p, page.id, 'summary', 'Cells build living things.');
  page = p.custom.find((c) => c.id === page.id);
  assert.equal(page.fields.cue, 'What is a cell?');
  assert.equal(page.fields.notes, 'Cells are the unit of life.');
  assert.equal(page.fields.summary, 'Cells build living things.');
  p = updateCustomPage(p, page.id, { paper: 'grid', border: 'rosette', accent: 'violet' });
  page = p.custom.find((c) => c.id === page.id);
  assert.equal(page.paper, 'grid');
  assert.equal(page.border, 'rosette');
  assert.equal(page.accent, 'violet');

  // Table: changing template resets fields, then edits save.
  p = updateCustomPage(p, page.id, { template: 'table' });
  page = p.custom.find((c) => c.id === page.id);
  assert.equal(page.template, 'table');
  assert.equal(page.fields.rows.length, TABLE_ROWS);
  assert.equal(page.fields.rows[0].length, TABLE_COLS);
  p = setCustomField(p, page.id, 'head', 'Topic', 0);
  p = setCustomTableCell(p, page.id, 0, 1, 'Due');
  page = p.custom.find((c) => c.id === page.id);
  assert.equal(page.fields.head[0], 'Topic');
  assert.equal(page.fields.rows[0][1], 'Due');
  assert.equal(setCustomTableCell(p, page.id, 99, 0, 'x').custom.find((c) => c.id === page.id).fields.rows[0][1], 'Due');

  // Checklist.
  p = addCustomPage(p, { title: 'Packing', template: 'checklist' });
  const pack = p.custom[p.custom.length - 1];
  assert.equal(pack.fields.items.length, CHECKLIST_COUNT);
  p = setCustomChecklistItem(p, pack.id, 0, 'Passport');
  p = toggleCustomChecklistItem(p, pack.id, 0);
  assert.equal(p.custom.find((c) => c.id === pack.id).fields.items[0].text, 'Passport');
  assert.equal(p.custom.find((c) => c.id === pack.id).fields.items[0].done, true);
  p = toggleCustomChecklistItem(p, pack.id, 0);
  assert.equal(p.custom.find((c) => c.id === pack.id).fields.items[0].done, false);

  // 30-day challenge.
  p = addCustomPage(p, { title: 'Walk', template: 'challenge' });
  const ch = p.custom[p.custom.length - 1];
  assert.equal(ch.fields.days.length, CHALLENGE_DAYS);
  p = setCustomField(p, ch.id, 'goal', 'Walk 30 minutes');
  p = toggleCustomChallengeDay(p, ch.id, 4);
  assert.equal(p.custom.find((c) => c.id === ch.id).fields.goal, 'Walk 30 minutes');
  assert.equal(p.custom.find((c) => c.id === ch.id).fields.days[4], true);

  // Weekly spread.
  p = addCustomPage(p, { title: 'Week', template: 'weekly' });
  const wk = p.custom[p.custom.length - 1];
  assert.equal(wk.fields.days.length, WEEK_DAYS.length);
  p = setCustomField(p, wk.id, 'days', 'Biology lab', 0);
  p = setCustomField(p, wk.id, 'notes', 'Busy week');
  assert.equal(p.custom.find((c) => c.id === wk.id).fields.days[0], 'Biology lab');
  assert.equal(p.custom.find((c) => c.id === wk.id).fields.notes, 'Busy week');

  // Level 10 life ratings clamp to 0..10.
  p = addCustomPage(p, { title: 'Life', template: 'level10' });
  const l10 = p.custom[p.custom.length - 1];
  assert.equal(l10.fields.ratings.length, LEVEL10_AREAS.length);
  p = setCustomRating(p, l10.id, 0, 8);
  p = setCustomRating(p, l10.id, 1, 99);
  p = setCustomRating(p, l10.id, 2, -4);
  assert.equal(p.custom.find((c) => c.id === l10.id).fields.ratings[0], 8);
  assert.equal(p.custom.find((c) => c.id === l10.id).fields.ratings[1], 10);
  assert.equal(p.custom.find((c) => c.id === l10.id).fields.ratings[2], 0);

  // Photo page, kanban, columns, quadrants and routines.
  p = addCustomPage(p, { title: 'Photos', template: 'photo' });
  const ph = p.custom[p.custom.length - 1];
  assert.equal(ph.fields.captions.length, PHOTO_COUNT);
  p = setCustomField(p, ph.id, 'captions', 'Summer trip', 2);
  assert.equal(p.custom.find((c) => c.id === ph.id).fields.captions[2], 'Summer trip');

  p = addCustomPage(p, { title: 'Board', template: 'kanban' });
  const kb = p.custom[p.custom.length - 1];
  p = setCustomField(p, kb.id, 'todo', 'Draft essay');
  assert.equal(p.custom.find((c) => c.id === kb.id).fields.todo, 'Draft essay');

  p = addCustomPage(p, { title: 'Two', template: 'twocol' });
  const tc = p.custom[p.custom.length - 1];
  p = setCustomField(p, tc.id, 'c2', 'Right side');
  assert.equal(p.custom.find((c) => c.id === tc.id).fields.c2, 'Right side');

  p = addCustomPage(p, { title: 'Three', template: 'threecol' });
  const th = p.custom[p.custom.length - 1];
  p = setCustomField(p, th.id, 'c3', 'Third column');
  assert.equal(p.custom.find((c) => c.id === th.id).fields.c3, 'Third column');

  p = addCustomPage(p, { title: 'Quad', template: 'quad' });
  const qd = p.custom[p.custom.length - 1];
  p = setCustomField(p, qd.id, 'q3', 'Bottom left');
  assert.equal(p.custom.find((c) => c.id === qd.id).fields.q3, 'Bottom left');

  p = addCustomPage(p, { title: 'Routine', template: 'routine' });
  const rt = p.custom[p.custom.length - 1];
  p = setCustomField(p, rt.id, 'evening', 'Read 20 pages');
  assert.equal(p.custom.find((c) => c.id === rt.id).fields.evening, 'Read 20 pages');

  // Normalizer fills old saves and rejects bad values.
  const old = normalizePlannerPages({ custom: [{ title: 'Old page', body: 'Old text' }] });
  assert.equal(old.custom[0].template, 'blank');
  assert.equal(old.custom[0].paper, 'plain');
  assert.equal(old.custom[0].border, 'none');
  assert.equal(old.custom[0].accent, 'ink');
  assert.equal(old.custom[0].body, 'Old text');
  const dirty = normalizePlannerPages({ custom: [
    { title: 'Dirty', template: 'table', paper: 'neon', border: 'spikes', accent: 'gold', fields: { head: ['A'], rows: [['x', 'y']] } },
    { title: 'Bad tpl', template: 'nope', fields: { cue: 'x' } },
  ] });
  assert.equal(dirty.custom[0].paper, 'plain');
  assert.equal(dirty.custom[0].border, 'none');
  assert.equal(dirty.custom[0].accent, 'ink');
  assert.equal(dirty.custom[0].fields.head.length, TABLE_COLS);
  assert.equal(dirty.custom[0].fields.head[0], 'A');
  assert.equal(dirty.custom[0].fields.rows.length, TABLE_ROWS);
  assert.equal(dirty.custom[0].fields.rows[0][1], 'y');
  assert.equal(dirty.custom[1].template, 'blank');
  assert.equal(dirty.custom[1].fields.cue, undefined);

  // Default seed shows the routine template with a wave border and rose accent.
  const seed = defaultPlannerPages(T);
  assert.equal(seed.custom[0].template, 'routine');
  assert.equal(seed.custom[0].border, 'wave');
  assert.equal(seed.custom[0].accent, 'rose');
  assert.equal(seed.custom[0].fields.morning, 'Review flashcards for 15 minutes.');
});

test('sidebar sections: All stays open, one section opens at a time', () => {
  assert.equal(NAV_GROUPS.every((g) => g.id && g.label && g.items.length > 0), true);
  assert.equal(new Set(NAV_GROUPS.map((g) => g.id)).size, NAV_GROUPS.length);
  assert.equal(normalizeNavGroup('pages'), 'pages');
  assert.equal(normalizeNavGroup('nope'), 'all');
  assert.equal(normalizeNavGroup(undefined), 'all');
  assert.equal(navGroupOf('readinglist'), 'lifestyle');
  assert.equal(navGroupOf('custompages'), 'pages');
  assert.equal(navGroupOf('missing'), 'all');

  const ctxFor = (navGroup) => ({ state: { tasks: [], decks: [] }, ui: { view: 'grocery', navGroup }, todayKey: T });

  // All: every section is open and the All button is on.
  const allHtml = sidebarHtml(ctxFor('all'));
  assert.equal((allHtml.match(/data-nav-section="/g) || []).length, NAV_GROUPS.length);
  assert.equal((allHtml.match(/nav-group open/g) || []).length, NAV_GROUPS.length);
  assert.ok(!allHtml.includes(' hidden>'));
  assert.ok(allHtml.includes('nav-switch-btn on'));

  // One section: only Lifestyle is open, the others are collapsed and marked closed.
  const oneHtml = sidebarHtml(ctxFor('lifestyle'));
  assert.equal((oneHtml.match(/nav-group open/g) || []).length, 1);
  assert.equal((oneHtml.match(/nav-group closed/g) || []).length, NAV_GROUPS.length - 1);
  assert.ok(oneHtml.includes('class="nav-group open has-active" data-nav-section="lifestyle"'));
  assert.ok(oneHtml.includes('id="nav-items-lifestyle"'));
  assert.ok(oneHtml.includes('id="nav-items-pages" hidden'));
  assert.ok(oneHtml.includes('aria-expanded="true" aria-controls="nav-items-lifestyle"'));
  assert.ok(oneHtml.includes('aria-expanded="false" aria-controls="nav-items-pages"'));
  assert.ok(!oneHtml.includes('nav-switch-btn on'));
  assert.ok(oneHtml.includes('One section open'));

  // Bad group names fall back to All.
  const badHtml = sidebarHtml(ctxFor('nope'));
  assert.equal((badHtml.match(/nav-group open/g) || []).length, NAV_GROUPS.length);
  assert.ok(badHtml.includes('nav-switch-btn on'));
});

test('notes: structured templates, pin order, word count and duplicate helpers', () => {
  assert.equal(NOTE_TEMPLATES.length, 10);
  assert.equal(new Set(NOTE_TEMPLATE_IDS).size, NOTE_TEMPLATES.length);
  for (const t of NOTE_TEMPLATES) {
    assert.ok(t.id && t.label && t.desc && t.title, t.id);
    assert.ok(['plain', 'line', 'grid', 'table'].includes(t.paper), t.id);
    assert.ok(Array.isArray(t.tags) && t.tags.length > 0, t.id);
    assert.ok(t.body.includes('<h2') || t.body.includes('<table'), t.id);
  }
  assert.equal(noteTemplate('cornell').label, 'Cornell notes');
  assert.equal(noteTemplate('nope'), null);

  const now = '2026-12-15T10:00:00.000Z';
  const note = noteFromTemplate('meeting', now);
  assert.equal(note.title, 'Meeting notes');
  assert.equal(note.paper, 'plain');
  assert.deepEqual(note.tags, ['meeting']);
  assert.equal(note.createdAt, now);
  assert.equal(note.updatedAt, now);
  assert.equal(note.pin, false);
  assert.ok(note.id.startsWith('n'));
  assert.ok(note.body.includes('<h2>Agenda</h2>'));
  assert.equal(noteFromTemplate('nope', now), null);
  // Each call makes a fresh note with its own id.
  assert.notEqual(noteFromTemplate('meeting', now).id, note.id);

  // Plain text, word count and character count.
  assert.equal(notePlainText('<h2>Hello</h2><p>World &amp; friends</p>'), 'Hello World & friends');
  assert.equal(notePlainText('<p>One</p><p>Two</p>'), 'One Two');
  assert.equal(notePlainText(''), '');
  assert.equal(noteWordCount('<h2>One two</h2><p>three four five</p>'), 5);
  assert.equal(noteWordCount('<p> </p>'), 0);
  assert.equal(noteCharCount('<p>abc de</p>'), 6);

  // Pinned notes come first, then newest updated.
  const list = [
    { id: 'a', updatedAt: '2026-12-14T10:00:00.000Z', pin: false },
    { id: 'b', updatedAt: '2026-12-10T10:00:00.000Z', pin: true },
    { id: 'c', updatedAt: '2026-12-15T10:00:00.000Z', pin: false },
    { id: 'd', updatedAt: '2026-12-11T10:00:00.000Z', pin: true },
  ];
  assert.deepEqual(sortNotes(list).map((n) => n.id), ['d', 'b', 'c', 'a']);
  assert.deepEqual(sortNotes([]), []);
  // The seed pins the first note.
  assert.equal(makeSeed(T).notes.find((n) => n.id === 'n1').pin, true);
});

test('dashboard launch tiles: one tile per new page, homes on screen 3 and older saves migrate', () => {
  const expected = ['yearlyGoals', 'yearlyReview', 'letter', 'readingList', 'bucketList', 'birthdays', 'selfCare', 'cleaning', 'grocery', 'bills', 'customPages', 'noteTemplates', 'notes', 'healthTrackers', 'journal'];
  assert.deepEqual(LAUNCH_WIDGETS, expected);
  const base = defaultDashLayout();
  assert.equal(base.slides, 3);
  assert.deepEqual(base.pages[2], expected);
  for (const id of expected) {
    const def = widgetDef(id);
    assert.ok(def, `${id} exists`);
    assert.ok(def.title && def.title.length > 2, `${id} has a title`);
    assert.equal(def.span, 6);
    assert.equal(def.minW, 4);
    assert.equal(widgetMinW(id), 4);
    assert.deepEqual(base.sizes[id], { w: 6, h: 0 });
    assert.ok(DASH_PRIORITY.includes(id), `${id} has a tidy priority`);
  }
  assert.equal(widgetDef('yearlyGoals').title, 'Yearly goals');
  assert.equal(widgetDef('readingList').title, 'Reading list');
  assert.equal(widgetDef('healthTrackers').title, 'Health trackers');
  assert.equal(widgetDef('journal').title, 'Journal');
  assert.deepEqual(missingWidgets(base), []);

  // Removing a launch tile makes it available again in Edit layout.
  const hidden = removeWidget(base, 'bills');
  assert.ok(missingWidgets(hidden).some((w) => w.id === 'bills'));
  assert.ok(!placedWidgets(hidden).includes('bills'));
  const back = addWidget(hidden, 'bills', 2);
  assert.ok(back.pages[2].includes('bills'));

  // A version 10 save with two screens gains the launch screen once.
  const store = {
    data: { [DASH_KEY]: JSON.stringify({ slides: 2, pages: [['ideas', 'plan'], ['library']], v: 10 }) },
    getItem(k) { return Object.prototype.hasOwnProperty.call(this.data, k) ? this.data[k] : null; },
    setItem(k, v) { this.data[k] = String(v); },
    removeItem(k) { delete this.data[k]; },
  };
  const migrated = loadDashLayout(store);
  assert.equal(migrated.slides, 3);
  assert.deepEqual(migrated.pages[2], expected);
  assert.equal(JSON.parse(store.data[DASH_KEY]).v, DASH_VERSION);
  assert.deepEqual(loadDashLayout(store), migrated);

  // A version 10 save that already has three screens keeps them and appends the launch tiles to screen 3.
  const threeStore = {
    data: { [DASH_KEY]: JSON.stringify({ slides: 3, pages: [['ideas'], ['plan'], ['library']], v: 10 }) },
    getItem(k) { return Object.prototype.hasOwnProperty.call(this.data, k) ? this.data[k] : null; },
    setItem(k, v) { this.data[k] = String(v); },
    removeItem(k) { delete this.data[k]; },
  };
  const three = loadDashLayout(threeStore);
  assert.equal(three.slides, 3);
  assert.deepEqual(three.pages[0], ['ideas', 'todos', 'loose', 'checklists', 'needed', 'timeDate', 'weather', 'calculator']);
  assert.deepEqual(three.pages[1], ['plan', 'emails']);
  assert.deepEqual(three.pages[2], ['library', ...expected]);

  // A version 11 save keeps its tiles and gains the Journal launch tile.
  const v11Store = {
    data: { [DASH_KEY]: JSON.stringify({ slides: 3, pages: [['ideas'], ['plan'], expected.slice(0, -1)], v: 11 }) },
    getItem(k) { return Object.prototype.hasOwnProperty.call(this.data, k) ? this.data[k] : null; },
    setItem(k, v) { this.data[k] = String(v); },
    removeItem(k) { delete this.data[k]; },
  };
  const v11 = loadDashLayout(v11Store);
  assert.deepEqual(v11.pages[2], expected);
  assert.equal(JSON.parse(v11Store.data[DASH_KEY]).v, DASH_VERSION);

  // A save at the current version is left alone.
  const current = {
    data: { [DASH_KEY]: JSON.stringify({ slides: 1, pages: [['ideas']], v: DASH_VERSION }) },
    getItem(k) { return Object.prototype.hasOwnProperty.call(this.data, k) ? this.data[k] : null; },
    setItem(k, v) { this.data[k] = String(v); },
    removeItem(k) { delete this.data[k]; },
  };
  assert.deepEqual(loadDashLayout(current).pages, [['ideas']]);
});

test('widget registry: one list drives builder specs, templates, priority and launch targets', () => {
  assert.equal(WIDGET_REGISTRY.length, 34);
  assert.deepEqual(WIDGET_REGISTRY.map((w) => w.id), DASH_WIDGETS.map((w) => w.id));
  assert.equal(new Set(WIDGET_REGISTRY.map((w) => w.id)).size, 34);
  assert.deepEqual(REGISTRY_LAUNCH_IDS, LAUNCH_WIDGETS);
  assert.deepEqual(REGISTRY_PRIORITY_IDS, DASH_PRIORITY.slice(0, WIDGET_REGISTRY.length));
  for (const w of WIDGET_REGISTRY) {
    assert.ok(w.title && w.icon, `${w.id} has a title and icon`);
    assert.ok(Number.isFinite(w.priority), `${w.id} has a priority`);
    assert.ok(VIEW_META[widgetPage(w.id)], `${w.id} opens a real page`);
    assert.equal(registryWidget(w.id), w);
    const spec = BUILTIN_TILE_SPECS.find((x) => x.id === w.id);
    assert.equal(spec.title, w.title);
    assert.equal(spec.span, w.span);
    assert.equal(spec.minW, w.minW);
    assert.deepEqual(spec.options, w.options);
    assert.equal(TILE_TEMPLATES[w.id].title, w.title);
    assert.equal(TILE_TEMPLATES[w.id].icon, w.icon);
    if (w.cardClass) assert.equal(TILE_TEMPLATES[w.id].cardClass, w.cardClass);
    if (w.head === false) {
      assert.equal(TILE_TEMPLATES[w.id].head, false);
      assert.equal(TILE_TEMPLATES[w.id].tools, 'corner');
    } else {
      assert.equal(TILE_TEMPLATES[w.id].tools, 'head');
    }
    if (w.launch) {
      assert.equal(widgetPage(w.id), w.nav);
      assert.equal(VIEW_META[w.nav].group === 'Lifestyle' || VIEW_META[w.nav].group === 'Pages' || VIEW_META[w.nav].group === 'Know' || VIEW_META[w.nav].group === 'Plan', true);
    }
  }
  assert.equal(registryWidget('missing'), null);
  assert.equal(widgetPage('missing'), 'today');
  assert.equal(widgetPage('due'), 'tasks');
  assert.equal(widgetPage('library'), 'library');
});

test('mini map: tiny pixel tiles for every screen, side by side, even with 2 or 3 screens', () => {
  const base = miniMapModel(defaultDashLayout());
  assert.equal(base.length, 3);
  for (const screen of base) {
    assert.equal(screen.cols, 24);
    for (const t of screen.tiles) {
      assert.ok(t.x >= 0 && t.row >= 0, `${t.id} starts inside the screen`);
      assert.ok(t.x + t.w <= 24, `${t.id} fits the width`);
      assert.ok(t.row + t.h <= screen.rows, `${t.id} fits the height`);
      assert.ok(t.title && t.page && VIEW_META[t.page], `${t.id} opens a page`);
    }
    // No two tiny tiles overlap on the same screen.
    for (let i = 0; i < screen.tiles.length; i += 1) {
      for (let j = i + 1; j < screen.tiles.length; j += 1) {
        const a = screen.tiles[i];
        const b = screen.tiles[j];
        const overlap = a.x < b.x + b.w && b.x < a.x + a.w && a.row < b.row + b.h && b.row < a.row + a.h;
        assert.equal(overlap, false, `${a.id} and ${b.id} do not overlap`);
      }
    }
  }
  // Launch screen (screen 3) marks all 15 launch tiles.
  assert.equal(base[2].tiles.length, 15);
  assert.equal(base[2].tiles.every((t) => t.launch), true);
  assert.deepEqual(base[2].tiles.map((t) => t.page).sort(), [...LAUNCH_WIDGETS.map((id) => registryWidget(id).nav)].sort());

  // Launch pad profile is one screen with the same 15 tiles.
  const pad = miniMapModel(defaultProfiles().launch);
  assert.equal(pad.length, 1);
  assert.equal(pad[0].tiles.length, 15);
  // Unknown widget ids still draw a tiny tile that opens the dashboard.
  const odd = miniMapModel({ slides: 1, pages: [['mystery', 'plan']], sizes: {} });
  assert.deepEqual(odd[0].tiles.map((t) => [t.id, t.page]), [['mystery', 'today'], ['plan', 'daily']]);
  assert.equal(miniTileRows(24), 2);
  assert.equal(miniTileRows(12), 3);
  assert.equal(miniTileRows(6), 5);
  assert.equal(miniTileRows(6, 24), 11);
  const style = miniTileStyle({ x: 6, row: 2, w: 6, h: 5 }, { cols: 24, rows: 10 });
  assert.ok(style.includes('left:25.000%'));
  assert.ok(style.includes('width:25.000%'));
  assert.ok(style.includes('top:20.000%'));
  assert.ok(style.includes('height:50.000%'));
  assert.equal(miniScreenRatio({ cols: 24, rows: 12 }), '24 / 12');
  // Empty pages do not throw.
  assert.equal(miniMapModel({ slides: 2, pages: [[], []], sizes: {} }).length, 2);
  assert.equal(miniMapModel({}).length, 1);
});

test('phone tile mini map: Windows tiles config, current layout fill and JSON', () => {
  const base = defaultPhoneTileConfig();
  assert.equal(PHONE_TILES_KEY, 'studyplanner.mock.phonetiles.v1');
  assert.equal(PHONE_TILE_VERSION, 1);
  assert.equal(base.layout, 'tiles');
  assert.equal(base.header, true);
  assert.equal(base.tiles.length, 8);
  assert.equal(PHONE_TILE_SLOTS.length, 8);
  assert.equal(PHONE_TILE_GRID.cols, 4);
  assert.equal(PHONE_TILE_GRID.rows, 7);
  // The 8 tiles fill the 4 x 7 grid with no gaps and no overlaps.
  const cells = new Map();
  for (const t of base.tiles) {
    assert.ok(t.x >= 1 && t.y >= 1 && t.x + t.w - 1 <= 4 && t.y + t.h - 1 <= 7, `${t.id} fits the grid`);
    for (let x = t.x; x < t.x + t.w; x += 1) {
      for (let y = t.y; y < t.y + t.h; y += 1) {
        const key = `${x},${y}`;
        assert.equal(cells.has(key), false, `${t.id} does not overlap at ${key}`);
        cells.set(key, t.id);
      }
    }
    const comp = phoneTileComponent(t.component);
    assert.ok(comp && VIEW_META[comp.page], `${t.id} maps to a component that opens a page`);
    assert.ok(PHONE_TILE_TONES.some((tone) => tone.id === t.tone), `${t.id} has a known tone`);
    assert.ok(/^#[0-9a-f]{6}$/i.test(phoneTileToneColor(t.tone)), `${t.id} has a colour`);
  }
  assert.equal(cells.size, 28);
  // Calendar tile is 2 x 3 at the bottom right.
  const cal = base.tiles.find((t) => t.id === 'calendar');
  assert.deepEqual([cal.x, cal.y, cal.w, cal.h], [3, 5, 2, 3]);
  // Every registry widget plus the 3 phone tile parts can fill a tile.
  assert.equal(PHONE_TILE_COMPONENTS.length, WIDGET_REGISTRY.length + 3);
  for (const w of WIDGET_REGISTRY) assert.ok(phoneTileComponent(w.id), `${w.id} is a phone tile component`);
  for (const id of ['habits', 'week', 'pageMap']) assert.ok(phoneTileComponent(id), `${id} is a phone tile component`);
  assert.equal(phoneTileComponent('missing'), null);
  // Normalize clamps geometry, rejects unknown parts and keeps defaults.
  const norm = normalizePhoneTileConfig({ layout: 'map', header: false, tiles: [{ id: 'today', x: 99, y: -4, w: 30, h: 0, component: 'nope', label: '  My   day ', tone: 'nope' }] });
  assert.equal(norm.layout, 'map');
  assert.equal(norm.header, false);
  const today = norm.tiles.find((t) => t.id === 'today');
  assert.deepEqual([today.x, today.y, today.w, today.h, today.component, today.label], [1, 1, 4, 1, 'plan', 'My day']);
  assert.equal(today.tone, 'blue');
  assert.equal(normalizePhoneTileConfig(null).tiles.length, 8);
  // Load, save and reset through a fake storage.
  const mem = new Map();
  const store = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v)),
    removeItem: (k) => mem.delete(k),
  };
  assert.equal(loadPhoneTileConfig(store).layout, 'tiles');
  const saved = savePhoneTileConfig({ layout: 'map', header: false, tiles: [{ id: 'tasks', component: 'calendarMini', label: 'calendar', tone: 'red', x: 3, y: 1 }] }, store);
  assert.equal(saved.layout, 'map');
  const loaded = loadPhoneTileConfig(store);
  assert.equal(loaded.header, false);
  assert.equal(loaded.tiles.find((t) => t.id === 'tasks').component, 'calendarMini');
  assert.equal(resetPhoneTileConfig(store).layout, 'tiles');
  assert.equal(mem.size, 0);
  // Current layout fills the tiles with dashboard components in screen order.
  const fromLayout = phoneTilesFromLayout(defaultDashLayout());
  assert.equal(fromLayout.layout, 'tiles');
  assert.equal(fromLayout.tiles.find((t) => t.id === 'today').component, 'plan');
  assert.equal(fromLayout.tiles.find((t) => t.id === 'tasks').component, 'due');
  assert.equal(fromLayout.tiles.find((t) => t.id === 'calendar').component, 'calendarMonth');
  assert.equal(new Set(fromLayout.tiles.map((t) => t.component)).size, 8);
  for (const t of fromLayout.tiles) assert.ok(phoneTileComponent(t.component), `${t.id} picks a layout component`);
  // Config JSON carries the settable layout, the current layout and all components.
  const json = JSON.parse(phoneTilesConfigJson(base, defaultDashLayout()));
  assert.equal(json.v, PHONE_TILE_VERSION);
  assert.equal(json.layout, 'tiles');
  assert.equal(json.grid.cols, 4);
  assert.equal(json.grid.rows, 7);
  assert.equal(json.tiles.length, 8);
  assert.equal(json.components.length, PHONE_TILE_COMPONENTS.length);
  assert.equal(json.currentLayout.screens, 3);
  const screenTiles = miniMapModel(defaultDashLayout()).reduce((n, s) => n + s.tiles.length, 0);
  assert.equal(json.currentLayout.components.length, screenTiles);
  // Read-only data in the JSON is ignored when the config is applied again.
  const roundTrip = normalizePhoneTileConfig(json);
  assert.deepEqual(roundTrip, base);
});

test('planner templates gallery: ready-made layouts from defaults and profiles', () => {
  const templates = defaultPlannerTemplates();
  assert.deepEqual(PLANNER_TEMPLATE_IDS, ['starter', 'launch', 'study', 'work', 'evening', 'exam', 'holiday']);
  assert.deepEqual(templates.map((t) => t.id), PLANNER_TEMPLATE_IDS);
  const profiles = defaultProfiles();
  for (const t of templates) {
    assert.ok(t.title && t.desc, `${t.id} has a title and description`);
    assert.ok(t.layout.pages.length >= 1 && t.layout.pages.length <= 3, `${t.id} has 1 to 3 screens`);
    assert.deepEqual(plannerTemplate(t.id).layout, t.layout);
  }
  assert.deepEqual(plannerTemplate('starter').layout, defaultDashLayout());
  assert.deepEqual(plannerTemplate('launch').layout, profiles.launch);
  assert.deepEqual(plannerTemplate('study').layout, profiles.study);
  assert.deepEqual(plannerTemplate('work').layout, profiles.work);
  assert.deepEqual(plannerTemplate('evening').layout, profiles.evening);
  assert.equal(plannerTemplate('missing'), null);
  // Seasonal sets: Exam week and Holiday are single screens laid out in the 24-column grid.
  assert.equal(plannerTemplate('exam').title, 'Exam week');
  assert.equal(plannerTemplate('holiday').title, 'Holiday');
  for (const id of ['exam', 'holiday']) {
    const tpl = plannerTemplate(id);
    assert.equal(tpl.layout.slides, 1);
    assert.equal(tpl.layout.pages.length, 1);
    assert.ok(tpl.layout.pages[0].length >= 8, `${id} has a full screen of tiles`);
    const model = miniMapModel(tpl.layout);
    assert.equal(model.length, 1);
    for (const t of model[0].tiles) {
      assert.ok(VIEW_META[t.page], `${id}/${t.id} opens a page`);
      assert.ok(t.x >= 0 && t.x + t.w <= 24 && t.row >= 0 && t.row + t.h <= model[0].rows, `${id}/${t.id} fits`);
    }
    for (let i = 0; i < model[0].tiles.length; i += 1) {
      for (let j = i + 1; j < model[0].tiles.length; j += 1) {
        const a = model[0].tiles[i];
        const b = model[0].tiles[j];
        assert.equal(a.x < b.x + b.w && b.x < a.x + a.w && a.row < b.row + b.h && b.row < a.row + a.h, false, `${id} tiles do not overlap`);
      }
    }
  }
  assert.ok(plannerTemplate('exam').layout.pages[0].includes('cards'));
  assert.ok(plannerTemplate('holiday').layout.pages[0].includes('grocery'));
  assert.equal(VIEW_META.minimap.title, 'Mini map');
  assert.equal(VIEW_META.templates.title, 'Planner templates');
  assert.equal(navGroupOf('minimap'), 'plan');
  assert.equal(navGroupOf('templates'), 'pages');
});

test('planner templates: save your own template, list it, use it and remove it', () => {
  const mem = new Map();
  const storage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)) };
  assert.deepEqual(loadUserTemplates(storage), []);
  assert.equal(allPlannerTemplates(storage).length, 7);
  assert.equal(allPlannerTemplates(storage).slice(0, 7).every((t) => !t.custom), true);

  // A name is required.
  const noName = saveUserTemplate({ title: '   ', layout: defaultDashLayout() }, storage);
  assert.equal(noName.ok, false);
  assert.equal(noName.reason, 'name');
  assert.deepEqual(loadUserTemplates(storage), []);

  // Save the Launch pad profile as a named template.
  const layout = defaultProfiles().launch;
  const saved = saveUserTemplate({ title: '  My exam week  ', desc: 'Launch tiles only', layout, id: 'user-exam', }, storage);
  assert.equal(saved.ok, true);
  assert.equal(saved.template.id, 'user-exam');
  assert.equal(saved.template.title, 'My exam week');
  assert.equal(saved.template.desc, 'Launch tiles only');
  assert.equal(saved.template.custom, true);
  assert.deepEqual(saved.template.layout, normalizeDashLayout(layout));
  assert.ok(mem.has(USER_TEMPLATES_KEY));
  const mine = loadUserTemplates(storage);
  assert.equal(mine.length, 1);
  assert.equal(mine[0].id, 'user-exam');
  assert.equal(mine[0].savedAt.length > 10, true);

  // All templates = 5 built-ins then saved ones; plannerTemplate finds it.
  const all = allPlannerTemplates(storage);
  assert.equal(all.length, 8);
  assert.equal(all[7].id, 'user-exam');
  assert.deepEqual(plannerTemplate('user-exam', storage).layout, normalizeDashLayout(layout));
  assert.equal(plannerTemplate('starter', storage).title, 'Student starter');
  assert.equal(plannerTemplate('missing', storage), null);

  // Saving with the same id replaces it instead of adding a copy.
  const replaced = saveUserTemplate({ title: 'Exam week v2', layout: defaultDashLayout(), id: 'user-exam' }, storage);
  assert.equal(replaced.ok, true);
  assert.equal(loadUserTemplates(storage).length, 1);
  assert.equal(loadUserTemplates(storage)[0].title, 'Exam week v2');
  assert.ok(loadUserTemplates(storage)[0].desc.includes('3 screen'));

  // Long names are trimmed; the default note counts screens.
  const longName = saveUserTemplate({ title: 'A'.repeat(80), layout: defaultDashLayout(), id: 'user-long' }, storage);
  assert.equal(longName.template.title.length, 40);

  // Limit: 12 saved templates. Extra ones are refused.
  for (let i = 0; i < USER_TEMPLATE_LIMIT + 3; i += 1) {
    saveUserTemplate({ title: `T${i}`, layout: defaultDashLayout(), id: `user-${i}` }, storage);
  }
  assert.equal(loadUserTemplates(storage).length, USER_TEMPLATE_LIMIT);
  const over = saveUserTemplate({ title: 'Too many', layout: defaultDashLayout(), id: 'user-over' }, storage);
  assert.equal(over.ok, false);
  assert.equal(over.reason, 'limit');

  // Remove one.
  const left = deleteUserTemplate('user-exam', storage);
  assert.equal(left.some((t) => t.id === 'user-exam'), false);
  assert.equal(left.length, USER_TEMPLATE_LIMIT - 1);

  // Bad saved data is filtered and never throws.
  assert.deepEqual(normalizeUserTemplates('nope'), []);
  assert.deepEqual(normalizeUserTemplates([{ id: 'x' }, null, { id: 'ok', title: 'Ok', layout: defaultDashLayout() }, { id: 'ok', title: 'Dup', layout: defaultDashLayout() }]).map((t) => t.id), ['ok']);
  mem.set(USER_TEMPLATES_KEY, '{broken');
  assert.deepEqual(loadUserTemplates(storage), []);
  assert.deepEqual(saveUserTemplates([{ id: 'a', title: 'A', layout: defaultDashLayout() }], storage).length, 1);
  assert.equal(loadUserTemplates(storage)[0].title, 'A');
});

test('start preference: phones can open on the Mini map when the address has no page', () => {
  const mem = new Map();
  const storage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)) };
  assert.equal(PHONE_MAX_WIDTH, 640);
  assert.equal(loadStartOnMinimap(storage), false);
  assert.equal(startViewFor({ storage, width: 390, hash: '' }), null);
  saveStartOnMinimap(true, storage);
  assert.equal(mem.get(START_ON_MINIMAP_KEY), '1');
  assert.equal(loadStartOnMinimap(storage), true);
  assert.equal(startViewFor({ storage, width: 390, hash: '' }), 'minimap');
  assert.equal(startViewFor({ storage, width: 640, hash: '' }), 'minimap');
  assert.equal(startViewFor({ storage, width: 641, hash: '' }), null);
  assert.equal(startViewFor({ storage, width: 390, hash: '#today' }), null);
  assert.equal(startViewFor({ storage, width: 390, hash: '#notes' }), null);
  assert.equal(startViewFor({ storage, width: 390, hash: '#/' }), 'minimap');
  assert.equal(startViewFor({ storage, width: 0, hash: '' }), null);
  saveStartOnMinimap(false, storage);
  assert.equal(loadStartOnMinimap(storage), false);
  assert.equal(startViewFor({ storage, width: 390, hash: '' }), null);
  assert.equal(loadStartOnMinimap({ getItem() { throw new Error('blocked'); } }), false);
  assert.equal(saveStartOnMinimap(true, { setItem() { throw new Error('blocked'); } }), true);
});

test('saved templates: rename, overwrite, share link and file, import', () => {
  const mem = new Map();
  const storage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)) };
  const saved = saveUserTemplate({ title: 'Old name', desc: 'First', layout: defaultPlannerTemplates()[0].layout, id: 'user-share' }, storage);
  assert.equal(saved.ok, true);
  // Rename.
  assert.equal(renameUserTemplate('user-share', '   ', storage).reason, 'name');
  assert.equal(renameUserTemplate('missing', 'X', storage).reason, 'missing');
  const renamed = renameUserTemplate('user-share', '  New name  ', storage);
  assert.equal(renamed.ok, true);
  assert.equal(renamed.template.title, 'New name');
  assert.equal(loadUserTemplates(storage)[0].title, 'New name');
  // Overwrite with another layout.
  const holiday = plannerTemplate('holiday').layout;
  const over = overwriteUserTemplate('user-share', holiday, storage);
  assert.equal(over.ok, true);
  assert.deepEqual(loadUserTemplates(storage)[0].layout, normalizeDashLayout(holiday));
  assert.equal(loadUserTemplates(storage)[0].title, 'New name');
  assert.equal(overwriteUserTemplate('missing', holiday, storage).ok, false);
  // Share link carries the template and ends on the templates page.
  const tpl = loadUserTemplates(storage)[0];
  const link = templateShareLink(tpl, 'https://example.com/dayplanner/?v=1#today');
  assert.ok(link.startsWith('https://example.com/dayplanner/?t='));
  assert.ok(link.endsWith('#templates'));
  const code = link.split('?t=')[1].split('#')[0];
  assert.ok(code.length > 20 && !/[+/=]/.test(code));
  const decoded = decodeTemplateShare(link);
  assert.equal(decoded.ok, true);
  assert.equal(decoded.template.title, 'New name');
  assert.equal(decoded.template.desc, '1 screen layout saved from your dashboard.');
  assert.deepEqual(decoded.template.layout, normalizeDashLayout(holiday));
  // File form and JSON text round trip.
  const file = templateShareFile(tpl);
  assert.equal(file.type, 'dayplanner-template');
  assert.equal(file.template.title, 'New name');
  assert.equal(decodeTemplateShare(JSON.stringify(file)).template.title, 'New name');
  // Import adds a template to My templates.
  const imported = importSharedTemplate(link, storage);
  assert.equal(imported.ok, true);
  assert.equal(imported.template.title, 'New name');
  assert.equal(loadUserTemplates(storage).length, 2);
  assert.equal(importSharedTemplate(JSON.stringify(file), storage).ok, true);
  assert.equal(loadUserTemplates(storage).length, 3);
  // Bad inputs are refused and say why.
  assert.deepEqual([decodeTemplateShare('').reason, decodeTemplateShare('not-a-link').reason, decodeTemplateShare('{"type":"other"}').reason], ['empty', 'format', 'format']);
  assert.equal(decodeTemplateShare('https://example.com/?t=%ZZ#templates').reason, 'format');
  assert.equal(decodeTemplateShare('https://example.com/?t=%ZZ#templates').ok, false);
  assert.equal(decodeTemplateShare('x'.repeat(25000)).reason, 'large');
  assert.equal(importSharedTemplate('garbage', storage).ok, false);
  assert.equal(loadUserTemplates(storage).length, 3);
});

test('page registry: titles, icons and sidebar groups come from one list', () => {
  assert.equal(PAGE_REGISTRY.length, 54);
  assert.equal(new Set(PAGE_REGISTRY.map((p) => p.id)).size, 54);
  assert.deepEqual(Object.keys(VIEW_META), PAGE_REGISTRY.map((p) => p.id));
  for (const p of PAGE_REGISTRY) {
    assert.ok(p.title && p.icon && p.group, `${p.id} has a title, icon and group`);
    assert.equal(VIEW_META[p.id].title, p.title);
    assert.equal(VIEW_META[p.id].icon, p.icon);
    assert.equal(VIEW_META[p.id].group, pageGroupLabel(p.group));
  }
  assert.equal(pageEntry('minimap').title, 'Mini map');
  assert.equal(pageEntry('library').sidebar, false);
  assert.equal(pageEntry('missing'), null);
  assert.equal(pageGroupLabel('lifestyle'), 'Lifestyle');
  assert.equal(pageGroupLabel('missing'), 'Plan');
  assert.deepEqual(NAV_GROUPS.map((g) => g.id), PAGE_GROUP_ITEMS.map((g) => g.id));
  // Sidebar items come straight from PAGE_REGISTRY: same group and sidebar not false.
  assert.deepEqual(PAGE_GROUP_ITEMS.find((g) => g.id === 'plan').items, ['today', 'minimap', 'index', 'daily', 'journal', 'weekly', 'calendar', 'tasks', 'records', 'track']);
  assert.equal(pageEntry('records').group, 'plan');
  assert.equal(pageEntry('ownership').group, 'life');
  assert.equal(VIEW_META.records.title, 'Records');
  assert.equal(VIEW_META.ownership.title, 'Ownership & config');
  assert.deepEqual(PAGE_GROUP_ITEMS.find((g) => g.id === 'pages').items.slice(-3), ['healthtrackers', 'gym', 'templates']);
  assert.equal(NAV_GROUPS.map((g) => g.label).join(','), 'Plan,Pages,Lifestyle,Workday,Learn,Know,Connect,Life,More');
  assert.equal(NAV_GROUPS.flatMap((g) => g.items).includes('library'), false);
  assert.equal(VIEW_META.library.title, 'Syncraft library');
  assert.equal(navGroupOf('library'), 'all');
  assert.equal(pageNavGroup('templates'), 'pages');
  assert.equal(pageNavGroup('minimap'), 'plan');
  assert.equal(pageNavGroup('missing'), 'all');
  const sidebarIds = NAV_GROUPS.flatMap((g) => g.items);
  assert.equal(sidebarIds.length, PAGE_REGISTRY.length - 1);
  assert.equal(sidebarIds.every((id) => VIEW_META[id]), true);
  assert.equal(PAGE_GROUP_DEFS.every((g) => PAGE_GROUP_ITEMS.some((x) => x.id === g.id && x.label === g.label)), true);
});

test('record model: one shape for every item kind', () => {
  const seed = makeSeed(T);
  assert.deepEqual(RECORD_TYPES, [
    'task', 'note', 'event', 'tracker', 'gym', 'idea', 'needed', 'card', 'video', 'module', 'goal', 'deadline',
    'book', 'bucket', 'bill', 'grocery', 'project', 'meeting', 'habit', 'subject', 'libcard',
  ]);
  assert.equal(RECORD_TYPE_LABELS.tracker, 'Tracker');
  assert.equal(RECORD_TYPE_LABELS.goal, 'Life goal');
  assert.equal(RECORD_TYPE_LABELS.book, 'Book');
  assert.equal(RECORD_TYPE_LABELS.project, 'Project');
  assert.equal(RECORD_TYPE_LABELS.habit, 'Habit');
  const trackers = trackerRecords(seed.healthTrackers);
  assert.ok(trackers.length > 0);
  const records = stateRecords(seed, T);
  const events = seed.planner.events;
  const neededCount = normalizeNeeded(seed.needed).categories.reduce((n, c) => n + c.items.length, 0);
  const cardCount = seed.decks.reduce((n, d) => n + (d.cards || []).length, 0);
  const expected = seed.tasks.length + seed.notes.length + events.length + trackers.length + seed.gym.sessions.length
    + seed.ideas.length + neededCount + cardCount + seed.videos.length + seed.modules.length
    + seed.life.goals.length + seed.workday.deadlines.length
    + seed.lifestyle.books.length + seed.lifestyle.bucket.length + seed.lifestyle.bills.length + seed.lifestyle.grocery.length
    + seed.workday.projects.length + seed.workday.meetings.length + seed.health.habits.length + seed.subjects.length
    + libraryCards(seed.syncraft, 'all', 0).length;
  assert.equal(records.length, expected);
  assert.deepEqual([...new Set(records.map((r) => r.type))].sort(), [...RECORD_TYPES].sort());
  assert.deepEqual(Object.keys(RECORD_EDIT_FIELDS).sort(), [...RECORD_TYPES].sort());
  for (const r of records) {
    assert.equal(r.key, `${r.type}:${r.id}`);
    assert.ok(r.title.length > 0);
    assert.equal(typeof r.done, 'boolean');
    assert.equal(r.status, r.done ? 'done' : 'open');
    assert.ok(Array.isArray(r.tags));
    assert.ok(r.meta && typeof r.meta === 'object');
    assert.ok(r.home && r.home.view && r.home.label, `${r.key} has a home page`);
    assert.ok(VIEW_META[r.home.view], `${r.key} home ${r.home.view} is a real page`);
  }
  const sum = summarizeRecords(records);
  assert.equal(sum.total, records.length);
  assert.equal(sum.open + sum.done, sum.total);
  assert.equal(sum.done, records.filter((r) => r.done).length);
  assert.equal(sum.byType.task, seed.tasks.length);
  assert.equal(sum.byType.note, seed.notes.length);
  assert.equal(sum.byType.event, events.length);
  assert.equal(sum.byType.tracker, trackers.length);
  assert.equal(sum.byType.gym, seed.gym.sessions.length);
  assert.equal(sum.byType.idea, seed.ideas.length);
  assert.equal(sum.byType.needed, neededCount);
  assert.equal(sum.byType.card, cardCount);
  assert.equal(sum.byType.video, seed.videos.length);
  assert.equal(sum.byType.module, seed.modules.length);
  assert.equal(sum.byType.goal, seed.life.goals.length);
  assert.equal(sum.byType.deadline, seed.workday.deadlines.length);
  assert.equal(sum.byType.book, seed.lifestyle.books.length);
  assert.equal(sum.byType.bucket, seed.lifestyle.bucket.length);
  assert.equal(sum.byType.bill, seed.lifestyle.bills.length);
  assert.equal(sum.byType.grocery, seed.lifestyle.grocery.length);
  assert.equal(sum.byType.project, seed.workday.projects.length);
  assert.equal(sum.byType.meeting, seed.workday.meetings.length);
  assert.equal(sum.byType.habit, seed.health.habits.length);
  assert.equal(sum.byType.subject, seed.subjects.length);
  assert.equal(sum.byType.libcard, libraryCards(seed.syncraft, 'all', 0).length);
  // Every new kind keeps its own home page and facts.
  const ideaRec = records.find((r) => r.type === 'idea' && r.id === 'id1');
  assert.ok(ideaRec && ideaRec.title.startsWith('Ask Priya'));
  assert.deepEqual(ideaRec.home, { view: 'today', label: 'Dashboard' });
  assert.equal(ideaRec.meta.where, 'Library, 2nd floor');
  const gymRec = findRecord(records, 'gym', 'gym1');
  assert.ok(gymRec);
  assert.equal(gymRec.title, 'Upper body strength');
  assert.equal(gymRec.meta.minutes, 45);
  assert.equal(gymRec.meta.typeLabel, 'Strength');
  assert.equal(gymRec.meta.intensityLabel, 'Moderate');
  assert.ok(gymRec.body.includes('Bench press'));
  assert.deepEqual(gymRec.home, { view: 'gym', label: 'Gym log' });
  assert.equal(gymRecord(null), null);
  const neededRec = findRecord(records, 'needed', 'toiletries:t1');
  assert.ok(neededRec);
  assert.equal(neededRec.title, 'Toothpaste');
  assert.equal(neededRec.meta.categoryName, 'Toiletries');
  assert.deepEqual(neededRec.home, { view: 'today', label: 'Dashboard' });
  const deckSeed = seed.decks[0];
  const cardRec = findRecord(records, 'card', `${deckSeed.id}:${deckSeed.cards[0].id}`);
  assert.ok(cardRec);
  assert.equal(cardRec.meta.deckName, deckSeed.name);
  assert.equal(cardRec.title, deckSeed.cards[0].front);
  assert.deepEqual(cardRec.home, { view: 'flashcards', label: 'Flashcards' });
  const videoRec = findRecord(records, 'video', 'v1');
  assert.ok(videoRec && videoRec.home.view === 'videos');
  assert.ok(records.some((r) => r.type === 'module' && r.home.view === 'grades' && r.title === 'Biology'));
  const goalRec = findRecord(records, 'goal', 'lg1');
  assert.ok(goalRec);
  assert.equal(goalRec.title, 'Run a half marathon');
  assert.equal(goalRec.home.view, 'life');
  assert.equal(goalRec.meta.area, 'health');
  const deadlineRec = findRecord(records, 'deadline', 'dl1');
  assert.ok(deadlineRec);
  assert.deepEqual(deadlineRec.home, { view: 'deadlines', label: 'Deadline tracker' });
  // Lifestyle items, workday projects and meetings, habits and subjects.
  const bookRec = findRecord(records, 'book', 'bk1');
  assert.ok(bookRec);
  assert.equal(bookRec.title, 'Atomic Habits');
  assert.equal(bookRec.done, true);
  assert.equal(bookRec.meta.author, 'James Clear');
  assert.equal(bookRec.meta.statusLabel, 'Finished');
  assert.deepEqual(bookRec.home, { view: 'readinglist', label: 'Reading list' });
  const bucketRec = findRecord(records, 'bucket', 'bl1');
  assert.ok(bucketRec);
  assert.equal(bucketRec.meta.category, 'Travel');
  assert.equal(bucketRec.done, false);
  assert.equal(bucketRec.home.view, 'bucketlist');
  const billRec = findRecord(records, 'bill', 'bl1');
  assert.ok(billRec);
  assert.equal(billRec.title, 'Rent');
  assert.equal(billRec.done, true);
  assert.equal(billRec.meta.amount, 650);
  assert.equal(billRec.home.view, 'bills');
  const groceryRec = findRecord(records, 'grocery', 'gr1');
  assert.ok(groceryRec);
  assert.equal(groceryRec.title, 'Oats');
  assert.equal(groceryRec.meta.qty, '1 bag');
  assert.equal(groceryRec.home.view, 'grocery');
  const projectRec = findRecord(records, 'project', 'pr1');
  assert.ok(projectRec);
  assert.equal(projectRec.title, 'History essay');
  assert.equal(projectRec.meta.status, 'In progress');
  assert.equal(projectRec.meta.tasksTotal, 3);
  assert.equal(projectRec.meta.tasksDone, 1);
  assert.equal(projectRec.done, false);
  assert.equal(projectRec.home.view, 'projects');
  const meetingRec = findRecord(records, 'meeting', 'mt1');
  assert.ok(meetingRec);
  assert.equal(meetingRec.title, 'Study group check-in');
  assert.equal(meetingRec.time, '16:00');
  assert.equal(meetingRec.meta.openActions, 2);
  assert.equal(meetingRec.home.view, 'meetings');
  const habitRec = findRecord(records, 'habit', 'water');
  assert.ok(habitRec);
  assert.equal(habitRec.done, true);
  assert.equal(habitRec.meta.category, 'Health');
  assert.equal(habitRec.home.view, 'habits');
  assert.equal(findRecord(records, 'habit', 'sleep').done, false);
  const subjectRec = findRecord(records, 'subject', 'bio');
  assert.ok(subjectRec);
  assert.equal(subjectRec.title, 'Biology');
  assert.equal(subjectRec.meta.code, 'BIOL 201');
  assert.equal(subjectRec.home.view, 'tasks');
  assert.equal(bookRecord(null), null);
  assert.equal(bucketRecord(null), null);
  assert.equal(billRecord(null), null);
  assert.equal(groceryRecord(null), null);
  assert.equal(projectRecord(null), null);
  assert.equal(meetingRecord(null), null);
  assert.deepEqual(habitRecords(null), []);
  assert.equal(subjectRecord(null), null);
  // Multi-day tasks show on every day of their span.
  const t7 = findRecord(records, 'task', 't7');
  assert.ok(t7);
  assert.equal(t7.date, '2026-12-17');
  assert.equal(t7.meta.start, '2026-12-14');
  assert.equal(recordsOn([t7], '2026-12-13').length, 0);
  for (const day of ['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17']) assert.equal(recordsOn([t7], day).length, 1, `t7 on ${day}`);
  assert.equal(recordsOn([t7], '2026-12-18').length, 0);
  const t9 = findRecord(records, 'task', 't9');
  assert.ok(t9);
  for (const day of ['2026-12-16', '2026-12-18', '2026-12-20']) assert.equal(recordsOn([t9], day).length, 1, `t9 on ${day}`);
  assert.equal(recordsOn([t9], '2026-12-15').length, 0);
  assert.equal(recordsOn([t9], '2026-12-21').length, 0);
  // A multi-day event shows on each day of its span.
  const span = stateRecords({ planner: { events: [{ id: 'span1', title: 'Trip', date: '2026-12-14', endDate: '2026-12-16' }] } });
  assert.equal(recordsOn(span, '2026-12-13').length, 0);
  assert.equal(recordsOn(span, '2026-12-14').length, 1);
  assert.equal(recordsOn(span, '2026-12-15').length, 1);
  assert.equal(recordsOn(span, '2026-12-16').length, 1);
  assert.equal(recordsOn(span, '2026-12-17').length, 0);
  // Adapters keep the facts of one item each.
  const task = taskRecord({ id: 't1', title: 'Essay <b>draft</b>', due: T, time: '17:00', done: true, doneAt: '2026-12-15T18:00:00Z', priority: 'high', subject: 'hist', notes: 'Intro first', tags: ['essay'] });
  assert.equal(task.meta.doneAt, '2026-12-15T18:00:00Z');
  assert.equal(task.key, 'task:t1');
  assert.equal(task.title, 'Essay draft');
  assert.equal(task.date, T);
  assert.equal(task.time, '17:00');
  assert.equal(task.status, 'done');
  assert.equal(task.meta.priority, 'high');
  assert.deepEqual(task.tags, ['essay']);
  assert.deepEqual(task.home, { view: 'tasks', label: 'Tasks' });
  // Seed tasks keep their time in the record.
  assert.ok(stateRecords(seed).some((r) => r.type === 'task' && r.id === 't1' && r.time === '17:00'));
  // Records page filter: kind, open/done state and text.
  assert.equal(filterRecords(records, { type: 'book' }).length, seed.lifestyle.books.length);
  assert.ok(filterRecords(records, { type: 'grocery', status: 'open' }).every((r) => r.type === 'grocery' && !r.done));
  assert.ok(filterRecords(records, { status: 'done' }).every((r) => r.done));
  assert.ok(filterRecords(records, { query: 'Atomic' }).some((r) => r.key === 'book:bk1'));
  assert.ok(filterRecords(records, { query: 'industrial revolution' }).some((r) => r.key === 'project:pr1'));
  assert.ok(filterRecords(records, { query: 'Reading list' }).some((r) => r.key === 'book:bk1'));
  assert.equal(filterRecords(records, { type: 'bogus' }).length, records.length);
  assert.deepEqual(filterRecords(null, {}), []);
  const note = noteRecord({ id: 'n1', title: 'Cell cycle', body: '<h2>Hello</h2><p>World</p>', tags: ['exam'], pin: true });
  assert.equal(note.key, 'note:n1');
  assert.equal(note.body, 'Hello World');
  assert.equal(note.meta.pin, true);
  assert.deepEqual(note.home, { view: 'notes', label: 'Notes' });
  const ev = eventRecord({ id: 'ev1', title: 'Study group', date: T, start: '16:00', end: '17:30', location: 'Library', cat: 'lecture' });
  assert.equal(ev.key, 'event:ev1');
  assert.equal(ev.time, '16:00');
  assert.equal(ev.meta.end, '17:30');
  assert.deepEqual(ev.home, { view: 'calendar', label: 'Calendar' });
  assert.ok(trackers.every((r) => r.home.view === 'healthtrackers'));
  assert.deepEqual(ev.tags, ['lecture']);
  assert.ok(trackers.some((r) => r.key === `tracker:sleep-${T}` && r.meta.tracker === 'sleep'));
  assert.ok(trackers.some((r) => r.key === `tracker:water-${T}` && r.meta.tracker === 'water'));
  assert.ok(trackers.some((r) => r.key === `tracker:mood-${T}` && r.meta.tracker === 'mood'));
  assert.ok(trackers.some((r) => r.key === `tracker:meals-${T}` && r.meta.tracker === 'meals'));
  // Find, day filter, empty input and bad records.
  assert.equal(findRecord(records, 'task', 'missing'), null);
  assert.ok(findRecord(records, 'task', seed.tasks[0].id));
  assert.ok(recordsOn(records, T).length > 0);
  assert.deepEqual(recordsOn(records, ''), []);
  assert.deepEqual(recordsOn(null, T), []);
  assert.equal(makeRecord({ type: 'bad', id: 'x' }), null);
  assert.equal(makeRecord({ type: 'task', id: '' }), null);
  assert.equal(taskRecord(null), null);
  assert.equal(noteRecord(null), null);
  assert.equal(eventRecord(null), null);
  assert.deepEqual(trackerRecords(null), []);
  assert.deepEqual(stateRecords(null), []);
  assert.deepEqual(summarizeRecords(null), { total: 0, done: 0, open: 0, byType: Object.fromEntries(RECORD_TYPES.map((t) => [t, 0])) });
  assert.deepEqual(stateRecords({}), []);
  assert.deepEqual(stateRecords({ needed: { categories: [] } }), []);
});

test('record edit: one update helper changes title, date and done in real state', () => {
  const seed = makeSeed(T);
  assert.equal(updateRecord(seed, 'task', 't1', { title: 'Lab report v2', date: addDays(T, 2), done: true }), true);
  const task = seed.tasks.find((t) => t.id === 't1');
  assert.equal(task.title, 'Lab report v2');
  assert.equal(task.due, addDays(T, 2));
  assert.equal(task.done, true);
  assert.ok(task.doneAt);
  // A task span stays valid if the due date moves before the start date.
  assert.equal(updateRecord(seed, 'task', 't7', { date: '2026-12-10' }), true);
  assert.equal(seed.tasks.find((t) => t.id === 't7').start, '');
  assert.equal(updateRecord(seed, 'task', 't1', { done: false }), true);
  assert.equal(task.done, false);
  assert.equal(task.doneAt, null);
  assert.equal(updateRecord(seed, 'needed', 'toiletries:t1', { title: 'Toothpaste (mint)', done: true }), true);
  assert.equal(seed.needed.categories.find((c) => c.id === 'toiletries').items.find((i) => i.id === 't1').text, 'Toothpaste (mint)');
  assert.equal(seed.needed.categories.find((c) => c.id === 'toiletries').items.find((i) => i.id === 't1').done, true);
  assert.equal(updateRecord(seed, 'book', 'bk2', { title: 'Deep Work v2', done: true }), true);
  assert.equal(seed.lifestyle.books.find((b) => b.id === 'bk2').title, 'Deep Work v2');
  assert.equal(seed.lifestyle.books.find((b) => b.id === 'bk2').status, 'finished');
  assert.equal(updateRecord(seed, 'book', 'bk2', { done: false }), true);
  assert.equal(seed.lifestyle.books.find((b) => b.id === 'bk2').status, 'toread');
  assert.equal(updateRecord(seed, 'project', 'pr1', { title: 'History essay draft', date: addDays(T, 9), done: true }), true);
  assert.equal(seed.workday.projects.find((p) => p.id === 'pr1').name, 'History essay draft');
  assert.equal(seed.workday.projects.find((p) => p.id === 'pr1').due, addDays(T, 9));
  assert.equal(seed.workday.projects.find((p) => p.id === 'pr1').status, 'Done');
  assert.equal(updateRecord(seed, 'project', 'pr1', { done: false }), true);
  assert.equal(seed.workday.projects.find((p) => p.id === 'pr1').status, 'In progress');
  const evId = seed.planner.events[0].id;
  assert.equal(updateRecord(seed, 'event', evId, { title: 'Moved event', date: addDays(T, 3) }), true);
  assert.equal(seed.planner.events.find((e) => e.id === evId).title, 'Moved event');
  assert.equal(seed.planner.events.find((e) => e.id === evId).date, addDays(T, 3));
  assert.equal(updateRecord(seed, 'goal', 'lg1', { title: 'Run a full marathon', done: true }), true);
  const goal = seed.life.goals.find((g) => g.id === 'lg1');
  assert.equal(goal.title, 'Run a full marathon');
  assert.ok(goal.milestones.every((m) => m.done));
  assert.equal(updateRecord(seed, 'bucket', 'bl1', { done: true }), true);
  assert.equal(seed.lifestyle.bucket.find((b) => b.id === 'bl1').done, true);
  assert.equal(updateRecord(seed, 'bill', 'bl2', { done: true }), true);
  assert.equal(seed.lifestyle.bills.find((b) => b.id === 'bl2').paid, true);
  assert.equal(updateRecord(seed, 'grocery', 'gr1', { title: 'Porridge oats', done: true }), true);
  assert.equal(seed.lifestyle.grocery.find((g) => g.id === 'gr1').text, 'Porridge oats');
  assert.equal(updateRecord(seed, 'meeting', 'mt1', { title: 'Weekly sync', date: addDays(T, 1) }), true);
  assert.equal(seed.workday.meetings.find((m) => m.id === 'mt1').topic, 'Weekly sync');
  assert.equal(updateRecord(seed, 'habit', 'water', { title: 'Water 8 cups' }), true);
  assert.equal(seed.health.habits.find((h) => h.id === 'water').name, 'Water 8 cups');
  assert.equal(updateRecord(seed, 'subject', 'bio', { title: 'Cell Biology' }), true);
  assert.equal(seed.subjects.find((s) => s.id === 'bio').name, 'Cell Biology');
  assert.equal(updateRecord(seed, 'gym', 'gym1', { title: 'Upper body A', date: addDays(T, 1) }), true);
  assert.equal(seed.gym.sessions.find((s) => s.id === 'gym1').title, 'Upper body A');
  assert.equal(seed.gym.sessions.find((s) => s.id === 'gym1').date, addDays(T, 1));
  // Bad edits are refused without touching state.
  assert.equal(updateRecord(seed, 'task', 'missing', { title: 'X' }), false);
  assert.equal(updateRecord(seed, 'task', 't1', { title: '   ' }), false);
  assert.equal(updateRecord(seed, 'task', 't1', { date: 'not-a-date' }), false);
  assert.equal(updateRecord(seed, 'tracker', `sleep-${T}`, { title: 'X' }), false);
  assert.equal(updateRecord(seed, 'gym', 'missing', { title: 'X' }), false);
  assert.equal(updateRecord(seed, 'bogus', 'x', { title: 'X' }), false);
  assert.equal(updateRecord(null, 'task', 't1', { title: 'X' }), false);
});

test('record edit sheet shows only supported fields and links home', () => {
  const seed = makeSeed(T);
  const taskDlg = recordEditDialogHtml({ state: seed, ui: {}, todayKey: T }, 'task', 't1');
  assert.ok(taskDlg.includes('data-form="record-edit"'));
  assert.ok(taskDlg.includes('name="title"'));
  assert.ok(taskDlg.includes('name="date"'));
  assert.ok(taskDlg.includes('name="done"'));
  assert.ok(taskDlg.includes('Save &amp; open Tasks'));
  const trackerDlg = recordEditDialogHtml({ state: seed, ui: {}, todayKey: T }, 'tracker', `sleep-${T}`);
  assert.ok(trackerDlg.includes('Open Health trackers'));
  assert.equal(trackerDlg.includes('name="title"'), false);
  assert.equal(trackerDlg.includes('type="submit"'), false);
  const bookDlg = recordEditDialogHtml({ state: seed, ui: {}, todayKey: T }, 'book', 'bk1');
  assert.ok(bookDlg.includes('name="title"'));
  assert.ok(bookDlg.includes('Finished'));
  assert.ok(bookDlg.includes('Save &amp; open Reading list'));
  assert.equal(bookDlg.includes('name="date"'), false);
  const gymDlg = recordEditDialogHtml({ state: seed, ui: {}, todayKey: T }, 'gym', 'gym1');
  assert.ok(gymDlg.includes('name="title"'));
  assert.ok(gymDlg.includes('name="date"'));
  assert.ok(gymDlg.includes('Save &amp; open Gym log'));
  assert.equal(gymDlg.includes('name="done"'), false);
  assert.equal(recordEditDialogHtml({ state: seed, ui: {}, todayKey: T }, 'task', 'missing'), '');
});

test('records page: counts and filters cover every kind', () => {
  const seed = makeSeed(T);
  const html = viewRecords({ state: seed, ui: {}, todayKey: T });
  assert.ok(html.includes('records-search'));
  for (const type of RECORD_TYPES) {
    assert.ok(html.includes(`data-act="records-type" data-type="${type}"`), `${type} filter chip`);
  }
  const total = stateRecords(seed, T).length;
  assert.ok(html.includes(`${total} ${total === 1 ? 'record' : 'records'}`));
  const books = viewRecords({ state: seed, ui: { recordType: 'book', recordStatus: 'open', recordQuery: 'Deep' }, todayKey: T });
  assert.ok(books.includes('Deep Work'));
  assert.equal(books.includes('Atomic Habits'), false);
  const list = recordListHtml({ state: seed, ui: { recordType: 'grocery', recordQuery: 'Oats' }, todayKey: T });
  assert.ok(list.includes('Oats'));
  assert.ok(list.includes('data-act="record-done"'));
  assert.ok(list.includes('data-act="record-edit"'));
  assert.ok(list.includes('data-act="record-home"'));
  const none = recordListHtml({ state: seed, ui: { recordQuery: 'zzzz-no-match' }, todayKey: T });
  assert.ok(none.includes('No records match'));
});

test('ownership: preferred name and page owners save and normalize', () => {
  const seed = makeSeed(T);
  assert.equal(preferredName({ name: 'Maya Chen', callMe: '' }), 'Maya');
  assert.equal(preferredName({ name: 'Maya Chen', callMe: 'M' }), 'M');
  assert.equal(preferredName({}), 'there');
  assert.equal(preferredName(null), 'there');
  const profile = normalizeProfile({ name: '  Maya Chen ', callMe: '  M ', pronouns: 'they/them', role: 'Tutor', cover: 'floral' });
  assert.deepEqual(profile, { name: 'Maya Chen', callMe: 'M', pronouns: 'they/them', role: 'Tutor', cover: 'floral' });
  assert.deepEqual(normalizePageOwners({ today: 'Me', nope: 'X', tasks: '   ', notes: ' Shared ' }), { today: 'Me', notes: 'Shared' });
  assert.deepEqual(normalizePageOwners(null), {});
  assert.equal(pageOwner({ today: 'Me' }, 'today'), 'Me');
  assert.equal(pageOwner({ today: 'Me' }, 'tasks'), '');
  assert.deepEqual(setPageOwner({ today: 'Me' }, 'tasks', ' Study '), { today: 'Me', tasks: 'Study' });
  assert.deepEqual(setPageOwner({ today: 'Me' }, 'today', ''), {});
  assert.deepEqual(setPageOwner({ today: 'Me' }, 'nope', 'X'), { today: 'Me' });
  const all = setAllPageOwners({ name: 'Maya Chen', callMe: 'M' });
  assert.equal(Object.keys(all).length, PAGE_REGISTRY.length);
  assert.equal(all.today, 'M');
  assert.equal(ownerCount(all), PAGE_REGISTRY.length);
  assert.equal(ownerCount(seed.pageOwners), 0);
  const normState = normalizeState({ ...seed, profile: { name: 'Maya Chen', callMe: 'M', pronouns: 'they/them', role: 'Tutor' }, pageOwners: { today: 'Me', bad: 'X' } });
  assert.equal(normState.profile.name, 'Maya Chen');
  assert.equal(normState.profile.callMe, 'M');
  assert.equal(normState.profile.pronouns, 'they/them');
  assert.equal(normState.profile.role, 'Tutor');
  assert.equal(normState.profile.cover, 'floral');
  assert.deepEqual(normState.pageOwners, { today: 'Me' });
  const html = viewOwnership({ state: seed, ui: {}, todayKey: T });
  assert.ok(html.includes('data-form="ownership-profile"'));
  assert.ok(html.includes('name="callMe"'));
  assert.ok(html.includes('name="pronouns"'));
  for (const p of PAGE_REGISTRY) assert.ok(html.includes(`data-page-owner="${p.id}"`), `${p.id} owner field`);
});

test('needed tile ui state: open groups and kind filter save and load', () => {
  const mem = new Map();
  const storage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)) };
  assert.deepEqual(loadNeededUi(storage), { open: {}, kind: 'all', layout: 'full' });
  const saved = saveNeededUi({ open: { groceries: false, toiletries: true, __all: false }, kind: 'buy', layout: 'compact' }, storage);
  assert.deepEqual(saved, { open: { groceries: false, toiletries: true, __all: false }, kind: 'buy', layout: 'compact' });
  assert.ok(mem.get(NEEDED_UI_KEY).includes('toiletries'));
  assert.deepEqual(loadNeededUi(storage), saved);
  // Bad values are dropped or reset.
  mem.set(NEEDED_UI_KEY, JSON.stringify({ open: { ok: true, bad: 'yes', long: true, '': false }, kind: 'nonsense', layout: 'fancy' }));
  const safe = loadNeededUi(storage);
  assert.deepEqual(Object.keys(safe.open).sort(), ['long', 'ok']);
  assert.equal(safe.kind, 'all');
  assert.equal(safe.layout, 'full');
  mem.set(NEEDED_UI_KEY, '{broken');
  assert.deepEqual(loadNeededUi(storage), { open: {}, kind: 'all', layout: 'full' });
  assert.deepEqual(normalizeNeededUi(null), { open: {}, kind: 'all', layout: 'full' });
  assert.deepEqual(normalizeNeededUi({ open: [], kind: 'check' }), { open: {}, kind: 'check', layout: 'full' });
  assert.deepEqual(loadNeededUi({ getItem() { throw new Error('blocked'); } }), { open: {}, kind: 'all', layout: 'full' });
  assert.deepEqual(saveNeededUi({ open: { a: true }, kind: 'do' }, { setItem() { throw new Error('blocked'); } }), { open: { a: true }, kind: 'do', layout: 'full' });
});

test('search: records cover every item kind and open their home page', () => {
  const seed = makeSeed(T);
  const homeViews = {
    task: 'tasks', note: 'notes', event: 'calendar', tracker: 'healthtrackers', idea: 'today', needed: 'today',
    card: 'flashcards', video: 'videos', module: 'grades', goal: 'life', deadline: 'deadlines',
    book: 'readinglist', bucket: 'bucketlist', bill: 'bills', grocery: 'grocery', project: 'projects', meeting: 'meetings',
    habit: 'habits', subject: 'tasks', libcard: 'library', gym: 'gym',
  };
  const check = (query, type, titlePart) => {
    const groups = searchEverything(seed, query, T);
    const recs = groups.find((g) => g.label === 'Records');
    assert.ok(recs, `Records group for ${query}`);
    const hit = recs.items.find((r) => r.type === type && r.title.includes(titlePart));
    assert.ok(hit, `${type} match for ${query}`);
    assert.ok(VIEW_META[homeViews[type]]);
    return hit;
  };
  check('Priya', 'idea', 'checkpoint diagram');
  check('Toothpaste', 'needed', 'Toothpaste');
  check('mitosis', 'card', '');
  check('Amoeba', 'video', 'Cell Cycle');
  check('BIOL 201', 'subject', 'Biology');
  check('HIST 105', 'module', 'History');
  check('half marathon', 'goal', 'Run a half marathon');
  check('cell cycle', 'deadline', 'Quiz: cell cycle');
  check('Atomic Habits', 'book', 'Atomic Habits');
  check('northern lights', 'bucket', 'northern lights');
  check('Rent', 'bill', 'Rent');
  check('Bananas', 'grocery', 'Bananas');
  check('Industrial Revolution', 'project', 'History essay');
  check('Study group check-in', 'meeting', 'Study group');
  check('Stretch', 'habit', 'Stretch');
  check('Upper body strength', 'gym', 'Upper body strength');
  check('Welcome to Syncraft', 'libcard', 'Welcome to Syncraft');
  // Old item groups were folded into Records, so each item appears once.
  const labels = searchEverything(seed, 'cell', T).map((g) => g.label);
  assert.equal(labels.includes('Needed list'), false);
  assert.equal(labels.includes('Videos'), false);
  assert.equal(labels.includes('Grade modules'), false);
  assert.equal(labels.includes('Flashcards'), false);
  assert.ok(labels.includes('Records'));
});

test('search: Syncraft library items are found and open in the library', () => {
  const seed = makeSeed(T);
  const libGroup = (query) => searchEverything(seed, query, T).find((g) => g.label === 'Syncraft library');
  const cork = libGroup('cork');
  assert.ok(cork, 'Syncraft library group for cork');
  assert.equal(cork.items.some((it) => it.object === 'card'), false);
  assert.ok(cork.items.some((it) => it.type === 'library' && it.title.includes('Cork')));
  const corkRecs = searchEverything(seed, 'cork', T).find((g) => g.label === 'Records');
  assert.ok(corkRecs && corkRecs.items.some((it) => it.type === 'libcard' && it.title.includes('Cork')));
  const welcome = libGroup('Welcome to Syncraft');
  assert.equal(Boolean(welcome && welcome.items.some((it) => it.object === 'card')), false);
  const welcomeRecs = searchEverything(seed, 'Welcome to Syncraft', T).find((g) => g.label === 'Records');
  assert.ok(welcomeRecs && welcomeRecs.items.some((it) => it.type === 'libcard' && it.title === 'Welcome to Syncraft'));
  const board = libGroup('Launch board');
  assert.ok(board && board.items.some((it) => it.object === 'board' && it.title === 'Launch board'));
  const shelf = libGroup('Studio');
  assert.ok(shelf && shelf.items.some((it) => it.object === 'shelf' && it.title === 'Studio'));
  assert.ok(libGroup('Projects, launches and making').items.some((it) => it.object === 'shelf'));
  const html = searchResultsHtml({ state: seed, ui: {}, todayKey: T }, 'cork');
  assert.ok(html.includes('data-type="library"'));
  assert.ok(html.includes('data-type="libcard"'));
  assert.equal(html.includes('data-object="card"'), false);
  assert.ok(html.includes('Open in the Syncraft library'));
  const ctx = { state: seed, ui: { view: 'library', libLadder: 'workbench' }, todayKey: T, timer: seed.timer };
  assert.ok(viewLibrary(ctx).includes('data-nav="calendar"'));
  const cal = viewCalendar({ ...ctx, ui: { view: 'calendar' } });
  assert.ok(cal.includes('data-nav="library"'));
  assert.ok(cal.includes('data-id="loose:'));
});

test('records: Syncraft cards join the record model and the calendar card filter hides them', () => {
  const seed = makeSeed(T);
  const cards = libraryCards(seed.syncraft, 'all', 0);
  const records = stateRecords(seed, T).filter((r) => r.type === 'libcard');
  assert.equal(records.length, cards.length);
  const rec = records.find((r) => r.title === 'Welcome to Syncraft');
  assert.ok(rec);
  assert.deepEqual(rec.home, { view: 'library', label: 'Syncraft library' });
  assert.equal(rec.meta.typeLabel, 'Note');
  assert.ok(rec.meta.path.includes('Welcome'));
  assert.equal(RECORD_EDIT_FIELDS.libcard.title, true);
  assert.equal(RECORD_EDIT_FIELDS.libcard.date, 'Day on the calendar');
  assert.equal(RECORD_EDIT_FIELDS.libcard.done, undefined);
  assert.equal(RECORD_TYPE_LABELS.libcard, 'Syncraft card');
  assert.equal(bulkDoneEligible(rec), false);
  const state = JSON.parse(JSON.stringify(seed));
  assert.equal(updateRecord(state, 'libcard', rec.id, { title: 'Renamed card', date: '2026-12-18' }), true);
  const after = stateRecords(state, T).find((r) => r.type === 'libcard' && r.id === rec.id);
  assert.equal(after.title, 'Renamed card');
  assert.equal(after.date, '2026-12-18');
  assert.equal(stateRecords(state, '2026-12-18').some((r) => r.type === 'libcard' && r.id === rec.id), true);
  const listHtml = recordListHtml({ state, ui: { recordType: 'libcard', recordQuery: 'Renamed' }, todayKey: T });
  assert.ok(listHtml.includes('Renamed card'));
  assert.ok(listHtml.includes('Syncraft card'));
  assert.ok(listHtml.includes('data-act="record-edit"'));
  assert.equal(deleteRecord(state, 'libcard', rec.id), true);
  assert.equal(Boolean(findRecord(stateRecords(state, T), 'libcard', rec.id)), false);
  assert.equal(deleteRecord(state, 'libcard', rec.id), false);
  const ctx = { state: seed, ui: { view: 'calendar' }, todayKey: T, timer: seed.timer };
  const on = viewCalendar(ctx);
  assert.ok(on.includes('data-act="cal-cards"'));
  assert.ok(on.includes('data-id="loose:'));
  const off = viewCalendar({ ...ctx, ui: { view: 'calendar', calCards: false } });
  assert.ok(off.includes('data-act="cal-cards"'));
  assert.equal(off.includes('data-id="loose:'), false);
  assert.ok(off.includes('Cards are hidden'));
});

test('tile auto-scroll: scrolls near the top and bottom edges only', () => {
  assert.equal(tileAutoScrollStep(400, 100, 800), 0);
  assert.ok(tileAutoScrollStep(790, 100, 800) > 0);
  assert.ok(tileAutoScrollStep(110, 100, 800) < 0);
  assert.equal(tileAutoScrollStep(800, 100, 800, 24), 24);
  assert.equal(tileAutoScrollStep(0, 100, 800, 24), -24);
  assert.equal(tileAutoScrollStep(400, 800, 100), 0);
  assert.equal(tileAutoScrollStep(400, 100, 100), 0);
  assert.equal(tileAutoScrollStep(NaN, 100, 800), 0);
});

test('thought and task links: helpers, seed link and linked sections in dialogs', () => {
  const seed = makeSeed(T);
  assert.equal(taskForIdea(seed.ideas[0], seed.tasks).id, 't1');
  assert.deepEqual(ideasForTask(seed.ideas, 't1').map((idea) => idea.id), ['id1']);
  const ideas = [{ id: 'i1', text: 'A', taskId: null, updatedAt: 'old' }];
  const tasks = [{ id: 't1', title: 'Do it' }];
  assert.equal(taskForIdea(ideas[0], tasks), null);
  assert.equal(setIdeaTask(ideas, 'i1', 't1', tasks), true);
  assert.equal(ideas[0].taskId, 't1');
  assert.equal(taskForIdea(ideas[0], tasks).title, 'Do it');
  assert.equal(setIdeaTask(ideas, 'i1', 'missing', tasks), false);
  assert.equal(setIdeaTask(ideas, 'missing', 't1', tasks), false);
  assert.equal(setIdeaTask(ideas, 'i1', '', tasks), true);
  assert.equal(ideas[0].taskId, null);

  const ctx = { state: seed, ui: {}, todayKey: T };
  const taskSheet = itemDialogHtml(ctx, 'task:t1');
  assert.ok(taskSheet.includes('Linked thoughts'));
  assert.ok(taskSheet.includes('Ask Priya whether the checkpoint diagram'));
  assert.ok(taskSheet.includes('data-form="task-link-idea"'));
  assert.ok(taskSheet.includes('data-act="item-open-idea"'));
  assert.ok(taskSheet.includes('data-act="task-unlink-idea"'));
  const ideaSheet = objectDialogHtml(ctx, 'idea', 'id1');
  assert.ok(ideaSheet.includes('Linked task'));
  assert.ok(ideaSheet.includes('data-form="idea-task-link"'));
  assert.ok(ideaSheet.includes('data-act="idea-open-task"'));
  assert.ok(ideaSheet.includes('data-act="idea-unlink-task"'));
  const taskRecord = recordEditDialogHtml(ctx, 'task', 't1');
  assert.ok(taskRecord.includes('Linked thoughts'));
  assert.ok(taskRecord.includes('data-act="record-open-related"'));
  const ideaRecord = recordEditDialogHtml(ctx, 'idea', 'id1');
  assert.ok(ideaRecord.includes('Linked task'));
  assert.ok(ideaRecord.includes('data-id="t1"'));
  const todayHtml = viewToday({ state: seed, ui: {}, todayKey: T, timer: seed.timer });
  assert.ok(todayHtml.includes('Linked task:'));
  assert.ok(todayHtml.includes('data-act="idea-open-task"'));
  assert.ok(todayHtml.includes('data-act="idea-task-link-toggle"'));
  assert.ok(todayHtml.includes('data-form="idea-task-link"') === false);
});

test('named needed views: normalize, save, filter and render Shopping vs Errands', () => {
  const mem = new Map();
  const storage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)) };
  assert.deepEqual(loadNeededViews(storage), { views: [], activeId: '' });
  const norm = normalizeNeededViews({
    views: [
      { id: 'shopping', name: 'Shopping', kind: 'buy', cats: ['groceries', 'papergoods', 'groceries', ''], open: { groceries: true, bad: 'yes' } },
      { name: ' Shopping ', kind: 'get' }, { name: '' }, null,
      { name: 'Errands', kind: 'nonsense', cats: ['schoolgym', 'computers'] },
    ],
    activeId: 'shopping',
  });
  assert.equal(norm.views.length, 2);
  assert.equal(norm.views[0].name, 'Shopping');
  assert.equal(norm.views[0].kind, 'buy');
  assert.deepEqual(norm.views[0].cats, ['groceries', 'papergoods']);
  assert.deepEqual(norm.views[0].open, { groceries: true });
  assert.equal(norm.views[1].name, 'Errands');
  assert.equal(norm.views[1].kind, 'all');
  assert.equal(norm.activeId, 'shopping');
  const saved = saveNeededViews({ views: norm.views, activeId: 'missing' }, storage);
  assert.equal(saved.activeId, '');
  assert.ok(mem.get(NEEDED_VIEWS_KEY).includes('Shopping'));
  mem.set(NEEDED_VIEWS_KEY, '{broken');
  assert.deepEqual(loadNeededViews(storage), { views: [], activeId: '' });

  let views = upsertNeededView([], { name: 'Shopping', kind: 'buy', cats: ['groceries', 'papergoods'], open: { groceries: true } });
  assert.equal(views.length, 1);
  assert.equal(views[0].id, 'shopping');
  views = upsertNeededView(views, { name: 'shopping', kind: 'all', cats: ['schoolgym'], open: {} });
  assert.equal(views.length, 1);
  assert.equal(views[0].kind, 'all');
  assert.deepEqual(views[0].cats, ['schoolgym']);
  views = upsertNeededView(views, { name: 'Errands', kind: 'get', cats: ['schoolgym', 'computers'] });
  assert.equal(views.length, 2);
  views = removeNeededView(views, 'shopping');
  assert.deepEqual(views.map((v) => v.name), ['Errands']);

  const seed = makeSeed(T);
  const needed = normalizeNeeded(seed.needed);
  assert.deepEqual(filterNeededByCategories(needed, ['groceries', 'papergoods']).categories.map((c) => c.id), ['groceries', 'papergoods']);
  assert.equal(filterNeededByCategories(needed, []).categories.length, needed.categories.length);
  const viewHtml = viewToday({ state: seed, ui: { neededViews: norm.views, neededView: 'shopping', neededCats: ['groceries', 'papergoods'], neededKind: 'buy', neededViewEdit: true }, todayKey: T, timer: seed.timer });
  assert.ok(viewHtml.includes('data-act="needed-view-open"'));
  assert.ok(viewHtml.includes('data-act="needed-view-del"'));
  assert.ok(viewHtml.includes('Shopping'));
  assert.ok(viewHtml.includes('Errands'));
  assert.ok(viewHtml.includes('data-form="needed-view-save"'));
  assert.ok(viewHtml.includes('name="cats"'));
  assert.ok(viewHtml.includes('data-needed-cat="groceries"'));
  assert.ok(viewHtml.includes('data-needed-cat="papergoods"'));
  assert.ok(viewHtml.includes('data-needed-cat="computers"') === false);
});

test('health trends: sleep vs mood, water streaks and page render', () => {
  const t0 = defaultHealthTrackers(T);
  const sm = sleepMoodTrend(t0, T);
  assert.equal(sm.pairs, 2);
  assert.equal(sm.highN, 1);
  assert.equal(sm.lowN, 1);
  assert.equal(sm.highAvg, 4);
  assert.equal(sm.lowAvg, 3.6);
  assert.equal(sm.diff, 0.4);
  assert.equal(sm.corr, 0);

  let rich = normalizeHealthTrackers({ sleep: {}, water: { target: 2, log: {} }, mood: {}, meals: {} });
  for (let i = 0; i < 4; i += 1) {
    const d = addDays(T, -i);
    rich = setSleep(rich, d, { hours: i < 2 ? 8 : 5, quality: i < 2 ? 'good' : 'poor' });
    for (const part of ['morning', 'midday', 'afternoon', 'evening', 'night']) {
      rich = setMood(rich, d, part, i < 2 ? 4 : 2);
    }
  }
  const sm2 = sleepMoodTrend(rich, T);
  assert.equal(sm2.pairs, 4);
  assert.equal(sm2.highN, 2);
  assert.equal(sm2.lowN, 2);
  assert.equal(sm2.highAvg, 4);
  assert.equal(sm2.lowAvg, 2);
  assert.equal(sm2.diff, 2);
  assert.ok(sm2.corr > 0.9);

  let w = normalizeHealthTrackers({
    sleep: {}, mood: {}, meals: {},
    water: { target: 2, log: { [addDays(T, -3)]: 2, [addDays(T, -2)]: 3, [addDays(T, -1)]: 2, [T]: 1 } },
  });
  let ws = waterStreaks(w, T);
  assert.equal(ws.current, 3);
  assert.equal(ws.best, 3);
  assert.equal(ws.days7, 3);
  assert.equal(ws.recent.length, 14);
  assert.equal(ws.recent.at(-1).met, false);
  w = setWater(w, T, 2);
  ws = waterStreaks(w, T);
  assert.equal(ws.current, 4);
  assert.equal(ws.best, 4);
  assert.equal(waterStreaks({ water: { target: 2, log: {} } }, T).current, 0);

  const all = healthTrends(t0, T);
  assert.equal(all.sleepMood.pairs, 2);
  assert.equal(all.water.target, 8);
  const html = viewHealthTrackers({ state: makeSeed(T), ui: { trackerTab: 'sleep', trackerDay: T }, todayKey: T });
  assert.ok(html.includes('Health trends'));
  assert.ok(html.includes('Sleep vs mood'));
  assert.ok(html.includes('Water streaks'));
  assert.ok(html.includes('current streak'));
});

test('ownership labels: owner views filter sidebar pages and show in topbar', () => {
  const seed = makeSeed(T);
  assert.equal(ownerLabelFor({}, 'today'), 'Me');
  const owners = { today: 'Maya', notes: 'Maya', tasks: 'Shared' };
  assert.equal(ownerLabelFor(owners, 'today'), 'Maya');
  assert.equal(ownerLabelFor(owners, 'calendar'), 'Me');
  const labels = ownerLabelList(owners);
  assert.equal(labels[0].label, 'Me');
  assert.equal(labels.find((o) => o.label === 'Maya').count, 2);
  assert.equal(labels.find((o) => o.label === 'Shared').count, 1);
  assert.equal(labels.reduce((n, o) => n + o.count, 0), PAGE_REGISTRY.length);
  assert.equal(pageOwnerMatches(owners, 'today', 'Maya'), true);
  assert.equal(pageOwnerMatches(owners, 'tasks', 'Maya'), false);
  assert.equal(pageOwnerMatches(owners, 'tasks', 'Shared'), true);
  assert.equal(pageOwnerMatches(owners, 'tasks', 'all'), true);
  assert.equal(pageOwnerMatches(owners, 'tasks', ''), true);

  const state = { ...seed, pageOwners: { tasks: 'Maya', calendar: 'Maya', notes: 'Shared' } };
  const sidebar = sidebarHtml({ state, ui: { view: 'tasks', navGroup: 'all', ownerView: 'Maya' }, todayKey: T });
  assert.ok(sidebar.includes('href="https://xoxide101.github.io/syncraft/"'));
  assert.ok(sidebar.includes('Open Syncraft app'));
  assert.ok(sidebar.includes('data-owner-view'));
  assert.ok(sidebar.includes('Maya (2)'));
  assert.ok(sidebar.includes('data-nav="tasks"'));
  assert.ok(sidebar.includes('data-nav="calendar"'));
  assert.ok(!sidebar.includes('data-nav="notes"'));
  assert.ok(!sidebar.includes('data-nav="bills"'));
  const allSidebar = sidebarHtml({ state, ui: { view: 'tasks', navGroup: 'all', ownerView: 'all' }, todayKey: T });
  assert.ok(allSidebar.includes('data-nav="bills"'));
  const top = topbarHtml({ state, ui: { view: 'tasks', theme: 'paper' }, todayKey: T });
  assert.ok(top.includes('tb-owner'));
  assert.ok(top.includes('Maya'));
  assert.ok(top.includes('tb-if-toggle'));
  assert.ok(top.includes('data-act="view-format-toggle"'));
  const ownHtml = viewOwnership({ state, ui: { ownerView: 'Maya' }, todayKey: T });
  assert.ok(ownHtml.includes('data-owner-view'));
  assert.ok(ownHtml.includes('value="Maya" selected'));
  assert.ok(ownHtml.includes('Owner views in the sidebar'));
});

test('records bulk actions: selection, bulk done and delete across record homes', () => {
  const seed = makeSeed(T);
  const all = stateRecords(seed, T);
  assert.equal(bulkDoneEligible(all.find((r) => r.type === 'task')), true);
  assert.equal(bulkDoneEligible(all.find((r) => r.type === 'note')), false);
  assert.equal(bulkDoneEligible(all.find((r) => r.type === 'tracker')), false);
  assert.deepEqual(normalizeRecordSelection(['task:t1', 'task:t1', 'bad', 'note:n1'], all), ['task:t1', 'note:n1']);

  const state = makeSeed(T);
  const task = findRecord(stateRecords(state, T), 'task', 't1');
  const note = findRecord(stateRecords(state, T), 'note', 'n3');
  assert.equal(bulkSetRecordsDone(state, [task, note], true), 1);
  assert.equal(findRecord(stateRecords(state, T), 'task', 't1').done, true);
  assert.equal(findRecord(stateRecords(state, T), 'note', 'n3').done, false);
  assert.equal(bulkSetRecordsDone(state, [task], true), 0);
  assert.equal(bulkSetRecordsDone(state, [task], false), 1);

  const delState = makeSeed(T);
  const before = stateRecords(delState, T);
  for (const type of ['task', 'note', 'event', 'needed', 'card', 'video', 'module', 'goal', 'deadline', 'book', 'bucket', 'bill', 'grocery', 'project', 'meeting', 'habit', 'subject', 'libcard', 'gym']) {
    const rec = before.find((r) => r.type === type);
    assert.ok(rec, `seed has ${type}`);
    assert.equal(deleteRecord(delState, rec.type, rec.id), true, `delete ${type}`);
    assert.equal(Boolean(findRecord(stateRecords(delState, T), rec.type, rec.id)), false, `${type} removed`);
  }
  const tracker = before.find((r) => r.type === 'tracker');
  assert.ok(tracker);
  assert.equal(deleteRecord(delState, 'tracker', tracker.id), true);
  assert.equal(Boolean(findRecord(stateRecords(delState, T), 'tracker', tracker.id)), false);
  const linkedState = makeSeed(T);
  assert.equal(deleteRecord(linkedState, 'task', 't1'), true);
  assert.equal(linkedState.ideas.find((i) => i.id === 'id1').taskId, null);
  const batch = makeSeed(T);
  const targets = stateRecords(batch, T).filter((r) => r.type === 'grocery').slice(0, 2);
  assert.equal(bulkDeleteRecords(batch, targets), targets.length);
  assert.equal(deleteRecord(batch, 'task', 'missing'), false);

  const ui = { recordType: 'all', recordStatus: 'all', recordQuery: '', recordSelected: ['task:t1', 'note:n3'] };
  const html = viewRecords({ state: seed, ui, todayKey: T });
  assert.ok(html.includes('records-bulk'));
  assert.ok(html.includes('2 selected'));
  assert.ok(html.includes('data-record-select'));
  assert.ok(html.includes('data-records-select-all'));
  assert.ok(html.includes('data-act="records-bulk-done"'));
  assert.ok(html.includes('data-act="records-bulk-open"'));
  assert.ok(html.includes('data-act="records-bulk-delete"'));
  assert.ok(html.includes('data-act="records-clear-selection"'));
  const listHtml = recordListHtml({ state: seed, ui: { ...ui, recordSelected: ['task:t1'] }, todayKey: T });
  assert.ok(listHtml.includes('1 selected'));
  assert.ok(listHtml.includes('record-row selected'));
  assert.deepEqual(recordsFilter({ recordType: 'task', recordStatus: 'open', recordQuery: ' lab ' }), { type: 'task', status: 'open', query: ' lab ' });
});

test('named Needed views: active view scopes print and share output', () => {
  const seed = makeSeed(T);
  const view = neededForView(seed.needed, { kind: 'buy', cats: ['groceries', 'papergoods'] });
  assert.deepEqual(view.categories.map((c) => c.id), ['groceries', 'papergoods']);
  assert.ok(view.categories.every((c) => c.items.every((i) => i.kind === 'buy')));
  const getOnly = neededForView(seed.needed, { kind: 'get', cats: ['groceries', 'toiletries', 'papergoods'] });
  assert.deepEqual(getOnly.categories.map((c) => c.id), ['toiletries']);
  assert.deepEqual(getOnly.categories[0].items.map((i) => i.text), ['Shampoo']);
  const print = neededPrintHtml(view, { title: 'Needed list · Shopping', subtitle: 'Shopping view · Buy items · 2 groups' });
  assert.ok(print.includes('<title>Needed list · Shopping</title>'));
  assert.ok(print.includes('Shopping view · Buy items · 2 groups'));
  assert.ok(print.includes('Groceries'));
  assert.ok(print.includes('Paper goods'));
  assert.ok(print.includes('Toilet paper'));
  assert.ok(!print.includes('Toiletries'));
  assert.ok(!print.includes('Computers'));
  assert.ok(!print.includes('Gym towel'));
  const text = neededText(view, { title: 'Needed list · Shopping', subtitle: 'Shopping view · Buy items · 2 groups' });
  assert.ok(text.startsWith('NEEDED LIST · SHOPPING'));
  assert.ok(text.includes('Shopping view · Buy items · 2 groups'));
  assert.ok(text.includes('Printer paper'));
  assert.ok(!text.includes('Shampoo'));
  const empty = neededForView(seed.needed, { kind: 'ask', cats: ['computers'] });
  assert.equal(empty.categories.length, 0);
  assert.ok(neededPrintHtml(empty, { title: 'Needed list · Errands' }).includes('No items in this view.'));
});
/* ------------------------------------------------ follow-up feature batch 6 */

test('health trends: weekly sleep debt, mood by weekday, 30-day hydration and meals', () => {
  const seed = makeSeed(T);
  const ht = seed.healthTrackers;
  const debt = sleepDebt(ht, T);
  assert.equal(debt.days, 7);
  assert.equal(debt.logged, 4);
  assert.equal(debt.shortNights, 3);
  assert.equal(debt.debt, 4.1);
  assert.equal(debt.avg, 7);
  assert.equal(debt.need, 8);

  assert.equal(parseKey(T).getDay(), 2); // Tuesday
  const mood = moodByWeekday(ht, T);
  assert.equal(mood.weekdays.length, 7);
  assert.equal(mood.logged, 2);
  assert.deepEqual(mood.weekdays.map((d) => d.label), ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);
  assert.equal(mood.weekdays[0].days, 1);
  assert.equal(mood.weekdays[0].avg, 3.6);
  assert.equal(mood.weekdays[1].days, 1);
  assert.equal(mood.weekdays[1].avg, 4);
  assert.equal(mood.weekdays[2].days, 0);
  assert.equal(mood.weekdays[2].avg, 0);
  assert.equal(mood.best.label, 'Tue');
  assert.equal(mood.low.label, 'Mon');

  const water = hydrationTrend(ht, T);
  assert.equal(water.days, 30);
  assert.equal(water.logged, 4);
  assert.equal(water.met, 2);
  assert.equal(water.total, 28);
  assert.equal(water.avg, 7);
  assert.equal(water.target, 8);
  const meals = mealTrend(ht, T);
  assert.equal(meals.days, 30);
  assert.equal(meals.logged, 2);
  assert.equal(meals.full, 1);
  assert.equal(meals.total, 6);
  assert.equal(meals.avg, 3);
  assert.equal(meals.fullPct, 3);

  const trends = healthTrends(ht, T);
  assert.equal(trends.sleepDebt.debt, debt.debt);
  assert.equal(trends.moodWeekday.weekdays.length, 7);
  assert.equal(trends.hydration30.met, water.met);
  assert.equal(trends.meal30.logged, meals.logged);
  const html = viewHealthTrackers({ state: seed, ui: { view: 'health', healthTab: 'trends' }, todayKey: T });
  assert.ok(html.includes('Weekly sleep debt'));
  assert.ok(html.includes('Mood by weekday'));
  assert.ok(html.includes('30-day hydration'));
  assert.ok(html.includes('30-day meals'));
});

test('needed bulk add and compact checklist print layouts', () => {
  assert.deepEqual(NEEDED_PRINT_LAYOUTS, ['full', 'compact', 'checklist']);
  assert.equal(NEEDED_PRINT_LAYOUT_LABELS.checklist, 'Checklist');
  assert.equal(normalizeNeededPrintLayout('compact'), 'compact');
  assert.equal(normalizeNeededPrintLayout('nonsense'), 'full');
  assert.equal(normalizeNeededPrintLayout(null), 'full');

  const parsed = parseNeededBulk('Milk\nbuy: Eggs\n- get: Shampoo\n\n# note\nlook into: Laptop stand', 'do');
  assert.deepEqual(parsed, [
    { text: 'Milk', kind: 'do' },
    { text: 'Eggs', kind: 'buy' },
    { text: 'Shampoo', kind: 'get' },
    { text: 'Laptop stand', kind: 'lookinto' },
  ]);

  const seed = makeSeed(T);
  const fresh = normalizeNeeded(seed.needed);
  const res = bulkAddNeededItems(seed.needed, 'groceries', 'Milk\nbuy: Bread\nget: Tea', 'buy');
  assert.equal(res.added, 3);
  const cat = res.needed.categories.find((c) => c.id === 'groceries');
  assert.ok(cat.items.some((i) => i.text === 'Milk' && i.kind === 'buy'));
  assert.ok(cat.items.some((i) => i.text === 'Bread' && i.kind === 'buy'));
  assert.ok(cat.items.some((i) => i.text === 'Tea' && i.kind === 'get'));
  assert.equal(fresh.categories.find((c) => c.id === 'groceries').items.length,
    seed.needed.categories.find((c) => c.id === 'groceries').items.length);
  const empty = bulkAddNeededItems(seed.needed, 'groceries', '  \n# none', 'buy');
  assert.equal(empty.added, 0);

  const view = neededForView(res.needed, ['groceries'], 'all');
  const full = neededPrintHtml(view, { title: 'Needed', layout: 'full' });
  const compact = neededPrintHtml(view, { title: 'Needed', layout: 'compact' });
  const checklist = neededPrintHtml(view, { title: 'Needed', layout: 'checklist' });
  assert.ok(compact.includes('layout-compact'));
  assert.ok(compact.includes('column-count:2'));
  assert.ok(!compact.includes('layout-checklist'));
  assert.ok(checklist.includes('layout-checklist'));
  assert.ok(checklist.includes('.item-main em{display:none}'));
  assert.ok(checklist.includes('class="box"'));
  assert.ok(!full.includes('layout-compact'));
  assert.ok(full.includes('class="box"'));
});

test('records saved filters, shift-range selection and undo helpers', () => {
  const mem = new Map();
  const storage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)) };
  assert.deepEqual(loadRecordFilters(storage), { views: [], activeId: '' });
  const bad = normalizeRecordFilters({ views: [{ id: 'x', name: 'Bad', type: 'nope', status: 'weird', query: ' a ' }, null, { name: '' }], activeId: 'x' });
  assert.equal(bad.views.length, 1);
  assert.equal(bad.views[0].type, 'all');
  assert.equal(bad.views[0].status, 'all');
  assert.equal(bad.views[0].query, 'a');
  assert.equal(bad.views[0].id, 'x');

  let list = [];
  list = upsertRecordFilter(list, { name: 'Open tasks', type: 'task', status: 'open', query: 'lab' });
  assert.equal(list.length, 1);
  const firstId = list[0].id;
  list = upsertRecordFilter(list, { name: 'open tasks', type: 'note', status: 'done', query: '' });
  assert.equal(list.length, 1);
  assert.equal(list[0].id, firstId);
  assert.equal(list[0].type, 'note');
  for (let i = 0; i < RECORD_FILTER_LIMIT + 3; i += 1) list = upsertRecordFilter(list, { name: `F${i}`, type: 'all', status: 'all', query: '' });
  assert.equal(list.length, RECORD_FILTER_LIMIT);
  const saved = saveRecordFilters({ views: list, activeId: list[1].id }, storage);
  assert.equal(saved.activeId, list[1].id);
  assert.ok(mem.get(RECORD_FILTERS_KEY).includes(list[1].name));
  const loaded = loadRecordFilters(storage);
  assert.equal(loaded.views.length, RECORD_FILTER_LIMIT);
  assert.equal(loaded.activeId, list[1].id);
  const removed = removeRecordFilter(list, list[1].id);
  assert.equal(removed.length, RECORD_FILTER_LIMIT - 1);
  assert.ok(!removed.some((v) => v.id === list[1].id));
  mem.set(RECORD_FILTERS_KEY, '{broken');
  assert.deepEqual(loadRecordFilters(storage), { views: [], activeId: '' });
  assert.deepEqual(loadRecordFilters({ getItem() { throw new Error('blocked'); } }), { views: [], activeId: '' });

  const seed = makeSeed(T);
  const records = stateRecords(seed, T);
  assert.ok(records.length > 8);
  const keys = records.map((r) => r.key);
  assert.deepEqual(recordRangeKeys(records, keys[2], keys[5]), keys.slice(2, 6));
  assert.deepEqual(recordRangeKeys(records, keys[5], keys[2]), keys.slice(2, 6));
  assert.deepEqual(recordRangeKeys(records, keys[3], keys[3]), [keys[3]]);
  assert.deepEqual(recordRangeKeys(records, 'missing', keys[4]), [keys[4]]);
  assert.deepEqual(recordRangeKeys(records, 'missing', 'nope'), []);

  const ui = { view: 'records', recordType: 'all', recordStatus: 'all', recordQuery: '', recordFilters: saved.views, recordFilter: saved.activeId, recordUndo: { count: 2, snapshot: {} }, recordSelected: [] };
  const html = viewRecords({ state: seed, ui, todayKey: T });
  assert.ok(html.includes('Saved filters'));
  assert.ok(html.includes('data-act="records-filter-open"'));
  assert.ok(html.includes('records-undo'));
  assert.ok(html.includes('data-act="records-undo-delete"'));
  assert.ok(html.includes('Shift-click to select a range'));
  assert.ok(html.includes('Records helper'));
  assert.ok(html.includes('data-form="records-helper"'));
});

test('permissions: owner labels give edit rights, guest view is read-only and private pages stay hidden', () => {
  const seed = makeSeed(T);
  const state = { ...seed, pageOwners: { tasks: 'Jonas Weber', notes: 'Me', habits: 'Me' }, pageAccess: { habits: 'private' } };
  assert.equal(youLabels(state).has('Me'), true);
  assert.equal(youLabels(state).has('Maya Chen'), true);
  assert.equal(youLabels(state).has('Maya'), true);
  assert.deepEqual(actorChoices(state), ['Me', 'Jonas Weber', 'guest']);
  assert.equal(actorLabel(GUEST), 'Guest (read-only)');
  assert.equal(actorLabel(SELF), 'Me (owner)');

  const mine = { view: 'notes', actor: 'Me', guestView: false };
  assert.equal(canEditPage(state, mine, 'notes'), true);
  assert.equal(canEditPage(state, mine, 'tasks'), false);
  assert.equal(pageAccessInfo(state, mine, 'tasks').reason, 'owner');
  assert.ok(readOnlyMessage(state, mine, 'tasks').includes('owned by Jonas Weber'));
  const asJonas = { view: 'tasks', actor: 'Jonas Weber', guestView: false };
  assert.equal(currentActor(asJonas), 'Jonas Weber');
  assert.equal(canEditPage(state, asJonas, 'tasks'), true);
  assert.equal(canEditPage(state, asJonas, 'notes'), false);

  const guest = { view: 'notes', guestView: true, actor: 'guest' };
  assert.equal(isGuest(guest), true);
  assert.equal(canEditPage(state, guest, 'notes'), false);
  assert.equal(canViewPage(state, guest, 'notes'), true);
  assert.equal(canViewPage(state, guest, 'habits'), false);
  assert.equal(pageGuestAccess(state, 'habits'), 'private');
  assert.equal(pageGuestAccess(state, 'notes'), 'view');
  assert.equal(pageAccessInfo(state, guest, 'notes').reason, 'guest');
  assert.deepEqual(GUEST_ACCESS, ['view', 'private']);
  assert.equal(GUEST_ACCESS_LABELS.private, 'Owner only');
  assert.equal(isReadOnlyAllowedAct('records-filter-open'), true);
  assert.equal(isReadOnlyAllowedAct('record-delete'), false);
  assert.equal(isReadOnlyAllowedAct('guest-exit'), true);
  assert.equal(isReadOnlyAllowedAct('gym-print'), true);
  assert.equal(isReadOnlyAllowedAct('journal-print'), true);

  let access = normalizePageAccess({ notes: 'private', habits: 'nonsense', bogus: 'private', tasks: 'view' });
  assert.deepEqual(access, { notes: 'private' });
  access = setPageAccess(access, 'habits', 'private');
  assert.equal(access.habits, 'private');
  access = setPageAccess(access, 'tasks', 'view');
  assert.equal(access.tasks, undefined);

  const withAccess = { ...state, pageAccess: { habits: 'private' } };
  const sidebarGuest = sidebarHtml({ state: withAccess, ui: { view: 'notes', navGroup: 'all', actor: 'guest', guestView: true }, todayKey: T });
  assert.ok(!sidebarGuest.includes('data-nav="habits"'));
  assert.ok(sidebarGuest.includes('data-nav="notes"'));
  assert.ok(sidebarGuest.includes('data-actor-select'));
  const top = topbarHtml({ state: withAccess, ui: { view: 'notes', theme: 'paper', actor: 'guest', guestView: true }, todayKey: T });
  assert.ok(top.includes('tb-actor-chip'));
  const guestView = renderView({ state: withAccess, ui: { view: 'notes', actor: 'guest', guestView: true, notesFilter: 'all' }, todayKey: T });
  assert.ok(guestView.includes('access-banner'));
  assert.ok(guestView.includes('Read-only guest view'));
  const privateView = renderView({ state: withAccess, ui: { view: 'habits', actor: 'guest', guestView: true }, todayKey: T });
  assert.ok(privateView.includes('private-page'));
  const otherPage = renderView({ state, ui: { view: 'tasks', actor: 'Me', guestView: false }, todayKey: T });
  assert.ok(otherPage.includes('access-banner'));
  const ownPage = renderView({ state, ui: { view: 'notes', actor: 'Me', guestView: false, notesFilter: 'all' }, todayKey: T });
  assert.ok(!ownPage.includes('access-banner'));
});

test('shared rooms: member roles, read-only viewers and guest access', () => {
  const seed = normalizeState(makeSeed(T));
  const room = seed.rooms.find((r) => r.id === 'room-bio');
  assert.equal(room.roles['Maya Chen'], 'owner');
  assert.equal(room.roles['Jonas Weber'], 'editor');
  const mine = { actor: 'Me', guestView: false };
  assert.equal(actorRoomName(seed, mine), 'Maya Chen');
  assert.equal(roomRole(room, seed, mine), 'owner');
  assert.equal(canEditRoom(room, seed, mine), true);
  assert.equal(canManageRoom(room, seed, mine), true);
  const asJonas = { actor: 'Jonas Weber', guestView: false };
  assert.equal(roomRole(room, seed, asJonas), 'editor');
  assert.equal(canEditRoom(room, seed, asJonas), true);
  assert.equal(canManageRoom(room, seed, asJonas), false);
  const privateRoom = seed.rooms.find((r) => !r.isPublic);
  assert.ok(privateRoom);
  assert.equal(roomRole(privateRoom, seed, { actor: 'Nobody Here', guestView: false }), null);
  const guest = { actor: 'guest', guestView: true };
  assert.equal(roomRole(room, seed, guest), 'guest');
  assert.equal(canEditRoom(room, seed, guest), false);
  assert.equal(canManageRoom(room, seed, guest), false);
  assert.equal(roomRoleLabel('guest'), 'Guest · read-only');
  assert.equal(roomRoleLabel('viewer'), 'Viewer');
  assert.deepEqual(ROOM_ROLES, ['owner', 'editor', 'viewer']);
  assert.equal(ROOM_ROLE_LABELS.owner, 'Owner');

  assert.deepEqual(normalizeRooms(null), []);
  const normRooms = normalizeRooms([{ id: 'r1', members: ['A', 'B'], roles: { B: 'viewer' } }]);
  assert.deepEqual(normRooms[0].roles, { A: 'owner', B: 'viewer' });

  let edited = addRoomMember(room, 'Alex Kim', 'editor');
  assert.ok(edited.members.includes('Alex Kim'));
  assert.equal(edited.roles['Alex Kim'], 'editor');
  edited = setRoomMemberRole(edited, 'Alex Kim', 'viewer');
  assert.equal(edited.roles['Alex Kim'], 'viewer');
  assert.equal(canEditRoom(edited, seed, { actor: 'Alex Kim' }), false);
  edited = setRoomMemberRole(edited, 'Maya Chen', 'viewer');
  assert.equal(edited.roles['Maya Chen'], 'owner');
  edited = removeRoomMember(edited, 'Maya Chen');
  assert.ok(!edited.members.includes('Maya Chen'));
  assert.equal(edited.roles['Jonas Weber'], 'owner');
  const unchanged = setRoomMemberRole(room, 'Nobody', 'viewer');
  assert.deepEqual(unchanged.roles, room.roles);

  const ownerUi = { view: 'rooms', roomId: 'room-bio', roomTab: 'chat', actor: 'Me', guestView: false };
  const ownerHtml = viewRooms({ state: seed, ui: ownerUi, todayKey: T });
  assert.ok(ownerHtml.includes('data-form="room-chat"'));
  assert.ok(ownerHtml.includes('role-chip'));
  const viewerState = { ...seed, rooms: seed.rooms.map((r) => (r.id === 'room-bio' ? { ...r, roles: { ...r.roles, 'Maya Chen': 'viewer', 'Jonas Weber': 'owner' } } : r)) };
  const viewerHtml = viewRooms({ state: viewerState, ui: ownerUi, todayKey: T });
  assert.ok(viewerHtml.includes('Read-only room view'));
  assert.ok(!viewerHtml.includes('data-form="room-chat"'));
  assert.ok(!viewerHtml.includes('data-form="room-sticky"'));
  const membersHtml = viewRooms({ state: seed, ui: { ...ownerUi, roomTab: 'members' }, todayKey: T });
  assert.ok(membersHtml.includes('data-room-role'));
  assert.ok(membersHtml.includes('data-form="room-member-add"'));
  assert.ok(membersHtml.includes('room-guest-link'));
  const memberViewer = viewRooms({ state: viewerState, ui: { ...ownerUi, roomTab: 'members' }, todayKey: T });
  assert.ok(!memberViewer.includes('data-form="room-member-add"'));
  assert.ok(!memberViewer.includes('data-room-role'));
  const guestHtml = viewRooms({ state: seed, ui: { ...ownerUi, actor: 'guest', guestView: true }, todayKey: T });
  assert.ok(guestHtml.includes('Read-only room view'));
  assert.ok(guestHtml.includes('Guest · read-only'));
  assert.ok(!guestHtml.includes('data-form="room-chat"'));
  const guestList = viewRooms({ state: seed, ui: { view: 'rooms', actor: 'guest', guestView: true }, todayKey: T });
  assert.ok(guestList.includes('room-bio'));
  assert.ok(!guestList.includes('room-hist'));
});

test('thought cards: complete a linked task and preview linked notes', () => {
  const seed = makeSeed(T);
  assert.deepEqual(notePreview(null), { title: '', snippet: '' });
  assert.deepEqual(notePreview({ title: 'Empty', body: '' }), { title: 'Empty', snippet: '' });
  const long = 'a'.repeat(200);
  const preview = notePreview({ title: 'Long', body: `<h2>${long}</h2>` }, 40);
  assert.equal(preview.snippet.length, 40);
  assert.ok(preview.snippet.endsWith('…'));
  assert.equal(preview.title, 'Long');

  const ctx = { state: seed, ui: {}, todayKey: T, timer: seed.timer };
  const todayHtml = viewToday(ctx);
  assert.ok(todayHtml.includes('data-act="idea-task-done"'));
  assert.ok(todayHtml.includes('Linked task:'));
  const id1Sheet = objectDialogHtml(ctx, 'idea', 'id1');
  assert.ok(id1Sheet.includes('data-act="idea-task-done"'));
  assert.ok(id1Sheet.includes('Complete linked task'));
  const id3Sheet = objectDialogHtml(ctx, 'idea', 'id3');
  assert.ok(id3Sheet.includes('Linked note preview'));
  assert.ok(id3Sheet.includes('Causes of the First World War'));
  assert.ok(id3Sheet.includes('class="idea-note-preview"'));
});

test('account, sync and helper layer behind the shared record model', () => {
  const seed = normalizeState(makeSeed(T));
  assert.equal(validEmail('maya@local.dayplanner'), true);
  assert.equal(validEmail('not-an-email'), false);
  assert.deepEqual(normalizeAccount(null), ACCOUNT_DEFAULT);
  assert.deepEqual(normalizeSync(undefined), { version: 0, lastSyncAt: '', device: 'This browser', fingerprint: '', records: 0, byType: {} });
  assert.equal(seed.account.signedIn, true);
  assert.equal(seed.account.name, 'Maya Chen');
  assert.equal(seed.sync.version, 0);

  const records = stateRecords(seed, T);
  const summary0 = syncSummary(seed, T);
  assert.equal(summary0.signedIn, true);
  assert.equal(summary0.records, records.length);
  assert.equal(summary0.pending, records.length);
  assert.equal(summary0.dirty, true);
  assert.equal(summary0.synced, false);
  assert.equal(recordFingerprint(seed, T), summary0.fingerprint);

  const state = JSON.parse(JSON.stringify(seed));
  const first = syncNow(state, { todayKey: T, at: '2026-12-15T10:00:00.000Z' });
  assert.equal(first.ok, true);
  assert.equal(first.changed, true);
  assert.equal(first.version, 1);
  assert.equal(first.records, records.length);
  const second = syncNow(state, { todayKey: T, at: '2026-12-15T10:05:00.000Z' });
  assert.equal(second.changed, false);
  assert.equal(second.version, 1);
  assert.equal(syncSummary(state, T).synced, true);
  assert.equal(syncSummary(state, T).pending, 0);

  assert.equal(updateRecord(state, records[0].type, records[0].id, { title: 'Changed for sync' }), true);
  const dirty = syncSummary(state, T);
  assert.equal(dirty.dirty, true);
  assert.equal(dirty.pending, 1);
  const third = syncNow(state, { todayKey: T });
  assert.equal(third.changed, true);
  assert.equal(third.version, 2);

  const summary = helperRecordSummary(seed, T);
  assert.equal(summary.total, records.length);
  assert.equal(summary.done + summary.open, summary.total);
  assert.ok(summary.used.length > 0);
  const many = helperReply(seed, T, 'How many records do I have?');
  assert.ok(many.includes(`${records.length} records`));
  assert.ok(many.includes('Top kinds:'));
  const books = helperReply(seed, T, 'how many books do I have?');
  assert.ok(books.includes('book'));
  const tasks = helperReply(seed, T, 'show my tasks');
  assert.ok(tasks.includes('task'));
  const gymHelp = helperReply(seed, T, 'how many gym sessions do I have?');
  assert.ok(gymHelp.includes('gym session'));
  assert.ok(gymHelp.includes('Upper body strength'));
  const sync = helperReply(state, T, 'What is my sync status?');
  assert.ok(sync.includes('Maya Chen'));
  assert.ok(sync.includes('Sync version 2'));
  assert.equal(helperReply(seed, T, 'what is the weather'), null);
  assert.equal(helperReply(seed, T, ''), null);

  const out = signOut(state);
  assert.equal(out.signedIn, false);
  assert.equal(state.account.signedIn, false);
  assert.equal(syncNow(state, { todayKey: T }).ok, false);
  assert.equal(syncSummary(state, T).pending, 0);
  assert.ok(helperReply(state, T, 'sync status').includes('signed out'));
  const badName = signIn(state, { name: '', email: 'a@b.co' });
  assert.equal(badName.ok, false);
  const badEmail = signIn(state, { name: 'Maya', email: 'nope' });
  assert.equal(badEmail.ok, false);
  assert.equal(state.account.signedIn, false);
  const good = signIn(state, { name: 'Maya Chen', email: 'MAYA@Local.Dayplanner', at: '2026-12-15T11:00:00.000Z' });
  assert.equal(good.ok, true);
  assert.equal(state.account.signedIn, true);
  assert.equal(state.account.email, 'maya@local.dayplanner');
  assert.equal(state.account.id, 'acct-maya-chen');

  const ctx = { state: seed, ui: { view: 'ownership', ownerView: 'all' }, todayKey: T };
  const own = viewOwnership(ctx);
  assert.ok(own.includes('Account &amp; sync'));
  assert.ok(own.includes('Access &amp; sharing'));
  assert.ok(own.includes('data-form="account-signin"'));
  assert.ok(own.includes('data-act="account-sync"'));
  assert.ok(own.includes('data-act="account-signout"'));
  assert.ok(own.includes('data-actor-select'));
  assert.ok(own.includes('data-page-access'));
  assert.ok(own.includes('value="Maya Chen"'));
  assert.ok(own.includes('maya@local.dayplanner'));
});

test('store normalizes permissions, rooms, account and sync', () => {
  const seed = makeSeed(T);
  const rawRoom = seed.rooms.find((r) => r.id === 'room-bio');
  assert.equal(rawRoom.roles['Maya Chen'], 'owner');
  assert.equal(rawRoom.roles['Jonas Weber'], 'editor');
  const legacy = { ...seed, account: { signedIn: false } };
  delete legacy.sync;
  delete legacy.pageAccess;
  legacy.rooms = [{ id: 'old-room', name: 'Old', members: ['Maya Chen', 'Jonas Weber'] }];
  const norm = normalizeState(legacy);
  assert.deepEqual(norm.pageAccess, {});
  assert.equal(norm.rooms[0].roles['Maya Chen'], 'owner');
  assert.equal(norm.rooms[0].roles['Jonas Weber'], 'editor');
  assert.equal(norm.account.signedIn, false);
  assert.equal(norm.sync.version, 0);
  const kept = normalizeState({ ...seed, pageAccess: { notes: 'private', habits: 'bad' }, account: { signedIn: true, name: 'Maya Chen', email: 'maya@local.dayplanner' }, sync: { version: 3, records: 5, lastSyncAt: '2026-12-15T10:00:00.000Z' } });
  assert.deepEqual(kept.pageAccess, { notes: 'private' });
  assert.equal(kept.account.signedIn, true);
  assert.equal(kept.sync.version, 3);
  assert.equal(kept.sync.records, 5);
});
test('print ranges: diary week, date range, gym range and PDF tips', () => {
  const seed = makeSeed(T);
  const range = journalRange(addDays(T, -6), T, T);
  assert.equal(range.valid, true);
  assert.equal(range.from, addDays(T, -6));
  assert.equal(range.to, T);
  assert.equal(range.days, 7);
  assert.equal(journalRange('bad', T, T).valid, false);
  const reversed = journalRange(T, addDays(T, -2), T);
  assert.equal(reversed.from, addDays(T, -2));
  assert.equal(reversed.to, T);
  const tooLong = journalRange(addDays(T, -60), T, T);
  assert.equal(tooLong.days, JOURNAL_RANGE_MAX_DAYS);

  const weekHtml = journalPrintRangeHtml(seed, addDays(T, -6), T, { todayKey: T });
  assert.ok(weekHtml.includes('Journal · Week'));
  assert.equal((weekHtml.match(/class="day"/g) || []).length, 7);
  assert.ok(weekHtml.includes('A small win'));
  assert.ok(weekHtml.includes('Steps 7420'));
  assert.ok(weekHtml.includes('Toast and tea'));
  assert.ok(weekHtml.includes('Save as PDF'));
  assert.ok(weekHtml.includes('No notes for this day.'));
  assert.equal(weekHtml.includes('<script'), false);

  const unsafe = JSON.parse(JSON.stringify(seed));
  unsafe.life.journal = [{ id: 'x', date: T, title: '<b>Note</b>', mood: 'good', body: '<script>alert(1)</script>' }];
  const safe = journalPrintRangeHtml(unsafe, T, T, { todayKey: T });
  assert.equal(safe.includes('<script>alert'), false);
  assert.ok(safe.includes('&lt;script&gt;'));

  const dayGym = gymPrintHtml(seed.gym, { todayKey: T, from: T, to: T });
  assert.ok(dayGym.includes('Workouts in range (1)'));
  assert.ok(dayGym.includes('Upper body strength'));
  assert.equal(dayGym.includes('Evening run'), false);
  assert.ok(dayGym.includes('Save as PDF'));
  assert.ok(dayGym.includes('Personal bests'));
  const weekGym = gymPrintHtml(seed.gym, { todayKey: T, from: startOfWeek(T), to: addDays(startOfWeek(T), 6) });
  assert.ok(weekGym.includes('Workouts in range (1)'));
  assert.ok(weekGym.includes('Upper body strength'));
  assert.equal(weekGym.includes('Evening run'), false);
  assert.equal(weekGym.includes('Yoga and stretch'), false);
  assert.ok(gymPrintHtml(seed.gym, { todayKey: T, from: addDays(T, 3), to: T }).includes('Workouts (4)'));

  const page = viewJournal({ state: seed, ui: { journalDay: T }, todayKey: T });
  assert.ok(page.includes('data-form="journal-print-range"'));
  assert.ok(page.includes('data-act="journal-print-week"'));
  assert.ok(page.includes('Print date range'));
  assert.ok(page.includes('Save as PDF'));
});

test('journal templates: gratitude, workout reflection and end-of-day review', () => {
  assert.deepEqual(JOURNAL_TEMPLATE_IDS, ['blank', 'gratitude', 'workout', 'endday']);
  assert.equal(JOURNAL_TEMPLATES.length, 4);
  assert.equal(journalTemplate('missing').id, 'blank');
  assert.equal(journalTemplate('gratitude').label, 'Gratitude');
  assert.ok(journalTemplate('gratitude').body.includes('grateful'));
  assert.equal(journalTemplate('workout').label, 'Workout reflection');
  assert.ok(journalTemplate('workout').body.includes('How it felt'));
  assert.equal(journalTemplate('endday').label, 'End-of-day review');
  assert.ok(journalTemplate('endday').body.includes('One thing I learned'));

  const seed = makeSeed(T);
  const html = viewJournal({ state: seed, ui: { journalDay: T, journalTemplate: 'gratitude' }, todayKey: T });
  assert.ok(html.includes('data-act="journal-template"'));
  assert.ok(html.includes('data-template="gratitude"'));
  assert.ok(html.includes('data-template="workout"'));
  assert.ok(html.includes('data-template="endday"'));
  assert.ok(html.includes('Three things I am grateful for'));
  assert.ok(html.includes('One person who helped me today'));
  assert.ok(html.includes('aria-pressed="true"'));
});

test('journal chart: mood against sleep and water over 14 days', () => {
  const seed = makeSeed(T);
  let trend = journalMoodTrend(seed, T, 14);
  assert.equal(trend.rows.length, 14);
  assert.equal(trend.rows.at(-1).day, T);
  assert.equal(trend.rows.at(-1).mood, 4);
  assert.equal(trend.rows.at(-1).sleep, 8);
  assert.equal(trend.rows.at(-1).water, 5);
  assert.equal(trend.rows.at(-1).target, 8);
  assert.equal(trend.moodDays, 2);
  assert.equal(trend.sleepPairs, 2);
  assert.equal(trend.waterPairs, 2);
  assert.equal(trend.corrSleep, 0);
  assert.equal(trend.corrWater, 0);

  let ht = seed.healthTrackers;
  ht = setMood(ht, addDays(T, -2), 'morning', 2);
  ht = setMood(ht, addDays(T, -3), 'morning', 5);
  trend = journalMoodTrend({ ...seed, healthTrackers: ht }, T, 14);
  assert.equal(trend.sleepPairs, 4);
  assert.equal(trend.waterPairs, 4);
  assert.ok(trend.corrSleep >= -1 && trend.corrSleep <= 1);
  assert.ok(trend.corrWater >= -1 && trend.corrWater <= 1);

  const html = viewJournal({ state: seed, ui: { journalDay: T }, todayKey: T });
  assert.ok(html.includes('Mood vs sleep &amp; water'));
  assert.ok(html.includes('mood-line'));
  assert.ok(html.includes('sleep-line'));
  assert.ok(html.includes('mh-water'));
  assert.ok(html.includes('correlation'));
  assert.ok(html.includes('not proof'));
});

test('gym routines, templates, rest days, personal bests, history and volume', () => {
  const g0 = defaultGym(T);
  assert.equal(g0.templates.length, 3);
  assert.deepEqual(g0.templates.map((x) => x.id), ['tpl1', 'tpl2', 'tpl3']);
  const routine = gymRoutineWeek(g0, T);
  assert.equal(routine.length, 7);
  assert.deepEqual(routine.map((d) => d.label), ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);
  assert.equal(routine[0].pick, 'tpl1');
  assert.equal(routine[1].rest, true);
  assert.equal(routine[1].today, true);
  assert.equal(routine[5].pick, 'tpl3');
  assert.equal(routine[4].pick, 'tpl1');
  assert.equal(routine[4].today, false);

  let g = addGymTemplate(g0, { name: 'Push day B', type: 'strength', minutes: 40, intensity: 'moderate', details: 'Shoulder press 3 × 8 at 12 kg' });
  assert.equal(g.templates.length, 4);
  const added = g.templates.at(-1);
  assert.equal(added.name, 'Push day B');
  g = setGymRoutineDay(g, 'tue', added.id);
  assert.equal(gymRoutineWeek(g, T)[1].pick, added.id);
  g = setGymRoutineDay(g, 'sun', GYM_REST);
  assert.equal(gymRoutineWeek(g, T)[6].rest, true);
  assert.equal(setGymRoutineDay(g, 'mon', 'missing').routine.mon, 'tpl1');
  const removed = deleteGymTemplate(g, 'tpl1');
  assert.equal(removed.templates.length, 3);
  assert.equal(gymRoutineWeek(removed, T)[0].rest, true);
  assert.equal(deleteGymTemplate(g, 'missing'), null);
  assert.equal(GYM_TEMPLATE_LIMIT, 12);
  assert.equal(GYM_WEEKDAY_IDS.length, 7);
  assert.equal(normalizeGym({ templates: g0.templates, routine: { mon: 'tpl2', tue: 'nope' } }).routine.mon, 'tpl2');
  assert.equal(normalizeGym({ templates: g0.templates, routine: { tue: 'nope' } }).routine.tue, undefined);

  const parsed = parseGymExercises('Bench press 3 × 8 at 35 kg\nPull-up 3 × 8\nPlank 3 × 40 s\nSquat 4 x 6 at 100 lb\nRows 3×10 @ 25 kg');
  assert.equal(parsed.length, 4);
  assert.equal(parsed[0].exercise, 'Bench press');
  assert.equal(parsed[0].sets, 3);
  assert.equal(parsed[0].reps, 8);
  assert.equal(parsed[0].weightKg, 35);
  assert.equal(parsed[0].volume, 840);
  assert.equal(parsed[1].weightKg, 0);
  assert.equal(parsed[1].volume, 0);
  assert.equal(parsed[2].weightKg, 45.4);
  assert.equal(parsed[3].weightKg, 25);
  assert.deepEqual(parseGymExercises(''), []);

  const history = gymExerciseHistory(g0);
  assert.equal(history.length, 7);
  assert.ok(history.some((h) => h.exercise === 'Calf raises' && h.best.weightKg === 0));
  const bench = history.find((h) => h.exercise === 'Bench press');
  assert.ok(bench);
  assert.equal(bench.entries.length, 1);
  assert.equal(bench.entries[0].date, T);
  assert.equal(bench.best.weightKg, 35);
  const lunges = history.find((h) => h.exercise === 'Walking lunges');
  assert.ok(lunges);
  assert.equal(lunges.entries[0].sets, 3);
  assert.equal(lunges.entries[0].reps, 12);
  const bests = gymPersonalBests(g0);
  assert.equal(bests.length, 5);
  assert.equal(bests[0].exercise, 'Back squat');
  assert.equal(bests[0].weightKg, 45);
  assert.ok(bests.some((b) => b.exercise === 'Bench press' && b.weightKg === 35));

  const volume = gymVolumeTrend(g0, T, 8);
  assert.equal(volume.rows.length, 8);
  assert.equal(volume.rows.at(-1).weekStart, startOfWeek(T));
  assert.equal(volume.rows.at(-1).sessions, 1);
  assert.equal(volume.rows.at(-1).minutes, 45);
  assert.equal(volume.rows.at(-1).volume, 1830);
  assert.equal(volume.rows.at(-2).sessions, 3);
  assert.equal(volume.rows.at(-2).minutes, 108);
  assert.equal(volume.rows.at(-2).volume, 2040);
  assert.equal(volume.total, 3870);
  assert.equal(volume.maxVolume, 2040);

  const seed = makeSeed(T);
  const html = viewGym({ state: seed, ui: { gymEdit: '' }, todayKey: T });
  assert.ok(html.includes('Volume over time'));
  assert.ok(html.includes('Weekly routine'));
  assert.ok(html.includes('Rest day'));
  assert.ok(html.includes('data-form="gym-routine"'));
  assert.ok(html.includes('Workout templates'));
  assert.ok(html.includes('data-form="gym-template-save"'));
  assert.ok(html.includes('Upper body A'));
  assert.ok(html.includes('Personal bests'));
  assert.ok(html.includes('Back squat'));
  assert.ok(html.includes('Exercise history'));
  assert.ok(html.includes('Bench press'));
  assert.ok(html.includes('data-form="gym-print-range"'));
  assert.ok(html.includes('data-act="gym-print-week"'));
  assert.ok(html.includes('data-act="gym-use-template"'));
  assert.ok(html.includes('data-act="gym-template-del"'));
  const useTpl = viewGym({ state: seed, ui: { gymEdit: '', gymTemplate: 'tpl2' }, todayKey: T });
  assert.ok(useTpl.includes('Using template:'));
  assert.ok(useTpl.includes('Leg day A'));
  assert.ok(useTpl.includes('data-act="gym-clear-template"'));
});

test('health extras: steps, weight, measurements, heart rate, soreness and calories', () => {
  const t0 = defaultHealthTrackers(T);
  const daily = dailyFor(t0, T);
  assert.equal(daily.steps, 7420);
  assert.equal(daily.heartRate, 68);
  assert.equal(daily.calories, 2050);
  assert.equal(daily.weightKg, 68.4);
  assert.equal(daily.waist, 78);
  assert.equal(daily.chest, 94);
  assert.equal(daily.hips, 98);
  assert.equal(daily.arm, 29);
  assert.equal(daily.thigh, 56);
  assert.equal(daily.soreness, 2);
  assert.equal(daily.sorenessArea, 'Shoulders');
  assert.equal(SORENESS_LABELS[3], 'Moderate');
  assert.equal(STEPS_GOAL_DEFAULT, 8000);
  assert.equal(CALORIES_GOAL_DEFAULT, 2200);

  let d = setDaily(t0, T, { steps: 8200, heartRate: 64, calories: 2400, weightKg: 68.2, waist: 77.5, chest: 93.5, hips: 97.5, arm: 28.5, thigh: 55.5, soreness: 3, sorenessArea: '  Legs  ' });
  let got = dailyFor(d, T);
  assert.equal(got.steps, 8200);
  assert.equal(got.heartRate, 64);
  assert.equal(got.calories, 2400);
  assert.equal(got.weightKg, 68.2);
  assert.equal(got.waist, 77.5);
  assert.equal(got.soreness, 3);
  assert.equal(got.sorenessArea, 'Legs');
  d = setDaily(d, T, { steps: 999999, heartRate: 5, weightKg: 5, soreness: 9 });
  got = dailyFor(d, T);
  assert.equal(got.steps, 100000);
  assert.equal(got.heartRate, 30);
  assert.equal(got.weightKg, 0);
  assert.equal(got.soreness, 5);
  d = setDaily(d, T, { steps: '', soreness: 0 });
  got = dailyFor(d, T);
  assert.equal(got.steps, 0);
  assert.equal(got.soreness, 0);
  assert.equal(dailyFor(t0, 'bad').steps, 0);

  const sum = dailySummary(t0, T);
  assert.equal(sum.stepsGoal, 8000);
  assert.equal(sum.caloriesGoal, 2200);
  assert.equal(sum.hrAvg7, 67.3);
  assert.equal(sum.calAvg7, 2140);
  assert.equal(sum.weight, 68.4);
  assert.equal(sum.weightChange, -0.2);
  assert.equal(sum.waist, 78);
  assert.equal(sum.waistChange, 0);
  assert.equal(sum.sorenessAvg7, 2.3);

  const steps = stepsTrend(t0, T, 7);
  assert.equal(steps.rows.length, 7);
  assert.equal(steps.goal, 8000);
  assert.equal(steps.rows.at(-1).steps, 7420);
  assert.equal(steps.goalDays, 2);
  assert.equal(steps.total, 32890);
  assert.equal(steps.avg, 4699);
  const weights = weightTrend(t0, T, 90);
  assert.equal(weights.rows.length, 4);
  assert.equal(weights.first.weightKg, 68.9);
  assert.equal(weights.last.weightKg, 68.4);
  assert.equal(weights.change, -0.5);
  assert.equal(weights.min, 68.4);
  assert.equal(weights.max, 68.9);

  const hsum = healthTrackersSummary(t0, T);
  assert.equal(hsum.steps, 7420);
  assert.equal(hsum.heartRate, 68);
  assert.equal(hsum.calories, 2050);
  assert.equal(hsum.weightKg, 68.4);
  assert.equal(hsum.soreness, 2);
  assert.equal(healthTrends(t0, T).steps7.avg, 4699);
  assert.equal(healthTrends(t0, T).weight90.rows.length, 4);

  const seed = makeSeed(T);
  const activity = viewHealthTrackers({ state: seed, ui: { trackerTab: 'activity', trackerDay: T }, todayKey: T });
  assert.ok(activity.includes('Steps, heart rate and calories'));
  assert.ok(activity.includes('data-ht-daily="steps"'));
  assert.ok(activity.includes('data-ht-daily="heartRate"'));
  assert.ok(activity.includes('data-ht-daily="calories"'));
  assert.ok(activity.includes('Calories today'));
  const body = viewHealthTrackers({ state: seed, ui: { trackerTab: 'body', trackerDay: T }, todayKey: T });
  assert.ok(body.includes('Weight, measurements and soreness'));
  assert.ok(body.includes('data-ht-daily="weightKg"'));
  assert.ok(body.includes('data-ht-daily="waist"'));
  assert.ok(body.includes('data-ht-daily="chest"'));
  assert.ok(body.includes('data-ht-daily="sorenessArea"'));
  assert.ok(body.includes('data-act="ht-soreness-set"'));
  assert.ok(body.includes('Weight history'));

  const dayData = journalDayData(seed, T);
  assert.equal(dayData.daily.steps, 7420);
  assert.equal(dayData.daily.sorenessArea, 'Shoulders');
  const print = journalPrintHtml(seed, T, { todayKey: T });
  assert.ok(print.includes('Steps &amp; body'));
  assert.ok(print.includes('7420 steps'));
  const journalPage = viewJournal({ state: seed, ui: { journalDay: T }, todayKey: T });
  assert.ok(journalPage.includes('Steps &amp; body'));
  assert.ok(journalPage.includes('Steps: 7420 of 8000'));
});

test('reminders for diary and workouts, plus the weekly summary', () => {
  assert.deepEqual(normalizeReminders(null), DEFAULT_REMINDERS);
  const bad = normalizeReminders({ journal: { enabled: false, time: '99:99' }, gym: { enabled: true, time: '07:30', days: [9, 2, 2, 0] } });
  assert.equal(bad.journal.enabled, false);
  assert.equal(bad.journal.time, '20:00');
  assert.equal(bad.gym.time, '07:30');
  assert.deepEqual(bad.gym.days, [2]);
  assert.deepEqual(normalizeReminders({ gym: { days: [] } }).gym.days, DEFAULT_REMINDERS.gym.days);

  let rem = normalizeReminders(DEFAULT_REMINDERS);
  rem = setReminder(rem, 'journal', { enabled: false, time: '21:15' });
  assert.equal(rem.journal.enabled, false);
  assert.equal(rem.journal.time, '21:15');
  rem = setReminder(rem, 'gym', { time: 'bad' });
  assert.equal(rem.gym.time, '18:00');
  rem = setReminder(rem, 'gym', { days: [5] });
  assert.deepEqual(rem.gym.days, [5]);
  rem = toggleReminderDay(rem, 3);
  assert.deepEqual(rem.gym.days, [3, 5]);
  rem = toggleReminderDay(rem, 5);
  assert.deepEqual(rem.gym.days, [3]);
  assert.deepEqual(toggleReminderDay(rem, 99).gym.days, [3]);

  const seed = makeSeed(T);
  // Seed has diary notes on earlier days and a workout today.
  let status = reminderStatus(seed, T, 21 * 60);
  assert.equal(status[0].id, 'journal');
  assert.equal(status[0].due, true);
  assert.equal(status[0].doneToday, false);
  assert.ok(status[0].text.includes('Time to write'));
  assert.equal(status[1].id, 'gym');
  assert.equal(status[1].doneToday, true);
  assert.equal(status[1].due, false);
  assert.equal(status[1].text, 'Workout logged today.');
  assert.equal(dueReminders(seed, T, 21 * 60).length, 1);

  status = reminderStatus(seed, T, 12 * 60);
  assert.equal(status[0].due, false);
  assert.ok(status[0].text.includes('20:00'));

  const emptyState = {
    ...seed,
    life: { ...seed.life, journal: [] },
    gym: { ...seed.gym, sessions: [] },
    reminders: { journal: { enabled: true, time: '20:00' }, gym: { enabled: true, time: '18:00', days: [2] } },
  };
  status = reminderStatus(emptyState, T, 17 * 60);
  assert.equal(status[0].due, false);
  assert.equal(status[1].due, false);
  status = reminderStatus(emptyState, T, 19 * 60);
  assert.equal(status[0].due, false);
  assert.equal(status[1].due, true);
  assert.ok(status[1].text.includes('Time to log a workout'));
  status = reminderStatus(emptyState, T, 20 * 60 + 30);
  assert.equal(status[0].due, true);
  assert.equal(status[1].due, true);
  assert.equal(dueReminders(emptyState, T, 20 * 60 + 30).length, 2);

  const restState = { ...emptyState, reminders: setReminder(emptyState.reminders, 'gym', { days: [1] }) };
  status = reminderStatus(restState, T, 21 * 60);
  assert.equal(status[1].scheduled, false);
  assert.equal(status[1].due, false);
  assert.ok(status[1].text.includes('Rest day'));
  const offState = { ...emptyState, reminders: setReminder(emptyState.reminders, 'journal', { enabled: false }) };
  assert.equal(reminderStatus(offState, T, 22 * 60)[0].due, false);
  assert.equal(reminderStatus(offState, T, 22 * 60)[0].text, 'Diary reminder is off.');

  const week = weeklySummary(seed, T);
  assert.equal(week.weekStart, startOfWeek(T));
  assert.equal(week.weekEnd, addDays(startOfWeek(T), 6));
  assert.equal(week.journalNotes, 1);
  assert.equal(week.journalDays, 1);
  assert.equal(week.gymSessions, 1);
  assert.equal(week.gymMinutes, 45);
  assert.equal(week.gymVolume, 1830);
  assert.equal(week.avgSleep, 6.9);
  assert.equal(week.waterMetDays, 1);
  assert.equal(week.moodAvg, 3.8);
  assert.equal(week.stepsAvg, 8270);
  assert.equal(week.stepsDays, 2);

  const print = weeklySummaryHtml(seed, T);
  assert.ok(print.includes('Weekly summary'));
  assert.ok(print.includes('Diary notes'));
  assert.ok(print.includes('Workouts'));
  assert.ok(print.includes('Average sleep'));
  assert.ok(print.includes('Save as PDF'));
  assert.equal(print.includes('<script'), false);

  const unsafe = JSON.parse(JSON.stringify(seed));
  unsafe.life.journal = [{ id: 'x', date: T, title: '<b>Note</b>', mood: 'good', body: 'ok' }];
  const safe = weeklySummaryHtml(unsafe, T);
  assert.equal(safe.includes('<b>Note</b>'), false);
  assert.ok(safe.includes('&lt;b&gt;Note&lt;/b&gt;'));

  const page = viewJournal({ state: seed, ui: { journalDay: T }, todayKey: T });
  assert.ok(page.includes('Reminders and weekly summary'));
  assert.ok(page.includes('data-form="reminder-save"'));
  assert.ok(page.includes('Remind me to write a diary note'));
  assert.ok(page.includes('Remind me to log a workout'));
  assert.ok(page.includes('data-act="reminder-browser"'));
  assert.ok(page.includes('Weekly summary'));
  assert.ok(page.includes('data-act="weekly-summary-print"'));
  assert.ok(page.includes('Print weekly summary'));
  assert.ok(page.includes('reminder-status'));
  assert.equal(isReadOnlyAllowedAct('journal-print-week'), true);
  assert.equal(isReadOnlyAllowedAct('gym-print-week'), true);
  assert.equal(isReadOnlyAllowedAct('weekly-summary-print'), true);
  assert.equal(isReadOnlyAllowedAct('reminder-browser'), true);
});

function xlsxColRef(c) {
  let s = '';
  let n = c + 1;
  while (n > 0) {
    const m = (n - 1) % 26;
    s = String.fromCharCode(65 + m) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

function makeXlsxBuffer(sheets) {
  const xmlEsc = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const shared = [];
  const sharedIndex = new Map();
  const strIndex = (s) => {
    if (!sharedIndex.has(s)) { sharedIndex.set(s, shared.length); shared.push(s); }
    return sharedIndex.get(s);
  };
  const sheetXml = sheets.map((sheet) => {
    const rowsXml = (sheet.rows || []).map((row, r) => {
      const cells = (row || []).map((value, c) => {
        if (value === '' || value == null) return '';
        const ref = `${xlsxColRef(c)}${r + 1}`;
        if (typeof value === 'boolean') return `<c r="${ref}" t="b"><v>${value ? 1 : 0}</v></c>`;
        if (typeof value === 'number') return `<c r="${ref}"><v>${value}</v></c>`;
        return `<c r="${ref}" t="s"><v>${strIndex(String(value))}</v></c>`;
      }).join('');
      return `<row r="${r + 1}">${cells}</row>`;
    }).join('');
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${rowsXml}</sheetData></worksheet>`;
  });
  const files = [];
  files.push(['xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets.map((s, i) => `<sheet name="${xmlEsc(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`]);
  files.push(['xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((s, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}</Relationships>`]);
  files.push(['xl/sharedStrings.xml', `<?xml version="1.0" encoding="UTF-8"?><sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${shared.map((s) => `<si><t xml:space="preserve">${xmlEsc(s)}</t></si>`).join('')}</sst>`]);
  sheets.forEach((s, i) => files.push([`xl/worksheets/sheet${i + 1}.xml`, sheetXml[i]]));

  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const [name, text] of files) {
    const nameBuf = Buffer.from(name, 'utf8');
    const raw = Buffer.from(text, 'utf8');
    const comp = deflateRawSync(raw);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(8, 8);
    local.writeUInt32LE(comp.length, 18);
    local.writeUInt32LE(raw.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    locals.push(local, nameBuf, comp);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(8, 10);
    central.writeUInt32LE(comp.length, 20);
    central.writeUInt32LE(raw.length, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt32LE(offset, 42);
    centrals.push(central, nameBuf);
    offset += local.length + nameBuf.length + comp.length;
  }
  const centralBuf = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(centralBuf.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, centralBuf, end]);
}

function digitalCalendarFixture() {
  const rows = Array.from({ length: 32 }, () => []);
  const put = (r, c, v) => { rows[r][c] = v; };
  put(0, 1, 'MONTHLY CALENDAR');
  put(3, 5, 'OCTOBER - 2025');
  ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'].forEach((name, i) => put(4, 5 + i * 3, name));
  const dates = (r, labels) => labels.forEach((label, i) => put(r, 5 + i * 3, label));
  dates(5, [
    'Sun Sep 28 2025 00:00:00 GMT+0000 (Coordinated Universal Time)',
    'Mon Sep 29 2025 00:00:00 GMT+0000 (Coordinated Universal Time)',
    'Tue Sep 30 2025 00:00:00 GMT+0000 (Coordinated Universal Time)',
    'Wed Oct 01 2025 00:00:00 GMT+0000 (Coordinated Universal Time)',
    'Thu Oct 02 2025 00:00:00 GMT+0000 (Coordinated Universal Time)',
    'Fri Oct 03 2025 00:00:00 GMT+0000 (Coordinated Universal Time)',
    'Sat Oct 04 2025 00:00:00 GMT+0000 (Coordinated Universal Time)',
  ]);
  put(6, 1, 'SELECT MONTH:'); put(6, 2, 'October');
  put(7, 1, 'ENTER YEAR:'); put(7, 2, '2025');
  put(8, 1, 'START DAY:'); put(8, 2, 'Sunday');
  put(5 + 1, 5, true); put(6, 6, 'Sample task 1'); put(6, 7, 'Sample task 1');
  put(7, 5, true); put(7, 6, 'Sample task 2');
  put(8, 5, false); put(8, 8, false); put(8, 9, 'Open Monday task');
  put(10, 1, 'G O A L S   FOR THE MONTH'); put(10, 2, '[object Object]');
  put(11, 2, 'Sample goal 1'); put(11, 4, false);
  put(15, 1, 'T O - D O s   OF THE MONTH');
  put(16, 2, 'Sample to-do 1'); put(16, 4, false);
  put(20, 1, 'A F F I R M A T I O N');
  put(21, 2, 'Keep going.');
  put(24, 1, 'T H E M E OF THE MONTH');
  put(25, 2, 'Focus and finish');
  dates(26, [
    'Sun Oct 05 2025 00:00:00 GMT+0000 (Coordinated Universal Time)',
    'Mon Oct 06 2025 00:00:00 GMT+0000 (Coordinated Universal Time)',
    'Tue Oct 07 2025 00:00:00 GMT+0000 (Coordinated Universal Time)',
    'Wed Oct 08 2025 00:00:00 GMT+0000 (Coordinated Universal Time)',
    'Thu Oct 09 2025 00:00:00 GMT+0000 (Coordinated Universal Time)',
    'Fri Oct 10 2025 00:00:00 GMT+0000 (Coordinated Universal Time)',
    'Sat Oct 11 2025 00:00:00 GMT+0000 (Coordinated Universal Time)',
  ]);
  put(27, 8, true); put(27, 9, 'Week two task');
  return { name: 'Digital Calendar', rows };
}

function taskTrackerFixture() {
  const rows = Array.from({ length: 14 }, () => []);
  const put = (r, c, v) => { rows[r][c] = v; };
  put(0, 1, 'TASK TRACKER');
  const days = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];
  days.forEach((d, i) => put(2, 1 + i * 8, d));
  for (let r = 3; r <= 8; r += 1) days.forEach((d, i) => put(r, 1 + i * 8, false));
  put(3, 2, 'Plan the week');
  put(9, 1, 'DAILY');
  'M T W T F S S'.split(' ').forEach((l, i) => put(9, 12 + i, l));
  put(9, 20, 'BIWEEKLY'); put(9, 30, 'W1'); put(9, 31, 'W3');
  put(9, 33, 'MONTHLY');
  'J F M A M J J A S O N D'.split(' ').forEach((l, i) => put(9, 45 + i, l));
  put(10, 2, 'Drink water'); put(10, 12, true);
  put(10, 21, 'Team sync'); put(10, 30, true);
  put(10, 34, 'Pay rent'); put(10, 54, true);
  put(11, 1, 'QUARTERLY');
  ['Q1', 'Q2', 'Q3', 'Q4'].forEach((l, i) => put(11, 14 + i, l));
  put(11, 22, 'SEMI-ANNUAL'); put(11, 28, 'H1'); put(11, 29, 'H2');
  put(11, 32, 'ANNUAL');
  ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'].forEach((l, i) => put(11, 40 + i, l));
  put(12, 2, 'Quarterly review'); put(12, 14, true);
  put(12, 23, 'Half-year check'); put(12, 28, true);
  put(12, 33, 'Year review'); put(12, 40, true);
  return { name: 'TaskTracker', rows };
}

test('sheet import: reads xlsx sheets, strings and check cells', async () => {
  const buffer = makeXlsxBuffer([
    { name: 'Calendar', rows: [['MONTHLY CALENDAR', ''], [true, 'Task one'], [false, 'Task two', 2025]] },
    { name: 'Tracker', rows: [['TASK TRACKER']] },
  ]);
  const sheets = await readXlsxSheets(buffer);
  assert.equal(sheets.length, 2);
  assert.equal(sheets[0].name, 'Calendar');
  assert.equal(sheets[1].name, 'Tracker');
  assert.equal(sheets[0].rows[1][0], true);
  assert.equal(sheets[0].rows[1][1], 'Task one');
  assert.equal(sheets[0].rows[2][2], '2025');
  assert.equal(parseDateValue('Sun Sep 28 2025 00:00:00 GMT+0000 (Coordinated Universal Time)'), '2025-09-28');
  assert.equal(parseDateValue('1 October 2025'), '2025-10-01');
  await assert.rejects(() => readXlsxSheets(Buffer.from('not a zip')), /not an Excel/);
});

test('sheet import: Digital Calendar maps month, goals, to-dos, theme and tasks', async () => {
  const buffer = makeXlsxBuffer([digitalCalendarFixture()]);
  const sheets = await readXlsxSheets(buffer);
  const parsed = parseDigitalCalendar(sheets[0]);
  assert.equal(parsed.month, 10);
  assert.equal(parsed.year, 2025);
  assert.deepEqual(parsed.goals, ['Sample goal 1']);
  assert.deepEqual(parsed.todos, [{ text: 'Sample to-do 1', done: false }]);
  assert.equal(parsed.affirmation, 'Keep going.');
  assert.equal(parsed.theme, 'Focus and finish');
  assert.deepEqual(parsed.tasks, [
    { title: 'Sample task 1', due: '2025-09-28', done: true },
    { title: 'Sample task 2', due: '2025-09-28', done: true },
    { title: 'Open Monday task', due: '2025-09-29', done: false },
    { title: 'Week two task', due: '2025-10-06', done: true },
  ]);

  const state = makeSeed('2026-12-19');
  const before = state.tasks.length;
  const res = importSpreadsheet(state, sheets, 'Copy of Digital Calendar_MARCHBORNS.xlsx', '2026-12-19');
  assert.equal(res.kind, 'digital-calendar');
  assert.equal(res.monthKey, '2025-10');
  assert.equal(res.monthLabel, 'October 2025');
  assert.equal(res.goals, 1);
  assert.equal(res.todos, 1);
  assert.equal(res.tasks, 4);
  const month = state.plannerPages.months['2025-10'];
  assert.equal(month.todos.length, 1);
  assert.equal(month.todos[0].text, 'Sample to-do 1');
  assert.ok(month.notes.includes('Theme: Focus and finish'));
  assert.ok(month.notes.includes('Affirmation: Keep going.'));
  assert.ok(month.notes.includes('- Sample goal 1'));
  assert.equal(state.tasks.length, before + 4);
  const task = state.tasks.find((t) => t.title === 'Sample task 1');
  assert.equal(task.due, '2025-09-28');
  assert.equal(task.done, true);
  assert.equal(task.notes, 'Imported from Digital Calendar');

  const again = importSpreadsheet(state, sheets, 'Copy of Digital Calendar_MARCHBORNS.xlsx', '2026-12-19');
  assert.equal(again.todos, 0);
  assert.equal(again.tasks, 0);
  assert.equal(again.notes, 0);
  assert.equal(state.tasks.length, before + 4);
});

test('sheet import: Task Tracker maps weekday, daily, biweekly and period items to tasks', async () => {
  const buffer = makeXlsxBuffer([taskTrackerFixture()]);
  const sheets = await readXlsxSheets(buffer);
  const parsed = parseTaskTracker(sheets[0]);
  assert.deepEqual(parsed.items.map((i) => [i.text, i.freq, i.day, i.done, i.ticks.join(',')]), [
    ['Plan the week', 'Weekly', 'Monday', false, ''],
    ['Drink water', 'Daily', '', false, 'M'],
    ['Team sync', 'Biweekly', '', false, 'W1'],
    ['Pay rent', 'Monthly', '', false, 'O'],
    ['Quarterly review', 'Quarterly', '', false, 'Q1'],
    ['Half-year check', 'Semi-annual', '', false, 'H1'],
    ['Year review', 'Annual', '', false, 'JAN'],
  ]);

  const state = makeSeed('2026-12-19');
  const before = state.tasks.length;
  const res = importSpreadsheet(state, sheets, 'TaskTrackerMondayStart.xlsx', '2026-12-19');
  assert.equal(res.kind, 'task-tracker');
  assert.equal(res.items, 7);
  assert.equal(res.tasks, 7);
  assert.equal(state.tasks.length, before + 7);
  const water = state.tasks.find((t) => t.title === 'Drink water');
  assert.equal(water.notes, 'Imported from Task Tracker · Daily · Ticked: M');
  assert.equal(water.due, '');
  assert.equal(water.stage, 'todo');
  const again = importSpreadsheet(state, sheets, 'TaskTrackerMondayStart.xlsx', '2026-12-19');
  assert.equal(again.tasks, 0);
  assert.equal(state.tasks.length, before + 7);
});

test('sheet import: an unknown sheet is saved as a note with its tables', () => {
  const sheets = [{ name: 'Budget', rows: [['Item', 'Cost'], ['Books', '£20']] }];
  const state = makeSeed('2026-12-19');
  const notes = state.notes.length;
  const res = importSpreadsheet(state, sheets, 'My Sheet.xlsx', '2026-12-19');
  assert.equal(res.kind, 'generic');
  assert.equal(res.notes, 1);
  assert.equal(state.notes.length, notes + 1);
  const note = state.notes[state.notes.length - 1];
  assert.equal(note.title, 'Imported spreadsheet: My Sheet');
  assert.ok(note.body.includes('<td>Book</td>') === false);
  assert.ok(note.body.includes('<td>Books</td>'));
  assert.ok(note.body.includes('<td>£20</td>'));
});

test('notes: Notebook and Map views keep the same selected note', () => {
  const state = makeSeed('2026-12-19');
  const T = '2026-12-19';
  const ui = { view: 'notes', noteId: 'n2', noteTag: '__all', noteQuery: '', noteView: 'notebook' };
  const ctx = { state, ui, todayKey: T, timer: state.timer };

  assert.equal(noteViewMode({}), 'notebook');
  assert.equal(noteViewMode({ noteView: 'map' }), 'map');
  assert.equal(noteViewMode({ noteView: 'other' }), 'notebook');

  // Notebook view: n2 is the selected note in the list.
  const notebook = viewNotes(ctx);
  assert.ok(notebook.includes('data-act="note-view" data-view="map"'));
  assert.ok(notebook.includes(`class="note-item on" data-act="note-select" data-id="n2"`));
  assert.ok(notebook.includes('id="note-list"'));

  // Switch to Map view: same note stays selected and is the one in the strip.
  ui.noteView = 'map';
  const map = viewNotes(ctx);
  const mapHtml = notesMapHtml(ctx);
  assert.ok(map.includes('id="notes-map"'));
  assert.equal(ui.noteId, 'n2');
  assert.equal((mapHtml.match(/note-map-card on/g) || []).length, 1);
  assert.ok(mapHtml.includes(`class="note-map-card on" data-act="note-select" data-id="n2"`));
  assert.ok(mapHtml.includes('aria-label="Integration rules to memorise (selected)"'));
  assert.ok(mapHtml.includes('Selected note'));
  assert.ok(mapHtml.includes('<b>Integration rules to memorise</b>'));
  assert.ok(mapHtml.includes('data-act="note-view" data-view="notebook"'));
  // Every note appears once on the map.
  for (const n of state.notes) assert.ok(mapHtml.includes(`data-id="${n.id}"`), `map has ${n.id}`);
  // The staged thought linked to n3 shows on its card.
  const linked = state.ideas.find((i) => i.noteId);
  if (linked) assert.ok(mapHtml.includes('1 staged thought'));

  // Pick another note on the map, then go back to Notebook: that note is selected.
  ui.noteId = state.notes[state.notes.length - 1].id;
  ui.noteView = 'notebook';
  const back = notesListHtml(ctx);
  assert.ok(back.includes(`class="note-item on" data-act="note-select" data-id="${ui.noteId}"`));
  assert.ok(viewNotes(ctx).includes('id="note-title"'));
});

