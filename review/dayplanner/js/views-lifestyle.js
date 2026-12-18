// Lifestyle pages: yearly goals, yearly review, letter to myself, reading list,
// bucket list, birthdays and dates, self-care checklist, cleaning planner,
// grocery list and bill tracker. These pages read state only; actions.js makes
// every change.

import { icon } from './icons.js?v=20261217zs';
import {
  esc, formatDayLong, formatDayMonth, weekdayShort, weekDates,
} from './logic.js?v=20261217zs';
import { pl } from './views-core.js?v=20261217zs';
import {
  normalizeLifestyle, validYearKey, yearlyGoalsFor, yearlyReviewFor, letterFor, daysUntil, booksSummary, bucketSummary,
  upcomingDates, selfcareSummary, cleaningSummary, grocerySummary, billsSummary, GOAL_AREAS, REVIEW_GOALS, REVIEW_FIELDS,
  REVIEW_ACCOMPLISHMENTS, BOOK_STATUSES, BUCKET_CATS, CLEAN_AREAS, CLEAN_FREQS,
} from './lifestyle.js?v=20261217zs';

const LIFE_TABS = [
  ['yearlygoals', 'Yearly goals'],
  ['yearlyreview', 'Yearly review'],
  ['letter', 'Letter'],
  ['readinglist', 'Reading'],
  ['bucketlist', 'Bucket list'],
  ['birthdays', 'Dates'],
  ['selfcare', 'Self-care'],
  ['cleaning', 'Cleaning'],
  ['grocery', 'Grocery'],
  ['bills', 'Bills'],
];

const REVIEW_LABELS = {
  hardest: ['The hardest thing about this year was…', 'What made it hard?'],
  didWell: ['What did I do well?', 'Wins, habits and choices that helped…'],
  improve: ['What do I need to improve?', 'One thing to do better next year…'],
  lessons: ['Biggest lessons', 'What did this year teach you?'],
  grateful: ['Grateful for', 'People, moments and small things…'],
  nextYear: ['How to make next year better', 'A few clear changes…'],
};

function lifeTabs(active) {
  return `<nav class="wd-tabs" aria-label="Lifestyle pages">${LIFE_TABS.map(([id, label]) => `<button type="button" class="wd-tab${id === active ? ' on' : ''}" data-nav="${id}"${id === active ? ' aria-current="page"' : ''}>${esc(label)}</button>`).join('')}</nav>`;
}

function pageHead(eyebrow, title, sub, actions = '') {
  return `<div class="page-head">
      <div class="page-head-main">
        <div class="eyebrow">${esc(eyebrow)}</div>
        <h1 class="page-title">${esc(title)}</h1>
        <p class="page-sub">${sub}</p>
      </div>
      ${actions ? `<div class="page-actions">${actions}</div>` : ''}
    </div>`;
}

function statCard(label, iconName, value, unit, sub) {
  return `<div class="card stat">
      <div class="stat-top"><span>${esc(label)}</span>${icon(iconName, 16)}</div>
      <div class="stat-val">${value}${unit ? `<small>${esc(unit)}</small>` : ''}</div>
      <div class="stat-sub">${sub}</div>
    </div>`;
}

function selectedYear(ctx) {
  return validYearKey(ctx.ui.plannerYear) || String(ctx.todayKey).slice(0, 4);
}

function yearNav() {
  return `<button type="button" class="btn small" data-act="planner-year-prev" aria-label="Previous year">${icon('left', 13)} Prev year</button>
      <button type="button" class="btn small" data-act="planner-year-today">This year</button>
      <button type="button" class="btn small" data-act="planner-year-next" aria-label="Next year">Next year ${icon('right', 13)}</button>`;
}

function fmtMoney(n) {
  const v = Number(n) || 0;
  return `£${v.toFixed(2)}`;
}

function donePct(done, total) {
  return total ? Math.round((done / total) * 100) : 0;
}

/* ------------------------------------------------------------ yearly goals */

export function viewYearlyGoals(ctx) {
  const { state } = ctx;
  const year = selectedYear(ctx);
  const data = yearlyGoalsFor(state.lifestyle, year);
  const areasSet = GOAL_AREAS.filter((a) => data.areas[a.id].trim()).length;
  const areaFields = GOAL_AREAS.map((a) => `<label class="field">
      <span class="field-label">${esc(a.label)}</span>
      <textarea class="prod-textarea" data-life-yg="area" data-area="${a.id}" data-year="${year}" rows="2" maxlength="600" placeholder="What do you want here this year?">${esc(data.areas[a.id])}</textarea>
    </label>`).join('');

  return `${pageHead('Pages · Yearly goals', `Yearly Goals · ${year}`, 'My word for the year, how I want to feel and goals for each part of life.', yearNav())}
    ${lifeTabs('yearlygoals')}
    <div class="grid stats-4">
      ${statCard('Word for the year', 'star', data.word ? esc(data.word) : '—', '', 'One word to guide the year.')}
      ${statCard('This year I want to feel', 'heart', data.feel ? esc(data.feel) : '—', '', 'Three words or a short line.')}
      ${statCard('Areas set', 'target', String(areasSet), 'of 7', 'Vision, health, work, money and more.')}
      ${statCard('Year', 'calendar', esc(year), '', 'Use Prev and Next to plan another year.')}
    </div>

    <div class="lf-split">
      <section class="card">
        <div class="card-head"><span class="card-title">${icon('star', 15)} My word for the year</span></div>
        <label class="field">
          <span class="field-label">One word</span>
          <input class="input" data-life-yg="word" data-year="${year}" value="${esc(data.word)}" placeholder="e.g. Steady" maxlength="60" autocomplete="off" />
        </label>
        <label class="field" style="margin-top:10px">
          <span class="field-label">This year I want to feel</span>
          <input class="input" data-life-yg="feel" data-year="${year}" value="${esc(data.feel)}" placeholder="e.g. Calm and in control" maxlength="160" autocomplete="off" />
        </label>
      </section>

      <section class="card">
        <div class="card-head">
          <span class="card-title">${icon('target', 15)} Goals for each area</span>
          <span class="hint" style="margin-left:auto">${areasSet} of 7 set</span>
        </div>
        <div class="lf-area-grid">${areaFields}</div>
      </section>
    </div>`;
}

/* ----------------------------------------------------------- yearly review */

export function viewYearlyReview(ctx) {
  const { state } = ctx;
  const year = selectedYear(ctx);
  const data = yearlyReviewFor(state.lifestyle, year);
  const accSet = data.accomplishments.filter((x) => x.trim()).length;
  const filled = REVIEW_FIELDS.filter((f) => data[f].trim()).length;
  const goalsSet = REVIEW_GOALS.filter((g) => data.goals[g.id].trim()).length;
  const accInputs = data.accomplishments.map((text, i) => `<label class="lf-acc-row">
      <span class="lf-acc-num">${i + 1}</span>
      <input class="input" data-life-yr="accomplishment" data-index="${i}" data-year="${year}" value="${esc(text)}" placeholder="Something you are proud of…" maxlength="160" autocomplete="off" aria-label="Accomplishment ${i + 1}" />
    </label>`).join('');
  const reflectFields = REVIEW_FIELDS.map((field) => `<label class="field">
      <span class="field-label">${esc(REVIEW_LABELS[field][0])}</span>
      <textarea class="prod-textarea" data-life-yr="${field}" data-year="${year}" rows="2" maxlength="1200" placeholder="${esc(REVIEW_LABELS[field][1])}">${esc(data[field])}</textarea>
    </label>`).join('');
  const goalInputs = REVIEW_GOALS.map((g) => `<label class="field">
      <span class="field-label">${esc(g.label)}</span>
      <input class="input" data-life-yrg="${g.id}" data-year="${year}" value="${esc(data.goals[g.id])}" placeholder="One clear goal…" maxlength="160" autocomplete="off" />
    </label>`).join('');

  return `${pageHead('Pages · Yearly review', `Yearly Review · ${year}`, 'Look back at the year: wins, lessons and goals for next year.', yearNav())}
    ${lifeTabs('yearlyreview')}
    <div class="grid stats-4">
      ${statCard('Top accomplishments', 'star', String(accSet), 'of 5', 'The wins you want to remember.')}
      ${statCard('Reflection filled', 'edit', String(filled), 'of 6', 'Hard parts, lessons and gratitude.')}
      ${statCard('Goals for next year', 'target', String(goalsSet), 'of 4', 'Money, health, personal and career.')}
      ${statCard('Year', 'calendar', esc(year), '', 'Use Prev and Next to review another year.')}
    </div>

    <div class="lf-split">
      <section class="card">
        <div class="card-head">
          <span class="card-title">${icon('star', 15)} Top 5 accomplishments</span>
          <span class="hint" style="margin-left:auto">${accSet} of 5 set</span>
        </div>
        <div class="lf-acc-list">${accInputs}</div>
      </section>

      <section class="card">
        <div class="card-head"><span class="card-title">${icon('edit', 15)} Looking back</span></div>
        <div class="lf-reflect-grid">${reflectFields}</div>
      </section>
    </div>

    <section class="card" style="margin-top:16px">
      <div class="card-head">
        <span class="card-title">${icon('target', 15)} Goals for next year</span>
        <span class="hint" style="margin-left:auto">${goalsSet} of 4 set</span>
      </div>
      <div class="lf-goal-grid">${goalInputs}</div>
    </section>`;
}

/* ------------------------------------------------------- letter to myself */

export function viewLetter(ctx) {
  const { state, todayKey } = ctx;
  const data = letterFor(state.lifestyle);
  const left = daysUntil(data.openOn, todayKey);
  const words = data.body.trim() ? data.body.trim().split(/\s+/).length : 0;
  const leftText = left === null ? '—' : left === 0 ? 'Today' : left > 0 ? `${left} ${left === 1 ? 'day' : 'days'}` : `${Math.abs(left)} days ago`;
  const openText = data.openOn ? formatDayMonth(data.openOn, true) : '—';

  return `${pageHead('Pages · Letter to myself', 'Letter to Myself', 'Write to your future self. Pick a date to open it and read it later.')}
    ${lifeTabs('letter')}
    <div class="grid stats-4">
      ${statCard('Opens on', 'calendar', esc(openText), '', 'Pick a date to read it again.')}
      ${statCard('Days to go', 'clock', esc(leftText), '', left !== null && left > 0 ? 'A note from you today.' : 'Open it when you need a reminder.')}
      ${statCard('Words', 'notes', String(words), '', 'Write as much or as little as you like.')}
      ${statCard('Saved', 'check', 'Auto', '', 'Every change saves as you type.')}
    </div>

    <section class="card lf-letter-card">
      <div class="card-head">
        <span class="card-title">${icon('mail', 15)} Dear future me</span>
        <label class="lf-letter-date">
          <span class="field-label">Open on</span>
          <input class="input small" type="date" data-life-letter="openOn" value="${esc(data.openOn)}" aria-label="Open date" />
        </label>
      </div>
      <textarea class="prod-textarea lf-letter-body" data-life-letter="body" rows="14" maxlength="6000" placeholder="Dear future me,&#10;&#10;I hope…">${esc(data.body)}</textarea>
      <p class="hint" style="margin-top:8px">Tip: write about what you hope for, what you are proud of and what you want to remember.</p>
    </section>`;
}

/* ------------------------------------------------------------ reading list */

export function viewReadingList(ctx) {
  const { state } = ctx;
  const life = normalizeLifestyle(state.lifestyle);
  const sum = booksSummary(life);
  const statusOptions = (selected) => BOOK_STATUSES.map((s) => `<option value="${s.id}"${s.id === selected ? ' selected' : ''}>${esc(s.label)}</option>`).join('');
  const cards = life.books.length ? life.books.map((b) => `<div class="card lf-book">
      <div class="lf-book-top">
        <input class="input lf-book-title" data-life-book="title" data-id="${esc(b.id)}" value="${esc(b.title)}" placeholder="Book title" maxlength="120" autocomplete="off" aria-label="Book title" />
        <input class="input small lf-book-author" data-life-book="author" data-id="${esc(b.id)}" value="${esc(b.author)}" placeholder="Author" maxlength="80" autocomplete="off" aria-label="Author" />
        <select class="input small lf-book-status" data-life-book="status" data-id="${esc(b.id)}" aria-label="Reading status">${statusOptions(b.status)}</select>
        <button type="button" class="icon-btn tiny" data-act="life-book-del" data-id="${esc(b.id)}" title="Remove book" aria-label="Remove book ${esc(b.title)}">${icon('trash', 12)}</button>
      </div>
      <div class="lf-book-bottom">
        <span class="lf-stars" role="group" aria-label="Rating for ${esc(b.title)}">
          ${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="lf-star${n <= b.rating ? ' on' : ''}" data-act="life-book-rate" data-id="${esc(b.id)}" data-value="${n}" aria-pressed="${n <= b.rating ? 'true' : 'false'}" title="${n} of 5">${icon('star', 14)}</button>`).join('')}
        </span>
        <input class="input small lf-book-notes" data-life-book="notes" data-id="${esc(b.id)}" value="${esc(b.notes)}" placeholder="Notes or a favourite quote…" maxlength="600" autocomplete="off" aria-label="Notes for ${esc(b.title)}" />
      </div>
    </div>`).join('') : '<div class="empty">No books yet. Add the next book you want to read.</div>';

  return `${pageHead('Lifestyle · Reading list', 'Reading List', 'Books to read, books in progress and finished books with a rating.')}
    ${lifeTabs('readinglist')}
    <div class="grid stats-4">
      ${statCard('Books', 'book', String(sum.total), '', 'On your list right now.')}
      ${statCard('Reading now', 'eye', String(sum.reading), '', 'One chapter at a time.')}
      ${statCard('Finished', 'check', String(sum.finished), '', 'Books you closed the cover on.')}
      ${statCard('Average rating', 'star', sum.avgRating ? esc(String(sum.avgRating)) : '—', sum.avgRating ? 'of 5' : '', `${pl(sum.toread, 'book')} still to read`)}
    </div>

    <section class="card">
      <div class="card-head">
        <span class="card-title">${icon('book', 15)} My books</span>
        <span class="hint" style="margin-left:auto">${pl(sum.total, 'book')}</span>
      </div>
      <div class="lf-book-list">${cards}</div>
      <form class="quick-add" data-form="life-book-add">
        <input class="input small" name="title" placeholder="Book title…" aria-label="New book title" required maxlength="120" autocomplete="off" />
        <input class="input small" name="author" placeholder="Author (optional)…" aria-label="New book author" maxlength="80" autocomplete="off" />
        <select class="input small" name="status" aria-label="Reading status">${statusOptions('toread')}</select>
        <button type="submit" class="btn small primary">${icon('plus', 13)} Add book</button>
      </form>
    </section>`;
}

/* -------------------------------------------------------------- bucket list */

export function viewBucketList(ctx) {
  const { state } = ctx;
  const life = normalizeLifestyle(state.lifestyle);
  const sum = bucketSummary(life);
  const catOptions = BUCKET_CATS.map((c) => `<option value="${c}">${esc(c)}</option>`).join('');
  const rows = life.bucket.length ? life.bucket.map((b) => `<div class="check-item${b.done ? ' done' : ''}">
      <button type="button" class="task-check${b.done ? ' on' : ''}" data-act="life-bucket-toggle" data-id="${esc(b.id)}" aria-pressed="${b.done ? 'true' : 'false'}" aria-label="${b.done ? 'Reopen' : 'Complete'}: ${esc(b.text)}">${icon('check', 11)}</button>
      <span class="check-item-text">${esc(b.text)}</span>
      <span class="chip">${esc(b.category)}</span>
      <button type="button" class="icon-btn tiny" data-act="life-bucket-del" data-id="${esc(b.id)}" title="Remove item" aria-label="Remove ${esc(b.text)}">${icon('trash', 12)}</button>
    </div>`).join('') : '<div class="empty">No bucket list items yet. Add one thing you want to do.</div>';

  return `${pageHead('Lifestyle · Bucket list', 'Bucket List', 'Things to do, see and learn. Tick them off as you go.')}
    ${lifeTabs('bucketlist')}
    <div class="grid stats-4">
      ${statCard('On the list', 'star', String(sum.total), '', 'Dreams big and small.')}
      ${statCard('Done', 'check', String(sum.done), '', 'Already ticked off.')}
      ${statCard('Still to do', 'target', String(sum.open), '', 'Pick one to plan next.')}
      ${statCard('Progress', 'progress', `${donePct(sum.done, sum.total)}%`, '', `${sum.done} of ${sum.total} done`)}
    </div>

    <section class="card">
      <div class="card-head">
        <span class="card-title">${icon('star', 15)} My bucket list</span>
        <span class="hint" style="margin-left:auto">${sum.done} of ${sum.total} done</span>
      </div>
      <div class="check-list">${rows}</div>
      <form class="quick-add" data-form="life-bucket-add">
        <input class="input small" name="text" placeholder="Something you want to do…" aria-label="New bucket list item" required maxlength="160" autocomplete="off" />
        <select class="input small" name="category" aria-label="Category">${catOptions}</select>
        <button type="submit" class="btn small primary">${icon('plus', 13)} Add</button>
      </form>
    </section>`;
}

/* ----------------------------------------------------- birthdays and dates */

export function viewBirthdays(ctx) {
  const { state, todayKey } = ctx;
  const life = normalizeLifestyle(state.lifestyle);
  const upcoming = upcomingDates(life, todayKey);
  const next = upcoming[0] || null;
  const yearlyCount = life.dates.filter((d) => d.yearly).length;
  const thisMonth = upcoming.filter((d) => d.next.slice(5, 7) === todayKey.slice(5, 7)).length;
  const rows = upcoming.length ? upcoming.map((d) => {
    const when = d.days === 0 ? 'Today' : d.days === 1 ? 'Tomorrow' : `In ${d.days} days`;
    return `<div class="check-item lf-date-row">
        <span class="lf-date-badge${d.days <= 7 ? ' soon' : ''}">${esc(when)}</span>
        <span class="check-item-text"><b>${esc(d.name)}</b><small>${esc(formatDayMonth(d.next, true))}${d.yearly ? ` · every year on ${esc(formatDayMonth(d.date))}` : ' · one-off'}</small></span>
        <button type="button" class="icon-btn tiny" data-act="life-date-del" data-id="${esc(d.id)}" title="Remove date" aria-label="Remove ${esc(d.name)}">${icon('trash', 12)}</button>
      </div>`;
  }).join('') : '<div class="empty">No dates yet. Add a birthday or an important day.</div>';

  return `${pageHead('Lifestyle · Birthdays & dates', 'Birthdays & Dates', 'Birthdays, anniversaries and important dates. Yearly dates repeat each year.')}
    ${lifeTabs('birthdays')}
    <div class="grid stats-4">
      ${statCard('Dates tracked', 'calendar', String(life.dates.length), '', `${pl(yearlyCount, 'yearly date')}`)}
      ${statCard('Next up', 'star', next ? esc(next.name) : '—', '', next ? esc(formatDayMonth(next.next, true)) : 'Add a date to see it here.')}
      ${statCard('Days to next', 'clock', next ? String(next.days) : '—', next ? (next.days === 1 ? 'day' : 'days') : '', next && next.days === 0 ? 'That is today!' : 'Counted from today.')}
      ${statCard('This month', 'sun', String(thisMonth), '', 'Dates coming up this month.')}
    </div>

    <section class="card">
      <div class="card-head">
        <span class="card-title">${icon('calendar', 15)} Upcoming dates</span>
        <span class="hint" style="margin-left:auto">${pl(upcoming.length, 'date')}</span>
      </div>
      <div class="check-list">${rows}</div>
      <form class="quick-add" data-form="life-date-add">
        <input class="input small" name="name" placeholder="Name (e.g. Mum’s birthday)…" aria-label="Date name" required maxlength="80" autocomplete="off" />
        <input class="input small" type="date" name="date" aria-label="Date" required />
        <select class="input small" name="yearly" aria-label="Repeats">
          <option value="1">Every year</option>
          <option value="0">One-off</option>
        </select>
        <button type="submit" class="btn small primary">${icon('plus', 13)} Add date</button>
      </form>
    </section>`;
}

/* --------------------------------------------------------- self-care checklist */

export function viewSelfcare(ctx) {
  const { state, todayKey } = ctx;
  const life = normalizeLifestyle(state.lifestyle);
  const sum = selfcareSummary(life, todayKey);
  const week = weekDates(todayKey);
  const heads = week.map((k) => `<span class="lf-week-head${k === todayKey ? ' today' : ''}">${esc(weekdayShort(k).slice(0, 2))}<small>${Number(k.slice(8, 10))}</small></span>`).join('');
  const rows = life.selfcare.items.length ? life.selfcare.items.map((item) => {
    const cells = week.map((k) => {
      const on = Boolean(life.selfcare.log[k] && life.selfcare.log[k][item.id]);
      const future = k > todayKey;
      return `<button type="button" class="lf-tick${on ? ' on' : ''}${k === todayKey ? ' today' : ''}" data-act="life-selfcare-toggle" data-key="${k}" data-id="${esc(item.id)}" aria-pressed="${on ? 'true' : 'false'}" aria-label="${esc(item.text)} on ${esc(formatDayLong(k))}"${future ? ' disabled' : ''}>${on ? icon('check', 12) : ''}</button>`;
    }).join('');
    return `<div class="lf-week-row">
        <span class="lf-week-label">${esc(item.text)}<button type="button" class="icon-btn tiny" data-act="life-selfcare-del" data-id="${esc(item.id)}" title="Remove item" aria-label="Remove ${esc(item.text)}">${icon('trash', 11)}</button></span>
        ${cells}
      </div>`;
  }).join('') : '<div class="empty">No self-care items yet. Add one small thing that helps you.</div>';

  return `${pageHead('Lifestyle · Self-care', 'Self-Care Checklist', 'Small things that refill your cup. Tick each day and keep the week in view.')}
    ${lifeTabs('selfcare')}
    <div class="grid stats-4">
      ${statCard('Items', 'heart', String(sum.items), '', 'Small habits that help.')}
      ${statCard('Done today', 'check', String(sum.todayDone), `of ${sum.items}`, 'Tick what you did today.')}
      ${statCard('Ticks this week', 'progress', String(sum.weekTicks), '', 'Every tick counts.')}
      ${statCard('Perfect days', 'star', String(sum.perfectDays), 'this week', 'Days with every item ticked.')}
    </div>

    <section class="card">
      <div class="card-head">
        <span class="card-title">${icon('heart', 15)} This week</span>
        <span class="hint" style="margin-left:auto">${sum.todayDone} of ${sum.items} today</span>
      </div>
      <div class="lf-week-wrap">
        <div class="lf-week-grid">
          <span class="lf-week-label lf-week-label-head">Self-care</span>
          ${heads}
          ${rows}
        </div>
      </div>
      <form class="quick-add" data-form="life-selfcare-add">
        <input class="input small" name="text" placeholder="Add a self-care item…" aria-label="New self-care item" required maxlength="100" autocomplete="off" />
        <button type="submit" class="btn small primary">${icon('plus', 13)} Add item</button>
      </form>
    </section>`;
}

/* ----------------------------------------------------------- cleaning planner */

export function viewCleaning(ctx) {
  const { state } = ctx;
  const life = normalizeLifestyle(state.lifestyle);
  const sum = cleaningSummary(life);
  const areaOptions = CLEAN_AREAS.map((a) => `<option value="${a}">${esc(a)}</option>`).join('');
  const freqOptions = CLEAN_FREQS.map((f) => `<option value="${f}"${f === 'Weekly' ? ' selected' : ''}>${esc(f)}</option>`).join('');
  const rows = life.cleaning.length ? life.cleaning.map((c) => `<div class="check-item${c.done ? ' done' : ''}">
      <button type="button" class="task-check${c.done ? ' on' : ''}" data-act="life-clean-toggle" data-id="${esc(c.id)}" aria-pressed="${c.done ? 'true' : 'false'}" aria-label="${c.done ? 'Reopen' : 'Complete'}: ${esc(c.task)}">${icon('check', 11)}</button>
      <span class="check-item-text">${esc(c.task)}</span>
      <span class="chip">${esc(c.area)}</span>
      <span class="chip">${esc(c.freq)}</span>
      <button type="button" class="icon-btn tiny" data-act="life-clean-del" data-id="${esc(c.id)}" title="Remove task" aria-label="Remove ${esc(c.task)}">${icon('trash', 12)}</button>
    </div>`).join('') : '<div class="empty">No cleaning tasks yet. Add the first one below.</div>';

  return `${pageHead('Lifestyle · Cleaning', 'Cleaning Planner', 'Daily, weekly and monthly tasks by room. Tick them off and reset when you start again.')}
    ${lifeTabs('cleaning')}
    <div class="grid stats-4">
      ${statCard('Tasks', 'tasks', String(sum.total), '', 'Across your home.')}
      ${statCard('Done', 'check', String(sum.done), '', 'Ticked off this round.')}
      ${statCard('Still to do', 'target', String(sum.open), '', 'Pick one and set a timer.')}
      ${statCard('Areas', 'glance', String(sum.areas), '', 'Rooms in your plan.')}
    </div>

    <section class="card">
      <div class="card-head">
        <span class="card-title">${icon('spark', 15)} Cleaning tasks</span>
        <span class="hint" style="margin-left:auto">${sum.done} of ${sum.total} done</span>
        <button type="button" class="card-link" data-act="life-clean-reset">Reset ticks</button>
      </div>
      <div class="check-list">${rows}</div>
      <form class="quick-add" data-form="life-clean-add">
        <input class="input small" name="task" placeholder="Cleaning task…" aria-label="New cleaning task" required maxlength="120" autocomplete="off" />
        <select class="input small" name="area" aria-label="Area">${areaOptions}</select>
        <select class="input small" name="freq" aria-label="How often">${freqOptions}</select>
        <button type="submit" class="btn small primary">${icon('plus', 13)} Add task</button>
      </form>
    </section>`;
}

/* -------------------------------------------------------------- grocery list */

export function viewGrocery(ctx) {
  const { state } = ctx;
  const life = normalizeLifestyle(state.lifestyle);
  const sum = grocerySummary(life);
  const rows = life.grocery.length ? life.grocery.map((g) => `<div class="check-item${g.done ? ' done' : ''}">
      <button type="button" class="task-check${g.done ? ' on' : ''}" data-act="life-grocery-toggle" data-id="${esc(g.id)}" aria-pressed="${g.done ? 'true' : 'false'}" aria-label="${g.done ? 'Move back to the list' : 'Mark as bought'}: ${esc(g.text)}">${icon('check', 11)}</button>
      <span class="check-item-text">${esc(g.text)}</span>
      ${g.qty ? `<span class="chip">${esc(g.qty)}</span>` : ''}
      <button type="button" class="icon-btn tiny" data-act="life-grocery-del" data-id="${esc(g.id)}" title="Remove item" aria-label="Remove ${esc(g.text)}">${icon('trash', 12)}</button>
    </div>`).join('') : '<div class="empty">Your grocery list is empty. Add what you need to buy.</div>';

  return `${pageHead('Lifestyle · Grocery list', 'Grocery List', 'What to buy this week. Tick items as they go in the basket.')}
    ${lifeTabs('grocery')}
    <div class="grid stats-4">
      ${statCard('Items', 'tasks', String(sum.total), '', 'On the list.')}
      ${statCard('To buy', 'target', String(sum.open), '', 'Still to pick up.')}
      ${statCard('In basket', 'check', String(sum.done), '', 'Already bought.')}
      ${statCard('Progress', 'progress', `${donePct(sum.done, sum.total)}%`, '', `${sum.done} of ${sum.total} bought`)}
    </div>

    <section class="card">
      <div class="card-head">
        <span class="card-title">${icon('tasks', 15)} Shopping list</span>
        <span class="hint" style="margin-left:auto">${sum.open} to buy</span>
        <button type="button" class="card-link" data-act="life-grocery-clear">Clear bought</button>
      </div>
      <div class="check-list">${rows}</div>
      <form class="quick-add" data-form="life-grocery-add">
        <input class="input small" name="text" placeholder="Add an item…" aria-label="New grocery item" required maxlength="100" autocomplete="off" />
        <input class="input small lf-qty" name="qty" placeholder="Qty (optional)" aria-label="Quantity" maxlength="30" autocomplete="off" />
        <button type="submit" class="btn small primary">${icon('plus', 13)} Add item</button>
      </form>
    </section>`;
}

/* --------------------------------------------------------------- bill tracker */

export function viewBills(ctx) {
  const { state } = ctx;
  const life = normalizeLifestyle(state.lifestyle);
  const sum = billsSummary(life);
  const rows = life.bills.length ? life.bills.map((b) => `<div class="lf-bill${b.paid ? ' paid' : ''}">
      <button type="button" class="task-check${b.paid ? ' on' : ''}" data-act="life-bill-toggle" data-id="${esc(b.id)}" aria-pressed="${b.paid ? 'true' : 'false'}" aria-label="${b.paid ? 'Mark unpaid' : 'Mark paid'}: ${esc(b.name)}">${icon('check', 11)}</button>
      <input class="input small lf-bill-name" data-life-bill="name" data-id="${esc(b.id)}" value="${esc(b.name)}" placeholder="Bill name" maxlength="80" autocomplete="off" aria-label="Bill name" />
      <label class="lf-money"><span>£</span><input class="input small lf-bill-amount" type="number" data-life-bill="amount" data-id="${esc(b.id)}" value="${esc(String(b.amount))}" min="0" step="0.01" aria-label="Amount for ${esc(b.name)}" /></label>
      <label class="lf-bill-due"><span>Due day</span><input class="input small" type="number" data-life-bill="dueDay" data-id="${esc(b.id)}" value="${esc(String(b.dueDay))}" min="1" max="31" step="1" aria-label="Due day for ${esc(b.name)}" /></label>
      <button type="button" class="icon-btn tiny" data-act="life-bill-del" data-id="${esc(b.id)}" title="Remove bill" aria-label="Remove ${esc(b.name)}">${icon('trash', 12)}</button>
    </div>`).join('') : '<div class="empty">No bills yet. Add your monthly bills to track what is left.</div>';

  return `${pageHead('Lifestyle · Bill tracker', 'Bill Tracker', 'Monthly bills, due days and what is still left to pay.')}
    ${lifeTabs('bills')}
    <div class="grid stats-4">
      ${statCard('Bills', 'doc', String(life.bills.length), '', 'Monthly bills on your list.')}
      ${statCard('Paid', 'check', String(sum.paidCount), `of ${life.bills.length}`, `${fmtMoney(sum.paid)} paid so far.`)}
      ${statCard('Left to pay', 'clock', esc(fmtMoney(sum.unpaid)), '', `${pl(sum.unpaidCount, 'bill')} still open.`)}
      ${statCard('Total', 'calculator', esc(fmtMoney(sum.total)), '', 'All bills for the month.')}
    </div>

    <section class="card">
      <div class="card-head">
        <span class="card-title">${icon('doc', 15)} Monthly bills</span>
        <span class="hint" style="margin-left:auto">${sum.paidCount} of ${life.bills.length} paid</span>
      </div>
      <div class="lf-bill-list">${rows}</div>
      <form class="quick-add" data-form="life-bill-add">
        <input class="input small" name="name" placeholder="Bill name…" aria-label="New bill name" required maxlength="80" autocomplete="off" />
        <input class="input small lf-bill-amount" type="number" name="amount" placeholder="Amount" min="0" step="0.01" aria-label="Bill amount" required />
        <input class="input small lf-bill-day" type="number" name="dueDay" placeholder="Due day" min="1" max="31" step="1" aria-label="Due day" required />
        <button type="submit" class="btn small primary">${icon('plus', 13)} Add bill</button>
      </form>
    </section>`;
}
