// Weather outlook data shaped like the PluginsCraft weather plugin state
// (weather.state: places -> { place, at, days, alerts, office, sources }).
// The plugin blends NWS, Open-Meteo models, the GFS ensemble and 30 years of
// history. Here the dashboard keeps a 30-day snapshot for one place.

import { addDays } from './logic.js';

export const WEATHER_MODES = ['today', 'todayTomorrow', '5day', '7day', '14day'];
export const WEATHER_CONF = ['high', 'good', 'fair', 'low', 'outlook'];

function at(dayKey, hour, minute = 0) {
  const [y, m, d] = dayKey.split('-').map(Number);
  return new Date(y, m - 1, d, hour, minute, 0, 0).toISOString();
}

function unix(iso) {
  return Math.floor(new Date(iso).getTime() / 1000);
}

const BASE_DAYS = [
  { hi: 46, lo: 24, pop: 10, precip: 0, snow: 0, wind: 8, gust: 16, icon: '☀️', text: 'Sunny', src: ['NWS', 'models', 'ensemble'] },
  { hi: 51, lo: 28, pop: 20, precip: 0, snow: 0, wind: 11, gust: 22, icon: '🌤', text: 'Mostly sunny', src: ['NWS', 'models', 'ensemble'] },
  { hi: 43, lo: 22, pop: 65, precip: 0.18, snow: 1.2, wind: 17, gust: 34, icon: '🌨', text: 'Snow showers', src: ['NWS', 'models', 'ensemble'] },
  { hi: 38, lo: 18, pop: 40, precip: 0.04, snow: 0.4, wind: 15, gust: 31, icon: '⛅', text: 'Partly cloudy', src: ['NWS', 'models', 'ensemble'] },
  { hi: 41, lo: 20, pop: 10, precip: 0, snow: 0, wind: 9, gust: 18, icon: '☀️', text: 'Sunny', src: ['NWS', 'models', 'ensemble'] },
  { hi: 47, lo: 25, pop: 15, precip: 0, snow: 0, wind: 10, gust: 20, icon: '🌤', text: 'Mostly sunny', src: ['NWS', 'models', 'ensemble'] },
  { hi: 52, lo: 29, pop: 25, precip: 0.02, snow: 0, wind: 12, gust: 24, icon: '⛅', text: 'Partly cloudy', src: ['NWS', 'models', 'ensemble'] },
  { hi: 49, lo: 27, pop: 55, precip: 0.14, snow: 0, wind: 18, gust: 38, icon: '🌧', text: 'Rain', src: ['NWS', 'models', 'ensemble'] },
  { hi: 44, lo: 23, pop: 45, precip: 0.08, snow: 0.3, wind: 14, gust: 29, icon: '🌦', text: 'Light rain', src: ['models', 'ensemble'] },
  { hi: 39, lo: 19, pop: 45, precip: 0.05, snow: 1.0, wind: 16, gust: 33, icon: '🌨', text: 'Light snow', src: ['models', 'ensemble'] },
  { hi: 42, lo: 21, pop: 15, precip: 0, snow: 0, wind: 8, gust: 17, icon: '☀️', text: 'Sunny', src: ['models', 'ensemble'] },
  { hi: 48, lo: 25, pop: 10, precip: 0, snow: 0, wind: 9, gust: 19, icon: '🌤', text: 'Mostly sunny', src: ['models', 'ensemble'] },
  { hi: 50, lo: 28, pop: 20, precip: 0, snow: 0, wind: 11, gust: 23, icon: '⛅', text: 'Partly cloudy', src: ['models', 'ensemble'] },
  { hi: 46, lo: 26, pop: 35, precip: 0.06, snow: 0, wind: 13, gust: 26, icon: '🌦', text: 'Showers', src: ['models', 'ensemble'] },
];

const WOBBLE = [4, -3, 2, 6, -5, 1, 3, -2];
const WD_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MO_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function shortDate(key) {
  const d = new Date(`${key}T12:00:00`);
  return `${WD_SHORT[d.getDay()]} ${d.getDate()} ${MO_SHORT[d.getMonth()]}`;
}

export function makeWeatherSeed(today = new Date().toISOString().slice(0, 10)) {
  const t = today;
  const days = Array.from({ length: 30 }, (_, i) => {
    const b = BASE_DAYS[i % BASE_DAYS.length];
    const late = i >= 14;
    const wobble = late ? WOBBLE[i % WOBBLE.length] : 0;
    const hi = Math.round(b.hi + wobble);
    const lo = Math.round(b.lo + wobble * 0.6);
    const pop = Math.max(0, Math.min(100, b.pop + (late ? ((i % 3) - 1) * 10 : 0)));
    const precip = pop >= 35 ? b.precip : 0;
    const snow = b.snow && pop >= 35 ? b.snow : 0;
    const gust = Math.round(b.gust + (late ? (i % 2 ? 3 : -3) : 0));
    const spread = i < 3 ? 3 : i < 7 ? 5 : i < 14 ? 8 : 11;
    const half = Math.ceil(spread / 2);
    const wide = half + (late ? 2 : 0);
    const hiR = [Math.round(hi - wide), Math.round(hi + wide)];
    const loR = [Math.round(lo - wide), Math.round(lo + wide)];
    const conf = i < 3 ? 'high' : i < 7 ? 'good' : i < 14 ? (i === 9 ? 'low' : 'fair') : 'outlook';
    const flags = [];
    if (pop >= 50) flags.push(snow >= 0.1 || hi <= 34 ? `snow or rain likely (${pop}%)` : `rain likely (${pop}%)`);
    if (snow >= 1) flags.push(`snow ${snow} in`);
    if (lo <= 10) flags.push(`cold ${lo}°`);
    else if (lo <= 32 && i < 16) flags.push('freeze');
    if (gust >= 40) flags.push(`gusts ${gust} mph`);
    if (late && wobble >= 5) flags.push(`warmer than usual (+${wobble}°)`);
    if (late && wobble <= -4) flags.push(`colder than usual (${wobble}°)`);
    const normal = { hi: 45, lo: 21, pop: 12 };
    const detail = `${b.text}, with a high near ${hi} and a low around ${lo}. Wind around ${b.wind} mph.`;
    return {
      date: addDays(t, i),
      i,
      hi,
      lo,
      hiR,
      loR,
      pop,
      precip,
      snow,
      wind: b.wind,
      gust,
      icon: b.icon,
      text: b.text,
      detail,
      conf,
      src: late ? ['ensemble', 'history'] : b.src,
      normal,
      flags,
    };
  });
  const stamp = unix(at(addDays(t, 0), 7, 30));
  const day2 = addDays(t, 2);
  return {
    at: stamp,
    places: {
      'castle-rock-co': {
        place: { id: 'castle-rock-co', name: 'Castle Rock, CO', lat: 39.3722, lon: -104.8561 },
        at: stamp,
        days,
        alerts: [{
          event: 'Winter Weather Advisory',
          severity: 'Moderate',
          headline: `Snow showers on ${shortDate(day2)} could leave 1 to 2 inches on grassy areas.`,
          from: at(day2, 12, 0),
          until: at(addDays(t, 3), 6, 0),
        }],
        office: 'BOU',
        sources: { nws: true, models: true, ensemble: '31 runs', history: '1996–2025' },
      },
    },
  };
}

function cleanNum(value) {
  if (value == null || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function cleanRange(value, fallback) {
  if (!Array.isArray(value) || value.length < 2) return fallback;
  const a = cleanNum(value[0]);
  const b = cleanNum(value[1]);
  if (a == null || b == null) return fallback;
  return [Math.min(a, b), Math.max(a, b)];
}

function normalizeDay(raw, index) {
  if (!raw || typeof raw !== 'object') return null;
  const date = /^\d{4}-\d{2}-\d{2}$/.test(String(raw.date || '')) ? String(raw.date) : '';
  if (!date) return null;
  const hi = cleanNum(raw.hi);
  const lo = cleanNum(raw.lo);
  const hiR = cleanRange(raw.hiR, hi != null ? [hi - 3, hi + 3] : null);
  const loR = cleanRange(raw.loR, lo != null ? [lo - 3, lo + 3] : null);
  const normal = raw.normal && typeof raw.normal === 'object'
    ? { hi: cleanNum(raw.normal.hi), lo: cleanNum(raw.normal.lo), pop: cleanNum(raw.normal.pop) }
    : null;
  return {
    date,
    i: Number.isFinite(Number(raw.i)) ? Math.round(Number(raw.i)) : index,
    hi,
    lo,
    hiR,
    loR,
    pop: cleanNum(raw.pop),
    precip: cleanNum(raw.precip),
    snow: cleanNum(raw.snow),
    wind: cleanNum(raw.wind),
    gust: cleanNum(raw.gust),
    icon: String(raw.icon || '·').slice(0, 8),
    text: String(raw.text || '').slice(0, 80),
    detail: String(raw.detail || '').slice(0, 300),
    conf: WEATHER_CONF.includes(raw.conf) ? raw.conf : 'fair',
    src: Array.isArray(raw.src) ? raw.src.map(String).slice(0, 6) : [],
    normal,
    flags: Array.isArray(raw.flags) ? raw.flags.map(String).map((f) => f.slice(0, 80)).slice(0, 5) : [],
  };
}

export function normalizeWeather(raw, base) {
  const fallback = base && typeof base === 'object' ? base : makeWeatherSeed();
  const source = raw && typeof raw === 'object' ? raw : {};
  const rawPlaces = source.places && typeof source.places === 'object' && !Array.isArray(source.places) ? source.places : null;
  const places = {};
  const entries = rawPlaces ? Object.entries(rawPlaces) : [];
  for (const [key, entry] of entries) {
    if (!entry || typeof entry !== 'object') continue;
    const placeRaw = entry.place && typeof entry.place === 'object' ? entry.place : {};
    const id = String(placeRaw.id || key || '').trim().slice(0, 60);
    if (!id) continue;
    const rawDays = Array.isArray(entry.days) ? entry.days.slice(0, 30) : [];
    const days = rawDays.map(normalizeDay).filter(Boolean);
    const alerts = Array.isArray(entry.alerts)
      ? entry.alerts.filter((a) => a && typeof a === 'object').map((a) => ({
        event: String(a.event || 'Alert').slice(0, 80),
        severity: String(a.severity || 'Unknown').slice(0, 30),
        headline: String(a.headline || '').slice(0, 220),
        from: String(a.from || ''),
        until: String(a.until || ''),
      })).slice(0, 6)
      : [];
    const sources = entry.sources && typeof entry.sources === 'object' ? entry.sources : {};
    places[id] = {
      place: {
        id,
        name: String(placeRaw.name || id).slice(0, 80),
        lat: cleanNum(placeRaw.lat),
        lon: cleanNum(placeRaw.lon),
      },
      at: cleanNum(entry.at) ?? cleanNum(source.at) ?? 0,
      days,
      alerts,
      office: String(entry.office || '').slice(0, 20),
      sources: {
        nws: Boolean(sources.nws),
        models: Boolean(sources.models),
        ensemble: sources.ensemble || false,
        history: sources.history || false,
      },
    };
  }
  if (!Object.keys(places).length) {
    if (fallback && fallback !== raw && fallback.places && Object.keys(fallback.places).length) {
      return normalizeWeather(fallback);
    }
    return { at: cleanNum(source.at) || 0, places: {} };
  }
  return { at: cleanNum(source.at) || 0, places };
}

// The outlook for the chosen range. Days run from today forward; limit 1, 2, 5, 7 or 14.
export function weatherOutlook(rawWeather, mode = 'todayTomorrow') {
  const data = normalizeWeather(rawWeather);
  const chosen = WEATHER_MODES.includes(mode) ? mode : 'todayTomorrow';
  const limit = chosen === 'today' ? 1 : chosen === 'todayTomorrow' ? 2 : chosen === '5day' ? 5 : chosen === '7day' ? 7 : 14;
  const ids = Object.keys(data.places);
  const state = ids.length ? data.places[ids[0]] : null;
  if (!state) {
    return { mode: chosen, limit, place: null, at: 0, days: [], alerts: [], sources: {}, office: '' };
  }
  return {
    mode: chosen,
    limit,
    place: state.place,
    at: state.at || data.at || 0,
    days: state.days.slice(0, limit),
    alerts: state.alerts,
    sources: state.sources,
    office: state.office,
  };
}
