// Import Excel planner spreadsheets (.xlsx) into planner data.
// The browser unzips the file and reads the sheet XML with no library.
// A Digital Calendar sheet fills the monthly planner and adds dated tasks.
// A Task Tracker sheet adds its tracker items as tasks.
// Any other sheet is saved as a note with its tables.

import { uid, dateKey, pad2 } from './logic.js?v=20261220e';
import { normalizePlannerPages } from './planner-pages.js?v=20261220e';

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MONTH_LOOKUP = {};
MONTH_NAMES.forEach((name, i) => {
  const key = name.slice(0, 3).toLowerCase();
  MONTH_LOOKUP[key] = i + 1;
  MONTH_LOOKUP[name.toLowerCase()] = i + 1;
});
const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const WEEKDAY_KEYS = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
const TRACK_SECTIONS = [
  { key: 'DAILY', freq: 'Daily' },
  { key: 'BIWEEKLY', freq: 'Biweekly' },
  { key: 'MONTHLY', freq: 'Monthly' },
  { key: 'QUARTERLY', freq: 'Quarterly' },
  { key: 'SEMIANNUAL', freq: 'Semi-annual' },
  { key: 'ANNUAL', freq: 'Annual' },
];

function decodeXml(text) {
  return String(text == null ? '' : text)
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

function attr(tag, name) {
  const re = new RegExp('(?:^|\\s)' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '="([^"]*)"');
  const m = re.exec(String(tag || ''));
  return m ? decodeXml(m[1]) : '';
}

function textRuns(xml) {
  const cleaned = String(xml || '').replace(/<rPh\b[\s\S]*?<\/rPh>/g, '');
  let out = '';
  const re = /<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g;
  let m;
  while ((m = re.exec(cleaned))) out += decodeXml(m[1]);
  return out;
}

function colIndex(ref) {
  const letters = String(ref || '').replace(/[^A-Z]/gi, '').toUpperCase();
  let n = 0;
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n > 0 ? n - 1 : 0;
}

async function zipReadBytes(bytes, pick) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let end = -1;
  for (let i = bytes.length - 22; i >= 0 && i >= bytes.length - 66000; i -= 1) {
    if (view.getUint32(i, true) === 0x06054b50) { end = i; break; }
  }
  if (end < 0) throw new Error('This file is not an Excel .xlsx workbook.');
  const total = view.getUint16(end + 10, true);
  let at = view.getUint32(end + 16, true);
  const out = {};
  const decoder = new TextDecoder();
  for (let n = 0; n < total && at + 46 <= bytes.length; n += 1) {
    if (view.getUint32(at, true) !== 0x02014b50) break;
    const method = view.getUint16(at + 10, true);
    const big = view.getUint32(at + 20, true);
    const small = view.getUint32(at + 24, true);
    const size = big === 0xffffffff ? small : big;
    const nameLen = view.getUint16(at + 28, true);
    const extraLen = view.getUint16(at + 30, true);
    const commentLen = view.getUint16(at + 32, true);
    const localAt = view.getUint32(at + 42, true);
    const name = decoder.decode(bytes.subarray(at + 46, at + 46 + nameLen));
    at += 46 + nameLen + extraLen + commentLen;
    if (!pick(name)) continue;
    const localNameLen = view.getUint16(localAt + 26, true);
    const localExtra = view.getUint16(localAt + 28, true);
    const start = localAt + 30 + localNameLen + localExtra;
    const data = bytes.subarray(start, start + size);
    if (method === 0) {
      out[name] = data;
    } else if (method === 8) {
      if (typeof DecompressionStream !== 'function') throw new Error('This browser cannot open .xlsx files.');
      const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      out[name] = new Uint8Array(await new Response(stream).arrayBuffer());
    }
  }
  return out;
}

function parseSharedStrings(xml) {
  if (!xml) return [];
  const out = [];
  const re = /<si\b[^>]*>([\s\S]*?)<\/si>/g;
  let m;
  while ((m = re.exec(xml))) out.push(textRuns(m[1]));
  return out;
}

function isDateCode(code) {
  const clean = String(code || '').replace(/"[^"]*"/g, '').replace(/\[[^\]]*\]/g, '').replace(/\\./g, '').toLowerCase();
  return /[ymdhs]/.test(clean);
}

function parseDateStyles(xml) {
  const out = new Set();
  if (!xml) return out;
  const custom = new Map();
  const nfRe = /<numFmt\b[^>]*>/g;
  let m;
  while ((m = nfRe.exec(xml))) {
    const id = Number(attr(m[0], 'numFmtId'));
    const code = attr(m[0], 'formatCode');
    if (Number.isFinite(id) && isDateCode(code)) custom.set(id, true);
  }
  const builtIn = new Set([14, 15, 16, 17, 18, 19, 20, 21, 22, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 45, 46, 47, 50, 51, 52, 53, 54, 55, 56, 57, 58]);
  const xfsBlock = /<cellXfs\b[^>]*>([\s\S]*?)<\/cellXfs>/i.exec(xml);
  if (!xfsBlock) return out;
  const xfRe = /<xf\b[^>]*>/g;
  let index = 0;
  while ((m = xfRe.exec(xfsBlock[1]))) {
    const id = Number(attr(m[0], 'numFmtId')) || 0;
    if (builtIn.has(id) || custom.has(id)) out.add(index);
    index += 1;
  }
  return out;
}

function serialToIso(serial) {
  if (!Number.isFinite(serial) || serial < 1 || serial > 2958465) return '';
  const d = new Date(Date.UTC(1899, 11, 30) + Math.round(serial * 86400000));
  if (!Number.isFinite(d.getTime())) return '';
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
}

function parseSheetXml(xml, shared, dateStyles) {
  const grid = [];
  let maxCol = 0;
  const rowRe = /<row\b([^>]*)>([\s\S]*?)<\/row>/g;
  let rm;
  while ((rm = rowRe.exec(String(xml || '')))) {
    const rowAttrs = rm[1];
    const inner = rm[2];
    const rNum = Number(attr(rowAttrs, 'r')) || grid.length + 1;
    if (rNum > 1000) break;
    const row = [];
    const cellRe = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;
    let cm;
    let nextCol = 0;
    while ((cm = cellRe.exec(inner))) {
      const cAttrs = cm[1];
      const body = cm[2] || '';
      const ref = attr(cAttrs, 'r');
      const c = ref ? colIndex(ref) : nextCol;
      nextCol = c + 1;
      if (c > 80) continue;
      const type = attr(cAttrs, 't');
      const style = Number(attr(cAttrs, 's'));
      const vMatch = /<v\b[^>]*>([\s\S]*?)<\/v>/.exec(body);
      const raw = vMatch ? decodeXml(vMatch[1]) : '';
      let value = '';
      if (type === 's') value = shared[Number(raw)] || '';
      else if (type === 'inlineStr') value = textRuns(body);
      else if (type === 'b') value = raw === '1' || raw.toLowerCase() === 'true';
      else if (type === 'e') value = '';
      else if (type === 'str') value = raw;
      else if (raw !== '') value = dateStyles.has(style) ? serialToIso(Number(raw)) : raw;
      if (value === '') continue;
      row[c] = value;
      if (c + 1 > maxCol) maxCol = c + 1;
    }
    if (row.length) grid[rNum - 1] = row;
  }
  const rows = [];
  for (let r = 0; r < grid.length; r += 1) {
    const row = grid[r] || [];
    const full = [];
    for (let c = 0; c < maxCol; c += 1) full.push(row[c] === undefined ? '' : row[c]);
    rows.push(full);
  }
  return rows;
}

// Read every worksheet of an .xlsx file. Each sheet is { name, rows }.
// A row is an array of cell values: text strings or boolean check cells.
export async function readXlsxSheets(buffer) {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  const entries = await zipReadBytes(bytes, (name) => (
    name === 'xl/sharedStrings.xml'
    || name === 'xl/styles.xml'
    || name === 'xl/workbook.xml'
    || name === 'xl/_rels/workbook.xml.rels'
    || /^xl\/worksheets\/[^/]+\.xml$/i.test(name)
  ));
  const decoder = new TextDecoder();
  const asText = (name) => (entries[name] ? decoder.decode(entries[name]) : '');
  const shared = parseSharedStrings(asText('xl/sharedStrings.xml'));
  const dateStyles = parseDateStyles(asText('xl/styles.xml'));

  const sheetFiles = Object.keys(entries)
    .filter((name) => /^xl\/worksheets\/[^/]+\.xml$/i.test(name))
    .sort((a, b) => {
      const na = Number((a.match(/(\d+)\.xml$/i) || [])[1]) || 0;
      const nb = Number((b.match(/(\d+)\.xml$/i) || [])[1]) || 0;
      return na - nb || a.localeCompare(b);
    });
  if (!sheetFiles.length) throw new Error('No worksheet was found in this file.');

  const workbookXml = asText('xl/workbook.xml');
  const relsXml = asText('xl/_rels/workbook.xml.rels');
  const rels = {};
  const relRe = /<Relationship\b[^>]*>/g;
  let m;
  while ((m = relRe.exec(relsXml))) {
    const id = attr(m[0], 'Id');
    const target = attr(m[0], 'Target').replace(/^\/+/, '');
    if (id) rels[id] = target.startsWith('xl/') ? target : `xl/${target.replace(/^\.\//, '')}`;
  }
  const names = [];
  const sheetRe = /<sheet\b[^>]*>/g;
  while ((m = sheetRe.exec(workbookXml))) {
    const name = attr(m[0], 'name') || `Sheet ${names.length + 1}`;
    const rid = attr(m[0], 'r:id');
    names.push({ name, path: rels[rid] || '' });
  }

  const sheets = [];
  sheetFiles.forEach((path, i) => {
    const known = names.find((n) => n.path === path) || names[i];
    const name = known && known.name ? known.name : path.split('/').pop().replace(/\.xml$/i, '');
    sheets.push({ name, rows: parseSheetXml(asText(path), shared, dateStyles) });
  });
  return sheets;
}

function cellStr(value) {
  if (typeof value === 'boolean') return '';
  const s = String(value == null ? '' : value).trim();
  return s === '[object Object]' ? '' : s;
}

function boolValue(value) {
  if (typeof value === 'boolean') return value;
  const s = String(value == null ? '' : value).trim().toLowerCase();
  if (s === 'true' || s === 'yes' || s === '☑' || s === '✓') return true;
  if (s === 'false' || s === 'no' || s === '☐' || s === '✗') return false;
  return null;
}

function labelKey(value) {
  if (typeof value === 'boolean') return '';
  return String(value == null ? '' : value).toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function monthNumber(value) {
  const s = String(value || '').trim().toLowerCase();
  if (!s) return 0;
  if (MONTH_LOOKUP[s]) return MONTH_LOOKUP[s];
  const first = s.split(/\s+/)[0].replace(/[^a-z]/g, '');
  if (MONTH_LOOKUP[first]) return MONTH_LOOKUP[first];
  if (MONTH_LOOKUP[first.slice(0, 3)]) return MONTH_LOOKUP[first.slice(0, 3)];
  const num = Number(s);
  return Number.isInteger(num) && num >= 1 && num <= 12 ? num : 0;
}

function validDate(y, m, d) {
  if (!(y >= 1900 && y <= 2200) || !(m >= 1 && m <= 12) || !(d >= 1 && d <= 31)) return '';
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return '';
  return `${y}-${pad2(m)}-${pad2(d)}`;
}

export function parseDateValue(value) {
  if (typeof value === 'boolean') return '';
  const s = String(value == null ? '' : value).trim();
  if (!s) return '';
  let m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (m) return validDate(Number(m[1]), Number(m[2]), Number(m[3]));
  const monthWord = '(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\\.?';
  m = new RegExp(monthWord + '\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(\\d{4})', 'i').exec(s);
  if (m) return validDate(Number(m[3]), monthNumber(m[1]), Number(m[2]));
  m = new RegExp('(\\d{1,2})(?:st|nd|rd|th)?\\s+' + monthWord + ',?\\s+(\\d{4})', 'i').exec(s);
  if (m) return validDate(Number(m[3]), monthNumber(m[2]), Number(m[1]));
  m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s);
  if (m) return validDate(Number(m[3]), Number(m[1]), Number(m[2]));
  return '';
}

function nextText(row, from, span) {
  for (let c = from; c < Math.min(row.length, from + span); c += 1) {
    const s = cellStr(row[c]);
    if (s) return s;
  }
  return '';
}

function isAnyCalendarSection(key) {
  return key.startsWith('GOALSFOR')
    || key.startsWith('TODOSOF')
    || key.startsWith('TODOOF')
    || key.startsWith('AFFIRMATION')
    || key.startsWith('THEMEOF');
}

function isWeekdayHeaderRow(row) {
  let count = 0;
  for (const cell of row || []) {
    if (WEEKDAY_KEYS.includes(labelKey(cell))) count += 1;
  }
  return count >= 3;
}

function weekdayStarts(row) {
  const out = [];
  (row || []).forEach((cell, c) => {
    const k = labelKey(cell);
    const idx = WEEKDAY_KEYS.indexOf(k);
    if (idx >= 0 && !out.some((x) => x.c === c)) out.push({ c, weekday: idx });
  });
  return out;
}

function commonGap(starts, fallback) {
  if (starts.length < 2) return fallback;
  const counts = {};
  for (let i = 1; i < starts.length; i += 1) {
    const gap = starts[i] - starts[i - 1];
    if (gap > 0 && gap < 20) counts[gap] = (counts[gap] || 0) + 1;
  }
  let best = fallback;
  let bestCount = 0;
  for (const [gap, n] of Object.entries(counts)) {
    if (n > bestCount || (n === bestCount && Number(gap) < Number(best))) {
      best = Number(gap);
      bestCount = n;
    }
  }
  return best;
}

function sectionTexts(rows, header, allHeaders) {
  const out = [];
  if (!header) return out;
  const headerRows = new Set(allHeaders.filter(Boolean).map((h) => h.r));
  for (let r = header.r + 1; r < rows.length && r <= header.r + 40; r += 1) {
    if (headerRows.has(r)) break;
    const row = rows[r] || [];
    const rowKeys = row.map((cell) => labelKey(cell)).filter(Boolean);
    if (rowKeys.some((k) => isAnyCalendarSection(k) || k.startsWith('SELECTMONTH') || k.startsWith('ENTERYEAR') || k.startsWith('STARTDAY'))) break;
    const seen = new Set();
    let done = false;
    for (let c = header.c; c < Math.min(row.length, header.c + 4); c += 1) {
      const cell = row[c];
      const b = boolValue(cell);
      if (b !== null) { if (b) done = true; continue; }
      const s = cellStr(cell);
      if (!s) continue;
      const key = labelKey(s);
      if (key && (isAnyCalendarSection(key) || key.startsWith('WEEK') && key.endsWith('PROGRESS'))) continue;
      if (parseDateValue(s) || WEEKDAY_KEYS.includes(key)) continue;
      const lower = s.toLowerCase();
      if (seen.has(lower)) continue;
      seen.add(lower);
      out.push({ text: s.slice(0, 200), done });
    }
  }
  return out;
}

function findSectionHeader(rows, match) {
  for (let r = 0; r < rows.length; r += 1) {
    const row = rows[r] || [];
    for (let c = 0; c < row.length; c += 1) {
      const key = labelKey(row[c]);
      if (key && match(key)) return { r, c };
    }
  }
  return null;
}

export function parseDigitalCalendar(sheet) {
  const rows = Array.isArray(sheet && sheet.rows) ? sheet.rows : [];
  let month = 0;
  let year = 0;
  let startDay = '';

  for (const row of rows) {
    for (let c = 0; c < (row || []).length; c += 1) {
      const key = labelKey(row[c]);
      if (!key) continue;
      if (key.startsWith('SELECTMONTH')) {
        const m = monthNumber(nextText(row, c + 1, 4));
        if (m) month = m;
      } else if (key.startsWith('ENTERYEAR')) {
        const v = nextText(row, c + 1, 4);
        const ym = /\b(19|20)\d{2}\b/.exec(v);
        if (ym) year = Number(ym[0]);
      } else if (key.startsWith('STARTDAY')) {
        startDay = nextText(row, c + 1, 3);
      }
    }
  }

  const goalsHeader = findSectionHeader(rows, (k) => k.startsWith('GOALSFOR'));
  const todosHeader = findSectionHeader(rows, (k) => k.startsWith('TODOSOF') || k.startsWith('TODOOF'));
  const affirmationHeader = findSectionHeader(rows, (k) => k.startsWith('AFFIRMATION'));
  const themeHeader = findSectionHeader(rows, (k) => k.startsWith('THEMEOF'));
  const allHeaders = [goalsHeader, todosHeader, affirmationHeader, themeHeader];

  const goals = sectionTexts(rows, goalsHeader, allHeaders).map((g) => g.text);
  const todos = sectionTexts(rows, todosHeader, allHeaders).map((t) => ({ text: t.text, done: t.done }));
  const affirmationItems = sectionTexts(rows, affirmationHeader, allHeaders);
  const themeItems = sectionTexts(rows, themeHeader, allHeaders);
  const affirmation = affirmationItems.map((a) => a.text).join('\n');
  const theme = themeItems.map((t) => t.text).join('\n');

  const tasks = [];
  let gridRow = -1;
  let starts = [];
  for (let r = 0; r < rows.length; r += 1) {
    if (isWeekdayHeaderRow(rows[r])) {
      const found = weekdayStarts(rows[r]);
      if (found.length >= 3) { gridRow = r; starts = found; break; }
    }
  }
  if (gridRow >= 0) {
    const cols = starts.map((s) => s.c);
    const gap = commonGap(cols, 3);
    const bounds = cols.map((c, i) => (i + 1 < cols.length ? cols[i + 1] : c + gap));
    const active = cols.map(() => '');
    const seen = new Set();
    for (let r = gridRow + 1; r < rows.length; r += 1) {
      const row = rows[r] || [];
      const dates = [];
      for (let i = 0; i < cols.length; i += 1) {
        for (let c = cols[i]; c < Math.min(bounds[i], row.length); c += 1) {
          const iso = parseDateValue(row[c]);
          if (iso) { dates.push({ i, iso }); break; }
        }
      }
      if (dates.length >= 2) {
        for (const { i, iso } of dates) active[i] = iso;
        continue;
      }
      for (let i = 0; i < cols.length; i += 1) {
        if (!active[i]) continue;
        let done = false;
        const texts = [];
        for (let c = cols[i]; c < Math.min(bounds[i], row.length); c += 1) {
          const cell = row[c];
          const b = boolValue(cell);
          if (b !== null) { if (b) done = true; continue; }
          const s = cellStr(cell);
          if (!s) continue;
          const key = labelKey(s);
          if (key && (isAnyCalendarSection(key) || WEEKDAY_KEYS.includes(key))) continue;
          if (parseDateValue(s)) continue;
          if (s.toLowerCase() === 'true' || s.toLowerCase() === 'false') continue;
          texts.push(s);
        }
        const uniq = Array.from(new Set(texts.map((t) => t.toLowerCase())));
        for (const lower of uniq) {
          const title = texts.find((t) => t.toLowerCase() === lower).slice(0, 200);
          const dedupe = `${active[i]}|${lower}`;
          if (seen.has(dedupe)) continue;
          seen.add(dedupe);
          tasks.push({ title, due: active[i], done });
        }
      }
    }
  }

  if (!month || !year) {
    const firstDate = tasks[0] && tasks[0].due ? tasks[0].due : '';
    let fallback = firstDate;
    if (!fallback) {
      for (const row of rows) {
        for (const cell of row || []) {
          const iso = parseDateValue(cell);
          if (iso) { fallback = iso; break; }
        }
        if (fallback) break;
      }
    }
    if (fallback) {
      if (!year) year = Number(fallback.slice(0, 4));
      if (!month) month = Number(fallback.slice(5, 7));
    }
  }

  return {
    kind: 'digital-calendar',
    month,
    year,
    startDay,
    goals,
    todos,
    affirmation,
    theme,
    tasks,
  };
}

const TRACK_SECTION_KEYS = new Set(TRACK_SECTIONS.map((s) => s.key));

function sectionKeyMatch(key) {
  return TRACK_SECTIONS.find((s) => key === s.key) || null;
}

export function parseTaskTracker(sheet) {
  const rows = Array.isArray(sheet && sheet.rows) ? sheet.rows : [];
  const items = [];
  const seen = new Set();
  const addItem = (item) => {
    const text = String(item.text || '').trim().slice(0, 200);
    if (!text) return;
    const key = `${item.freq}|${item.day || ''}|${text.toLowerCase()}`;
    if (seen.has(key)) return;
    seen.add(key);
    items.push({ text, freq: item.freq, day: item.day || '', done: Boolean(item.done), ticks: item.ticks || [] });
  };

  let headerRow = -1;
  let dayStarts = [];
  for (let r = 0; r < rows.length; r += 1) {
    const found = weekdayStarts(rows[r]);
    if (found.length >= 5) { headerRow = r; dayStarts = found; break; }
  }

  const sectionHeaders = [];
  for (let r = 0; r < rows.length; r += 1) {
    const row = rows[r] || [];
    for (let c = 0; c < row.length; c += 1) {
      const key = labelKey(row[c]);
      if (!key) continue;
      const match = sectionKeyMatch(key);
      if (match && labelKey(row[c]) === match.key) sectionHeaders.push({ r, c, ...match });
    }
  }
  const firstSectionRow = sectionHeaders.length ? Math.min(...sectionHeaders.map((h) => h.r)) : rows.length;
  const allSectionRows = new Set(sectionHeaders.map((h) => h.r));

  // Top grid: each weekday column holds task slots with a check box.
  if (headerRow >= 0) {
    const cols = dayStarts.map((d) => d.c);
    const gap = commonGap(cols, 8);
    const bounds = cols.map((c, i) => (i + 1 < cols.length ? cols[i + 1] : Math.min(c + gap, Math.max(...rows.map((r) => (r || []).length), c + gap))));
    for (let r = headerRow + 1; r < firstSectionRow; r += 1) {
      const row = rows[r] || [];
      for (let i = 0; i < cols.length; i += 1) {
        let done = false;
        const texts = [];
        for (let c = cols[i]; c < Math.min(bounds[i], row.length); c += 1) {
          const cell = row[c];
          const b = boolValue(cell);
          if (b !== null) { if (b) done = true; continue; }
          const s = cellStr(cell);
          if (!s || parseDateValue(s)) continue;
          const k = labelKey(s);
          if (WEEKDAY_KEYS.includes(k) || TRACK_SECTION_KEYS.has(k)) continue;
          texts.push(s);
        }
        for (const lower of Array.from(new Set(texts.map((t) => t.toLowerCase())))) {
          addItem({
            text: texts.find((t) => t.toLowerCase() === lower),
            freq: 'Weekly',
            day: WEEKDAY_NAMES[dayStarts[i].weekday],
            done,
            ticks: [],
          });
        }
      }
    }
  }

  // Section rows: Daily, Biweekly, Monthly, Quarterly, Semi-annual, Annual.
  const byRow = new Map();
  for (const h of sectionHeaders) {
    if (!byRow.has(h.r)) byRow.set(h.r, []);
    const list = byRow.get(h.r);
    if (!list.some((x) => x.key === h.key)) list.push(h);
  }
  for (const [hr, blocks] of byRow.entries()) {
    blocks.sort((a, b) => a.c - b.c);
    const width = Math.max(...rows.map((r) => (r || []).length), 0);
    const ranges = blocks.map((b, i) => ({
      ...b,
      start: b.c,
      end: i + 1 < blocks.length ? blocks[i + 1].c : width,
    }));
    for (let r = hr + 1; r < rows.length; r += 1) {
      if (allSectionRows.has(r) && r !== hr) break;
      const row = rows[r] || [];
      const header = rows[hr] || [];
      for (const block of ranges) {
        const texts = [];
        const ticks = [];
        for (let c = block.start; c < Math.min(block.end, row.length); c += 1) {
          const cell = row[c];
          const b = boolValue(cell);
          if (b !== null) {
            if (b) {
              const label = cellStr(header[c]);
              const key = labelKey(label);
              if (label && key !== block.key && !TRACK_SECTION_KEYS.has(key)) ticks.push(label);
            }
            continue;
          }
          const s = cellStr(cell);
          if (!s || parseDateValue(s)) continue;
          const k = labelKey(s);
          if (TRACK_SECTION_KEYS.has(k)) continue;
          texts.push(s);
        }
        for (const lower of Array.from(new Set(texts.map((t) => t.toLowerCase())))) {
          addItem({
            text: texts.find((t) => t.toLowerCase() === lower),
            freq: block.freq,
            day: '',
            done: false,
            ticks,
          });
        }
      }
    }
  }

  return { kind: 'task-tracker', items };
}

function detectKind(sheet, fileName = '') {
  const rows = Array.isArray(sheet && sheet.rows) ? sheet.rows : [];
  const keys = [];
  for (let r = 0; r < Math.min(rows.length, 40); r += 1) {
    for (const cell of rows[r] || []) {
      const key = labelKey(cell);
      if (key) keys.push(key);
    }
  }
  const hasWeekdays = rows.some((row) => weekdayStarts(row).length >= 3);
  if (keys.some((k) => k === 'MONTHLYCALENDAR' || k.startsWith('SELECTMONTH')) || (hasWeekdays && keys.some((k) => k.startsWith('GOALSFOR')))) return 'digital-calendar';
  if (keys.some((k) => k === 'TASKTRACKER') || (hasWeekdays && keys.includes('DAILY') && keys.includes('BIWEEKLY'))) return 'task-tracker';
  const name = String(fileName || '').toLowerCase();
  if (hasWeekdays && /calendar/.test(name) && rows.some((row) => row.some((cell) => parseDateValue(cell)))) return 'digital-calendar';
  if (hasWeekdays && /task\s*track/.test(name)) return 'task-tracker';
  return 'generic';
}

function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sheetTableHtml(rows) {
  const list = Array.isArray(rows) ? rows : [];
  const rmax = Math.min(list.length, 120);
  let cmax = 0;
  for (let r = 0; r < rmax; r += 1) cmax = Math.max(cmax, (list[r] || []).length);
  cmax = Math.min(cmax, 24);
  if (!rmax || !cmax) return '<p>The sheet is empty.</p>';
  const lines = [];
  for (let r = 0; r < rmax; r += 1) {
    const row = list[r] || [];
    const cells = [];
    for (let c = 0; c < cmax; c += 1) {
      const cell = row[c];
      const text = typeof cell === 'boolean' ? (cell ? '☑' : '☐') : cellStr(cell);
      cells.push(`<td>${escapeHtml(text)}</td>`);
    }
    if (cells.some((td) => td !== '<td></td>')) lines.push(`<tr>${cells.join('')}</tr>`);
  }
  return `<table class="obj-sheet-table"><tbody>${lines.join('')}</tbody></table>`;
}

function baseName(fileName) {
  const name = String(fileName || 'Spreadsheet').split(/[\\/]/).pop();
  return name.replace(/\.(xlsx|xlsm)$/i, '') || 'Spreadsheet';
}

function makeTask(fields, now) {
  return {
    id: uid('t'),
    title: fields.title,
    subject: '',
    priority: 'medium',
    due: fields.due || '',
    start: '',
    time: '',
    type: 'other',
    cat: '',
    notes: fields.notes || '',
    done: Boolean(fields.done),
    doneAt: fields.done ? now : null,
    createdAt: now,
    stage: fields.done ? 'done' : 'todo',
  };
}

// Import one workbook into planner state. Returns a summary for the UI.
export function importSpreadsheet(state, sheets, fileName = 'spreadsheet.xlsx', todayKey = dateKey()) {
  const list = Array.isArray(sheets) ? sheets : [];
  if (!list.length) throw new Error('No worksheet was found in this file.');
  let target = null;
  let kind = 'generic';
  for (const sheet of list) {
    const k = detectKind(sheet, fileName);
    if (k !== 'generic') { target = sheet; kind = k; break; }
  }
  if (!target) {
    target = list[0];
    kind = 'generic';
  }
  const now = new Date().toISOString();

  if (kind === 'digital-calendar') {
    const parsed = parseDigitalCalendar(target);
    const today = /^\d{4}-\d{2}-\d{2}$/.test(String(todayKey)) ? todayKey : dateKey();
    const useMonth = parsed.month && parsed.year ? parsed.month : Number(today.slice(5, 7));
    const useYear = parsed.year || Number(today.slice(0, 4));
    const monthKey = `${useYear}-${pad2(useMonth)}`;
    const monthLabel = `${MONTH_NAMES[useMonth - 1]} ${useYear}`;

    const pages = normalizePlannerPages(state.plannerPages);
    if (!pages.months[monthKey]) pages.months[monthKey] = { todos: [], notes: '' };
    const month = pages.months[monthKey];
    const todoKeys = new Set(month.todos.map((t) => String(t.text || '').trim().toLowerCase()));
    const todoList = [];
    for (const todo of parsed.todos) {
      const key = todo.text.trim().toLowerCase();
      if (!key || todoKeys.has(key)) continue;
      todoKeys.add(key);
      month.todos.push({ id: uid('mt'), text: todo.text.slice(0, 160), done: Boolean(todo.done) });
      todoList.push(todo.text.slice(0, 160));
    }

    const noteParts = [];
    if (parsed.theme) noteParts.push(`Theme: ${parsed.theme}`);
    if (parsed.affirmation) noteParts.push(`Affirmation: ${parsed.affirmation}`);
    if (parsed.goals.length) noteParts.push(`Goals for the month:\n${parsed.goals.map((g) => `- ${g}`).join('\n')}`);
    const block = noteParts.join('\n\n');
    let notesAdded = 0;
    if (block && !month.notes.includes(block)) {
      month.notes = month.notes ? `${month.notes.trimEnd()}\n\n${block}` : block;
      notesAdded = 1;
    }
    state.plannerPages = pages;

    const taskKeys = new Set((state.tasks || []).map((t) => `${String(t.title || '').trim().toLowerCase()}|${t.due || ''}`));
    if (!Array.isArray(state.tasks)) state.tasks = [];
    const taskList = [];
    for (const item of parsed.tasks) {
      const key = `${item.title.trim().toLowerCase()}|${item.due}`;
      if (!item.title || !item.due || taskKeys.has(key)) continue;
      taskKeys.add(key);
      state.tasks.push(makeTask({
        title: item.title.slice(0, 200),
        due: item.due,
        done: item.done,
        notes: 'Imported from Digital Calendar',
      }, now));
      taskList.push(`${item.title.slice(0, 60)} · ${item.due}`);
    }

    return {
      kind: 'digital-calendar',
      kindLabel: 'Digital Calendar',
      fileName,
      sheetName: target.name || '',
      monthKey,
      monthLabel,
      goals: parsed.goals.length,
      goalsList: parsed.goals.slice(0, 8),
      todos: todoList.length,
      todoList: todoList.slice(0, 8),
      tasks: taskList.length,
      taskList: taskList.slice(0, 8),
      notes: notesAdded,
      theme: parsed.theme,
      affirmation: parsed.affirmation,
    };
  }

  if (kind === 'task-tracker') {
    const parsed = parseTaskTracker(target);
    if (!Array.isArray(state.tasks)) state.tasks = [];
    const existing = new Set((state.tasks || []).map((t) => `${String(t.title || '').trim().toLowerCase()}|${String(t.notes || '').toLowerCase()}`));
    const taskList = [];
    for (const item of parsed.items) {
      const noteParts = ['Imported from Task Tracker', item.freq];
      if (item.day) noteParts.push(item.day);
      if (item.ticks.length) noteParts.push(`Ticked: ${item.ticks.join(', ')}`);
      const notes = noteParts.join(' · ');
      const key = `${item.text.trim().toLowerCase()}|${notes.toLowerCase()}`;
      if (existing.has(key)) continue;
      existing.add(key);
      state.tasks.push(makeTask({ title: item.text, due: '', done: false, notes }, now));
      taskList.push(`${item.text.slice(0, 60)} · ${item.freq}${item.day ? ` · ${item.day}` : ''}`);
    }
    return {
      kind: 'task-tracker',
      kindLabel: 'Task Tracker',
      fileName,
      sheetName: target.name || '',
      items: parsed.items.length,
      tasks: taskList.length,
      taskList: taskList.slice(0, 8),
    };
  }

  const title = `Imported spreadsheet: ${baseName(fileName)}`;
  let body = '';
  for (const sheet of list) {
    body += `<h2>${escapeHtml(sheet.name || 'Sheet')}</h2>${sheetTableHtml(sheet.rows)}`;
  }
  const note = {
    id: uid('n'),
    title,
    subject: '',
    pin: false,
    tags: ['spreadsheet'],
    createdAt: now,
    updatedAt: now,
    body,
  };
  if (!Array.isArray(state.notes)) state.notes = [];
  state.notes.push(note);
  return {
    kind: 'generic',
    kindLabel: 'Spreadsheet',
    fileName,
    sheetName: target.name || '',
    sheets: list.length,
    notes: 1,
    noteTitle: title,
  };
}
