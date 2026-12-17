// Unified tile language: one field list, one set of content modes and one
// size-condition model shared by tile templates and custom builder tiles.
// Both editors read this schema so a change to a field name or meaning stays
// in one place.

export const TILE_LANGUAGE_VERSION = 1;

export const TILE_CONTENT_MODES = ['blocks', 'layout', 'template'];
export const TILE_CONTENT_MODE_LABELS = {
  blocks: 'Blocks',
  layout: 'Layout HTML',
  template: 'Template layout',
};

export const TILE_SIZES = ['micro', 'compact', 'regular', 'wide'];
export const TILE_SIZE_LABELS = {
  micro: 'Micro (3–4 cols)',
  compact: 'Compact (5–6 cols)',
  regular: 'Regular (7–12 cols)',
  wide: 'Wide (13+ cols)',
};
export const TILE_SIZE_SHORT = { micro: 'Micro', compact: 'Compact', regular: 'Regular', wide: 'Wide' };

// Width conditions in 24-column units. tileSizeForWidth() uses these rules.
export const TILE_SIZE_RULES = [
  { size: 'micro', min: 1, max: 4, label: 'Micro', columns: '3–4 of 24', hint: 'Smallest tile. Shortcuts or a short summary fit best.' },
  { size: 'compact', min: 5, max: 6, label: 'Compact', columns: '5–6 of 24', hint: 'Small tile. Shortcuts and a short content block fit.' },
  { size: 'regular', min: 7, max: 12, label: 'Regular', columns: '7–12 of 24', hint: 'Standard tile. Full content fits.' },
  { size: 'wide', min: 13, max: 24, label: 'Wide', columns: '13–24 of 24', hint: 'Full-width tile. Two columns fit.' },
];

export function tileSizeForWidth(columns) {
  const w = Math.round(Number(columns) || 0);
  if (w <= 4) return 'micro';
  if (w <= 6) return 'compact';
  if (w <= 12) return 'regular';
  return 'wide';
}

export function tileSizeRule(size) {
  return TILE_SIZE_RULES.find((rule) => rule.size === size) || null;
}

export const TILE_VARIANT_DEFAULTS = {
  columns: 1,
  hide: [],
  showShortcuts: false,
  showContent: true,
  clickable: true,
};

function boolOrNull(value) {
  if (value === true || value === 'true') return true;
  if (value === false || value === 'false') return false;
  return null;
}

// Normalize one size variant. Toggle fields stay null when unset so a custom
// tile can inherit its linked template's size conditions.
export function normalizeTileVariant(raw, blockIds) {
  const v = raw && typeof raw === 'object' ? raw : {};
  const hide = Array.isArray(v.hide)
    ? v.hide.filter((id) => (Array.isArray(blockIds) ? blockIds.includes(id) : true))
    : [];
  const columns = Number(v.columns) === 2 ? 2 : Number(v.columns) === 1 ? 1 : null;
  return {
    columns,
    hide: Array.from(new Set(hide)),
    showShortcuts: boolOrNull(v.showShortcuts),
    showContent: boolOrNull(v.showContent),
    clickable: boolOrNull(v.clickable),
  };
}

// Merge a tile variant over a template variant (or defaults) and return
// concrete values for rendering.
export function resolveTileVariant(variant, base) {
  const v = variant && typeof variant === 'object' ? variant : {};
  const b = base && typeof base === 'object' ? base : {};
  const pick = (key, fallback) => {
    if (typeof v[key] === 'boolean') return v[key];
    if (typeof b[key] === 'boolean') return b[key];
    return fallback;
  };
  const columns = v.columns === 2 ? 2 : v.columns === 1 ? 1 : b.columns === 2 ? 2 : 1;
  return {
    columns,
    hide: Array.isArray(v.hide) ? v.hide : Array.isArray(b.hide) ? b.hide : [],
    showShortcuts: pick('showShortcuts', TILE_VARIANT_DEFAULTS.showShortcuts),
    showContent: pick('showContent', TILE_VARIANT_DEFAULTS.showContent),
    clickable: pick('clickable', TILE_VARIANT_DEFAULTS.clickable),
  };
}

// Shortcut lines use the same format as links blocks:
//   Label | https://example.com
//   Label | act:dash-edit
//   Label | nav:today
export function parseShortcutLines(raw) {
  const lines = Array.isArray(raw) ? raw : String(raw == null ? '' : raw).split(/\r?\n/);
  const links = [];
  for (const line of lines) {
    const s = String(line == null ? '' : line).trim();
    if (!s) continue;
    const parts = s.split('|').map((p) => p.trim());
    const label = parts[0].slice(0, 60);
    const target = (parts[1] || '').slice(0, 200);
    if (!label) continue;
    if (/^https?:\/\//i.test(target) || target.startsWith('/') || target.startsWith('#')) links.push({ label, href: target, external: /^https?:\/\//i.test(target) });
    else if (target.startsWith('act:')) links.push({ label, act: target.slice(4).slice(0, 60) });
    else if (target.startsWith('nav:')) links.push({ label, nav: target.slice(4).slice(0, 60) });
  }
  return links.slice(0, 8);
}

export function shortcutsToLines(links) {
  return (Array.isArray(links) ? links : []).map((l) => `${l.label || ''} | ${l.href || (l.act ? `act:${l.act}` : l.nav ? `nav:${l.nav}` : '')}`).join('\n');
}

export const TILE_LANGUAGE_FIELDS = [
  ['title', 'Title', 'Shown in the tile header and picker.'],
  ['icon', 'Icon', 'Icon name from js/icons.js.'],
  ['head', 'Show title', 'Show or hide the tile title row.'],
  ['tools', 'Gear position', 'head, corner or none.'],
  ['cardClass', 'Card class', 'Extra CSS class on the section.card element.'],
  ['headClass', 'Head class', 'CSS class on the header row.'],
  ['className', 'Extra classes', 'More CSS classes on the card.'],
  ['meta', 'Meta', 'Short HTML shown at the right of the header.'],
  ['attrs', 'Attrs', 'Extra HTML attributes on the card.'],
  ['width', 'Default width', 'Default width in 24-column units (custom tiles).'],
  ['minW', 'Minimum width', 'Smallest width in 24-column units (custom tiles).'],
  ['defaultH', 'Default height', 'Height offset in steps; 0 fits content (custom tiles).'],
  ['templateId', 'Linked template', 'Template that supplies data and content layout.'],
  ['contentMode', 'Content source', 'blocks, layout or template.'],
  ['source', 'Source script', 'Command or script path that prints the JSON data.'],
  ['vars', 'Variables', 'JSON object: placeholder name to JSON path.'],
  ['sample', 'Sample data', 'JSON output from the script, used for preview and rendering.'],
  ['body', 'Content layout', 'HTML with {{name}} and {{#name}}...{{/name}} placeholders.'],
  ['blocks', 'Blocks', 'Visual blocks used when content source is blocks.'],
  ['shortcuts', 'Shortcuts', 'Clickable shortcut buttons shown when a size turns shortcuts on. One per line: Label | https://... or Label | act:... or Label | nav:...'],
  ['variants', 'Size conditions', 'Per-size columns, show shortcuts, show content and clickable toggles for micro, compact, regular and wide.'],
];

export const TILE_LANGUAGE_CODE_MAP = [
  ['js/tile-language.js', 'Unified field list, content modes, size rules and code map.'],
  ['js/tile-templates.js', 'Template store, tileCard, placeholders, variable map and sample data.'],
  ['js/tile-builder.js', 'Custom tile store, blocks, layout/template rendering and size variants.'],
  ['js/views-plan.js', 'Tile templates dialog, Tile builder dialog and live previews.'],
  ['js/actions.js', 'Save, preview, inline editing, undo, revisions and backup import.'],
  ['js/revisions.js', 'Saved revisions store.'],
  ['js/views-life.js and js/backup.js', 'Backup export/import and summary.'],
  ['scripts/tile-data-example.sh and scripts/tile-data-example.py', 'Runnable example data scripts.'],
];

export function tileLanguageField(name) {
  return TILE_LANGUAGE_FIELDS.find(([field]) => field === name) || null;
}
