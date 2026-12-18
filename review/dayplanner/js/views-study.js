// Learn views for the day planner mockup: Focus timer, Progress, Flashcards.

import { icon } from './icons.js?v=20261217zl';
import {
  esc, clamp, addDays, dateKey, dayDiff, formatDayMonth, formatTime, relativeDue, weekDates, startOfWeek,
  minutesOn, minutesInRange, minutesBySubject, studyStreak, bestStreak, dueCards, nextIntervalLabel,
  moduleStats, letterGrade, overallAverage, completionRate, goalValue, GOAL_METRICS,
} from './logic.js?v=20261217zl';
import { subjectOf, subjChip, optionsSubjects, pl } from './views-core.js?v=20261217zl';

/* ------------------------------------------------------------------- timer */

const RING_R = 110;
const RING_C = 2 * Math.PI * RING_R;

function clock(sec) {
  const s = Math.max(0, Math.ceil(Number(sec) || 0));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function dayLabel(key, todayKey) {
  const d = dayDiff(todayKey, key);
  if (d === 0) return 'Today';
  if (d === -1) return 'Yesterday';
  return formatDayMonth(key);
}

export function viewTimer(ctx) {
  const { state, ui, todayKey, timer } = ctx;
  const mode = timer.mode || 'focus';
  const isFocus = mode === 'focus';
  const modeLabel = mode === 'focus' ? 'Focus' : mode === 'short' ? 'Short break' : 'Long break';
  const subject = subjectOf(state, timer.subject);
  const goal = (state.goals || []).find((g) => g.metric === 'minutesToday');
  const goalTarget = goal && Number(goal.target) > 0 ? Number(goal.target) : 120;
  const todayMins = minutesOn(state.sessions, todayKey);
  const goalPct = Math.min(100, Math.round((todayMins / goalTarget) * 100));
  const todaySessions = (state.sessions || []).filter((s) => s.at && dateKey(new Date(s.at)) === todayKey);
  const todayBySubject = minutesBySubject(state.sessions, [todayKey]);
  const stateLabel = timer.running ? (isFocus ? 'Focusing' : 'On a break') : timer.leftSec < timer.totalSec ? 'Paused' : 'Ready';
  const startLabel = timer.running ? 'Pause' : timer.leftSec < timer.totalSec ? 'Resume' : isFocus ? 'Start focus' : 'Start break';
  const frac = timer.totalSec > 0 ? clamp(timer.leftSec / timer.totalSec, 0, 1) : 0;
  const offset = RING_C * (1 - frac);
  const cycle = Number(state.timer.cycle) || 0;
  const recent = [...(state.sessions || [])].filter((s) => s && s.at).sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, 12);

  const settings = `<div class="timer-settings">
      <div class="field"><label for="ts-focus">Focus (min)</label><input class="input" id="ts-focus" type="number" min="1" max="180" step="1" value="${Number(state.timer.focusMin) || 25}" data-timer-setting="focusMin" /></div>
      <div class="field"><label for="ts-short">Short break</label><input class="input" id="ts-short" type="number" min="1" max="60" step="1" value="${Number(state.timer.shortMin) || 5}" data-timer-setting="shortMin" /></div>
      <div class="field"><label for="ts-long">Long break</label><input class="input" id="ts-long" type="number" min="1" max="120" step="1" value="${Number(state.timer.longMin) || 15}" data-timer-setting="longMin" /></div>
    </div>
    <p class="hint">New lengths apply the next time the timer resets or you switch mode.</p>`;

  const timerCard = `<section class="card">
    <div class="timer-wrap">
      <div class="seg" role="group" aria-label="Timer mode">
        ${[['focus', 'Focus'], ['short', 'Short break'], ['long', 'Long break']].map(([m, label]) => `<button type="button" class="${mode === m ? 'on' : ''}" data-act="timer-mode" data-mode="${m}" aria-pressed="${mode === m}">${label}</button>`).join('')}
      </div>
      <div class="timer-ring${isFocus ? '' : ' rest'}">
        <svg viewBox="0 0 252 252" style="width:100%;height:100%" aria-hidden="true">
          <circle class="ring-bg" cx="126" cy="126" r="${RING_R}" fill="none" stroke-width="12"></circle>
          <circle class="ring-fg" cx="126" cy="126" r="${RING_R}" fill="none" stroke-width="12" stroke-linecap="round" data-timer-ring stroke-dasharray="${RING_C.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}"></circle>
        </svg>
        <div class="timer-ring-center">
          <div class="timer-clock" data-timer-display>${clock(timer.leftSec)}</div>
          <div class="timer-state" data-timer-state>${esc(stateLabel)}</div>
        </div>
      </div>
      <div class="cycle-row">
        <span class="cycle-dots" aria-hidden="true">${[0, 1, 2, 3].map((i) => `<i class="${i < cycle ? 'on' : ''}"></i>`).join('')}</span>
        <span>${cycle} of 4 focus sessions done · long break after the 4th</span>
      </div>
      <div class="timer-controls">
        <button type="button" class="btn primary" data-act="timer-start" data-timer-start>${esc(startLabel)}</button>
        <button type="button" class="btn" data-act="timer-reset">${icon('reset', 14)} Reset</button>
        <button type="button" class="btn ghost" data-act="timer-skip">Skip ${icon('right', 13)}</button>
      </div>
      <div class="field" style="width:min(100%, 280px)">
        <label for="timer-subject">Subject for this session</label>
        <select class="input" id="timer-subject" data-timer-subject>${optionsSubjects(state, timer.subject || subject.id)}</select>
      </div>
      ${settings}
    </div>
  </section>`;

  const todayCard = `<section class="card">
    <div class="card-head">
      <span class="card-title">${icon('timer', 15)} Today’s focus</span>
      <span class="hint" style="margin-left:auto">${modeLabel}</span>
    </div>
    <div class="stat-val">${todayMins}<small>min</small></div>
    <div class="bar accent" style="margin:6px 0 4px"><i style="width:${goalPct}%"></i></div>
    <div class="stat-sub">${goalPct}% of your ${goalTarget} min goal · ${pl(todaySessions.length, 'session')}</div>
    <hr class="divider" />
    ${todayBySubject.size ? [...todayBySubject.entries()].map(([sid, mins]) => `<div class="goal-top" style="margin-bottom:0"><b>${esc(subjectOf(state, sid).name)}</b><span class="goal-val">${mins} min</span></div>`).join('') : '<p class="hint">No focus sessions logged today yet.</p>'}
    <p class="hint" style="margin-top:10px">A finished focus session adds minutes here, to your subject, and to today’s history. Breaks do not count.</p>
  </section>`;

  const historyCard = `<section class="card">
    <div class="card-head">
      <span class="card-title">${icon('clock', 15)} Session history</span>
      <span class="hint" style="margin-left:auto">${pl((state.sessions || []).length, 'session')} logged</span>
    </div>
    ${recent.length ? `<div class="trail">${recent.map((s) => {
      const key = dateKey(new Date(s.at));
      return `<div class="trail-item">
        <span class="trail-time">${esc(formatTime(s.at))}</span>
        <span class="trail-dot k-focus"></span>
        <button type="button" class="item-open-btn trail-text" style="flex:1 1 auto;width:auto;min-width:0" data-act="obj-open" data-object="focus-session" data-id="${esc(s.id)}" title="View and edit focus session"><b>${esc(subjectOf(state, s.subject).name)}</b> · ${Number(s.minutes) || 0} min <span class="hint">· ${esc(dayLabel(key, todayKey))}</span></button>
      </div>`;
    }).join('')}</div>` : '<div class="empty">No sessions yet. Start a focus session to log your first one.</div>'}
  </section>`;

  return `<div class="page-head">
      <div class="page-head-main">
        <div class="eyebrow">Study</div>
        <h1 class="page-title">Focus timer</h1>
        <p class="page-sub">One session at a time. Focus time counts toward your subject, your goal and your streak. Breaks stay rest.</p>
      </div>
      <div class="page-actions">
        <span class="hint">${icon('info', 13)} ${Number(state.timer.focusMin) || 25} min focus · ${Number(state.timer.shortMin) || 5} min short break · ${Number(state.timer.longMin) || 15} min long break</span>
      </div>
    </div>
    <div class="grid cols-2">
      ${timerCard}
      <div class="stack">${todayCard}${historyCard}</div>
    </div>`;
}

/* ---------------------------------------------------------------- progress */

const HEAT_LEVELS = ['', 'l1', 'l2', 'l3', 'l4'];

function heatLevel(mins) {
  if (mins <= 0) return 0;
  if (mins < 30) return 1;
  if (mins < 60) return 2;
  if (mins < 90) return 3;
  return 4;
}

export function viewProgress(ctx) {
  const { state, todayKey } = ctx;
  const assumed = 80;
  const week = weekDates(todayKey);
  const weekSet = new Set(week);
  const all = state.tasks || [];
  const doneAll = all.filter((t) => t.done).length;
  const openAll = all.filter((t) => !t.done);
  const overdueAll = openAll.filter((t) => t.due && t.due < todayKey).length;
  const rate = completionRate(all);
  const weekTotal = minutesInRange(state.sessions, week);
  const weekSessions = (state.sessions || []).filter((s) => s.at && weekSet.has(dateKey(new Date(s.at))));
  const tasksWeek = all.filter((t) => t.done && t.doneAt && weekSet.has(dateKey(new Date(t.doneAt)))).length;
  const streak = studyStreak(state.sessions, todayKey);
  const best = Math.max(bestStreak(state.sessions), streak);
  const avgCur = overallAverage(state.modules, assumed, false);
  const avgProj = overallAverage(state.modules, assumed, true);

  const last7 = Array.from({ length: 7 }, (_, i) => addDays(todayKey, i - 6));
  const dayVals = last7.map((key) => minutesOn(state.sessions, key));
  const dayMax = Math.max(1, ...dayVals);
  const bars = `<div class="chart-bars">
    ${last7.map((key, i) => {
      const val = dayVals[i];
      const h = val > 0 ? Math.max(6, Math.round((val / dayMax) * 82)) : 0;
      const isToday = key === todayKey;
      return `<div class="chart-bar-col">
        <span class="chart-bar-val">${val}</span>
        <div class="chart-bar${val === 0 ? ' zero' : isToday ? ' today' : ''}"${val > 0 ? ` style="height:${h}%"` : ''}></div>
        <span class="chart-bar-label">${isToday ? 'Today' : esc(new Intl.DateTimeFormat('en-GB', { weekday: 'short' }).format(new Date(key + 'T12:00:00')))}</span>
      </div>`;
    }).join('')}
  </div>`;

  const bySubjectWeek = minutesBySubject(state.sessions, week);
  const subjRows = state.subjects
    .map((s) => ({ ...s, mins: bySubjectWeek.get(s.id) || 0 }))
    .filter((s) => s.mins > 0)
    .sort((a, b) => b.mins - a.mins);
  const subjMax = Math.max(1, ...subjRows.map((s) => s.mins));

  const donutC = 2 * Math.PI * 46;
  const donutOff = donutC * (1 - rate / 100);
  const donut = `<div class="donut-wrap">
    <svg viewBox="0 0 120 120" width="120" height="120" role="img" aria-label="${rate}% of tasks complete">
      <circle cx="60" cy="60" r="46" fill="none" class="donut-ring-bg" stroke-width="12"></circle>
      <circle cx="60" cy="60" r="46" fill="none" class="donut-ring-fg" stroke-width="12" stroke-linecap="round" stroke-dasharray="${donutC.toFixed(2)}" stroke-dashoffset="${donutOff.toFixed(2)}" transform="rotate(-90 60 60)"></circle>
      <text x="60" y="66" text-anchor="middle" class="donut-center">${rate}%</text>
    </svg>
    <div class="context-list">
      <div><span class="dot" style="--dot-color:var(--low)"></span>${doneAll} done</div>
      <div><span class="dot" style="--dot-color:var(--medium)"></span>${openAll.length - overdueAll} open</div>
      <div><span class="dot" style="--dot-color:var(--high)"></span>${overdueAll} overdue</div>
      <div><span class="dot" style="--dot-color:var(--ink-dim)"></span>${all.length} tasks in total</div>
    </div>
  </div>
  <p class="hint" style="margin-top:10px">${tasksWeek} ${tasksWeek === 1 ? 'task' : 'tasks'} finished this week.</p>`;

  const heatStart = addDays(startOfWeek(todayKey), -28);
  const heatCells = Array.from({ length: 35 }, (_, i) => {
    const key = addDays(heatStart, i);
    const mins = minutesOn(state.sessions, key);
    const lvl = HEAT_LEVELS[heatLevel(mins)];
    return `<span class="heat-cell${lvl ? ' ' + lvl : ''}${key === todayKey ? ' today' : ''}" title="${esc(formatDayMonth(key))}: ${mins} min"></span>`;
  }).join('');

  const goalsHtml = (state.goals || []).map((g) => {
    const meta = GOAL_METRICS[g.metric] || { label: g.metric, unit: '' };
    const val = goalValue(g, state, todayKey);
    const target = Math.max(1, Number(g.target) || 1);
    const pct = clamp(Math.round((val / target) * 100), 0, 100);
    return `<div class="goal-row">
      <div class="goal-top">
        <button type="button" class="item-open-btn" style="flex:0 1 auto;width:auto;min-width:0" data-act="obj-open" data-object="goal" data-id="${esc(g.id)}" title="View and edit study goal"><b>${esc(g.label || meta.label)}</b></button>
        <span class="goal-val">${val} / ${target} ${esc(meta.unit)} · ${pct}%</span>
        <button type="button" class="icon-btn tiny" data-act="del-goal" data-id="${esc(g.id)}" title="Delete goal" aria-label="Delete goal: ${esc(g.label || meta.label)}">${icon('trash', 13)}</button>
      </div>
      <div class="bar ${pct >= 100 ? 'green' : ''}"><i style="width:${pct}%"></i></div>
    </div>`;
  }).join('');

  const perf = state.subjects.map((s) => {
    const mod = (state.modules || []).find((m) => m.code === s.code || m.name === s.name);
    const st = mod ? moduleStats(mod, assumed) : null;
    const mins = bySubjectWeek.get(s.id) || 0;
    const cards = (state.decks || []).filter((d) => d.subject === s.id).flatMap((d) => d.cards || []);
    const learned = cards.filter((c) => (c.reps || 0) > 0).length;
    const due = cards.filter((c) => c.due && c.due <= todayKey).length;
    return `<div class="perf-row">
      <div class="perf-main">
        <div class="perf-name"><span class="dot" style="--dot-color:${esc(s.color)}"></span>${esc(s.name)}</div>
        <div class="perf-sub">${mins} min this week · ${learned}/${cards.length} cards learned · ${due} due</div>
      </div>
      <div class="perf-val">${st && st.current !== null ? `${st.current.toFixed(1)}% <span class="grade-letter">${esc(letterGrade(st.current))}</span>` : '<span class="hint">No marks yet</span>'}</div>
    </div>`;
  }).join('');

  return `<div class="page-head">
      <div class="page-head-main">
        <div class="eyebrow">Study</div>
        <h1 class="page-title">Progress</h1>
        <p class="page-sub">The week in numbers: time studied, tasks finished, streak kept and how each subject is doing.</p>
      </div>
    </div>

    <div class="grid stats-4">
      <div class="card stat">
        <div class="stat-top"><span>Task completion</span>${icon('tasks', 16)}</div>
        <div class="stat-val">${rate}<small>%</small></div>
        <div class="bar green"><i style="width:${rate}%"></i></div>
        <div class="stat-sub">${doneAll} of ${all.length} tasks done</div>
      </div>
      <div class="card stat">
        <div class="stat-top"><span>Study this week</span>${icon('timer', 16)}</div>
        <div class="stat-val">${weekTotal}<small>min</small></div>
        <div class="stat-sub">${(weekTotal / 60).toFixed(1)} h across ${pl(weekSessions.length, 'session')}</div>
      </div>
      <div class="card stat">
        <div class="stat-top"><span>Streak</span>${icon('flame', 16)}</div>
        <div class="stat-val">${streak}<small>${streak === 1 ? 'day' : 'days'}</small></div>
        <div class="stat-sub">Best run: ${best} days</div>
      </div>
      <div class="card stat">
        <div class="stat-top"><span>Term average</span>${icon('grades', 16)}</div>
        <div class="stat-val">${avgCur === null ? '—' : `${avgCur.toFixed(1)}<small>% ${esc(letterGrade(avgCur))}</small>`}</div>
        <div class="stat-sub">Projected at ${assumed}%: ${avgProj === null ? '—' : `${avgProj.toFixed(1)}% ${esc(letterGrade(avgProj))}`}</div>
      </div>
    </div>

    <div class="grid cols-2">
      <div class="stack">
        <section class="card">
          <div class="card-head">
            <span class="card-title">${icon('progress', 15)} Focus time · last 7 days</span>
            <span class="hint" style="margin-left:auto">minutes per day</span>
          </div>
          ${bars}
          <p class="hint" style="margin-top:8px">${weekTotal} min this week · ${(weekTotal / 7).toFixed(0)} min a day on average.</p>
        </section>

        <section class="card">
          <div class="card-head">
            <span class="card-title">${icon('target', 15)} Goals</span>
            <span class="hint" style="margin-left:auto">${pl((state.goals || []).length, 'goal')}</span>
          </div>
          ${goalsHtml || '<div class="empty">No goals yet. Add one below to track the week.</div>'}
          <form class="quick-add" data-form="add-goal">
            <input class="input" name="label" placeholder="Goal name" aria-label="Goal name" required maxlength="70" style="flex:1 1 150px" />
            <select class="input small" name="metric" aria-label="Goal metric">
              ${Object.entries(GOAL_METRICS).map(([key, m]) => `<option value="${key}">${esc(m.label)}</option>`).join('')}
            </select>
            <input class="input small" name="target" type="number" min="1" max="10000" step="1" value="30" aria-label="Target" style="width:72px" required />
            <button type="submit" class="btn small primary">Add goal</button>
          </form>
        </section>

        <section class="card">
          <div class="card-head">
            <span class="card-title">${icon('book', 15)} Focus by subject</span>
            <span class="hint" style="margin-left:auto">this week</span>
          </div>
          ${subjRows.length ? subjRows.map((s) => `<div class="sb-row">
              <span class="sb-label"><span class="dot" style="--dot-color:${esc(s.color)}"></span>${esc(s.name)}</span>
              <div class="bar"><i style="width:${Math.round((s.mins / subjMax) * 100)}%"></i></div>
              <span class="sb-val">${s.mins} min</span>
            </div>`).join('') : '<div class="empty">No focus sessions yet this week.</div>'}
        </section>
      </div>

      <div class="stack">
        <section class="card">
          <div class="card-head">
            <span class="card-title">${icon('check', 15)} Task completion</span>
            <span class="hint" style="margin-left:auto">all tasks</span>
          </div>
          ${donut}
        </section>

        <section class="card">
          <div class="card-head">
            <span class="card-title">${icon('flame', 15)} Focus streak</span>
            <span class="hint" style="margin-left:auto">last 5 weeks</span>
          </div>
          <div class="heat" role="img" aria-label="Focus minutes for the last five weeks">${heatCells}</div>
          <div class="legend" style="margin-top:10px">
            <span>Less</span>
            <span><span class="heat-cell" style="width:12px;height:12px;display:inline-block"></span></span>
            <span><span class="heat-cell l2" style="width:12px;height:12px;display:inline-block"></span></span>
            <span><span class="heat-cell l4" style="width:12px;height:12px;display:inline-block"></span></span>
            <span>More</span>
          </div>
          <p class="hint" style="margin-top:8px">Current streak: ${streak} ${streak === 1 ? 'day' : 'days'} · best: ${best} days. One focus session keeps the day alive.</p>
        </section>

        <section class="card">
          <div class="card-head">
            <span class="card-title">${icon('grades', 15)} Subject performance</span>
            <button type="button" class="card-link" data-nav="grades">Grades ${icon('right', 13)}</button>
          </div>
          ${perf}
        </section>
      </div>
    </div>`;
}

/* -------------------------------------------------------------- flashcards */

function deckTags(decks) {
  const set = new Set();
  for (const d of decks) {
    for (const t of d.tags || []) set.add(t);
    for (const c of d.cards || []) for (const t of c.tags || []) set.add(t);
  }
  return [...set].sort((a, b) => a.localeCompare(b));
}

export function viewFlashcards(ctx) {
  const { state, ui, todayKey, review } = ctx;
  const activeDeck = ui.deckId ? (state.decks || []).find((d) => d.id === ui.deckId) : null;

  if (ui.deckId && !activeDeck) {
    return `<div class="page-head"><div class="page-head-main"><div class="eyebrow">Learn</div><h1 class="page-title">Flashcards</h1><p class="page-sub">That deck no longer exists.</p></div></div>
      <section class="card"><div class="empty">Pick another deck or make a new one.<br><br><button type="button" class="btn primary" data-act="deck-back">${icon('left', 14)} All decks</button></div></section>`;
  }

  if (activeDeck) {
    const deck = activeDeck;
    const cards = deck.cards || [];
    const dueList = dueCards(cards, todayKey);
    const learned = cards.filter((c) => (c.reps || 0) > 0).length;
    const counts = `${pl(dueList.length, 'card')} due · ${cards.length} in deck · ${learned} learned`;
    const activeReview = review && review.deckId === deck.id ? review : null;

    let main = '';
    if (activeReview && activeReview.queue.length) {
      const current = cards.find((c) => c.id === activeReview.queue[0]);
      if (!current) {
        main = `<section class="card"><div class="empty">This card is gone. <button type="button" class="btn small primary" data-act="deck-finish">Back to deck</button></div></section>`;
      } else {
        const grades = [['again', 'Again'], ['hard', 'Hard'], ['good', 'Good'], ['easy', 'Easy']];
        main = `<section class="card">
          <div class="review-stage">
            <div class="hint">${activeReview.queue.length} left in this session · ${activeReview.done} reviewed · ${activeReview.again} marked Again</div>
            <div class="flashcard" data-act="card-flip" role="button" tabindex="0" aria-label="Flashcard. Click or press Space to flip.">
              <span class="fc-label">${activeReview.flipped ? 'Back' : 'Front'}</span>
              <span class="fc-tags">${(current.tags || []).slice(0, 3).map((t) => `<span class="tag-chip">${esc(t)}</span>`).join('')}</span>
              ${activeReview.flipped
                ? `<div class="fc-front" style="font-family:var(--ui);font-size:19px;font-weight:700">${esc(current.front)}</div><div class="fc-back">${esc(current.back)}</div>`
                : `<div class="fc-front">${esc(current.front)}</div>`}
              <div class="fc-hint">${icon(activeReview.flipped ? 'target' : 'eye', 14)} ${activeReview.flipped ? 'How well did you know it?' : 'Click the card or press Space to reveal the answer'}</div>
            </div>
            ${activeReview.flipped
              ? `<div class="grade-row" role="group" aria-label="Grade this card">${grades.map(([g, label]) => `<button type="button" class="grade-btn ${g}" data-act="card-grade" data-grade="${g}">${label}<small>${esc(nextIntervalLabel(current, g, todayKey))}</small></button>`).join('')}</div>
                 <div class="hint">Keys: 1 Again · 2 Hard · 3 Good · 4 Easy</div>`
              : `<button type="button" class="btn primary" data-act="card-flip">Show answer</button>
                 <div class="hint">Press Space to flip · Esc to leave the review</div>`}
          </div>
        </section>`;
      }
    } else if (activeReview) {
      main = `<section class="card">
        <div class="review-stage">
          <span class="ico-wrap lg tone-violet">${icon('cards', 20)}</span>
          <h3 style="font-family:var(--hand);font-size:24px;font-weight:600">Session complete</h3>
          <p class="hint" style="text-align:center;max-width:420px">You reviewed ${pl(activeReview.done, 'card')} and marked ${activeReview.again} as Again. The schedule for each card has been updated.</p>
          <div class="form-row">
            <button type="button" class="btn primary" data-act="deck-finish">Back to deck</button>
            <button type="button" class="btn" data-act="deck-back">All decks</button>
          </div>
        </div>
      </section>`;
    } else {
      main = `<section class="card" style="margin-bottom:16px">
          <div class="card-head">
            <span class="card-title">${icon('cards', 15)} Review</span>
            <span class="hint" style="margin-left:auto">${dueList.length} due now</span>
          </div>
          <div class="form-row" style="justify-content:space-between">
            <p class="hint" style="flex:1 1 240px">Cards return on an SM-2 schedule: 1 day, 3 days, then longer gaps. A miss brings a card back sooner.</p>
            ${dueList.length
              ? `<button type="button" class="btn primary" data-act="deck-review" data-id="${esc(deck.id)}">${icon('play', 14)} Review ${dueList.length} due</button>`
              : '<button type="button" class="btn" disabled>All caught up</button>'}
          </div>
        </section>
        <form class="card" data-form="add-card" style="margin-bottom:16px">
          <div class="card-head">
            <span class="card-title">${icon('plus', 15)} Add a card</span>
          </div>
          <div class="form-grid">
            <div class="field full"><label for="ac-front">Front (question)</label><input class="input" id="ac-front" name="front" placeholder="What do you want to remember?" required maxlength="200" /></div>
            <div class="field full"><label for="ac-back">Back (answer)</label><input class="input" id="ac-back" name="back" placeholder="The answer, in your own words" required maxlength="400" /></div>
            <div class="field"><label for="ac-tags">Tags (comma separated)</label><input class="input" id="ac-tags" name="tags" placeholder="e.g. mitosis, unit 2" /></div>
            <div class="field" style="justify-content:flex-end"><button class="btn primary" type="submit">${icon('plus', 14)} Add card</button></div>
          </div>
        </form>
        <section class="card">
          <div class="card-head">
            <span class="card-title">${icon('book', 15)} Cards in this deck</span>
            <span class="hint" style="margin-left:auto">${pl(cards.length, 'card')}</span>
          </div>
          ${cards.length ? `<div class="fc-list">${cards.map((c) => `<div class="fc-row" data-act="obj-open" data-object="flashcard" data-id="${esc(c.id)}">
              <div class="task-main">
                <button type="button" class="item-open-btn fc-row-front" data-act="obj-open" data-object="flashcard" data-id="${esc(c.id)}" title="View and edit flashcard">${esc(c.front)}</button>
                <div class="fc-row-back">${esc(c.back)}</div>
                <div class="fc-row-meta">
                  <span class="due-chip ${c.due && c.due <= todayKey ? 'today' : ''}">${icon('clock', 12)} ${c.due ? esc(relativeDue(c.due, todayKey)) : 'New'}</span>
                  <span>Interval ${Number(c.interval) || 0}d</span>
                  <span>Ease ${(Number(c.ease) || 2.5).toFixed(2)}</span>
                  <span>Reps ${Number(c.reps) || 0}</span>
                  ${(c.tags || []).map((t) => `<span class="tag-chip">${esc(t)}</span>`).join('')}
                </div>
              </div>
              <button type="button" class="icon-btn tiny task-x" data-act="del-card" data-id="${esc(c.id)}" title="Delete card" aria-label="Delete card: ${esc(c.front)}" style="opacity:1">${icon('trash', 14)}</button>
            </div>`).join('')}</div>` : '<div class="empty">This deck has no cards yet. Add one above.</div>'}
        </section>`;
    }

    return `<div class="page-head">
        <div class="page-head-main">
          <div class="eyebrow">Learn · Flashcards</div>
          <h1 class="page-title"><button type="button" class="item-open-btn" style="width:auto" data-act="obj-open" data-object="deck" data-id="${esc(deck.id)}" title="View and edit deck">${esc(deck.name)}</button></h1>
          <p class="page-sub">${esc(counts)}</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn small" data-act="deck-back">${icon('left', 14)} All decks</button>
          <button type="button" class="btn small" data-act="deck-export" data-id="${esc(deck.id)}">${icon('download', 14)} Export</button>
          <button type="button" class="btn small danger" data-act="deck-del" data-id="${esc(deck.id)}">${icon('trash', 14)} Delete deck</button>
        </div>
      </div>
      <div class="card-head" style="margin-bottom:12px">${subjChip(state, deck.subject)}${(deck.tags || []).map((t) => `<span class="tag-chip">${esc(t)}</span>`).join('')}</div>
      ${main}`;
  }

  const decks = state.decks || [];
  const tag = ui.deckTag || '__all';
  const tags = deckTags(decks);
  const shown = decks.filter((d) => tag === '__all' || (d.tags || []).includes(tag) || (d.cards || []).some((c) => (c.tags || []).includes(tag)));
  const totalDue = decks.reduce((n, d) => n + dueCards(d.cards, todayKey).length, 0);
  const defaultSubject = (state.subjects[0] && state.subjects[0].id) || '';

  const cards = shown.map((deck) => {
    const list = deck.cards || [];
    const due = dueCards(list, todayKey).length;
    const learned = list.filter((c) => (c.reps || 0) > 0).length;
    const pct = list.length ? Math.round((learned / list.length) * 100) : 0;
    return `<article class="card deck-card" tabindex="0" role="button" data-act="deck-open" data-id="${esc(deck.id)}" aria-label="Open deck ${esc(deck.name)}">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
        ${subjChip(state, deck.subject)}
        <span class="deck-due${due ? '' : ' zero'}">${due ? `${due} due` : 'Caught up'}</span>
      </div>
      <h3><button type="button" class="item-open-btn" data-act="obj-open" data-object="deck" data-id="${esc(deck.id)}" title="View and edit deck">${esc(deck.name)}</button></h3>
      <div class="deck-meta">
        ${(deck.tags || []).slice(0, 3).map((t) => `<span class="tag-chip">${esc(t)}</span>`).join('')}
        <span>${pl(list.length, 'card')} · ${learned} learned</span>
      </div>
      <div class="bar green"><i style="width:${pct}%"></i></div>
      <div class="deck-actions">
        ${due ? `<button type="button" class="btn small primary" data-act="deck-review" data-id="${esc(deck.id)}">${icon('play', 13)} Review ${due}</button>` : ''}
        <button type="button" class="btn small" data-act="deck-open" data-id="${esc(deck.id)}">Open deck</button>
      </div>
    </article>`;
  }).join('');

  return `<div class="page-head">
      <div class="page-head-main">
        <div class="eyebrow">Learn</div>
        <h1 class="page-title">Flashcards</h1>
        <p class="page-sub">Spaced repetition in the SM-2 style. ${decks.length ? `${pl(decks.length, 'deck')} · ${totalDue} ${totalDue === 1 ? 'card' : 'cards'} due now.` : 'No decks yet.'}</p>
      </div>
    </div>

    <section class="card" style="margin-bottom:16px">
      <div class="card-head">
        <span class="card-title">${icon('plus', 15)} New deck</span>
        <span class="hint" style="margin-left:auto">Import accepts a deck exported as JSON</span>
      </div>
      <form class="form-row" data-form="new-deck">
        <input class="input" name="name" placeholder="Deck name" aria-label="Deck name" required maxlength="80" style="flex:1 1 180px" />
        <select class="input small" name="subject" aria-label="Subject">${optionsSubjects(state, defaultSubject)}</select>
        <input class="input small" name="tags" placeholder="Tags (comma separated)" aria-label="Deck tags" style="flex:1 1 150px" />
        <button class="btn primary" type="submit">${icon('plus', 14)} Create deck</button>
        <label class="btn small">${icon('upload', 14)} Import deck<input type="file" id="deck-import" accept="application/json,.json" hidden /></label>
      </form>
    </section>

    ${tags.length ? `<div class="chip-row" style="border-top:none;padding:0 0 12px">
      <button type="button" class="tag-chip${tag === '__all' ? ' on' : ''}" data-act="deck-tag" data-tag="__all">All decks</button>
      ${tags.map((t) => `<button type="button" class="tag-chip${tag === t ? ' on' : ''}" data-act="deck-tag" data-tag="${esc(t)}">${esc(t)}</button>`).join('')}
    </div>` : ''}

    ${shown.length ? `<div class="deck-grid">${cards}</div>` : `<section class="card"><div class="empty">${decks.length ? 'No decks have that tag.' : 'No decks yet. Create one above to start your first set of cards.'}</div></section>`}`;
}
