// Syncraft Notebook view helpers. Pure functions: no DOM and no app state.
// The Notebook view is a second view of the same boards. A card is a block of
// the notebook page, and a document card is a list of editable lines. The
// whiteboard and the notebook read and write the same cards, so an edit in one
// view shows in the other.

import { esc, inlineParts, truncateTitle, uid } from './model.js?v=36';

export function blockKind(note) {
  if (!note) return 'note';
  if (note.class === 'index') return 'group';
  if (note.kind === 'doc' && note.doc && Array.isArray(note.doc.sections)) return 'doc';
  if (note.kind === 'list' && note.list && Array.isArray(note.list.items)) return 'list';
  return 'note';
}

export function blockLabel(kind) {
  return ({ group: 'Group', doc: 'Document', list: 'List', note: 'Note' })[kind] || 'Note';
}

// Reading order on a page: top to bottom, then left to right.
export function readingOrder(notes) {
  return (Array.isArray(notes) ? notes : [])
    .map((note, i) => ({ note, i }))
    .sort((a, b) => (Number(a.note.y) || 0) - (Number(b.note.y) || 0)
      || (Number(a.note.x) || 0) - (Number(b.note.x) || 0)
      || a.i - b.i)
    .map((row) => row.note);
}

// Every block of a page in reading order. A group holds its children under it.
export function pageBlocks(notes) {
  const list = Array.isArray(notes) ? notes : [];
  const byId = new Map(list.map((note) => [note.id, note]));
  const children = new Map();
  for (const note of list) {
    const parent = note.parentId && note.parentId !== note.id && byId.has(note.parentId) ? note.parentId : null;
    if (!children.has(parent)) children.set(parent, []);
    children.get(parent).push(note);
  }
  const ordered = (parentId) => {
    const rows = readingOrder(children.get(parentId) || []);
    const parent = parentId ? byId.get(parentId) : null;
    if (parent && Array.isArray(parent.order) && parent.order.length) {
      const rank = new Map(parent.order.map((id, i) => [id, i]));
      rows.sort((a, b) => {
        const ra = rank.has(a.id) ? rank.get(a.id) : Infinity;
        const rb = rank.has(b.id) ? rank.get(b.id) : Infinity;
        if (ra !== rb) return ra - rb;
        return (Number(a.y) || 0) - (Number(b.y) || 0) || (Number(a.x) || 0) - (Number(b.x) || 0);
      });
    }
    return rows;
  };
  const out = [];
  const seen = new Set();
  const walk = (parentId, depth) => {
    for (const note of ordered(parentId)) {
      if (seen.has(note.id)) continue;
      seen.add(note.id);
      out.push({ note, depth, kind: blockKind(note) });
      if (note.class === 'index') walk(note.id, depth + 1);
    }
  };
  walk(null, 0);
  // A loop in the parent links still shows every card, at the top level.
  for (const note of readingOrder(list)) {
    if (seen.has(note.id)) continue;
    seen.add(note.id);
    out.push({ note, depth: 0, kind: blockKind(note) });
    if (note.class === 'index') walk(note.id, 1);
  }
  return out;
}

// The block before and after this one, among its siblings.
export function siblingBlocks(blocks, id) {
  const rows = Array.isArray(blocks) ? blocks : [];
  const at = rows.findIndex((row) => row.note.id === id);
  if (at < 0) return { index: -1, prev: null, next: null, siblings: [] };
  const parent = rows[at].note.parentId || null;
  const siblings = rows.filter((row) => (row.note.parentId || null) === parent);
  const index = siblings.findIndex((row) => row.note.id === id);
  return { index, prev: siblings[index - 1] || null, next: siblings[index + 1] || null, siblings };
}

// The line kind that follows when Enter splits a line in the Notebook.
export function lineKindAfter(kind) {
  return ['bullet', 'num', 'check'].includes(kind) ? kind : 'p';
}

// Put a new line after one line of a document. The old array is not changed.
export function insertDocLine(sections, at, kind = 'p', text = '') {
  const list = Array.isArray(sections) ? sections.slice() : [];
  const line = { id: uid(), kind, text };
  const index = Math.max(-1, Math.min(list.length - 1, Number(at)));
  list.splice(index + 1, 0, line);
  return { sections: list, line };
}

// Drop one line of a document. A document keeps at least one line.
export function removeDocLine(sections, at) {
  const list = Array.isArray(sections) ? sections.slice() : [];
  if (list.length <= 1) return list;
  list.splice(Number(at), 1);
  return list;
}

// Where a new block goes on the board: under the cards of the same parent.
export function newCardSpot(notes, parentId = null) {
  const list = Array.isArray(notes) ? notes : [];
  const peers = list.filter((note) => (note.parentId || null) === (parentId || null));
  if (!peers.length) return { x: 90, y: 90 };
  const x = Math.min(...peers.map((note) => Number(note.x) || 0));
  const bottom = Math.max(...peers.map((note) => (Number(note.y) || 0) + (Number(note.h) || 150)));
  return { x: Math.max(20, Math.round(x)), y: Math.round(bottom + 28) };
}

// Markdown-like marks as HTML, the same marks the cards show.
export function marksHtml(value) {
  const partsHtml = (parts) => parts.map((part) => {
    if (part.type === 'text') return esc(part.text);
    const inner = part.parts ? partsHtml(part.parts) : esc(part.text);
    if (part.type === 'bold') return `<strong>${inner}</strong>`;
    if (part.type === 'italic') return `<em>${inner}</em>`;
    if (part.type === 'strike') return `<del>${inner}</del>`;
    if (part.type === 'code') return `<code>${inner}</code>`;
    if (part.type === 'link') {
      return `<a href="${esc(part.href)}" target="_blank" rel="noopener noreferrer">${inner}</a>`;
    }
    if (part.type === 'color') {
      const colors = { red: '#c92a2a', green: '#2b8a3e', blue: '#1864ab', orange: '#d9480f', purple: '#7048e8', grey: '#6b6b6b' };
      return `<span style="color:${colors[part.color] || 'inherit'}">${inner}</span>`;
    }
    return inner;
  }).join('');
  return partsHtml(inlineParts(String(value == null ? '' : value)));
}

// The Notebook page name, as it shows in the page list and the title.
export function pageLabel(page) {
  return truncateTitle(String(page && page.name ? page.name : '').trim()) || 'Untitled page';
}

// The steps from the shelf to the open page, for the Notebook header. Each
// step has a kind, a name and the id to open. The page is the last step.
export function notebookPath({ binder = null, notebook = null, section = null, page = null } = {}) {
  const steps = [];
  if (binder && binder.id) steps.push({ kind: 'shelf', id: binder.id, name: truncateTitle(String(binder.name || '').trim()) || 'Shelf' });
  if (notebook && notebook.id) steps.push({ kind: 'book', id: notebook.id, name: truncateTitle(String(notebook.name || '').trim()) || 'Notebook' });
  if (section && section.id) steps.push({ kind: 'section', id: section.id, name: truncateTitle(String(section.name || '').trim()) || 'Section' });
  if (page && page.id) steps.push({ kind: 'page', id: page.id, name: pageLabel(page), current: true });
  return steps;
}

// A short count line for a page in the Notebook page list.
export function pageCountLabel(page) {
  const count = page && Array.isArray(page.notes)
    ? page.notes.filter((note) => note.class !== 'index').length
    : 0;
  return count + (count === 1 ? ' block' : ' blocks');
}
