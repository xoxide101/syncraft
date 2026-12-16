// Temporary layout diagnostics: live viewport, section and tile measurements.
// Hover any dashboard tile or section to see its live box. The panel collects
// the same values in a copyable list so two browsers can be compared.
// Nothing here writes to localStorage or changes planner state.

import { widgetDef } from './dashboard.js';
import { icon } from './icons.js';
import { esc } from './logic.js';

const SECTION_DEFS = [
  { key: 'sidebar', label: 'Sidebar', selector: '#sidebar' },
  { key: 'topbar', label: 'Top bar', selector: '#topbar' },
  { key: 'main', label: 'Main scroll area', selector: '#main' },
  { key: 'view', label: 'View content', selector: '#view' },
  { key: 'dashHead', label: 'Dashboard header', selector: '.dash-head' },
  { key: 'pageHead', label: 'Greeting block', selector: '.dash-head .page-head' },
  { key: 'quickActions', label: 'Quick actions', selector: '.dash-quick-actions' },
  { key: 'stats', label: 'Stats strip', selector: '.dash-stats-scroll' },
  { key: 'viewport', label: 'Dashboard pager', selector: '.dash-viewport' },
  { key: 'grid', label: 'Active tile grid', selector: '.dash-page .dash-pane.on .dash-grid' },
];
const SECTION_SELECTOR = SECTION_DEFS.map((s) => s.selector).join(', ');

const PART_LABELS = {
  'card-head': 'Header',
  'idea-capture': 'Capture',
  'idea-inbox-tabs': 'Tabs',
  'idea-list': 'Thought list',
  'quick-add': 'Add row',
  'timer-compact': 'Timer body',
  'capture-grid': 'Capture buttons',
  'calc-mini': 'Calculator body',
  'lib-metrics': 'Metrics',
  'lib-ladder': 'Ladder',
  'lib-body': 'Library body',
  'dash-email-sub': 'Source line',
  'email-list': 'Emails',
  'dash-clock-body': 'Clock body',
  'dash-weather-sub': 'Weather line',
  'w-now': 'Now block',
  'w-strip': 'Day strip',
  'mini-cal-modes-row': 'View switch',
  'dash-scroll plan-list': 'Plan list',
  'plan-list': 'Plan list',
  'due-list': 'Due list',
  'todo-list': 'To-do list',
  'loose-list': 'Loose list',
  'checklist-list': 'Checklist list',
  'cards-scroll': 'Cards body',
  'pulse-scroll': 'Pulse body',
  'dash-cal-topline': 'Calendar head',
  'dash-cal-weekdays': 'Weekdays',
  'dash-cal-grid mini': 'Mini grid',
  'dash-cal-grid month': 'Month grid',
  'dash-cal-mineday': 'Day list',
  'dash-cal-daylist': 'Day list',
  'hint': 'Note',
};
const GENERIC_CLASSES = new Set(['card', 'dash-scroll', 'hint', 'tile-corner-tools', 'dash-auto-moving', 'mini', 'month', 'regular', 'wide', 'compact', 'on']);

const fmtInt = (n) => Math.round(Number(n) || 0).toLocaleString('en-US');
const fmtPct = (n, digits = 2) => `${Number(Number(n) || 0).toFixed(digits)}%`;
const fmtDpi = (n) => String(Math.round((Number(n) || 0) * 100) / 100);

export function roundTo(n, digits = 1) {
  const p = 10 ** digits;
  return Math.round((Number(n) || 0) * p) / p;
}

export function effectiveDpi(dpr) {
  return roundTo(96 * (Number(dpr) || 1), 2);
}

// Measure one box in CSS pixels and device pixels.
export function measureBox(rect, dpr = 1, viewportArea = 0) {
  const r = rect || {};
  const w = Math.max(0, Number(r.width) || 0);
  const h = Math.max(0, Number(r.height) || 0);
  const ratio = Number(dpr) > 0 ? Number(dpr) : 1;
  const width = Math.round(w);
  const height = Math.round(h);
  const deviceWidth = Math.round(w * ratio);
  const deviceHeight = Math.round(h * ratio);
  const area = width * height;
  const deviceArea = deviceWidth * deviceHeight;
  return {
    width,
    height,
    area,
    deviceWidth,
    deviceHeight,
    deviceArea,
    sharePct: viewportArea > 0 ? roundTo((area / viewportArea) * 100, 2) : 0,
  };
}

// Build page, screen and DPI values from raw browser readings.
export function resolutionMetrics(src = {}) {
  const dpr = Number(src.dpr) > 0 ? Number(src.dpr) : 1;
  const num = (v, fallback = 0) => (Number.isFinite(Number(v)) ? Number(v) : fallback);
  const innerW = Math.max(0, num(src.innerWidth));
  const innerH = Math.max(0, num(src.innerHeight));
  const visW = Math.max(0, num(src.visualWidth, innerW));
  const visH = Math.max(0, num(src.visualHeight, innerH));
  const docW = Math.max(0, num(src.scrollWidth, innerW));
  const docH = Math.max(0, num(src.scrollHeight, innerH));
  const screenW = Math.max(0, num(src.screenWidth));
  const screenH = Math.max(0, num(src.screenHeight));
  const box = (w, h) => {
    const width = Math.round(w);
    const height = Math.round(h);
    const deviceWidth = Math.round(w * dpr);
    const deviceHeight = Math.round(h * dpr);
    return {
      width,
      height,
      area: width * height,
      deviceWidth,
      deviceHeight,
      deviceArea: deviceWidth * deviceHeight,
    };
  };
  return {
    dpr: roundTo(dpr, 2),
    cssDpi: 96,
    effectiveDpi: effectiveDpi(dpr),
    viewport: box(innerW, innerH),
    visual: { ...box(visW, visH), scale: roundTo(num(src.visualScale, 1), 2) },
    document: box(docW, docH),
    screen: {
      width: Math.round(screenW),
      height: Math.round(screenH),
      deviceWidth: Math.round(screenW * dpr),
      deviceHeight: Math.round(screenH * dpr),
      availWidth: Math.round(num(src.availWidth, screenW)),
      availHeight: Math.round(num(src.availHeight, screenH)),
      outerWidth: Math.round(num(src.outerWidth, innerW)),
      outerHeight: Math.round(num(src.outerHeight, innerH)),
    },
  };
}

export function summarizeBoxes(boxes, viewportArea = 0) {
  const list = Array.isArray(boxes) ? boxes : [];
  const count = list.length;
  if (!count) {
    return {
      count: 0, avgWidth: 0, avgHeight: 0, avgArea: 0, avgDeviceWidth: 0, avgDeviceHeight: 0,
      avgDeviceArea: 0, avgSharePct: 0, totalArea: 0, totalDeviceArea: 0,
    };
  }
  const sum = (key) => list.reduce((n, b) => n + (Number(b && b[key]) || 0), 0);
  const totalArea = sum('area');
  const avgArea = Math.round(totalArea / count);
  return {
    count,
    avgWidth: Math.round(sum('width') / count),
    avgHeight: Math.round(sum('height') / count),
    avgArea,
    avgDeviceWidth: Math.round(sum('deviceWidth') / count),
    avgDeviceHeight: Math.round(sum('deviceHeight') / count),
    avgDeviceArea: Math.round(sum('deviceArea') / count),
    avgSharePct: viewportArea > 0 ? roundTo((avgArea / viewportArea) * 100, 2) : roundTo(sum('sharePct') / count, 2),
    totalArea,
    totalDeviceArea: sum('deviceArea'),
  };
}

function scrollInfo(el) {
  if (!el) return null;
  const cw = Number(el.clientWidth) || 0;
  const ch = Number(el.clientHeight) || 0;
  const sw = Number(el.scrollWidth) || 0;
  const sh = Number(el.scrollHeight) || 0;
  const cs = window.getComputedStyle ? window.getComputedStyle(el) : null;
  const scrollY = !cs || /(auto|scroll|overlay)/.test(cs.overflowY);
  const scrollX = !cs || /(auto|scroll|overlay)/.test(cs.overflowX);
  return {
    clientWidth: Math.round(cw),
    clientHeight: Math.round(ch),
    scrollWidth: Math.round(sw),
    scrollHeight: Math.round(sh),
    hiddenWidth: scrollX ? Math.max(0, Math.round(sw - cw)) : 0,
    hiddenHeight: scrollY ? Math.max(0, Math.round(sh - ch)) : 0,
  };
}

function isShown(el) {
  if (!el || typeof el.getBoundingClientRect !== 'function') return false;
  const r = el.getBoundingClientRect();
  if (r.width < 1 || r.height < 1) return false;
  const cs = window.getComputedStyle ? window.getComputedStyle(el) : null;
  if (cs && (cs.display === 'none' || cs.visibility === 'hidden')) return false;
  return r.right > 0 && r.bottom > 0 && r.left < window.innerWidth && r.top < window.innerHeight;
}

function blockLabel(el) {
  if (!el) return 'Block';
  const classes = [...(el.classList || [])];
  for (const cls of classes) {
    if (!GENERIC_CLASSES.has(cls) && PART_LABELS[cls]) return PART_LABELS[cls];
  }
  const joined = classes.join(' ');
  for (const [key, label] of Object.entries(PART_LABELS)) {
    if (key.includes(' ') && joined.includes(key)) return label;
  }
  if (classes.includes('dash-scroll')) return 'Panel';
  if (classes.includes('hint')) return 'Note';
  const first = classes.find((c) => c && !GENERIC_CLASSES.has(c) && !/^w-\d+$/.test(c) && !/^style-/.test(c) && !/^font-/.test(c));
  if (!first) return el.tagName ? el.tagName.toUpperCase() : 'Block';
  return first.replace(/[-_]+/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function browserReadings() {
  const vv = window.visualViewport;
  return {
    dpr: window.devicePixelRatio || 1,
    innerWidth: window.innerWidth,
    innerHeight: window.innerHeight,
    visualWidth: vv ? vv.width : window.innerWidth,
    visualHeight: vv ? vv.height : window.innerHeight,
    visualScale: vv ? vv.scale : 1,
    scrollWidth: document.documentElement.scrollWidth,
    scrollHeight: document.documentElement.scrollHeight,
    screenWidth: window.screen ? window.screen.width : window.innerWidth,
    screenHeight: window.screen ? window.screen.height : window.innerHeight,
    availWidth: window.screen ? window.screen.availWidth : window.innerWidth,
    availHeight: window.screen ? window.screen.availHeight : window.innerHeight,
    outerWidth: window.outerWidth || window.innerWidth,
    outerHeight: window.outerHeight || window.innerHeight,
  };
}

export function collectDiagnostics() {
  const raw = browserReadings();
  const resolution = resolutionMetrics(raw);
  const dpr = raw.dpr;
  const viewportArea = resolution.viewport.area;

  // Sections visible in the page right now.
  const sections = [];
  for (const def of SECTION_DEFS) {
    const el = document.querySelector(def.selector);
    if (!isShown(el)) continue;
    const r = el.getBoundingClientRect();
    const box = measureBox(r, dpr, viewportArea);
    const sc = scrollInfo(el);
    const entry = {
      key: def.key,
      label: def.label,
      selector: def.selector,
      x: Math.round(r.left),
      y: Math.round(r.top),
      ...box,
    };
    if (sc && (sc.hiddenHeight > 0 || sc.hiddenWidth > 0)) {
      entry.scrollVisibleWidth = sc.clientWidth;
      entry.scrollVisibleHeight = sc.clientHeight;
      entry.scrollContentWidth = sc.scrollWidth;
      entry.scrollContentHeight = sc.scrollHeight;
      entry.hiddenHeight = sc.hiddenHeight;
      entry.hiddenWidth = sc.hiddenWidth;
    }
    sections.push(entry);
  }

  // Tiles on every dashboard screen, active or not.
  const tiles = [];
  const panes = [...document.querySelectorAll('.dash-page .dash-pane')];
  for (const pane of panes) {
    const paneIndex = Number(pane.dataset.pane);
    const screen = Number.isFinite(paneIndex) ? paneIndex + 1 : 1;
    const active = pane.classList.contains('on');
    const grid = pane.querySelector('.dash-grid');
    const gridRect = grid ? grid.getBoundingClientRect() : pane.getBoundingClientRect();
    const widgets = [...pane.querySelectorAll('.dash-widget')];
    for (const widget of widgets) {
      const card = widget.querySelector('.card');
      if (!card) continue;
      const r = card.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) continue;
      const id = widget.dataset.widget || '';
      const title = (widget.querySelector('.tile-title-text')?.textContent || '').trim()
        || (widgetDef(id) && widgetDef(id).title) || id;
      const box = measureBox(r, dpr, viewportArea);
      const header = card.querySelector('.card-head');
      const parts = [...card.children]
        .filter((el) => el && !el.classList.contains('tile-corner-tools'))
        .map((el) => {
          const br = el.getBoundingClientRect();
          if (br.width < 1 || br.height < 1) return null;
          return { label: blockLabel(el), className: String(el.className || ''), height: Math.round(br.height), width: Math.round(br.width) };
        })
        .filter(Boolean);
      const scrollPanes = [];
      for (const el of card.querySelectorAll('*')) {
        const cs = window.getComputedStyle(el);
        if (cs.overflowY !== 'auto' && cs.overflowY !== 'scroll') continue;
        const hidden = el.scrollHeight - el.clientHeight;
        if (hidden > 1) {
          scrollPanes.push({ label: blockLabel(el), clientHeight: Math.round(el.clientHeight), scrollHeight: Math.round(el.scrollHeight), hiddenHeight: Math.round(hidden) });
        }
      }
      tiles.push({
        screen,
        active,
        id,
        title,
        span: Number(widget.dataset.w) || 0,
        density: widget.dataset.density || '',
        x: Math.round(r.left - gridRect.left),
        y: Math.round(r.top - gridRect.top),
        ...box,
        headerHeight: header ? Math.round(header.getBoundingClientRect().height) : 0,
        parts,
        hiddenScroll: scrollPanes.reduce((n, p) => n + p.hiddenHeight, 0),
        scrollPanes,
      });
    }
  }

  const mainEl = document.querySelector('#main');
  const activePane = document.querySelector('.dash-page .dash-pane.on');
  const averages = {
    tiles: summarizeBoxes(tiles, viewportArea),
    sections: summarizeBoxes(sections, viewportArea),
  };
  return {
    version: 1,
    capturedAt: new Date().toISOString(),
    environment: {
      url: location.href,
      userAgent: navigator.userAgent || '',
      platform: navigator.platform || '',
      language: navigator.language || '',
      timezone: (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (err) { return ''; } })(),
      colorDepth: window.screen ? window.screen.colorDepth : 0,
    },
    resolution,
    scroll: {
      main: scrollInfo(mainEl),
      activeScreen: scrollInfo(activePane),
    },
    sections,
    tiles,
    averages,
    page: {
      viewportArea,
      tileAreaCss: averages.tiles.totalArea,
      tileAreaDevice: averages.tiles.totalDeviceArea,
      tileShareOfViewportPct: viewportArea > 0 ? roundTo((averages.tiles.totalArea / viewportArea) * 100, 2) : 0,
    },
  };
}

export function formatDiagnosticsText(report) {
  const r = report || {};
  const res = r.resolution || {};
  const env = r.environment || {};
  const lines = [];
  lines.push('Dayplanner layout diagnostics');
  lines.push(`Captured: ${r.capturedAt || ''}`);
  if (env.url) lines.push(`URL: ${env.url}`);
  if (env.userAgent) lines.push(`Browser: ${env.userAgent}`);
  if (env.platform) lines.push(`Platform: ${env.platform}${env.language ? ` · ${env.language}` : ''}`);
  lines.push('');
  lines.push('VIEWPORT & DPI');
  if (res.viewport) {
    lines.push(`Viewport CSS: ${res.viewport.width} × ${res.viewport.height} px · ${fmtInt(res.viewport.area)} px²`);
    lines.push(`Viewport device: ${res.viewport.deviceWidth} × ${res.viewport.deviceHeight} px · ${fmtInt(res.viewport.deviceArea)} px²`);
  }
  if (res.visual) {
    const same = res.viewport && res.visual.width === res.viewport.width && res.visual.height === res.viewport.height;
    lines.push(`Visual viewport: ${res.visual.width} × ${res.visual.height} px · scale ${fmtDpi(res.visual.scale)}${same ? '' : ' (differs from layout viewport)'}`);
  }
  lines.push(`DPR: ${fmtDpi(res.dpr)} · Effective DPI: ${fmtDpi(res.effectiveDpi)} (96 CSS DPI × DPR ${fmtDpi(res.dpr)})`);
  if (res.screen) {
    lines.push(`Screen CSS: ${res.screen.width} × ${res.screen.height} px · available ${res.screen.availWidth} × ${res.screen.availHeight} px`);
    lines.push(`Screen device: ${res.screen.deviceWidth} × ${res.screen.deviceHeight} px · window outer ${res.screen.outerWidth} × ${res.screen.outerHeight} px`);
  }
  if (res.document) lines.push(`Document scroll: ${res.document.width} × ${res.document.height} px`);
  if (r.scroll && r.scroll.main) {
    const m = r.scroll.main;
    lines.push(`Main scroll area: visible ${m.clientWidth} × ${m.clientHeight} px · content ${m.scrollWidth} × ${m.scrollHeight} px${m.hiddenHeight ? ` · ${m.hiddenHeight} px below` : ''}`);
  }
  if (r.scroll && r.scroll.activeScreen) {
    const a = r.scroll.activeScreen;
    lines.push(`Active screen: visible ${a.clientWidth} × ${a.clientHeight} px · content ${a.scrollWidth} × ${a.scrollHeight} px${a.hiddenHeight ? ` · ${a.hiddenHeight} px below` : ''}`);
  }
  lines.push('');
  lines.push(`SECTIONS (${(r.sections || []).length})`);
  for (const s of r.sections || []) {
    const sc = s.hiddenHeight ? ` · scrolls ${s.hiddenHeight} px below (content ${s.scrollContentWidth} × ${s.scrollContentHeight})` : '';
    lines.push(`- ${s.label}: CSS ${s.width} × ${s.height} px · device ${s.deviceWidth} × ${s.deviceHeight} px · ${fmtInt(s.area)} px² CSS · ${fmtInt(s.deviceArea)} px² device · ${fmtPct(s.sharePct)} of viewport · at ${s.x}, ${s.y}${sc}`);
  }
  lines.push('');
  lines.push(`TILES (${(r.tiles || []).length})`);
  const screens = [...new Set((r.tiles || []).map((t) => t.screen))].sort((a, b) => a - b);
  for (const screen of screens) {
    const list = (r.tiles || []).filter((t) => t.screen === screen);
    const active = list.some((t) => t.active);
    const area = list.reduce((n, t) => n + t.area, 0);
    lines.push(`Screen ${screen}${active ? ' (active)' : ' (hidden)'} · ${list.length} ${list.length === 1 ? 'tile' : 'tiles'} · ${fmtInt(area)} px²`);
    for (const t of list) {
      const scroll = t.hiddenScroll ? ` · ${fmtInt(t.hiddenScroll)} px below scroll` : '';
      lines.push(`- ${t.title} [${t.id}] ${t.span}/24 ${t.density}: CSS ${t.width} × ${t.height} px · device ${t.deviceWidth} × ${t.deviceHeight} px · ${fmtInt(t.area)} px² CSS · ${fmtInt(t.deviceArea)} px² device · ${fmtPct(t.sharePct)} of viewport · at ${t.x}, ${t.y}${scroll}`);
    }
  }
  lines.push('');
  lines.push('WHOLE-PAGE AVERAGES');
  const at = r.averages && r.averages.tiles;
  const as = r.averages && r.averages.sections;
  if (at) {
    lines.push(`Tiles (${at.count}): avg ${at.avgWidth} × ${at.avgHeight} CSS px · avg ${fmtInt(at.avgArea)} px² CSS · avg ${fmtInt(at.avgDeviceArea)} px² device · avg ${fmtPct(at.avgSharePct)} of viewport · total ${fmtInt(at.totalArea)} px² CSS`);
  }
  if (as) {
    lines.push(`Sections (${as.count}): avg ${as.avgWidth} × ${as.avgHeight} CSS px · avg ${fmtInt(as.avgArea)} px² CSS · avg ${fmtInt(as.avgDeviceArea)} px² device · avg ${fmtPct(as.avgSharePct)} of viewport`);
  }
  if (r.page) {
    lines.push(`All tiles vs viewport: ${fmtInt(r.page.tileAreaCss)} px² CSS (${fmtPct(r.page.tileShareOfViewportPct)} of one viewport) · ${fmtInt(r.page.tileAreaDevice)} px² device`);
  }
  lines.push('');
  lines.push('Note: Effective DPI = 96 × DPR. Browsers do not expose true monitor DPI; browser zoom and OS scaling change DPR.');
  return lines.join('\n');
}

function tipHtmlForTile(t) {
  const parts = (t.parts || []).length
    ? `<div class="diag-tip-parts"><b>Tile sections</b>${t.parts.map((p) => `${esc(p.label)} ${fmtInt(p.height)}`).join(' · ')}</div>`
    : '';
  const scroll = t.hiddenScroll ? `<div class="diag-tip-note">${fmtInt(t.hiddenScroll)} px inside scroll below the visible list</div>` : '';
  return `<div class="diag-tip-head"><b>${esc(t.title)}</b><span>${esc(t.id)} · Screen ${t.screen}${t.active ? '' : ' (hidden)'} · ${t.span}/24${t.density ? ` · ${esc(t.density)}` : ''}</span></div>
    <div class="diag-tip-grid">
      <span>CSS size</span><b>${t.width} × ${t.height} px</b>
      <span>Device size</span><b>${t.deviceWidth} × ${t.deviceHeight} px</b>
      <span>Area</span><b>${fmtInt(t.area)} px² CSS</b>
      <span>Device area</span><b>${fmtInt(t.deviceArea)} px²</b>
      <span>Viewport share</span><b>${fmtPct(t.sharePct)}</b>
      <span>Position</span><b>x ${t.x} · y ${t.y}</b>
    </div>${parts}${scroll}`;
}

function tipHtmlForSection(s) {
  const scroll = s.hiddenHeight ? `<div class="diag-tip-note">${fmtInt(s.hiddenHeight)} px below scroll · content ${s.scrollContentWidth} × ${s.scrollContentHeight}</div>` : '';
  return `<div class="diag-tip-head"><b>${esc(s.label)}</b><span>Section</span></div>
    <div class="diag-tip-grid">
      <span>CSS size</span><b>${s.width} × ${s.height} px</b>
      <span>Device size</span><b>${s.deviceWidth} × ${s.deviceHeight} px</b>
      <span>Area</span><b>${fmtInt(s.area)} px² CSS</b>
      <span>Device area</span><b>${fmtInt(s.deviceArea)} px²</b>
      <span>Viewport share</span><b>${fmtPct(s.sharePct)}</b>
      <span>Position</span><b>x ${s.x} · y ${s.y}</b>
    </div>${scroll}`;
}

function panelBodyHtml(report) {
  const res = report.resolution || {};
  const env = report.environment || {};
  const scroll = report.scroll || {};
  const kv = (key, value, sub = '') => `<div class="diag-kv-row"><span>${esc(key)}</span><b>${value}${sub ? `<small>${sub}</small>` : ''}</b></div>`;

  const viewportHtml = `
    <section class="diag-sec">
      <h4>Viewport &amp; DPI</h4>
      <div class="diag-kv">
        ${kv('Viewport CSS', `${res.viewport.width} × ${res.viewport.height} px`, `${fmtInt(res.viewport.area)} px²`)}
        ${kv('Viewport device', `${res.viewport.deviceWidth} × ${res.viewport.deviceHeight} px`, `${fmtInt(res.viewport.deviceArea)} px²`)}
        ${kv('Visual viewport', `${res.visual.width} × ${res.visual.height} px`, `scale ${fmtDpi(res.visual.scale)}`)}
        ${kv('DPR / Effective DPI', `${fmtDpi(res.dpr)} / ${fmtDpi(res.effectiveDpi)}`, '96 CSS DPI × DPR')}
        ${kv('Screen CSS', `${res.screen.width} × ${res.screen.height} px`, `available ${res.screen.availWidth} × ${res.screen.availHeight}`)}
        ${kv('Screen device', `${res.screen.deviceWidth} × ${res.screen.deviceHeight} px`, `outer ${res.screen.outerWidth} × ${res.screen.outerHeight}`)}
        ${kv('Document scroll', `${res.document.width} × ${res.document.height} px`)}
        ${scroll.main ? kv('Main area', `${scroll.main.clientWidth} × ${scroll.main.clientHeight} px visible`, `${scroll.main.scrollWidth} × ${scroll.main.scrollHeight} content${scroll.main.hiddenHeight ? ` · ${fmtInt(scroll.main.hiddenHeight)} below` : ''}`) : ''}
        ${scroll.activeScreen ? kv('Active screen', `${scroll.activeScreen.clientWidth} × ${scroll.activeScreen.clientHeight} px visible`, `${scroll.activeScreen.scrollWidth} × ${scroll.activeScreen.scrollHeight} content${scroll.activeScreen.hiddenHeight ? ` · ${fmtInt(scroll.activeScreen.hiddenHeight)} below` : ''}`) : ''}
      </div>
      <p class="diag-note">Effective DPI = 96 × DPR. True monitor DPI is not exposed by browsers.</p>
    </section>`;

  const at = report.averages?.tiles || summarizeBoxes([]);
  const as = report.averages?.sections || summarizeBoxes([]);
  const averagesHtml = `
    <section class="diag-sec">
      <h4>Whole-page averages</h4>
      <div class="diag-kv">
        ${kv(`Tiles (${at.count})`, `${at.avgWidth} × ${at.avgHeight} CSS avg`, `${fmtInt(at.avgArea)} px² CSS · ${fmtInt(at.avgDeviceArea)} px² device · ${fmtPct(at.avgSharePct)} viewport`)}
        ${kv(`Sections (${as.count})`, `${as.avgWidth} × ${as.avgHeight} CSS avg`, `${fmtInt(as.avgArea)} px² CSS · ${fmtInt(as.avgDeviceArea)} px² device · ${fmtPct(as.avgSharePct)} viewport`)}
        ${kv('All tiles total', `${fmtInt(at.totalArea)} px² CSS`, `${fmtInt(at.totalDeviceArea)} px² device · ${fmtPct(report.page?.tileShareOfViewportPct)} of one viewport`)}
      </div>
    </section>`;

  const sectionRows = (report.sections || []).map((s) => `<div class="diag-row">
      <span class="diag-item"><b>${esc(s.label)}</b>${s.hiddenHeight ? `<small>${fmtInt(s.hiddenHeight)} px below scroll</small>` : ''}</span>
      <span>${s.width}×${s.height}</span><span>${s.deviceWidth}×${s.deviceHeight}</span><span>${fmtInt(s.area)}</span><span>${fmtPct(s.sharePct, 1)}</span>
    </div>`).join('');
  const sectionsHtml = `
    <section class="diag-sec">
      <h4>Sections <span>${(report.sections || []).length}</span></h4>
      <div class="diag-table">
        <div class="diag-row diag-thead"><span>Section</span><span>CSS px</span><span>Device px</span><span>Area px²</span><span>Share</span></div>
        ${sectionRows || '<div class="diag-empty">No measured sections on this view.</div>'}
      </div>
    </section>`;

  const screenGroups = [];
  for (const t of report.tiles || []) {
    let g = screenGroups.find((x) => x.screen === t.screen);
    if (!g) { g = { screen: t.screen, active: t.active, tiles: [] }; screenGroups.push(g); }
    g.tiles.push(t);
    if (t.active) g.active = true;
  }
  const tileRows = screenGroups.map((g) => {
    const area = g.tiles.reduce((n, t) => n + t.area, 0);
    const rows = g.tiles.map((t) => `<div class="diag-row">
        <span class="diag-item"><b>${esc(t.title)}</b><small>${esc(t.id)} · ${t.span}/24 · ${esc(t.density)}</small></span>
        <span>${t.width}×${t.height}</span><span>${t.deviceWidth}×${t.deviceHeight}</span><span>${fmtInt(t.area)}</span><span>${fmtPct(t.sharePct, 1)}</span>
      </div>`).join('');
    return `<div class="diag-group-head"><b>Screen ${g.screen}${g.active ? ' · active' : ' · hidden'}</b><span>${g.tiles.length} tiles · ${fmtInt(area)} px²</span></div>${rows}`;
  }).join('');
  const tilesHtml = `
    <section class="diag-sec">
      <h4>Tiles <span>${(report.tiles || []).length}</span></h4>
      ${tileRows ? `<div class="diag-table">
        <div class="diag-row diag-thead"><span>Tile</span><span>CSS px</span><span>Device px</span><span>Area px²</span><span>Share</span></div>
        ${tileRows}
      </div>` : '<div class="diag-empty">Open the Dashboard to measure its tiles.</div>'}
    </section>`;

  return `${viewportHtml}${averagesHtml}${sectionsHtml}${tilesHtml}<p class="diag-foot">Browser: ${esc(env.platform || 'unknown')} · ${esc((env.userAgent || '').slice(0, 90))}${(env.userAgent || '').length > 90 ? '…' : ''}</p>`;
}

async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (err) {
    // Use the older textarea copy path below.
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    ta.style.top = '0';
    ta.setAttribute('readonly', '');
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch (err) {
    return false;
  }
}

export function initDiagnostics(opts = {}) {
  if (typeof document === 'undefined' || typeof window === 'undefined') return null;
  if (document.getElementById('diag-fab')) return window.dayplannerDiag || null;
  const notify = typeof opts.notify === 'function' ? opts.notify : () => {};

  const fab = document.createElement('button');
  fab.id = 'diag-fab';
  fab.type = 'button';
  fab.className = 'diag-fab';
  fab.setAttribute('aria-pressed', 'false');
  fab.title = 'Toggle temporary layout diagnostics';
  fab.innerHTML = `${icon('eye', 15)}<span>Diag</span>`;

  const panel = document.createElement('aside');
  panel.id = 'diag-panel';
  panel.className = 'diag-panel';
  panel.hidden = true;
  panel.setAttribute('aria-label', 'Layout diagnostics');
  panel.innerHTML = `<div class="diag-head">
      <div class="diag-heading"><span>Temporary tool</span><b>Layout diagnostics</b></div>
      <button type="button" class="icon-btn tiny" data-diag="close" aria-label="Close diagnostics" title="Close diagnostics">${icon('close', 14)}</button>
    </div>
    <p class="diag-hint">Hover any tile or marked section to inspect its live box. Copy the list and send it to compare your browser with mine.</p>
    <div class="diag-actions">
      <button type="button" class="diag-btn" data-diag="copy-text" title="Copy plain text list">Copy list</button>
      <button type="button" class="diag-btn" data-diag="copy-json" title="Copy JSON report">Copy JSON</button>
      <button type="button" class="diag-btn" data-diag="download" title="Download JSON report">Download JSON</button>
      <button type="button" class="diag-btn" data-diag="collapse" title="Hide this panel and keep hover read-outs on">Hide panel</button>
    </div>
    <div class="diag-body" id="diag-body"></div>`;

  const tip = document.createElement('div');
  tip.id = 'diag-tip';
  tip.className = 'diag-tip';
  tip.setAttribute('role', 'tooltip');
  tip.hidden = true;

  document.body.appendChild(fab);
  document.body.appendChild(panel);
  document.body.appendChild(tip);

  const bodyEl = panel.querySelector('#diag-body');
  let active = false;
  let hoverKey = '';
  let refreshTimer = null;
  let observer = null;

  const collect = () => collectDiagnostics();

  function renderPanel() {
    if (!active || panel.hidden) return;
    const scrollTop = bodyEl.scrollTop;
    bodyEl.innerHTML = panelBodyHtml(collect());
    bodyEl.scrollTop = scrollTop;
  }

  function scheduleRefresh(delay = 140) {
    if (!active || panel.hidden) return;
    if (refreshTimer) clearTimeout(refreshTimer);
    refreshTimer = setTimeout(() => {
      refreshTimer = null;
      if (active && !panel.hidden) renderPanel();
    }, delay);
  }

  function syncFab() {
    fab.classList.toggle('on', active);
    fab.setAttribute('aria-pressed', String(active));
    fab.title = !active
      ? 'Open temporary layout diagnostics'
      : panel.hidden
        ? 'Show layout diagnostics panel (hover read-outs stay on)'
        : 'Close temporary layout diagnostics';
  }

  function hideTip() {
    hoverKey = '';
    tip.hidden = true;
  }

  function moveTip(x, y) {
    if (tip.hidden) return;
    const pad = 12;
    const tw = tip.offsetWidth || 260;
    const th = tip.offsetHeight || 120;
    let left = x + 16;
    let top = y + 16;
    if (left + tw > window.innerWidth - 8) left = x - tw - 12;
    if (top + th > window.innerHeight - 8) top = y - th - 12;
    tip.style.left = `${Math.max(8, Math.min(window.innerWidth - tw - 8, left))}px`;
    tip.style.top = `${Math.max(8, Math.min(window.innerHeight - th - 8, top))}px`;
  }

  function open() {
    if (active) { panel.hidden = false; renderPanel(); syncFab(); return; }
    active = true;
    panel.hidden = false;
    syncFab();
    renderPanel();
    if (typeof MutationObserver === 'function') {
      observer = new MutationObserver(() => scheduleRefresh(180));
      const shell = document.getElementById('app') || document.body;
      observer.observe(shell, { childList: true, subtree: true });
    }
  }

  function showPanel() {
    if (!active) { open(); return; }
    panel.hidden = false;
    renderPanel();
    syncFab();
  }

  function collapsePanel() {
    if (!active) return;
    panel.hidden = true;
    hideTip();
    syncFab();
  }

  function close() {
    if (!active) return;
    active = false;
    panel.hidden = true;
    hideTip();
    syncFab();
    if (observer) { observer.disconnect(); observer = null; }
    if (refreshTimer) { clearTimeout(refreshTimer); refreshTimer = null; }
  }

  function toggle() {
    if (!active) open();
    else if (panel.hidden) showPanel();
    else close();
  }

  fab.addEventListener('click', toggle);

  panel.addEventListener('click', async (e) => {
    const btn = e.target.closest ? e.target.closest('[data-diag]') : null;
    if (!btn) return;
    const action = btn.dataset.diag;
    if (action === 'close') { close(); return; }
    if (action === 'collapse') { collapsePanel(); return; }
    if (action === 'copy-text') {
      const ok = await copyText(formatDiagnosticsText(collect()));
      notify(ok ? 'Diagnostics list copied · paste it to compare' : 'Could not copy. Use Download JSON.');
      return;
    }
    if (action === 'copy-json') {
      const ok = await copyText(JSON.stringify(collect(), null, 2));
      notify(ok ? 'Diagnostics JSON copied' : 'Could not copy. Use Download JSON.');
      return;
    }
    if (action === 'download') {
      try {
        const data = JSON.stringify(collect(), null, 2);
        const blob = new Blob([data], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 13);
        a.href = url;
        a.download = `dayplanner-diagnostics-${stamp}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        notify('Diagnostics JSON downloaded');
      } catch (err) {
        notify('Could not download the report.');
      }
    }
  });

  document.addEventListener('pointermove', (e) => {
    if (!active || e.pointerType === 'touch') return;
    const target = e.target;
    if (!target || !target.closest) { hideTip(); return; }
    if (target.closest('#diag-panel, #diag-fab, dialog')) { hideTip(); return; }

    const widget = target.closest('.dash-page .dash-pane.on .dash-widget');
    if (widget) {
      const id = widget.dataset.widget || '';
      const key = `tile:${id}`;
      if (key !== hoverKey) {
        hoverKey = key;
        // Read this tile fresh so the tooltip follows zoom, drag handles and content changes.
        for (const t of collect().tiles) {
          if (t.id === id && t.active) { tip.innerHTML = tipHtmlForTile(t); break; }
        }
        tip.hidden = false;
      }
      moveTip(e.clientX, e.clientY);
      return;
    }

    const sectionEl = target.closest(SECTION_SELECTOR);
    if (sectionEl) {
      const def = SECTION_DEFS.find((d) => sectionEl.matches(d.selector));
      const key = `section:${def ? def.key : 'unknown'}`;
      if (key !== hoverKey) {
        hoverKey = key;
        const s = collect().sections.find((x) => x.key === (def && def.key));
        if (s) {
          tip.innerHTML = tipHtmlForSection(s);
          tip.hidden = false;
        } else {
          tip.hidden = true;
        }
      }
      if (!tip.hidden) moveTip(e.clientX, e.clientY);
    } else {
      hideTip();
    }
  }, { passive: true });

  document.addEventListener('pointerleave', hideTip);
  document.documentElement.addEventListener('mouseleave', hideTip);
  window.addEventListener('blur', hideTip);
  document.addEventListener('scroll', (e) => {
    // Lists that scroll by themselves must not hide a hover read-out.
    if (e.target && e.target.closest && e.target.closest('.dash-auto-moving')) return;
    hideTip();
  }, true);
  window.addEventListener('resize', () => { hideTip(); scheduleRefresh(100); });
  if (window.visualViewport) window.visualViewport.addEventListener('resize', () => scheduleRefresh(100));
  document.addEventListener('click', (e) => {
    if (!active) return;
    if (e.target && e.target.closest && e.target.closest('#diag-panel, #diag-fab')) return;
    scheduleRefresh(160);
  }, true);
  window.addEventListener('hashchange', () => scheduleRefresh(220));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && active && !document.querySelector('dialog[open]')) close();
  });

  const api = {
    open,
    close,
    showPanel,
    collapsePanel,
    toggle,
    collect,
    text: () => formatDiagnosticsText(collect()),
    reportHtml: () => panelBodyHtml(collect()),
    isOpen: () => active,
  };
  window.dayplannerDiag = api;

  try {
    const params = new URLSearchParams(window.location.search || '');
    if (params.get('diag') === '1' || params.get('diag') === 'true') open();
  } catch (err) { /* ignore bad URL */ }

  return api;
}
