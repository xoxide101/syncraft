// Tests for the Notebook view helpers: the blocks of a page, the lines of a
// document and the marks a line shows.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  blockKind, blockLabel, readingOrder, pageBlocks, siblingBlocks,
  lineKindAfter, insertDocLine, removeDocLine, newCardSpot,
  marksHtml, pageLabel, pageCountLabel, notebookPath,
} from '../js/notebook.js';

const card = (id, x, y, extra = {}) => ({ id, class: 'note', x, y, w: 200, h: 120, ...extra });

test('a card tells the Notebook which block it becomes', () => {
  assert.equal(blockKind(card('a')), 'note');
  assert.equal(blockKind({ id: 'g', class: 'index' }), 'group');
  assert.equal(blockKind(card('d', 0, 0, { kind: 'doc', doc: { sections: [] } })), 'doc');
  assert.equal(blockKind(card('l', 0, 0, { kind: 'list', list: { items: [] } })), 'list');
  assert.equal(blockKind({ id: 'd', kind: 'doc' }), 'note', 'a document with no lines stays a note');
  assert.equal(blockLabel('doc'), 'Document');
  assert.equal(blockLabel('unknown'), 'Note');
});

test('the Notebook reads a page from top to bottom, then left to right', () => {
  const notes = [card('low', 10, 400), card('right', 300, 10), card('left', 60, 10), card('same', 60, 10)];
  assert.deepEqual(readingOrder(notes).map((n) => n.id), ['left', 'same', 'right', 'low']);
  assert.deepEqual(readingOrder(notes).map((n) => n.id).length, 4, 'reading order keeps every card');
});

test('a group holds its cards under it and a nested group goes one step deeper', () => {
  const notes = [
    card('g1', 100, 50, { class: 'index', title: 'Group one' }),
    card('a', 100, 300),
    card('b', 100, 120, { parentId: 'g1' }),
    card('g2', 500, 140, { class: 'index', parentId: 'g1' }),
    card('c', 500, 100, { parentId: 'g2' }),
    card('d', 100, 160, { parentId: 'g1' }),
  ];
  const blocks = pageBlocks(notes);
  assert.deepEqual(blocks.map((b) => [b.note.id, b.depth, b.kind]), [
    ['g1', 0, 'group'],
    ['b', 1, 'note'],
    ['g2', 1, 'group'],
    ['c', 2, 'note'],
    ['d', 1, 'note'],
    ['a', 0, 'note'],
  ]);
});

test('a group order wins over the board place inside that group', () => {
  const notes = [
    card('g', 100, 10, { class: 'index', order: ['second', 'first'] }),
    card('first', 100, 60, { parentId: 'g' }),
    card('second', 100, 90, { parentId: 'g' }),
  ];
  assert.deepEqual(pageBlocks(notes).map((b) => b.note.id), ['g', 'second', 'first']);
});

test('a loop in the parent links still shows every block', () => {
  const notes = [
    card('a', 10, 10, { parentId: 'b' }),
    card('b', 10, 20, { parentId: 'a' }),
    card('top', 10, 5),
  ];
  const blocks = pageBlocks(notes);
  assert.equal(blocks.length, 3);
  assert.deepEqual(blocks.map((b) => b.note.id), ['top', 'a', 'b']);
});

test('sibling blocks know the block before and after them', () => {
  const notes = [
    card('g', 0, 0, { class: 'index' }),
    card('a', 0, 10),
    card('b', 0, 20),
    card('c', 0, 30),
    card('kid', 0, 15, { parentId: 'g' }),
  ];
  const blocks = pageBlocks(notes);
  const mid = siblingBlocks(blocks, 'b');
  assert.equal(mid.prev.note.id, 'a');
  assert.equal(mid.next.note.id, 'c');
  assert.equal(siblingBlocks(blocks, 'g').prev, null);
  assert.equal(siblingBlocks(blocks, 'c').next, null);
  assert.equal(siblingBlocks(blocks, 'kid').siblings.length, 1, 'a child moves among the children of its group');
  assert.equal(siblingBlocks(blocks, 'missing').index, -1);
});

test('Enter splits a list line into the same kind and a heading into text', () => {
  assert.equal(lineKindAfter('bullet'), 'bullet');
  assert.equal(lineKindAfter('num'), 'num');
  assert.equal(lineKindAfter('check'), 'check');
  assert.equal(lineKindAfter('h1'), 'p');
  assert.equal(lineKindAfter('quote'), 'p');
});

test('a document line goes in after its line and drops again', () => {
  const lines = [{ id: 'one', kind: 'p', text: 'One' }, { id: 'two', kind: 'p', text: 'Two' }];
  const added = insertDocLine(lines, 0, 'bullet', 'New');
  assert.equal(lines.length, 2, 'the old lines stay as they were');
  assert.deepEqual(added.sections.map((line) => line.text), ['One', 'New', 'Two']);
  assert.equal(added.sections[1].kind, 'bullet');
  assert.ok(added.line.id, 'the new line has an id');
  assert.equal(insertDocLine(lines, -1, 'p', 'Top').sections[0].text, 'Top');
  const dropped = removeDocLine(added.sections, 1);
  assert.deepEqual(dropped.map((line) => line.text), ['One', 'Two']);
  assert.equal(removeDocLine([{ id: 'only', kind: 'p', text: 'Only' }], 0).length, 1, 'a document keeps a line');
});

test('a new block goes under the cards of the same parent', () => {
  const notes = [
    card('a', 120, 100, { h: 100 }),
    card('b', 400, 300, { h: 150 }),
    card('kid', 600, 900, { parentId: 'g', h: 80 }),
  ];
  assert.deepEqual(newCardSpot(notes), { x: 120, y: 478 });
  assert.deepEqual(newCardSpot(notes, 'g'), { x: 600, y: 1008 });
  assert.deepEqual(newCardSpot([], null), { x: 90, y: 90 });
});

test('the marks of a line show as the same marks on the cards', () => {
  assert.equal(marksHtml('**bold** and *soft*'), '<strong>bold</strong> and <em>soft</em>');
  assert.equal(marksHtml('`code` ~~gone~~'), '<code>code</code> <del>gone</del>');
  assert.equal(marksHtml('{red}warm{/}'), '<span style="color:#c92a2a">warm</span>');
  assert.equal(marksHtml('[site](https://example.com)'), '<a href="https://example.com" target="_blank" rel="noopener noreferrer">site</a>');
  assert.equal(marksHtml('<b>x</b>'), '&lt;b&gt;x&lt;/b&gt;', 'a card does not read raw HTML from a line');
});

test('a page shows its name and how many blocks it holds', () => {
  assert.equal(pageLabel({ name: 'Welcome' }), 'Welcome');
  assert.equal(pageLabel({ name: '   ' }), 'Untitled page');
  assert.equal(pageCountLabel({ notes: [card('a'), card('b'), { id: 'g', class: 'index' }] }), '2 blocks');
  assert.equal(pageCountLabel({ notes: [card('a')] }), '1 block');
  assert.equal(pageCountLabel({}), '0 blocks');
});

test('the Notebook path runs from the shelf to the open page', () => {
  const steps = notebookPath({
    binder: { id: 'b1', name: 'Studio' },
    notebook: { id: 'n1', name: 'Field Notes' },
    section: { id: 's1', name: 'Boards' },
    page: { id: 'p1', name: 'Welcome' },
  });
  assert.deepEqual(steps.map((s) => s.kind), ['shelf', 'book', 'section', 'page']);
  assert.deepEqual(steps.map((s) => s.name), ['Studio', 'Field Notes', 'Boards', 'Welcome']);
  assert.equal(steps[3].current, true);
  assert.equal(steps[0].current, undefined);
});

test('a loose notebook path starts at the notebook and names an empty page', () => {
  const steps = notebookPath({
    binder: null,
    notebook: { id: 'n1', name: 'Loose binder' },
    section: { id: 's1', name: 'Notes' },
    page: { id: 'p1', name: '' },
  });
  assert.deepEqual(steps.map((s) => s.kind), ['book', 'section', 'page']);
  assert.equal(steps[2].name, 'Untitled page');
  assert.deepEqual(notebookPath(), []);
});
