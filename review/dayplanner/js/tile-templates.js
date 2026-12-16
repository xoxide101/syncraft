// Tile template system for dashboard widgets.
//
// Every tile card is built from a named template with variables:
//   title, titleHtml, tip, icon, meta, links, headExtra, body,
//   head, tools, cardClass, headClass, className, attrs.
// Templates hold the defaults for a widget. A render call can override any
// variable (for example a new title, icon, link or compact body) without
// changing the widget body or the layout. Bodies keep their own render helpers
// in views-plan.js and are passed into the template as `body`.

import { icon } from './icons.js';
import { esc } from './logic.js';

export const TILE_TEMPLATE_VARIABLES = [
  'title', 'titleHtml', 'tip', 'icon', 'meta', 'links', 'headExtra', 'body',
  'head', 'tools', 'cardClass', 'headClass', 'className', 'attrs',
];

// Default variables for each dashboard widget. Change a value here to change
// the tile everywhere, or pass the same name in the tileCard() call to change
// one tile. `tools: 'corner'` moves the setup gear into the tile corner and
// `head: false` hides the title row for content-first tiles.
export const TILE_TEMPLATES = {
  ideas: { title: 'Thought inbox', icon: 'spark', cardClass: 'idea-inbox-card', tools: 'head' },
  plan: { title: 'Today’s plan', icon: 'tasks', tools: 'head' },
  due: { title: 'Due next', icon: 'flag', tools: 'head' },
  calendarMini: { title: 'Mini calendar', icon: 'calendar', tools: 'head' },
  timer: { title: 'Focus timer', icon: 'timer', head: false, tools: 'corner' },
  capture: { title: 'Add a thought', icon: 'spark', tools: 'head' },
  calculator: { title: 'Calculator', icon: 'calculator', tools: 'head' },
  library: { title: 'Syncraft library', icon: 'book', cardClass: 'lib-card', headClass: 'lib-head', tools: 'head' },
  calendarMonth: { title: 'Month calendar', icon: 'calendar', cardClass: 'dash-cal-month', tools: 'head' },
  history: { title: 'Today’s history', icon: 'clock', tools: 'head' },
  cards: { title: 'Flashcards ready', icon: 'cards', tools: 'head' },
  pulse: { title: 'Subject pulse', icon: 'progress', tools: 'head' },
  todos: { title: 'To-dos', icon: 'check', cardClass: 'dash-todos-card', tools: 'head' },
  loose: { title: 'Loose notes & scraps', icon: 'spark', cardClass: 'dash-loose-card', tools: 'head' },
  checklists: { title: 'Checklists', icon: 'notes', cardClass: 'dash-checklists-card', tools: 'head' },
  emails: { title: 'Emails', icon: 'mail', cardClass: 'dash-emails-card', tools: 'head' },
  timeDate: { title: 'Time & date', icon: 'clock', cardClass: 'dash-clock-card', head: false, tools: 'corner' },
  weather: { title: 'Weather', icon: 'cloud', cardClass: 'dash-weather-card', head: false, tools: 'corner' },
};

// Tile density comes from the tile width in 24-column units.
export function tileDensity(columns) {
  const w = Math.round(Number(columns) || 0);
  if (w <= 4) return 'micro';
  if (w <= 6) return 'compact';
  if (w <= 12) return 'regular';
  return 'wide';
}

// Merge a template's defaults with per-render variables.
export function resolveTileTemplate(id, vars = {}) {
  const base = TILE_TEMPLATES[id] || { title: String(id || 'Tile'), icon: 'info', tools: 'head' };
  const out = { ...base };
  for (const key of TILE_TEMPLATE_VARIABLES) {
    if (vars[key] !== undefined) out[key] = vars[key];
  }
  return out;
}

function tileLinkHtml(link) {
  if (typeof link === 'string') return link;
  if (!link || typeof link !== 'object') return '';
  const label = link.label || '';
  const title = esc(link.title || label);
  const iconName = link.icon || 'right';
  const iconSize = Number(link.iconSize) || 13;
  const text = `<span class="tile-link-label">${esc(label)}</span>${icon(iconName, iconSize)}`;
  if (link.href) {
    const external = link.external ? ' target="_blank" rel="noopener noreferrer"' : '';
    return `<a class="card-link" href="${esc(link.href)}"${external} title="${title}" aria-label="${title}">${text}</a>`;
  }
  const attrs = link.attrs || (link.act ? `data-act="${esc(link.act)}"` : link.nav ? `data-nav="${esc(link.nav)}"` : '');
  return `<button type="button" class="card-link"${attrs ? ` ${attrs}` : ''} title="${title}" aria-label="${title}">${text}</button>`;
}

function tileLinksHtml(links) {
  if (!links) return '';
  if (typeof links === 'string') return links;
  const list = Array.isArray(links) ? links : [links];
  const html = list.map(tileLinkHtml).join('');
  return html ? `<div class="tile-head-links">${html}</div>` : '';
}

// Build one tile card from its named template and variables.
export function tileCard(id, vars = {}) {
  const t = resolveTileTemplate(id, vars);
  const classes = ['card', t.cardClass, t.className].filter(Boolean).join(' ');
  const attrs = t.attrs ? ` ${String(t.attrs).trim()}` : '';
  const tools = t.tools === 'none'
    ? ''
    : t.tools === 'corner'
      ? '<div class="tile-corner-tools" data-tile-tools></div>'
      : '';
  const hasHead = t.head !== false;
  const head = hasHead
    ? `<div class="card-head${t.headClass ? ` ${t.headClass}` : ''}">
      <span class="card-title" title="${esc(t.tip || t.title)}">${icon(t.icon || 'info', 15)}<span class="tile-title-text">${t.titleHtml || esc(t.title)}</span></span>
      ${t.meta || ''}
      ${tileLinksHtml(t.links)}
      ${t.headExtra || ''}
    </div>`
    : '';
  return `<section class="${classes}" data-tile-template="${esc(id)}"${attrs}>${head}${tools}${t.body || ''}</section>`;
}
