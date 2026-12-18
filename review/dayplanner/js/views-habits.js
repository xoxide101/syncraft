// Monthly habit tracker for the Student planner mockup. It shares habits and
// logs with Health & fitness, so a tick in either place counts in both.

import { icon } from './icons.js?v=20261217zf';
import {
  esc, addDays, formatDayLong, monthGrid, parseKey, monthName, weekdayShort, weekDates,
  habitStreak, habitConsistency,
} from './logic.js?v=20261217zf';
import { pl } from './views-core.js?v=20261217zf';

export const HABIT_CATEGORIES = ['Health', 'Sleep', 'Mind', 'Study', 'Life'];
const CAT_COLOR = {
  Health: '#4f9a63',
  Sleep: '#5a7bd8',
  Mind: '#8a72df',
  Study: '#d38f2a',
  Life: '#c97488',
};

export function viewHabits(ctx) {
  const { state, ui, todayKey } = ctx;
  const health = state.health || {};
  const habits = Array.isArray(health.habits) ? health.habits : [];
  const log = health.habitLog && typeof health.habitLog === 'object' ? health.habitLog : {};
  const month = /^\d{4}-\d{2}-01$/.test(ui.habitMonth || '') ? ui.habitMonth : `${todayKey.slice(0, 7)}-01`;
  const md = parseKey(month);
  const year = md.getFullYear();
  const mi = md.getMonth();
  const prefix = month.slice(0, 7);
  const daysInMonth = new Date(year, mi + 1, 0, 12).getDate();
  const days = Array.from({ length: daysInMonth }, (_, i) => `${prefix}-${String(i + 1).padStart(2, '0')}`);
  const pastKeys = days.filter((k) => k <= todayKey);
  const last7 = Array.from({ length: 7 }, (_, i) => addDays(todayKey, i - 6));
  const ids = habits.filter((h) => h && h.id).map((h) => h.id);
  const categories = new Set(habits.map((h) => h && h.category).filter(Boolean));

  const todayDone = habits.filter((h) => h && log[todayKey] && log[todayKey][h.id]).length;
  const todayPct = habits.length ? Math.round((todayDone / habits.length) * 100) : 0;
  const weekPct = habitConsistency(ids, log, last7);
  const monthPct = habitConsistency(ids, log, pastKeys);
  const perfectDays = pastKeys.filter((k) => habits.length > 0 && habits.every((h) => h && log[k] && log[k][h.id])).length;
  const peak = habits.reduce((m, h) => Math.max(m, habitStreak(h && h.id, log, todayKey)), 0);

  const stats = `<div class="life-stats habit-stats">
      <div class="card life-stat"><span class="life-stat-icon tone-green">${icon('check', 16)}</span><div><span class="eyebrow">Active habits</span><b>${habits.length}</b><small>Across ${pl(categories.size, 'life area')}</small></div></div>
      <div class="card life-stat"><span class="life-stat-icon tone-blue">${icon('tasks', 16)}</span><div><span class="eyebrow">Completed today</span><b>${todayDone}<small> of ${habits.length}</small></b><small>${todayPct}% of your routines done</small></div></div>
      <div class="card life-stat"><span class="life-stat-icon tone-violet">${icon('progress', 16)}</span><div><span class="eyebrow">Weekly consistency</span><b>${weekPct}%</b><small>Last 7 days</small></div></div>
      <div class="card life-stat"><span class="life-stat-icon tone-orange">${icon('flame', 16)}</span><div><span class="eyebrow">Peak streak</span><b>${peak}<small> days</small></b><small>Best current run</small></div></div>
    </div>`;

  const dayHeaders = days.map((k) => {
    const d = Number(k.slice(8, 10));
    const dow = new Date(`${k}T12:00:00`).getDay();
    const weekend = dow === 0 || dow === 6;
    return `<span class="hm-day${k === todayKey ? ' today' : ''}${k > todayKey ? ' future' : ''}${weekend ? ' weekend' : ''}" title="${esc(formatDayLong(k))}"><small>${esc(weekdayShort(k).slice(0, 1))}</small>${d}</span>`;
  }).join('');

  const rows = habits.map((h) => {
    const color = CAT_COLOR[h.category] || CAT_COLOR.Health;
    const streak = habitStreak(h.id, log, todayKey);
    const cells = days.map((k) => {
      const on = Boolean(log[k] && log[k][h.id]);
      const future = k > todayKey;
      return `<button type="button" class="hm-cell${on ? ' on' : ''}${k === todayKey ? ' today' : ''}${future ? ' future' : ''}" data-act="habit-toggle" data-habit="${esc(h.id)}" data-key="${k}" aria-pressed="${on ? 'true' : 'false'}" aria-label="${esc(h.name)} on ${esc(formatDayLong(k))}"${future ? ' disabled' : ''}>${on ? icon('check', 11) : ''}</button>`;
    }).join('');
    return `<div class="hm-row" style="grid-template-columns:190px repeat(${days.length}, 24px) 56px">
        <div class="hm-label">
          <span class="dot" style="--dot-color:${esc(color)}"></span>
          <div class="hm-label-main"><button type="button" class="item-open-btn" data-act="obj-open" data-object="habit" data-id="${esc(h.id)}" title="View and edit habit"><b>${esc(h.name)}</b></button><span>${esc(h.category || 'Health')}${h.target ? ` · ${esc(h.target)}` : ''}</span></div>
          <button type="button" class="icon-btn tiny hm-del" data-act="habit-del" data-id="${esc(h.id)}" title="Delete habit" aria-label="Delete habit: ${esc(h.name)}">${icon('trash', 11)}</button>
        </div>
        ${cells}
        <span class="hm-streak${streak >= 3 ? ' hot' : ''}" title="Current streak">${streak}${streak ? 'd' : '–'}</span>
      </div>`;
  }).join('');

  const gridHtml = habits.length
    ? `<div class="hm-scroll"><div class="hm-inner">
          <div class="hm-row hm-head" style="grid-template-columns:190px repeat(${days.length}, 24px) 56px">
            <span class="hm-label-head">Habit</span>
            ${dayHeaders}
            <span class="hm-streak-head">Streak</span>
          </div>
          ${rows}
        </div></div>`
    : '<div class="empty">No habits yet. Add your first small routine below.</div>';

  return `<div class="page-head">
      <div class="page-head-main">
        <div class="eyebrow">Life · Habit tracker</div>
        <h1 class="page-title">Habits</h1>
        <p class="page-sub">Small rituals. Lasting change. Tick each day and watch your streaks grow.</p>
      </div>
      <div class="page-actions">
        <button type="button" class="icon-btn" data-act="habit-prev" aria-label="Previous month">${icon('left', 16)}</button>
        <b class="habit-month-label">${esc(monthName(month))} ${year}</b>
        <button type="button" class="icon-btn" data-act="habit-next" aria-label="Next month">${icon('right', 16)}</button>
        <button type="button" class="btn small" data-act="habit-today">Today</button>
      </div>
    </div>

    ${stats}

    <section class="card habit-month-card">
      <div class="hm-card-head">
        <div>
          <span class="card-title">${icon('calendar', 15)} Monthly habits</span>
          <span class="hint">${pl(daysInMonth, 'day')} in view · tap a square to log a day</span>
        </div>
        <div class="hm-summary">
          <span class="chip">${icon('check', 12)} Perfect days this month <b>${perfectDays}</b></span>
          <span class="chip">${icon('progress', 12)} Month consistency <b>${monthPct}%</b></span>
        </div>
      </div>
      ${gridHtml}
      <form class="quick-add habit-add-form" data-form="habit-add">
        <input class="input small" name="name" placeholder="New habit… (e.g. Read 10 pages)" aria-label="Habit name" required maxlength="60" autocomplete="off" />
        <select class="input small" name="category" aria-label="Habit category">${HABIT_CATEGORIES.map((c) => `<option value="${c}">${c}</option>`).join('')}</select>
        <input class="input small" name="target" placeholder="Daily target (optional)" aria-label="Habit target" maxlength="30" autocomplete="off" />
        <button type="submit" class="btn small primary">${icon('plus', 13)} Add habit</button>
      </form>
      <div class="habit-month-foot">
        <p class="hint">Future days unlock on the day. Habits and ticks are shared with Health &amp; fitness.</p>
        <button type="button" class="card-link" data-nav="health">Open Health &amp; fitness ${icon('right', 13)}</button>
      </div>
    </section>`;
}
