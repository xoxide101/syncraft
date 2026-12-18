// Patterned planner covers for the Student planner mockup. Each cover is a
// pure CSS pattern (no image files), so the covers page and the small banner
// on At a glance stay light and work offline.

import { esc } from './logic.js?v=20261217zn';

export const COVERS = [
  { id: 'floral', name: 'Wildflowers', cls: 'cover-floral' },
  { id: 'blobs', name: 'Colour spots', cls: 'cover-blobs' },
  { id: 'rose', name: 'Rose linen', cls: 'cover-rose' },
  { id: 'bloom', name: 'Little bloom', cls: 'cover-bloom' },
  { id: 'blue', name: 'Blue linen', cls: 'cover-blue' },
  { id: 'lavender', name: 'Lavender wash', cls: 'cover-lavender' },
  { id: 'navy', name: 'Navy weave', cls: 'cover-navy' },
  { id: 'grey', name: 'Grey linen', cls: 'cover-grey' },
  { id: 'succulent', name: 'Succulents', cls: 'cover-succulent' },
  { id: 'daisy', name: 'Peach daisies', cls: 'cover-daisy' },
];

export function coverById(id) {
  return COVERS.find((c) => c.id === id) || COVERS[0];
}

export function coverArtHtml(id) {
  const cover = coverById(id);
  return `<div class="cover-art ${cover.cls}" aria-hidden="true"></div>`;
}

export function coverLabel(id) {
  return esc(coverById(id).name);
}
