// Start preference: open the app on the Mini map page on small screens.
// Saved in localStorage. The boot code asks startViewFor() when the address
// has no page in the hash.

export const START_ON_MINIMAP_KEY = 'studyplanner.mock.startminimap.v1';
export const PHONE_MAX_WIDTH = 640;

export function loadStartOnMinimap(storage) {
  try {
    const store = storage || globalThis.localStorage;
    return !!(store && store.getItem(START_ON_MINIMAP_KEY) === '1');
  } catch (err) {
    return false;
  }
}

export function saveStartOnMinimap(on, storage) {
  try {
    const store = storage || globalThis.localStorage;
    if (store) store.setItem(START_ON_MINIMAP_KEY, on ? '1' : '0');
  } catch (err) {
    // Keep the choice in memory if storage is blocked.
  }
  return !!on;
}

// Returns 'minimap' when the preference is on, the screen is phone-sized and
// the address has no page. Otherwise returns null so the normal default runs.
export function startViewFor({ storage, width = 1024, hash = '' } = {}) {
  const cleanHash = String(hash || '').replace(/^#\/?/, '').split(/[?/]/)[0];
  if (cleanHash) return null;
  if (!loadStartOnMinimap(storage)) return null;
  const w = Number(width);
  if (!Number.isFinite(w) || w <= 0 || w > PHONE_MAX_WIDTH) return null;
  return 'minimap';
}
