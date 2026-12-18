// Health trackers page: sleep monitor, water intake, mood for 5 parts of the
// day and meal tracking. These pages read state only; actions.js makes every
// change.

import { icon } from './icons.js?v=20261217zt';
import {
  esc, addDays, formatDayLong, formatDayMonth, weekdayShort, startOfWeek,
} from './logic.js?v=20261217zt';
import { pl } from './views-core.js?v=20261217zt';
import {
  normalizeHealthTrackers, validDay, sleepFor, sleepSummary, sleepInsights, sleepStreak, waterFor, waterSummary,
  waterGlass, waterLitresFor, waterGoalLitres, moodFor, moodSummary, mealsFor, mealsSummary, healthTrends,
  dailyFor, dailySummary, stepsTrend, weightTrend, STEPS_GOAL_DEFAULT, CALORIES_GOAL_DEFAULT, SORENESS_LABELS,
  TRACKER_TABS, SLEEP_QUALITIES, MOOD_PARTS, MOOD_LABELS, MEAL_SLOTS, WATER_TARGET_MAX, WATER_GLASS_MIN, WATER_GLASS_MAX,
} from './health-trackers.js?v=20261217zt';

const TAB_LABELS = { sleep: 'Sleep', water: 'Water', mood: 'Mood', meals: 'Meals', activity: 'Activity', body: 'Body' };
const MEASUREMENTS = [
  ['waist', 'Waist'], ['chest', 'Chest'], ['hips', 'Hips'], ['arm', 'Arm'], ['thigh', 'Thigh'],
];
const QUALITY_LABEL = { good: 'Good sleep', average: 'Average sleep', poor: 'Poor sleep' };

function selectedTab(ui) {
  return TRACKER_TABS.includes(ui.trackerTab) ? ui.trackerTab : 'sleep';
}

function selectedDay(ctx) {
  return validDay(ctx.ui.trackerDay) || ctx.todayKey;
}

function dayCell(k, opts) {
  const d = Number(k.slice(8, 10));
  const cls = ['ht-day'];
  if (opts.tone) cls.push(opts.tone);
  if (k === opts.selected) cls.push('on');
  if (k === opts.today) cls.push('today');
  if (opts.extra) cls.push(opts.extra);
  return `<button type="button" class="${cls.join(' ')}" data-act="ht-day-pick" data-key="${k}" aria-pressed="${k === opts.selected ? 'true' : 'false'}" title="${esc(formatDayLong(k))}${opts.title ? ` · ${esc(opts.title)}` : ''}">
      <span class="ht-day-dow">${esc(weekdayShort(k).slice(0, 2))}</span>
      <span class="ht-day-num">${d}</span>
      <span class="ht-day-val">${esc(opts.value || '—')}</span>
    </button>`;
}

function statCard(label, iconName, value, unit, sub) {
  return `<div class="card stat">
      <div class="stat-top"><span>${esc(label)}</span>${icon(iconName, 16)}</div>
      <div class="stat-val">${value}${unit ? `<small>${esc(unit)}</small>` : ''}</div>
      <div class="stat-sub">${sub}</div>
    </div>`;
}

/* ------------------------------------------------------------------- sleep */

function sleepTab(ctx, trackers, day) {
  const { todayKey } = ctx;
  const data = sleepFor(trackers, day);
  const sum = sleepSummary(trackers, todayKey);
  const ins = sleepInsights(trackers, todayKey);
  const streak = sleepStreak(trackers, todayKey);
  const days = Array.from({ length: 14 }, (_, i) => addDays(todayKey, i - 13));
  const cells = days.map((k) => {
    const s = sleepFor(trackers, k);
    const tone = s.quality || '';
    const value = s.hours ? `${s.hours}h` : '—';
    const title = [s.hours ? `${s.hours} hours` : '', QUALITY_LABEL[s.quality] || ''].filter(Boolean).join(' · ');
    return dayCell(k, { tone, selected: day, today: todayKey, value, title });
  }).join('');
  const qualityBtns = SLEEP_QUALITIES.map((q) => `<button type="button" class="ht-quality ${q.id}${data.quality === q.id ? ' on' : ''}" data-act="ht-sleep-quality" data-quality="${q.id}" aria-pressed="${data.quality === q.id ? 'true' : 'false'}">${esc(q.label)}</button>`).join('');

  return `<div class="grid stats-4">
      ${statCard('Last night', 'clock', sum.lastNight ? esc(String(sum.lastNight)) : '—', sum.lastNight ? 'h' : '', sum.quality ? esc(QUALITY_LABEL[sum.quality]) : 'Log sleep below.')}
      ${statCard('Sleep quality', 'heart', sum.quality ? esc(QUALITY_LABEL[sum.quality].split(' ')[0]) : '—', '', 'Good, average or poor sleep.')}
      ${statCard('7-night average', 'progress', sum.avg7 ? esc(String(sum.avg7)) : '—', sum.avg7 ? 'h' : '', `${pl(sum.nights7, 'night')} logged this week`)}
      ${statCard('Quality mix', 'star', String(sum.good), 'good', `${sum.average} average · ${sum.poor} poor this week`)}
    </div>

    <div class="ht-split">
      <section class="card">
        <div class="card-head">
          <span class="card-title">${icon('clock', 15)} Sleep monitor</span>
          <span class="hint" style="margin-left:auto">${esc(formatDayLong(day))}</span>
        </div>
        <div class="ht-sleep-grid">
          <label class="field"><span class="field-label">Bedtime</span><input class="input small" type="time" data-ht-sleep="bedtime" value="${esc(data.bedtime)}" aria-label="Bedtime" /></label>
          <label class="field"><span class="field-label">Wake time</span><input class="input small" type="time" data-ht-sleep="wake" value="${esc(data.wake)}" aria-label="Wake time" /></label>
          <label class="field"><span class="field-label">Hours slept</span><input class="input small" type="number" data-ht-sleep="hours" min="0" max="24" step="0.25" value="${data.hours ? esc(String(data.hours)) : ''}" placeholder="0" aria-label="Hours slept" /></label>
        </div>
        <div class="field" style="margin-top:10px">
          <span class="field-label">How was the sleep?</span>
          <div class="ht-quality-row" role="group" aria-label="Sleep quality">${qualityBtns}</div>
        </div>
        <label class="field" style="margin-top:10px"><span class="field-label">Sleep note (optional)</span>
          <input class="input" data-ht-sleep-note value="${esc(data.note)}" placeholder="What helped or broke your sleep?" maxlength="300" autocomplete="off" aria-label="Sleep note" />
        </label>
        <p class="hint" style="margin-top:8px">Hours fill in from bedtime and wake time. Change them if you like. A sleep score uses hours up to 8 h (60 points) and quality (40 points).</p>
      </section>

      <section class="card">
        <div class="card-head">
          <span class="card-title">${icon('calendar', 15)} Sleep tracking · last 14 nights</span>
          <span class="hint" style="margin-left:auto">Pick a day to edit it</span>
        </div>
        <div class="ht-grid">${cells}</div>
        <div class="ht-legend">
          <span><i class="ht-swatch good"></i> Good sleep</span>
          <span><i class="ht-swatch average"></i> Average sleep</span>
          <span><i class="ht-swatch poor"></i> Poor sleep</span>
        </div>
      </section>
    </div>

    <section class="card" style="margin-top:14px" aria-label="Sleep insights">
      <div class="card-head">
        <span class="card-title">${icon('progress', 15)} Sleep insights · last 7 nights</span>
        <span class="hint" style="margin-left:auto">${pl(ins.logged, 'night')} logged</span>
      </div>
      <div class="ht-streak-grid">
        <div class="ht-streak-big"><b>${ins.avgScore ? esc(String(ins.avgScore)) : '—'}</b><small>average sleep score (of 100)</small></div>
        <div class="ht-streak-big"><b>${ins.nights7h}</b><small>nights with 7+ hours</small></div>
        <div class="ht-streak-big"><b>${ins.avgBedtime || '—'}</b><small>average bedtime</small></div>
        <div class="ht-streak-big"><b>${ins.avgWake || '—'}</b><small>average wake time</small></div>
        <div class="ht-streak-big"><b>${streak.current}</b><small>night streak with 7+ hours</small></div>
        <div class="ht-streak-big"><b>${ins.notes}</b><small>sleep notes saved</small></div>
      </div>
      <p class="hint">${ins.logged ? `${pl(ins.logged, 'night')} logged in the last ${ins.days}, average ${ins.avgHours} hours. ${ins.avgScore}/100 average sleep score based on hours and quality.` : 'Log sleep to see your sleep score, bedtime and wake time averages.'}</p>
    </section>`;
}

/* ------------------------------------------------------------------- water */

function waterTab(ctx, trackers, day) {
  const { todayKey } = ctx;
  const count = waterFor(trackers, day);
  const sum = waterSummary(trackers, todayKey);
  const target = sum.target;
  const glass = waterGlass(trackers);
  const litres = waterLitresFor(trackers, day);
  const goalLitres = waterGoalLitres(trackers);
  const dots = Array.from({ length: Math.min(target, 16) }, (_, i) => `<i class="${i < count ? 'on' : ''}"></i>`).join('');
  const days = Array.from({ length: 14 }, (_, i) => addDays(todayKey, i - 13));
  const cells = days.map((k) => {
    const n = waterFor(trackers, k);
    const tone = n >= target ? 'met' : n > 0 ? 'missed' : '';
    const title = n ? `${n} of ${target} glasses` : 'Not logged';
    return dayCell(k, { tone, selected: day, today: todayKey, value: n ? `${n}/${target}` : '—', title });
  }).join('');

  return `<div class="grid stats-4">
      ${statCard('Water today', 'heart', String(sum.today), 'glasses', `${sum.todayLitres} of ${sum.goalLitres} L. Target: ${target} glasses a day.`)}
      ${statCard('Daily target', 'target', String(target), 'glasses', `${goalLitres} L a day at ${glass} ml a glass.`)}
      ${statCard('Days met this week', 'check', String(sum.met7), 'of 7', 'A day counts when it reaches the target.')}
      ${statCard('7-day average', 'progress', sum.avg7 ? esc(String(sum.avg7)) : '—', sum.avg7 ? 'glasses' : '', `${pl(sum.days7, 'day')} logged this week`)}
    </div>

    <div class="ht-split">
      <section class="card">
        <div class="card-head">
          <span class="card-title">${icon('heart', 15)} Water monitor</span>
          <span class="hint" style="margin-left:auto">${esc(formatDayLong(day))}</span>
        </div>
        <div class="ht-water-big">
          <button type="button" class="water-step" data-act="ht-water-step" data-delta="-1" aria-label="Remove one glass">−</button>
          <span class="ht-water-count">${count}</span>
          <button type="button" class="water-step" data-act="ht-water-step" data-delta="1" aria-label="Add one glass">+</button>
          <span class="hint">of ${target} glasses</span>
        </div>
        <div class="ht-water-dots" aria-hidden="true">${dots}</div>
        <p class="hint" style="margin-top:6px"><span class="ht-water-litres">${litres} of ${goalLitres} L</span> · ${count} glasses of ${glass} ml on ${esc(formatDayLong(day))}</p>
        <div class="ht-sleep-grid" style="margin-top:12px">
          <label class="field"><span class="field-label">Daily target (glasses)</span>
            <input class="input small" type="number" data-ht-water-target="1" min="1" max="${WATER_TARGET_MAX}" step="1" value="${target}" aria-label="Daily water target in glasses" />
          </label>
          <label class="field"><span class="field-label">Glass size (ml)</span>
            <input class="input small" type="number" data-ht-water-glass="1" min="${WATER_GLASS_MIN}" max="${WATER_GLASS_MAX}" step="50" value="${glass}" aria-label="Water glass size in millilitres" />
          </label>
        </div>
        <p class="hint" style="margin-top:8px">Tap + after each glass. Days that reach the target count as achieved. Litres use your glass size.</p>
      </section>

      <section class="card">
        <div class="card-head">
          <span class="card-title">${icon('calendar', 15)} Hydration tracking · last 14 days</span>
          <span class="hint" style="margin-left:auto">Pick a day to edit it</span>
        </div>
        <div class="ht-grid">${cells}</div>
        <div class="ht-legend">
          <span><i class="ht-swatch met"></i> Achieved</span>
          <span><i class="ht-swatch missed"></i> Missed</span>
        </div>
      </section>
    </div>`;
}

/* -------------------------------------------------------------------- mood */

function moodTab(ctx, trackers, day) {
  const { todayKey } = ctx;
  const data = moodFor(trackers, day);
  const sum = moodSummary(trackers, todayKey);
  const rows = MOOD_PARTS.map((part) => {
    const cur = data[part.id] || 0;
    const btns = [1, 2, 3, 4, 5].map((n) => `<button type="button" class="scale-btn ht-mood-btn mood-${n}${cur === n ? ' on' : ''}" data-act="ht-mood-set" data-part="${part.id}" data-value="${n}" aria-pressed="${cur === n ? 'true' : 'false'}" title="${esc(MOOD_LABELS[n - 1])}">${n}</button>`).join('');
    return `<div class="checkin-row">
        <span class="checkin-label">${esc(part.label)}</span>
        <div class="scale-dots" role="group" aria-label="${esc(part.label)} mood">${btns}</div>
        <span class="checkin-val">${cur ? esc(MOOD_LABELS[cur - 1]) : 'Not set'}</span>
      </div>`;
  }).join('');

  const days = Array.from({ length: 7 }, (_, i) => addDays(todayKey, i - 6));
  const heads = days.map((k) => `<button type="button" class="ht-mood-head${k === day ? ' on' : ''}${k === todayKey ? ' today' : ''}" data-act="ht-day-pick" data-key="${k}" title="${esc(formatDayLong(k))}">${esc(weekdayShort(k).slice(0, 2))} ${Number(k.slice(8, 10))}</button>`).join('');
  const gridRows = MOOD_PARTS.map((part) => {
    const cells = days.map((k) => {
      const n = moodFor(trackers, k)[part.id] || 0;
      const label = n ? MOOD_LABELS[n - 1] : 'Not logged';
      return `<span class="ht-mood-cell${n ? ` mood-${n}` : ''}" title="${esc(part.label)} · ${esc(formatDayLong(k))} · ${esc(label)}">${n ? n : ''}</span>`;
    }).join('');
    return `<span class="ht-mood-part">${esc(part.label)}</span>${cells}`;
  }).join('');

  return `<div class="grid stats-4">
      ${statCard('Today’s mood', 'heart', sum.avgToday ? esc(String(sum.avgToday)) : '—', sum.avgToday ? 'of 5' : '', `${sum.partsToday} of 5 parts logged today`)}
      ${statCard('Parts logged today', 'check', String(sum.partsToday), 'of 5', 'Morning, midday, afternoon, evening and night.')}
      ${statCard('7-day average', 'progress', sum.avg7 ? esc(String(sum.avg7)) : '—', sum.avg7 ? 'of 5' : '', 'All parts logged this week.')}
      ${statCard('Mood entries this week', 'star', String(sum.entries7), '', 'One entry for each part of the day.')}
    </div>

    <div class="ht-split">
      <section class="card">
        <div class="card-head">
          <span class="card-title">${icon('sun', 15)} Mood · 5 parts of the day</span>
          <span class="hint" style="margin-left:auto">${esc(formatDayLong(day))}</span>
        </div>
        ${rows}
        <p class="hint" style="margin-top:8px">Tap a number for each part of the day. Tap the same number again to clear it.</p>
      </section>

      <section class="card">
        <div class="card-head">
          <span class="card-title">${icon('calendar', 15)} Mood tracking · last 7 days</span>
          <span class="hint" style="margin-left:auto">Pick a day to edit it</span>
        </div>
        <div class="ht-mood-grid">
          <span class="ht-mood-part"></span>${heads}
          ${gridRows}
        </div>
        <div class="ht-legend">
          ${MOOD_LABELS.map((label, i) => `<span><i class="ht-swatch mood-${i + 1}"></i> ${i + 1} ${esc(label)}</span>`).join('')}
        </div>
      </section>
    </div>`;
}

/* ------------------------------------------------------------------- meals */

function mealsTab(ctx, trackers, day) {
  const { todayKey } = ctx;
  const data = mealsFor(trackers, day);
  const sum = mealsSummary(trackers, todayKey);
  const fields = MEAL_SLOTS.map((slot) => `<label class="field">
      <span class="field-label">${esc(slot.label)}</span>
      <input class="input" data-ht-meal="${slot.id}" value="${esc(data[slot.id])}" placeholder="What did you eat for ${esc(slot.label.toLowerCase())}?" maxlength="160" autocomplete="off" aria-label="${esc(slot.label)}" />
    </label>`).join('');
  const weekStart = startOfWeek(day);
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const weekCells = weekDays.map((k) => {
    const d = mealsFor(trackers, k);
    const n = MEAL_SLOTS.filter((s) => d[s.id]).length;
    return dayCell(k, {
      selected: day, today: todayKey, value: `${n}/4`, tone: n === MEAL_SLOTS.length ? 'met' : '',
      extra: n === MEAL_SLOTS.length ? 'full' : '', title: `${n} of 4 meals logged`,
    });
  }).join('');

  return `<div class="grid stats-4">
      ${statCard('Meals today', 'heart', String(sum.today), 'of 4', 'Breakfast, lunch, dinner and snacks.')}
      ${statCard('Meals this week', 'tasks', String(sum.week), '', 'Logged in the last 7 days.')}
      ${statCard('Full days this week', 'check', String(sum.fullDays7), 'of 7', 'Days with all 4 meals logged.')}
      ${statCard('Days tracked', 'calendar', String(sum.days7), 'of 7', 'Days with at least one meal.')}
    </div>

    <div class="ht-split">
      <section class="card">
        <div class="card-head">
          <span class="card-title">${icon('sun', 15)} Meal tracking</span>
          <span class="hint" style="margin-left:auto">${esc(formatDayLong(day))}</span>
        </div>
        <div class="ht-meal-grid">${fields}</div>
        <p class="hint" style="margin-top:8px">Write what you ate or plan to eat. Each meal saves as you type.</p>
      </section>

      <section class="card">
        <div class="card-head">
          <span class="card-title">${icon('calendar', 15)} Week of ${esc(formatDayMonth(weekStart))}</span>
          <span class="hint" style="margin-left:auto">Pick a day to log its meals</span>
        </div>
        <div class="ht-week">${weekCells}</div>
        <div class="ht-legend">
          <span><i class="ht-swatch met"></i> All 4 meals logged</span>
          <span><i class="ht-swatch missed"></i> Some meals logged</span>
        </div>
      </section>
    </div>`;
}

/* --------------------------------------------------------------- activity */

function activityTab(ctx, trackers, day) {
  const { todayKey } = ctx;
  const data = dailyFor(trackers, day);
  const sum = dailySummary(trackers, todayKey);
  const stepsGoal = STEPS_GOAL_DEFAULT;
  const days = Array.from({ length: 14 }, (_, i) => addDays(todayKey, i - 13));
  const cells = days.map((k) => {
    const d = dailyFor(trackers, k);
    const n = d.steps || 0;
    const tone = n >= stepsGoal ? 'met' : n > 0 ? 'missed' : '';
    const short = n >= 1000 ? `${Math.round((n / 1000) * 10) / 10}k` : n ? String(n) : '—';
    return dayCell(k, {
      tone, selected: day, today: todayKey, value: short,
      title: n ? `${n} steps${n >= stepsGoal ? ' · goal met' : ` · ${stepsGoal} goal`}` : 'Not logged',
    });
  }).join('');
  const stepsPct = Math.min(100, Math.round((data.steps / stepsGoal) * 100));
  return `<div class="grid stats-4">
      ${statCard('Steps today', 'tasks', data.steps ? esc(String(data.steps)) : '—', data.steps ? 'steps' : '', `Goal: ${stepsGoal} steps · ${stepsPct}% of goal.`)}
      ${statCard('Heart rate', 'heart', data.heartRate ? esc(String(data.heartRate)) : '—', data.heartRate ? 'bpm' : '', sum.hrAvg7 ? `7-day average: ${sum.hrAvg7} bpm.` : 'Log your resting heart rate below.')}
      ${statCard('Calories today', 'flame', data.calories ? esc(String(data.calories)) : '—', data.calories ? 'kcal' : '', `7-day average: ${sum.calAvg7 ? sum.calAvg7 : '—'} kcal · goal ${CALORIES_GOAL_DEFAULT}.`)}
      ${statCard('Steps · 7-day average', 'progress', sum.stepsAvg7 ? esc(String(Math.round(sum.stepsAvg7))) : '—', '', `${pl(sum.stepsDays7, 'day')} logged this week.`)}
    </div>

    <div class="ht-split">
      <section class="card">
        <div class="card-head">
          <span class="card-title">${icon('tasks', 15)} Steps, heart rate and calories</span>
          <span class="hint" style="margin-left:auto">${esc(formatDayLong(day))}</span>
        </div>
        <div class="ht-sleep-grid">
          <label class="field"><span class="field-label">Steps</span>
            <input class="input small" type="number" data-ht-daily="steps" min="0" max="100000" step="100" value="${data.steps ? esc(String(data.steps)) : ''}" placeholder="8000" aria-label="Steps" />
          </label>
          <label class="field"><span class="field-label">Heart rate (bpm)</span>
            <input class="input small" type="number" data-ht-daily="heartRate" min="30" max="250" step="1" value="${data.heartRate ? esc(String(data.heartRate)) : ''}" placeholder="68" aria-label="Heart rate" />
          </label>
          <label class="field"><span class="field-label">Calories (kcal)</span>
            <input class="input small" type="number" data-ht-daily="calories" min="0" max="20000" step="50" value="${data.calories ? esc(String(data.calories)) : ''}" placeholder="2200" aria-label="Calories" />
          </label>
        </div>
        <div class="ht-water-dots" aria-hidden="true">${Array.from({ length: 10 }, (_, i) => `<i class="${(i + 1) * 10 <= stepsPct ? 'on' : ''}"></i>`).join('')}</div>
        <p class="hint" style="margin-top:8px">Steps count toward ${stepsGoal} a day. Heart rate is your resting rate. Each field saves as you type.</p>
      </section>

      <section class="card">
        <div class="card-head">
          <span class="card-title">${icon('calendar', 15)} Steps · last 14 days</span>
          <span class="hint" style="margin-left:auto">Pick a day to edit it</span>
        </div>
        <div class="ht-grid">${cells}</div>
        <div class="ht-legend">
          <span><i class="ht-swatch met"></i> Goal met</span>
          <span><i class="ht-swatch missed"></i> Logged</span>
        </div>
      </section>
    </div>`;
}

/* ------------------------------------------------------------------- body */

function bodyTab(ctx, trackers, day) {
  const { todayKey } = ctx;
  const data = dailyFor(trackers, day);
  const sum = dailySummary(trackers, todayKey);
  const wt = weightTrend(trackers, todayKey, 90);
  const measureFields = MEASUREMENTS.map(([id, label]) => `<label class="field">
      <span class="field-label">${label} (cm)</span>
      <input class="input small" type="number" data-ht-daily="${id}" min="10" max="300" step="0.5" value="${data[id] ? esc(String(data[id])) : ''}" placeholder="—" aria-label="${label} in cm" />
    </label>`).join('');
  const soreButtons = [1, 2, 3, 4, 5].map((n) => `<button type="button" class="ht-quality${data.soreness === n ? ' on' : ''}" data-act="ht-soreness-set" data-level="${n}" aria-pressed="${data.soreness === n ? 'true' : 'false'}">${n} · ${esc(SORENESS_LABELS[n])}</button>`).join('');
  const readings = wt.rows.slice(-8).map((r) => `<li><span>${esc(formatDayLong(r.day))}</span><b>${esc(String(r.weightKg))} kg</b></li>`).join('');
  const wtChange = sum.weightChange ? `${sum.weightChange > 0 ? '+' : ''}${sum.weightChange} kg from last reading` : 'No earlier reading to compare.';
  return `<div class="grid stats-4">
      ${statCard('Weight', 'heart', sum.weight ? esc(String(sum.weight)) : '—', sum.weight ? 'kg' : '', sum.weightDay ? `${wtChange} · last on ${esc(formatDayLong(sum.weightDay))}` : 'Log your weight below.')}
      ${statCard('Weight change', 'progress', sum.weightChange ? `${sum.weightChange > 0 ? '+' : ''}${sum.weightChange}` : '0', 'kg', wt.rows.length ? `${wt.rows.length} readings · ${wt.min} to ${wt.max} kg` : 'Add two readings to see the change.')}
      ${statCard('Waist', 'tasks', sum.waist ? esc(String(sum.waist)) : '—', sum.waist ? 'cm' : '', sum.waistChange ? `${sum.waistChange > 0 ? '+' : ''}${sum.waistChange} cm from last reading.` : 'No earlier waist reading.')}
      ${statCard('Soreness today', 'flame', data.soreness ? esc(String(data.soreness)) : '—', data.soreness ? 'of 5' : '', data.soreness ? `${esc(SORENESS_LABELS[data.soreness])}${data.sorenessArea ? ` · ${esc(data.sorenessArea)}` : ''}` : 'Set how sore you feel below.')}
    </div>

    <div class="ht-split">
      <section class="card">
        <div class="card-head">
          <span class="card-title">${icon('heart', 15)} Weight, measurements and soreness</span>
          <span class="hint" style="margin-left:auto">${esc(formatDayLong(day))}</span>
        </div>
        <div class="ht-sleep-grid">
          <label class="field"><span class="field-label">Weight (kg)</span>
            <input class="input small" type="number" data-ht-daily="weightKg" min="20" max="400" step="0.1" value="${data.weightKg ? esc(String(data.weightKg)) : ''}" placeholder="68.4" aria-label="Weight in kg" />
          </label>
        </div>
        <div class="field" style="margin-top:10px">
          <span class="field-label">Soreness</span>
          <div class="ht-quality-row" role="group" aria-label="Soreness">${soreButtons}</div>
        </div>
        <label class="field" style="margin-top:10px"><span class="field-label">Sore area (optional)</span>
          <input class="input" data-ht-daily="sorenessArea" value="${esc(data.sorenessArea)}" placeholder="e.g. Legs, shoulders, lower back" maxlength="80" autocomplete="off" aria-label="Sore area" />
        </label>
        <div class="ht-measure-grid" style="margin-top:10px">${measureFields}</div>
        <p class="hint" style="margin-top:8px">Body measurements use centimetres. Tap a soreness number again to clear it. Every field saves as you type.</p>
      </section>

      <section class="card">
        <div class="card-head">
          <span class="card-title">${icon('progress', 15)} Weight history</span>
          <span class="hint" style="margin-left:auto">${pl(wt.rows.length, 'reading')}</span>
        </div>
        ${readings ? `<ul class="ht-readings">${readings}</ul>` : '<p class="hint">Add a weight reading to start your history.</p>'}
        <p class="hint" style="margin-top:8px">${wt.rows.length ? `Change over the last ${wt.days} days: ${wt.change > 0 ? '+' : ''}${wt.change} kg.` : 'Readings appear here newest last.'}</p>
      </section>
    </div>`;
}

/* ----------------------------------------------------------------- trends */

function healthTrendsHtml(ctx, trackers) {
  const trend = healthTrends(trackers, ctx.todayKey);
  const sm = trend.sleepMood;
  const water = trend.water;
  const debt = trend.sleepDebt;
  const weekdays = trend.moodWeekday;
  const hyd = trend.hydration30;
  const meals = trend.meal30;
  const bar = (label, value, cls) => {
    const pct = Math.max(0, Math.min(100, Math.round((Number(value) / 5) * 100)));
    return `<div class="ht-trend-row">
        <span>${esc(label)}</span>
        <div class="ht-trend-bar"><i class="${cls}" style="width:${pct}%"></i></div>
        <b>${value ? esc(String(value)) : '—'}</b>
      </div>`;
  };
  const sleepBody = sm.pairs
    ? `${bar('Mood after 7+ h sleep', sm.highAvg, 'high')}
      ${bar('Mood under 7 h sleep', sm.lowAvg, 'low')}
      <p class="hint">${sm.highN ? `${pl(sm.highN, 'night')} of 7+ h` : 'No 7+ h nights yet'} · ${sm.lowN ? `${pl(sm.lowN, 'night')} under 7 h` : 'No short nights yet'}${sm.highN && sm.lowN ? ` · ${sm.diff > 0 ? '+' : ''}${sm.diff} mood points with more sleep` : ''}${sm.pairs >= 3 ? ` · correlation ${sm.corr}` : ''}</p>`
    : '<p class="hint">Log sleep hours and a mood score on the same day to see how they relate.</p>';
  const dots = water.recent.map((d) => `<i class="${d.met ? 'met' : d.glasses > 0 ? 'missed' : ''}" title="${esc(formatDayLong(d.day))} · ${d.glasses} of ${water.target} glasses"></i>`).join('');
  const waterBody = `<div class="ht-streak-grid">
      <div class="ht-streak-big"><b>${water.current}</b><small>${water.current === 1 ? 'day' : 'days'} current streak</small></div>
      <div class="ht-streak-big"><b>${water.best}</b><small>best streak</small></div>
      <div class="ht-streak-big"><b>${water.days7}</b><small>of 7 days met</small></div>
    </div>
    <div class="ht-trend-dots" aria-label="Last 14 days of water target">${dots}</div>
    <p class="hint">${water.current ? `Keep going: ${water.target} glasses today keeps the streak.` : `Reach ${water.target} glasses to start a new streak.`} ${water.days30} of the last 30 days met the target.</p>`;

  const debtNights = debt.nights.map((n) => `<i class="${n.hours <= 0 ? '' : n.missing > 0 ? 'missed' : 'met'}" title="${esc(formatDayLong(n.day))} · ${n.hours ? `${n.hours} h${n.missing ? ` · ${n.missing} h short` : ' · goal met'}` : 'Not logged'}"></i>`).join('');
  const debtBody = `<div class="ht-streak-grid">
      <div class="ht-streak-big"><b>${debt.debt ? esc(String(debt.debt)) : '0'}</b><small>hours of sleep debt</small></div>
      <div class="ht-streak-big"><b>${debt.avg ? esc(String(debt.avg)) : '—'}</b><small>average hours a night</small></div>
      <div class="ht-streak-big"><b>${debt.shortNights}</b><small>${debt.shortNights === 1 ? 'short night' : 'short nights'}</small></div>
    </div>
    <div class="ht-trend-dots" aria-label="Last 7 nights against the 8 hour goal">${debtNights}</div>
    <p class="hint">${debt.logged ? `${pl(debt.logged, 'night')} logged in the last ${debt.days}. Goal: ${debt.need} hours a night.` : `Log sleep to see your weekly sleep debt against ${debt.need} hours a night.`}${debt.debt >= 5 ? ' A short night or two this week will help you catch up.' : ''}</p>`;

  const weekdayRows = weekdays.weekdays.map((w) => bar(w.label, w.avg ? w.avg.toFixed(1) : 0, 'mood')).join('');
  const weekdayBody = `<div class="ht-trend-rows">${weekdayRows}</div>
    <p class="hint">${weekdays.best ? `Best day: ${esc(weekdays.best.label)} (${weekdays.best.avg} of 5) · Lowest: ${esc(weekdays.low.label)} (${weekdays.low.avg} of 5) · ${pl(weekdays.logged, 'day')} logged in the last ${weekdays.days} days.` : `Log mood on a few days to compare weekdays across the last ${weekdays.days} days.`}</p>`;

  const hydDots = hyd.rows.map((d) => `<i class="${d.met ? 'met' : d.glasses > 0 ? 'missed' : ''}" title="${esc(formatDayLong(d.day))} · ${d.glasses} of ${hyd.target} glasses"></i>`).join('');
  const hydBody = `<div class="ht-streak-grid">
      <div class="ht-streak-big"><b>${hyd.met}</b><small>of ${hyd.days} days met</small></div>
      <div class="ht-streak-big"><b>${hyd.avg ? esc(String(hyd.avg)) : '—'}</b><small>average glasses</small></div>
      <div class="ht-streak-big"><b>${hyd.metPct}%</b><small>goal days</small></div>
    </div>
    <div class="ht-trend-dots" aria-label="Last 30 days of water target">${hydDots}</div>
    <p class="hint">${hyd.logged ? `${pl(hyd.logged, 'day')} logged in the last ${hyd.days}, ${hyd.total} glasses in total.` : `Log water to see your ${hyd.days}-day hydration trend for a ${hyd.target} glass goal.`}</p>`;

  const mealDots = meals.rows.map((d) => `<i class="${d.full ? 'met' : d.count > 0 ? 'missed' : ''}" title="${esc(formatDayLong(d.day))} · ${d.count} of ${meals.slots} meals logged"></i>`).join('');
  const mealBody = `<div class="ht-streak-grid">
      <div class="ht-streak-big"><b>${meals.full}</b><small>full days</small></div>
      <div class="ht-streak-big"><b>${meals.logged}</b><small>days tracked</small></div>
      <div class="ht-streak-big"><b>${meals.avg ? esc(String(meals.avg)) : '—'}</b><small>meals on tracked days</small></div>
    </div>
    <div class="ht-trend-dots" aria-label="Last 30 days of meal logging">${mealDots}</div>
    <p class="hint">${meals.logged ? `${meals.total} meals logged in the last ${meals.days} days. ${meals.full} ${meals.full === 1 ? 'day had' : 'days had'} all ${meals.slots} meals.` : `Log meals to see your ${meals.days}-day meal trend.`}</p>`;

  return `<section class="card ht-trends" aria-label="Health trends">
      <div class="card-head">
        <span class="card-title">${icon('progress', 15)} Health trends</span>
        <span class="hint" style="margin-left:auto">From your saved sleep, mood, water, meal and body logs</span>
      </div>
      <div class="ht-trend-cards">
        <article class="ht-trend-card">
          <div class="ht-trend-head"><b>${icon('clock', 14)} Sleep vs mood</b><span class="hint">${pl(sm.pairs, 'paired day')}</span></div>
          ${sleepBody}
        </article>
        <article class="ht-trend-card">
          <div class="ht-trend-head"><b>${icon('heart', 14)} Water streaks</b><span class="hint">${esc(String(water.target))} glasses target</span></div>
          ${waterBody}
        </article>
        <article class="ht-trend-card">
          <div class="ht-trend-head"><b>${icon('clock', 14)} Weekly sleep debt</b><span class="hint">${esc(String(debt.need))} h goal</span></div>
          ${debtBody}
        </article>
        <article class="ht-trend-card">
          <div class="ht-trend-head"><b>${icon('sun', 14)} Mood by weekday</b><span class="hint">${pl(weekdays.days, 'day')}</span></div>
          ${weekdayBody}
        </article>
        <article class="ht-trend-card">
          <div class="ht-trend-head"><b>${icon('heart', 14)} 30-day hydration</b><span class="hint">${esc(String(hyd.target))} glasses goal</span></div>
          ${hydBody}
        </article>
        <article class="ht-trend-card">
          <div class="ht-trend-head"><b>${icon('tasks', 14)} 30-day meals</b><span class="hint">${meals.slots} meals a day</span></div>
          ${mealBody}
        </article>
      </div>
    </section>`;
}

/* -------------------------------------------------------------------- page */

export function viewHealthTrackers(ctx) {
  const { ui, todayKey } = ctx;
  const trackers = normalizeHealthTrackers(ctx.state.healthTrackers);
  const tab = selectedTab(ui);
  const day = selectedDay(ctx);
  const tabs = TRACKER_TABS.map((id) => `<button type="button" class="wd-tab${id === tab ? ' on' : ''}" data-act="ht-tab" data-tab="${id}"${id === tab ? ' aria-current="true"' : ''}>${esc(TAB_LABELS[id])}</button>`).join('');
  const body = tab === 'water' ? waterTab(ctx, trackers, day)
    : tab === 'mood' ? moodTab(ctx, trackers, day)
      : tab === 'meals' ? mealsTab(ctx, trackers, day)
        : tab === 'activity' ? activityTab(ctx, trackers, day)
          : tab === 'body' ? bodyTab(ctx, trackers, day)
            : sleepTab(ctx, trackers, day);

  return `<div class="page-head">
      <div class="page-head-main">
        <div class="eyebrow">Pages · Health trackers</div>
        <h1 class="page-title">Health Trackers</h1>
        <p class="page-sub">Sleep monitor, water intake, mood for 5 parts of the day, meals, steps, heart rate, calories, weight, measurements and soreness. Every change saves as you type.</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn small" data-act="ht-day-prev" aria-label="Previous day">${icon('left', 13)} Prev</button>
        <button type="button" class="btn small" data-act="ht-day-today">Today</button>
        <button type="button" class="btn small" data-act="ht-day-next" aria-label="Next day">Next ${icon('right', 13)}</button>
        <button type="button" class="btn small" data-nav="gym">${icon('heart', 14)} Gym log</button>
        <button type="button" class="btn small" data-nav="journal">${icon('notes', 14)} Daily diary</button>
      </div>
    </div>

    <nav class="wd-tabs" aria-label="Health trackers">${tabs}</nav>
    <div class="ht-daybar">
      <b>${icon('calendar', 14)} ${esc(formatDayLong(day))}</b>
      <span class="hint">${day === todayKey ? 'Today' : 'Pick Today to jump back.'}</span>
    </div>

    ${healthTrendsHtml(ctx, trackers)}
    ${body}`;
}
