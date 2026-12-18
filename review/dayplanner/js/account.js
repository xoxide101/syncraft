// Local account and sync layer behind the shared record model.
// The mockup has no server, so an account and a sync pass are kept in this
// browser. Sync reads stateRecords() so every record kind is covered by the
// same fingerprint, version and summary.

import { stateRecords, summarizeRecords } from './record-model.js';

export const ACCOUNT_DEFAULT = { signedIn: false, id: '', name: '', email: '', signedInAt: '' };

function clean(value, max = 80) {
  return String(value == null ? '' : value).trim().slice(0, max);
}

function slug(value, fallback) {
  const text = clean(value, 60).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return text || fallback;
}

export function validEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean(value, 120));
}

export function normalizeAccount(raw, base = {}) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const fallback = base && typeof base === 'object' ? base : {};
  const pick = (key) => (src[key] !== undefined ? src[key] : fallback[key]);
  const name = clean(pick('name'), 60);
  const email = clean(pick('email'), 120).toLowerCase();
  const wantSignedIn = src.signedIn !== undefined ? src.signedIn === true : fallback.signedIn === true;
  const signedIn = wantSignedIn && Boolean(name || email);
  return {
    signedIn,
    id: signedIn ? clean(pick('id'), 60) || `acct-${slug(name || email, 'local')}` : '',
    name,
    email,
    signedInAt: signedIn ? clean(pick('signedInAt'), 40) : '',
  };
}

export function signIn(state, input = {}) {
  const name = clean(input.name, 60);
  const email = clean(input.email, 120).toLowerCase();
  if (!name) return { ok: false, error: 'Add your name first.' };
  if (!validEmail(email)) return { ok: false, error: 'Add a valid email address.' };
  const at = input.at || new Date().toISOString();
  const account = { signedIn: true, id: `acct-${slug(name, 'local')}`, name, email, signedInAt: at };
  if (state && typeof state === 'object') state.account = account;
  return { ok: true, account };
}

export function signOut(state) {
  const current = normalizeAccount(state && state.account);
  const account = { ...current, signedIn: false, id: '', signedInAt: '' };
  if (state && typeof state === 'object') state.account = account;
  return account;
}

export function normalizeSync(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const version = Number(src.version);
  const records = Number(src.records);
  const byType = {};
  const rawTypes = src.byType && typeof src.byType === 'object' && !Array.isArray(src.byType) ? src.byType : {};
  for (const [type, value] of Object.entries(rawTypes)) {
    const n = Number(value);
    if (Number.isFinite(n) && n >= 0) byType[type] = Math.round(n);
  }
  return {
    version: Number.isFinite(version) && version >= 0 ? Math.round(version) : 0,
    lastSyncAt: clean(src.lastSyncAt, 40),
    device: clean(src.device, 40) || 'This browser',
    fingerprint: clean(src.fingerprint, 60),
    records: Number.isFinite(records) && records >= 0 ? Math.round(records) : 0,
    byType,
  };
}

// A short stable fingerprint of every shared record's key, title, date, body length and done state.
export function recordFingerprint(state, todayKey = '') {
  const records = stateRecords(state, todayKey);
  const text = records.map((r) => `${r.key}|${r.done ? 1 : 0}|${r.title}|${r.date}|${String(r.body || '').length}`).join(';');
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `${(hash >>> 0).toString(16)}-${records.length}`;
}

// What the account card shows: sign-in state, last sync, records and pending changes.
export function syncSummary(state, todayKey = '') {
  const account = normalizeAccount(state && state.account);
  const sync = normalizeSync(state && state.sync);
  const records = stateRecords(state, todayKey);
  const sum = summarizeRecords(records);
  const fingerprint = recordFingerprint(state, todayKey);
  const dirty = sync.lastSyncAt ? sync.fingerprint !== fingerprint : records.length > 0;
  const pending = !account.signedIn ? 0 : dirty ? (sync.lastSyncAt ? 1 : records.length) : 0;
  return {
    signedIn: account.signedIn,
    name: account.name,
    email: account.email,
    signedInAt: account.signedInAt,
    version: sync.version,
    lastSyncAt: sync.lastSyncAt,
    device: sync.device,
    fingerprint,
    records: sum.total,
    byType: sum.byType,
    pending,
    dirty,
    synced: Boolean(account.signedIn && sync.lastSyncAt && !dirty),
  };
}

// One sync pass: count records, update the fingerprint and bump the version when records changed.
export function syncNow(state, opts = {}) {
  const account = normalizeAccount(state && state.account);
  if (!account.signedIn) return { ok: false, error: 'Sign in first to sync.', summary: syncSummary(state, opts.todayKey || '') };
  const todayKey = opts.todayKey || '';
  const records = stateRecords(state, todayKey);
  const sum = summarizeRecords(records);
  const fingerprint = recordFingerprint(state, todayKey);
  const prev = normalizeSync(state.sync);
  const changed = prev.fingerprint !== fingerprint || !prev.lastSyncAt;
  const at = opts.at || new Date().toISOString();
  state.sync = {
    version: changed ? prev.version + 1 : prev.version,
    lastSyncAt: at,
    device: prev.device,
    fingerprint,
    records: sum.total,
    byType: sum.byType,
  };
  return {
    ok: true,
    changed,
    version: state.sync.version,
    records: sum.total,
    syncedAt: at,
    summary: syncSummary(state, todayKey),
  };
}
