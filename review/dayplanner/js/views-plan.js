// Plan views for the day planner mockup: At a glance day planner, Daily page, Weekly page, Calendar, Tasks.

import { icon, ICON_NAMES } from './icons.js?v=20261217zu';
import { stateRecords, recordsOn } from './record-model.js?v=20261217zu';
import { preferredName } from './ownership.js?v=20261217zu';
import {
  esc, clamp, dateKey, addDays, addMonths, formatDayLong, formatDayMonth, formatTime, monthName, relativeDue, greetingFor,
  tasksDueOn, sortTasks, openTasks, nextOpenTasks, minutesOn, minutesBySubject, weekDates, studyStreak,
  bestStreak, dueCards, parseKey, monthGrid, completionRate, startOfWeek,
  monthWeeks, dayHours, blankDayPlan, blankWeekPlan, ideaWhen, noteTitleFromIdea, timeAgo,
} from './logic.js?v=20261217zu';
import { ideaFactsHtml, ideaCarryState, ideaChecklistReadHtml, ideaCalendarDay, taskForIdea, notePreview } from './ideas.js?v=20261217zu';
import {
  librarySummary, libraryStructure, libraryCards, libraryLadder, LIB_LADDER,
  libraryTodoItems, libraryLooseNotes, libraryChecklists,
} from './library.js?v=20261217zu';
import {
  normalizeDashLayout, widgetDef, missingWidgets, availableStacks, widgetSize, DASH_EMAIL_COUNTS, DASH_STACKS, hasTidySnapshot,
} from './dashboard.js?v=20261217zu';
import { normalizeNeeded, neededSummary, neededFlatItems, filterNeededByKind, filterNeededByCategories, neededKindLabel, NEEDED_KINDS, NEEDED_KIND_LABELS, NEEDED_PRINT_LAYOUTS, NEEDED_PRINT_LAYOUT_LABELS, normalizeNeededPrintLayout } from './needed.js?v=20261217zu';
import { PROFILE_IDS, PROFILE_LABELS } from './profiles.js?v=20261217zu';
import { WIDGET_REGISTRY, registryWidget } from './widget-registry.js?v=20261217zu';
import {
  yearlyGoalsFor, yearlyReviewFor, letterFor, daysUntil, booksSummary, bucketSummary, upcomingDates,
  selfcareSummary, cleaningSummary, grocerySummary, billsSummary, GOAL_AREAS, REVIEW_FIELDS, REVIEW_GOALS,
} from './lifestyle.js?v=20261217zu';
import { normalizePlannerPages, customTemplate } from './planner-pages.js?v=20261217zu';
import { sleepSummary, waterSummary, moodSummary, MOOD_LABELS } from './health-trackers.js?v=20261217zu';
import { NOTE_TEMPLATES, sortNotes, noteWordCount } from './note-templates.js?v=20261217zu';
import { journalEntriesFor, journalStreak } from './journal.js?v=20261217zu';
import { normalizeStatLinks, statTileIcon, statTargetLabel, statBuiltin } from './stat-links.js?v=20261217zu';
import {
  taskRow, subjectOf, optionsSubjects, optionsPriority, optionsTaskType, optionsCalCats, pl, cut, trailItem, dayNum, weekdayName,
} from './views-core.js?v=20261217zu';
import {
  CAL_CATS, CAL_LEGEND, eventCategory, calCatColor, calCatLabel, calCatShort, calCatStyle, taskCategory, calendarItems, isSpan, itemsOnDay,
  monthWeekRows, weekBars, rangeLabel, timelineColumns, timelineRange,
} from './calendar.js?v=20261217zu';
import { coverArtHtml, coverById } from './covers.js?v=20261217zu';
import { emailcraftInbox } from './emailcraft.js?v=20261217zu';
import {
  clockAngles, clockTimeParts, formatClockDate, clockWeek, localZoneName,
  CLOCK_STYLES, CLOCK_TIME_FORMATS, CLOCK_DATE_FORMATS, CLOCK_FONTS, CLOCK_STYLE_LABELS, CLOCK_DATE_LABELS, CLOCK_FONT_LABELS,
} from './clocktile.js?v=20261217zu';
import { weatherOutlook, WEATHER_MODES, convertTempF } from './weather.js?v=20261217zu';
import { normalizeCalcState, CALC_KEYS } from './calculator.js?v=20261217zu';
import { tileCard, tileDensity, listTileTemplates, getAssignedTemplate, resolveTileTemplate, getTileTemplateDef, templateJsonError } from './tile-templates.js?v=20261217zu';
import {
  TILE_LANGUAGE_FIELDS, TILE_LANGUAGE_CODE_MAP, TILE_CONTENT_MODE_LABELS, TILE_SIZES, TILE_SIZE_LABELS, TILE_SIZE_SHORT,
  TILE_SIZE_RULES, resolveTileVariant, tileSizeRule,
} from './tile-language.js?v=20261217zu';
import { listRevisions } from './revisions.js?v=20261217zu';
import {
  BUILTIN_TILE_SPECS, BUILDER_SIZES, BUILDER_SIZE_LABELS, BUILDER_BLOCK_TYPES, BUILDER_BLOCK_LABELS, BUILDER_WIDTHS,
  builtinTileSpec, listBuilderTiles, getBuilderTile, defaultBuilderTile, builderDocCard, checklistToLines, linksToLines,
} from './tile-builder.js?v=20261217zu';

function clock(sec) {
  const s = Math.max(0, Math.ceil(Number(sec) || 0));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

const CAPTURE_TILES = [
  ['task', 'Task', 'tasks', 'tone-green', 'Make it a task for today'],
  ['note', 'Note', 'notes', 'tone-yellow', 'Keep it as a note'],
  ['card', 'Flashcard', 'cards', 'tone-violet', 'Learn it with SM-2'],
  ['log', 'Focus log', 'timer', 'tone-blue', 'Log focused minutes'],
];

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const WEEKDAY_FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function padPriorities(list, count) {
  const arr = Array.isArray(list) ? list : [];
  return Array.from({ length: count }, (_, i) => {
    const item = arr[i];
    if (typeof item === 'string') return { text: item, done: false };
    return { text: (item && item.text) || '', done: Boolean(item && item.done) };
  });
}

function dayKeyOf(ui, todayKey) {
  return /^\d{4}-\d{2}-\d{2}$/.test(ui.daySelected || '') ? ui.daySelected : todayKey;
}

/* --------------------------------------- shared hour-scale timeline view */

function timelineHtml(items, days, opts = {}) {
  const mini = Boolean(opts.mini);
  const todayKey = opts.todayKey || '';
  const selected = opts.selected || '';
  const range = timelineRange(items, days);
  const columns = timelineColumns(items, days);
  const hourH = mini ? 24 : 38;
  const bodyH = range.hours * hourH;
  const dayLabel = opts.dayLabel || ((day) => `${weekdayName(day)} ${dayNum(day)}`);
  const conflictDays = columns.filter((col) => col.blocks.some((b) => b.conflict));
  const gutterLabels = Array.from({ length: range.hours + 1 }, (_, i) => {
    const h = range.startHour + i;
    return `<span class="tl-hour" style="top:${i * hourH + 2}px">${String(h).padStart(2, '0')}:00</span>`;
  }).join('');
  const heads = days.map((day) => `<button type="button" class="tl-day-head${day === todayKey ? ' today' : ''}${day === selected ? ' sel' : ''}" data-act="${opts.dayAct || 'cal-day'}" data-key="${day}" aria-label="Select ${esc(formatDayLong(day))}"><b>${esc(dayLabel(day))}</b></button>`).join('');
  const barsHtml = opts.bars && opts.bars.length
    ? `<div class="tl-bars-row"><span class="tl-bars-gutter" aria-hidden="true"></span><div class="tl-bars">${opts.bars.map(({ item, startCol, endCol, clipStart, clipEnd }) => `<button type="button" class="cal-span tl-span${item.done ? ' done' : ''}${clipStart ? ' clip-start' : ''}${clipEnd ? ' clip-end' : ''}" style="grid-column:${startCol + 1} / span ${endCol - startCol + 1};${calCatStyle(item.cat)}" data-act="item-open" data-id="${esc(item.id)}" title="Edit ${esc(item.title)} · ${esc(calCatLabel(item.cat))} · ${esc(rangeLabel(item))}">${esc(cut(item.title, mini ? 14 : 46))}</button>`).join('')}</div></div>`
    : '';
  const allDayCells = columns.map((col) => {
    const untimed = items.filter((it) => !it.time && it.start <= col.day && col.day <= it.end && (opts.includeSpans || !isSpan(it)));
    const maxChips = mini ? 2 : 6;
    const chips = untimed.slice(0, maxChips).map((it) => `<button type="button" class="tl-allday-chip${it.done ? ' done' : ''}" style="${calCatStyle(it.cat)}" data-act="item-open" data-id="${esc(it.id)}" title="Edit ${esc(it.title)} · ${esc(calCatLabel(it.cat))}${isSpan(it) ? ` · ${esc(rangeLabel(it))}` : ''}">${esc(cut(it.title, mini ? 13 : 24))}${isSpan(it) ? ' ↔' : ''}</button>`).join('');
    return `<div class="tl-allday-cell">${chips || (mini ? '' : '<span class="hint">—</span>')}${untimed.length > maxChips ? `<span class="hint">+${untimed.length - maxChips}</span>` : ''}</div>`;
  }).join('');
  const colHtml = columns.map((col) => {
    const lines = Array.from({ length: range.hours }, (_, i) => `<span class="tl-line" style="top:${i * hourH}px"></span>`).join('');
    const slots = !mini && opts.planning
      ? Array.from({ length: range.hours }, (_, i) => {
        const h = range.startHour + i;
        const label = `Add item on ${formatDayLong(col.day)} at ${String(h).padStart(2, '0')}:00`;
        return `<button type="button" class="tl-slot" style="top:${i * hourH}px;height:${hourH}px" data-act="tl-add" data-day="${col.day}" data-hour="${h}" aria-label="${esc(label)}"></button>`;
      }).join('')
      : '';
    const blocks = col.blocks.map((b) => {
      const top = ((b.start - range.startHour * 60) / 60) * hourH;
      const height = Math.max(mini ? 17 : 34, ((b.end - b.start) / 60) * hourH - 2);
      const widthPct = 100 / b.lanes;
      const leftPct = b.lane * widthPct;
      const endLabel = b.item.item && b.item.item.end ? `–${b.item.item.end}` : '';
      const label = `${b.item.title} · ${b.item.time}${endLabel} · ${calCatLabel(b.item.cat)}${b.conflict ? ' · overlaps another item' : ''}`;
      const maxTitle = b.lanes > 1 ? (mini ? 8 : 15) : (mini ? 16 : 28);
      return `<button type="button" class="tl-block${b.item.done ? ' done' : ''}${b.conflict ? ' conflict' : ''}" style="top:${top.toFixed(1)}px;height:${height.toFixed(1)}px;left:calc(${leftPct.toFixed(2)}% + ${b.lane ? 1 : 0}px);width:calc(${widthPct.toFixed(2)}% - ${b.lanes > 1 ? 2 : 0}px);${calCatStyle(b.item.cat)}" data-act="item-open" data-id="${esc(b.item.id)}" data-day="${col.day}" data-start="${b.start}" data-end="${b.end}" title="${esc(label)}" aria-label="${esc(label)}">${b.conflict ? '<i class="tl-flag" aria-hidden="true">!</i>' : ''}<span class="tl-block-title">${esc(cut(b.item.title, maxTitle))}</span>${mini ? '' : `<small>${esc(b.item.time)}${esc(endLabel)}</small><span class="tl-resize" aria-hidden="true"></span>`}</button>`;
    }).join('');
    return `<div class="tl-col" data-day="${col.day}">${lines}${slots}${blocks}</div>`;
  }).join('');
  const conflictNote = conflictDays.length
    ? `<div class="tl-conflicts">${icon('bell', 11)} ${pl(conflictDays.length, 'day')} with overlapping items — shown side by side with a red outline</div>`
    : '';
  return `<div class="tl${mini ? ' tl-mini' : ''}${days.length > 1 ? ' tl-multi' : ''}" style="--tl-cols:${days.length};--tl-hour:${hourH}px;--tl-body:${bodyH}px">
    <div class="tl-scroll"><div class="tl-inner">
      <div class="tl-head"><span class="tl-corner" aria-hidden="true"></span>${heads}</div>
      ${barsHtml}
      <div class="tl-allday-row"><span class="tl-allday-label">All day</span><div class="tl-allday-cells">${allDayCells}</div></div>
      <div class="tl-grid">
        <div class="tl-gutter">${gutterLabels}</div>
        ${colHtml}
      </div>
    </div></div>
    ${conflictNote}
  </div>`;
}

// Compact settings panel shown inside a dashboard tile when its gear is clicked.
export function tileSetupHtml(ctx, widgetId) {
  const layout = normalizeDashLayout(ctx.ui.dashLayout);
  const def = widgetDef(widgetId);
  if (!def) return '';
  const close = `<button type="button" class="tile-setup-close" data-act="tile-setup" data-widget="${widgetId}" aria-label="Close setup" title="Close">×</button>`;
  const zoomBtn = def.custom ? `<button type="button" class="tile-setup-btn" data-act="builder-open" data-id="${esc(widgetId)}" title="Edit this custom tile">Edit tile</button>` : `<button type="button" class="tile-setup-btn" data-act="tile-zoom" data-widget="${widgetId}" title="Open this tile in a large popup">Zoom</button>`;
  const builderBtn = def.custom ? '' : `<button type="button" class="tile-setup-btn" data-act="builder-open" data-id="${esc(widgetId)}" title="Open this tile in the Tile builder">Builder</button>`;
  const tplBtn = `<button type="button" class="tile-setup-btn" data-act="tile-templates-open" title="Create and edit tile templates">Templates</button>`;
  const fitBtn = `<button type="button" class="tile-setup-btn" data-act="dash-fit-height" data-widget="${widgetId}" title="Fit this tile height to its content">Fit height</button>`;
  const resetBtn = `<button type="button" class="tile-setup-btn" data-act="dash-reset-size" data-widget="${widgetId}" title="Reset this tile to its default size">Reset size</button>`;
  const removeBtn = `<button type="button" class="tile-setup-btn danger" data-act="dash-remove" data-widget="${widgetId}" title="Remove this tile from the dashboard">Remove</button>`;
  const foot = `<div class="tile-setup-foot">${zoomBtn}${builderBtn}${tplBtn}${fitBtn}${resetBtn}${removeBtn}</div>`;
  const assigned = getAssignedTemplate(widgetId);
  const ownOpt = def.custom ? `<option value="${esc(widgetId)}"${!assigned ? ' selected' : ''}>This tile (default)</option>` : '';
  const tplOpts = ownOpt + listTileTemplates().map((t) => `<option value="${esc(t.id)}"${t.id === (assigned || widgetId) ? ' selected' : ''}>${esc(t.title)}${t.builtin ? '' : ' · custom'}</option>`).join('');
  const tplRow = `<div class="tile-setup-row"><label>Template <select class="input small tile-setup-select" data-tile-template-select data-widget="${widgetId}" aria-label="Tile template">${tplOpts}</select></label></div>`;
  if (widgetId === 'timeDate') {
    const styleOpts = CLOCK_STYLES.map((s) => `<option value="${s}"${layout.clockStyle === s ? ' selected' : ''}>${esc(CLOCK_STYLE_LABELS[s])}</option>`).join('');
    const timeOpts = CLOCK_TIME_FORMATS.map((f) => `<option value="${f}"${layout.clockTime === f ? ' selected' : ''}>${f === '12h' ? '12 hour' : '24 hour'}</option>`).join('');
    const dateOpts = CLOCK_DATE_FORMATS.map((f) => `<option value="${f}"${layout.clockDate === f ? ' selected' : ''}>${esc(CLOCK_DATE_LABELS[f])}</option>`).join('');
    const fontOpts = CLOCK_FONTS.map((f) => `<option value="${f}"${layout.clockFont === f ? ' selected' : ''}>${esc(CLOCK_FONT_LABELS[f])}</option>`).join('');
    return `<div class="tile-setup-head"><b>Clock setup</b>${close}</div>
      <div class="tile-setup-row">
        <label>Style <select class="input small tile-setup-select" data-clock-style aria-label="Clock style">${styleOpts}</select></label>
        <label>Font <select class="input small tile-setup-select" data-clock-font aria-label="Clock display font">${fontOpts}</select></label>
        <label>Time <select class="input small tile-setup-select" data-clock-time aria-label="Time format">${timeOpts}</select></label>
        <label>Date <select class="input small tile-setup-select" data-clock-date aria-label="Date format">${dateOpts}</select></label>
        <label class="tile-setup-check"><input type="checkbox" data-clock-seconds${layout.clockSeconds ? ' checked' : ''} /> Seconds</label>
      </div>${tplRow}${foot}`;
  }
  if (widgetId === 'weather') {
    const labels = { today: 'Today', todayTomorrow: 'Today + tomorrow', '5day': '5 days', '7day': '7 days', '14day': '14 days' };
    const opts = WEATHER_MODES.map((m) => `<option value="${m}"${layout.weatherMode === m ? ' selected' : ''}>${labels[m]}</option>`).join('');
    const place = layout.weatherPlace;
    const unit = layout.weatherUnit === 'c' ? 'c' : 'f';
    const unitBtn = (u, label) => `<button type="button" class="${unit === u ? 'on' : ''}" data-act="weather-unit" data-unit="${u}" aria-pressed="${unit === u}">${label}</button>`;
    return `<div class="tile-setup-head"><b>Weather</b>${close}</div>
      <div class="tile-setup-row">
        <label>Show <select class="input small tile-setup-select" data-weather-mode aria-label="Weather outlook range">${opts}</select></label>
        <button type="button" class="tile-setup-btn" data-act="weather-refresh"${ctx.ui.weatherBusy ? ' disabled' : ''}>${ctx.ui.weatherBusy ? 'Updating…' : 'Refresh'}</button>
      </div>
      <div class="tile-setup-row">
        <span class="tile-setup-label">Temperature</span>
        <div class="seg mini-cal-modes" role="group" aria-label="Temperature unit">${unitBtn('f', '°F')}${unitBtn('c', '°C')}</div>
      </div>
      <form class="tile-setup-row tile-setup-loc" data-form="weather-place">
        <input class="input small" name="place" value="${esc(place.name)}" placeholder="City or town" aria-label="Weather place" maxlength="80" autocomplete="off" required />
        <button type="submit" class="btn small">Find</button>
        <button type="button" class="tile-setup-btn" data-act="weather-locate" title="Use this device’s location">My location</button>
      </form>${tplRow}${foot}`;
  }
  if (widgetId === 'emails') {
    const count = DASH_EMAIL_COUNTS.includes(Number(layout.emailCount)) ? Number(layout.emailCount) : 10;
    const opts = DASH_EMAIL_COUNTS.map((n) => `<option value="${n}"${n === count ? ' selected' : ''}>${n} emails</option>`).join('');
    return `<div class="tile-setup-head"><b>Email setup</b>${close}</div>
      <div class="tile-setup-row"><label>Show <select class="input small tile-setup-select" data-email-count aria-label="How many emails to show">${opts}</select></label></div>${tplRow}${foot}`;
  }
  if (widgetId === 'calendarMini') {
    const mode = ['month', 'week', 'day'].includes(ctx.ui.dashCalMode) ? ctx.ui.dashCalMode : 'month';
    return `<div class="tile-setup-head"><b>Mini calendar setup</b>${close}</div>
      <div class="tile-setup-row"><div class="seg mini-cal-modes" role="group" aria-label="Mini calendar view">${['month', 'week', 'day'].map((m) => `<button type="button" class="${mode === m ? 'on' : ''}" data-act="dash-cal-mode" data-mode="${m}" aria-pressed="${mode === m}">${m[0].toUpperCase() + m.slice(1)}</button>`).join('')}</div></div>${tplRow}${foot}`;
  }
  return `<div class="tile-setup-head"><b>${esc(def.title)}</b>${close}</div>${tplRow}${foot}`;
}

// Google-style calculator popup. The same state keeps the dashboard tile live.
export function calculatorDialogHtml(ctx) {
  const calc = normalizeCalcState(ctx.ui && ctx.ui.calculator);
  const keysHtml = CALC_KEYS.map((k) => `<button type="button" class="calc-key${k.cls ? ` ${k.cls}` : ''}" data-act="calc-key" data-key="${esc(k.key)}" aria-label="${esc(k.aria || k.label)}">${esc(k.label)}</button>`).join('');
  return `<div class="calc-shell">
    <div class="calc-head">
      <div class="calc-head-title"><span class="calc-kicker">${icon('calculator', 14)} Calculator</span><b>Calculator</b></div>
      <button type="button" class="icon-btn" data-act="calc-close" aria-label="Close calculator" title="Close">${icon('close', 16)}</button>
    </div>
    <div class="calc-screen" aria-live="polite">
      <div class="calc-expr" data-calc-expression>${calc.expression ? esc(calc.expression) : '&nbsp;'}</div>
      <div class="calc-result${calc.error ? ' error' : ''}" data-calc-display>${esc(calc.display)}</div>
    </div>
    <div class="calc-keypad" role="group" aria-label="Calculator keypad">${keysHtml}</div>
    <p class="calc-foot hint">Use the keys or your keyboard. Tap outside or press Esc to close.</p>
  </div>`;
}

function revisionTime(at) {
  if (!at) return '';
  const d = new Date(at);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleString();
}

function revisionsPanelHtml(kind, targetId, prefix, labelId) {
  const list = targetId ? listRevisions(kind, targetId) : [];
  const rows = list.map((rev) => `<div class="rev-row" role="listitem">
      <span class="rev-main"><b>${esc(rev.label)}</b><small>${esc(revisionTime(rev.at))}</small></span>
      <button type="button" class="tile-setup-btn" data-act="${prefix}-use" data-id="${esc(rev.id)}" title="Load this revision into the editor and preview">Use</button>
      <button type="button" class="tile-setup-btn danger" data-act="${prefix}-delete" data-id="${esc(rev.id)}" title="Delete this revision">Delete</button>
    </div>`).join('');
  const save = targetId
    ? `<div class="rev-save"><input class="input small" id="${esc(labelId)}" data-revision-label="${esc(`${kind}:${targetId}`)}" placeholder="Revision name (optional)" maxlength="80" aria-label="Revision name" /><button type="button" class="tile-setup-btn" data-act="${prefix}-save" data-id="${esc(targetId)}">Save revision</button></div>
       <p class="hint">Use loads a revision into the editor and preview. Save the template or tile to keep it.</p>`
    : '<p class="hint">Save this item first, then you can keep revisions of it.</p>';
  return `<div class="rev-panel" role="group" aria-label="Saved revisions">
    <div class="tpl-form-head"><b>Revisions${list.length ? ` (${list.length})` : ''}</b></div>
    ${save}
    <div class="rev-list" role="list">${rows}</div>
  </div>`;
}

// Live preview for the template editor: shell plus content layout and sample data
// at one size. Size conditions choose shortcuts, content and clickable behavior.
export function tileTemplatePreviewCard(editId, draft, density = 'regular') {
  const def = draft && typeof draft === 'object' ? draft : {};
  const wid = editId || 'preview';
  const d = TILE_SIZES.includes(density) ? density : 'regular';
  const variant = resolveTileVariant(def.variants && def.variants[d], null);
  const vars = { ...def, template: editId || undefined, density: d, variant };
  if (!vars.body && variant.showContent) {
    vars.body = '<div class="tb-body"><div class="tb-block tb-note"><p>Widget content stays here. Add a content layout to replace it.</p></div></div>';
  }
  return tileCard(wid, vars);
}

// Four size rows with columns and the Show shortcuts, Show content and Clickable
// toggles. Shared by the template editor and the tile builder.
function sizeConditionsHtml(prefix, variants, baseVariants = null) {
  const rows = TILE_SIZES.map((s) => {
    const v = resolveTileVariant(variants && variants[s], baseVariants && baseVariants[s]);
    const rule = tileSizeRule(s) || TILE_SIZE_RULES[0];
    const act = prefix === 'tpl' ? 'tile-template-variant-reset' : 'builder-variant-reset';
    return `<div class="size-cond-row" data-${prefix}-variant-row="${s}">
      <div class="size-cond-name"><b>${esc(TILE_SIZE_SHORT[s])}</b><small>${esc(rule.columns)}</small></div>
      <label class="size-cond-col">Columns <select class="input small" data-${prefix}-variant="${s}" data-${prefix}-variant-field="columns"><option value="1"${v.columns !== 2 ? ' selected' : ''}>1</option><option value="2"${v.columns === 2 ? ' selected' : ''}>2</option></select></label>
      <label class="tpl-check"><input type="checkbox" data-${prefix}-variant="${s}" data-${prefix}-variant-field="showShortcuts"${v.showShortcuts ? ' checked' : ''} /> Shortcuts</label>
      <label class="tpl-check"><input type="checkbox" data-${prefix}-variant="${s}" data-${prefix}-variant-field="showContent"${v.showContent ? ' checked' : ''} /> Content</label>
      <label class="tpl-check"><input type="checkbox" data-${prefix}-variant="${s}" data-${prefix}-variant-field="clickable"${v.clickable ? ' checked' : ''} /> Clickable</label>
      <button type="button" class="tile-setup-btn size-cond-reset" data-act="${act}" data-size="${s}" title="Reset this size to defaults">Reset</button>
    </div>`;
  }).join('');
  return `<div class="size-cond-list" role="group" aria-label="Size conditions">${rows}</div>`;
}

function tileLanguageHelpHtml(title = 'Fields, variables, script setup and code') {
  const rows = TILE_LANGUAGE_FIELDS.map(([name, label, purpose]) => `<tr><td><code>${esc(name)}</code></td><td>${esc(label)}</td><td>${esc(purpose)}</td></tr>`).join('');
  const codeRows = TILE_LANGUAGE_CODE_MAP.map(([file, purpose]) => `<li><code>${esc(file)}</code> — ${esc(purpose)}</li>`).join('');
  return `<details class="tpl-help">
    <summary>${esc(title)}</summary>
    <div class="tpl-help-body">
      <p class="hint">One tile language is shared by templates and custom tiles. A tile has data (script output plus variable map), content (blocks, layout HTML or a linked template) and a shell (title, icon, header, classes).</p>
      <p class="hint">Size conditions decide what shows at micro, compact, regular and wide. Each size has columns, Show shortcuts, Show content and Clickable toggles. Shortcuts come from the Shortcuts field and links blocks. Clickable opens the tile zoom when the tile is 6 of 24 columns or less.</p>
      <table class="tpl-help-table"><thead><tr><th>Field</th><th>Name</th><th>Use</th></tr></thead><tbody>${rows}</tbody></table>
      <h4>Placeholders</h4>
      <ul class="tpl-help-list">
        <li><code>{{name}}</code> inserts the matching value and escapes HTML.</li>
        <li><code>{{#items}} ... {{/items}}</code> repeats once for each item in a list. Inside the loop use <code>{{label}}</code>, <code>{{value}}</code> or <code>{{.}}</code>.</li>
        <li><code>vars</code> maps a placeholder name to a JSON path, for example <code>{"title":"title","items":"items"}</code>. Leave it empty to use top-level JSON keys.</li>
      </ul>
      <h4>Script output</h4>
      <p class="hint">The script must print one JSON object. The browser mockup stores the command in <code>source</code> but does not run shell or Python. Run the script yourself, then paste the JSON into Sample data or load the file.</p>
      <pre class="tpl-code">bash scripts/tile-data-example.sh &gt; tile-data.json
python3 scripts/tile-data-example.py &gt; tile-data.json</pre>
      <p class="hint">Example layout:</p>
      <pre class="tpl-code">&lt;h3&gt;{{title}}&lt;/h3&gt;
&lt;ul&gt;{{#items}}&lt;li&gt;{{label}}: {{value}}&lt;/li&gt;{{/items}}&lt;/ul&gt;</pre>
      <h4>Code map</h4>
      <ul class="tpl-help-list">${codeRows}</ul>
    </div>
  </details>`;
}

// Tile template manager: create, edit, copy and delete tile templates.
export function tileTemplatesDialogHtml(ctx) {
  const ui = ctx.ui || {};
  const editId = ui.tileTemplateEdit === '__new' ? '' : String(ui.tileTemplateEdit || '');
  const isNew = ui.tileTemplateEdit === '__new' || !editId;
  const savedCurrent = editId ? resolveTileTemplate(editId) : { title: '', icon: 'spark', head: true, tools: 'head' };
  const current = ui.tileTemplateDraft && typeof ui.tileTemplateDraft === 'object'
    ? { title: '', icon: 'spark', head: true, tools: 'head', ...ui.tileTemplateDraft }
    : savedCurrent;
  const size = TILE_SIZES.includes(ui.tileTemplateSize) ? ui.tileTemplateSize : 'regular';
  const templates = listTileTemplates();
  const usedBy = editId ? listBuilderTiles().filter((t) => t.templateId === editId) : [];
  const iconOpts = ICON_NAMES.map((name) => `<option value="${esc(name)}"${(current.icon || 'spark') === name ? ' selected' : ''}>${esc(name)}</option>`).join('');
  const toolsOpts = [['head', 'Header gear'], ['corner', 'Corner gear'], ['none', 'No gear']].map(([value, label]) => `<option value="${value}"${(current.tools || 'head') === value ? ' selected' : ''}>${label}</option>`).join('');
  const varsText = current.vars && typeof current.vars === 'object' ? JSON.stringify(current.vars, null, 2) : '';
  const sampleText = typeof current.sample === 'string' ? current.sample : current.sample ? JSON.stringify(current.sample, null, 2) : '';
  const issue = templateJsonError('vars', current.vars && typeof current.vars === 'object' ? '' : current.vars || '') || templateJsonError('sample', sampleText);
  const listHtml = templates.map((t) => `<div class="tpl-row${t.id === editId ? ' is-on' : ''}" role="listitem">
      <span class="tpl-row-icon" aria-hidden="true">${icon(t.icon || 'info', 14)}</span>
      <span class="tpl-row-main"><b>${esc(t.title)}</b><small>${esc(t.id)} · ${t.builtin ? 'built-in' : 'custom'}${t.overridden ? ' · edited' : ''}</small></span>
      <button type="button" class="tile-setup-btn" data-act="tile-template-edit" data-id="${esc(t.id)}" title="Edit this template">Edit</button>
      <button type="button" class="tile-setup-btn" data-act="tile-template-duplicate" data-id="${esc(t.id)}" title="Make a custom copy">Copy</button>
      ${t.custom ? `<button type="button" class="tile-setup-btn danger" data-act="tile-template-delete" data-id="${esc(t.id)}" title="${t.builtin ? 'Remove this edit and use the built-in template' : 'Delete this custom template'}">${t.builtin ? 'Reset' : 'Delete'}</button>` : ''}
    </div>`).join('');
  return `<div class="tpl-shell">
    <div class="tpl-head">
      <div class="tpl-heading"><span class="tpl-kicker">Dashboard</span><b>Tile templates</b></div>
      <button type="button" class="icon-btn" data-act="tile-template-close" aria-label="Close tile templates" title="Close">${icon('close', 16)}</button>
    </div>
    <p class="hint tpl-intro">Templates control the shell and content layout of a tile. A template can bring in JSON data from a script, map variables, show a live preview, and keep revisions for testing. Pick a template for a tile in its gear setup.</p>
    <div class="tpl-layout">
      <div class="tpl-list" role="list" aria-label="Tile templates">${listHtml}</div>
      <form class="tpl-form" data-form="tile-template">
        <input type="hidden" name="id" value="${esc(editId)}" />
        <div class="tpl-form-head"><b>${isNew ? 'New template' : `Edit ${esc(current.title || editId)}`}</b><button type="button" class="tile-setup-btn" data-act="tile-template-new">New</button></div>
        <div class="tpl-grid">
          <label>Name <input class="input small" name="title" data-tpl-field="title" value="${esc(current.title || '')}" placeholder="Compact tile" maxlength="60" required /></label>
          <label>Icon <select class="input small" name="icon" data-tpl-field="icon">${iconOpts}</select></label>
          <label>Gear <select class="input small" name="tools" data-tpl-field="tools">${toolsOpts}</select></label>
          <label class="tpl-check"><input type="checkbox" name="head" data-tpl-field="head"${current.head !== false ? ' checked' : ''} /> Show title row</label>
          <label>Card class <input class="input small" name="cardClass" data-tpl-field="cardClass" value="${esc(current.cardClass || '')}" placeholder="optional" /></label>
          <label>Head class <input class="input small" name="headClass" data-tpl-field="headClass" value="${esc(current.headClass || '')}" placeholder="optional" /></label>
          <label>Extra classes <input class="input small" name="className" data-tpl-field="className" value="${esc(current.className || '')}" placeholder="optional" /></label>
          <label>Meta <input class="input small" name="meta" data-tpl-field="meta" value="${esc(current.meta || '')}" placeholder="optional" /></label>
          <label class="tpl-wide">Attrs <input class="input small" name="attrs" data-tpl-field="attrs" value="${esc(current.attrs || '')}" placeholder='e.g. id="my-tile"' /></label>
        </div>
        <div class="builder-section-head"><h4>Data and content</h4></div>
        <div class="tpl-grid">
          <label class="tpl-wide">Source script <input class="input small" name="source" data-tpl-field="source" value="${esc(current.source || '')}" placeholder="bash scripts/tile-data-example.sh" maxlength="500" /></label>
          <label class="tpl-wide">Variables (JSON map: placeholder name to JSON path)
            <textarea class="input small" name="vars" data-tpl-field="vars" rows="3" placeholder='{"title":"title","items":"items"}'>${esc(varsText)}</textarea>
          </label>
          <label class="tpl-wide">Sample data (JSON output from the script)
            <textarea class="input small" name="sample" data-tpl-field="sample" rows="4" placeholder='{"title":"Study snapshot","items":[{"label":"Open tasks","value":4}]}'>${esc(sampleText)}</textarea>
          </label>
          <label class="tpl-wide tpl-file">Load sample .json file <input class="input small" type="file" id="tile-template-sample-file" accept=".json,application/json" /></label>
          <label class="tpl-wide">Content layout (HTML with {{variables}} and {{#list}}...{{/list}})
            <textarea class="input small" name="body" data-tpl-field="body" rows="4" placeholder="&lt;h3&gt;{{title}}&lt;/h3&gt;&lt;ul&gt;{{#items}}&lt;li&gt;{{label}}: {{value}}&lt;/li&gt;{{/items}}&lt;/ul&gt;">${esc(current.body || '')}</textarea>
          </label>
          <label class="tpl-wide">Shortcuts (one per line: Label | https://... or Label | act:dash-edit or Label | nav:today)
            <textarea class="input small" name="shortcuts" data-tpl-field="shortcuts" rows="2" placeholder="Today | nav:today&#10;Docs | https://example.com">${esc(current.shortcuts || '')}</textarea>
          </label>
        </div>
        <p class="hint${issue ? ' tpl-error' : ''}" id="tile-template-json-status">${esc(issue || 'JSON fields are checked as you type. The preview uses the sample data.')}</p>
        <div class="builder-section-head"><h4>Size conditions</h4><span class="hint">Rules for micro, compact, regular and wide tiles.</span></div>
        ${sizeConditionsHtml('tpl', current.variants || {}, null)}
        <p class="hint">Shortcuts show clickable buttons. Content shows the tile body. Clickable opens the tile zoom when the tile is small. Reset clears the size to defaults.</p>
        <div class="builder-section-head"><h4>Preview sizes</h4><div class="builder-size-tabs">${TILE_SIZES.map((s) => `<button type="button" class="btn small${size === s ? ' primary' : ''}" data-act="tile-template-size" data-size="${s}" aria-pressed="${size === s}">${esc(TILE_SIZE_SHORT[s])}</button>`).join('')}</div></div>
        <div class="builder-size-studio tpl-size-studio">${TILE_SIZES.map((s) => `<div class="builder-size-card${s === size ? ' is-on' : ''}" data-builder-size-card="${s}">
          <button type="button" class="builder-size-card-head" data-act="tile-template-size" data-size="${s}" aria-pressed="${s === size}"><b>${esc(TILE_SIZE_SHORT[s])}</b><small>${esc(TILE_SIZE_LABELS[s].replace(/^[^(]+/, '').trim())}</small></button>
          <div class="builder-size-preview" data-tpl-preview-size="${s}"${s === size ? ' id="tile-template-preview"' : ''}>${tileTemplatePreviewCard(editId, current, s)}</div>
        </div>`).join('')}</div>
        ${revisionsPanelHtml('template', editId, 'tile-template-revision', 'tile-template-revision-label')}
        ${editId ? `<div class="rev-panel" role="group" aria-label="Custom tiles using this template">
          <div class="tpl-form-head"><b>Used by custom tiles${usedBy.length ? ` (${usedBy.length})` : ''}</b></div>
          ${usedBy.length ? `<div class="rev-list" role="list">${usedBy.map((t) => `<div class="rev-row" role="listitem"><span class="rev-main"><b>${esc(t.title)}</b><small>${esc(t.id)} · ${esc(TILE_CONTENT_MODE_LABELS[t.contentMode] || t.contentMode)}</small></span><button type="button" class="tile-setup-btn" data-act="tile-template-open-tile" data-id="${esc(t.id)}">Open in builder</button></div>`).join('')}</div>` : '<p class="hint">No custom tile uses this template yet. Link it in the Tile builder.</p>'}
        </div>` : ''}
        <div class="tpl-form-foot">
          <button type="button" class="tile-setup-btn danger" data-act="tile-template-reset">Reset all</button>
          <button type="submit" class="btn small primary">Save template</button>
        </div>
        ${tileLanguageHelpHtml()}
      </form>
    </div>
  </div>`;
}

// Tile builder: one editor for built-in definitions, custom tiles, content
// blocks and per-size variants.
export function tileBuilderDialogHtml(ctx, builtinPreviewHtml = '') {
  const ui = ctx.ui || {};
  const editId = String(ui.builderEdit || '');
  const builtin = builtinTileSpec(editId);
  const custom = editId ? getBuilderTile(editId) : null;
  const draft = builtin ? null : (ui.builderDraft || defaultBuilderTile());
  const size = BUILDER_SIZES.includes(ui.builderSize) ? ui.builderSize : 'regular';
  const customs = listBuilderTiles();
  const undoStack = Array.isArray(ui.builderUndo) ? ui.builderUndo : [];
  const undoLast = undoStack.length ? undoStack[undoStack.length - 1].label : '';
  const builtinRows = BUILTIN_TILE_SPECS.map((s) => `<button type="button" class="tpl-row builder-row${editId === s.id ? ' is-on' : ''}" data-act="builder-select" data-id="${esc(s.id)}">
      <span class="tpl-row-icon" aria-hidden="true">${icon(s.icon, 14)}</span>
      <span class="tpl-row-main"><b>${esc(s.title)}</b><small>${esc(s.id)} · ${s.span} cols · min ${s.minW}</small></span>
      <span class="builder-tag">built-in</span>
    </button>`).join('');
  const customRows = customs.length ? customs.map((t) => `<div class="tpl-row builder-row${editId === t.id ? ' is-on' : ''}">
      <button type="button" class="tpl-row-main builder-row-pick" data-act="builder-select" data-id="${esc(t.id)}">
        <span class="tpl-row-icon" aria-hidden="true">${icon(t.icon, 14)}</span>
        <span class="tpl-row-main-text"><b>${esc(t.title)}</b><small>${esc(t.id)} · ${t.blocks.length} blocks · ${t.width} cols</small></span>
      </button>
      <button type="button" class="tile-setup-btn" data-act="builder-duplicate" data-id="${esc(t.id)}" title="Make a copy">Copy</button>
      <button type="button" class="tile-setup-btn danger" data-act="builder-delete" data-id="${esc(t.id)}" title="Delete this tile">Delete</button>
    </div>`).join('') : '<p class="hint builder-empty">No custom tiles yet. Pick a built-in tile to copy its shell, or start a new tile.</p>';

  const iconOpts = ICON_NAMES.map((name) => `<option value="${esc(name)}"${(draft && draft.icon) === name ? ' selected' : ''}>${esc(name)}</option>`).join('');
  const widthOpts = BUILDER_WIDTHS.map((w) => `<option value="${w}"${draft && draft.width === w ? ' selected' : ''}>${w} / 24 columns</option>`).join('');
  const minOpts = BUILDER_WIDTHS.filter((w) => !draft || w <= draft.width).map((w) => `<option value="${w}"${draft && draft.minW === w ? ' selected' : ''}>${w} / 24 columns</option>`).join('');
  const heights = [-8, -4, 0, 2, 4, 6, 8, 12, 16, 24];
  const heightOpts = heights.map((h) => `<option value="${h}"${draft && draft.defaultH === h ? ' selected' : ''}>${h === 0 ? 'Snug to content' : h > 0 ? `+${h} steps longer` : `${Math.abs(h)} steps shorter`}</option>`).join('');
  const toolsOpts = [['head', 'Header gear'], ['corner', 'Corner gear'], ['none', 'No gear']].map(([value, label]) => `<option value="${value}"${draft && draft.tools === value ? ' selected' : ''}>${label}</option>`).join('');
  const templateList = listTileTemplates();
  const linkedTemplate = draft && draft.templateId ? templateList.find((t) => t.id === draft.templateId) || null : null;
  const linkedDef = draft && draft.templateId ? getTileTemplateDef(draft.templateId) : null;
  const templateOpts = `<option value="">No template</option>${templateList.map((t) => `<option value="${esc(t.id)}"${draft && draft.templateId === t.id ? ' selected' : ''}>${esc(t.title)}${t.builtin ? '' : ' · custom'}</option>`).join('')}`;
  const contentModeOpts = ['blocks', 'layout', 'template'].map((m) => `<option value="${m}"${draft && draft.contentMode === m ? ' selected' : ''}${m === 'template' && !(draft && draft.templateId) ? ' disabled' : ''}>${esc(TILE_CONTENT_MODE_LABELS[m])}</option>`).join('');
  const builderVarsText = draft && draft.vars && typeof draft.vars === 'object' ? JSON.stringify(draft.vars, null, 2) : '';
  const builderSampleText = draft && typeof draft.sample === 'string' ? draft.sample : draft && draft.sample ? JSON.stringify(draft.sample, null, 2) : '';
  const builderIssue = draft ? (templateJsonError('vars', draft.vars && typeof draft.vars === 'object' ? '' : draft.vars || '') || templateJsonError('sample', builderSampleText)) : '';

  const blockFields = (b) => {
    const bid = esc(b.id);
    const label = BUILDER_BLOCK_LABELS[b.type] || b.type;
    const heading = `<label class="tpl-wide">Heading <input class="input small" data-builder-block="${bid}" data-builder-block-field="heading" value="${esc(b.heading || '')}" placeholder="optional" maxlength="80" /></label>`;
    if (b.type === 'text' || b.type === 'note') {
      return `${heading}<label class="tpl-wide">Text <textarea class="input small" data-builder-block="${bid}" data-builder-block-field="text" rows="2" maxlength="2000">${esc(b.text || '')}</textarea></label>`;
    }
    if (b.type === 'list') {
      return `${heading}<label class="tpl-wide">Items (one per line) <textarea class="input small" data-builder-block="${bid}" data-builder-block-field="lines" rows="3">${esc((b.lines || []).join('\n'))}</textarea></label>`;
    }
    if (b.type === 'checklist') {
      return `${heading}<label class="tpl-wide">Items (one per line; start with [x] for done) <textarea class="input small" data-builder-block="${bid}" data-builder-block-field="items" rows="4">${esc(checklistToLines(b.items))}</textarea></label>`;
    }
    if (b.type === 'stat') {
      return `<label>Label <input class="input small" data-builder-block="${bid}" data-builder-block-field="label" value="${esc(b.label || '')}" maxlength="60" /></label>
        <label>Value <input class="input small" data-builder-block="${bid}" data-builder-block-field="value" value="${esc(b.value || '')}" maxlength="40" /></label>
        <label class="tpl-wide">Note <input class="input small" data-builder-block="${bid}" data-builder-block-field="note" value="${esc(b.note || '')}" maxlength="120" /></label>`;
    }
    if (b.type === 'progress') {
      return `<label>Label <input class="input small" data-builder-block="${bid}" data-builder-block-field="label" value="${esc(b.label || '')}" maxlength="60" /></label>
        <label>Value <input class="input small" type="number" data-builder-block="${bid}" data-builder-block-field="value" value="${Number(b.value) || 0}" /></label>
        <label>Max <input class="input small" type="number" min="1" data-builder-block="${bid}" data-builder-block-field="max" value="${Number(b.max) || 100}" /></label>
        <label class="tpl-wide">Note <input class="input small" data-builder-block="${bid}" data-builder-block-field="note" value="${esc(b.note || '')}" maxlength="120" /></label>`;
    }
    if (b.type === 'links') {
      return `${heading}<label class="tpl-wide">Links (one per line: Label | https://... or Label | act:dash-edit or Label | nav:today) <textarea class="input small" data-builder-block="${bid}" data-builder-block-field="links" rows="3">${esc(linksToLines(b.links))}</textarea></label>`;
    }
    return '<p class="hint">A thin line between blocks.</p>';
  };

  let bodyHtml = '';
  if (builtin) {
    const variants = BUILDER_SIZES.map((s) => `<li><b>${esc(BUILDER_SIZE_LABELS[s])}</b><span>${s === 'micro' ? 'Tightest layout; short labels and icons' : s === 'compact' ? 'Compact rows and fewer sub-labels' : s === 'regular' ? 'Full tile content' : 'Wide layout with room for side-by-side content'}</span></li>`).join('');
    const options = builtin.options && builtin.options.length ? `<ul class="builder-options">${builtin.options.map((o) => `<li>${esc(o)}</li>`).join('')}</ul>` : '<p class="hint">No extra options. Size and height work like every tile.</p>';
    const builtinSizeTabs = BUILDER_SIZES.map((s) => `<button type="button" class="btn small${size === s ? ' primary' : ''}" data-act="builder-size" data-size="${s}" aria-pressed="${size === s}">${esc(BUILDER_SIZE_LABELS[s].split(' ')[0])}</button>`).join('');
    const previewFallback = tileCard(builtin.id, {
      title: builtin.title, icon: builtin.icon, cardClass: 'builder-spec-card',
      meta: `${builtin.span} cols · min ${builtin.minW}`,
      body: `<div class="tb-body"><div class="tb-block tb-note"><p>Add ${esc(builtin.title)} to a dashboard screen to see its live content here.</p></div></div>`,
    });
    bodyHtml = `<div class="builder-builtin">
      <div class="tpl-form-head"><b>${esc(builtin.title)}</b><span class="builder-tag">built-in tile</span></div>
      <div class="builder-section-head"><h4>Preview size</h4><div class="builder-size-tabs">${builtinSizeTabs}</div></div>
      <div class="builder-preview-wrap"><span class="tile-setup-label">Preview at ${esc(BUILDER_SIZE_LABELS[size].toLowerCase())}</span><div class="builder-preview builder-builtin-preview" id="builder-builtin-preview" data-size="${size}" inert><div class="dash-widget builder-preview-widget" data-density="${size}">${builtinPreviewHtml || previewFallback}</div></div></div>
      <div class="builder-spec-grid">
        <div><small>Tile id</small><b>${esc(builtin.id)}</b></div>
        <div><small>Default width</small><b>${builtin.span} / 24 columns</b></div>
        <div><small>Minimum width</small><b>${builtin.minW} / 24 columns</b></div>
        <div><small>Default height</small><b>Snug to content</b></div>
      </div>
      <h4>Size behavior</h4>
      <ul class="builder-size-list">${variants}</ul>
      <h4>Tile options</h4>
      ${options}
      <div class="builder-builtin-foot">
        <button type="button" class="btn small" data-act="builder-copy" data-id="${esc(builtin.id)}">Copy shell to custom tile</button>
        <span class="hint">The built-in tile keeps its exact current content and behavior. Copy its shell to build a new tile with your own blocks.</span>
      </div>
    </div>`;
  } else {
    const blocks = draft.blocks && draft.blocks.length ? draft.blocks.map((b, index) => {
      const label = esc(BUILDER_BLOCK_LABELS[b.type] || b.type);
      return `<div class="builder-block" data-builder-block-id="${esc(b.id)}">
        <div class="builder-block-head"><span class="builder-block-title"><button type="button" class="builder-block-grip" data-builder-drag="${esc(b.id)}" aria-label="Drag to reorder ${label} block" title="Drag to reorder">${icon('grip', 12)}</button><b>${label}</b></span><div class="builder-block-actions">
          <button type="button" class="tile-setup-btn" data-act="builder-duplicate-block" data-id="${esc(b.id)}" aria-label="Duplicate ${label} block" title="Duplicate block">Copy</button>
          <button type="button" class="tile-setup-btn" data-act="builder-move-block" data-id="${esc(b.id)}" data-dir="-1" aria-label="Move ${label} block up" title="Move block up"${index === 0 ? ' disabled' : ''}>↑</button>
          <button type="button" class="tile-setup-btn" data-act="builder-move-block" data-id="${esc(b.id)}" data-dir="1" aria-label="Move ${label} block down" title="Move block down"${index === draft.blocks.length - 1 ? ' disabled' : ''}>↓</button>
          <button type="button" class="tile-setup-btn danger" data-act="builder-remove-block" data-id="${esc(b.id)}">Remove</button>
        </div></div>
        <div class="tpl-grid">${blockFields(b)}</div>
      </div>`;
    }).join('') : '<p class="hint">No blocks yet. Add text, a list, a checklist, a stat or links below.</p>';
    const variant = draft.variants[size] || { columns: 1, hide: [] };
    const mode = draft.contentMode || 'blocks';
    const hideChecks = draft.blocks.length ? draft.blocks.map((b) => `<label class="tpl-check builder-hide-check"><input type="checkbox" data-builder-variant="${size}" data-builder-hide="${esc(b.id)}"${(variant.hide || []).includes(b.id) ? '' : ' checked'} /> ${esc(b.heading || b.label || BUILDER_BLOCK_LABELS[b.type] || b.type)}</label>`).join('') : '<p class="hint">Add a block to choose what shows at this size.</p>';
    const sizeTabs = BUILDER_SIZES.map((s) => `<button type="button" class="btn small${size === s ? ' primary' : ''}" data-act="builder-size" data-size="${s}">${esc(BUILDER_SIZE_LABELS[s].split(' ')[0])}</button>`).join('');
    const addButtons = BUILDER_BLOCK_TYPES.map((t) => `<button type="button" class="btn small" data-act="builder-add-block" data-type="${t}">${icon('plus', 11)} ${esc(BUILDER_BLOCK_LABELS[t])}</button>`).join('');
    const blocksSection = mode === 'blocks'
      ? `<div class="builder-section-head"><h4>Content blocks</h4><div class="builder-add-row">${addButtons}</div></div>
         <div class="builder-blocks">${blocks}</div>`
      : `<p class="hint builder-content-hint">Content comes from ${mode === 'template' ? `template ${esc(linkedTemplate ? linkedTemplate.title : draft.templateId)}` : 'the content layout'}. Switch Content source to Blocks to edit visual blocks.</p>`;
    const sizeStudio = BUILDER_SIZES.map((s) => {
      const card = builderDocCard(draft, s, { editable: s === size });
      return `<div class="builder-size-card${s === size ? ' is-on' : ''}" data-builder-size-card="${s}">
        <button type="button" class="builder-size-card-head" data-act="builder-size" data-size="${s}" aria-pressed="${s === size}"><b>${esc(BUILDER_SIZE_LABELS[s].split(' ')[0])}</b><small>${esc(BUILDER_SIZE_LABELS[s].replace(/^[^(]+/, '').trim())}</small></button>
        <div class="builder-size-preview" data-builder-preview-size="${s}"${s === size ? ' id="builder-preview-pane"' : ' inert'}>${card}</div>
      </div>`;
    }).join('');
    bodyHtml = `<form class="tpl-form builder-form" data-form="builder-tile">
      <input type="hidden" name="id" value="${esc(draft.id === 'tile-custom' ? '' : draft.id)}" />
      <div class="tpl-form-head"><b>${custom ? `Edit ${esc(draft.title)}` : 'New custom tile'}</b><button type="button" class="tile-setup-btn" data-act="builder-new">New tile</button></div>
      <div class="tpl-grid">
        <label>Name <input class="input small" name="title" data-builder-field="title" value="${esc(draft.title)}" maxlength="60" required /></label>
        <label>Icon <select class="input small" name="icon" data-builder-field="icon">${iconOpts}</select></label>
        <label>Gear <select class="input small" name="tools" data-builder-field="tools">${toolsOpts}</select></label>
        <label>Default width <select class="input small" name="width" data-builder-field="width">${widthOpts}</select></label>
        <label>Min width <select class="input small" name="minW" data-builder-field="minW">${minOpts}</select></label>
        <label>Default height <select class="input small" name="defaultH" data-builder-field="defaultH">${heightOpts}</select></label>
        <label>Card class <input class="input small" name="cardClass" data-builder-field="cardClass" value="${esc(draft.cardClass || '')}" placeholder="optional" maxlength="120" /></label>
        <label>Header meta <input class="input small" name="meta" data-builder-field="meta" value="${esc(draft.meta || '')}" placeholder="optional" maxlength="160" /></label>
        <label class="tpl-check"><input type="checkbox" name="head" data-builder-field="head"${draft.head !== false ? ' checked' : ''} /> Show title row</label>
      </div>
      <div class="builder-section-head"><h4>Template and data</h4></div>
      <div class="tpl-grid">
        <label>Linked template <select class="input small" name="templateId" data-builder-field="templateId">${templateOpts}</select></label>
        <label>Content source <select class="input small" name="contentMode" data-builder-field="contentMode">${contentModeOpts}</select></label>
        <label class="tpl-wide">Source script <input class="input small" name="source" data-builder-field="source" value="${esc(draft.source || '')}" placeholder="bash scripts/tile-data-example.sh" maxlength="500" /></label>
        <label class="tpl-wide">Variables (JSON map) <textarea class="input small" name="vars" data-builder-field="vars" rows="2" placeholder='{"title":"title","items":"items"}'>${esc(builderVarsText)}</textarea></label>
        <label class="tpl-wide">Sample data (JSON) <textarea class="input small" name="sample" data-builder-field="sample" rows="3" placeholder='{"title":"Study snapshot","items":[{"label":"Open tasks","value":4}]}'>${esc(builderSampleText)}</textarea></label>
        <label class="tpl-wide">Content layout (HTML with {{variables}}) <textarea class="input small" name="body" data-builder-field="body" rows="3" placeholder="&lt;h3&gt;{{title}}&lt;/h3&gt;">${esc(draft.body || '')}</textarea></label>
        <label class="tpl-wide">Shortcuts (one per line: Label | https://... or Label | act:... or Label | nav:...)
          <textarea class="input small" name="shortcuts" data-builder-field="shortcuts" rows="2" placeholder="Today | nav:today&#10;Docs | https://example.com">${esc(draft.shortcuts || '')}</textarea>
        </label>
      </div>
      <p class="hint${builderIssue ? ' tpl-error' : ''}" id="builder-json-status">${esc(builderIssue || 'JSON fields are checked as you type. The preview uses the sample data.')}</p>
      ${linkedTemplate ? `<p class="hint builder-template-link">Linked template: <b>${esc(linkedTemplate.title)}</b> <button type="button" class="tile-setup-btn" data-act="builder-open-template" data-id="${esc(linkedTemplate.id)}">Edit template</button></p>` : ''}
      ${blocksSection}
      <div class="builder-section-head"><h4>Size conditions</h4><div class="builder-size-tabs">${sizeTabs}</div></div>
      ${sizeConditionsHtml('builder', draft.variants || {}, linkedDef && linkedDef.variants ? linkedDef.variants : null)}
      <p class="hint">Shortcuts show clickable buttons. Content shows the tile body. Clickable opens the tile zoom when the tile is small. Reset clears the size to template defaults.</p>
      <div class="builder-variant">
        ${mode === 'blocks' ? `<div class="builder-hide-list"><span class="tile-setup-label">Show blocks at ${esc(TILE_SIZE_SHORT[size].toLowerCase())}</span>${hideChecks}</div>` : `<p class="hint">Content comes from ${mode === 'template' ? `template ${esc(linkedTemplate ? linkedTemplate.title : draft.templateId)}` : 'the content layout'}. Size conditions still control shortcuts, content and clickable.</p>`}
      </div>
      <div class="builder-section-head"><h4>Size studio</h4><span class="hint">Click a size header to switch. Edit text directly in the selected preview.</span></div>
      <div class="builder-size-studio">${sizeStudio}</div>
      ${revisionsPanelHtml('tile', custom ? draft.id : '', 'builder-revision', 'builder-revision-label')}
      <div class="tpl-form-foot">
        ${custom ? `<button type="button" class="tile-setup-btn danger" data-act="builder-delete" data-id="${esc(draft.id)}">Delete tile</button>` : ''}
        <button type="submit" class="btn small" name="saveOnly" value="1">Save tile</button>
        <button type="submit" class="btn small primary" name="addToDash" value="1">Save &amp; add to dashboard</button>
      </div>
      ${tileLanguageHelpHtml('Tile language: fields, variables, script setup and code')}
    </form>`;
  }

  return `<div class="tpl-shell builder-shell">
    <div class="tpl-head">
      <div class="tpl-heading"><span class="tpl-kicker">Dashboard</span><b>Tile builder</b></div>
      <button type="button" class="tile-setup-btn" data-act="builder-undo" title="${undoStack.length ? `Undo ${esc(undoLast)}` : 'Nothing to undo'}"${undoStack.length ? '' : ' disabled'}>Undo${undoStack.length ? ` (${undoStack.length})` : ''}</button>
      <button type="button" class="icon-btn" data-act="builder-close" aria-label="Close tile builder" title="Close">${icon('close', 16)}</button>
    </div>
    <p class="hint tpl-intro">Built-in tiles keep their exact content and options. Custom tiles use the same tile language as templates: link a template, use blocks or a content layout, edit text in the size studio, and set size conditions for micro, compact, regular and wide: columns, shortcuts, content and clickable.</p>
    <div class="tpl-layout builder-layout">
      <div class="builder-list" role="list" aria-label="Tile definitions">
        <div class="builder-list-head"><b>Built-in tiles</b><small>${BUILTIN_TILE_SPECS.length} tiles</small></div>
        ${builtinRows}
        <div class="builder-list-head"><b>Custom tiles</b><button type="button" class="tile-setup-btn" data-act="builder-new">${icon('plus', 11)} New tile</button></div>
        ${customRows}
      </div>
      <div class="builder-main">${bodyHtml}</div>
    </div>
  </div>`;
}

/* -------------------------------------------------- at a glance day planner */

export function viewToday(ctx) {
  const { state, ui, todayKey, timer } = ctx;
  const firstName = preferredName(state.profile);
  const week = weekDates(todayKey);
  const calItems = calendarItems(state);
  const todayCalItems = itemsOnDay(calItems, todayKey);
  const planEvents = todayCalItems.filter((it) => it.refType === 'event');
  const planTaskIds = new Set(todayCalItems.filter((it) => it.refType === 'task').map((it) => it.refId));
  const todaysPlan = sortTasks((state.tasks || []).filter((t) => planTaskIds.has(t.id)));
  const doneToday = todaysPlan.filter((t) => t.done).length;
  const open = openTasks(state.tasks);
  const dueByToday = open.filter((t) => t.due && t.due <= todayKey);
  const overdue = dueByToday.filter((t) => t.due < todayKey).length;
  const tomorrow = open.filter((t) => t.due === addDays(todayKey, 1)).length;
  const next = nextOpenTasks(state.tasks, 1)[0] || null;
  const upcoming = nextOpenTasks(state.tasks, 8).filter((t) => t.due && t.due > todayKey).slice(0, 4);

  const focusToday = minutesOn(state.sessions, todayKey);
  const goal = (state.goals || []).find((g) => g.metric === 'minutesToday') || null;
  const goalTarget = goal && Number(goal.target) > 0 ? Number(goal.target) : 120;
  const focusPct = Math.min(100, Math.round((focusToday / goalTarget) * 100));
  const taskPct = todaysPlan.length ? Math.round((doneToday / todaysPlan.length) * 100) : 0;
  const streak = studyStreak(state.sessions, todayKey);
  const best = Math.max(bestStreak(state.sessions), streak);

  const dueDecks = (state.decks || [])
    .map((d) => ({ id: d.id, name: d.name, due: dueCards(d.cards, todayKey).length }))
    .filter((d) => d.due > 0);
  const cardsDueTotal = dueDecks.reduce((n, d) => n + d.due, 0);

  const todayEvents = (state.history || [])
    .filter((h) => dateKey(new Date(h.at)) === todayKey)
    .sort((a, b) => String(b.at).localeCompare(String(a.at)));

  const weekBySubject = minutesBySubject(state.sessions, week);
  const pulse = state.subjects
    .map((s) => ({ id: s.id, name: s.name, color: s.color, mins: weekBySubject.get(s.id) || 0 }))
    .filter((s) => s.mins > 0)
    .sort((a, b) => b.mins - a.mins);
  const pulseMax = Math.max(1, ...pulse.map((s) => s.mins));

  const defaultSubject = (state.subjects[0] && state.subjects[0].id) || '';
  const modeLabel = timer.mode === 'focus' ? 'Focus' : timer.mode === 'short' ? 'Short break' : 'Long break';
  const timerSubject = subjectOf(state, timer.subject);
  const startLabel = timer.running ? 'Pause' : timer.leftSec < timer.totalSec ? 'Resume' : timer.mode === 'focus' ? 'Start focus' : 'Start break';

  const subBits = [`${pl(todaysPlan.length, 'task')} today`];
  if (tomorrow) subBits.push(`${tomorrow} tomorrow`);
  if (overdue) subBits.push(`${overdue} overdue`);
  const cover = coverById(state.profile && state.profile.cover);
  const coverButton = `<button type="button" class="ag-cover-btn" data-nav="covers" title="Change planner cover: ${esc(cover.name)}"><span class="ag-cover-swatch" aria-hidden="true">${coverArtHtml(cover.id)}</span><span class="ag-cover-label">${esc(cover.name)}</span></button>`;

  const libSummary = librarySummary(state.syncraft);
  const libStructure = libraryStructure(state.syncraft);
  const libLadderData = libraryLadder(state.syncraft);
  const libLadderDef = LIB_LADDER.find((item) => item.key === ui.libLadder) || LIB_LADDER[0];
  const libLadderKey = libLadderDef.key;
  const libFilter = ['all', 'todo', 'resting', 'inbox'].includes(ui.libFilter) ? ui.libFilter : 'all';
  const libAll = libraryCards(state.syncraft, 'all', 0);
  const libCounts = {
    all: libAll.length,
    todo: libAll.filter((c) => c.checkOpen > 0).length,
    resting: libAll.filter((c) => Boolean(c.restedAt)).length,
    inbox: libAll.filter((c) => c.isInbox).length,
  };
  const libCards = libraryCards(state.syncraft, libFilter, 24);

  const allIdeas = (Array.isArray(state.ideas) ? state.ideas : [])
    .filter((i) => i && typeof i === 'object')
    .slice()
    .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
  const waitingIdeas = allIdeas.filter((i) => i && !i.noteId);
  const joinedIdeas = allIdeas.filter((i) => i && i.noteId);
  const ideaTaskCount = allIdeas.filter((i) => i && i.taskId).length;
  const ideaView = ui.ideaView === 'joined' ? 'joined' : 'waiting';
  const shownIdeas = ideaView === 'joined' ? joinedIdeas : waitingIdeas;

  const statSplit = (ic, label, main, small, sideTop, sideBottom) => `<div class="ag-stat-label">${icon(ic, 11)} ${esc(label)}</div>
    <div class="ag-stat-body">
      <div class="ag-stat-main">${main}${small ? `<small>${small}</small>` : ''}</div>
      <div class="ag-stat-side"><b>${sideTop}</b><span>${sideBottom}</span></div>
    </div>`;
  const deckTotal = (state.decks || []).length;
  const statText = {
    focus: (label) => statSplit('timer', label, `${focusToday}`, 'm', `${focusPct}%`, `of ${goalTarget}`),
    tasks: (label) => statSplit('tasks', label, `${doneToday}/${todaysPlan.length}`, 'done', `${open.length} open`, overdue ? `${overdue} overdue` : 'none overdue'),
    streak: (label) => statSplit('flame', label, `${streak}`, streak === 1 ? 'day' : 'days', 'Best run', `${best} days`),
    thoughts: (label) => statSplit('spark', label, `${waitingIdeas.length}`, 'waiting', `${joinedIdeas.length} joined`, `${ideaTaskCount} with tasks`),
    cards: (label) => statSplit('book', label, `${libSummary.cards}`, 'cards', `${libSummary.boards} boards`, `${libSummary.groups} groups`),
    todos: (label) => statSplit('check', label, `${libSummary.checksOpen}`, 'open', `${libSummary.checksDone}/${libSummary.checksTotal} done`, `${libSummary.inbox} inbox`),
    flashcards: (label) => statSplit('cards', label, `${cardsDueTotal}`, 'due', dueDecks.length ? `${dueDecks.length} ${dueDecks.length === 1 ? 'deck' : 'decks'}` : 'Caught up', `${deckTotal} total`),
    deadline: (label) => `<div class="ag-stat-label">${icon('flag', 11)} ${esc(label)}</div>
      ${next ? `<div class="ag-stat-next-title" title="${esc(next.title)}">${esc(cut(next.title, 46))}</div>
        <div class="ag-stat-next-side"><span>${esc(subjectOf(state, next.subject).name)}</span><b>${esc(relativeDue(next.due, todayKey))}</b></div>`
        : '<div class="ag-stat-next-title">All clear</div><div class="ag-stat-next-side"><span>No dated tasks</span><b>Free</b></div>'}`,
  };
  const ladderIcons = { workbench: 'glance', boards: 'board', loose: 'spark', groups: 'notes', folders: 'book', binders: 'book', shelves: 'book', resting: 'clock' };
  const ladderNouns = { workbench: 'items', boards: 'boards', loose: 'cards', groups: 'groups', folders: 'folders', binders: 'binders', shelves: 'shelves', resting: 'cards' };
  for (const step of LIB_LADDER) {
    const top = step.rung ? `Rung ${step.rung}` : step.key === 'workbench' ? 'Whole' : 'Set';
    const bottom = step.rung ? 'of 6' : step.key === 'workbench' ? 'library' : 'to rest';
    statText[step.key] = (label) => statSplit(ladderIcons[step.key] || 'book', label, `${libLadderData.counts[step.key] || 0}`, ladderNouns[step.key], top, bottom);
  }
  const statGroup = ui.statGroup === 'boards' ? 'boards' : 'dash';
  const boardTileIds = new Set(LIB_LADDER.map((step) => step.key));
  const isBoardStat = (tile) => boardTileIds.has(tile.id) || String(tile.target || '').startsWith('ladder:');
  const statTiles = normalizeStatLinks(ui.statLinks);
  const shownStatTiles = statTiles.filter((tile) => (statGroup === 'boards' ? isBoardStat(tile) : !isBoardStat(tile)));
  const statEmptyLabel = statGroup === 'boards' ? 'Add or restore board shortcuts' : 'Add or restore dashboard shortcuts';
  const stats = `<div class="ag-stats">${shownStatTiles.length ? shownStatTiles.map((tile) => {
    const builtin = statBuiltin(tile.id);
    const inner = builtin && statText[tile.id]
      ? statText[tile.id](tile.label)
      : `<div class="ag-stat-label">${icon(statTileIcon(tile), 11)} ${esc(tile.label)}</div>
        <div class="ag-stat-body">
          <div class="ag-stat-main link-main">${esc(statTargetLabel(tile.target))}</div>
          <div class="ag-stat-side"><b>Shortcut</b><span>tap to open</span></div>
        </div>`;
    return `<button type="button" class="ag-stat ag-stat-link" data-act="stat-follow" data-stat="${esc(tile.id)}" title="${esc(tile.label)} → ${esc(statTargetLabel(tile.target))}">
      ${inner}
      <span class="ag-stat-go" aria-hidden="true">${icon('right', 11)}</span>
    </button>`;
  }).join('') : `<button type="button" class="ag-stat-empty" data-act="stat-edit">${icon('plus', 12)} ${statEmptyLabel}</button>`}</div>`;
  const statGroupToggle = `<div class="dash-stats-groups" role="group" aria-label="Stat tile shortcuts">
    <button type="button" class="dash-stats-group${statGroup === 'dash' ? ' on' : ''}" data-act="stat-group" data-group="dash" aria-pressed="${statGroup === 'dash' ? 'true' : 'false'}" title="Dashboard shortcuts">${icon('glance', 11)}<span>Dashboard</span></button>
    <button type="button" class="dash-stats-group${statGroup === 'boards' ? ' on' : ''}" data-act="stat-group" data-group="boards" aria-pressed="${statGroup === 'boards' ? 'true' : 'false'}" title="Board shortcuts">${icon('board', 11)}<span>Boards</span></button>
  </div>`;

  const planCard = tileCard('plan', {
    links: [
      { label: 'Calendar', icon: 'calendar', nav: 'calendar', title: 'Open the calendar' },
      { label: 'All tasks', icon: 'tasks', nav: 'tasks', title: 'Open all tasks' },
    ],
    body: `<div class="dash-scroll plan-list">${(planEvents.length || todaysPlan.length) ? `${planEvents.map((it) => `<button type="button" class="plan-event" data-act="item-open" data-id="${esc(it.id)}" style="${calCatStyle(it.cat)}" title="Edit ${esc(it.title)} · ${esc(calCatLabel(it.cat))}">
        <span class="plan-ev-time">${it.time ? esc(it.time) : 'All day'}</span>
        <span class="plan-ev-main"><b>${esc(cut(it.title, 40))}</b><small>${esc(calCatLabel(it.cat))}${isSpan(it) ? ` · ${esc(rangeLabel(it))}` : ''}${it.item.location ? ` · ${esc(it.item.location)}` : ''}</small></span>
      </button>`).join('')}${todaysPlan.map((t) => taskRow(t, ctx, { showCat: true })).join('')}` : '<div class="empty">Nothing on today’s plan yet. Add a task or an event in the Calendar.</div>'}</div>
    <form class="quick-add" data-form="quick-task">
      <input class="input" name="title" placeholder="Add a task for today…" aria-label="Task title" autocomplete="off" required maxlength="160" />
      <button type="submit" class="btn small primary" title="Add task" aria-label="Add task">${icon('plus', 12)}<span class="btn-label">Add</span></button>
    </form>`,
  });

  const captureCard = tileCard('capture', {
    meta: '<span class="hint">Start here, shape it later</span>',
    body: `<div class="dash-scroll">
      <div class="capture-grid">
        ${CAPTURE_TILES.map(([type, label, ic, tone, hint]) => `<button type="button" class="capture-tile" data-act="open-capture" data-type="${type}" title="${esc(label)} — ${esc(hint)}" aria-label="${esc(label)}: ${esc(hint)}">
          <span class="ico-wrap ${tone}">${icon(ic, 16)}</span>
          <b>${esc(label)}</b>
          <span class="tile-hint">${esc(hint)}</span>
        </button>`).join('')}
      </div>
      <p class="hint" style="margin-top:10px">Every thought keeps its created and modified time, a subject and a line in your history. Find it again in the calendars.</p>
    </div>`,
  });

  const calcState = normalizeCalcState(ui.calculator);
  const calcMiniKeys = CALC_KEYS.map((k) => `<button type="button" class="calc-mini-key${k.cls ? ` ${k.cls}` : ''}" data-act="calc-key" data-key="${esc(k.key)}" title="${esc(k.aria || k.label)}" aria-label="${esc(k.aria || k.label)}">${esc(k.label)}</button>`).join('');
  const calcMiniArt = CALC_KEYS.map((k) => `<i class="${k.cls || ''}"></i>`).join('');
  const calculatorCard = tileCard('calculator', {
    meta: '<span class="hint">Mini</span>',
    links: [{ label: 'Expand', icon: 'expand', act: 'calc-open', title: 'Open the large calculator' }],
    body: `<div class="calc-mini">
      <button type="button" class="calc-tile-screen" data-act="calc-open" title="Open the large calculator" aria-label="Open the large calculator. Current result ${esc(calcState.display)}">
        <span class="calc-screen-top"><span class="calc-expression" data-calc-expression>${calcState.expression ? esc(calcState.expression) : '&nbsp;'}</span><span class="calc-expand" aria-hidden="true">${icon('expand', 11)}</span></span>
        <span class="calc-result${calcState.error ? ' error' : ''}" data-calc-display>${esc(calcState.display)}</span>
        <span class="calc-mini-art" aria-hidden="true">${calcMiniArt}</span>
      </button>
      <div class="calc-mini-pad" role="group" aria-label="Mini calculator keypad">${calcMiniKeys}</div>
    </div>`,
  });

  const subjectOptions = (selected) => `<option value="">No subject</option>${(state.subjects || []).map((s) => `<option value="${esc(s.id)}"${s.id === selected ? ' selected' : ''}>${esc(s.name)}</option>`).join('')}`;

  const ideaRows = shownIdeas.map((idea) => {
    const subj = idea.subject ? subjectOf(state, idea.subject) : null;
    const noteDest = idea.noteId ? (state.notes || []).find((n) => n.id === idea.noteId) : null;
    const notePrev = noteDest ? notePreview(noteDest, 150) : null;
    const linkedTask = taskForIdea(idea, state.tasks);
    const taskDone = Boolean(linkedTask);
    const linkOpen = ui.ideaTaskId === idea.id;
    const joinOpen = ui.ideaJoinId === idea.id && !idea.noteId;
    const editOpen = ui.ideaEditId === idea.id;
    const moveOpen = ui.ideaMoveId === idea.id && Boolean(idea.noteId);
    const roomList = state.rooms || [];
    const boardRoom = idea.boardId ? roomList.find((r) => r.id === idea.boardId) : null;
    const boardOpen = ui.ideaBoardId === idea.id;
    const carry = ideaCarryState(idea, todayKey);
    const updatedShown = idea.updatedAt && idea.updatedAt !== idea.createdAt;
    const focused = ui.ideaFocusId === idea.id;
    const checklist = Array.isArray(idea.checklist) ? idea.checklist : [];
    const checklistHtml = checklist.map((item) => `<li class="${item.done ? 'done' : ''}">
        <button type="button" class="idea-check${item.done ? ' on' : ''}" data-act="idea-check-toggle" data-id="${esc(idea.id)}" data-check="${esc(item.id)}" aria-pressed="${item.done ? 'true' : 'false'}" aria-label="${item.done ? 'Reopen' : 'Complete'} checklist item: ${esc(item.text)}">${icon('check', 10)}</button>
        <button type="button" class="idea-check-text item-open-btn" data-act="obj-open" data-object="idea-check" data-id="${esc(item.id)}" title="View and edit checklist item">${esc(item.text)}</button>
        <button type="button" class="idea-check-x" data-act="idea-check-del" data-id="${esc(idea.id)}" data-check="${esc(item.id)}" title="Remove checklist item" aria-label="Remove checklist item: ${esc(item.text)}">${icon('close', 10)}</button>
      </li>`).join('');
    return `<article class="idea-card${idea.noteId ? ' joined' : ''}${carry.state ? ` carried-${carry.state}` : ''}${focused ? ' focus' : ''}" id="idea-${esc(idea.id)}">
        <div class="idea-top">
          <span class="idea-when" title="Created ${esc(ideaWhen(idea, todayKey) || 'No time')}">${icon('clock', 12)} ${esc(ideaWhen(idea, todayKey) || 'No time')}</span>
          ${updatedShown ? `<span class="idea-when idea-updated" title="Last modified ${esc(String(idea.updatedAt))}">${icon('edit', 10)} ${esc(timeAgo(idea.updatedAt))}</span>` : ''}
          ${carry.label ? `<span class="chip idea-carry ${carry.state}">${icon('calendar', 11)} ${esc(carry.label)}</span>` : ''}
          ${idea.where ? `<span class="chip idea-where">${icon('globe', 11)} ${esc(idea.where)}</span>` : ''}
          ${subj ? `<span class="subj"><span class="dot" style="--dot-color:${esc(subj.color)}"></span>${esc(subj.name)}</span>` : ''}
          ${boardRoom ? `<span class="chip idea-board-chip">${icon('board', 11)} ${esc(boardRoom.name)}</span>` : ''}
        </div>
        <button type="button" class="idea-text item-open-btn" data-act="obj-open" data-object="idea" data-id="${esc(idea.id)}" title="View and edit thought">${esc(idea.text)}</button>
        ${ideaFactsHtml(idea)}
        ${checklist.length ? `<ul class="idea-checklist">${checklistHtml}</ul>` : ''}
        <form class="idea-check-add" data-form="idea-check-add">
          <input type="hidden" name="idea" value="${esc(idea.id)}" />
          <input class="input small" name="item" placeholder="Add checklist item…" aria-label="Add checklist item" maxlength="140" autocomplete="off" required />
          <button type="submit" class="btn small" title="Add checklist item" aria-label="Add checklist item">${icon('plus', 11)}</button>
        </form>
        ${idea.noteId ? `<div class="idea-joined idea-note-joined">
          <div class="idea-note-head">${icon('link', 12)} <span>Joined to note: <b>${esc(noteDest ? (noteDest.title || 'Untitled note') : 'a note')}</b></span>${noteDest ? `<button type="button" class="card-link" data-act="idea-open-note" data-note="${esc(noteDest.id)}">Open note ${icon('right', 11)}</button>` : ''}</div>
          ${noteDest ? `<p class="idea-note-preview">${esc(notePrev.snippet || 'This note is empty so far.')}</p>` : ''}
        </div>` : ''}
        ${linkedTask ? `<div class="idea-joined idea-task-line"><button type="button" class="task-check idea-task-check${linkedTask.done ? ' on' : ''}" data-act="idea-task-done" data-id="${esc(idea.id)}" aria-pressed="${linkedTask.done ? 'true' : 'false'}" aria-label="${linkedTask.done ? 'Reopen linked task' : 'Complete linked task'}: ${esc(linkedTask.title)}" title="${linkedTask.done ? 'Reopen linked task' : 'Complete linked task'}">${icon('check', 11)}</button><span>Linked task: <b>${esc(cut(linkedTask.title, 46))}</b>${linkedTask.done ? ' · Done' : ''}</span><button type="button" class="card-link" data-act="idea-open-task" data-task="${esc(linkedTask.id)}">Open task ${icon('right', 11)}</button></div>` : ''}
        ${boardRoom ? `<div class="idea-joined">${icon('board', 12)} <span>On whiteboard: <b>${esc(boardRoom.name)}</b></span><button type="button" class="card-link" data-act="idea-open-board" data-room="${esc(boardRoom.id)}">Open whiteboard ${icon('right', 11)}</button></div>` : ''}
        <div class="idea-actions">
          ${!idea.noteId ? `<button type="button" class="btn small primary" data-act="idea-join-toggle" data-id="${esc(idea.id)}">${icon('link', 12)} ${joinOpen ? 'Close join' : 'Add to note'}</button>` : ''}
          ${idea.noteId ? `<button type="button" class="btn small" data-act="idea-move-toggle" data-id="${esc(idea.id)}">${icon('right', 12)} ${moveOpen ? 'Close move' : 'Move'}</button>
          <button type="button" class="btn small" data-act="idea-unjoin" data-id="${esc(idea.id)}">${icon('close', 12)} Unjoin</button>` : ''}
          ${!idea.noteId ? `<button type="button" class="btn small" data-act="idea-carry" data-id="${esc(idea.id)}" title="${carry.state === 'future' ? 'Bring this thought back to today' : 'Move this thought to tomorrow'}">${icon('calendar', 12)} ${carry.state === 'future' ? 'Bring to today' : 'Carry to tomorrow'}</button>` : ''}
          <button type="button" class="btn small" data-act="idea-board-toggle" data-id="${esc(idea.id)}" title="Place this thought on a shared whiteboard">${icon('board', 12)} ${boardOpen ? 'Close board' : (boardRoom ? 'Move to board' : 'Whiteboard')}</button>
          <button type="button" class="btn small" data-act="idea-edit-toggle" data-id="${esc(idea.id)}">${icon('edit', 12)} ${editOpen ? 'Close details' : 'More info'}</button>
          <button type="button" class="btn small" data-act="idea-task-link-toggle" data-id="${esc(idea.id)}" title="Link this thought to an existing task">${icon('link', 12)} ${linkOpen ? 'Close task link' : (linkedTask ? 'Change task' : 'Link task')}</button>
          ${!taskDone ? `<button type="button" class="btn small" data-act="idea-task" data-id="${esc(idea.id)}">${icon('plus', 12)} Add task</button>` : ''}
          <button type="button" class="icon-btn tiny idea-del" data-act="idea-del" data-id="${esc(idea.id)}" title="Delete thought" aria-label="Delete thought: ${esc(idea.text)}">${icon('trash', 12)}</button>
        </div>
        ${joinOpen ? `<form class="idea-join-form" data-form="idea-join">
            <input type="hidden" name="idea" value="${esc(idea.id)}" />
            <label class="field"><span class="field-label">Join this thought to</span>
              <select class="input small" name="note" aria-label="Choose a note">
                <option value="__new">New note: ${esc(noteTitleFromIdea(idea.text))}</option>
                ${(state.notes || []).map((n) => `<option value="${esc(n.id)}">${esc(n.title || 'Untitled note')}</option>`).join('')}
              </select>
            </label>
            <button type="submit" class="btn small primary">${icon('link', 12)} Join thought</button>
          </form>` : ''}
        ${moveOpen ? `<form class="idea-join-form" data-form="idea-move">
            <input type="hidden" name="idea" value="${esc(idea.id)}" />
            <label class="field"><span class="field-label">Move this thought to</span>
              <select class="input small" name="note" aria-label="Choose a note">
                <option value="__new">New note: ${esc(noteTitleFromIdea(idea.text))}</option>
                ${(state.notes || []).filter((n) => n.id !== idea.noteId).map((n) => `<option value="${esc(n.id)}">${esc(n.title || 'Untitled note')}</option>`).join('')}
              </select>
            </label>
            <button type="submit" class="btn small primary">${icon('right', 12)} Move thought</button>
          </form>` : ''}
        ${linkOpen ? `<form class="idea-join-form" data-form="idea-task-link">
            <input type="hidden" name="idea" value="${esc(idea.id)}" />
            <label class="field"><span class="field-label">Link this thought to a task</span>
              <select class="input small" name="task" aria-label="Choose a task">
                <option value="">No task</option>
                ${(state.tasks || []).map((t) => `<option value="${esc(t.id)}"${t.id === idea.taskId ? ' selected' : ''}>${esc(cut(t.title, 64))}${t.done ? ' · Done' : ''}</option>`).join('')}
              </select>
            </label>
            <button type="submit" class="btn small primary">${icon('link', 12)} Save link</button>
          </form>` : ''}
        ${boardOpen ? `<form class="idea-join-form" data-form="idea-board">
            <input type="hidden" name="idea" value="${esc(idea.id)}" />
            ${roomList.length ? `<label class="field"><span class="field-label">Place this thought on a whiteboard</span>
              <select class="input small" name="room" aria-label="Choose a whiteboard">
                ${roomList.map((r) => `<option value="${esc(r.id)}"${r.id === idea.boardId ? ' selected' : ''}>${esc(r.name)} · ${(r.board || []).length} notes</option>`).join('')}
              </select>
            </label>
            <button type="submit" class="btn small primary">${icon('board', 12)} ${boardRoom ? 'Move to whiteboard' : 'Place on whiteboard'}</button>`
              : '<span class="hint">No shared rooms yet. Create a room in Shared rooms to get a whiteboard.</span>'}
          </form>` : ''}
        ${editOpen ? `<form class="idea-edit-form" data-form="idea-update">
            <input type="hidden" name="idea" value="${esc(idea.id)}" />
            <label class="field idea-edit-full"><span class="field-label">Thought</span><input class="input small" name="text" value="${esc(idea.text)}" required maxlength="240" aria-label="Thought text" autocomplete="off" /></label>
            <div class="idea-edit-grid">
              <label class="field"><span class="field-label">Where</span><input class="input small" name="where" value="${esc(idea.where || '')}" maxlength="60" aria-label="Where" autocomplete="off" /></label>
              <label class="field"><span class="field-label">How it came up</span><input class="input small" name="how" value="${esc(idea.how || '')}" maxlength="120" aria-label="How it came up" autocomplete="off" /></label>
              <label class="field"><span class="field-label">Why it matters</span><input class="input small" name="why" value="${esc(idea.why || '')}" maxlength="160" aria-label="Why it matters" autocomplete="off" /></label>
              <label class="field"><span class="field-label">Next step</span><input class="input small" name="next" value="${esc(idea.next || '')}" maxlength="140" aria-label="Next step" autocomplete="off" /></label>
              <label class="field"><span class="field-label">Subject</span><select class="input small" name="subject" aria-label="Thought subject">${subjectOptions(idea.subject || '')}</select></label>
            </div>
            <div class="idea-actions"><button type="submit" class="btn small primary">Save details</button></div>
          </form>` : ''}
      </article>`;
  }).join('');

  const ideasCard = tileCard('ideas', {
    attrs: 'id="idea-inbox"',
    meta: `<span class="hint">${pl(waitingIdeas.length, 'thought')} waiting · ${joinedIdeas.length} joined</span>`,
    body: `<p class="hint idea-intro">Add a thought as it comes. Open it later to add where, how, why and next step, turn it into a task, link it to a task or join it to a note.</p>
    <form class="idea-capture" data-form="idea-add">
      <div class="idea-capture-main">
        <input class="input" name="text" placeholder="Type a thought…" aria-label="New thought" required maxlength="240" autocomplete="off" />
        <button type="submit" class="btn primary" title="Add thought" aria-label="Add thought">${icon('plus', 14)}<span class="btn-label">Add</span></button>
      </div>
    </form>
    <div class="idea-inbox-tabs">
      <div class="seg idea-tabs" role="group" aria-label="Thought inbox views">
        <button type="button" aria-pressed="${ideaView === 'waiting' ? 'true' : 'false'}" class="${ideaView === 'waiting' ? 'on' : ''}" data-act="idea-view" data-view="waiting">Waiting ${waitingIdeas.length}</button>
        <button type="button" aria-pressed="${ideaView === 'joined' ? 'true' : 'false'}" class="${ideaView === 'joined' ? 'on' : ''}" data-act="idea-view" data-view="joined">Joined ${joinedIdeas.length}</button>
      </div>
      <button type="button" class="card-link" data-nav="notes">Open notes ${icon('right', 13)}</button>
    </div>
    <div class="idea-list" id="idea-list">${ideaRows || (ideaView === 'joined' ? '<div class="empty">No thoughts joined yet. Add one above, then join it to a note.</div>' : '<div class="empty">No thoughts yet. Add one above and it stays here with its time.</div>')}</div>
    <p class="hint">You do not need to keep it all in your head. Every thought keeps its created and modified time, where, how and why. Join it to a note when it grows.</p>`,
  });

  const historyCard = tileCard('history', {
    links: [{ label: 'Full history', icon: 'clock', act: 'open-history', title: 'Open full history' }],
    body: `${todayEvents.length ? `<div class="trail dash-scroll">${todayEvents.map(trailItem).join('')}</div>` : '<div class="empty">Nothing logged yet today. Your actions will show up here.</div>'}`,
  });

  const timerCard = tileCard('timer', {
    body: `<div class="timer-compact" title="${esc(modeLabel)} · ${state.timer.focusMin} min · ${esc(timerSubject.name)}">
      <span class="timer-mode-chip"><span class="dot"></span>${esc(modeLabel)} · ${state.timer.focusMin} min</span>
      <div class="timer-big" data-timer-display>${clock(timer.leftSec)}</div>
      <div class="timer-note">${esc(timerSubject.name)} · focus time logs to Progress</div>
      <div class="timer-actions">
        <button type="button" class="btn primary timer-btn" data-act="timer-start" title="${esc(startLabel)}" aria-label="${esc(startLabel)}">${icon(timer.running ? 'pause' : 'play', 14)}<span class="btn-label" data-timer-label>${esc(startLabel)}</span></button>
        <button type="button" class="btn timer-btn" data-act="timer-reset" title="Reset timer" aria-label="Reset timer">${icon('reset', 14)}<span class="btn-label">Reset</span></button>
      </div>
    </div>`,
  });

  const dueNextCard = tileCard('due', {
    links: [{ label: 'Calendar', icon: 'calendar', nav: 'calendar', title: 'Open the calendar' }],
    body: `<div class="dash-scroll due-list">${upcoming.length ? upcoming.map((t) => taskRow(t, ctx, { noDelete: true })).join('') : '<div class="empty">Nothing else is due soon. Add a task when you think of it.</div>'}</div>
    <p class="hint" style="display:flex;align-items:center;gap:5px;margin-top:8px">${icon('bell', 13)} Deadline reminders are ${ui.reminders === false ? 'off' : 'on'} · change in Calendar</p>`,
  });

  const cardsCard = tileCard('cards', {
    links: [{ label: 'All decks', icon: 'cards', nav: 'flashcards', title: 'Open all decks' }],
    body: `<div class="dash-scroll">${cardsDueTotal ? `<div class="stack" style="gap:8px">
        <div class="stat-val">${cardsDueTotal}<small>${cardsDueTotal === 1 ? 'card' : 'cards'} due</small></div>
        ${dueDecks.map((d) => `<div class="goal-top" style="margin-bottom:0"><button type="button" class="item-open-btn" data-act="obj-open" data-object="deck" data-id="${esc(d.id)}" title="View and edit deck"><b>${esc(d.name)}</b></button><span class="goal-val">${d.due} due</span></div>`).join('')}
        <button type="button" class="btn primary block" data-act="review-due">${icon('cards', 15)} Review now</button>
      </div>`
      : '<div class="empty">All caught up. New cards return on their SM-2 schedule.</div>'}</div>`,
  });

  const pulseCard = tileCard('pulse', {
    meta: '<span class="hint">Focus time this week</span>',
    body: `<div class="dash-scroll">${pulse.length ? pulse.map((s) => `<button type="button" class="sb-row" data-act="obj-open" data-object="subject" data-id="${esc(s.id)}" title="${esc(s.name)} · ${s.mins} min · view and edit subject" style="border:0;background:none;padding:0;text-align:left;font-family:inherit;color:inherit;width:100%;cursor:pointer">
        <span class="sb-label"><span class="dot" style="--dot-color:${esc(s.color)}"></span>${esc(s.name)}</span>
        <div class="bar"><i style="width:${Math.round((s.mins / pulseMax) * 100)}%"></i></div>
        <span class="sb-val">${s.mins} min</span>
      </button>`).join('') : '<div class="empty">No focus sessions yet this week.</div>'}</div>`,
  });

  const dashDue = (due) => {
    if (!due) return '';
    const cls = due < todayKey ? ' overdue' : due === todayKey ? ' today' : '';
    return `<span class="dash-due${cls}" title="Due ${esc(formatDayLong(due))}">${icon('calendar', 9)} ${esc(relativeDue(due, todayKey))}</span>`;
  };
  // One row for a to-do or checklist item. Checked items stay in place with a
  // filled check and a strike-through so a second click marks them not done.
  const checkRowHtml = (item, cardId, mini = false) => {
    const label = mini ? 'checklist item' : 'to-do';
    const meta = mini
      ? (item.due && !item.done ? `<div class="dash-check-meta">${dashDue(item.due)}</div>` : '')
      : `<div class="dash-check-meta">${item.done ? '' : dashDue(item.due)}<span class="dash-check-source" title="${esc(item.path || 'Inbox')}">${esc(cut(item.cardTitle, 18))}</span></div>`;
    return `<div class="dash-check-row${mini ? ' mini' : ''}${item.done ? ' is-done' : ''}">
      <button type="button" class="task-check tiny${item.done ? ' on' : ''}" data-act="lib-check-toggle" data-card="${esc(cardId)}" data-source="${esc(item.source)}" data-index="${item.index}" aria-pressed="${item.done ? 'true' : 'false'}" aria-label="${item.done ? 'Mark not done' : 'Complete'} ${label}: ${esc(item.text)}" title="${item.done ? 'Mark not done' : 'Mark done'}">${icon('check', mini ? 10 : 11)}</button>
      <div class="dash-check-main">
        <button type="button" class="item-open-btn dash-check-text" data-act="obj-open" data-object="card" data-id="${esc(cardId)}" title="${esc(mini ? 'Open checklist' : 'Open ' + item.cardTitle)}">${esc(item.text)}</button>
        ${meta}
      </div>
    </div>`;
  };
  const todoItems = libraryTodoItems(state.syncraft, 120, true);
  const todoRowsHtml = todoItems.map((item) => checkRowHtml(item, item.cardId)).join('');
  const todosCard = tileCard('todos', {
    meta: `<span class="hint dash-widget-count">${libSummary.checksOpen} open</span>`,
    links: [{ label: 'Library', icon: 'book', nav: 'library', title: 'Open the library' }],
    body: `<div class="dash-scroll todo-list">${todoRowsHtml || '<div class="empty">No to-dos yet. Add one below or in the Syncraft library.</div>'}</div>
    <form class="quick-add dash-quick-add" data-form="dash-todo-add">
      <input class="input" name="text" placeholder="Add a to-do…" aria-label="New to-do" autocomplete="off" required maxlength="140" />
      <button type="submit" class="btn small primary" title="Add to-do" aria-label="Add to-do">${icon('plus', 12)}<span class="btn-label">Add</span></button>
    </form>`,
  });

  const looseNotes = libraryLooseNotes(state.syncraft);
  const looseRowsHtml = looseNotes.map((row) => `<div class="dash-loose-row">
      <button type="button" class="item-open-btn dash-loose-title" data-act="obj-open" data-object="card" data-id="${esc(row.id)}" title="Open ${esc(row.title)}">${esc(row.title)}</button>
      <div class="dash-row-meta">
        <span class="dash-kind${row.isInbox ? ' scrap' : ''}">${esc(row.isInbox ? 'Scrap' : row.typeLabel)}</span>
        <span class="dash-loose-path" title="${esc(row.path || 'Inbox')}">${esc(cut(row.path || 'Inbox', 44))}</span>
        <button type="button" class="dash-row-act" data-act="card-to-checklist" data-id="${esc(row.id)}" title="Turn into a checklist" aria-label="Turn ${esc(row.title)} into a checklist">${icon('check', 9)} Checklist</button>
      </div>
      ${row.snippet ? `<p class="dash-loose-snippet">${esc(cut(row.snippet, 96))}</p>` : ''}
    </div>`).join('');
  const looseCard = tileCard('loose', {
    meta: `<span class="hint dash-widget-count">${looseNotes.length}</span>`,
    links: [{ label: 'Library', icon: 'book', nav: 'library', title: 'Open the library' }],
    body: `<div class="dash-scroll loose-list">${looseRowsHtml || '<div class="empty">No loose notes or scraps yet. Add one below.</div>'}</div>
    <form class="quick-add dash-quick-add" data-form="dash-loose-add">
      <input class="input" name="text" placeholder="Add a loose note or scrap…" aria-label="New loose note or scrap" autocomplete="off" required maxlength="160" />
      <button type="submit" class="btn small primary" title="Add loose note" aria-label="Add loose note">${icon('plus', 12)}<span class="btn-label">Add</span></button>
    </form>`,
  });

  const checklists = libraryChecklists(state.syncraft);
  const checklistRowsHtml = checklists.map((row) => {
    const items = row.items || [];
    const total = row.checkTotal || 0;
    const done = row.checkDone || 0;
    const pct = total ? Math.round((done / total) * 100) : 0;
    return `<div class="dash-checklist">
      <div class="dash-checklist-head">
        <button type="button" class="item-open-btn dash-checklist-title" data-act="obj-open" data-object="card" data-id="${esc(row.id)}" title="Open checklist">${esc(row.title)}</button>
        <span class="dash-check-count">${done}/${total}</span>
      </div>
      <div class="dash-checklist-progress" aria-hidden="true"><i style="width:${pct}%"></i></div>
      ${items.length ? `<div class="dash-checklist-items">${items.map((item) => checkRowHtml(item, row.id, true)).join('')}</div>` : '<div class="hint dash-checklist-done">Open to add items</div>'}
    </div>`;
  }).join('');
  const checklistsCard = tileCard('checklists', {
    meta: `<span class="hint dash-widget-count">${checklists.length}</span>`,
    links: [{ label: 'Library', icon: 'book', nav: 'library', title: 'Open the library' }],
    body: `<div class="dash-scroll checklist-list">${checklistRowsHtml || '<div class="empty">No checklists yet. Add one below.</div>'}</div>
    <form class="quick-add dash-quick-add" data-form="dash-checklist-add">
      <input class="input" name="text" placeholder="New checklist…" aria-label="New checklist name" autocomplete="off" required maxlength="160" />
      <button type="submit" class="btn small primary" title="Add checklist" aria-label="Add checklist">${icon('plus', 12)}<span class="btn-label">Add</span></button>
    </form>`,
  });

  const anchor = (card) => `<span class="lib-dot" style="--dot:${esc(card.color || '#6fb3ff')}"></span>`;
  const boardTreeRow = (board) => `<button type="button" class="lib-row lib-board lib-row-btn" data-act="obj-open" data-object="board" data-id="${esc(board.id)}" title="View and edit board">
      <span class="lib-board-ico">▫</span>
      <b title="${esc(board.name)}">${esc(cut(board.name, 24))}</b>
      <span class="lib-row-count">${pl(board.cardCount, 'card')}${board.groupCount ? ` · ${board.groupCount} grp` : ''}${board.checksOpen ? ` · ${board.checksOpen} open` : ''}${board.resting ? ` · ${board.resting} rest` : ''}${board.linkCount ? ` · ${board.linkCount} str` : ''}</span>
      <span class="lib-when">${board.updatedAt ? esc(timeAgo(board.updatedAt)) : ''}</span>
    </button>`;
  const binderTreeRows = (binder, loose = false) => `<button type="button" class="lib-row lib-binder lib-row-btn" data-act="obj-open" data-object="binder" data-id="${esc(binder.id)}" title="View and edit binder">
      ${anchor(binder)}
      <b title="${esc(binder.name)}">${esc(cut(binder.name, 26))}</b>
      <span class="lib-row-count">${pl(binder.counts.folders, 'folder')} · ${binder.counts.boards} boards · ${binder.counts.cards} cards${binder.counts.checksOpen ? ` · ${binder.counts.checksOpen} open` : ''}${loose ? ' · no shelf' : ''}</span>
    </button>${binder.folders.map((folder) => `<button type="button" class="lib-row lib-folder lib-row-btn" data-act="obj-open" data-object="folder" data-id="${esc(folder.id)}" title="View and edit folder">
        <span class="lib-folder-ico">▸</span>
        <span>${esc(cut(folder.name, 22))}</span>
        <span class="lib-row-count">${folder.counts.boards} boards · ${folder.counts.cards} cards</span>
      </button>${folder.boards.map(boardTreeRow).join('')}`).join('')}`;
  const libTreeRows = [];
  for (const shelf of libStructure.shelves) {
    libTreeRows.push(`<button type="button" class="lib-row lib-shelf lib-row-btn" data-act="obj-open" data-object="shelf" data-id="${esc(shelf.id)}" title="View and edit shelf">
      ${anchor(shelf)}
      <b title="${esc(shelf.name)}">${esc(cut(shelf.name, 22))}</b>
      <span class="lib-row-count">${pl(shelf.counts.binders, 'binder')} · ${shelf.counts.boards} boards · ${shelf.counts.cards} cards</span>
      ${shelf.note ? `<span class="lib-row-note" title="${esc(shelf.note)}">${esc(cut(shelf.note, 28))}</span>` : ''}
    </button>${shelf.binders.map((binder) => binderTreeRows(binder)).join('')}`);
  }
  if (libStructure.looseBinders.length) {
    libTreeRows.push(`<div class="lib-row lib-shelf lib-loose"><b>No shelf</b><span class="lib-row-count">${pl(libStructure.looseBinders.length, 'binder')}</span></div>${libStructure.looseBinders.map((binder) => binderTreeRows(binder, true)).join('')}`);
  }
  const libTreeHtml = libTreeRows.join('') || '<div class="empty">No Syncraft shelves or boards yet.</div>';

  const libCardRows = libCards.map((card) => {
    const typeClass = String(card.typeLabel || 'note').toLowerCase().replace(/[^a-z]+/g, '-');
    return `<button type="button" class="lib-card-row" data-act="obj-open" data-object="card" data-id="${esc(card.id)}" title="View and edit card" style="border-top:0;border-right:0;border-left:0;background:none;text-align:left;font:inherit;color:inherit;width:100%;cursor:pointer">
      <div class="lib-card-main">
        <span class="lib-type t-${esc(typeClass)}">${esc(card.typeLabel)}</span>
        <b title="${esc(card.title)}">${esc(cut(card.title, 62))}</b>
        ${card.isInbox ? '<span class="lib-pill lib-inbox">Inbox</span>' : ''}
        ${card.restedAt ? '<span class="lib-pill lib-rest">Resting</span>' : ''}
        ${card.checkTotal ? `<span class="lib-pill lib-check${card.checkOpen === 0 ? ' done' : ''}">${card.checkDone}/${card.checkTotal} to-dos</span>` : ''}
        ${card.linkCount ? `<span class="lib-pill">${card.linkCount} ${card.linkCount === 1 ? 'string' : 'strings'}</span>` : ''}
      </div>
      <div class="lib-card-meta">
        <span class="lib-path" title="${esc(card.path || 'Inbox')}">${esc(card.path || 'Inbox')}</span>
        <span>· ${esc(card.subcategory)}</span>
        ${card.formLabel ? `<span>· ${esc(card.formLabel)}</span>` : ''}
        ${card.tags.slice(0, 4).map((tag) => `<span class="lib-tag">#${esc(tag)}</span>`).join('')}
        ${card.tags.length > 4 ? `<span class="lib-tag">+${card.tags.length - 4}</span>` : ''}
      </div>
      ${(card.snippet || card.nextTask) ? `<div class="lib-card-info">${card.snippet ? esc(cut(card.snippet, 126)) : ''}${card.snippet && card.nextTask ? ' · ' : ''}${card.nextTask ? `<span class="lib-next">Next: ${esc(cut(card.nextTask, 46))}${card.checkOpen > 1 ? ` +${card.checkOpen - 1}` : ''}</span>` : ''}</div>` : ''}
    </button>`;
  }).join('');

  const libMetricRows = [
    ['Shelves', libSummary.shelves],
    ['Binders', libSummary.binders],
    ['Folders', libSummary.folders],
    ['Boards', libSummary.boards],
    ['Cards', libSummary.cards],
    ['Groups', libSummary.groups],
    ['To-dos', `${libSummary.checksOpen}/${libSummary.checksTotal}`],
    ['Done', libSummary.checksDone],
    ['Tags', libSummary.tagCount],
    ['Strings', libSummary.links],
    ['Inbox', libSummary.inbox],
    ['Resting', libSummary.resting],
    ['Lists', libSummary.lists],
    ['Docs', libSummary.docs],
    ['Deleted', libSummary.deleted],
    ['Activity', libSummary.activity],
  ].map(([label, value]) => `<span class="lib-metric"><b>${value}</b><span>${label}</span></span>`).join('');
  const libFilterBtn = (key, label) => `<button type="button" class="${libFilter === key ? 'on' : ''}" aria-pressed="${libFilter === key ? 'true' : 'false'}" data-act="lib-filter" data-filter="${key}">${label} ${libCounts[key]}</button>`;
  const libLadderBar = `<div class="lib-ladder" role="tablist" aria-label="Syncraft library ladder">
    ${LIB_LADDER.map((step) => {
      const on = step.key === libLadderKey;
      return `<button type="button" role="tab" aria-selected="${on ? 'true' : 'false'}" class="lib-ladder-tile${on ? ' on' : ''}" data-act="lib-ladder" data-ladder="${step.key}" style="--ladder-color:${step.color}" title="${esc(step.size)}${step.rung ? ` · Rung ${step.rung} of 6` : ''}">
        <span class="lib-ladder-dot" aria-hidden="true"></span>
        <span class="lib-ladder-name">${esc(step.label)}</span>
        <b>${libLadderData.counts[step.key] || 0}</b>
        <span class="lib-ladder-rung">${step.rung || '•'}</span>
      </button>`;
    }).join('')}
  </div>`;
  const libLadderRows = libLadderKey === 'workbench' ? [] : (libLadderData.lists[libLadderKey] || []);
  const libLadderObject = { boards: 'board', folders: 'folder', binders: 'binder', shelves: 'shelf', groups: 'card', loose: 'card', resting: 'card' }[libLadderKey] || '';
  const libLadderListHtml = libLadderRows.slice(0, 30).map((row) => {
    const inner = `<span class="lib-ladder-rowdot" style="--dot:${esc(row.color)}"></span>
      <div class="lib-ladder-rowmain">
        <b title="${esc(row.title)}">${esc(cut(row.title, 52))}</b>
        <span class="lib-ladder-rowpath" title="${esc(row.path || '')}">${esc(cut(row.path || 'Inbox', 96))}</span>
      </div>
      <span class="lib-ladder-rowmeta">${esc(row.meta || '')}</span>
      ${row.detail ? `<span class="lib-ladder-rowdetail" title="${esc(row.detail)}">${esc(cut(row.detail, 130))}</span>` : ''}`;
    if (libLadderObject && row.id) {
      return `<button type="button" class="lib-ladder-row lib-row-btn" data-act="obj-open" data-object="${libLadderObject}" data-id="${esc(row.id)}" title="View and edit ${esc(libLadderObject === 'card' ? 'card' : libLadderDef.label.toLowerCase())}">${inner}</button>`;
    }
    return `<div class="lib-ladder-row">${inner}</div>`;
  }).join('');
  const libLadderPanel = libLadderKey === 'workbench' ? `<div class="lib-body">
      <div class="lib-pane lib-tree-pane">
        <div class="lib-pane-head"><span>Shelf → board</span><b>${libSummary.shelves} shelves · ${libSummary.boards} boards</b></div>
        <div class="lib-tree">${libTreeHtml}</div>
      </div>
      <div class="lib-pane lib-cards-pane">
        <div class="lib-pane-head">
          <span>Cards &amp; inbox</span>
          <div class="seg lib-filter" role="group" aria-label="Library card filter">
            ${libFilterBtn('all', 'All')}${libFilterBtn('todo', 'To-do')}${libFilterBtn('resting', 'Resting')}${libFilterBtn('inbox', 'Inbox')}
          </div>
        </div>
        <div class="lib-cards">${libCardRows || `<div class="empty">${libFilter === 'todo' ? 'No cards with open to-dos.' : libFilter === 'resting' ? 'No resting cards.' : libFilter === 'inbox' ? 'Inbox is empty.' : 'No cards in the library yet.'}</div>`}</div>
      </div>
    </div>` : `<div class="lib-ladder-panel">
      <div class="lib-pane-head"><span>${esc(libLadderDef.label)}${libLadderDef.rung ? ` · rung ${libLadderDef.rung} of 6` : ''}</span><b>${esc(libLadderDef.size)} · ${libLadderRows.length} ${libLadderRows.length === 1 ? 'item' : 'items'}</b></div>
      <div class="lib-ladder-list">${libLadderListHtml || `<div class="empty">No ${esc(libLadderDef.label.toLowerCase())} in the library yet.</div>`}${libLadderRows.length > 30 ? `<span class="hint">and ${libLadderRows.length - 30} more</span>` : ''}</div>
    </div>`;

  const libraryCard = tileCard('library', {
    attrs: 'id="syncraft-library"',
    meta: `<span class="lib-badge">Unified data</span>
      <span class="hint lib-head-hint">${libSummary.updatedAt ? `Last change ${esc(timeAgo(libSummary.updatedAt))}` : 'No changes yet'}</span>`,
    links: [{ label: 'Open Syncraft', icon: 'external', iconSize: 13, href: 'https://xoxide101.github.io/syncraft/', external: true, title: 'Open Syncraft in a new tab' }],
    body: `<div class="lib-metrics">${libMetricRows}</div>
    ${libLadderBar}
    ${libLadderPanel}`,
  });

  if (ui.libFocus) {
    return `<div class="today-page lib-focus-page">
      <div class="page-head lib-focus-head">
        <div class="lib-focus-title">
          <div class="eyebrow">Library · ${esc(formatDayLong(todayKey))}</div>
          <h1 class="page-title">Syncraft library</h1>
          <p class="page-sub">Cards, boards, shelves and folders in one place.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn small" data-nav="calendar">${icon('calendar', 13)} Open calendar</button>
          <button type="button" class="btn small" data-nav="today">${icon('left', 13)} Back to Dashboard</button>
        </div>
      </div>
      ${libraryCard}
    </div>`;
  }

  /* ------------------------------------------------ dashboard calendars */
  const thoughtByDay = new Map();
  for (const idea of allIdeas) {
    const key = ideaCalendarDay(idea);
    if (!key) continue;
    if (!thoughtByDay.has(key)) thoughtByDay.set(key, []);
    thoughtByDay.get(key).push(idea);
  }
  for (const list of thoughtByDay.values()) {
    list.sort((a, b) => String(a.createdAt || '').localeCompare(String(b.createdAt || '')));
  }
  const calMonth = /^\d{4}-\d{2}-01$/.test(ui.dashCalMonth || '') ? ui.dashCalMonth : `${todayKey.slice(0, 7)}-01`;
  const calDay = /^\d{4}-\d{2}-\d{2}$/.test(ui.dashCalDay || '') ? ui.dashCalDay : todayKey;
  const calMode = ['month', 'week', 'day'].includes(ui.dashCalMode) ? ui.dashCalMode : 'month';
  const calGrid = monthGrid(parseKey(calMonth).getFullYear(), parseKey(calMonth).getMonth());
  const calMonthPrefix = calMonth.slice(0, 7);
  const calMonthEnd = dateKey(new Date(parseKey(calMonth).getFullYear(), parseKey(calMonth).getMonth() + 1, 0, 12));
  const monthCalItems = calItems.filter((it) => it.start <= calMonthEnd && it.end >= calMonth);
  const calMonthLabel = monthName(calMonth);
  const calDayList = thoughtByDay.get(calDay) || [];
  const calThoughtId = ui.dashCalThoughtId || null;
  const calThought = calThoughtId ? allIdeas.find((i) => i.id === calThoughtId) || null : null;
  const stampOf = (iso) => {
    if (!iso) return '';
    const d = new Date(iso);
    if (!Number.isFinite(d.getTime())) return '';
    return `${formatDayMonth(dateKey(d), true)} · ${formatTime(iso)}`;
  };
  const calNav = `<div class="dash-cal-nav">
      <button type="button" class="icon-btn tiny" data-act="dash-cal-prev" aria-label="Previous">${icon('left', 13)}</button>
      <button type="button" class="icon-btn tiny" data-act="dash-cal-next" aria-label="Next">${icon('right', 13)}</button>
      <button type="button" class="card-link" data-act="dash-cal-today">Today</button>
    </div>`;
  const miniWeekdays = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  const miniCells = calGrid.map((key) => {
    const inMonth = key.slice(0, 7) === calMonthPrefix;
    const count = (thoughtByDay.get(key) || []).length;
    const dayCal = inMonth ? itemsOnDay(calItems, key) : [];
    return `<div class="dash-cal-cell mini${inMonth ? '' : ' out'}${key === todayKey ? ' today' : ''}${key === calDay ? ' sel' : ''}">
      <button type="button" class="dash-cal-daybtn" data-act="dash-cal-day" data-key="${key}" aria-label="${esc(formatDayLong(key))}${count ? `, ${count} thought${count === 1 ? '' : 's'}` : ''}${dayCal.length ? `, ${dayCal.length} calendar item${dayCal.length === 1 ? '' : 's'}` : ''}"${key === calDay ? ' aria-pressed="true"' : ''}>
        <span>${dayNum(key)}</span><span class="dash-cal-cdots">${dayCal.slice(0, 3).map((it) => `<i style="background:${calCatColor(it.cat)}"></i>`).join('')}</span>${count ? '<i class="dash-cal-dot" aria-hidden="true"></i>' : ''}
      </button>
    </div>`;
  }).join('');
  const miniDayIdeas = thoughtByDay.get(calDay) || [];
  const miniDayCal = itemsOnDay(calItems, calDay);
  const miniWeek = weekDates(calDay);
  const miniWeekItems = calItems.filter((it) => it.start <= miniWeek[6] && it.end >= miniWeek[0]);
  const calModeLabel = calMode === 'month'
    ? calMonthLabel
    : calMode === 'week'
      ? `Week of ${formatDayMonth(miniWeek[0])}`
      : formatDayMonth(calDay, true);
  const miniTimeline = calMode === 'week'
    ? timelineHtml(miniWeekItems, miniWeek, {
      mini: true, todayKey, selected: calDay, dayAct: 'dash-cal-day',
      dayLabel: (d) => `${weekdayName(d).slice(0, 3)} ${dayNum(d)}`,
      bars: weekBars(miniWeekItems, miniWeek), includeSpans: false,
    })
    : timelineHtml(calItems, [calDay], {
      mini: true, todayKey, selected: calDay, dayAct: 'dash-cal-day',
      dayLabel: (d) => formatDayMonth(d, true), includeSpans: true,
    });
  const miniCard = tileCard('calendarMini', {
    links: [{ label: 'Open month', icon: 'calendar', act: 'dash-cal-open-month', title: 'Open the month calendar' }],
    body: `<div class="mini-cal-modes-row">
      <div class="seg mini-cal-modes" role="group" aria-label="Mini calendar view">
        ${['month', 'week', 'day'].map((m) => `<button type="button" class="${calMode === m ? 'on' : ''}" data-act="dash-cal-mode" data-mode="${m}" aria-pressed="${calMode === m}">${m[0].toUpperCase() + m.slice(1)}</button>`).join('')}
      </div>
      ${calMode !== 'month' ? '<span class="hint">Hour scale · overlaps split side by side</span>' : ''}
    </div>
    <div class="dash-scroll">
      <div class="dash-cal-topline"><b>${esc(calModeLabel)}</b>${calNav}</div>
      ${calMode === 'month' ? `
      <div class="dash-cal-weekdays">${miniWeekdays.map((d) => `<span>${d}</span>`).join('')}</div>
      <div class="dash-cal-grid mini">${miniCells}</div>
      <div class="dash-cal-mineday">
        <div class="dash-cal-daylist-head"><b>${esc(formatDayMonth(calDay, true))}</b><span class="hint">${miniDayCal.length || miniDayIdeas.length ? [pl(miniDayCal.length, 'item'), pl(miniDayIdeas.length, 'thought')].join(' · ') : 'No items or thoughts'}</span></div>
        ${miniDayCal.slice(0, 2).map((it) => `<button type="button" class="dash-cal-mini-item cal-mini-item" data-act="item-open" data-id="${esc(it.id)}" style="${calCatStyle(it.cat)}" title="Edit ${esc(it.title)} · ${esc(calCatLabel(it.cat))}">${esc(cut(it.title, 46))}</button>`).join('')}
        ${miniDayIdeas.slice(0, 2).map((idea) => `<button type="button" class="dash-cal-mini-item" data-act="dash-cal-open-thought" data-id="${esc(idea.id)}" title="${esc(idea.text)}">${esc(cut(idea.text, 46))}</button>`).join('')}
        ${miniDayCal.length + miniDayIdeas.length > 4 ? `<span class="hint">+${miniDayCal.length + miniDayIdeas.length - 4} more in the month calendar</span>` : ''}
        ${miniDayCal.length === 0 && miniDayIdeas.length === 0 ? '<span class="hint">Pick a day to see its items and thoughts.</span>' : ''}
      </div>` : miniTimeline}
    </div>`,
  });

  const monthWeekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const monthWeeksHtml = monthWeekRows(calGrid).map((days) => {
    const cells = days.map((key) => {
      const inMonth = key.slice(0, 7) === calMonthPrefix;
      const list = inMonth ? (thoughtByDay.get(key) || []) : [];
      const daySingles = inMonth ? itemsOnDay(monthCalItems, key).filter((it) => !isSpan(it)) : [];
      const shownCal = daySingles.slice(0, 1);
      const shown = list.slice(0, 2);
      const totalMore = (daySingles.length - shownCal.length) + (list.length - shown.length);
      return `<div class="dash-cal-cell${inMonth ? '' : ' out'}${key === todayKey ? ' today' : ''}${key === calDay ? ' sel' : ''}">
      <button type="button" class="dash-cal-daybtn" data-act="dash-cal-day" data-key="${key}" aria-label="${esc(formatDayLong(key))}${daySingles.length ? `, ${daySingles.length} calendar items` : ''}${list.length ? `, ${list.length} thoughts` : ''}"${key === calDay ? ' aria-pressed="true"' : ''}><span>${dayNum(key)}</span></button>
      <div class="dash-cal-items">
        ${shownCal.map((it) => `<button type="button" class="dash-cal-ev${it.done ? ' done' : ''}" style="${calCatStyle(it.cat)}" data-act="item-open" data-id="${esc(it.id)}" title="Edit ${esc(it.title)} · ${esc(calCatLabel(it.cat))}">${esc(cut(it.title, 16))}</button>`).join('')}
        ${shown.map((idea) => `<button type="button" class="dash-cal-pill${idea.noteId ? ' joined' : ''}${calThoughtId === idea.id ? ' on' : ''}" data-act="dash-cal-thought" data-id="${esc(idea.id)}" title="${esc(idea.text)}">${esc(cut(idea.text, 20))}</button>`).join('')}
        ${totalMore > 0 ? `<button type="button" class="dash-cal-more" data-act="dash-cal-day" data-key="${key}">+${totalMore} more</button>` : ''}
      </div>
    </div>`;
    }).join('');
    const bars = weekBars(monthCalItems, days);
    return `<div class="dash-cal-week">
      <div class="dash-cal-grid month">${cells}</div>
      ${bars.length ? `<div class="dash-cal-spans">${bars.map(({ item, startCol, endCol, clipStart, clipEnd }) => `<button type="button" class="dash-cal-span${item.done ? ' done' : ''}${clipStart ? ' clip-start' : ''}${clipEnd ? ' clip-end' : ''}" style="grid-column:${startCol + 1} / span ${endCol - startCol + 1};${calCatStyle(item.cat)}" data-act="item-open" data-id="${esc(item.id)}" title="Edit ${esc(item.title)} · ${esc(rangeLabel(item))}">${esc(cut(item.title, 24))}</button>`).join('')}</div>` : ''}
    </div>`;
  }).join('');
  const calDayCal = itemsOnDay(calItems, calDay);
  const calDayItems = calDayList.slice(0, 5).map((idea) => `<button type="button" class="dash-cal-dayitem${calThoughtId === idea.id ? ' on' : ''}" data-act="dash-cal-thought" data-id="${esc(idea.id)}">
      <span>${esc(cut(idea.text, 58))}</span><small>${esc(ideaWhen(idea, todayKey))}${idea.updatedAt && idea.updatedAt !== idea.createdAt ? ` · edited ${esc(timeAgo(idea.updatedAt))}` : ''}</small>
    </button>`).join('');
  const calDayCalHtml = calDayCal.slice(0, 4).map((it) => `<button type="button" class="dash-cal-calitem" style="${calCatStyle(it.cat)}" data-act="item-open" data-id="${esc(it.id)}" title="Edit ${esc(it.title)}"><i></i><span>${esc(cut(it.title, 46))}</span><small>${it.time ? `${esc(it.time)}${isSpan(it) ? ` · ${esc(rangeLabel(it))}` : ''}` : esc(isSpan(it) ? rangeLabel(it) : calCatShort(it.cat))}</small></button>`).join('');
  const calDayListHtml = (calDayList.length || calDayCal.length)
    ? `<div class="dash-cal-daylist">
        <div class="dash-cal-daylist-head"><b>${esc(formatDayMonth(calDay, true))}</b><span class="hint">${[pl(calDayCal.length, 'calendar item'), pl(calDayList.length, 'thought')].join(' · ')}${calDayList.length ? ' · click a thought for details' : ''}</span></div>
        ${calDayCalHtml}${calDayItems}${calDayList.length > 5 ? `<span class="hint">and ${calDayList.length - 5} more</span>` : ''}
      </div>`
    : `<div class="hint dash-cal-empty">No items or thoughts on ${esc(formatDayMonth(calDay, true))}. Pick a day or add one.</div>`;
  let calDetailHtml = '';
  if (calThought) {
    const note = calThought.noteId ? (state.notes || []).find((n) => n.id === calThought.noteId) : null;
    const task = calThought.taskId ? (state.tasks || []).find((t) => t.id === calThought.taskId) : null;
    calDetailHtml = `<div class="dash-cal-detail">
      <div class="dash-cal-detail-head">
        <span class="chip">${icon('clock', 11)} Created ${esc(stampOf(calThought.createdAt))}</span>
        ${calThought.updatedAt && calThought.updatedAt !== calThought.createdAt ? `<span class="chip">${icon('edit', 11)} Modified ${esc(stampOf(calThought.updatedAt))}</span>` : ''}
        ${note ? `<span class="chip">${icon('link', 11)} ${esc(cut(note.title || 'Untitled note', 26))}</span>` : ''}
        ${task ? `<span class="chip">${icon('tasks', 11)} ${esc(cut(task.title, 26))}</span>` : ''}
        <button type="button" class="card-link" data-act="dash-cal-close">Close ${icon('close', 11)}</button>
      </div>
      <p class="dash-cal-detail-text">${esc(calThought.text)}</p>
      ${ideaFactsHtml(calThought)}
      ${ideaChecklistReadHtml(calThought)}
      <div class="dash-cal-detail-foot">
        <span class="hint">${calThought.noteId ? 'Joined to a note' : (Number(calThought.carryCount) > 0 ? 'Carried forward' : 'In Waiting')} · shown on ${esc(formatDayMonth(ideaCalendarDay(calThought) || todayKey, true))}</span>
        <button type="button" class="btn small" data-act="obj-open" data-object="idea" data-id="${esc(calThought.id)}">${icon('edit', 11)} Edit thought</button>
        <button type="button" class="btn small primary" data-act="dash-cal-open-inbox" data-id="${esc(calThought.id)}">Open in thought inbox ${icon('right', 11)}</button>
      </div>
    </div>`;
  }
  const monthCard = tileCard('calendarMonth', {
    headExtra: `<div class="dash-cal-month-nav"><b class="dash-cal-month-label">${esc(calMonthLabel)}</b>${calNav}</div>`,
    body: `<div class="dash-scroll">
      <div class="dash-cal-weekdays">${monthWeekdays.map((d) => `<span>${d}</span>`).join('')}</div>
      <div class="dash-cal-weeks">${monthWeeksHtml}</div>
      ${calDayListHtml}
      ${calDetailHtml}
    </div>`,
  });

  const layout = normalizeDashLayout(ui.dashLayout);
  const emailCount = DASH_EMAIL_COUNTS.includes(Number(layout.emailCount)) ? Number(layout.emailCount) : 10;
  const allEmails = emailcraftInbox(state.emailcraft, 0);
  const emails = emailcraftInbox(state.emailcraft, emailCount);
  const unreadEmails = allEmails.filter((msg) => msg.unread).length;
  const emailWhen = (iso) => {
    const d = new Date(iso);
    if (!Number.isFinite(d.getTime())) return '';
    const key = dateKey(d);
    if (key === todayKey) return formatTime(iso);
    if (key === addDays(todayKey, -1)) return 'Yesterday';
    return formatDayMonth(key);
  };
  const emailTitle = (iso) => {
    const d = new Date(iso);
    if (!Number.isFinite(d.getTime())) return '';
    return `${formatDayLong(dateKey(d))} · ${formatTime(iso)}`;
  };
  const emailRowsHtml = emails.map((msg) => `<div class="dash-email-row${msg.unread ? ' unread' : ''}">
      <span class="dash-email-dot" aria-hidden="true"></span>
      <div class="dash-email-main">
        <div class="dash-email-top">
          <span class="dash-email-from" title="${esc(`${msg.from}${msg.fromEmail ? ` <${msg.fromEmail}>` : ''}`)}">${esc(msg.from)}</span>
          <span class="dash-email-time" title="${esc(emailTitle(msg.receivedAt))}">${esc(emailWhen(msg.receivedAt))}</span>
        </div>
        <div class="dash-email-subject" title="${esc(msg.subject)}">${esc(msg.subject)}</div>
        ${msg.preview ? `<div class="dash-email-preview" title="${esc(msg.preview)}">${esc(msg.preview)}</div>` : ''}
      </div>
    </div>`).join('');
  const emailsCard = tileCard('emails', {
    meta: `<span class="dash-email-src" title="Emails come from Emailcraft">${icon('send', 10)} Emailcraft</span>`,
    body: `<div class="dash-email-sub hint">${emails.length} shown from ${allEmails.length} · newest first${unreadEmails ? ` · ${unreadEmails} unread` : ''}</div>
    <div class="dash-scroll email-list">${emailRowsHtml || '<div class="empty">No emails from Emailcraft yet.</div>'}</div>`,
  });

  /* Time & date tile */
  const clockNow = new Date();
  const clockParts = clockTimeParts(clockNow, layout.clockTime, layout.clockSeconds);
  const clockDateText = formatClockDate(clockNow, layout.clockDate);
  const clockZone = localZoneName();
  const clockDateHtml = `<span class="dash-clock-date" data-clock-date-display data-clock-date-format="${esc(layout.clockDate)}">${esc(clockDateText)}</span>`;
  const [clockHour, clockMinute] = String(clockParts.main || '').split(':');
  const isAnalogClock = layout.clockStyle === 'analog' || layout.clockStyle === 'analogLarge';
  const clockTimeHtml = `<div class="dash-clock-time${layout.clockSeconds ? ' has-seconds' : ''}" data-clock-display data-clock-format="${esc(layout.clockTime)}" data-clock-show-seconds="${layout.clockSeconds ? '1' : '0'}">
      <span class="dash-clock-main" data-clock-main><span class="dash-clock-hm"><span data-clock-hour>${esc(clockHour || '')}</span><span class="dash-clock-colon">:</span><span data-clock-minute>${esc(clockMinute || '')}</span></span>${layout.clockSeconds ? `<span class="dash-clock-sec" data-clock-sec>:${esc(clockParts.seconds)}</span>` : ''}</span>${clockParts.period ? `<span class="dash-clock-period" data-clock-period>${esc(clockParts.period)}</span>` : ''}
    </div>`;
  const clockSubHtml = `<span class="dash-clock-sub"><span data-clock-week>Week ${clockWeek(clockNow)}</span> · ${esc(clockZone)}</span>`;
  const analogAngles = clockAngles(clockNow);
  const analogTicks = Array.from({ length: 12 }, (_, i) => `<line x1="50" y1="6.5" x2="50" y2="${i % 3 === 0 ? '13' : '10.5'}" transform="rotate(${i * 30} 50 50)"/>`).join('');
  const analogFaceHtml = `<svg class="dash-clock-face" viewBox="0 0 100 100" role="img" aria-label="Analog clock">
      <circle class="clock-face-bg" cx="50" cy="50" r="47"/>
      <g class="clock-ticks">${analogTicks}</g>
      <line class="clock-hand clock-hour" data-clock-hand="hour" x1="50" y1="50" x2="50" y2="29" transform="rotate(${analogAngles.hour} 50 50)"/>
      <line class="clock-hand clock-minute" data-clock-hand="minute" x1="50" y1="50" x2="50" y2="21" transform="rotate(${analogAngles.minute} 50 50)"/>
      ${layout.clockSeconds ? `<line class="clock-hand clock-second" data-clock-hand="second" x1="50" y1="55" x2="50" y2="17" transform="rotate(${analogAngles.second} 50 50)"/>` : ''}
      <circle class="clock-pin" cx="50" cy="50" r="2.6"/>
    </svg>`;
  const clockDisplayHtml = isAnalogClock
    ? `${analogFaceHtml}<div class="dash-clock-digital">${clockDateHtml}${clockTimeHtml}${clockSubHtml}</div>`
    : `<div class="dash-clock-digital">${layout.clockStyle === 'android' ? `${clockTimeHtml}${clockDateHtml}${clockSubHtml}` : `${clockDateHtml}${clockTimeHtml}${clockSubHtml}`}</div>`;
  const clockCard = tileCard('timeDate', {
    body: `<div class="dash-clock-body style-${esc(layout.clockStyle)} font-${esc(layout.clockFont || 'default')}" aria-live="off">${clockDisplayHtml}</div>`,
  });

  /* Weather tile: compact live outlook (Open-Meteo, PluginsCraft-shaped state) */
  const outlook = weatherOutlook(state.weather, layout.weatherMode);
  const wConfLabel = { high: 'High', good: 'Good', fair: 'Fair', low: 'Low', outlook: 'Outlook' };
  const wUnit = layout.weatherUnit === 'c' ? 'c' : 'f';
  const wTemp = (v) => {
    const n = convertTempF(v, wUnit);
    return n == null ? '—' : `${Math.round(n)}°`;
  };
  const wFlagText = (flag) => (wUnit === 'c'
    ? String(flag).replace(/(-?\d+(?:\.\d+)?)°/g, (m, num) => `${Math.round(convertTempF(Number(num), 'c'))}°`)
    : String(flag));
  const wFlagLine = (d) => (d.flags && d.flags.length ? ` · ${d.flags.map(wFlagText).join('; ')}` : '');
  const wDetailText = (d) => `${d.text}, high ${wTemp(d.hi)}, low ${wTemp(d.lo)}${d.wind != null ? `, wind ${Math.round(d.wind)} mph` : ''}.`;
  const wDays = outlook.days || [];
  const wHero = wDays[0] || null;
  const wNow = outlook.current;
  const wScaleVals = [];
  for (const d of wDays) {
    if (d.lo != null) wScaleVals.push(d.lo);
    if (d.hi != null) wScaleVals.push(d.hi);
    if (d.loR) wScaleVals.push(d.loR[0]);
    if (d.hiR) wScaleVals.push(d.hiR[1]);
  }
  const wScaleMin = wScaleVals.length ? Math.min(...wScaleVals) - 2 : 0;
  const wScaleMax = wScaleVals.length ? Math.max(...wScaleVals) + 2 : 1;
  const wPct = (v) => Math.max(0, Math.min(100, ((Number(v) - wScaleMin) / Math.max(1, wScaleMax - wScaleMin)) * 100));
  const wRangeHtml = (d, cls = '') => {
    if (d.hi == null && d.lo == null) return '<span class="w-range" aria-hidden="true"></span>';
    const hi = d.hi != null ? d.hi : (d.hiR ? d.hiR[1] : wScaleMin);
    const lo = d.lo != null ? d.lo : (d.loR ? d.loR[0] : hi);
    const outerLo = d.loR ? d.loR[0] : lo;
    const outerHi = d.hiR ? d.hiR[1] : hi;
    const left = wPct(outerLo);
    const width = Math.max(5, wPct(outerHi) - left);
    const innerLeft = wPct(lo);
    const innerWidth = Math.max(3, wPct(hi) - innerLeft);
    return `<span class="w-range ${cls}" aria-hidden="true"><i class="w-range-outer" style="left:${left.toFixed(1)}%;width:${width.toFixed(1)}%"></i><i class="w-range-inner" style="left:${innerLeft.toFixed(1)}%;width:${innerWidth.toFixed(1)}%"></i></span>`;
  };
  const wMetaHtml = (d, isNow) => {
    const bits = [];
    if (d.pop != null) bits.push(`<span title="Chance of precipitation">💧 ${Math.round(d.pop)}%</span>`);
    if (isNow && wNow && wNow.humidity != null) bits.push(`<span title="Humidity">RH ${Math.round(wNow.humidity)}%</span>`);
    if (d.snow > 0) bits.push(`<span title="Snowfall">❄️ ${d.snow}″</span>`);
    else if (d.precip > 0) bits.push(`<span title="Precipitation">🌧 ${d.precip}″</span>`);
    if (d.wind != null) bits.push(`<span title="Wind${d.gust != null ? `, gusts ${Math.round(d.gust)} mph` : ''}">💨 ${Math.round(d.wind)}${d.gust != null ? `–${Math.round(d.gust)}` : ''}</span>`);
    return bits.join('');
  };
  const wDayCardHtml = (d, idx) => {
    const isToday = idx === 0;
    const mainTemp = isToday && wNow ? wNow.temp : d.hi;
    const subTemp = isToday && wNow ? `${wTemp(d.hi)}/${wTemp(d.lo)}` : `/${wTemp(d.lo)}`;
    const tip = `${formatDayLong(d.date)} · ${wDetailText(d)}${wFlagLine(d)}`;
    return `<div class="w-day-card${isToday ? ' is-today' : ''}" title="${esc(tip)}">
      <div class="w-day-head">
        <b>${isToday ? 'Today' : 'Tomorrow'}</b>
        <span class="w-day-date">${esc(`${weekdayName(d.date).slice(0, 3)} ${formatDayMonth(d.date)}`)}</span>
        ${d.flags && d.flags.length ? '<span class="w-row-flag" title="Weather flag">⚠</span>' : ''}
        <span class="w-conf w-conf-${esc(d.conf)}" title="Forecast confidence">${esc(wConfLabel[d.conf] || d.conf)}</span>
      </div>
      <div class="w-day-main">
        <span class="w-icon" aria-hidden="true">${esc(isToday && wNow ? wNow.icon : d.icon)}</span>
        <span class="w-day-temp"><b>${wTemp(mainTemp)}</b><span>${subTemp}</span></span>
        <span class="w-day-text">${esc(isToday && wNow ? wNow.text : d.text)}</span>
      </div>
      ${wRangeHtml(d, 'w-day-range')}
      <div class="w-day-meta">${wMetaHtml(d, isToday)}</div>
    </div>`;
  };
  const wHeroHtml = (d) => {
    const tip = `${formatDayLong(d.date)} · ${wDetailText(d)}${wFlagLine(d)}`;
    const feels = wNow && wNow.feels != null ? ` · feels ${wTemp(wNow.feels)}` : '';
    const usual = d.normal && d.normal.hi != null && d.normal.lo != null ? ` · usual ${wTemp(d.normal.hi)}/${wTemp(d.normal.lo)}` : '';
    return `<div class="w-hero" title="${esc(tip)}">
      <div class="w-hero-main">
        <span class="w-hero-icon" aria-hidden="true">${esc(wNow ? wNow.icon : d.icon)}</span>
        <span class="w-hero-temp"><b>${wTemp(wNow ? wNow.temp : d.hi)}</b><span>${wTemp(d.hi)}/${wTemp(d.lo)}</span></span>
        <div class="w-hero-copy">
          <b>${esc(wNow ? wNow.text : d.text)}</b>
          <span class="hint">Today · ${esc(formatDayMonth(d.date))}${feels}${usual}</span>
        </div>
        ${d.flags && d.flags.length ? '<span class="w-row-flag" title="Weather flag">⚠</span>' : ''}
        <span class="w-conf w-conf-${esc(d.conf)}" title="Forecast confidence">${esc(wConfLabel[d.conf] || d.conf)}</span>
      </div>
      ${wRangeHtml(d, 'w-hero-range')}
      <div class="w-chips">${wMetaHtml(d, true)}</div>
      ${d.hiR && d.loR ? `<span class="w-likely">Likely ${wTemp(d.loR[0])}–${wTemp(d.hiR[1])}</span>` : ''}
    </div>`;
  };
  const wRowHtml = (d, idx) => {
    const rowTitle = `${formatDayLong(d.date)} · ${wDetailText(d)}${wFlagLine(d)}`;
    return `<div class="w-row${idx === 0 ? ' is-today' : ''}" title="${esc(rowTitle)}">
      <span class="w-row-day"><b>${idx === 0 ? 'Today' : esc(weekdayName(d.date).slice(0, 3))}</b><small>${esc(formatDayMonth(d.date))}</small></span>
      <span class="w-row-icon" aria-hidden="true">${esc(d.icon)}</span>
      <span class="w-row-temp"><b>${wTemp(d.hi)}</b><small>${wTemp(d.lo)}</small></span>
      ${wRangeHtml(d, 'w-row-range')}
      <span class="w-row-pop">${d.pop != null ? `💧${Math.round(d.pop)}%` : ''}</span>
      <span class="w-row-wind">${d.wind != null ? `💨${Math.round(d.wind)}` : ''}</span>
      <span class="w-row-flag" title="${esc((d.flags || []).map(wFlagText).join('; '))}">${d.flags && d.flags.length ? '⚠' : ''}</span>
    </div>`;
  };
  const wNowHtml = (d) => {
    const tip = `${formatDayLong(d.date)} · ${wDetailText(d)}${wFlagLine(d)}`;
    const feels = wNow && wNow.feels != null ? ` · feels ${wTemp(wNow.feels)}` : '';
    const cond = wNow ? wNow.text : d.text;
    const iconNow = wNow ? wNow.icon : d.icon;
    return `<div class="w-now" title="${esc(tip)}" data-act="tile-zoom" data-widget="weather">
      <div class="w-now-main">
        <span class="w-now-icon" aria-hidden="true">${esc(iconNow)}</span>
        <span class="w-now-temp"><b>${wTemp(wNow ? wNow.temp : d.hi)}</b><span>${wTemp(d.hi)}/${wTemp(d.lo)}</span></span>
        <span class="w-now-copy"><b>${esc(cond)}</b><span class="hint">${esc(formatDayMonth(d.date))}${feels}</span></span>
      </div>
      <div class="w-chips w-now-chips">${wMetaHtml(d, true)}</div>
    </div>`;
  };
  const wStripDayHtml = (d, idx) => {
    const rowTitle = `${formatDayLong(d.date)} · ${wDetailText(d)}${wFlagLine(d)}`;
    const name = idx === 0 ? 'Today' : weekdayName(d.date).slice(0, 3);
    return `<div class="w-strip-day${idx === 0 ? ' is-today' : ''}" role="listitem" title="${esc(rowTitle)}" data-act="tile-zoom" data-widget="weather">
      <span class="w-strip-name">${esc(name)}</span>
      <span class="w-strip-icon" aria-hidden="true">${esc(d.icon)}</span>
      <span class="w-strip-temp"><b>${wTemp(d.hi)}</b><small>${wTemp(d.lo)}</small></span>
      ${d.pop != null ? `<span class="w-strip-pop">${Math.round(d.pop)}%</span>` : ''}
      ${d.flags && d.flags.length ? '<span class="w-strip-flag" aria-label="Weather flag">⚠</span>' : ''}
    </div>`;
  };
  let weatherBodyHtml = '<div class="empty">No weather yet. Use the gear to pick a place.</div>';
  if (outlook.place && wHero) {
    const stripDays = outlook.mode === 'today' ? [] : outlook.mode === 'todayTomorrow' ? wDays.slice(0, 2) : wDays.slice(0, 7);
    const strip = stripDays.length ? `<div class="w-strip" style="--w-cols:${stripDays.length}" role="list" aria-label="Daily forecast">${stripDays.map(wStripDayHtml).join('')}</div>` : '';
    weatherBodyHtml = `${wNowHtml(wHero)}${strip}`;
  }
  const wUpdated = outlook.at ? timeAgo(new Date(outlook.at * 1000).toISOString()) : '';
  const wStatus = ui.weatherBusy ? 'Updating…' : ui.weatherError ? ui.weatherError : [wUpdated ? `Updated ${wUpdated}` : '', outlook.live ? (outlook.provider || 'Live') : 'Demo data'].filter(Boolean).join(' · ');
  const wAlertHtml = outlook.alerts && outlook.alerts.length
    ? `<div class="w-alert" title="${esc(outlook.alerts.map((a) => a.headline).join(' | '))}">⚠ <b>${esc(outlook.alerts[0].event)}</b><span>${esc(cut(outlook.alerts[0].headline, 84))}</span></div>`
    : '';
  const weatherCard = tileCard('weather', {
    body: `${outlook.place ? `<div class="dash-weather-sub weather-top"><b>${esc(outlook.place.name)}</b><span class="w-live-badge${outlook.live ? ' live' : ''}" title="${outlook.live ? 'Live weather from Open-Meteo' : 'Offline demo data'}"><i class="w-live-dot" aria-hidden="true"></i>${outlook.live ? 'Live' : 'Demo'}</span><span class="hint weather-status" title="${esc(wStatus)}">${esc(wStatus)}</span></div>` : ''}
      ${wAlertHtml}
      ${weatherBodyHtml}`,
  });

  /* Needed list tile */
  const neededAll = normalizeNeeded(state.needed);
  const neededSum = neededSummary(neededAll);
  const kindFilter = NEEDED_KINDS.includes(ui.neededKind) ? ui.neededKind : 'all';
  const neededViewList = Array.isArray(ui.neededViews) ? ui.neededViews : [];
  const activeNeededView = neededViewList.find((v) => v.id === ui.neededView) || null;
  const catFilter = Array.isArray(ui.neededCats) ? ui.neededCats.filter((id) => neededAll.categories.some((c) => c.id === id)) : [];
  const neededScoped = catFilter.length ? filterNeededByCategories(neededAll, catFilter) : neededAll;
  const neededScopedSum = catFilter.length ? neededSummary(neededScoped) : neededSum;
  const neededNorm = kindFilter === 'all' ? neededScoped : filterNeededByKind(neededScoped, kindFilter);
  const neededCats = kindFilter === 'all' ? neededNorm.categories : neededNorm.categories.filter((c) => c.items.length);
  const defaultKind = kindFilter === 'all' ? 'buy' : kindFilter;
  const kindOptionsHtml = (selected) => NEEDED_KINDS.map((k) => `<option value="${k}"${k === selected ? ' selected' : ''}>${esc(NEEDED_KIND_LABELS[k])}</option>`).join('');
  const neededGroupOptions = (selected) => neededAll.categories.map((c) => `<option value="${esc(c.id)}"${c.id === selected ? ' selected' : ''}>${esc(c.name)}</option>`).join('');
  const kindChips = [`<button type="button" class="needed-chip${kindFilter === 'all' ? ' on' : ''}" data-act="needed-filter" data-kind="all" aria-pressed="${kindFilter === 'all'}">All <b>${neededScopedSum.open}</b></button>`]
    .concat(NEEDED_KINDS.map((k) => `<button type="button" class="needed-chip needed-chip-${k}${kindFilter === k ? ' on' : ''}" data-act="needed-filter" data-kind="${k}" aria-pressed="${kindFilter === k}">${esc(NEEDED_KIND_LABELS[k])} <b>${neededScopedSum.kinds[k].open}</b></button>`)).join('');
  const neededRowHtml = (catId, item, groupName = '') => `<button type="button" class="needed-check" data-act="needed-toggle" data-cat="${esc(catId)}" data-id="${esc(item.id)}" aria-pressed="${item.done ? 'true' : 'false'}" aria-label="${item.done ? 'Mark not needed' : 'Mark needed'}">${item.done ? icon('check', 11) : ''}</button>
          <div class="needed-main">
            <div class="needed-line"><span class="needed-text">${esc(item.text)}</span><span class="needed-kind kind-${esc(item.kind)}">${esc(neededKindLabel(item.kind))}</span>${groupName ? `<span class="needed-group-tag">${esc(groupName)}</span>` : ''}</div>
            ${item.note ? `<small class="needed-note">${esc(item.note)}</small>` : ''}
          </div>`;
  const neededCatHtml = (cat, index) => {
    const openCount = cat.items.filter((i) => !i.done).length;
    const itemRows = cat.items.length
      ? cat.items.map((item) => {
        const editKey = `${cat.id}:${item.id}`;
        if (ui.neededItemEdit === editKey) {
          return `<form class="needed-item-edit" data-form="needed-edit-item" data-cat="${esc(cat.id)}" data-id="${esc(item.id)}">
            <input class="input small" name="text" value="${esc(item.text)}" maxlength="120" required aria-label="Item text" />
            <select class="input small" name="group" aria-label="Group">${neededGroupOptions(cat.id)}</select>
            <select class="input small" name="kind" aria-label="Reminder type">${kindOptionsHtml(item.kind)}</select>
            <input class="input small" name="note" value="${esc(item.note || '')}" placeholder="Note (optional)" maxlength="240" aria-label="Item note" />
            <div class="needed-edit-foot"><button type="submit" class="btn small primary">Save</button><button type="button" class="btn small" data-act="needed-cancel-edit">Cancel</button></div>
          </form>`;
        }
        return `<div class="needed-item${item.done ? ' done' : ''}">
          ${neededRowHtml(cat.id, item)}
          <div class="needed-item-acts">
            <button type="button" class="needed-edit" data-act="needed-edit-item" data-cat="${esc(cat.id)}" data-id="${esc(item.id)}" aria-label="Edit ${esc(item.text)}" title="Edit item">${icon('edit', 11)}</button>
            <button type="button" class="needed-del" data-act="needed-del-item" data-cat="${esc(cat.id)}" data-id="${esc(item.id)}" aria-label="Remove ${esc(item.text)}" title="Remove item">${icon('close', 11)}</button>
          </div>
        </div>`;
      }).join('')
      : `<div class="hint needed-empty">${kindFilter === 'all' ? 'No items yet.' : `No ${esc(neededKindLabel(kindFilter).toLowerCase())} items.`}</div>`;
    const isOpen = ui.neededOpen && typeof ui.neededOpen[cat.id] === 'boolean' ? ui.neededOpen[cat.id] : (kindFilter !== 'all' ? true : index === 0);
    const catEditing = ui.neededCatEdit === cat.id;
    return `<details class="needed-cat" data-needed-cat="${esc(cat.id)}"${isOpen ? ' open' : ''}>
      <summary data-act="needed-cat-toggle" data-cat="${esc(cat.id)}"><b>${esc(cat.name)}</b><span class="needed-count">${openCount} open</span></summary>
      ${catEditing ? `<form class="needed-rename" data-form="needed-rename-cat" data-cat="${esc(cat.id)}">
        <input class="input small" name="name" value="${esc(cat.name)}" maxlength="60" required aria-label="Category name" />
        <button type="submit" class="btn small primary">Save</button>
        <button type="button" class="btn small" data-act="needed-cancel-edit">Cancel</button>
      </form>` : ''}
      <div class="needed-items">${itemRows}
        <form class="needed-add" data-form="needed-item" data-cat="${esc(cat.id)}">
          <input class="input small" name="text" placeholder="Add item…" maxlength="120" autocomplete="off" aria-label="Add item to ${esc(cat.name)}" required />
          <select class="input small needed-group-select" name="group" aria-label="Group for new item">${neededGroupOptions(cat.id)}</select>
          <select class="input small needed-kind-select" name="kind" aria-label="Reminder type for new item">${kindOptionsHtml(defaultKind)}</select>
          <button type="submit" class="btn small" aria-label="Add item">${icon('plus', 11)}</button>
        </form>
      </div>
      <div class="needed-cat-foot">
        <button type="button" class="needed-tool" data-act="needed-edit-cat" data-cat="${esc(cat.id)}" aria-label="Rename ${esc(cat.name)}" title="Rename category">${icon('edit', 11)}</button>
        <button type="button" class="needed-tool" data-act="needed-move-cat" data-cat="${esc(cat.id)}" data-dir="-1" aria-label="Move ${esc(cat.name)} up" title="Move category up">↑</button>
        <button type="button" class="needed-tool" data-act="needed-move-cat" data-cat="${esc(cat.id)}" data-dir="1" aria-label="Move ${esc(cat.name)} down" title="Move category down">↓</button>
        <button type="button" class="card-link" data-act="needed-clear-done" data-cat="${esc(cat.id)}">Clear done</button>
        <button type="button" class="card-link" data-act="needed-del-cat" data-cat="${esc(cat.id)}">Remove</button>
      </div>
    </details>`;
  };
  const neededViewChips = neededViewList.map((view) => {
    const on = Boolean(activeNeededView && activeNeededView.id === view.id);
    return `<span class="needed-view-pill${on ? ' on' : ''}">
      <button type="button" class="needed-view-btn" data-act="needed-view-open" data-id="${esc(view.id)}" aria-pressed="${on}">${esc(view.name)}</button>
      <button type="button" class="needed-view-x" data-act="needed-view-del" data-id="${esc(view.id)}" aria-label="Delete view ${esc(view.name)}" title="Delete view">${icon('close', 10)}</button>
    </span>`;
  }).join('');
  const viewFormCats = catFilter.length ? catFilter : neededAll.categories.map((c) => c.id);
  const neededViewsHtml = `<div class="needed-views" role="group" aria-label="Named Needed views">
      <button type="button" class="needed-view-all${!activeNeededView ? ' on' : ''}" data-act="needed-view-clear" aria-pressed="${!activeNeededView}">All</button>
      ${neededViewChips}
      <button type="button" class="needed-view-save-toggle card-link" data-act="needed-view-new-toggle" aria-expanded="${Boolean(ui.neededViewEdit)}">${icon(ui.neededViewEdit ? 'close' : 'plus', 11)} ${ui.neededViewEdit ? 'Close view form' : 'Save view'}</button>
    </div>
    ${ui.neededViewEdit ? `<form class="needed-view-form" data-form="needed-view-save">
      <div class="needed-view-form-row">
        <input class="input small" name="name" value="${esc(activeNeededView ? activeNeededView.name : '')}" placeholder="View name, e.g. Shopping" maxlength="40" required autocomplete="off" aria-label="View name" />
        <select class="input small" name="kind" aria-label="View reminder type">
          <option value="all"${kindFilter === 'all' ? ' selected' : ''}>All types</option>
          ${NEEDED_KINDS.map((k) => `<option value="${k}"${kindFilter === k ? ' selected' : ''}>${esc(NEEDED_KIND_LABELS[k])}</option>`).join('')}
        </select>
        <button type="submit" class="btn small primary">${icon('check', 11)} Save view</button>
        <button type="button" class="btn small" data-act="needed-view-cancel">Cancel</button>
      </div>
      <span class="hint">Pick the groups to include. Shopping can keep groceries and paper goods; Errands can keep school and computer items.</span>
      <div class="needed-view-cats">${neededAll.categories.map((c) => `<label class="needed-view-cat"><input type="checkbox" name="cats" value="${esc(c.id)}"${viewFormCats.includes(c.id) ? ' checked' : ''} /> ${esc(c.name)}</label>`).join('')}</div>
    </form>` : ''}`;
  const neededFlat = neededFlatItems(neededScoped, kindFilter);
  const grandOpen = !(ui.neededOpen && ui.neededOpen.__all === false);
  const neededGrandHtml = neededFlat.length
    ? `<details class="needed-grand" aria-label="All needed items"${grandOpen ? ' open' : ''}>
        <summary class="needed-grand-head" data-act="needed-grand-toggle"><b>All items</b><span class="needed-count">${neededFlat.filter((i) => !i.done).length} open · ${neededFlat.length} total</span></summary>
        <div class="needed-grand-list">${neededFlat.map((item) => `<div class="needed-item${item.done ? ' done' : ''}">${neededRowHtml(item.categoryId, item, item.categoryName)}</div>`).join('')}</div>
      </details>`
    : '';
  const printLayout = normalizeNeededPrintLayout(ui.neededLayout);
  const bulkCats = activeNeededView && catFilter.length ? neededAll.categories.filter((c) => catFilter.includes(c.id)) : neededAll.categories;
  const bulkAddHtml = bulkCats.length ? `<details class="needed-bulk">
        <summary>${icon('plus', 11)} Bulk add items</summary>
        <form class="needed-bulk-form" data-form="needed-bulk-add">
          <textarea class="input small" name="text" rows="3" placeholder="One item per line. Add a type like “buy: Milk” or “get: Shampoo” if you like." maxlength="2000" aria-label="Items to add, one per line" required></textarea>
          <div class="needed-bulk-row">
            <select class="input small" name="cat" aria-label="Category for the new items">${bulkCats.map((c) => `<option value="${esc(c.id)}"${c.id === (catFilter[0] || bulkCats[0].id) ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select>
            <select class="input small" name="kind" aria-label="Default reminder type">${kindOptionsHtml(defaultKind)}</select>
            <button type="submit" class="btn small primary">${icon('plus', 11)} Add items</button>
          </div>
          <span class="hint">${activeNeededView ? `Adds to ${esc(activeNeededView.name)} groups.` : 'Adds to the chosen category.'} Blank lines and lines starting with # are skipped.</span>
        </form>
      </details>` : '';
  const printLayoutHtml = `<label class="needed-print-layout"><span>Print layout</span>
        <select class="input small" data-needed-layout aria-label="Print layout for the Needed list">${NEEDED_PRINT_LAYOUTS.map((id) => `<option value="${id}"${id === printLayout ? ' selected' : ''}>${esc(NEEDED_PRINT_LAYOUT_LABELS[id])}</option>`).join('')}</select>
      </label>`;
  const neededCard = tileCard('needed', {
    meta: `<span class="needed-meta">${activeNeededView ? `${esc(activeNeededView.name)} · ` : ''}${neededScopedSum.open} open · ${neededScopedSum.categories} lists</span>`,
    links: [
      { label: 'Print', icon: 'notes', act: 'needed-print' },
      { label: 'Share', icon: 'send', act: 'needed-share' },
    ],
    body: `<div class="dash-scroll needed-scroll">
      <div class="needed-filter" role="group" aria-label="Filter needed items by reminder type">${kindChips}</div>
      ${neededViewsHtml}
      <div class="needed-tools-row">${printLayoutHtml}</div>
      ${bulkAddHtml}
      ${neededGrandHtml}
      ${neededCats.map((cat, i) => neededCatHtml(cat, i)).join('') || `<div class="empty needed-empty-filter">${activeNeededView ? `No items in ${esc(activeNeededView.name)} yet.` : kindFilter === 'all' ? 'No categories yet. Add one below.' : `No items marked ${esc(neededKindLabel(kindFilter))} yet.`}</div>`}
      <form class="needed-add needed-add-cat" data-form="needed-cat">
        <input class="input small" name="name" placeholder="New category (groceries, gym…)" maxlength="60" autocomplete="off" aria-label="New needed category" required />
        <button type="submit" class="btn small">${icon('plus', 11)} Add category</button>
      </form>
    </div>`,
  });

  // Launch tiles for the pages added today: live facts plus a one-click open.
  const life = state.lifestyle;
  const yearKey = todayKey.slice(0, 4);
  // Each launch tile body holds facts only. The shell (title, icon, Open
  // link, Open button and nav target) comes from the shared widget registry.
  const launchCard = (id, { meta = '', inner = '' } = {}) => {
    const w = registryWidget(id);
    const nav = w.nav;
    return tileCard(id, {
      meta,
      links: [{ label: 'Open', icon: 'right', nav, title: `Open ${w.title}` }],
      body: `<div class="dash-scroll launch-body">\n${inner}\n<button type="button" class="btn small primary block launch-open" data-nav="${esc(nav)}">${icon(w.icon, 13)} Open ${esc(w.title.toLowerCase())}</button>\n</div>`,
    });
  };
  const launchBar = (pct) => `<div class="launch-bar" aria-hidden="true"><i style="width:${Math.max(0, Math.min(100, pct))}%"></i></div>`;
  const launchLinks = (rows) => rows.length ? `<div class="launch-links">${rows.join('')}</div>` : '';

  const yg = yearlyGoalsFor(life, yearKey);
  const ygAreas = GOAL_AREAS.filter((a) => yg.areas[a.id].trim()).length;
  const yearlyGoalsCard = launchCard('yearlyGoals', {
    meta: `<span class="hint">${esc(yearKey)}</span>`,
    inner: `<div class="launch-stat"><b>${esc(yg.word || '—')}</b><small>Word for ${esc(yearKey)}</small></div>
      <p class="launch-line">${esc(yg.feel || 'Pick how you want to feel this year.')}</p>
      <div class="launch-pills"><span class="launch-pill">${ygAreas} of ${GOAL_AREAS.length} areas set</span></div>`,
  });

  const yr = yearlyReviewFor(life, yearKey);
  const yrWins = yr.accomplishments.filter((x) => x.trim()).length;
  const yrRef = REVIEW_FIELDS.filter((f) => yr[f].trim()).length;
  const yrGoals = REVIEW_GOALS.filter((g) => yr.goals[g.id].trim()).length;
  const yrTotal = yr.accomplishments.length + REVIEW_FIELDS.length + REVIEW_GOALS.length;
  const yearlyReviewCard = launchCard('yearlyReview', {
    meta: `<span class="hint">${esc(yearKey)}</span>`,
    inner: `<div class="launch-stat"><b>${yrWins}</b><small>of ${yr.accomplishments.length} wins</small></div>
      <p class="launch-line">${yrRef} of ${REVIEW_FIELDS.length} reflection prompts · ${yrGoals} of ${REVIEW_GOALS.length} goals for next year</p>
      ${launchBar(((yrWins + yrRef + yrGoals) / yrTotal) * 100)}`,
  });

  const letter = letterFor(life);
  const letterDays = daysUntil(letter.openOn, todayKey);
  const letterWords = noteWordCount(letter.body);
  const letterWhen = letter.openOn ? formatDayMonth(letter.openOn, true) : '—';
  const letterUnit = letterDays === null ? 'Pick an open date' : letterDays > 0 ? `${letterDays} days to go` : letterDays === 0 ? 'Open today' : 'Ready to read';
  const letterCard = launchCard('letter', {
    meta: `<span class="hint">${letterWords} ${letterWords === 1 ? 'word' : 'words'}</span>`,
    inner: `<div class="launch-stat"><b>${esc(letterWhen)}</b><small>${esc(letterUnit)}</small></div>
      <p class="launch-line">${letterWords ? 'A note from you to your future self.' : 'Write a note to your future self.'}</p>`,
  });

  const rs = booksSummary(life);
  const readingListCard = launchCard('readingList', {
    meta: `<span class="hint">${rs.reading} reading</span>`,
    inner: `<div class="launch-stat"><b>${rs.total}</b><small>books on the list</small></div>
      <p class="launch-line">${rs.reading} reading · ${rs.finished} finished · ${rs.toread} to read</p>
      <div class="launch-pills"><span class="launch-pill">Average rating ${rs.avgRating ? rs.avgRating.toFixed(1) : '—'} of 5</span></div>`,
  });

  const bs = bucketSummary(life);
  const bucketPct = bs.total ? Math.round((bs.done / bs.total) * 100) : 0;
  const bucketListCard = launchCard('bucketList', {
    meta: `<span class="hint">${bucketPct}%</span>`,
    inner: `<div class="launch-stat"><b>${bs.done}</b><small>of ${bs.total} done</small></div>
      <p class="launch-line">${bs.open} ${bs.open === 1 ? 'thing' : 'things'} still to try.</p>
      ${launchBar(bucketPct)}`,
  });

  const up = upcomingDates(life, todayKey);
  const nextDate = up[0];
  const birthdaysCard = launchCard('birthdays', {
    meta: `<span class="hint">${up.length} ${up.length === 1 ? 'date' : 'dates'}</span>`,
    inner: `<div class="launch-stat"><b>${nextDate ? nextDate.days : '—'}</b><small>${nextDate ? `days to ${esc(cut(nextDate.name, 22))}` : 'No dates yet'}</small></div>
      <p class="launch-line">${nextDate ? `${esc(nextDate.name)} · ${esc(formatDayMonth(nextDate.next, true))}` : 'Add birthdays and important dates.'}</p>
      ${up[1] ? `<p class="launch-line">Next: ${esc(up[1].name)} in ${up[1].days} days</p>` : ''}`,
  });

  const sc = selfcareSummary(life, todayKey);
  const scPct = sc.items ? Math.round((sc.todayDone / sc.items) * 100) : 0;
  const selfCareCard = launchCard('selfCare', {
    meta: `<span class="hint">Today</span>`,
    inner: `<div class="launch-stat"><b>${sc.todayDone}</b><small>of ${sc.items} done today</small></div>
      <p class="launch-line">${sc.weekTicks} ticks this week · ${sc.perfectDays} perfect ${sc.perfectDays === 1 ? 'day' : 'days'}</p>
      ${launchBar(scPct)}`,
  });

  const cl = cleaningSummary(life);
  const clPct = cl.total ? Math.round((cl.done / cl.total) * 100) : 0;
  const cleaningCard = launchCard('cleaning', {
    meta: `<span class="hint">${cl.areas} areas</span>`,
    inner: `<div class="launch-stat"><b>${cl.open}</b><small>tasks left</small></div>
      <p class="launch-line">${cl.done} of ${cl.total} ticked off.</p>
      ${launchBar(clPct)}`,
  });

  const gr = grocerySummary(life);
  const grPct = gr.total ? Math.round((gr.done / gr.total) * 100) : 0;
  const groceryCard = launchCard('grocery', {
    meta: `<span class="hint">${gr.total} items</span>`,
    inner: `<div class="launch-stat"><b>${gr.open}</b><small>to buy</small></div>
      <p class="launch-line">${gr.done} bought of ${gr.total}.</p>
      ${launchBar(grPct)}`,
  });

  const bl = billsSummary(life);
  const billsCard = launchCard('bills', {
    meta: `<span class="hint">${bl.paidCount} of ${bl.paidCount + bl.unpaidCount} paid</span>`,
    inner: `<div class="launch-stat"><b>£${bl.unpaid.toFixed(2)}</b><small>left to pay</small></div>
      <p class="launch-line">£${bl.paid.toFixed(2)} paid of £${bl.total.toFixed(2)} this month.</p>`,
  });

  const pp = normalizePlannerPages(state.plannerPages);
  const cpRows = pp.custom.slice(0, 4).map((p) => `<button type="button" class="launch-link" data-act="planner-open-custom" data-id="${esc(p.id)}" title="Open ${esc(p.title)}"><span>${esc(cut(p.title, 24))}</span><small>${esc(customTemplate(p.template).label)}</small></button>`);
  const customPagesCard = launchCard('customPages', {
    meta: `<span class="hint">${pp.custom.length} ${pp.custom.length === 1 ? 'page' : 'pages'}</span>`,
    inner: `<div class="launch-stat"><b>${pp.custom.length}</b><small>${pp.custom.length === 1 ? 'custom page' : 'custom pages'}</small></div>
      ${cpRows.length ? launchLinks(cpRows) : '<p class="launch-line">Add your own page with a template, paper, border and accent.</p>'}`,
  });

  const ntRows = ['cornell', 'lecture', 'meeting'].map((id) => {
    const t = NOTE_TEMPLATES.find((x) => x.id === id);
    return `<button type="button" class="launch-link" data-act="note-template-new" data-template="${esc(id)}" title="Start ${esc(t.label)}"><span>${esc(t.label)}</span><small>Start</small></button>`;
  });
  const noteTemplatesCard = launchCard('noteTemplates', {
    meta: `<span class="hint">${NOTE_TEMPLATES.length} templates</span>`,
    inner: `<div class="launch-stat"><b>${NOTE_TEMPLATES.length}</b><small>ready-made templates</small></div>
      ${launchLinks(ntRows)}`,
  });

  const allNotes = sortNotes(state.notes || []);
  const noteRows = allNotes.slice(0, 3).map((n) => `<button type="button" class="launch-link" data-act="note-open" data-id="${esc(n.id)}" title="Open ${esc(n.title || 'Untitled note')}"><span>${esc(cut(n.title || 'Untitled note', 26))}</span>${n.pin ? '<small>Pinned</small>' : ''}</button>`);
  const notesCard = launchCard('notes', {
    meta: `<span class="hint">${allNotes.length} ${allNotes.length === 1 ? 'note' : 'notes'}</span>`,
    inner: `<div class="launch-stat"><b>${allNotes.length}</b><small>notes</small></div>
      ${noteRows.length ? launchLinks(noteRows) : '<p class="launch-line">Write your first note.</p>'}`,
  });

  const sl = sleepSummary(state.healthTrackers, todayKey);
  const wa = waterSummary(state.healthTrackers, todayKey);
  const mo = moodSummary(state.healthTrackers, todayKey);
  const moodWord = mo.avgToday ? (MOOD_LABELS[Math.round(mo.avgToday) - 1] || String(mo.avgToday)) : '—';
  const healthTrackersCard = launchCard('healthTrackers', {
    meta: `<span class="hint">Today</span>`,
    inner: `<div class="launch-stat"><b>${sl.lastNight || '—'}</b><small>hours of sleep</small></div>
      <p class="launch-line">Water ${wa.today} of ${wa.target} glasses · Mood ${esc(moodWord)}</p>`,
  });

  const todayJournal = journalEntriesFor(state.life || {}, todayKey);
  const journal = journalStreak(state.life || {}, todayKey);
  const journalCard = launchCard('journal', {
    meta: `<span class="hint">${journal.current ? `${journal.current}-day streak` : 'Daily diary'}</span>`,
    inner: `<div class="launch-stat"><b>${todayJournal.length}</b><small>${todayJournal.length === 1 ? 'note today' : 'notes today'}</small></div>
      <p class="launch-line">${todayJournal.length ? esc(cut(todayJournal[0].title, 44)) : 'No note for today yet. Add one from the diary.'}</p>
      <div class="launch-pills"><span class="launch-pill">Journal streak: ${pl(journal.current, 'day')}</span></div>`,
  });

  const widgetCards = {
    library: libraryCard,
    ideas: ideasCard,
    plan: planCard,
    due: dueNextCard,
    calendarMini: miniCard,
    calendarMonth: monthCard,
    history: historyCard,
    timer: timerCard,
    cards: cardsCard,
    pulse: pulseCard,
    capture: captureCard,
    calculator: calculatorCard,
    todos: todosCard,
    loose: looseCard,
    checklists: checklistsCard,
    needed: neededCard,
    emails: emailsCard,
    timeDate: clockCard,
    weather: weatherCard,
    yearlyGoals: yearlyGoalsCard,
    yearlyReview: yearlyReviewCard,
    letter: letterCard,
    readingList: readingListCard,
    bucketList: bucketListCard,
    birthdays: birthdaysCard,
    selfCare: selfCareCard,
    cleaning: cleaningCard,
    grocery: groceryCard,
    bills: billsCard,
    customPages: customPagesCard,
    noteTemplates: noteTemplatesCard,
    notes: notesCard,
    healthTrackers: healthTrackersCard,
    journal: journalCard,
  };
  // Every registry widget renders in registry order.
  const widgetMap = Object.fromEntries(WIDGET_REGISTRY.map((w) => [w.id, widgetCards[w.id] || '']));
  for (const stack of DASH_STACKS) {
    const active = ui.stackTabs && stack.children.includes(ui.stackTabs[stack.id]) ? ui.stackTabs[stack.id] : stack.children[0];
    const tabs = stack.tabs.map((t) => `<button type="button" role="tab" class="tile-stack-tab${t.id === active ? ' on' : ''}" data-act="stack-tab" data-stack="${stack.id}" data-tab="${t.id}" aria-selected="${t.id === active ? 'true' : 'false'}">${esc(t.label)}</button>`).join('');
    const panes = stack.children.map((id) => `<div class="tile-stack-pane${id === active ? ' on' : ''}" data-stack-pane="${id}" role="tabpanel">${widgetMap[id] || ''}</div>`).join('');
    widgetMap[stack.id] = tileCard(stack.id, {
      title: stack.title,
      icon: stack.icon,
      cardClass: 'dash-stack-card',
      meta: `<div class="tile-stack-tabs" role="tablist" aria-label="${esc(stack.title)} tabs">${tabs}</div>`,
      body: `<div class="tile-stack-panes">${panes}</div>`,
    });
  }
  const slideCount = layout.slides;
  const slideIndex = clamp(Number(ui.dashSlide) || 0, 0, slideCount - 1);
  const hidden = missingWidgets(layout);
  const paneHtml = (pageIndex) => {
    const ids = layout.pages[pageIndex] || [];
    const widgets = ids.map((id) => {
      const def = widgetDef(id);
      if (!def) return null;
      const size = widgetSize(layout, id);
      const html = widgetMap[id] || (def.custom ? builderDocCard(id, tileDensity(size.w)) : '');
      return { def, size, html };
    }).filter((w) => w && w.def && w.html);
    const gridHtml = widgets.length
      ? widgets.map(({ def, size, html }) => {
        const expanded = ui.expandedTile === def.id;
        return `<div class="dash-widget w-${size.w}${expanded ? ' is-expanded' : ''}" data-widget="${def.id}" data-w="${size.w}" data-h="${size.h}" data-density="${tileDensity(size.w)}" style="--tile-w:${size.w}">${expanded ? `<button type="button" class="tile-expand-close" data-act="tile-expand" data-widget="${def.id}" aria-label="Collapse tile" title="Collapse tile">${icon('close', 12)}</button>` : ''}${html}</div>`;
      }).join('')
      : '<div class="empty dash-empty">This screen is empty. Open <b>Edit layout</b> to add widgets.</div>';
    const on = pageIndex === slideIndex;
    return `<div class="dash-pane${on ? ' on' : ''}" id="dash-pane-${pageIndex}" data-pane="${pageIndex}" role="tabpanel" aria-labelledby="dash-dot-${pageIndex}"${on ? '' : ' aria-hidden="true" inert'}>
      <div class="dash-grid">${gridHtml}</div>
    </div>`;
  };
  const panesHtml = Array.from({ length: slideCount }, (_, i) => paneHtml(i)).join('');
  const dashDots = slideCount > 1 ? Array.from({ length: slideCount }, (_, i) => {
    const on = i === slideIndex;
    return `<button type="button" role="tab" id="dash-dot-${i}" aria-controls="dash-pane-${i}" aria-selected="${on ? 'true' : 'false'}" aria-label="Screen ${i + 1} of ${slideCount}" class="dash-dot${on ? ' on' : ''}" data-act="dash-slide" data-slide="${i}" tabindex="${on ? '0' : '-1'}"><span class="dash-dot-mark"></span></button>`;
  }).join('') : '';
  const quickActions = `<div class="page-actions dash-quick-actions">
    ${cardsDueTotal ? `<button type="button" class="btn small" data-act="review-due">${icon('cards', 13)} Review ${cardsDueTotal} due</button>` : ''}
    ${coverButton}
    <button type="button" class="btn small" data-act="open-history">${icon('clock', 13)} Full history</button>
  </div>`;
  const dashHeadActions = `<div class="dash-nav page-actions dash-head-actions">
    ${statGroupToggle}
    ${slideCount > 1 ? `<div class="dash-step-btns" role="group" aria-label="Dashboard screens">
      <button type="button" class="icon-btn tiny dash-arrow dash-step-btn" data-act="dash-prev" aria-label="Previous screen" title="Previous screen"${slideIndex === 0 ? ' disabled' : ''}>${icon('left', 15)}</button>
      <button type="button" class="icon-btn tiny dash-arrow dash-step-btn" data-act="dash-next" aria-label="Next screen" title="Next screen"${slideIndex === slideCount - 1 ? ' disabled' : ''}>${icon('right', 15)}</button>
    </div>` : ''}
    <button type="button" class="btn small dash-needed-btn" data-act="needed-jump" title="Show the Needed list tile">${icon('check', 12)} <span>Needed</span></button>
    <button type="button" class="btn small dash-focus-btn${ui.focusMode ? ' primary' : ''}" data-act="dash-focus" aria-pressed="${ui.focusMode ? 'true' : 'false'}" title="One screen with only the highest-priority tiles">${icon('target', 12)} <span>${ui.focusMode ? 'Exit focus' : 'Focus'}</span></button>
    <button type="button" class="btn small dash-stats-btn" data-act="stat-edit" title="Edit top tile connections" aria-label="Edit top tile connections">${icon('link', 12)} <span class="dash-stats-label">Edit tiles</span></button>
    <button type="button" class="btn small dash-edit-btn${ui.dashEdit ? ' primary' : ''}" data-act="dash-edit" aria-pressed="${ui.dashEdit ? 'true' : 'false'}">${icon('edit', 13)} ${ui.dashEdit ? 'Done' : 'Edit layout'}</button>
  </div>`;

  const editPanel = ui.dashEdit ? `<div class="dash-edit-panel card">
    <div class="dash-edit-row">
      <span class="dash-edit-label">Screens</span>
      <div class="seg dash-slide-count" role="group" aria-label="Number of dashboard screens">
        ${[1, 2, 3].map((n) => `<button type="button" aria-pressed="${slideCount === n ? 'true' : 'false'}" class="${slideCount === n ? 'on' : ''}" data-act="dash-slides" data-count="${n}">${n} ${n === 1 ? 'screen' : 'screens'}</button>`).join('')}
      </div>
      <span class="hint">Swipe, tap the arrows above the stats or tap the page dots to move between screens. Extra widgets move to the last screen when you reduce the count.</span>
      <button type="button" class="card-link dash-reset" data-act="tile-builder-open">Tile builder</button>
      <button type="button" class="card-link dash-reset" data-act="tile-templates-open">Tile templates</button>
      <button type="button" class="card-link dash-reset" data-act="dash-tidy" title="Stretch tiles on this screen to fill empty gaps">Tidy screen</button>
      <button type="button" class="card-link dash-reset" data-act="dash-smart-tidy" title="Sort this screen by priority and fill empty gaps">Smart tidy</button>
      ${hasTidySnapshot(slideIndex) ? `<button type="button" class="card-link dash-reset" data-act="dash-restore-tidy" title="Restore the last smart tidy for this screen">Restore tidy</button>` : ''}
      <button type="button" class="card-link dash-reset" data-act="dash-reset">Reset layout</button>
    </div>
    <div class="dash-edit-row">
      <span class="dash-edit-label">Add widgets</span>
      <div class="dash-add-list">${hidden.length ? hidden.map((w) => `<button type="button" class="btn small" data-act="dash-add-widget" data-widget="${w.id}">${icon('plus', 12)} ${esc(w.title)}</button>`).join('') : '<span class="hint">All widgets are on your screens.</span>'}</div>
    </div>
    <div class="dash-edit-row">
      <span class="dash-edit-label">Stacks</span>
      <div class="dash-add-list">${availableStacks(layout).length ? availableStacks(layout).map((s) => `<button type="button" class="btn small" data-act="dash-add-stack" data-stack="${s.id}">${icon('plus', 12)} ${esc(s.title)}</button>`).join('') : '<span class="hint">All stacks are on your screens.</span>'}</div>
    </div>
    <div class="dash-edit-row">
      <span class="dash-edit-label">Profiles</span>
      <div class="dash-add-list">
        ${PROFILE_IDS.map((id) => `<button type="button" class="btn small" data-act="dash-profile-load" data-profile="${id}">${esc(PROFILE_LABELS[id])}</button>`).join('')}
        <select class="input small" data-profile-select aria-label="Profile to save">${PROFILE_IDS.map((id) => `<option value="${id}">${esc(PROFILE_LABELS[id])}</option>`).join('')}</select>
        <button type="button" class="btn small" data-act="dash-profile-save">Save current</button>
      </div>
    </div>
    <p class="hint dash-edit-note">Drag any tile or its grip to place it. Drag the bottom-right corner to resize it. Drop a tile on a screen dot to move it to that screen. The gear on each tile opens its settings. Layout is saved for this browser.</p>
  </div>` : '';

  return `<div class="today-page dash-page${ui.dashEdit ? ' dash-editing' : ''}">
    <div class="dash-head">
      <div class="page-head ag-head ag-head-slim">
        <div class="dash-pager">
          ${slideCount > 1 ? `<div class="dash-dots" role="tablist" aria-label="Dashboard screens">${dashDots}</div>` : ''}
          <span class="dash-count" aria-live="polite">Screen ${slideIndex + 1} of ${slideCount}</span>
        </div>
        <div class="dash-greeting" title="Your dashboard · ${esc(subBits.join(' · '))} · ${focusToday} focus min today">
          <h1 class="page-title">${esc(greetingFor(new Date()))}, ${esc(firstName)}</h1>
          <div class="ag-info" role="group" aria-label="Today in short">
            <div class="ag-info-col">
              <span class="ag-info-label">Today</span>
              <b class="ag-info-main">${doneToday}/${todaysPlan.length} done</b>
              <span class="ag-info-sub">${overdue ? `${overdue} overdue` : 'none overdue'} · ${tomorrow} tomorrow</span>
            </div>
            <div class="ag-info-col">
              <span class="ag-info-label">Study</span>
              <b class="ag-info-main">${focusToday}m focus</b>
              <span class="ag-info-sub">${focusPct}% goal · ${streak} ${streak === 1 ? 'day' : 'days'}</span>
            </div>
            <div class="ag-info-col">
              <span class="ag-info-label">Library</span>
              <b class="ag-info-main">${libSummary.cards} cards</b>
              <span class="ag-info-sub">${libSummary.inbox} inbox · ${cardsDueTotal} due</span>
            </div>
          </div>
        </div>
        ${dashHeadActions}
      </div>
      <div class="dash-stats-scroll" data-dash-stats data-stat-group="${statGroup}">
        <div class="dash-stats-view" id="dash-stats-view" data-dash-stats-view tabindex="0" role="group" aria-label="Stat tiles. Scroll or swipe left and right.">${stats}</div>
        <div class="dash-stats-nav" role="group" aria-label="Stat tile pages">
          <button type="button" class="dash-stats-step dash-stats-prev" data-act="dash-stats-prev" aria-label="Show earlier tiles" title="Show earlier tiles">${icon('left', 14)}</button>
          <button type="button" class="dash-stats-step dash-stats-next" data-act="dash-stats-next" aria-label="Show more tiles" title="Show more tiles">${icon('right', 14)}</button>
        </div>
      </div>
      ${quickActions}
      <form class="dash-command-bar" data-form="quick-command">
        <span class="dash-command-ico" aria-hidden="true">${icon('spark', 14)}</span>
        <input class="input small" name="command" placeholder="Quick add: !task  #note  thought  ?search" aria-label="Quick command" autocomplete="off" spellcheck="false" />
        <button type="submit" class="btn small">Go</button>
      </form>
    </div>
    ${editPanel}
    <div class="dash-viewport" data-dash-viewport data-slide="${slideIndex}" data-slides="${slideCount}" aria-label="Dashboard screen ${slideIndex + 1} of ${slideCount}">
      <div class="dash-track" style="--dash-index:${slideIndex}">${panesHtml}</div>
    </div>
    <div class="dash-foot-hint"><span class="hint">${slideCount > 1 ? 'Swipe left or right, tap the arrows above the stats or tap the page dots to move between screens. Each screen keeps its place.' : 'One screen. Use Edit layout to add screens or change widgets.'} Layout is saved for this browser.</span></div>
  </div>`;
}

export function viewLibrary(ctx) {
  return viewToday({ ...ctx, ui: { ...ctx.ui, libFocus: true } });
}

/* ------------------------------------------------------------- daily page */

export function viewDaily(ctx) {
  const { state, ui, todayKey } = ctx;
  const selected = dayKeyOf(ui, todayKey);
  const md = parseKey(selected);
  const year = md.getFullYear();
  const month = md.getMonth();
  const monthFirst = `${selected.slice(0, 7)}-01`;
  const wkStarts = monthWeeks(monthFirst);
  const grid = monthGrid(year, month);
  const dayTasks = sortTasks(tasksDueOn(state.tasks, selected));
  const hours = dayHours();
  const taskHours = new Map(hours.map((h) => [h, []]));
  const anytime = [];
  for (const t of dayTasks) {
    const match = /^([01]\d|2[0-3]):/.exec(String(t.time || ''));
    const hour = match ? `${match[1]}:00` : '';
    if (hour && taskHours.has(hour)) taskHours.get(hour).push(t);
    else anytime.push(t);
  }

  const raw = (state.planner && state.planner.days && state.planner.days[selected]) || {};
  const priorities = padPriorities(raw.priorities, 3);
  const blocks = raw.blocks && typeof raw.blocks === 'object' ? raw.blocks : {};
  const tasksDone = dayTasks.filter((t) => t.done).length;
  const prioDone = priorities.filter((p) => p.done).length;
  const defaultSubj = (state.subjects[0] && state.subjects[0].id) || '';

  const weekLinks = wkStarts.map((wk, i) => {
    const active = selected >= wk && selected <= addDays(wk, 6);
    return `<button type="button" class="day-wk-link${active ? ' on' : ''}" data-act="day-week" data-key="${wk}" title="Open the week of ${esc(formatDayMonth(wk))}">Wk ${i + 1}</button>`;
  }).join('');

  const miniCells = grid.map((key) => {
    const inMonth = key.slice(0, 7) === selected.slice(0, 7);
    const dots = tasksDueOn(state.tasks, key).slice(0, 3)
      .map((t) => `<i class="mini-dot ${t.done ? 'done' : esc(t.priority || 'medium')}"></i>`).join('');
    return `<button type="button" class="mini-cal-day${inMonth ? '' : ' out'}${key === selected ? ' sel' : ''}" data-act="day-pick" data-key="${key}" aria-label="${esc(formatDayLong(key))}">
      <span class="${key === todayKey ? 'today-mark' : ''}">${dayNum(key)}</span>
      <span class="mini-dots">${dots}</span>
    </button>`;
  }).join('');

  const hourRows = hours.map((hour) => {
    const list = taskHours.get(hour) || [];
    const taskHtml = list.map((t) => `<div class="day-task day-task-cat${t.done ? ' done' : ''}" style="${calCatStyle(taskCategory(t))}" title="${esc(calCatLabel(taskCategory(t)))}">
      <button type="button" class="task-check${t.done ? ' on' : ''}" data-act="toggle-task" data-id="${esc(t.id)}" aria-label="${t.done ? 'Reopen' : 'Complete'} task: ${esc(t.title)}">${icon('check', 11)}</button>
      <button type="button" class="day-task-main item-open-btn" data-act="item-open" data-id="task:${esc(t.id)}" title="Edit task">${esc(t.title)}</button>
      ${t.time ? `<span class="day-task-time">${esc(t.time)}</span>` : ''}
    </div>`).join('');
    return `<div class="day-hour">
      <span class="day-hour-time">${hour}</span>
      <div class="day-hour-body">
        <input class="day-line-input" data-day-block="${hour}" value="${esc(blocks[hour] || '')}" placeholder="Plan this hour…" aria-label="Plan for ${hour}" autocomplete="off" maxlength="140" />
        ${taskHtml}
      </div>
    </div>`;
  }).join('');

  const anytimeHtml = anytime.length ? `<div class="day-anytime">
    <div class="day-anytime-title">No set time</div>
    ${anytime.map((t) => `<div class="day-task day-task-cat${t.done ? ' done' : ''}" style="${calCatStyle(taskCategory(t))}" title="${esc(calCatLabel(taskCategory(t)))}">
      <button type="button" class="task-check${t.done ? ' on' : ''}" data-act="toggle-task" data-id="${esc(t.id)}" aria-label="${t.done ? 'Reopen' : 'Complete'} task: ${esc(t.title)}">${icon('check', 11)}</button>
      <button type="button" class="day-task-main item-open-btn" data-act="item-open" data-id="task:${esc(t.id)}" title="Edit task">${esc(t.title)}</button>
      <span class="subj"><span class="dot" style="--dot-color:${esc(subjectOf(state, t.subject).color)}"></span>${esc(subjectOf(state, t.subject).name)}</span>
    </div>`).join('')}
  </div>` : '';

  const prioHtml = priorities.map((p, i) => `<div class="day-prio${p.done ? ' done' : ''}">
    <button type="button" class="day-circle${p.done ? ' on' : ''}" data-act="day-priority-done" data-index="${i}" aria-label="Mark priority ${i + 1} ${p.done ? 'not done' : 'done'}">${p.done ? icon('check', 12) : ''}</button>
    <input class="day-prio-input" data-day-field="priority" data-index="${i}" value="${esc(p.text)}" placeholder="Top priority ${i + 1}…" aria-label="Top priority ${i + 1}" maxlength="120" autocomplete="off" />
  </div>`).join('');

  const monthTabs = `<nav class="month-tabs" aria-label="Jump to a month">${MONTH_NAMES.map((name, i) => `<button type="button" class="month-tab${i === month ? ' on' : ''}" data-act="day-month" data-month="${i}" title="${name} ${year}"${i === month ? ' aria-current="true"' : ''}>${name.slice(0, 3)}</button>`).join('')}</nav>`;

  return `<div class="page-head">
      <div class="page-head-main">
        <div class="eyebrow">Plan · Daily page</div>
        <h1 class="page-title">${esc(formatDayLong(selected))}</h1>
        <p class="page-sub">${pl(dayTasks.length, 'task')} on this day · ${tasksDone} done · ${prioDone} of 3 priorities ticked.</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn small" data-act="day-prev" aria-label="Previous day">${icon('left', 13)} Prev</button>
        <button type="button" class="btn small" data-act="day-today">Today</button>
        <button type="button" class="btn small" data-act="day-next" aria-label="Next day">Next ${icon('right', 13)}</button>
        <button type="button" class="btn small primary" data-act="day-open-week">${icon('calendar', 14)} Open week</button>
      </div>
    </div>

    <div class="daily-layout">
      <aside class="daily-side">
        <section class="card mini-cal-card">
          <div class="mini-cal-head">
            <button type="button" class="icon-btn tiny" data-act="day-month-prev" aria-label="Previous month">${icon('left', 14)}</button>
            <b>${MONTH_NAMES[month]} ${year}</b>
            <button type="button" class="icon-btn tiny" data-act="day-month-next" aria-label="Next month">${icon('right', 14)}</button>
          </div>
          <div class="day-wk-links" aria-label="Weeks in this month">${weekLinks}</div>
          <div class="mini-cal-grid">
            ${weekDates(selected).map((k) => `<span class="mini-cal-dow">${esc(weekdayName(k).slice(0, 2))}</span>`).join('')}
            ${miniCells}
          </div>
          <p class="hint" style="margin-top:8px">Coloured dots mark tasks. Pick a day to open it.</p>
        </section>
        <section class="card">
          <div class="card-head"><span class="card-title">${icon('link', 15)} Quick links</span></div>
          <p class="hint">Use the Wk buttons above to open a weekly page. Use the month tabs to jump across the year.</p>
        </section>
      </aside>

      <section class="diary-paper">
        <div class="diary-top">
          <div>
            <div class="diary-kicker">${esc(WEEKDAY_FULL[parseKey(selected).getDay()])}</div>
            <div class="diary-daynum">${MONTH_NAMES[month]} ${dayNum(selected)}</div>
          </div>
          <p class="diary-quote">Be clear about what you want.</p>
        </div>
        <div class="daily-main">
          <div class="daily-hours">
            ${anytimeHtml}
            ${hourRows}
            <form class="quick-add day-add" data-form="day-add">
              <input class="input small" name="title" placeholder="Add a task to this day…" aria-label="Task title" autocomplete="off" required maxlength="160" />
              <input class="input small" name="time" type="time" aria-label="Time" />
              <select class="input small" name="subject" aria-label="Subject">${optionsSubjects(state, defaultSubj)}</select>
              <select class="input small" name="priority" aria-label="Priority">${optionsPriority('medium')}</select>
              <button type="submit" class="btn small primary">${icon('plus', 13)} Add</button>
            </form>
          </div>
          <div class="daily-widgets">
            <div>
              <div class="day-widget-head day-prio-head">Top 3 priorities</div>
              ${prioHtml}
            </div>
            <label class="day-field">
              <span class="day-widget-head">Reminder</span>
              <textarea class="day-textarea day-reminder" data-day-field="reminder" rows="3" maxlength="400" placeholder="What must you not forget?">${esc(raw.reminder || '')}</textarea>
            </label>
            <label class="day-field">
              <span class="day-widget-head">Daily affirmation</span>
              <textarea class="day-textarea day-affirm" data-day-field="affirmation" rows="2" maxlength="240" placeholder="A line to lift your day…">${esc(raw.affirmation || '')}</textarea>
            </label>
            <label class="day-field">
              <span class="day-widget-head">For tomorrow</span>
              <textarea class="day-textarea day-tomorrow" data-day-field="tomorrow" rows="2" maxlength="240" placeholder="What comes next?">${esc(raw.tomorrow || '')}</textarea>
            </label>
            <label class="day-field">
              <span class="day-widget-head">Notes</span>
              <textarea class="day-textarea day-notes" data-day-field="notes" rows="4" maxlength="1000" placeholder="Notes, ideas and small wins…">${esc(raw.notes || '')}</textarea>
            </label>
          </div>
        </div>
      </section>

      ${monthTabs}
    </div>`;
}

/* ------------------------------------------------------------ weekly page */

export function viewWeekly(ctx) {
  const { state, ui, todayKey } = ctx;
  const selected = startOfWeek(/^\d{4}-\d{2}-\d{2}$/.test(ui.weekSelected || '') ? ui.weekSelected : todayKey);
  const days = weekDates(selected);
  const raw = (state.planner && state.planner.weeks && state.planner.weeks[selected]) || {};
  const priorities = padPriorities(raw.priorities, 5);
  const weekTasks = days.flatMap((key) => tasksDueOn(state.tasks, key));
  const doneCount = weekTasks.filter((t) => t.done).length;
  const anchorMonth = `${addDays(selected, 3).slice(0, 7)}-01`;
  const wkIndex = monthWeeks(anchorMonth).indexOf(selected);
  const weekNo = wkIndex + 1;

  const dayBlocks = days.map((key) => {
    const list = sortTasks(tasksDueOn(state.tasks, key));
    const isToday = key === todayKey;
    const lines = list.map((t) => {
      const subj = subjectOf(state, t.subject);
      return `<div class="wk-line${t.done ? ' done' : ''}">
        <button type="button" class="task-check tiny${t.done ? ' on' : ''}" data-act="toggle-task" data-id="${esc(t.id)}" aria-label="${t.done ? 'Reopen' : 'Complete'} task: ${esc(t.title)}">${icon('check', 10)}</button>
        <button type="button" class="wk-line-title item-open-btn" data-act="item-open" data-id="task:${esc(t.id)}" title="View and edit task">${esc(t.title)}${t.time ? `<small>${esc(t.time)}</small>` : ''}</button>
        <span class="dot" style="--dot-color:${esc(subj.color)}" title="${esc(subj.name)}"></span>
      </div>`;
    }).join('');
    return `<section class="wk-day${isToday ? ' today' : ''}">
      <div class="wk-day-head">
        <span class="wk-day-name">${WEEKDAY_FULL[parseKey(key).getDay()]}${isToday ? ' · Today' : ''}</span>
        <button type="button" class="wk-day-date" data-act="week-open-day" data-key="${key}" title="Open ${esc(formatDayLong(key))} in the Daily page">${esc(formatDayMonth(key))} ${icon('right', 12)}</button>
      </div>
      <div class="wk-day-lines">${lines || '<div class="wk-empty">No tasks yet. Write the first line below.</div>'}</div>
      <form class="wk-add" data-form="week-add">
        <input type="hidden" name="day" value="${key}" />
        <input type="hidden" name="subject" value="${esc((state.subjects[0] && state.subjects[0].id) || '')}" />
        <input class="wk-add-input" name="title" placeholder="Add a task…" aria-label="Add a task for ${esc(formatDayLong(key))}" autocomplete="off" maxlength="160" required />
        <input class="wk-add-time" name="time" type="time" aria-label="Time" />
        <button type="submit" class="icon-btn tiny" aria-label="Add task">${icon('plus', 13)}</button>
      </form>
    </section>`;
  }).join('');

  const prioHtml = priorities.map((p, i) => `<div class="wk-prio${p.done ? ' done' : ''}">
    <button type="button" class="day-circle${p.done ? ' on' : ''}" data-act="week-priority-done" data-index="${i}" aria-label="Mark priority ${i + 1} ${p.done ? 'not done' : 'done'}">${p.done ? icon('check', 12) : ''}</button>
    <input data-week-field="priority" data-index="${i}" value="${esc(p.text)}" placeholder="Priority ${i + 1}…" aria-label="Priority ${i + 1}" maxlength="120" autocomplete="off" />
  </div>`).join('');

  return `<div class="page-head">
      <div class="page-head-main">
        <div class="eyebrow">Plan · Weekly page</div>
        <h1 class="page-title">Week of ${esc(formatDayMonth(selected))}${weekNo > 0 ? ` · Wk ${weekNo}` : ''}</h1>
        <p class="page-sub">${esc(formatDayMonth(days[0]))} to ${esc(formatDayMonth(days[6]))} · ${pl(weekTasks.length, 'task')} · ${doneCount} done · break big goals into small steps.</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn small" data-act="week-prev" aria-label="Previous week">${icon('left', 13)} Prev</button>
        <button type="button" class="btn small" data-act="week-today">This week</button>
        <button type="button" class="btn small" data-act="week-next" aria-label="Next week">Next ${icon('right', 13)}</button>
      </div>
    </div>

    <div class="weekly-layout">
      <section class="diary-paper weekly-paper">
        <div class="diary-top">
          <div>
            <div class="diary-kicker">Weekly layout</div>
            <div class="diary-daynum">Week of ${esc(formatDayMonth(selected))}</div>
          </div>
          <p class="diary-quote">Progress, not perfection.</p>
        </div>
        <div class="week-days">${dayBlocks}</div>
      </section>

      <div class="weekly-side">
        <section class="week-box week-priorities">
          <h3 class="week-box-title">Priorities</h3>
          ${prioHtml}
        </section>
        <section class="week-box week-reminder">
          <h3 class="week-box-title">Reminder</h3>
          <textarea data-week-field="reminder" rows="4" maxlength="400" placeholder="What must happen this week?">${esc(raw.reminder || '')}</textarea>
        </section>
        <section class="week-box week-next">
          <h3 class="week-box-title">Next week</h3>
          <textarea data-week-field="nextWeek" rows="3" maxlength="400" placeholder="What comes next week?">${esc(raw.nextWeek || '')}</textarea>
        </section>
        <section class="week-box weekly-notes">
          <h3 class="week-box-title">Notes</h3>
          <textarea class="week-notes-area" data-week-field="notes" rows="7" maxlength="1200" placeholder="Notes, ideas and next steps…">${esc(raw.notes || '')}</textarea>
        </section>
      </div>
    </div>`;
}

/* ---------------------------------------------------------------- calendar */

const PRIORITY_TONE = {
  high: ['#fbe3e1', '#d9534f'],
  medium: ['#fbefd7', '#d38f2a'],
  low: ['#e6f2e8', '#4f9d69'],
};

export function viewCalendar(ctx) {
  const { state, ui, todayKey } = ctx;
  const selected = ui.calSelected || todayKey;
  const mode = ui.calMode || 'month';
  const monthKey = ui.calMonth || `${todayKey.slice(0, 7)}-01`;
  const md = parseKey(monthKey);
  const grid = monthGrid(md.getFullYear(), md.getMonth());
  const monthPrefix = monthKey.slice(0, 7);
  const monthEnd = dateKey(new Date(md.getFullYear(), md.getMonth() + 1, 0, 12));
  const cardsOn = ui.calCards !== false;
  const allItems = calendarItems(state).filter((it) => cardsOn || it.refType !== 'loose');
  const monthItems = allItems.filter((it) => it.start <= monthEnd && it.end >= monthKey);
  // Calendar counts and task lists come from the shared record model.
  const recordList = stateRecords(state);
  const taskRecs = recordList.filter((r) => r.type === 'task');
  const taskById = new Map((state.tasks || []).map((t) => [t.id, t]));
  const monthTasks = taskRecs.filter((r) => !r.done && r.date && r.date.startsWith(monthPrefix)).length;
  const dayItems = itemsOnDay(allItems, selected);
  const eventById = new Map(((state.planner && state.planner.events) || []).map((e) => [e.id, e]));
  const dayRecords = recordsOn(recordList.filter((r) => r.type === 'task' || r.type === 'event'), selected);
  const dayTasks = dayRecords.filter((r) => r.type === 'task').map((r) => taskById.get(r.id)).filter(Boolean);
  const dayEvents = dayRecords.filter((r) => r.type === 'event').map((r) => eventById.get(r.id)).filter(Boolean);
  const openDueIds = new Set(taskRecs.filter((r) => !r.done && r.date).map((r) => r.id));
  const deadlineTasks = sortTasks((state.tasks || []).filter((t) => openDueIds.has(t.id))).slice(0, 6);
  const dayLoose = dayItems.filter((it) => it.refType === 'loose');
  const looseRows = cardsOn ? libraryCards(state.syncraft, 'all', 0) : [];
  const reminders = ui.reminders !== false;

  let label = monthName(monthKey);
  if (mode === 'week') label = `Week of ${formatDayMonth(startOfWeek(selected))}`;
  if (mode === 'day') label = formatDayLong(selected);

  const dow = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const itemChip = (it, max = 24) => `<button type="button" class="cal-ev${it.done ? ' done' : ''}" style="${calCatStyle(it.cat)}" data-act="item-open" data-id="${esc(it.id)}" title="Edit ${esc(it.title)}${it.time ? ` · ${esc(it.time)}` : ''}">${it.time ? `<b>${esc(it.time)}</b>` : ''}${esc(cut(it.title, max))}</button>`;
  const spanBar = (bar, cls) => {
    const it = bar.item;
    return `<button type="button" class="${cls}${it.done ? ' done' : ''}${bar.clipStart ? ' clip-start' : ''}${bar.clipEnd ? ' clip-end' : ''}" style="grid-column:${bar.startCol + 1} / span ${bar.endCol - bar.startCol + 1};${calCatStyle(it.cat)}" data-act="item-open" data-id="${esc(it.id)}" title="Edit ${esc(it.title)} · ${esc(calCatLabel(it.cat))} · ${esc(rangeLabel(it))}">${esc(cut(it.title, 46))}</button>`;
  };
  const tlNoticeHtml = ui.tlNotice
    ? `<div class="tl-warn" role="status">${icon('bell', 13)} <span>${esc(ui.tlNotice)}</span></div>`
    : '';
  let gridHtml = '';
  if (mode === 'month') {
    const weeksHtml = monthWeekRows(grid).map((days) => {
      const cells = days.map((key) => {
        const out = key.slice(0, 7) !== monthPrefix;
        const singles = out ? [] : itemsOnDay(monthItems, key).filter((it) => !isSpan(it));
        const shown = singles.slice(0, 2);
        const total = singles.length;
        const isToday = key === todayKey;
        return `<div class="cal-cell${out ? ' out' : ''}${key === selected ? ' sel' : ''}" data-act="cal-day" data-key="${key}">
        <button type="button" class="cal-cell-day" data-act="cal-day" data-key="${key}" aria-label="${esc(formatDayLong(key))}, ${pl(total, 'item')}">
          <span class="cal-num"><span class="${isToday ? 'today-mark' : ''}">${dayNum(key)}</span></span>
        </button>
        ${shown.map((it) => itemChip(it, 24)).join('')}
        ${total > shown.length ? `<span class="cal-more">+${total - shown.length} more</span>` : ''}
      </div>`;
      }).join('');
      const bars = weekBars(monthItems, days);
      return `<div class="cal-week-block">
        <div class="cal-grid">${cells}</div>
        ${bars.length ? `<div class="cal-week-spans">${bars.map((b) => spanBar(b, 'cal-span')).join('')}</div>` : ''}
      </div>`;
    }).join('');
    gridHtml = `<div class="cal-scroll"><div class="cal-month-wrap">
      <div class="cal-dow-row">${dow.map((d) => `<div class="cal-dow">${d}</div>`).join('')}</div>
      ${weeksHtml}
    </div></div>`;
  } else if (mode === 'week') {
    const week = weekDates(selected);
    const weekItems = allItems.filter((it) => it.start <= week[6] && it.end >= week[0]);
    const bars = weekBars(weekItems, week);
    gridHtml = `${tlNoticeHtml}<div class="cal-scroll"><div class="tl-main-wrap">${timelineHtml(weekItems, week, {
      todayKey, selected, dayAct: 'cal-day', dayLabel: (d) => `${weekdayName(d)} ${dayNum(d)}`, bars, planning: true,
    })}</div></div>
      <p class="hint" style="margin-top:10px">Bars line up with the day columns above the hour scale. Timed items show in their hour row. Tap an empty hour to add an item, drag a block to move it, or drag its bottom edge to resize. Overlapping items sit side by side with a red outline.</p>`;
  } else {
    gridHtml = `${tlNoticeHtml}<div class="tl-main-wrap">${timelineHtml(allItems, [selected], {
      todayKey, selected, dayAct: 'cal-day', dayLabel: (d) => formatDayLong(d), includeSpans: true, planning: true,
    })}</div>
      <p class="hint" style="margin-top:10px">Hour scale for ${esc(formatDayLong(selected))}. Tap an empty hour to add an item, drag a block to move it, or drag its bottom edge to resize. Overlapping items sit side by side with a red outline.</p>`;
  }

  const remindersHint = reminders
    ? `<p class="hint" style="display:flex;align-items:center;gap:5px;margin-top:8px">${icon('bell', 13)} Reminders are on. Overdue and today’s tasks are marked in the calendar.</p>`
    : `<p class="hint" style="display:flex;align-items:center;gap:5px;margin-top:8px">${icon('clock', 13)} Reminders are off for this session.</p>`;

  const dayEventRows = dayEvents.map((ev) => {
    const subj = ev.subject ? subjectOf(state, ev.subject) : { name: 'Personal', color: '#8b8171' };
    const cat = eventCategory(ev);
    const evSpan = isSpan({ start: ev.date, end: ev.endDate || ev.date });
    return `<div class="cal-event-row cal-row-cat" data-act="item-open" data-id="event:${esc(ev.id)}" style="${calCatStyle(cat)}">
        <span class="cal-event-time">${ev.start ? esc(ev.start) : 'All day'}${ev.end ? `–${esc(ev.end)}` : ''}</span>
        <div class="task-main">
          <button type="button" class="task-title item-open-btn" style="font-size:12.5px" data-act="item-open" data-id="event:${esc(ev.id)}" title="Edit event">${esc(ev.title)}</button>
          <div class="task-meta" style="margin-top:2px">
            <span class="cat-chip" style="${calCatStyle(cat)}">${esc(calCatLabel(cat))}</span>
            <span class="subj"><span class="dot" style="--dot-color:${esc(subj.color)}"></span>${esc(subj.name)}</span>
            ${evSpan ? `<span class="due-chip span-chip">${icon('calendar', 11)} ${esc(formatDayMonth(ev.date))} → ${esc(formatDayMonth(ev.endDate))}</span>` : ''}
            ${ev.location ? `<span class="due-chip">${icon('link', 11)} ${esc(ev.location)}</span>` : ''}
            ${ev.reminder ? `<span class="due-chip">${icon('bell', 11)} ${esc(ev.reminder)}</span>` : ''}
          </div>
          ${ev.notes ? `<div class="hint" style="margin-top:3px">${esc(ev.notes)}</div>` : ''}
        </div>
        <button type="button" class="icon-btn tiny" data-act="planner-event-del" data-id="${esc(ev.id)}" title="Delete event" aria-label="Delete event: ${esc(ev.title)}">${icon('trash', 12)}</button>
      </div>`;
  }).join('');
  const dayEmpty = !dayEvents.length && !dayTasks.length && !dayLoose.length ? '<div class="empty">No events, tasks or cards on this day yet.</div>' : '';

  return `<div class="page-head">
      <div class="page-head-main">
        <div class="eyebrow">Plan</div>
        <h1 class="page-title">Calendar</h1>
        <p class="page-sub">Tasks, events and Syncraft cards sit on their day by category. Multi-day items show as spans across days. ${monthTasks ? `${pl(monthTasks, 'open task')} in ${esc(monthName(monthKey))}.` : `No open tasks in ${esc(monthName(monthKey))}.`} Pick a day to see it and add to it.</p>
      </div>
      <div class="page-actions">
        <span class="legend cal-legend">
          ${CAL_LEGEND.map((key) => `<span><span class="dot" style="--dot-color:${calCatColor(key)}"></span>${esc(CAL_CATS[key].short)}</span>`).join('')}
        </span>
        <button type="button" class="btn small" data-nav="library">${icon('book', 13)} Syncraft library</button>
      </div>
    </div>

    <section class="card">
      <div class="cal-toolbar">
        <button type="button" class="icon-btn" data-act="cal-prev" aria-label="Previous">${icon('left', 16)}</button>
        <div class="cal-month">${esc(label)}</div>
        <button type="button" class="icon-btn" data-act="cal-next" aria-label="Next">${icon('right', 16)}</button>
        <button type="button" class="btn small" data-act="cal-today">Today</button>
        <span style="flex:1"></span>
        <div class="seg" role="group" aria-label="Calendar view">
          ${['month', 'week', 'day'].map((m) => `<button type="button" class="${mode === m ? 'on' : ''}" data-act="cal-mode" data-mode="${m}" aria-pressed="${mode === m}">${m[0].toUpperCase() + m.slice(1)}</button>`).join('')}
        </div>
        <button type="button" class="btn small" data-act="cal-cards" aria-pressed="${cardsOn}">${icon('book', 14)} Cards ${cardsOn ? 'on' : 'off'}</button>
        <button type="button" class="btn small" data-act="cal-remind" aria-pressed="${reminders}">${icon('bell', 14)} Reminders ${reminders ? 'on' : 'off'}</button>
      </div>
      ${gridHtml}
    </section>

    <div class="cal-below">
      <section class="card">
        <div class="card-head">
          <span class="card-title">${icon('tasks', 15)} ${esc(formatDayLong(selected))}</span>
          <span class="hint" style="margin-left:auto">${pl(dayEvents.length, 'event')} · ${pl(dayTasks.length, 'task')}${dayLoose.length ? ` · ${pl(dayLoose.length, 'card')}` : ''}</span>
        </div>
        ${dayEventRows}
        ${dayLoose.length ? `<div class="day-loose"><div class="day-loose-head">${icon('spark', 12)} Syncraft cards created this day</div>${dayLoose.map((it) => `<div class="cal-event-row loose-row" data-act="item-open" data-id="${esc(it.id)}" style="${calCatStyle('loose')}">
          <span class="cal-event-time">${icon('spark', 12)}</span>
          <div class="task-main"><button type="button" class="task-title item-open-btn" style="font-size:12.5px" data-act="item-open" data-id="${esc(it.id)}" title="Edit card">${esc(it.title)}</button><div class="task-meta" style="margin-top:2px"><span class="cat-chip" style="${calCatStyle('loose')}">${esc(calCatLabel(it.cat))}</span>${it.subtitle ? `<span class="hint">${esc(it.subtitle)}</span>` : ''}</div></div>
          <button type="button" class="btn small" data-act="cal-open-loose">Open in library</button>
        </div>`).join('')}</div>` : ''}
        ${dayTasks.map((t) => taskRow(t, ctx, { showCat: true, rowCat: true })).join('')}
        ${dayEmpty}
        <form class="planner-form" data-form="planner-add">
          <div class="planner-form-head">
            <span class="card-title">${icon('plus', 15)} Add event or task</span>
            <select class="input small" name="kind" aria-label="Event or task"><option value="event">Event</option><option value="task">Task</option></select>
          </div>
          <label class="field"><span class="field-label">Title</span><input class="input" name="title" placeholder="e.g. Team meeting, study block, quiz…" aria-label="Event or task title" autocomplete="off" required maxlength="120" /></label>
          <div class="planner-form-row">
            <label class="field"><span class="field-label">Date</span><input class="input small" type="date" name="date" value="${esc(selected)}" aria-label="Date" required /></label>
            <label class="field"><span class="field-label">End date (optional span)</span><input class="input small" type="date" name="endDate" aria-label="End date for multi-day span" /></label>
            <label class="field"><span class="field-label">Calendar class</span><select class="input small" name="cat" aria-label="Calendar class">${optionsCalCats('', 'Auto (lecture / deadline)')}</select></label>
          </div>
          <div class="planner-form-row">
            <label class="field"><span class="field-label">Start time</span><input class="input small" type="time" name="start" value="09:00" aria-label="Start time" /></label>
            <label class="field"><span class="field-label">End time</span><input class="input small" type="time" name="end" value="10:00" aria-label="End time" /></label>
            <label class="field"><span class="field-label">Priority</span><select class="input small" name="priority" aria-label="Priority">${optionsPriority('medium')}</select></label>
          </div>
          <div class="planner-form-row">
            <label class="field" style="grid-column:1 / -1"><span class="field-label">Subject / area</span><select class="input small" name="subject" aria-label="Subject">${optionsSubjects(state, (state.subjects[0] && state.subjects[0].id) || '')}<option value="">Personal / other</option></select></label>
          </div>
          <label class="field"><span class="field-label">Location (optional)</span><input class="input small" name="location" placeholder="Room, library, online…" aria-label="Location" maxlength="80" autocomplete="off" /></label>
          <label class="field"><span class="field-label">Reminder</span><select class="input small" name="reminder" aria-label="Reminder"><option value="">None</option><option value="10 min before">10 min before</option><option value="15 min before">15 min before</option><option value="30 min before">30 min before</option><option value="1 hour before">1 hour before</option></select></label>
          <label class="field"><span class="field-label">Notes (optional)</span><textarea class="prod-textarea" name="notes" rows="2" maxlength="300" placeholder="Details, links or things to bring…" aria-label="Notes"></textarea></label>
          <label class="check-inline"><input type="checkbox" name="weekPlan" value="1" /> Add the title to this week’s plan notes</label>
          <button type="submit" class="btn small primary">${icon('plus', 13)} Save event or task</button>
        </form>
      </section>

      <div class="cal-side">
      <section class="card">
        <div class="card-head">
          <span class="card-title">${icon('flag', 15)} Deadlines</span>
          <button type="button" class="card-link" data-nav="tasks">All tasks ${icon('right', 13)}</button>
        </div>
        ${deadlineTasks.map((t) => {
          const subj = subjectOf(state, t.subject);
          const late = t.due && t.due < todayKey;
          const cls = t.due === todayKey ? 'today' : late ? 'overdue' : '';
          const priority = t.priority || 'medium';
          return `<div class="event-row">
            <span class="prio ${esc(priority)}">${esc({ high: 'High', medium: 'Medium', low: 'Low' }[priority] || 'Medium')}</span>
            <div class="task-main">
              <button type="button" class="task-title item-open-btn" style="font-size:12.5px" data-act="item-open" data-id="task:${esc(t.id)}" title="Edit task">${esc(t.title)}</button>
              <div class="task-meta" style="margin-top:2px">
                <span class="subj"><span class="dot" style="--dot-color:${esc(subj.color)}"></span>${esc(subj.name)}</span>
                <span class="due-chip ${cls}">${icon('clock', 12)} ${esc(t.due ? relativeDue(t.due, todayKey) : 'No date')}${t.time ? ` · ${esc(t.time)}` : ''}</span>
              </div>
            </div>
          </div>`;
        }).join('') || '<div class="empty">No open tasks. You are all clear.</div>'}
        ${remindersHint}
      </section>
      <section class="card cal-loose-card">
        <div class="card-head">
          <span class="card-title">${icon('spark', 15)} Syncraft cards</span>
          <span class="hint" style="margin-left:auto">${cardsOn ? pl(looseRows.length, 'card') : 'Hidden'}</span>
        </div>
        <p class="hint" style="margin-bottom:8px">All Syncraft library cards, newest change first. Every card sits on the calendar on the day it was created. Add a to-do here and it saves to the card.</p>
        <div class="cal-loose-list">
          ${looseRows.length ? looseRows.slice(0, 10).map((c) => `<div class="cal-loose-row">
            <div class="cal-loose-main">
              <button type="button" class="cal-loose-title item-open-btn" data-act="item-open" data-id="loose:${esc(c.id)}" title="Edit card"><b>${esc(c.title || 'Untitled')}</b></button>
              <small>${esc(c.typeLabel || 'Card')} · ${esc(c.path || 'Syncraft library')} · created ${esc(c.createdAt ? formatDayMonth(dateKey(new Date(c.createdAt)), true) : '—')}${c.updatedAt && c.updatedAt !== c.createdAt ? ` · updated ${esc(timeAgo(c.updatedAt))}` : ''}</small>
            </div>
            ${c.snippet ? `<p class="hint">${esc(cut(c.snippet, 110))}</p>` : ''}
            <form class="loose-todo-form" data-form="loose-todo-add">
              <input type="hidden" name="card" value="${esc(c.id)}" />
              <input class="input small" name="text" placeholder="Add a to-do to this card…" aria-label="Add a to-do to ${esc(c.title || 'card')}" maxlength="140" autocomplete="off" required />
              <button type="submit" class="btn small" aria-label="Add to-do to ${esc(c.title || 'card')}">${icon('plus', 12)} Add</button>
            </form>
          </div>`).join('') : `<div class="empty">${cardsOn ? 'No Syncraft cards yet. Cards from the Syncraft library appear here.' : 'Cards are hidden. Turn on Cards to see them.'}</div>`}
          ${looseRows.length > 10 ? `<span class="hint">and ${looseRows.length - 10} more in the Syncraft library</span>` : ''}
        </div>
      </section>
      </div>
    </div>`;
}

/* ------------------------------------------------------------------- tasks */

const TASK_FILTERS = [
  ['open', 'Open'],
  ['today', 'Today'],
  ['overdue', 'Overdue'],
  ['upcoming', 'Upcoming'],
  ['done', 'Done'],
  ['all', 'All'],
];

function filterTaskList(state, ui, todayKey) {
  const filter = ui.taskFilter || 'open';
  const subject = ui.taskSubject || 'all';
  // Filter through the shared record model, then map back to the saved tasks.
  let records = stateRecords(state).filter((r) => r.type === 'task');
  if (filter === 'open') records = records.filter((r) => !r.done);
  else if (filter === 'today') records = records.filter((r) => r.date === todayKey);
  else if (filter === 'overdue') records = records.filter((r) => !r.done && r.date && r.date < todayKey);
  else if (filter === 'upcoming') records = records.filter((r) => !r.done && r.date && r.date > todayKey);
  else if (filter === 'done') records = records.filter((r) => r.done);
  if (subject !== 'all') records = records.filter((r) => r.subject === subject);
  const byId = new Map((state.tasks || []).map((t) => [t.id, t]));
  if (filter === 'done') {
    return records
      .sort((a, b) => String(b.meta.doneAt || '').localeCompare(String(a.meta.doneAt || '')))
      .map((r) => byId.get(r.id))
      .filter(Boolean);
  }
  const ids = new Set(records.map((r) => r.id));
  return sortTasks((state.tasks || []).filter((t) => ids.has(t.id)));
}

export function viewTasks(ctx) {
  const { state, ui, todayKey } = ctx;
  const filter = ui.taskFilter || 'open';
  const subjectFilter = ui.taskSubject || 'all';
  const shown = filterTaskList(state, ui, todayKey);
  const all = state.tasks || [];
  const doneAll = all.filter((t) => t.done).length;
  const openAll = all.filter((t) => !t.done).length;
  const overdueAll = openAll && all.filter((t) => !t.done && t.due && t.due < todayKey).length;
  const rate = completionRate(all);
  const filterLabel = (TASK_FILTERS.find(([k]) => k === filter) || TASK_FILTERS[0])[1].toLowerCase();

  return `<div class="page-head">
      <div class="page-head-main">
        <div class="eyebrow">Plan</div>
        <h1 class="page-title">Tasks</h1>
        <p class="page-sub">${pl(openAll, 'open task')}${overdueAll ? ` · ${overdueAll} overdue` : ''} · ${doneAll} done in total · ${rate}% complete</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn" data-act="open-capture" data-type="task">${icon('plus', 15)} Capture dialog</button>
      </div>
    </div>

    <form class="card form-row" data-form="add-task" style="padding:12px 14px;margin-bottom:14px">
      <input class="input" name="title" placeholder="Add a task…" aria-label="Task title" autocomplete="off" required maxlength="160" style="flex:1 1 220px" />
      <select class="input small" name="subject" aria-label="Subject">${optionsSubjects(state, (state.subjects[0] && state.subjects[0].id) || '')}</select>
      <select class="input small" name="priority" aria-label="Priority">${optionsPriority('medium')}</select>
      <input class="input small" name="due" type="date" value="${esc(todayKey)}" aria-label="Due date" />
      <select class="input small" name="type" aria-label="Task type">${optionsTaskType('assignment')}</select>
      <button type="submit" class="btn primary">${icon('plus', 14)} Add task</button>
    </form>

    <section class="card">
      <div class="card-head" style="flex-wrap:wrap">
        <div class="seg" role="group" aria-label="Filter tasks">
          ${TASK_FILTERS.map(([key, label]) => `<button type="button" class="${filter === key ? 'on' : ''}" data-act="task-filter" data-filter="${key}" aria-pressed="${filter === key}">${label}</button>`).join('')}
        </div>
        <div class="card-actions">
          <select class="input small" id="task-subject-filter" aria-label="Filter by subject">
            <option value="all"${subjectFilter === 'all' ? ' selected' : ''}>All subjects</option>
            ${(state.subjects || []).map((s) => `<option value="${esc(s.id)}"${subjectFilter === s.id ? ' selected' : ''}>${esc(s.name)}</option>`).join('')}
          </select>
        </div>
      </div>
      ${shown.length ? shown.map((t) => taskRow(t, ctx)).join('') : `<div class="empty">No ${esc(filterLabel)} tasks${subjectFilter !== 'all' ? ' for this subject' : ''}. Try another filter or add a task above.</div>`}
      <div class="hint" style="margin-top:10px">${doneAll} of ${all.length} tasks done (${rate}%). Completed tasks can be opened with the Done filter.</div>
    </section>`;
}

export { clock as formatClock };
