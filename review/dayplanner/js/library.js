// Unified Syncraft library helpers for the day planner mockup.
// The data shape follows the Syncraft store: binders (shelves), notebooks
// (binders), sections (folders) and pages (boards) with notes (cards), plus
// inbox, links (strings), deleted and activity. Every helper accepts malformed
// or partial data and returns a safe, normalized view.

const SAFE_ID = /^[A-Za-z0-9_.:-]{1,80}$/;

function text(value, max = 200) {
  return String(value == null ? '' : value).replace(/\s+/g, ' ').trim().slice(0, max);
}

function rawText(value, max = 4000) {
  return String(value == null ? '' : value).trim().slice(0, max);
}

function firstLine(value) {
  const line = String(value == null ? '' : value)
    .split(/\r?\n/)
    .map((part) => part.replace(/\s+/g, ' ').trim())
    .find(Boolean) || '';
  return line.slice(0, 160);
}

function idOf(value, prefix, index, seen) {
  let id = typeof value === 'string' ? value.trim() : '';
  if (!SAFE_ID.test(id)) id = '';
  if (!id) id = `${prefix}-${index + 1}`;
  const base = id;
  let n = index + 2;
  while (seen.has(id)) {
    id = `${base}-${n}`;
    n += 1;
  }
  seen.add(id);
  return id;
}

function timeOf(value) {
  if (typeof value !== 'string' || !value.trim()) return '';
  const valueText = value.trim().slice(0, 40);
  return Number.isNaN(Date.parse(valueText)) ? '' : valueText;
}

function cleanTags(raw) {
  const list = Array.isArray(raw) ? raw : String(raw == null ? '' : raw).split(',');
  const out = [];
  const seen = new Set();
  for (const item of list) {
    const tag = text(item, 24);
    const key = tag.toLowerCase();
    if (!tag || seen.has(key)) continue;
    seen.add(key);
    out.push(tag);
    if (out.length >= 8) break;
  }
  return out;
}

// A due date is a real calendar day in YYYY-MM-DD form, or empty.
export function cleanDue(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value == null ? '' : value).trim());
  if (!match) return '';
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const d = new Date(year, month - 1, day, 12);
  return d.getFullYear() === year && d.getMonth() === month - 1 && d.getDate() === day ? match[0] : '';
}

function cleanTodos(raw) {
  const list = Array.isArray(raw) ? raw : [];
  const out = [];
  for (const item of list) {
    const label = text(item && typeof item === 'object' ? item.text : item, 160);
    if (!label) continue;
    out.push({
      text: label,
      done: Boolean(item && typeof item === 'object' && item.done),
      due: cleanDue(item && typeof item === 'object' ? item.due : ''),
    });
    if (out.length >= 40) break;
  }
  return out;
}

function cleanList(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.items)) return null;
  const items = raw.items
    .filter((item) => item && typeof item === 'object')
    .map((item, i) => ({
      ...item,
      id: text(item.id, 60) || `item-${i + 1}`,
      text: text(item.text, 240),
      done: Boolean(item.done),
      due: cleanDue(item.due),
    }))
    .filter((item) => item.text);
  return items.length ? { ...raw, items } : null;
}

function cleanDoc(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.sections)) return null;
  const sections = raw.sections
    .filter((section) => section && typeof section === 'object')
    .map((section, i) => ({
      ...section,
      id: text(section.id, 60) || `section-${i + 1}`,
      kind: text(section.kind, 16) || 'p',
      text: rawText(section.text, 2000),
      checked: Boolean(section.checked),
    }));
  return sections.length ? { ...raw, sections } : null;
}

function cleanCapture(raw) {
  if (!raw || typeof raw !== 'object') return null;
  return {
    ...raw,
    type: text(raw.type, 24) || 'Note',
    form: text(raw.form, 24),
    linkId: raw.linkId ? text(raw.linkId, 80) : null,
    linkLabel: text(raw.linkLabel, 160),
    linkKind: text(raw.linkKind, 24),
    fileName: text(raw.fileName, 160),
    mime: text(raw.mime, 80),
  };
}

function normalizeCard(raw, index, seen, fallbackAt = '') {
  if (!raw || typeof raw !== 'object') return null;
  const cls = raw.class === 'index' ? 'index' : 'note';
  const kind = raw.kind === 'list' ? 'list' : raw.kind === 'doc' ? 'doc' : 'note';
  const title = text(raw.title, 160)
    || firstLine(raw.text)
    || text(raw.capture && raw.capture.fileName, 160)
    || (cls === 'index' ? 'Untitled group' : 'Untitled card');
  const createdAt = timeOf(raw.createdAt) || fallbackAt;
  const updatedAt = timeOf(raw.updatedAt) || createdAt;
  const rested = Number(raw.restedAt);
  return {
    ...raw,
    id: idOf(raw.id, 'card', index, seen),
    title,
    class: cls,
    kind,
    text: rawText(raw.text, 4000),
    info: text(raw.info, 2000),
    subcategory: text(raw.subcategory, 80) || 'General',
    tags: cleanTags(raw.tags),
    todos: cleanTodos(raw.todos),
    list: cleanList(raw.list),
    doc: cleanDoc(raw.doc),
    capture: cleanCapture(raw.capture),
    parentId: typeof raw.parentId === 'string' && raw.parentId.trim() ? raw.parentId.trim().slice(0, 80) : null,
    restedAt: Number.isFinite(rested) && rested > 0 ? rested : null,
    createdAt,
    updatedAt,
    stage: text(raw.stage, 24),
  };
}

function laterTime(a, b) {
  const left = timeOf(a);
  const right = timeOf(b);
  if (!left) return right;
  if (!right) return left;
  return Date.parse(right) > Date.parse(left) ? right : left;
}

export function normalizeLibrary(raw, fallback) {
  const source = raw && typeof raw === 'object'
    ? raw
    : fallback && typeof fallback === 'object'
      ? fallback
      : {};

  const shelfSeen = new Set();
  const shelves = (Array.isArray(source.binders) ? source.binders : [])
    .filter((item) => item && typeof item === 'object')
    .map((item, i) => ({
      ...item,
      id: idOf(item.id, 'shelf', i, shelfSeen),
      name: text(item.name, 80) || 'Untitled shelf',
      color: text(item.color, 24),
      note: text(item.note, 200),
    }));

  const binderSeen = new Set();
  const folderSeen = new Set();
  const pageSeen = new Set();
  const cardSeen = new Set();
  const notebooks = (Array.isArray(source.notebooks) ? source.notebooks : [])
    .filter((item) => item && typeof item === 'object')
    .map((book, bi) => {
      const sections = (Array.isArray(book.sections) ? book.sections : [])
        .filter((item) => item && typeof item === 'object')
        .map((section, si) => {
          const pages = (Array.isArray(section.pages) ? section.pages : [])
            .filter((item) => item && typeof item === 'object')
            .map((page, pi) => {
              const pageAt = timeOf(page.updatedAt);
              const notes = (Array.isArray(page.notes) ? page.notes : [])
                .filter((item) => item && typeof item === 'object')
                .map((note, ni) => normalizeCard(note, ni, cardSeen, pageAt))
                .filter(Boolean);
              const cardAt = notes.reduce((latest, note) => laterTime(latest, note.updatedAt), '');
              const links = (Array.isArray(page.links) ? page.links : [])
                .filter((link) => link && typeof link === 'object')
                .map((link, li) => ({
                  ...link,
                  id: text(link.id, 60) || `link-${li + 1}`,
                  from: text(link.from, 80),
                  to: text(link.to, 80),
                }));
              return {
                ...page,
                id: idOf(page.id, 'board', pi, pageSeen),
                name: text(page.name, 100) || 'Untitled board',
                updatedAt: laterTime(pageAt, cardAt),
                notes,
                links,
              };
            });
          return {
            ...section,
            id: idOf(section.id, 'folder', si, folderSeen),
            name: text(section.name, 100) || 'Untitled folder',
            pages,
          };
        });
      return {
        ...book,
        id: idOf(book.id, 'binder', bi, binderSeen),
        name: text(book.name, 100) || 'Untitled binder',
        color: text(book.color, 24) || '#6fb3ff',
        binderId: typeof book.binderId === 'string' && book.binderId.trim() ? book.binderId.trim().slice(0, 80) : null,
        sections,
      };
    });

  const inboxRaw = source.inbox && typeof source.inbox === 'object' ? source.inbox : {};
  const inboxNotes = (Array.isArray(inboxRaw.notes) ? inboxRaw.notes : [])
    .filter((item) => item && typeof item === 'object')
    .map((note, i) => normalizeCard(note, i, cardSeen, timeOf(inboxRaw.updatedAt)))
    .filter(Boolean);

  const deleted = (Array.isArray(source.deleted) ? source.deleted : [])
    .filter((item) => item && typeof item === 'object')
    .slice(-50)
    .map((item, i) => ({
      ...item,
      id: text(item.id, 60) || `deleted-${i + 1}`,
      at: timeOf(item.at),
      kind: text(item.kind, 20) || 'card',
      label: text(item.label, 160) || 'Deleted item',
    }));

  const activity = (Array.isArray(source.activity) ? source.activity : [])
    .filter((item) => item && typeof item === 'object')
    .slice(-50)
    .map((item, i) => ({
      ...item,
      id: text(item.id, 60) || `activity-${i + 1}`,
      at: timeOf(item.at),
      kind: text(item.kind, 20) || 'card',
      label: text(item.label, 160) || 'Library change',
    }));

  return {
    ...source,
    binders: shelves,
    notebooks,
    inbox: { ...inboxRaw, notes: inboxNotes },
    deleted,
    activity,
  };
}

export function cardChecklist(card) {
  const checks = [];
  for (const todo of Array.isArray(card && card.todos) ? card.todos : []) {
    if (todo && text(todo.text, 160)) checks.push({ text: text(todo.text, 160), done: Boolean(todo.done), due: cleanDue(todo.due) });
  }
  const items = card && card.list && Array.isArray(card.list.items) ? card.list.items : [];
  for (const item of items) {
    if (item && text(item.text, 240)) checks.push({ text: text(item.text, 240), done: Boolean(item.done), due: cleanDue(item.due) });
  }
  const done = checks.filter((item) => item.done).length;
  return {
    total: checks.length,
    done,
    open: checks.length - done,
    next: (checks.find((item) => !item.done) || {}).text || '',
    items: checks,
  };
}

export function cardTypeLabel(card) {
  if (!card) return 'Card';
  if (card.class === 'index') return 'Group';
  if (card.capture && card.capture.type) return card.capture.type;
  if (card.kind === 'list') return 'List';
  if (card.kind === 'doc') return 'Document';
  return 'Note';
}

export function cardFormLabel(card) {
  if (!card) return '';
  if (card.class === 'index') return 'Group';
  if (card.capture && card.capture.form) return card.capture.form;
  if (card.kind === 'list') return 'Outline';
  if (card.kind === 'doc') return 'Collection';
  return 'Idea';
}

// Edit the title or creation day of a card. Returns a normalized library copy,
// or null when the card does not exist.
export function updateLibraryCard(rawLib, cardId, patch = {}) {
  if (!cardId) return null;
  const data = normalizeLibrary(rawLib);
  let found = false;
  const apply = (card) => {
    if (!card || card.id !== cardId) return false;
    if (typeof patch.title === 'string' && patch.title.trim()) card.title = text(patch.title, 160);
    const created = timeOf(patch.createdAt);
    if (created) card.createdAt = created;
    card.updatedAt = new Date().toISOString();
    found = true;
    return true;
  };
  for (const book of data.notebooks) {
    for (const section of book.sections) {
      for (const page of section.pages) {
        for (const card of page.notes) {
          if (apply(card)) page.updatedAt = card.updatedAt;
        }
      }
    }
  }
  for (const card of data.inbox.notes) apply(card);
  return found ? data : null;
}

export function cardSnippet(card, max = 150) {
  if (!card) return '';
  let source = card.info || card.text || '';
  if (!source && card.doc && Array.isArray(card.doc.sections)) {
    source = card.doc.sections.map((section) => section.text).filter(Boolean).join(' ');
  }
  if (!source && card.list && Array.isArray(card.list.items)) {
    source = card.list.items.map((item) => item.text).filter(Boolean).join(', ');
  }
  if (!source && card.capture && card.capture.linkLabel) source = card.capture.linkLabel;
  return text(source, max);
}

function bump(map, key) {
  const label = text(key, 40);
  if (!label) return;
  map.set(label, (map.get(label) || 0) + 1);
}

function rowsOf(map) {
  return Array.from(map.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

export function librarySummary(rawLib) {
  const data = normalizeLibrary(rawLib);
  let folders = 0;
  let boards = 0;
  let boardCards = 0;
  let cards = 0;
  let groups = 0;
  let links = 0;
  let resting = 0;
  let checksTotal = 0;
  let checksDone = 0;
  let lists = 0;
  let docs = 0;
  let updatedAt = '';
  const tagMap = new Map();
  const tagDisplay = new Map();
  const typeMap = new Map();
  const formMap = new Map();

  const visit = (card, isInbox) => {
    if (card.class === 'index') {
      groups += 1;
    } else {
      cards += 1;
      if (!isInbox) boardCards += 1;
      if (card.kind === 'list') lists += 1;
      if (card.kind === 'doc') docs += 1;
      const checks = cardChecklist(card);
      checksTotal += checks.total;
      checksDone += checks.done;
    }
    if (card.restedAt) resting += 1;
    for (const tag of card.tags) {
      const key = tag.toLowerCase();
      tagMap.set(key, (tagMap.get(key) || 0) + 1);
      if (!tagDisplay.has(key)) tagDisplay.set(key, tag);
    }
    bump(typeMap, cardTypeLabel(card));
    bump(formMap, cardFormLabel(card));
    updatedAt = laterTime(updatedAt, card.updatedAt);
  };

  for (const book of data.notebooks) {
    for (const section of book.sections) {
      for (const page of section.pages) {
        boards += 1;
        links += page.links.length;
        updatedAt = laterTime(updatedAt, page.updatedAt);
        for (const card of page.notes) visit(card, false);
      }
      folders += 1;
    }
  }
  for (const card of data.inbox.notes) visit(card, true);

  const tagRows = Array.from(tagMap.entries())
    .map(([key, count]) => ({ tag: tagDisplay.get(key) || key, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));

  return {
    shelves: data.binders.length,
    binders: data.notebooks.length,
    folders,
    boards,
    pages: boards,
    boardCards,
    cards,
    groups,
    inbox: data.inbox.notes.length,
    resting,
    links,
    deleted: data.deleted.length,
    activity: data.activity.length,
    checksTotal,
    checksDone,
    checksOpen: checksTotal - checksDone,
    tags: tagRows,
    tagCount: tagRows.length,
    types: rowsOf(typeMap),
    forms: rowsOf(formMap),
    lists,
    docs,
    updatedAt,
  };
}

function boardRow(page) {
  let cards = 0;
  let groups = 0;
  let checksOpen = 0;
  let checksTotal = 0;
  let resting = 0;
  for (const card of page.notes) {
    if (card.restedAt) resting += 1;
    if (card.class === 'index') {
      groups += 1;
      continue;
    }
    cards += 1;
    const checks = cardChecklist(card);
    checksOpen += checks.open;
    checksTotal += checks.total;
  }
  return {
    id: page.id,
    name: page.name,
    updatedAt: page.updatedAt,
    cardCount: cards,
    groupCount: groups,
    checksOpen,
    checksTotal,
    resting,
    linkCount: page.links.length,
  };
}

function sumRows(rows) {
  const totals = { boards: 0, cards: 0, groups: 0, checksOpen: 0, checksTotal: 0, resting: 0, links: 0 };
  for (const row of rows) {
    totals.boards += row.counts.boards;
    totals.cards += row.counts.cards;
    totals.groups += row.counts.groups;
    totals.checksOpen += row.counts.checksOpen;
    totals.checksTotal += row.counts.checksTotal;
    totals.resting += row.counts.resting;
    totals.links += row.counts.links;
  }
  return totals;
}

function folderRow(section) {
  const boards = section.pages.map(boardRow);
  const counts = sumRows(boards.map((board) => ({
    counts: {
      boards: 1,
      cards: board.cardCount,
      groups: board.groupCount,
      checksOpen: board.checksOpen,
      checksTotal: board.checksTotal,
      resting: board.resting,
      links: board.linkCount,
    },
  })));
  return { id: section.id, name: section.name, boards, counts };
}

function binderRow(book) {
  const folders = book.sections.map(folderRow);
  const counts = sumRows(folders);
  counts.folders = folders.length;
  return {
    id: book.id,
    name: book.name,
    color: book.color,
    binderId: book.binderId,
    folders,
    counts,
  };
}

export function libraryStructure(rawLib) {
  const data = normalizeLibrary(rawLib);
  const shelfIds = new Set(data.binders.map((shelf) => shelf.id));
  const shelves = data.binders.map((shelf) => {
    const binders = data.notebooks
      .filter((book) => book.binderId === shelf.id)
      .map(binderRow);
    const counts = sumRows(binders);
    counts.binders = binders.length;
    return {
      id: shelf.id,
      name: shelf.name,
      color: shelf.color,
      note: shelf.note,
      binders,
      counts,
    };
  });
  const looseBinders = data.notebooks
    .filter((book) => !book.binderId || !shelfIds.has(book.binderId))
    .map(binderRow);
  return { shelves, looseBinders };
}

export function libraryCards(rawLib, filter = 'all', limit = 24) {
  const data = normalizeLibrary(rawLib);
  const shelfById = new Map(data.binders.map((shelf) => [shelf.id, shelf]));
  const rows = [];

  const push = (card, pathParts, meta) => {
    if (card.class === 'index') return;
    const checks = cardChecklist(card);
    rows.push({
      ...card,
      ...meta,
      path: pathParts.filter(Boolean).join(' / '),
      checkTotal: checks.total,
      checkDone: checks.done,
      checkOpen: checks.open,
      nextTask: checks.next,
      typeLabel: cardTypeLabel(card),
      formLabel: cardFormLabel(card),
      snippet: cardSnippet(card, 160),
    });
  };

  for (const book of data.notebooks) {
    const shelf = book.binderId ? shelfById.get(book.binderId) : null;
    for (const section of book.sections) {
      for (const page of section.pages) {
        for (const card of page.notes) {
          const linkCount = page.links.filter((link) => link.from === card.id || link.to === card.id).length;
          push(card, [shelf && shelf.name, book.name, section.name, page.name], {
            isInbox: false,
            pageId: page.id,
            pageName: page.name,
            folderName: section.name,
            binderName: book.name,
            shelfName: shelf ? shelf.name : '',
            linkCount,
          });
        }
      }
    }
  }
  for (const card of data.inbox.notes) {
    push(card, ['Inbox'], {
      isInbox: true,
      pageId: null,
      pageName: 'Inbox',
      folderName: '',
      binderName: '',
      shelfName: '',
      linkCount: 0,
    });
  }

  rows.sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''))
    || a.path.localeCompare(b.path)
    || a.title.localeCompare(b.title));

  const key = String(filter || 'all');
  let out = rows;
  if (key === 'todo') out = rows.filter((row) => row.checkOpen > 0);
  else if (key === 'resting') out = rows.filter((row) => Boolean(row.restedAt));
  else if (key === 'inbox') out = rows.filter((row) => row.isInbox);

  const max = Number(limit);
  if (Number.isFinite(max) && max > 0) out = out.slice(0, Math.floor(max));
  return out;
}

// Check items with the source list and index, so the UI can toggle one item.
export function cardCheckItems(card) {
  const out = [];
  const todos = Array.isArray(card && card.todos) ? card.todos : [];
  todos.forEach((todo, index) => {
    const label = todo && text(todo.text, 160);
    if (label) out.push({ source: 'todos', index, text: label, done: Boolean(todo.done), due: cleanDue(todo.due) });
  });
  const items = card && card.list && Array.isArray(card.list.items) ? card.list.items : [];
  items.forEach((item, index) => {
    const label = item && text(item.text, 240);
    if (label) out.push({ source: 'list', index, text: label, done: Boolean(item.done), due: cleanDue(item.due) });
  });
  return out;
}

// To-dos and checklist items from every library card, newest card first.
// By default only open items return. Pass includeDone to keep checked items.
export function libraryTodoItems(rawLib, limit, includeDone = false) {
  const out = [];
  for (const card of libraryCards(rawLib, 'all', 0)) {
    for (const item of cardCheckItems(card)) {
      if (item.done && !includeDone) continue;
      out.push({
        cardId: card.id,
        cardTitle: card.title,
        path: card.path,
        isInbox: Boolean(card.isInbox),
        text: item.text,
        done: Boolean(item.done),
        due: item.due,
        source: item.source,
        index: item.index,
      });
    }
  }
  const max = Number(limit);
  return Number.isFinite(max) && max > 0 ? out.slice(0, Math.floor(max)) : out;
}

// Loose notes and scraps: cards that sit alone on a board or in the inbox,
// are not resting, are not checklists, and were not captured as a to-do.
export function libraryLooseNotes(rawLib) {
  return libraryCards(rawLib, 'all', 0)
    .filter((row) => !row.parentId && !row.restedAt && row.kind !== 'list' && !(row.capture && row.capture.type === 'To-do'));
}

// Checklists: loose cards of kind list, with their check items and progress.
export function libraryChecklists(rawLib) {
  return libraryCards(rawLib, 'all', 0)
    .filter((row) => row.kind === 'list' && !row.parentId && !row.restedAt)
    .map((row) => ({ ...row, items: cardCheckItems(row) }));
}

// Toggle one to-do or checklist item. Returns a normalized library copy with
// the changed card and item, or null when the card or item does not exist.
export function toggleLibraryCheck(rawLib, cardId, source, index) {
  const data = normalizeLibrary(rawLib);
  const i = Math.round(Number(index));
  if (!cardId || !Number.isFinite(i) || i < 0) return null;
  let target = null;
  const visit = (card) => {
    if (!target && card && card.id === cardId) target = card;
  };
  for (const book of data.notebooks) for (const section of book.sections) for (const page of section.pages) for (const card of page.notes) visit(card);
  for (const card of data.inbox.notes) visit(card);
  if (!target) return null;
  const list = source === 'list' ? (target.list && target.list.items) : target.todos;
  const item = Array.isArray(list) ? list[i] : null;
  if (!item) return null;
  item.done = !item.done;
  target.updatedAt = new Date().toISOString();
  return { library: data, card: target, item: { text: item.text, done: item.done, due: cleanDue(item.due) } };
}

// Add a loose card to the Syncraft inbox. Returns the normalized library and
// the new card, with a safe unique id.
export function addLibraryInboxCard(rawLib, draft = {}, now = new Date().toISOString()) {
  const data = normalizeLibrary(rawLib);
  const used = new Set();
  for (const book of data.notebooks) for (const section of book.sections) for (const page of section.pages) for (const card of page.notes) used.add(card.id);
  for (const card of data.inbox.notes) used.add(card.id);
  let base = text(draft.id, 60);
  if (!SAFE_ID.test(base)) base = 'card-new';
  let id = base;
  let n = 2;
  while (used.has(id)) { id = `${base}-${n}`; n += 1; }
  const kind = draft.kind === 'list' ? 'list' : draft.kind === 'doc' ? 'doc' : 'note';
  const title = text(draft.title, 160) || 'Untitled note';
  // Make the new card the newest one, so it shows first even when the seed
  // cards have later times on the same day.
  let stamp = timeOf(now) || new Date().toISOString();
  let newest = 0;
  for (const book of data.notebooks) for (const section of book.sections) for (const page of section.pages) for (const card of page.notes) newest = Math.max(newest, Date.parse(card.updatedAt) || 0);
  for (const card of data.inbox.notes) newest = Math.max(newest, Date.parse(card.updatedAt) || 0);
  if (Date.parse(stamp) <= newest) stamp = new Date(newest + 1000).toISOString();
  const card = {
    id,
    class: 'note',
    kind,
    title,
    text: rawText(draft.text, 4000),
    info: text(draft.info, 2000),
    subcategory: text(draft.subcategory, 80) || 'General',
    tags: cleanTags(draft.tags),
    todos: cleanTodos(draft.todos),
    list: cleanList(draft.list) || (kind === 'list' ? { items: [] } : null),
    doc: cleanDoc(draft.doc),
    capture: cleanCapture(draft.capture),
    parentId: null,
    restedAt: null,
    createdAt: stamp,
    updatedAt: stamp,
    stage: 'idea',
  };
  data.inbox.notes.unshift(card);
  data.inbox.updatedAt = stamp;
  data.activity.push({ id: `activity-${stamp}-${data.activity.length}`, at: stamp, kind: 'card', label: `Added “${title}”` });
  const library = normalizeLibrary(data);
  const added = library.inbox.notes.find((item) => item.id === id) || card;
  return { library, card: added };
}

// Folders with their boards, in shelf order. Used to promote an Inbox scrap
// to a board in a folder.
export function libraryFolderBoards(rawLib) {
  const data = normalizeLibrary(rawLib);
  const shelfName = new Map(data.binders.map((shelf) => [shelf.id, shelf.name]));
  const out = [];
  for (const book of data.notebooks) {
    const shelf = book.binderId ? shelfName.get(book.binderId) : '';
    for (const section of book.sections) {
      const folderPath = [shelf, book.name, section.name].filter(Boolean).join(' / ');
      const boards = section.pages.map((page) => ({
        id: page.id,
        name: page.name,
        path: [shelf, book.name, section.name, page.name].filter(Boolean).join(' / '),
      }));
      out.push({ id: section.id, name: section.name, path: folderPath, boards });
    }
  }
  return out;
}

// Move a card from the Inbox to one of the boards. Returns the normalized
// library with the card and its new board, or null when nothing moved.
export function promoteInboxCard(rawLib, cardId, boardId) {
  const data = normalizeLibrary(rawLib);
  const card = data.inbox.notes.find((item) => item.id === cardId);
  if (!card || !boardId) return null;
  const shelfName = new Map(data.binders.map((shelf) => [shelf.id, shelf.name]));
  let targetPage = null;
  let targetPath = '';
  for (const book of data.notebooks) {
    const shelf = book.binderId ? shelfName.get(book.binderId) : '';
    for (const section of book.sections) {
      for (const page of section.pages) {
        if (page.id === boardId) {
          targetPage = page;
          targetPath = [shelf, book.name, section.name, page.name].filter(Boolean).join(' / ');
        }
      }
    }
  }
  if (!targetPage) return null;
  const stamp = new Date().toISOString();
  data.inbox.notes = data.inbox.notes.filter((item) => item.id !== cardId);
  data.inbox.updatedAt = stamp;
  card.parentId = null;
  card.updatedAt = stamp;
  targetPage.notes.unshift(card);
  targetPage.updatedAt = stamp;
  data.activity.push({ id: `activity-${stamp}-${data.activity.length}`, at: stamp, kind: 'card', label: `Promoted “${card.title}” to ${targetPage.name}` });
  return { library: data, card, page: { id: targetPage.id, name: targetPage.name, path: targetPath } };
}

// Turn a loose note into a checklist. Existing to-dos become checklist items.
// A note without to-dos turns its non-empty text lines into open items.
export function convertCardToChecklist(rawLib, cardId) {
  const data = normalizeLibrary(rawLib);
  let card = null;
  let page = null;
  for (const book of data.notebooks) {
    for (const section of book.sections) {
      for (const p of section.pages) {
        const found = p.notes.find((item) => item.id === cardId);
        if (found) { card = found; page = p; }
      }
    }
  }
  if (!card) card = data.inbox.notes.find((item) => item.id === cardId) || null;
  if (!card) return null;
  if (card.class === 'index') return null;
  if (card.kind === 'list') return { library: data, card, converted: false };
  const items = [];
  const pushItem = (label, done, due) => {
    const line = text(label, 240);
    if (!line || items.length >= 60) return;
    items.push({ id: `item-${items.length + 1}`, text: line, done: Boolean(done), due: cleanDue(due) });
  };
  const todos = Array.isArray(card.todos) ? card.todos : [];
  if (todos.length) {
    for (const todo of todos) pushItem(todo && todo.text, todo && todo.done, todo && todo.due);
  } else {
    const source = card.text || card.info || cardSnippet(card, 2000);
    for (const rawLine of String(source || '').split(/\r?\n/)) {
      let line = rawLine.trim().replace(/^[-*•]\s+/, '');
      let done = false;
      const mark = /^\[(x|X| )\]\s*(.*)$/.exec(line);
      if (mark) {
        done = mark[1].toLowerCase() === 'x';
        line = mark[2].trim();
      }
      pushItem(line, done, '');
    }
  }
  const stamp = new Date().toISOString();
  card.kind = 'list';
  card.list = items.length ? { items } : null;
  card.todos = [];
  card.capture = card.capture
    ? { ...card.capture, type: 'Checklist', form: 'Outline' }
    : { type: 'Checklist', form: 'Outline', linkId: null, linkLabel: '', linkKind: '', fileName: '', mime: '' };
  card.updatedAt = stamp;
  if (page) page.updatedAt = stamp;
  else data.inbox.updatedAt = stamp;
  data.activity.push({ id: `activity-${stamp}-${data.activity.length}`, at: stamp, kind: 'card', label: `Turned “${card.title}” into a checklist` });
  return { library: data, card, converted: true };
}

// The Syncraft ladder, from small to big. Workbench is the whole library.
// Resting is a filter, not a size, so it has no rung.
export const LIB_LADDER = [
  { key: 'workbench', label: 'Workbench', rung: 0, color: '#ffd166', size: 'The whole library' },
  { key: 'boards', label: 'Boards', rung: 3, color: '#8ad07a', size: 'One page and its cards' },
  { key: 'loose', label: 'Loose', rung: 1, color: '#ffd166', size: 'One idea on a board' },
  { key: 'groups', label: 'Groups', rung: 2, color: '#f4a7b9', size: 'Ideas under one name' },
  { key: 'folders', label: 'Folders', rung: 4, color: '#6fb3ff', size: 'A group of boards' },
  { key: 'binders', label: 'Binders', rung: 5, color: '#ef6f6c', size: 'A group of folders' },
  { key: 'shelves', label: 'Shelves', rung: 6, color: '#ffd166', size: 'A row of binders' },
  { key: 'resting', label: 'Resting', rung: 0, color: '#9aa0aa', size: 'Work set to rest' },
];

// Build the rows for each ladder step in one pass. The day planner uses the
// counts on the top tiles and the lists inside the Syncraft library block.
export function libraryLadder(rawLib) {
  const data = normalizeLibrary(rawLib);
  const summary = librarySummary(data);
  const shelfName = new Map(data.binders.map((shelf) => [shelf.id, shelf.name]));
  const shelves = [];
  const binders = [];
  const folders = [];
  const boards = [];
  const groups = [];
  const loose = [];
  const resting = [];

  const addCard = (card, path, kidsById) => {
    const typeLabel = cardTypeLabel(card);
    const checks = cardChecklist(card);
    const detail = cardSnippet(card, 140) || card.info || '';
    if (card.class === 'index') {
      const kids = kidsById ? (kidsById.get(card.id) || 0) : 0;
      groups.push({
        id: card.id,
        title: card.title,
        path,
        meta: `${card.subcategory || 'General'} · ${kids} ${kids === 1 ? 'card' : 'cards'}`,
        detail,
        color: '#f4a7b9',
      });
    } else if (!card.parentId) {
      loose.push({
        id: card.id,
        title: card.title,
        path,
        meta: [typeLabel, checks.total ? `${checks.done}/${checks.total} to-dos` : '', card.restedAt ? 'Resting' : ''].filter(Boolean).join(' · '),
        detail,
        color: card.restedAt ? '#9aa0aa' : '#ffd166',
        createdAt: card.createdAt || '',
        updatedAt: card.updatedAt || card.createdAt || '',
        restedAt: card.restedAt || null,
        checkOpen: checks.open,
        checkTotal: checks.total,
        checkDone: checks.done,
        isLoose: true,
      });
    }
    if (card.restedAt) {
      resting.push({
        id: card.id,
        title: card.title,
        path,
        meta: `${typeLabel} · Resting`,
        detail,
        color: '#9aa0aa',
      });
    }
  };

  for (const shelf of data.binders) {
    const shelfBinders = data.notebooks.filter((book) => book.binderId === shelf.id);
    let boardCount = 0;
    let cardCount = 0;
    for (const book of shelfBinders) {
      for (const section of book.sections) {
        for (const page of section.pages) {
          boardCount += 1;
          cardCount += page.notes.filter((card) => card.class !== 'index').length;
        }
      }
    }
    shelves.push({
      id: shelf.id,
      title: shelf.name,
      path: shelf.note || 'Shelf',
      meta: `${shelfBinders.length} ${shelfBinders.length === 1 ? 'binder' : 'binders'} · ${boardCount} boards · ${cardCount} cards`,
      detail: shelf.note || '',
      color: shelf.color || '#ffd166',
    });
  }

  for (const book of data.notebooks) {
    const shelf = book.binderId ? shelfName.get(book.binderId) : '';
    let bookBoards = 0;
    let bookCards = 0;
    for (const section of book.sections) {
      const sectionBoards = section.pages.length;
      let sectionCards = 0;
      for (const page of section.pages) {
        const path = [shelf, book.name, section.name].filter(Boolean).join(' / ');
        const pageCards = page.notes.filter((card) => card.class !== 'index');
        sectionCards += pageCards.length;
        const kidsById = new Map();
        for (const card of page.notes) {
          if (card.parentId) kidsById.set(card.parentId, (kidsById.get(card.parentId) || 0) + 1);
        }
        boards.push({
          id: page.id,
          title: page.name,
          path,
          meta: `${pageCards.length} ${pageCards.length === 1 ? 'card' : 'cards'}`,
          detail: page.updatedAt ? `Last change ${page.updatedAt.slice(0, 10)}` : '',
          color: '#8ad07a',
        });
        for (const card of page.notes) addCard(card, `${path} / ${page.name}`, kidsById);
      }
      bookBoards += sectionBoards;
      bookCards += sectionCards;
      folders.push({
        id: section.id,
        title: section.name,
        path: [shelf, book.name].filter(Boolean).join(' / '),
        meta: `${sectionBoards} boards · ${sectionCards} cards`,
        detail: '',
        color: '#6fb3ff',
      });
    }
    binders.push({
      id: book.id,
      title: book.name,
      path: shelf ? `Shelf · ${shelf}` : 'No shelf',
      meta: `${book.sections.length} folders · ${bookBoards} boards · ${bookCards} cards`,
      detail: shelf ? '' : 'Loose binder',
      color: book.color || '#ef6f6c',
    });
  }

  const inboxKids = new Map();
  for (const card of data.inbox.notes) {
    if (card.parentId) inboxKids.set(card.parentId, (inboxKids.get(card.parentId) || 0) + 1);
  }
  for (const card of data.inbox.notes) addCard(card, 'Inbox', inboxKids);

  const total = data.binders.length + data.notebooks.length + folders.length + boards.length + summary.cards + groups.length;
  return {
    counts: {
      workbench: total,
      boards: boards.length,
      loose: loose.length,
      groups: groups.length,
      folders: folders.length,
      binders: binders.length,
      shelves: shelves.length,
      resting: resting.length,
    },
    lists: { boards, loose, groups, folders, binders, shelves, resting },
  };
}

// Remove a card from its board or the Inbox. Returns a normalized library copy,
// or null when the card does not exist.
export function removeLibraryCard(rawLib, cardId) {
  if (!cardId) return null;
  const data = normalizeLibrary(rawLib);
  const stamp = new Date().toISOString();
  const removeLog = (card) => {
    data.activity.push({ id: `activity-${stamp}-${data.activity.length}`, at: stamp, kind: 'card', label: `Deleted “${card.title}”` });
  };
  let found = false;
  for (const book of data.notebooks) {
    for (const section of book.sections) {
      for (const page of section.pages) {
        const at = page.notes.findIndex((card) => card && card.id === cardId);
        if (at < 0) continue;
        const [card] = page.notes.splice(at, 1);
        page.updatedAt = stamp;
        removeLog(card);
        found = true;
        break;
      }
      if (found) break;
    }
    if (found) break;
  }
  if (!found) {
    const at = data.inbox.notes.findIndex((card) => card && card.id === cardId);
    if (at >= 0) {
      const [card] = data.inbox.notes.splice(at, 1);
      data.inbox.updatedAt = stamp;
      removeLog(card);
      found = true;
    }
  }
  return found ? normalizeLibrary(data) : null;
}
