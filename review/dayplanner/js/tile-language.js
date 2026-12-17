// Unified tile language: one field list and one set of content modes shared by
// tile templates and custom builder tiles. Both editors read this schema so a
// change to a field name or meaning stays in one place.

export const TILE_LANGUAGE_VERSION = 1;

export const TILE_CONTENT_MODES = ['blocks', 'layout', 'template'];
export const TILE_CONTENT_MODE_LABELS = {
  blocks: 'Blocks',
  layout: 'Layout HTML',
  template: 'Template layout',
};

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
  ['variants', 'Size variants', 'Per-size columns and hidden blocks for micro, compact, regular and wide.'],
];

export const TILE_LANGUAGE_CODE_MAP = [
  ['js/tile-language.js', 'Unified field list, content modes and code map.'],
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
