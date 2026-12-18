// Profile and page ownership helpers. The profile keeps the name and what to
// call the user. Page owners are saved labels for now; they do not change
// access or hide pages yet.

import { PAGE_REGISTRY } from './page-registry.js';

const PAGE_IDS = new Set(PAGE_REGISTRY.map((p) => p.id));

function clean(value, max = 60) {
  return String(value == null ? '' : value).trim().slice(0, max);
}

export function normalizeProfile(raw, base = {}) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const fallback = base && typeof base === 'object' ? base : {};
  return {
    ...fallback,
    ...src,
    name: clean(src.name !== undefined ? src.name : fallback.name, 60),
    cover: clean(src.cover !== undefined ? src.cover : fallback.cover, 40),
    callMe: clean(src.callMe !== undefined ? src.callMe : fallback.callMe, 40),
    pronouns: clean(src.pronouns !== undefined ? src.pronouns : fallback.pronouns, 24),
    role: clean(src.role !== undefined ? src.role : fallback.role, 80),
  };
}

// What the planner calls the user: the preferred name, then first name, then "there".
export function preferredName(profile) {
  const p = profile && typeof profile === 'object' ? profile : {};
  const call = clean(p.callMe, 40);
  if (call) return call;
  const name = clean(p.name, 60);
  if (name) return name.split(/\s+/)[0];
  return 'there';
}

export function normalizePageOwners(raw) {
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const out = {};
  for (const [view, value] of Object.entries(src)) {
    if (!PAGE_IDS.has(view)) continue;
    const owner = clean(value, 40);
    if (owner) out[view] = owner;
  }
  return out;
}

export function pageOwner(owners, view) {
  const norm = normalizePageOwners(owners);
  return norm[view] || '';
}

export function setPageOwner(owners, view, owner) {
  const norm = normalizePageOwners(owners);
  if (!PAGE_IDS.has(view)) return norm;
  const label = clean(owner, 40);
  if (label) norm[view] = label;
  else delete norm[view];
  return norm;
}

export function setAllPageOwners(profile) {
  const call = preferredName(profile);
  const label = call === 'there' ? 'Me' : call;
  const out = {};
  for (const page of PAGE_REGISTRY) out[page.id] = label;
  return out;
}

export function ownerCount(owners) {
  return Object.keys(normalizePageOwners(owners)).length;
}

export { PAGE_IDS };
