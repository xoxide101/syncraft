// Know views for the day planner mockup: Notes, Grade calculator, Videos.

import { icon } from './icons.js?v=20261221a';
import {
  esc, clamp, dateKey, timeAgo, formatDayMonth, formatTime, moduleStats, letterGrade, overallAverage, ideaWhen,
} from './logic.js?v=20261221a';
import { ideaFactsHtml, ideaChecklistReadHtml } from './ideas.js?v=20261221a';
import {
  subjectOf, optionsSubjects, optionsAssessType, ASSESS_TYPES, pl, cut, subjChip,
} from './views-core.js?v=20261221a';
import { notePlainText, noteWordCount, noteCharCount, sortNotes } from './note-templates.js?v=20261221a';

/* ------------------------------------------------------------------- notes */

function notePlain(note) {
  return notePlainText(note && note.body);
}

export function filteredNotes(state, ui) {
  const q = String(ui.noteQuery || '').trim().toLowerCase();
  const tag = ui.noteTag && ui.noteTag !== '__all' ? ui.noteTag : null;
  return sortNotes((state.notes || []).filter((n) => {
    if (tag && !(n.tags || []).includes(tag)) return false;
    if (!q) return true;
    const linked = (state.ideas || [])
      .filter((i) => i && i.noteId === n.id)
      .map((i) => `${i.text || ''} ${i.where || ''} ${i.how || ''} ${i.why || ''} ${i.next || ''}`)
      .join(' ');
    return `${n.title || ''} ${(n.tags || []).join(' ')} ${notePlain(n)} ${linked}`.toLowerCase().includes(q);
  }));
}

function currentNoteId(state, ui) {
  const notes = state.notes || [];
  if (notes.some((n) => n.id === ui.noteId)) return ui.noteId;
  return (notes[0] && notes[0].id) || null;
}

export function notesListHtml(ctx) {
  const { state, ui } = ctx;
  const list = filteredNotes(state, ui);
  if (!list.length) {
    return `<div class="empty">${(state.notes || []).length ? 'No notes match your search or tag.' : 'No notes yet. Make your first one.'}</div>`;
  }
  const activeId = currentNoteId(state, ui);
  return list.map((n) => {
    const subj = subjectOf(state, n.subject);
    const snippet = cut(notePlain(n), 96) || 'No text yet';
    return `<button type="button" class="note-item${n.id === activeId ? ' on' : ''}${n.pin ? ' pinned' : ''}" data-act="note-select" data-id="${esc(n.id)}"${n.id === activeId ? ' aria-current="true"' : ''}>
      <h4>${n.pin ? `<span class="note-pin-badge" title="Pinned">${icon('bookmark', 11)} Pinned</span>` : ''}${esc(n.title || 'Untitled note')}</h4>
      <p>${esc(snippet)}</p>
      <div class="note-item-meta">
        <span class="subj"><span class="dot" style="--dot-color:${esc(subj.color)}"></span>${esc(subj.name)}</span>
        <span>${esc(timeAgo(n.updatedAt))}</span>
        ${(n.tags || []).slice(0, 2).map((t) => `<span class="tag-chip">${esc(t)}</span>`).join('')}
      </div>
    </button>`;
  }).join('');
}

const NOTE_TOOLS = [
  ['bold', '', '<b>B</b>', 'Bold'],
  ['italic', '', '<i>I</i>', 'Italic'],
  ['underline', '', '<u>U</u>', 'Underline'],
  ['strikeThrough', '', '<s>S</s>', 'Strikethrough'],
  ['sep', '', '', ''],
  ['formatBlock', 'h2', 'H2', 'Heading 2'],
  ['formatBlock', 'h3', 'H3', 'Heading 3'],
  ['formatBlock', 'p', '¶', 'Paragraph'],
  ['sep', '', '', ''],
  ['insertUnorderedList', '', '•', 'Bulleted list'],
  ['insertOrderedList', '', '1.', 'Numbered list'],
  ['formatBlock', 'blockquote', '❝', 'Quote'],
  ['formatBlock', 'pre', '&lt;/&gt;', 'Code block'],
  ['sep', '', '', ''],
  ['insertTable', '', '▦', 'Insert table'],
  ['insertChecklist', '', '☑', 'Insert checklist'],
  ['insertDivider', '', '―', 'Insert divider'],
  ['sep', '', '', ''],
  ['removeFormat', '', '✕', 'Clear formatting'],
];

export function noteToolbarHtml() {
  return `<div class="note-toolbar" role="toolbar" aria-label="Note formatting">
      ${NOTE_TOOLS.map(([cmd, value, html, title]) => (cmd === 'sep'
        ? '<span class="tb-sep" aria-hidden="true"></span>'
        : `<button type="button" data-cmd="${cmd}" data-value="${value}" title="${esc(title)}" aria-label="${esc(title)}">${html}</button>`)).join('')}
    </div>`;
}

export function noteEditorHtml(ctx) {
  const { state, ui } = ctx;
  const note = (state.notes || []).find((n) => n.id === currentNoteId(state, ui));
  if (!note) {
    return '<div class="empty">Pick a note on the left, or make a new one.</div>';
  }
  const updatedKey = dateKey(note.updatedAt);
  const paper = ['line', 'grid', 'table', 'graph'].includes(note.paper) ? note.paper : 'plain';
  const linkedIdeas = (state.ideas || []).filter((i) => i && i.noteId === note.id);
  const linkedHtml = linkedIdeas.length ? `<div class="note-sources">
      <div class="life-milestone-head"><span>Staged thoughts in this note</span><span>${linkedIdeas.length}</span></div>
      ${linkedIdeas.map((idea) => {
        const subj = idea.subject ? subjectOf(state, idea.subject) : null;
        return `<div class="note-source">
            <div class="note-source-head">
              <span class="idea-when">${icon('clock', 12)} ${esc(ideaWhen(idea, ctx.todayKey) || 'No time')}</span>
              ${subj ? `<span class="subj"><span class="dot" style="--dot-color:${esc(subj.color)}"></span>${esc(subj.name)}</span>` : ''}
            </div>
            <button type="button" class="item-open-btn" data-act="obj-open" data-object="idea" data-id="${esc(idea.id)}" title="View and edit thought"><b>${esc(idea.text)}</b></button>
            ${ideaFactsHtml(idea)}
            ${ideaChecklistReadHtml(idea)}
          </div>`;
      }).join('')}
    </div>` : '';
  return `<input class="note-title-input" id="note-title" value="${esc(note.title || '')}" placeholder="Note title" aria-label="Note title" maxlength="120" autocomplete="off" />
    <div class="note-meta-row">
      <select class="input small" id="note-subject" aria-label="Subject">${optionsSubjects(state, note.subject)}</select>
      <select class="input small" id="note-paper" aria-label="Paper style">${[['plain', 'Plain paper'], ['line', 'Lined'], ['grid', 'Grid'], ['table', 'Table'], ['graph', 'Graph']].map(([id, label]) => `<option value="${id}"${paper === id ? ' selected' : ''}>${label}</option>`).join('')}</select>
      ${(note.tags || []).map((t) => `<span class="tag-chip">${esc(t)}<button type="button" data-act="note-tag-del" data-tag="${esc(t)}" aria-label="Remove tag ${esc(t)}">${icon('close', 11)}</button></span>`).join('')}
      <form data-form="note-tag-add" class="form-row" style="gap:4px">
        <input class="input small" name="tag" placeholder="+ tag" aria-label="Add tag" maxlength="24" style="width:72px" />
      </form>
      <span class="note-save-state" id="note-saved">Auto-saved in this browser</span>
      <span style="margin-left:auto;display:flex;gap:6px;flex-wrap:wrap">
        <button type="button" class="btn small${note.pin ? ' on' : ''}" data-act="note-pin" data-id="${esc(note.id)}" aria-pressed="${note.pin ? 'true' : 'false'}" title="${note.pin ? 'Unpin this note' : 'Keep this note at the top of the list'}">${icon('bookmark', 13)} ${note.pin ? 'Pinned' : 'Pin'}</button>
        <button type="button" class="btn small" data-act="note-dup" data-id="${esc(note.id)}" title="Make a copy of this note">${icon('doc', 13)} Duplicate</button>
        <button type="button" class="btn small" data-act="obj-open" data-object="note" data-id="${esc(note.id)}" title="View and edit note details">${icon('edit', 13)} Details</button>
        <button type="button" class="btn small" data-act="note-syncraft" title="Put a copy of this note on a Syncraft board">${icon('link', 13)} Send to Syncraft</button>
        <button type="button" class="btn small danger" data-act="note-del" data-id="${esc(note.id)}">${icon('trash', 13)} Delete</button>
      </span>
    </div>
    ${noteToolbarHtml()}
    <div class="note-body note-paper-${paper}" id="note-body" contenteditable="true" spellcheck="true" role="textbox" aria-multiline="true" aria-label="Note body">${note.body || ''}</div>
    <p class="hint" style="margin-top:14px">Updated ${esc(formatDayMonth(updatedKey, true))} at ${esc(formatTime(note.updatedAt))} · ${esc(timeAgo(note.updatedAt))} · <span id="note-count">${noteWordCount(note.body)} ${noteWordCount(note.body) === 1 ? 'word' : 'words'} · ${noteCharCount(note.body)} characters</span></p>
    ${linkedHtml}`;
}

const NOTE_VIEWS = [['notebook', 'Notebook'], ['map', 'Map']];

// The Notes view the user picked: the Notebook (list and editor) or the Map
// (every note on one canvas, grouped by subject). Both read the same notes and
// the same selected note (ui.noteId), so a view switch keeps the note.
export function noteViewMode(ui) {
  return ui && ui.noteView === 'map' ? 'map' : 'notebook';
}

export function notesMapHtml(ctx) {
  const { state, ui } = ctx;
  const all = state.notes || [];
  const list = filteredNotes(state, ui);
  if (!list.length) {
    return `<div class="empty">${all.length ? 'No notes match your search or tag.' : 'No notes yet. Make your first one.'}</div>`;
  }
  const activeId = currentNoteId(state, ui);
  const groups = new Map();
  for (const n of list) {
    const subj = subjectOf(state, n.subject);
    const key = subj.id || 'general';
    if (!groups.has(key)) groups.set(key, { name: subj.name || 'General', color: subj.color || '#8b8171', notes: [] });
    groups.get(key).notes.push(n);
  }
  const cols = [...groups.values()].map((g) => {
    const cards = g.notes.map((n) => {
      const on = n.id === activeId;
      const linked = (state.ideas || []).filter((i) => i && i.noteId === n.id).length;
      const snippet = cut(notePlain(n), 110) || 'No text yet';
      return `<button type="button" class="note-map-card${on ? ' on' : ''}${n.pin ? ' pinned' : ''}" data-act="note-select" data-id="${esc(n.id)}" aria-pressed="${on ? 'true' : 'false'}" aria-label="${esc(n.title || 'Untitled note')}${on ? ' (selected)' : ''}">
          <span class="note-map-card-top">${n.pin ? `<span class="note-pin-badge">${icon('bookmark', 11)} Pinned</span>` : ''}${on ? '<span class="note-map-here">Selected</span>' : ''}</span>
          <b>${esc(n.title || 'Untitled note')}</b>
          <span class="note-map-snippet">${esc(snippet)}</span>
          <span class="note-map-meta">${(n.tags || []).slice(0, 3).map((t) => `<span class="tag-chip">${esc(t)}</span>`).join('')}${linked ? `<span class="note-map-link">${icon('link', 11)} ${pl(linked, 'staged thought')}</span>` : ''}</span>
        </button>`;
    }).join('');
    return `<section class="note-map-col" aria-label="${esc(g.name)} notes">
        <div class="note-map-col-head"><span class="subj"><span class="dot" style="--dot-color:${esc(g.color)}"></span>${esc(g.name)}</span><small>${pl(g.notes.length, 'note')}</small></div>
        <div class="note-map-cards">${cards}</div>
      </section>`;
  }).join('');
  // Keep the same selected note in the strip even when a search or tag hides
  // its card from the map.
  const active = all.find((n) => n.id === activeId) || list[0];
  const subj = subjectOf(state, active.subject);
  const linked = (state.ideas || []).filter((i) => i && i.noteId === active.id).length;
  const words = noteWordCount(active.body);
  const pick = `<div class="note-map-pick">
      <div class="note-map-pick-main">
        <span class="note-map-pick-kicker">Selected note</span>
        <b>${esc(active.title || 'Untitled note')}</b>
        <span class="note-map-pick-sub"><span class="subj"><span class="dot" style="--dot-color:${esc(subj.color)}"></span>${esc(subj.name)}</span> · Updated ${esc(timeAgo(active.updatedAt))} · ${words} ${words === 1 ? 'word' : 'words'}${linked ? ` · ${pl(linked, 'staged thought')}` : ''}</span>
      </div>
      <button type="button" class="btn primary" data-act="note-view" data-view="notebook">${icon('edit', 14)} Edit in Notebook</button>
    </div>`;
  return `<div class="note-map">${cols}</div>${pick}`;
}

export function viewNotes(ctx) {
  const { state, ui } = ctx;
  const notes = state.notes || [];
  const tags = [...new Set(notes.flatMap((n) => n.tags || []))].sort((a, b) => a.localeCompare(b));
  const tag = ui.noteTag || '__all';
  const mode = noteViewMode(ui);
  const viewSwitch = `<div class="seg note-view-switch" role="group" aria-label="Notes view">
        ${NOTE_VIEWS.map(([id, label]) => `<button type="button" class="note-view-btn${mode === id ? ' on' : ''}" data-act="note-view" data-view="${id}" aria-pressed="${mode === id ? 'true' : 'false'}">${label}</button>`).join('')}
      </div>`;
  const filters = `<div class="card note-map-filters">
      <input class="input" id="note-search" type="search" placeholder="Search notes and tags…" aria-label="Search notes" value="${esc(ui.noteQuery || '')}" autocomplete="off" />
      <div class="chip-row" style="border-top:none;padding:10px 0 4px">
        <button type="button" class="tag-chip${tag === '__all' ? ' on' : ''}" data-act="note-tag" data-tag="__all">All</button>
        ${tags.map((t) => `<button type="button" class="tag-chip${tag === t ? ' on' : ''}" data-act="note-tag" data-tag="${esc(t)}">${esc(t)}</button>`).join('')}
      </div>
    </div>`;
  const body = mode === 'map'
    ? `<div class="note-map-layout">${filters}<div id="notes-map">${notesMapHtml(ctx)}</div></div>`
    : `<div class="notes-layout">
      <aside class="notes-side">
        <div class="card">
          <input class="input" id="note-search" type="search" placeholder="Search notes and tags…" aria-label="Search notes" value="${esc(ui.noteQuery || '')}" autocomplete="off" />
          <div class="chip-row" style="border-top:none;padding:10px 0 4px">
            <button type="button" class="tag-chip${tag === '__all' ? ' on' : ''}" data-act="note-tag" data-tag="__all">All</button>
            ${tags.map((t) => `<button type="button" class="tag-chip${tag === t ? ' on' : ''}" data-act="note-tag" data-tag="${esc(t)}">${esc(t)}</button>`).join('')}
          </div>
          <div class="note-list" id="note-list">${notesListHtml(ctx)}</div>
        </div>
        <div class="mock-note">${icon('info', 15)}<span>Auto-save keeps your notes in this browser. “Send to Syncraft” writes the note text to the Syncraft clipboard so you can paste it onto a board.</span></div>
      </aside>
      <section class="card note-editor" id="note-editor">${noteEditorHtml(ctx)}</section>
    </div>`;
  return `<div class="page-head">
      <div class="page-head-main">
        <div class="eyebrow">Know</div>
        <h1 class="page-title">Notes</h1>
        <p class="page-sub">Write it once. Tag it, search it and keep it in one place with your tasks and cards.</p>
      </div>
      <div class="page-actions">
        ${viewSwitch}
        <button type="button" class="btn" data-nav="notetemplates" title="Open note templates">${icon('doc', 15)} Templates</button>
        <button type="button" class="btn primary" data-act="note-new">${icon('plus', 15)} New note</button>
      </div>
    </div>
    ${body}`;
}

/* ------------------------------------------------------------------ grades */

export function viewGrades(ctx) {
  const { state, ui } = ctx;
  const assumed = clamp(Number.isFinite(Number(ui.assumed)) ? Number(ui.assumed) : 80, 0, 100);
  const mods = state.modules || [];
  const avgCur = overallAverage(mods, assumed, false);
  const avgProj = overallAverage(mods, assumed, true);
  const totalCredits = mods.reduce((n, m) => n + (Number(m.credits) || 0), 0);
  const allAssess = mods.flatMap((m) => m.assessments || []);
  const marked = allAssess.filter((a) => a.mark !== null && a.mark !== undefined && a.mark !== '').length;

  const stats = `<div class="grid stats-4">
    <div class="card stat">
      <div class="stat-top"><span>Current average</span>${icon('grades', 16)}</div>
      <div class="stat-val">${avgCur === null ? '—' : `${avgCur.toFixed(1)}<small>% ${esc(letterGrade(avgCur))}</small>`}</div>
      <div class="stat-sub">From marked work only</div>
    </div>
    <div class="card stat">
      <div class="stat-top"><span>Projected average</span>${icon('target', 16)}</div>
      <div class="stat-val">${avgProj === null ? '—' : `${avgProj.toFixed(1)}<small>% ${esc(letterGrade(avgProj))}</small>`}</div>
      <div class="stat-sub">If all remaining work scores ${assumed}%</div>
    </div>
    <div class="card stat">
      <div class="stat-top"><span>Assessments marked</span>${icon('check', 16)}</div>
      <div class="stat-val">${marked}<small>of ${allAssess.length}</small></div>
      <div class="stat-sub">Each mark is out of 100</div>
    </div>
    <div class="card stat">
      <div class="stat-top"><span>Credits</span>${icon('book', 16)}</div>
      <div class="stat-val">${totalCredits}<small>credits</small></div>
      <div class="stat-sub">${pl(mods.length, 'module')} this term</div>
    </div>
  </div>`;

  const assumeCard = `<section class="card" style="margin-bottom:16px">
    <div class="assume-row">
      <span class="card-title">${icon('target', 15)} What-if slider</span>
      <label class="hint" for="grade-assume">What if the remaining work scores</label>
      <input id="grade-assume" type="range" min="0" max="100" step="1" value="${assumed}" aria-label="Assumed mark for ungraded work" />
      <b id="assume-out" style="font-size:15px;min-width:44px">${assumed}%</b>
      <span class="hint">Move it to see the projected average for every module.</span>
    </div>
  </section>`;

  const moduleCards = mods.map((m) => {
    const s = moduleStats(m, assumed);
    const cur = s.current;
    const proj = s.projected;
    const weightBad = Math.abs(s.totalWeight - 100) > 0.01;
    const rows = (m.assessments || []).map((a) => `<tr>
        <td><button type="button" class="item-open-btn" data-act="obj-open" data-object="assessment" data-id="${esc(a.id)}" title="View and edit ${esc(a.name)}">${esc(a.name)}</button></td>
        <td><span class="type-chip">${esc(ASSESS_TYPES[a.type] || a.type || 'Task')}</span></td>
        <td>${Number(a.weight) || 0}%</td>
        <td><input class="mark" type="number" min="0" max="100" step="0.5" value="${a.mark ?? ''}" data-assess-mark="${esc(a.id)}" data-module="${esc(m.id)}" placeholder="—" aria-label="Mark for ${esc(a.name)} out of 100" /></td>
        <td><button type="button" class="icon-btn tiny" data-act="del-assess" data-module="${esc(m.id)}" data-id="${esc(a.id)}" title="Remove assessment" aria-label="Remove assessment ${esc(a.name)}">${icon('close', 12)}</button></td>
      </tr>`).join('');
    return `<section class="card" id="module-${esc(m.id)}">
      <div class="module-top">
        <div>
          <button type="button" class="module-name item-open-btn" data-act="obj-open" data-object="module" data-id="${esc(m.id)}" title="View and edit module">${esc(m.name)}</button>
          <div class="module-code">${esc(m.code || 'No code')} · ${Number(m.credits) || 0} credits</div>
        </div>
        <button type="button" class="icon-btn tiny" data-act="del-module" data-id="${esc(m.id)}" title="Delete module" aria-label="Delete module ${esc(m.name)}">${icon('trash', 14)}</button>
      </div>
      <div class="grade-row-2">
        <div>
          <div class="grade-stat-label">Current</div>
          <div class="grade-num">${cur === null ? '—' : `${cur.toFixed(1)}%`}<span class="grade-letter">${cur === null ? '' : esc(letterGrade(cur))}</span></div>
        </div>
        <div>
          <div class="grade-stat-label">Projected at ${assumed}%</div>
          <div class="grade-num" style="font-size:23px">${proj === null ? '—' : `${proj.toFixed(1)}%`}<span class="grade-letter">${proj === null ? '' : esc(letterGrade(proj))}</span></div>
        </div>
      </div>
      <div class="bar"><i style="width:${clamp(s.gradedWeight, 0, 100)}%;background:var(--accent-deep)"></i></div>
      <p class="hint" style="margin-top:5px">${s.gradedWeight}% of ${s.totalWeight}% weight is marked${s.remaining > 0 ? ` · ${s.remaining}% still to come` : ''}.</p>
      ${weightBad ? `<p class="hint" style="color:var(--red-ink);font-weight:700;margin-top:4px">Weights add up to ${s.totalWeight}%. They should total 100%.</p>` : ''}
      <div class="assess-wrap">
        <table class="assess-table">
          <thead><tr><th>Assessment</th><th>Type</th><th>Weight</th><th>Mark / 100</th><th></th></tr></thead>
          <tbody>${rows || '<tr><td colspan="5" class="hint" style="padding:10px 4px">No assessments yet. Add the first one below.</td></tr>'}</tbody>
        </table>
      </div>
      <form class="assess-add" data-form="add-assess" data-module="${esc(m.id)}">
        <input class="input small" name="name" placeholder="New assessment" aria-label="Assessment name" required maxlength="60" />
        <select class="input small" name="type" aria-label="Assessment type">${optionsAssessType('assignment')}</select>
        <input class="input small w-num" name="weight" type="number" min="1" max="100" step="1" value="10" aria-label="Weight percent" required />
        <input class="input small w-num" name="mark" type="number" min="0" max="100" step="0.5" placeholder="—" aria-label="Mark out of 100 (optional)" />
        <button class="btn small" type="submit">${icon('plus', 13)} Add</button>
      </form>
    </section>`;
  }).join('');

  const addModule = `<section class="card" style="margin-top:16px">
    <div class="card-head">
      <span class="card-title">${icon('plus', 15)} Add a module</span>
      <span class="hint" style="margin-left:auto">Marks stay blank until the work is graded</span>
    </div>
    <form class="form-row" data-form="add-module">
      <input class="input" name="name" placeholder="Module name" aria-label="Module name" required maxlength="60" style="flex:1 1 170px" />
      <input class="input small" name="code" placeholder="Code (e.g. CHEM 101)" aria-label="Module code" maxlength="20" style="flex:0 1 160px" />
      <input class="input small" name="credits" type="number" min="0" max="120" step="1" value="20" aria-label="Credits" style="width:76px" />
      <button class="btn primary" type="submit">${icon('plus', 14)} Add module</button>
    </form>
  </section>`;

  return `<div class="page-head">
      <div class="page-head-main">
        <div class="eyebrow">Know</div>
        <h1 class="page-title">Grade calculator</h1>
        <p class="page-sub">Weights per module, current marks and a what-if for the work still to come. Enter marks as a number out of 100.</p>
      </div>
    </div>
    ${stats}
    ${assumeCard}
    ${mods.length ? `<div class="module-grid">${moduleCards}</div>` : '<section class="card"><div class="empty">No modules yet. Add one below to start tracking marks.</div></section>'}
    ${addModule}`;
}

/* ------------------------------------------------------------------ videos */

const VIDEO_TONES = {
  bio: ['#4f9a63', '#8fcf9d'],
  math: ['#4a8fd8', '#7fb7ee'],
  hist: ['#c9853a', '#e7b36f'],
  cs: ['#7a63cc', '#b3a1f0'],
  lit: ['#c97498', '#eca9c2'],
};

export function filteredVideos(state, ui) {
  const playlist = ui.videoPlaylist || 'All';
  const q = String(ui.videoQuery || '').trim().toLowerCase();
  return (state.videos || []).filter((v) => {
    if (playlist !== 'All' && v.playlist !== playlist) return false;
    if (!q) return true;
    return `${v.title || ''} ${v.channel || ''} ${v.playlist || ''} ${subjectOf(state, v.subject).name}`.toLowerCase().includes(q);
  });
}

export function videoGridHtml(ctx) {
  const { state, ui } = ctx;
  const list = filteredVideos(state, ui);
  if (!list.length) {
    return `<div class="card"><div class="empty">No videos match. Clear the search or pick another playlist.</div></div>`;
  }
  const watched = list.filter((v) => v.watched).length;
  const cards = list.map((v) => {
    const subj = subjectOf(state, v.subject);
    const tone = VIDEO_TONES[subj.id] || ['#4a8fd8', '#8a72df'];
    const pct = v.watched ? 100 : Math.round((Number(v.progress) || 0) * 100);
    const bms = (v.bookmarks || []).map((b) => `<div class="bm">
        <button type="button" class="item-open-btn" style="flex:1;min-width:0;display:flex;align-items:center;gap:6px" data-act="obj-open" data-object="bookmark" data-id="${esc(b.id)}" title="View and edit bookmark"><span class="bm-time">${esc(b.time)}</span><span>${esc(b.label || 'Bookmark')}</span></button>
        <button type="button" class="icon-btn tiny" data-act="del-bookmark" data-video="${esc(v.id)}" data-id="${esc(b.id)}" title="Remove bookmark" aria-label="Remove bookmark ${esc(b.label || b.time)}">${icon('close', 12)}</button>
      </div>`).join('');
    return `<article class="card video-card" id="video-${esc(v.id)}">
      <div class="video-thumb" style="--tone1:${tone[0]};--tone2:${tone[1]}">
        <span class="play-circle" aria-hidden="true">${icon('play', 20)}</span>
        <span class="video-dur">${esc(v.duration || `${v.minutes || 0}:00`)}</span>
        ${v.watched || pct > 0 ? `<span class="video-badge">${v.watched ? `${icon('check', 11)} Watched` : `${pct}% watched`}</span>` : ''}
      </div>
      ${pct > 0 ? `<div class="video-progress"><i style="width:${pct}%"></i></div>` : ''}
      <div class="video-body">
        <button type="button" class="video-title item-open-btn" data-act="obj-open" data-object="video" data-id="${esc(v.id)}" title="View and edit video">${esc(v.title)}</button>
        <div class="video-sub">
          <span>${esc(v.channel || 'Unknown channel')}</span>
          <span class="subj"><span class="dot" style="--dot-color:${esc(subj.color)}"></span>${esc(subj.name)}</span>
          <span class="tag-chip">${esc(v.playlist || 'No playlist')}</span>
        </div>
        ${bms ? `<div class="bm-list">${bms}</div>` : ''}
        <form class="bm-add" data-form="add-bookmark" data-video="${esc(v.id)}">
          <input class="input" name="time" placeholder="3:15" aria-label="Bookmark time" maxlength="8" />
          <input class="input" name="label" placeholder="Bookmark note" aria-label="Bookmark note" maxlength="60" />
          <button type="submit" class="btn small" aria-label="Add bookmark to ${esc(v.title)}">${icon('plus', 13)}</button>
        </form>
        <div class="video-foot">
          <button type="button" class="btn small" data-act="video-watched" data-id="${esc(v.id)}">${icon('check', 13)} ${v.watched ? 'Mark unwatched' : 'Mark watched'}</button>
          <a class="btn small" href="${esc(v.url || '#')}" target="_blank" rel="noopener noreferrer">${icon('external', 13)} Open in YouTube</a>
          <button type="button" class="icon-btn tiny" data-act="del-video" data-id="${esc(v.id)}" title="Remove video" aria-label="Remove video ${esc(v.title)}" style="margin-left:auto">${icon('trash', 14)}</button>
        </div>
      </div>
    </article>`;
  }).join('');
  return `<p class="hint" style="margin-bottom:10px">${pl(list.length, 'video')} · ${watched} watched${ui.videoPlaylist && ui.videoPlaylist !== 'All' ? ` · playlist: ${esc(ui.videoPlaylist)}` : ''}. Links open a YouTube search in a new tab; the real build would embed the player.</p>
    <div class="video-grid">${cards}</div>`;
}

export function viewVideos(ctx) {
  const { state, ui, todayKey } = ctx;
  const playlists = ['All', ...new Set((state.videos || []).map((v) => v.playlist).filter(Boolean))];
  const active = ui.videoPlaylist || 'All';
  const q = String(ui.videoQuery || '').trim();
  const ytQuery = q || 'study techniques';
  const defaultSubject = (state.subjects[0] && state.subjects[0].id) || '';
  return `<div class="page-head">
      <div class="page-head-main">
        <div class="eyebrow">Know</div>
        <h1 class="page-title">Video learning</h1>
        <p class="page-sub">Playlists, progress and bookmarks for the videos you study with. Save a video now, come back to the exact minute later.</p>
      </div>
    </div>

    <section class="card" style="margin-bottom:14px">
      <div class="form-row">
        <input class="input" id="video-search" type="search" placeholder="Find a saved video by title, channel or subject…" aria-label="Search saved videos" value="${esc(q)}" autocomplete="off" style="flex:1 1 240px" />
        <a class="btn" href="https://www.youtube.com/results?search_query=${encodeURIComponent(ytQuery)}" target="_blank" rel="noopener noreferrer">${icon('search', 14)} Search YouTube for “${esc(cut(ytQuery, 28))}”</a>
      </div>
    </section>

    <div class="chip-row" style="border-top:none;padding:0 0 12px">
      ${playlists.map((p) => `<button type="button" class="tag-chip${active === p ? ' on' : ''}" data-act="video-playlist" data-p="${esc(p)}">${esc(p)}</button>`).join('')}
    </div>

    <div id="video-results">${videoGridHtml(ctx)}</div>

    <section class="card" style="margin-top:16px">
      <div class="card-head">
        <span class="card-title">${icon('plus', 15)} Add a video</span>
        <span class="hint" style="margin-left:auto">Saved for this browser only</span>
      </div>
      <form class="form-row" data-form="add-video">
        <input class="input" name="title" placeholder="Video title" aria-label="Video title" required maxlength="120" style="flex:1 1 200px" />
        <input class="input small" name="channel" placeholder="Channel" aria-label="Channel" maxlength="60" style="flex:0 1 140px" />
        <select class="input small" name="subject" aria-label="Subject">${optionsSubjects(state, defaultSubject)}</select>
        <input class="input small" name="duration" placeholder="9:40" aria-label="Duration" maxlength="8" style="width:68px" />
        <input class="input small" name="playlist" placeholder="Playlist" aria-label="Playlist" list="playlist-options" maxlength="40" style="flex:0 1 130px" />
        <datalist id="playlist-options">${playlists.filter((p) => p !== 'All').map((p) => `<option value="${esc(p)}"></option>`).join('')}</datalist>
        <button class="btn primary" type="submit">${icon('plus', 14)} Save video</button>
      </form>
      <p class="hint" style="margin-top:8px">A new video gets a YouTube search link and an Exam prep–style card. Use the bookmark form on any card to note a useful minute.</p>
    </section>`;
}
