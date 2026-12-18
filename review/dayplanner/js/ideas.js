// Thought inbox helpers for the day planner mockup. They own the idea shape,
// the note-body block and the link between a thought and its note.

import { esc, uid, dateKey, formatDayMonth, formatTime } from './logic.js?v=20261217zt';

const SAFE_ID = /^[A-Za-z0-9_-]{1,60}$/;

function cleanText(value, max) {
  return String(value == null ? '' : value).replace(/\s+/g, ' ').trim().slice(0, max);
}

function normalizeChecklist(rawList) {
  const list = Array.isArray(rawList) ? rawList : [];
  const out = [];
  const seen = new Set();
  for (const item of list) {
    if (!item) continue;
    const label = cleanText(typeof item === 'string' ? item : item.text, 140);
    if (!label) continue;
    let id = typeof item === 'object' && typeof item.id === 'string' ? item.id.trim() : '';
    if (!SAFE_ID.test(id) || seen.has(id)) id = `chk-${out.length + 1}`;
    const base = id;
    let n = out.length + 2;
    while (seen.has(id)) {
      id = `${base}-${n}`;
      n += 1;
    }
    seen.add(id);
    out.push({
      id,
      text: label,
      done: Boolean(item && typeof item === 'object' && item.done),
    });
    if (out.length >= 20) break;
  }
  return out;
}

export function normalizeIdeas(rawIdeas) {
  const list = Array.isArray(rawIdeas) ? rawIdeas : [];
  const out = [];
  const seen = new Set();
  for (const raw of list) {
    if (!raw || typeof raw !== 'object') continue;
    const text = cleanText(raw.text, 240);
    if (!text) continue;
    let id = typeof raw.id === 'string' ? raw.id.trim() : '';
    if (!SAFE_ID.test(id) || seen.has(id)) id = uid('idea');
    seen.add(id);
    let createdAt = typeof raw.createdAt === 'string' ? raw.createdAt : '';
    let when = createdAt ? new Date(createdAt) : null;
    if (!when || Number.isNaN(when.getTime())) {
      when = new Date();
      createdAt = when.toISOString();
    }
    const date = /^\d{4}-\d{2}-\d{2}$/.test(raw.date || '') ? raw.date : dateKey(when);
    const rawUpdated = typeof raw.updatedAt === 'string' ? raw.updatedAt : '';
    const updatedAt = rawUpdated && !Number.isNaN(new Date(rawUpdated).getTime()) ? rawUpdated : createdAt;
    out.push({
      id,
      text,
      subject: cleanText(raw.subject, 40),
      where: cleanText(raw.where, 60),
      how: cleanText(raw.how, 120),
      why: cleanText(raw.why, 160),
      next: cleanText(raw.next, 140),
      createdAt,
      updatedAt,
      date,
      noteId: typeof raw.noteId === 'string' && raw.noteId ? raw.noteId : null,
      taskId: typeof raw.taskId === 'string' && raw.taskId ? raw.taskId : null,
      boardId: typeof raw.boardId === 'string' && raw.boardId.trim() ? raw.boardId.trim() : null,
      checklist: normalizeChecklist(raw.checklist),
      carriedFrom: /^\d{4}-\d{2}-\d{2}$/.test(raw.carriedFrom || '') ? raw.carriedFrom : '',
      carryCount: Number.isFinite(Number(raw.carryCount)) && Number(raw.carryCount) > 0 ? Math.floor(Number(raw.carryCount)) : 0,
    });
  }
  return out;
}

export function touchIdea(idea, at = new Date().toISOString()) {
  if (idea && typeof idea === 'object') idea.updatedAt = at;
  return idea;
}

export function ideaCalendarDay(idea) {
  if (!idea || typeof idea !== 'object') return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(idea.date || '')) return idea.date;
  const d = idea.createdAt ? new Date(idea.createdAt) : null;
  return d && !Number.isNaN(d.getTime()) ? dateKey(d) : '';
}

export function pruneIdeaLinks(ideas, notes, tasks) {
  const list = Array.isArray(ideas) ? ideas : [];
  const noteIds = new Set((Array.isArray(notes) ? notes : []).filter((n) => n && typeof n.id === 'string').map((n) => n.id));
  const taskIds = new Set((Array.isArray(tasks) ? tasks : []).filter((t) => t && typeof t.id === 'string').map((t) => t.id));
  for (const idea of list) {
    if (!idea || typeof idea !== 'object') continue;
    if (idea.noteId && !noteIds.has(idea.noteId)) idea.noteId = null;
    if (idea.taskId && !taskIds.has(idea.taskId)) idea.taskId = null;
  }
  return list;
}

export function ideaFacts(idea) {
  return [
    ['Where', idea && idea.where],
    ['How', idea && idea.how],
    ['Why', idea && idea.why],
    ['Next', idea && idea.next],
  ].filter(([, value]) => value && String(value).trim());
}

export function ideaFactsHtml(idea) {
  const facts = ideaFacts(idea);
  if (!facts.length) return '';
  return `<dl class="idea-facts">${facts.map(([label, value]) => `<div><dt>${label}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>`;
}

export function openChecklistItem(idea) {
  const list = idea && Array.isArray(idea.checklist) ? idea.checklist : [];
  const open = list.find((item) => item && !item.done && String(item.text || '').trim());
  return open ? String(open.text).trim() : '';
}

export function ideaChecklistReadHtml(idea) {
  const list = idea && Array.isArray(idea.checklist) ? idea.checklist : [];
  if (!list.length) return '';
  return `<ul class="idea-checklist-read">${list.map((item) => `<li class="${item.done ? 'done' : ''}"><span class="idea-check-mark" aria-hidden="true">${item.done ? '✓' : '○'}</span> ${esc(item.text)}</li>`).join('')}</ul>`;
}

// Short plain-text preview of a note linked to a thought.
export function notePreview(note, max = 140) {
  if (!note || typeof note !== 'object') return { title: '', snippet: '' };
  const title = cleanText(note.title, 100) || 'Untitled note';
  const text = String(note.body || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/\s+/g, ' ')
    .trim();
  const limit = Math.max(20, Math.round(Number(max) || 140));
  const snippet = text.length > limit ? `${text.slice(0, limit - 1)}…` : text;
  return { title, snippet };
}

export function ideaCarryState(idea, todayKey) {
  const date = idea && /^\d{4}-\d{2}-\d{2}$/.test(idea.date || '') ? idea.date : '';
  if (!date || !todayKey) return { state: '', label: '' };
  if (date > todayKey) return { state: 'future', label: `Carried to ${formatDayMonth(date, true)}` };
  if (date < todayKey && !idea.noteId) return { state: 'past', label: `From ${formatDayMonth(date, true)}` };
  if (Number(idea.carryCount) > 0 && !idea.noteId) return { state: 'today', label: 'Carried forward' };
  return { state: '', label: '' };
}

function ideaMarker(id) {
  return String(id || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function taskForIdea(idea, tasks) {
  if (!idea || !idea.taskId) return null;
  const list = Array.isArray(tasks) ? tasks : [];
  return list.find((task) => task && task.id === idea.taskId) || null;
}

export function ideasForTask(ideas, taskId) {
  const id = String(taskId || '');
  if (!id) return [];
  return (Array.isArray(ideas) ? ideas : []).filter((idea) => idea && idea.taskId === id);
}

export function setIdeaTask(ideas, ideaId, taskId, tasks = null) {
  const list = Array.isArray(ideas) ? ideas : [];
  const idea = list.find((item) => item && item.id === ideaId);
  if (!idea) return false;
  const id = String(taskId || '');
  if (id && !Array.isArray(tasks)) return false;
  if (id && Array.isArray(tasks) && !tasks.some((task) => task && task.id === id)) return false;
  idea.taskId = id || null;
  touchIdea(idea);
  return true;
}

export function ideaBlockHtml(idea) {
  const iso = idea && idea.createdAt;
  const d = iso ? new Date(iso) : null;
  const valid = d && !Number.isNaN(d.getTime());
  const date = (idea && idea.date) || (valid ? dateKey(d) : '');
  const time = valid ? formatTime(iso) : '';
  const when = [date ? formatDayMonth(date, true) : '', time].filter(Boolean).join(' · ');
  const facts = [
    idea.where ? `<strong>Where:</strong> ${esc(idea.where)}` : '',
    idea.how ? `<strong>How:</strong> ${esc(idea.how)}` : '',
    idea.why ? `<strong>Why:</strong> ${esc(idea.why)}` : '',
  ].filter(Boolean);
  const checklist = Array.isArray(idea && idea.checklist) ? idea.checklist.filter((item) => item && String(item.text || '').trim()) : [];
  const checkBlock = checklist.length
    ? `\n<h4>Checklist</h4>\n<ul>${checklist.map((item) => `<li>${item.done ? '☑' : '☐'} ${esc(item.text)}</li>`).join('')}</ul>`
    : '';
  const block = `<h3>Staged thought${when ? ` · ${esc(when)}` : ''}</h3>\n<p>${esc(idea.text || '')}</p>${facts.length ? `\n<blockquote>${facts.join('<br>')}</blockquote>` : ''}${idea.next ? `\n<p><strong>Next step:</strong> ${esc(idea.next)}</p>` : ''}${checkBlock}`;
  return `<!--idea:${esc(idea.id)}-->${block}<!--/idea:${esc(idea.id)}-->`;
}

export function syncIdeaBlock(body, idea) {
  const text = String(body || '');
  const pattern = new RegExp(`<!--idea:${ideaMarker(idea.id)}-->[\\s\\S]*?<!--/idea:${ideaMarker(idea.id)}-->`);
  if (!pattern.test(text)) return { body: text, changed: false };
  return { body: text.replace(pattern, ideaBlockHtml(idea)), changed: true };
}

export function removeIdeaBlock(body, id) {
  const text = String(body || '');
  const pattern = new RegExp(`<!--idea:${ideaMarker(id)}-->[\\s\\S]*?<!--/idea:${ideaMarker(id)}-->`);
  if (!pattern.test(text)) return { body: text, changed: false };
  let cleaned = text.replace(pattern, '');
  cleaned = cleaned.replace(/(<hr>\s*){2,}/g, '<hr>')
    .replace(/^(?:\s*<hr>\s*)+/, '')
    .replace(/(?:\s*<hr>\s*)+$/, '')
    .trim();
  return { body: cleaned, changed: true };
}
