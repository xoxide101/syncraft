// Records and page ownership pages. These pages read state only; actions.js
// makes every change.

import { icon } from './icons.js?v=20261217zl';
import { esc } from './logic.js?v=20261217zl';
import { pl, RECORD_ICONS, RECORD_TONES, recordSubtitle } from './views-core.js?v=20261217zl';
import {
  RECORD_TYPES, RECORD_TYPE_LABELS, RECORD_EDIT_FIELDS, stateRecords, summarizeRecords, filterRecords,
  bulkDoneEligible, normalizeRecordSelection, normalizeRecordFilters, RECORD_FILTER_LIMIT,
} from './record-model.js?v=20261217zl';
import { PAGE_REGISTRY, PAGE_GROUP_DEFS, pageGroupLabel } from './page-registry.js?v=20261217zl';
import { normalizeProfile, normalizePageOwners, preferredName, ownerCount, ownerLabelList } from './ownership.js?v=20261217zl';
import {
  GUEST_ACCESS, GUEST_ACCESS_LABELS, pageGuestAccess, isGuest, currentActor, actorChoices, actorLabel,
} from './permissions.js?v=20261217zl';
import { normalizeAccount, syncSummary } from './account.js?v=20261217zl';
import { helperRecordSummary } from './helper.js?v=20261217zl';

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

export function recordsFilter(ui) {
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
  const undo = ui.recordUndo && typeof ui.recordUndo === 'object' && ui.recordUndo.count
    ? `<div class="records-undo" role="status">${icon('reset', 13)}<span>Deleted ${pl(ui.recordUndo.count, 'record')}.</span><button type="button" class="btn small" data-act="records-undo-delete">Undo delete</button><button type="button" class="icon-btn tiny" data-act="records-undo-dismiss" aria-label="Dismiss undo">${icon('close', 11)}</button></div>`
    : '';
  if (!list.length) {
    return `${undo}<div class="empty">No records match these filters. Pick another kind or clear the search.</div>`;
  }
  const selectedKeys = normalizeRecordSelection(ui.recordSelected, list);
  const selected = new Set(selectedKeys);
  const eligible = list.filter((r) => selected.has(r.key) && bulkDoneEligible(r));
  const doneDisabled = !eligible.length || eligible.every((r) => r.done);
  const openDisabled = !eligible.length || eligible.every((r) => !r.done);
  const allShownSelected = list.length > 0 && list.every((r) => selected.has(r.key));
  const bulk = `<div class="records-bulk" aria-label="Bulk actions">
      <label class="check-line records-select-all"><input type="checkbox" data-records-select-all${allShownSelected ? ' checked' : ''} aria-label="Select all shown records" /> <span>Select all shown</span></label>
      <span class="hint">${selectedKeys.length} selected · Shift-click a row for a range</span>
      <div class="records-bulk-acts">
        <button type="button" class="btn small" data-act="records-bulk-done"${doneDisabled ? ' disabled' : ''}>${icon('check', 12)} Mark done</button>
        <button type="button" class="btn small" data-act="records-bulk-open"${openDisabled ? ' disabled' : ''}>Mark open</button>
        <button type="button" class="btn small records-bulk-del" data-act="records-bulk-delete"${!selectedKeys.length ? ' disabled' : ''}>${icon('trash', 12)} Delete</button>
        ${selectedKeys.length ? '<button type="button" class="btn small" data-act="records-clear-selection">Clear</button>' : ''}
      </div>
    </div>`;
  const rows = list.map((r) => {
    const label = RECORD_TYPE_LABELS[r.type] || 'Record';
    const tone = RECORD_TONES[r.type] || 'yellow';
    const iconName = RECORD_ICONS[r.type] || 'doc';
    const editableDone = Boolean((RECORD_EDIT_FIELDS[r.type] || {}).done);
    const picked = selected.has(r.key);
    const check = editableDone
      ? `<button type="button" class="task-check${r.done ? ' on' : ''}" data-act="record-done" data-type="${esc(r.type)}" data-id="${esc(r.id)}" aria-pressed="${r.done ? 'true' : 'false'}" aria-label="${r.done ? 'Mark open' : 'Mark done'}: ${esc(r.title)}">${icon('check', 11)}</button>`
      : '<span class="record-check-gap" aria-hidden="true"></span>';
    return `<div class="record-row${r.done ? ' done' : ''}${picked ? ' selected' : ''}">
        <input type="checkbox" class="record-select" data-record-select data-key="${esc(r.key)}"${picked ? ' checked' : ''} aria-label="Select ${esc(r.title)}" title="Shift-click to select a range" />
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
  return `${undo}${bulk}${rows}`;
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

  const saved = normalizeRecordFilters({ views: ui.recordFilters || [], activeId: ui.recordFilter || '' });
  const activeSaved = saved.views.find((v) => v.id === saved.activeId) || null;
  const savedChips = saved.views.map((v) => `<span class="needed-view-pill records-filter-pill${activeSaved && activeSaved.id === v.id ? ' on' : ''}">
      <button type="button" class="needed-view-btn" data-act="records-filter-open" data-id="${esc(v.id)}" aria-pressed="${Boolean(activeSaved && activeSaved.id === v.id)}" title="Apply saved filter">${esc(v.name)}</button>
      <button type="button" class="needed-view-x" data-act="records-filter-del" data-id="${esc(v.id)}" aria-label="Delete saved filter ${esc(v.name)}" title="Delete saved filter">${icon('close', 10)}</button>
    </span>`).join('');
  const savedForm = ui.recordFilterSave
    ? `<form class="records-filter-form" data-form="records-filter-save">
        <input class="input small" name="name" value="${esc(activeSaved ? activeSaved.name : '')}" placeholder="Filter name, e.g. Open tasks" maxlength="40" required autocomplete="off" aria-label="Saved filter name" />
        <span class="hint">Saves: ${esc(filter.type === 'all' ? 'all kinds' : RECORD_TYPE_LABELS[filter.type])} · ${esc(filter.status === 'all' ? 'all states' : filter.status)}${filter.query.trim() ? ` · “${esc(filter.query.trim())}”` : ''}</span>
        <button type="submit" class="btn small primary">${icon('check', 11)} Save filter</button>
        <button type="button" class="btn small" data-act="records-filter-cancel">Cancel</button>
      </form>`
    : '';
  const helperSummary = helperRecordSummary(state, todayKey);
  const helperReplyText = String(ui.recordsHelperReply || '');

  const sub = `${pl(sum.total, 'record')} across ${pl(kindsUsed, 'kind')}. Filter by kind or state, pick rows for bulk done or delete, or open a row to edit it.`;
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
      <div class="records-saved" aria-label="Saved record filters">
        <span class="field-label">Saved filters</span>
        ${savedChips || '<span class="hint">None saved yet. Pick a kind, state or search, then save it for later.</span>'}
        <button type="button" class="needed-view-save-toggle card-link" data-act="records-filter-new-toggle" aria-expanded="${Boolean(ui.recordFilterSave)}">${icon(ui.recordFilterSave ? 'close' : 'plus', 11)} ${ui.recordFilterSave ? 'Close filter form' : 'Save filter'}</button>
        ${saved.views.length >= RECORD_FILTER_LIMIT ? `<span class="hint">Up to ${RECORD_FILTER_LIMIT} saved filters.</span>` : ''}
      </div>
      ${savedForm}
    </section>

    <section class="card records-helper-card">
      <div class="card-head">
        <span class="card-title">${icon('spark', 15)} Records helper</span>
        <span class="hint" style="margin-left:auto">${helperSummary.total} records in the shared model</span>
      </div>
      <form class="records-filter-form" data-form="records-helper">
        <input class="input small" name="question" placeholder="Ask: how many notes? · open records? · sync status" maxlength="140" autocomplete="off" aria-label="Ask the records helper" />
        <button type="submit" class="btn small primary">${icon('spark', 11)} Ask</button>
      </form>
      ${helperReplyText ? `<p class="records-helper-reply">${esc(helperReplyText)}</p>` : '<p class="hint" style="margin-top:6px">The helper reads the same shared record model as this page, the account card and sync.</p>'}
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
  const { state, ui, todayKey } = ctx;
  const profile = normalizeProfile(state.profile);
  const owners = normalizePageOwners(state.pageOwners);
  const call = preferredName(profile);
  const owned = ownerCount(owners);
  const defaultOwner = 'Me';
  const ownerChoices = ownerLabelList(owners);
  const ownerView = ownerChoices.some((o) => o.label === ui.ownerView) ? ui.ownerView : 'all';
  const guest = isGuest(ui);
  const actor = currentActor(ui);
  const account = normalizeAccount(state.account);
  const sync = syncSummary(state, todayKey);
  const lastSync = sync.lastSyncAt ? new Date(sync.lastSyncAt).toLocaleString() : 'Never';
  const accessRows = PAGE_GROUP_DEFS.map((g) => {
    const pages = PAGE_REGISTRY.filter((p) => p.group === g.id);
    if (!pages.length) return '';
    return `<div class="access-group"><div class="owner-group-head"><b>${esc(g.label)}</b><small>${pl(pages.length, 'page')}</small></div><div class="access-grid">${pages.map((p) => `<label class="access-row"><span>${esc(p.title)}</span><select class="input small" data-page-access="${esc(p.id)}" aria-label="Guest access for ${esc(p.title)}">${GUEST_ACCESS.map((value) => `<option value="${value}"${pageGuestAccess(state, p.id) === value ? ' selected' : ''}>${esc(GUEST_ACCESS_LABELS[value])}</option>`).join('')}</select></label>`).join('')}</div></div>`;
  }).join('');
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
  const accountCard = `<section class="card account-card">
      <div class="card-head">
        <span class="card-title">${icon('teacher', 15)} Account &amp; sync</span>
        <span class="status-chip${account.signedIn ? '' : ' mock'}" style="margin-left:auto">${account.signedIn ? 'Signed in · local account' : 'Signed out'}</span>
      </div>
      <p class="hint" style="margin-bottom:8px">A local account on this browser. Sync reads the shared record model, saves a version and fingerprint, and shows what changed since the last sync.</p>
      <form class="form-grid ownership-form" data-form="account-signin">
        <label class="field"><span class="field-label">Account name</span><input class="input small" name="name" value="${esc(account.name || profile.name)}" maxlength="60" autocomplete="off" aria-label="Account name" required /></label>
        <label class="field"><span class="field-label">Email</span><input class="input small" type="email" name="email" value="${esc(account.email)}" maxlength="120" placeholder="you@example.com" autocomplete="off" aria-label="Account email" required /></label>
        <div class="form-foot full">
          <span class="hint">${account.signedIn ? `Signed in ${esc(account.signedInAt ? new Date(account.signedInAt).toLocaleString() : 'now')}` : 'Sign in to turn on sync.'}</span>
          <button type="submit" class="btn small primary">${account.signedIn ? 'Update account' : 'Sign in'}</button>
        </div>
      </form>
      <div class="account-sync-grid">
        <div class="account-stat"><b>${sync.records}</b><small>records in the shared model</small></div>
        <div class="account-stat"><b>${sync.version ? `v${sync.version}` : '—'}</b><small>sync version</small></div>
        <div class="account-stat"><b>${esc(lastSync)}</b><small>last sync</small></div>
        <div class="account-stat"><b>${sync.pending}</b><small>${sync.pending === 1 ? 'change pending' : 'changes pending'}</small></div>
      </div>
      <div class="owner-actions">
        <button type="button" class="btn small primary" data-act="account-sync"${account.signedIn ? '' : ' disabled'}>${icon('reset', 12)} Sync now</button>
        ${account.signedIn ? '<button type="button" class="btn small" data-act="account-signout">Sign out</button>' : ''}
        <span class="hint">${sync.synced ? 'All records are synced.' : sync.signedIn ? 'Run Sync now to save the current version.' : 'Sign in to sync your records.'}</span>
      </div>
    </section>`;
  const accessCard = `<section class="card access-card">
      <div class="card-head">
        <span class="card-title">${icon('lock', 15)} Access &amp; sharing</span>
        <span class="hint" style="margin-left:auto">${guest ? 'Guest view is on' : 'Owner view · edit your pages'}</span>
      </div>
      <p class="hint" style="margin-bottom:10px">Owner labels now set who can edit. You can edit pages owned by Me, your name, or the owner you view as. Pages owned by another owner open read-only. Guests can look, search and print, but cannot change anything; private pages stay out of their sidebar.</p>
      <div class="owner-actions">
        <label class="field owner-view-field"><span class="field-label">View planner as</span>
          <select class="input small" data-actor-select aria-label="View planner as owner or guest">
            ${actorChoices(state).map((value) => `<option value="${esc(value)}"${value === actor ? ' selected' : ''}>${esc(actorLabel(value))}</option>`).join('')}
          </select>
        </label>
        ${guest ? `<button type="button" class="btn small primary" data-act="guest-exit">${icon('check', 12)} Exit guest view</button>` : `<button type="button" class="btn small" data-act="guest-open">${icon('eye', 12)} Open guest view</button>`}
        <button type="button" class="btn small" data-act="guest-link-copy">${icon('link', 12)} Copy guest link</button>
      </div>
      <details class="access-pages">
        <summary>Guest access for each page (${PAGE_REGISTRY.length} pages)</summary>
        <div class="owner-groups">${accessRows}</div>
      </details>
    </section>`;
  return `${pageHead('Life · Ownership &amp; config', 'Page ownership &amp; config', 'Tell the planner your name and what to call you. Give each page an owner label, set guest access, and manage your local account and sync.', actions)}
    <div class="grid stats-4">
      ${statCard('Name', 'teacher', esc(profile.name || '—'), '', 'Shown on the planner and in shared rooms.')}
      ${statCard('What to call you', 'spark', esc(call === 'there' ? '—' : call), '', 'Used in the greeting and helper replies.')}
      ${statCard('Pages', 'doc', String(PAGE_REGISTRY.length), '', 'Every page in the sidebar and registry.')}
      ${statCard('Owners set', 'edit', String(owned), `of ${PAGE_REGISTRY.length}`, owned ? 'Custom owner labels saved.' : 'Every page still uses the default.')}
    </div>

    <div class="ownership-layout">
      ${accountCard}
      ${accessCard}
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
          <span class="hint" style="margin-left:auto">Owner views in the sidebar</span>
        </div>
        <p class="hint" style="margin-bottom:10px">Type an owner for any page, or leave it blank to show “${esc(defaultOwner)}”. The owner shows in the topbar and in the sidebar filter. Pick an owner below to show only that owner’s pages in the sidebar. Owner labels set edit rights: another owner’s pages open read-only until you view as that owner.</p>
        <div class="owner-actions">
          <button type="button" class="btn small primary" data-act="owners-set-all">${icon('check', 12)} Set all to ${esc(call === 'there' ? 'Me' : call)}</button>
          <button type="button" class="btn small" data-act="owners-clear">Clear owners</button>
          <label class="field owner-view-field"><span class="field-label">View sidebar pages for</span>
            <select class="input small" data-owner-view aria-label="Filter sidebar pages by owner">
              <option value="all"${ownerView === 'all' ? ' selected' : ''}>All owners</option>
              ${ownerChoices.map((o) => `<option value="${esc(o.label)}"${ownerView === o.label ? ' selected' : ''}>${esc(o.label)} (${o.count})</option>`).join('')}
            </select>
          </label>
        </div>
        <div class="owner-groups">${ownerRows}</div>
      </section>
    </div>`;
}
