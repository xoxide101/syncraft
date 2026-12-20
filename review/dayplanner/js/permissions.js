// Permissions for pages, owners and shared rooms.
//
// Owner labels now do real work in the mockup:
//   - you can edit pages owned by "Me" or by your own name (profile name / call me)
//   - you can edit pages owned by the owner you choose in "View as"
//   - pages owned by another owner open read-only
//   - a guest view is always read-only, and private pages stay hidden
// Room members have a role: owner, editor or viewer. Owners manage members,
// editors can change room content, viewers and guests are read-only.

import { PAGE_REGISTRY } from './page-registry.js';
import { normalizePageOwners, ownerLabelFor, ownerLabelList, normalizeProfile, preferredName } from './ownership.js';

export const SELF = 'Me';
export const GUEST = 'guest';
export const GUEST_ACCESS = ['view', 'private'];
export const GUEST_ACCESS_LABELS = { view: 'Guest can view', private: 'Owner only' };
export const ROOM_ROLES = ['owner', 'editor', 'viewer'];
export const ROOM_ROLE_LABELS = {
  owner: 'Owner',
  editor: 'Editor',
  viewer: 'Viewer',
  guest: 'Guest · read-only',
  none: 'No access',
};

const PAGE_IDS = new Set(PAGE_REGISTRY.map((p) => p.id));

function clean(value, max = 60) {
  return String(value == null ? '' : value).trim().slice(0, max);
}

/* ------------------------------------------------------------------ actors */

// Every label that counts as "you": Me, what to call you, your name and first name.
export function youLabels(state) {
  const profile = normalizeProfile(state && state.profile);
  const set = new Set([SELF]);
  const call = preferredName(profile);
  if (call && call !== 'there') set.add(call);
  if (profile.name) {
    set.add(profile.name);
    const first = profile.name.split(/\s+/)[0];
    if (first) set.add(first);
  }
  return set;
}

export function currentActor(ui) {
  const actor = ui && typeof ui.actor === 'string' ? ui.actor.trim() : '';
  return actor || SELF;
}

export function isGuest(ui) {
  return Boolean(ui && (ui.guestView || currentActor(ui) === GUEST));
}

// "Me", other owner labels, then Guest. The current user's own labels count as Me.
export function actorChoices(state) {
  const mine = youLabels(state);
  const others = ownerLabelList(state && state.pageOwners)
    .map((o) => o.label)
    .filter((label) => !mine.has(label));
  return [SELF, ...others, GUEST];
}

export function actorLabel(actor) {
  if (actor === GUEST) return 'Guest (read-only)';
  if (!actor || actor === SELF) return 'Me (owner)';
  return actor;
}

/* ------------------------------------------------------------ page access */

export function normalizePageAccess(raw) {
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const out = {};
  for (const [view, value] of Object.entries(src)) {
    if (!PAGE_IDS.has(view)) continue;
    if (value === 'private') out[view] = 'private';
  }
  return out;
}

export function setPageAccess(access, view, value) {
  const norm = normalizePageAccess(access);
  if (!PAGE_IDS.has(view)) return norm;
  if (value === 'private') norm[view] = 'private';
  else delete norm[view];
  return norm;
}

// What a guest may do on a page: view (default) or private (hidden).
export function pageGuestAccess(state, view) {
  const access = normalizePageAccess(state && state.pageAccess);
  return access[view] || 'view';
}

export function canViewPage(state, ui, view) {
  if (!PAGE_IDS.has(view)) return true;
  if (!isGuest(ui)) return true;
  return pageGuestAccess(state, view) !== 'private';
}

// True when the current actor may change data on this page.
export function canEditPage(state, ui, view) {
  if (isGuest(ui)) return false;
  const actor = currentActor(ui);
  const owners = normalizePageOwners(state && state.pageOwners);
  const owner = ownerLabelFor(owners, view);
  const mine = youLabels(state);
  if (mine.has(actor)) return owner === SELF || mine.has(owner);
  return owner === actor;
}

// Details for the read-only banner and the topbar chip.
export function pageAccessInfo(state, ui, view) {
  const owner = ownerLabelFor(state && state.pageOwners, view);
  if (isGuest(ui)) {
    return { canEdit: false, owner, actor: GUEST, reason: 'guest', label: 'Read-only guest view' };
  }
  const actor = currentActor(ui);
  if (canEditPage(state, ui, view)) {
    return { canEdit: true, owner, actor, reason: '', label: actor === SELF ? '' : `Editing as ${actor}` };
  }
  return { canEdit: false, owner, actor, reason: 'owner', label: `Read-only · owned by ${owner}` };
}

export function readOnlyMessage(state, ui, view) {
  const page = view || (ui && ui.view);
  if (isGuest(ui)) return 'Read-only guest view. Editing is off.';
  const owner = ownerLabelFor(state && state.pageOwners, page);
  const actor = currentActor(ui);
  return `Read-only view: this page is owned by ${owner}. You are viewing as ${actor === SELF ? 'Me' : actor}.`;
}

// Click actions that only move around, filter, or open read-only dialogs.
const READONLY_ACTS = new Set([
  'toggle-nav', 'nav-group', 'close-nav', 'open-search', 'open-history', 'close-dialog', 'capture-tab',
  'open-theme', 'open-capture', 'guest-exit', 'guest-open', 'actor-set', 'guest-link-copy',
  'obj-open', 'item-open', 'item-open-idea', 'item-open-storage', 'obj-open-storage', 'record-edit', 'search-go',
  'task-filter', 'life-tab', 'vision-filter', 'habit-prev', 'habit-next', 'habit-today',
  'track-tab', 'track-day',
  'cal-prev', 'cal-next', 'cal-today', 'cal-mode', 'cal-day', 'cal-open-day', 'cal-open-loose',
  'day-prev', 'day-next', 'day-today', 'day-pick', 'day-month-prev', 'day-month-next', 'day-month', 'day-week', 'day-open-week',
  'week-prev', 'week-next', 'week-today', 'week-open-day',
  'ht-tab', 'ht-day-prev', 'ht-day-next', 'ht-day-today', 'ht-day-pick',
  'needed-filter', 'needed-view-open', 'needed-view-clear', 'needed-cat-toggle', 'needed-grand-toggle',
  'needed-view-new-toggle', 'needed-view-cancel', 'needed-print', 'needed-share', 'gym-print', 'journal-print',
  'gym-print-week', 'journal-print-week', 'weekly-summary-print', 'journal-template', 'reminder-browser',
  'records-type', 'records-status', 'records-clear-selection', 'records-filter-open', 'records-filter-new-toggle',
  'records-filter-cancel', 'records-undo-dismiss',
  'lib-filter', 'lib-ladder', 'room-tab', 'room-back', 'room-open', 'room-doc', 'room-guest-open', 'room-guest-link',
  'deck-open', 'deck-review', 'review-due', 'card-flip', 'backup-summary-dismiss', 'export-backup',
  'calc-open', 'calc-key', 'tile-expand', 'open-history', 'search-go', 'view-format-toggle', 'front-end', 'front-style', 'theme-set', 'nav-back',
  'phone-tile-open', 'phone-tile-config', 'phone-tile-expand', 'note-view',
]);

export function isReadOnlyAllowedAct(act) {
  return Boolean(act) && READONLY_ACTS.has(act);
}

// Form controls that only change what you see (filters, row picks), never saved data.
const READONLY_UI_SELECTORS = [
  '[data-owner-view]', '[data-actor-select]', '[data-records-search]', '[data-record-select]',
  '[data-records-select-all]', '#records-search', '#note-search', '#video-search', '#search-input', '#board-subject',
  '[data-change="front-match"]',
];

export function isReadOnlyUiTarget(target) {
  if (!target || typeof target.matches !== 'function') return false;
  return READONLY_UI_SELECTORS.some((sel) => target.matches(sel));
}

/* ------------------------------------------------------------- shared rooms */

export function normalizeRooms(raw) {
  const list = Array.isArray(raw) ? raw : [];
  return list
    .filter((room) => room && typeof room === 'object')
    .map((room) => {
      const members = [];
      for (const member of Array.isArray(room.members) ? room.members : []) {
        const name = clean(member, 80);
        if (name && !members.includes(name)) members.push(name);
      }
      const src = room.roles && typeof room.roles === 'object' && !Array.isArray(room.roles) ? room.roles : {};
      const roles = {};
      for (const name of members) roles[name] = ROOM_ROLES.includes(src[name]) ? src[name] : 'editor';
      if (members.length && !members.some((name) => roles[name] === 'owner')) roles[members[0]] = 'owner';
      return { ...room, members, roles };
    });
}

// The name this actor uses inside a room.
export function actorRoomName(state, ui) {
  const actor = currentActor(ui);
  if (isGuest(ui) || actor === GUEST) return 'Guest';
  if (youLabels(state).has(actor)) return clean((state.profile && state.profile.name) || 'You', 80) || 'You';
  return actor;
}

export function roomRole(room, state, ui) {
  if (!room || typeof room !== 'object') return null;
  if (isGuest(ui)) return room.isPublic ? 'guest' : null;
  const name = actorRoomName(state, ui).toLowerCase();
  const members = Array.isArray(room.members) ? room.members : [];
  const roles = room.roles && typeof room.roles === 'object' && !Array.isArray(room.roles) ? room.roles : {};
  const match = members.find((member) => String(member).toLowerCase() === name);
  if (match) {
    if (ROOM_ROLES.includes(roles[match])) return roles[match];
    return members[0] === match ? 'owner' : 'editor';
  }
  return room.isPublic ? 'guest' : null;
}

export function canEditRoom(room, state, ui) {
  if (isGuest(ui)) return false;
  const role = roomRole(room, state, ui);
  return role === 'owner' || role === 'editor';
}

export function canManageRoom(room, state, ui) {
  if (isGuest(ui)) return false;
  return roomRole(room, state, ui) === 'owner';
}

export function roomRoleLabel(role) {
  return ROOM_ROLE_LABELS[role || 'none'] || ROOM_ROLE_LABELS.none;
}

function cloneRoom(room) {
  const members = Array.isArray(room && room.members) ? room.members.slice() : [];
  const roles = { ...(room && room.roles && typeof room.roles === 'object' ? room.roles : {}) };
  return { ...(room || {}), members, roles };
}

export function addRoomMember(room, name, role = 'editor') {
  const next = cloneRoom(room);
  const label = clean(name, 80);
  if (!label) return next;
  if (!next.members.some((m) => m.toLowerCase() === label.toLowerCase())) next.members.push(label);
  const key = next.members.find((m) => m.toLowerCase() === label.toLowerCase());
  next.roles[key] = ROOM_ROLES.includes(role) ? role : 'editor';
  if (!next.members.some((m) => next.roles[m] === 'owner')) next.roles[next.members[0]] = 'owner';
  return next;
}

export function setRoomMemberRole(room, name, role) {
  const next = cloneRoom(room);
  if (!ROOM_ROLES.includes(role)) return next;
  const key = next.members.find((m) => m.toLowerCase() === String(name || '').toLowerCase());
  if (!key) return next;
  next.roles[key] = role;
  if (!next.members.some((m) => next.roles[m] === 'owner')) next.roles[key] = 'owner';
  return next;
}

export function removeRoomMember(room, name) {
  const next = cloneRoom(room);
  const key = next.members.find((m) => m.toLowerCase() === String(name || '').toLowerCase());
  if (!key) return next;
  const wasOwner = next.roles[key] === 'owner';
  next.members = next.members.filter((m) => m !== key);
  delete next.roles[key];
  if (wasOwner && next.members.length) next.roles[next.members[0]] = 'owner';
  return next;
}

export { PAGE_IDS };
