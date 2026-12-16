// Shared object viewer/editor dialog for every content type in planner state.

import { icon } from './icons.js';
import { esc } from './logic.js';
import { optionsSubjects } from './views-core.js';
import { noteToolbarHtml } from './views-know.js';
import { objectInfo, fieldOptions } from './objects.js';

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
    return `<label class="${cls}">${label}<textarea class="input" name="${name}" rows="5" placeholder="One item per line. Start a line with [x] to mark it done."${field.required ? ' required' : ''}>${esc(linesValue)}</textarea></label>`;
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
