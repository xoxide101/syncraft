// Thought inbox helpers for the day planner mockup. They own the idea shape,
// the note-body block and the link between a thought and its note.

import { esc, uid, dateKey, formatDayMonth, formatTime } from './logic.js';

const SAFE_ID = /^[A-Za-z0-9_-]{1,60}$/;

function cleanText(value, max) {
  return String(value == null ? '' : value).replace(/\s+/g, ' ').trim().slice(0, max);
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
    out.push({
      id,
      text,
      subject: cleanText(raw.subject, 40),
      where: cleanText(raw.where, 60),
      how: cleanText(raw.how, 120),
      why: cleanText(raw.why, 160),
      next: cleanText(raw.next, 140),
      createdAt,
      date,
      noteId: typeof raw.noteId === 'string' && raw.noteId ? raw.noteId : null,
      taskId: typeof raw.taskId === 'string' && raw.taskId ? raw.taskId : null,
    });
  }
  return out;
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

function ideaMarker(id) {
  return String(id || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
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
  const block = `<h3>Staged thought${when ? ` · ${esc(when)}` : ''}</h3>\n<p>${esc(idea.text || '')}</p>${facts.length ? `\n<blockquote>${facts.join('<br>')}</blockquote>` : ''}${idea.next ? `\n<p><strong>Next step:</strong> ${esc(idea.next)}</p>` : ''}`;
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
