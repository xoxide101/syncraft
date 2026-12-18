// Records and page ownership pages. These pages read state only; actions.js
// makes every change.

import { icon } from './icons.js?v=20261217zh';
import { esc } from './logic.js?v=20261217zh';
import { pl, RECORD_ICONS, RECORD_TONES, recordSubtitle } from './views-core.js?v=20261217zh';
import {
  RECORD_TYPES, RECORD_TYPE_LABELS, RECORD_EDIT_FIELDS, stateRecords, summarizeRecords, filterRecords,
} from './record-model.js?v=20261217zh';
import { PAGE_REGISTRY, PAGE_GROUP_DEFS, pageGroupLabel } from './page-registry.js?v=20261217zh';
import { normalizeProfile, normalizePageOwners, preferredName, ownerCount } from './ownership.js?v=20261217zh';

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

function recordsFilter(ui) {
  return {
    type: RECORD_TYPES.includes(ui.recordType) ? ui.recordType : 'all',
    status: ['open', 'done'].includes(ui.recordStatus) ? ui.recordStatus : 'all',
    query: String(ui.recordQuery || ''),
  };
}

export function recordListHtml(ctx) {
  const { state, ui, todayKey } = ctx;
  const records = stateRecords(state, todayKey);
  const filter = recordsFilter(ui);
  const list = filterRecords(records, filter);
  if (!list.length) {
    return '<div class="empty">No records match these filters. Pick another kind or clear the search.</div>';
  }
  return list.map((r) => {
    const label = RECORD_TYPE_LABELS[r.type] || 'Record';
    const tone = RECORD_TONES[r.type] || 'yellow';
    const iconName = RECORD_ICONS[r.type] || 'doc';
    const editableDone = Boolean((RECORD_EDIT_FIELDS[r.type] || {}).done);
    const check = editableDone
      ? `<button type="button" class="task-check${r.done ? ' on' : ''}" data-act="record-done" data-type="${esc(r.type)}" data-id="${esc(r.id)}" aria-pressed="${r.done ? 'true' : 'false'}" aria-label="${r.done ? 'Mark open' : 'Mark done'}: ${esc(r.title)}">${icon('check', 11)}</button>`
      : '<span class="record-check-gap" aria-hidden="true"></span>';
    return `<div class="record-row${r.done ? ' done' : ''}">
        ${check}
        <span class="ico-wrap tone-${esc(tone)}">${icon(iconName, 16)}</span>
        <button type="button" class="record-main item-open-btn" data-act="record-edit" data-type="${esc(r.type)}" data-id="${esc(r.id)}" title="Edit ${esc(label.toLowerCase())}">
          <span class="record-title">${esc(r.title)}</span>
          <span class="record-sub">${esc(recordSubtitle(state, r, todayKey))}</span>
        </button>
        <span class="chip record-kind-chip">${esc(label)}</span>
        <button type="button" class="icon-btn tiny" data-act="record-home" data-type="${esc(r.type)}" data-id="${esc(r.id)}" title="Open in ${esc(r.home.label)}" aria-label="Open in ${esc(r.home.label)}">${icon('right', 13)}</button>
      </div>`;
  }).join('');
}

export function viewRecords(ctx) {
  const { state, ui, todayKey } = ctx;
  const records = stateRecords(state, todayKey);
  const sum = summarizeRecords(records);
  const filter = recordsFilter(ui);
  const kindsUsed = RECORD_TYPES.filter((type) => sum.byType[type] > 0).length;
  const shown = filterRecords(records, filter).length;

  const kindChips = [
    `<button type="button" class="records-chip${filter.type === 'all' ? ' on' : ''}" data-act="records-type" data-type="all" aria-pressed="${filter.type === 'all'}">All <b>${sum.total}</b></button>`,
    ...RECORD_TYPES.map((type) => `<button type="button" class="records-chip${filter.type === type ? ' on' : ''}" data-act="records-type" data-type="${type}" aria-pressed="${filter.type === type}">${esc(RECORD_TYPE_LABELS[type])} <b>${sum.byType[type]}</b></button>`),
  ].join('');
  const statusChips = [['all', 'All'], ['open', 'Open'], ['done', 'Done']]
    .map(([id, label]) => `<button type="button" class="records-chip${filter.status === id ? ' on' : ''}" data-act="records-status" data-status="${id}" aria-pressed="${filter.status === id}">${esc(label)}</button>`)
    .join('');

  const sub = `${pl(sum.total, 'record')} across ${pl(kindsUsed, 'kind')}. Filter by kind or state, then pick a row to change its title, date or done state.`;
  const actions = `<button type="button" class="btn small" data-nav="tasks">${icon('tasks', 13)} Tasks</button>
     <button type="button" class="btn small" data-nav="today">${icon('glance', 13)} Dashboard</button>`;
  return `${pageHead('Plan · Records', 'Records', sub, actions)}
    <div class="grid stats-4">
      ${statCard('Total records', 'doc', String(sum.total), '', `${pl(kindsUsed, 'kind')} in use`)}
      ${statCard('Open', 'clock', String(sum.open), '', 'Still to do or read')}
      ${statCard('Done', 'check', String(sum.done), '', 'Ticked off or finished')}
      ${statCard('Showing', 'eye', String(shown), 'now', 'Rows that match the filters')}
    </div>

    <section class="card records-filter-card">
      <div class="card-head">
        <span class="card-title">${icon('search', 15)} Filter records</span>
        <span class="hint" style="margin-left:auto">${shown} of ${sum.total} shown</span>
      </div>
      <div class="records-chips" role="group" aria-label="Filter records by kind">${kindChips}</div>
      <div class="records-filter-row">
        <div class="seg records-status" role="group" aria-label="Filter records by state">${statusChips}</div>
        <input id="records-search" class="input small records-search" data-records-search value="${esc(filter.query)}" placeholder="Filter by word, tag, person or page…" aria-label="Filter records by text" autocomplete="off" />
      </div>
    </section>

    <section class="card records-card">
      <div class="card-head">
        <span class="card-title">${icon('notes', 15)} ${filter.type === 'all' ? 'All records' : esc(RECORD_TYPE_LABELS[filter.type])}${filter.status === 'open' ? ' · open' : filter.status === 'done' ? ' · done' : ''}</span>
        <span class="hint" style="margin-left:auto">Pick a row to edit, or press the arrow to open its home page</span>
      </div>
      <div class="records-list" id="records-list">${recordListHtml(ctx)}</div>
    </section>`;
}

export function viewOwnership(ctx) {
  const { state } = ctx;
  const profile = normalizeProfile(state.profile);
  const owners = normalizePageOwners(state.pageOwners);
  const call = preferredName(profile);
  const owned = ownerCount(owners);
  const defaultOwner = 'Me';
  const groups = PAGE_GROUP_DEFS.map((g) => ({
    id: g.id,
    label: g.label,
    pages: PAGE_REGISTRY.filter((p) => p.group === g.id),
  })).filter((g) => g.pages.length);
  const ownerRows = groups.map((g) => `<div class="owner-group">
      <div class="owner-group-head"><b>${esc(g.label)}</b><small>${pl(g.pages.length, 'page')}</small></div>
      <div class="owner-grid">${g.pages.map((p) => `<div class="owner-row">
          <span class="owner-page"><b>${esc(p.title)}</b><small>${esc(pageGroupLabel(p.group))}</small></span>
          <input class="input small owner-input" data-page-owner="${esc(p.id)}" value="${esc(owners[p.id] || '')}" placeholder="${esc(defaultOwner)}" maxlength="40" autocomplete="off" aria-label="Owner for ${esc(p.title)}" />
          <button type="button" class="icon-btn tiny" data-nav="${esc(p.id)}" title="Open ${esc(p.title)}" aria-label="Open ${esc(p.title)}">${icon('right', 13)}</button>
        </div>`).join('')}</div>
    </div>`).join('');

  const actions = `<button type="button" class="btn small" data-nav="backup">${icon('download', 13)} Settings &amp; backup</button>`;
  return `${pageHead('Life · Ownership &amp; config', 'Page ownership &amp; config', 'Tell the planner your name and what to call you. Give each page an owner label so you can see who a page is for.', actions)}
    <div class="grid stats-4">
      ${statCard('Name', 'teacher', esc(profile.name || '—'), '', 'Shown on the planner and in shared rooms.')}
      ${statCard('What to call you', 'spark', esc(call === 'there' ? '—' : call), '', 'Used in the greeting and helper replies.')}
      ${statCard('Pages', 'doc', String(PAGE_REGISTRY.length), '', 'Every page in the sidebar and registry.')}
      ${statCard('Owners set', 'edit', String(owned), `of ${PAGE_REGISTRY.length}`, owned ? 'Custom owner labels saved.' : 'Every page still uses the default.')}
    </div>

    <div class="ownership-layout">
      <section class="card">
        <div class="card-head">
          <span class="card-title">${icon('teacher', 15)} Your name and details</span>
          <span class="hint" style="margin-left:auto">Saved in this browser</span>
        </div>
        <form class="form-grid ownership-form" data-form="ownership-profile">
          <label class="field"><span class="field-label">Name</span><input class="input" name="name" value="${esc(profile.name)}" maxlength="60" autocomplete="off" aria-label="Name" required /></label>
          <label class="field"><span class="field-label">What to call you</span><input class="input" name="callMe" value="${esc(profile.callMe)}" maxlength="40" placeholder="e.g. Maya" autocomplete="off" aria-label="What to call you" /></label>
          <label class="field"><span class="field-label">Pronouns (optional)</span><input class="input" name="pronouns" value="${esc(profile.pronouns)}" maxlength="24" placeholder="e.g. she/her" autocomplete="off" aria-label="Pronouns" /></label>
          <label class="field"><span class="field-label">Role or note (optional)</span><input class="input" name="role" value="${esc(profile.role)}" maxlength="80" placeholder="e.g. Student, parent, freelancer" autocomplete="off" aria-label="Role or note" /></label>
          <div class="form-foot full">
            <span class="hint">The greeting uses “what to call you” first, then your first name.</span>
            <button type="submit" class="btn primary">Save details</button>
          </div>
        </form>
      </section>

      <section class="card">
        <div class="card-head">
          <span class="card-title">${icon('settings', 15)} Page ownership</span>
          <span class="hint" style="margin-left:auto">Labels only for now</span>
        </div>
        <p class="hint" style="margin-bottom:10px">Type an owner for any page, or leave it blank to show “${esc(defaultOwner)}”. Owners save as labels on this device. They do not change access or hide pages yet.</p>
        <div class="owner-actions">
          <button type="button" class="btn small primary" data-act="owners-set-all">${icon('check', 12)} Set all to ${esc(call === 'there' ? 'Me' : call)}</button>
          <button type="button" class="btn small" data-act="owners-clear">Clear owners</button>
        </div>
        <div class="owner-groups">${ownerRows}</div>
      </section>
    </div>`;
}
