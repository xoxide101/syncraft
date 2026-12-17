// Saved revisions for tile templates and custom builder tiles.
// Each target keeps a small newest-first list in localStorage so a tester can
// switch between versions without overwriting the working copy.

export const REVISIONS_KEY = 'studyplanner.mock.revisions.v1';
export const REVISIONS_VERSION = 1;
export const REVISION_KINDS = ['template', 'tile'];
const MAX_PER_TARGET = 20;

function cleanText(value, max) {
  return String(value == null ? '' : value).trim().slice(0, max);
}

function cleanClone(value) {
  try { return JSON.parse(JSON.stringify(value)); } catch (err) { return null; }
}

function targetKey(kind, targetId) {
  const k = REVISION_KINDS.includes(kind) ? kind : '';
  const id = cleanText(targetId, 80);
  return k && id ? `${k}:${id}` : '';
}

function normalizeRevision(raw, index = 0) {
  if (!raw || typeof raw !== 'object') return null;
  const label = cleanText(raw.label, 80) || `Revision ${index + 1}`;
  const at = typeof raw.at === 'string' ? raw.at.slice(0, 40) : '';
  const data = cleanClone(raw.data);
  if (!data || typeof data !== 'object') return null;
  return {
    id: cleanText(raw.id, 80) || `rev-${index + 1}`,
    label,
    at,
    data,
  };
}

export function normalizeRevisionStore(raw) {
  const out = { v: REVISIONS_VERSION, targets: {} };
  if (!raw || typeof raw !== 'object') return out;
  const targets = raw.targets && typeof raw.targets === 'object' ? raw.targets : {};
  for (const [key, list] of Object.entries(targets)) {
    if (!REVISION_KINDS.includes(String(key).split(':')[0])) continue;
    const clean = [];
    const seen = new Set();
    for (const item of Array.isArray(list) ? list : []) {
      const rev = normalizeRevision(item, clean.length);
      if (!rev) continue;
      let id = rev.id;
      let n = 2;
      while (seen.has(id)) id = `${rev.id}-${n++}`;
      rev.id = id;
      seen.add(id);
      clean.push(rev);
      if (clean.length >= MAX_PER_TARGET) break;
    }
    if (clean.length) out.targets[key] = clean;
  }
  return out;
}

function defaultStorage() {
  try {
    return typeof globalThis !== 'undefined' && globalThis.localStorage ? globalThis.localStorage : null;
  } catch (err) {
    return null;
  }
}

export function loadRevisionStore(storage) {
  const target = storage || defaultStorage();
  if (!target) return normalizeRevisionStore(null);
  try {
    return normalizeRevisionStore(JSON.parse(target.getItem(REVISIONS_KEY) || 'null'));
  } catch (err) {
    return normalizeRevisionStore(null);
  }
}

let revisionStore = null;

function store() {
  if (!revisionStore) revisionStore = loadRevisionStore();
  return revisionStore;
}

export function saveRevisionStore(next, storage) {
  const clean = normalizeRevisionStore(next);
  revisionStore = clean;
  const target = storage || defaultStorage();
  if (target) {
    try { target.setItem(REVISIONS_KEY, JSON.stringify(clean)); } catch (err) { /* keep in memory */ }
  }
  return clean;
}

export function reloadRevisionStore(storage) {
  revisionStore = loadRevisionStore(storage);
  return revisionStore;
}

export function getRevisionStore() {
  return normalizeRevisionStore(store());
}

export function resetRevisions(storage) {
  revisionStore = normalizeRevisionStore(null);
  const target = storage || defaultStorage();
  if (target) {
    try { target.removeItem(REVISIONS_KEY); } catch (err) { /* ignore */ }
  }
  return revisionStore;
}

export function listRevisions(kind, targetId, storage) {
  const key = targetKey(kind, targetId);
  if (!key) return [];
  const st = storage ? loadRevisionStore(storage) : normalizeRevisionStore(store());
  return (st.targets[key] || []).map((rev) => ({ ...rev, data: cleanClone(rev.data) }));
}

export function getRevision(kind, targetId, revisionId, storage) {
  const key = targetKey(kind, targetId);
  const id = cleanText(revisionId, 80);
  if (!key || !id) return null;
  const list = listRevisions(kind, targetId, storage);
  return list.find((rev) => rev.id === id) || null;
}

export function saveRevision(kind, targetId, label, data, storage) {
  const key = targetKey(kind, targetId);
  const copy = cleanClone(data);
  if (!key || !copy || typeof copy !== 'object') return null;
  const st = normalizeRevisionStore(store());
  const list = st.targets[key] || [];
  const rev = normalizeRevision({
    id: `rev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    label: cleanText(label, 80) || `Revision ${list.length + 1}`,
    at: new Date().toISOString(),
    data: copy,
  });
  if (!rev) return null;
  list.unshift(rev);
  st.targets[key] = list.slice(0, MAX_PER_TARGET);
  saveRevisionStore(st, storage);
  return { ...rev, data: cleanClone(rev.data) };
}

export function deleteRevision(kind, targetId, revisionId, storage) {
  const key = targetKey(kind, targetId);
  const id = cleanText(revisionId, 80);
  if (!key || !id) return false;
  const st = normalizeRevisionStore(store());
  const list = st.targets[key] || [];
  const next = list.filter((rev) => rev.id !== id);
  if (next.length === list.length) return false;
  if (next.length) st.targets[key] = next;
  else delete st.targets[key];
  saveRevisionStore(st, storage);
  return true;
}

export function countRevisions(storage) {
  const st = storage ? loadRevisionStore(storage) : normalizeRevisionStore(store());
  return Object.values(st.targets).reduce((n, list) => n + (Array.isArray(list) ? list.length : 0), 0);
}
