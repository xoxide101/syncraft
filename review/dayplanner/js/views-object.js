// Shared object viewer/editor dialog for every content type in planner state.

import { icon } from './icons.js?v=20261217zl';
import { esc } from './logic.js?v=20261217zl';
import { optionsSubjects, cut } from './views-core.js?v=20261217zl';
import { taskForIdea, notePreview } from './ideas.js?v=20261217zl';
import { noteToolbarHtml } from './views-know.js?v=20261217zl';
import { objectInfo, fieldOptions } from './objects.js?v=20261217zl';
import { libraryFolderBoards } from './library.js?v=20261217zl';

function fieldValue(field, obj) {
  if (field.get) return field.get(obj);
  const raw = obj[field.name];
  if (field.kind === 'tags') return Array.isArray(raw) ? raw.join(', ') : String(raw || '');
  if (field.kind === 'checkbox') return Boolean(raw);
  return raw == null ? '' : raw;
}

function fieldHtml(field, info, state) {
  const value = fieldValue(field, info.obj);
  const cls = `field${field.full || field.kind === 'textarea' || field.kind === 'html' || field.kind === 'lines' ? ' full' : ''}`;
  const label = `<span class="field-label">${esc(field.label)}${field.required ? ' *' : ''}</span>`;
  const name = esc(field.name);
  if (field.kind === 'checkbox') {
    return `<label class="check-line full"><input type="checkbox" name="${name}" value="1"${value ? ' checked' : ''} /> ${esc(field.label)}</label>`;
  }
  if (field.kind === 'select') {
    const opts = fieldOptions(field, state, info)
      .map((o) => `<option value="${esc(o.value)}"${String(value) === o.value ? ' selected' : ''}>${esc(o.label)}</option>`)
      .join('');
    return `<label class="${cls}">${label}<select class="input" name="${name}">${opts}</select></label>`;
  }
  if (field.kind === 'subject') {
    return `<label class="${cls}">${label}<select class="input" name="${name}">${optionsSubjects(state, String(value || ''))}</select></label>`;
  }
  if (field.kind === 'html') {
    return `<div class="${cls} obj-rich">${label}${noteToolbarHtml()}<div class="note-body obj-note-body" data-obj-html="${name}" contenteditable="true" spellcheck="true" role="textbox" aria-multiline="true" aria-label="${esc(field.label)}">${String(value || '')}</div></div>`;
  }
  if (field.kind === 'textarea') {
    return `<label class="${cls}">${label}<textarea class="input" name="${name}" rows="3"${field.required ? ' required' : ''}>${esc(String(value || ''))}</textarea></label>`;
  }
  if (field.kind === 'lines') {
    const linesValue = Array.isArray(value) ? value.join('\n') : String(value || '');
    return `<label class="${cls}">${label}<textarea class="input" name="${name}" rows="5" placeholder="One item per line. Start a line with [x] to mark it done. Add @YYYY-MM-DD for a due date."${field.required ? ' required' : ''}>${esc(linesValue)}</textarea></label>`;
  }
  if (field.kind === 'number') {
    const min = field.min != null ? ` min="${esc(String(field.min))}"` : '';
    const max = field.max != null ? ` max="${esc(String(field.max))}"` : '';
    const step = field.step != null ? ` step="${esc(String(field.step))}"` : ' step="1"';
    return `<label class="${cls}">${label}<input class="input" type="number" name="${name}" value="${esc(String(value == null ? '' : value))}"${min}${max}${step}${field.required ? ' required' : ''} autocomplete="off" /></label>`;
  }
  if (field.kind === 'date') {
    return `<label class="${cls}">${label}<input class="input" type="date" name="${name}" value="${esc(String(value || ''))}"${field.required ? ' required' : ''} /></label>`;
  }
  return `<label class="${cls}">${label}<input class="input" type="text" name="${name}" value="${esc(String(value == null ? '' : value))}"${field.required ? ' required' : ''}${field.max ? ` maxlength="${esc(String(field.max))}"` : ''} autocomplete="off" /></label>`;
}

// Card-only tools in the shared sheet: convert a note to a checklist, or
// promote an Inbox scrap to a board in a folder.
function cardToolsHtml(ctx, type, id, info) {
  if (type !== 'card') return '';
  const card = info.obj;
  if (!card || card.class === 'index') return '';
  const state = ctx.state || {};
  const inbox = state.syncraft && state.syncraft.inbox && Array.isArray(state.syncraft.inbox.notes) ? state.syncraft.inbox.notes : [];
  const isInbox = inbox.some((item) => item && item.id === id);
  const canConvert = card.kind !== 'list';
  if (!canConvert && !isInbox) return '';
  const convert = canConvert
    ? `<div class="obj-tool">
        <div class="obj-tool-text"><b>Turn into a checklist</b><span class="hint">To-dos or note lines become checklist items. The card then shows in Checklists.</span></div>
        <button type="button" class="btn small" data-act="card-to-checklist" data-id="${esc(id)}">${icon('check', 12)} Convert to checklist</button>
      </div>`
    : '';
  let promote = '';
  if (isInbox) {
    const folders = libraryFolderBoards(state.syncraft).filter((folder) => folder.boards.length);
    const options = folders.map((folder) => `<optgroup label="${esc(folder.path || 'Folder')}">${folder.boards.map((board) => `<option value="${esc(board.id)}">${esc(board.name)}</option>`).join('')}</optgroup>`).join('');
    promote = `<div class="obj-tool">
        <div class="obj-tool-text"><b>Promote this scrap</b><span class="hint">Move it from the Inbox to a board in a folder. It keeps its text and checks.</span></div>
        ${options
          ? `<div class="obj-promote-row"><select class="input small" data-card-board aria-label="Choose a board">${options}</select><button type="button" class="btn small primary" data-act="card-promote" data-id="${esc(id)}">Move to board</button></div>`
          : '<span class="hint">No boards yet. Add a binder, folder and board in Syncraft first.</span>'}
      </div>`;
  }
  return `<div class="obj-tools">${convert}${promote}</div>`;
}

function ideaLinkPanelHtml(state, idea) {
  if (!idea) return '';
  const task = taskForIdea(idea, state && state.tasks);
  const tasks = Array.isArray(state && state.tasks) ? state.tasks : [];
  const note = idea.noteId ? (Array.isArray(state && state.notes) ? state.notes : []).find((n) => n && n.id === idea.noteId) : null;
  const preview = note ? notePreview(note, 180) : null;
  const row = task
    ? `<div class="linked-row">
        <button type="button" class="task-check idea-task-check${task.done ? ' on' : ''}" data-act="idea-task-done" data-id="${esc(idea.id)}" aria-pressed="${task.done ? 'true' : 'false'}" aria-label="${task.done ? 'Reopen linked task' : 'Complete linked task'}: ${esc(task.title)}" title="${task.done ? 'Reopen linked task' : 'Complete linked task'}">${icon('check', 11)}</button>
        <button type="button" class="linked-main" data-act="idea-open-task" data-task="${esc(task.id)}">
          <b>${esc(cut(task.title, 100))}</b>
          <small>${task.done ? 'Done' : 'Open task'}${task.due ? ` · due ${esc(task.due)}` : ''}</small>
        </button>
        <button type="button" class="icon-btn tiny" data-act="idea-unlink-task" data-id="${esc(idea.id)}" title="Unlink task" aria-label="Unlink task from thought">${icon('close', 12)}</button>
      </div>`
    : '<p class="hint">No task is linked to this thought yet.</p>';
  const form = tasks.length
    ? `<form class="linked-form" data-form="idea-task-link">
        <input type="hidden" name="idea" value="${esc(idea.id)}" />
        <select class="input small" name="task" aria-label="Task to link">
          <option value="">No task</option>
          ${tasks.map((t) => `<option value="${esc(t.id)}"${task && task.id === t.id ? ' selected' : ''}>${esc(cut(t.title, 70))}${t.done ? ' · Done' : ''}</option>`).join('')}
        </select>
        <button type="submit" class="btn small primary">${icon('link', 11)} Save link</button>
      </form>`
    : '<p class="hint">Add a task first to link this thought.</p>';
  const noteHtml = note
    ? `<div class="linked-row">
        <div class="linked-main static">
          <b>${esc(preview.title)}</b>
          <small class="idea-note-preview">${esc(preview.snippet || 'This note is empty so far.')}</small>
        </div>
        <button type="button" class="btn small" data-act="idea-open-note" data-note="${esc(note.id)}">Open note ${icon('right', 11)}</button>
      </div>`
    : '<p class="hint">No linked note was found.</p>';
  const notePanel = idea.noteId
    ? `<section class="linked-panel" aria-label="Linked note preview">
        <div class="linked-head"><b>${icon('notes', 13)} Linked note preview</b><span class="hint">${note ? '1 note' : 'Missing'}</span></div>
        ${noteHtml}
      </section>`
    : '';
  return `<section class="linked-panel" aria-label="Linked task">
    <div class="linked-head"><b>${icon('tasks', 13)} Linked task</b><span class="hint">${task ? '1 task' : 'None yet'}</span></div>
    ${row}
    ${form}
  </section>${notePanel}`;
}

export function objectDialogHtml(ctx, type, id) {
  const info = objectInfo(ctx.state, type, id);
  if (!info) return '';
  const fields = info.fields.map((field) => fieldHtml(field, info, ctx.state)).join('');
  const storageBtn = info.view
    ? `<button type="button" class="btn small" data-act="obj-open-storage" data-object="${esc(type)}" data-id="${esc(id)}">Open in ${esc(info.view)} ${icon('right', 12)}</button>`
    : '';
  return `<div class="dialog-inner obj-dialog">
    <div class="dialog-head">
      <div>
        <div class="eyebrow">${esc(info.label)}</div>
        <h3>${esc(info.title)}</h3>
        <p>${esc(info.place)}${info.parentLabel ? ` · ${esc(info.parentLabel)}` : ''}</p>
      </div>
      <button type="button" class="icon-btn" data-act="close-dialog" data-dialog="object-dialog" aria-label="Close">${icon('close', 16)}</button>
    </div>
    <div class="dialog-body">
      <div class="obj-storage">
        <div class="obj-storage-main">
          <span class="field-label">Main storage</span>
          <b>${esc(info.place)}${info.parentLabel ? ` · ${esc(info.parentLabel)}` : ''}</b>
          <code>${esc(info.path)} · ${esc(info.refId)}</code>
        </div>
        ${storageBtn}
      </div>
      ${cardToolsHtml(ctx, type, id, info)}
      ${type === 'idea' ? ideaLinkPanelHtml(ctx.state, info.obj) : ''}
      <form class="form-grid item-form" data-form="obj-edit">
        <input type="hidden" name="object" value="${esc(type)}" />
        <input type="hidden" name="id" value="${esc(id)}" />
        ${fields}
        <div class="form-foot full">
          <button type="button" class="btn" data-act="close-dialog" data-dialog="object-dialog">Cancel</button>
          <button type="submit" class="btn primary">Save changes</button>
        </div>
      </form>
    </div>
  </div>`;
}
