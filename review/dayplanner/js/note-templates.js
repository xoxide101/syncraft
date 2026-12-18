// Structured note templates and small note helpers. Pure data and functions,
// so the tests can run them alone.

import { uid } from './logic.js?v=20261217zm';

export const NOTE_TEMPLATES = [
  {
    id: 'cornell',
    label: 'Cornell notes',
    desc: 'Cues, notes and a summary in one page.',
    paper: 'line',
    title: 'Cornell notes',
    tags: ['cornell'],
    body: `<table class="note-table note-cornell"><tbody>
<tr><td><h3>Cues &amp; questions</h3><ul><li>Key word or question…</li></ul></td><td><h3>Notes</h3><p>Write the main notes here…</p></td></tr>
<tr><td colspan="2"><h3>Summary</h3><p>Sum up the page in two or three lines…</p></td></tr>
</tbody></table><p><br></p>`,
  },
  {
    id: 'lecture',
    label: 'Lecture notes',
    desc: 'Big idea, key points, questions and a recap.',
    paper: 'line',
    title: 'Lecture notes',
    tags: ['lecture'],
    body: `<h2>Big idea</h2><p>Write the main idea of this lecture in one sentence.</p>
<h2>Key points</h2><ul><li>…</li><li>…</li><li>…</li></ul>
<h2>Questions to follow up</h2><ul><li>…</li></ul>
<h2>Recap</h2><p>Three things to remember…</p>`,
  },
  {
    id: 'reading',
    label: 'Reading notes',
    desc: 'Source, key points, quotes and your thoughts.',
    paper: 'line',
    title: 'Reading notes',
    tags: ['reading'],
    body: `<p><strong>Source:</strong> title, author, pages</p>
<h2>Key points</h2><ul><li>…</li><li>…</li></ul>
<h2>Quotes</h2><blockquote>Quote and page number…</blockquote>
<h2>My thoughts</h2><p>Do I agree? What does this link to?</p>`,
  },
  {
    id: 'meeting',
    label: 'Meeting notes',
    desc: 'People, agenda, decisions and actions.',
    paper: 'plain',
    title: 'Meeting notes',
    tags: ['meeting'],
    body: `<p><strong>Date:</strong> … · <strong>People:</strong> …</p>
<h2>Agenda</h2><ol><li>…</li><li>…</li></ol>
<h2>Decisions</h2><ul><li>…</li></ul>
<h2>Actions</h2><ul><li>☐ Who — what — by when</li></ul>`,
  },
  {
    id: 'essay',
    label: 'Essay plan',
    desc: 'Question, thesis, three points and a conclusion.',
    paper: 'line',
    title: 'Essay plan',
    tags: ['essay'],
    body: `<h2>Question</h2><p>Write the essay question here.</p>
<h2>Thesis</h2><blockquote>One sentence that answers the question.</blockquote>
<h2>Three points</h2><ol><li><strong>Point 1</strong> — evidence:</li><li><strong>Point 2</strong> — evidence:</li><li><strong>Point 3</strong> — evidence:</li></ol>
<h2>Counter-argument</h2><p>…</p>
<h2>Conclusion</h2><p>…</p>`,
  },
  {
    id: 'project',
    label: 'Project plan',
    desc: 'Goal, steps, deadline and risks.',
    paper: 'grid',
    title: 'Project plan',
    tags: ['project'],
    body: `<h2>Goal</h2><p>What does done look like?</p>
<h2>Steps</h2><ul><li>☐ …</li><li>☐ …</li><li>☐ …</li></ul>
<h2>Deadline</h2><p>…</p>
<h2>Risks &amp; blockers</h2><ul><li>…</li></ul>`,
  },
  {
    id: 'vocab',
    label: 'Vocabulary table',
    desc: 'Word, meaning and an example in a table.',
    paper: 'table',
    title: 'Vocabulary',
    tags: ['vocab'],
    body: `<table class="note-table"><thead><tr><th>Word</th><th>Meaning</th><th>Example</th></tr></thead><tbody>
<tr><td>…</td><td>…</td><td>…</td></tr>
<tr><td>…</td><td>…</td><td>…</td></tr>
<tr><td>…</td><td>…</td><td>…</td></tr>
<tr><td>…</td><td>…</td><td>…</td></tr>
<tr><td>…</td><td>…</td><td>…</td></tr>
</tbody></table><p><br></p>`,
  },
  {
    id: 'formula',
    label: 'Formula sheet',
    desc: 'Rules, a worked example and common mistakes.',
    paper: 'grid',
    title: 'Formula sheet',
    tags: ['formulas'],
    body: `<h2>Rules</h2><pre><code>Write the formulas here…</code></pre>
<h2>Worked example</h2><p>Step by step…</p>
<h2>Common mistakes</h2><ul><li>…</li></ul>`,
  },
  {
    id: 'journal',
    label: 'Journal page',
    desc: 'Today, three wins, gratitude and tomorrow.',
    paper: 'line',
    title: 'Journal',
    tags: ['journal'],
    body: `<h2>Today</h2><p>How did today go?</p>
<h2>Three wins</h2><ol><li>…</li><li>…</li><li>…</li></ol>
<h2>Grateful for</h2><ul><li>…</li></ul>
<h2>Tomorrow</h2><p>Top three for tomorrow…</p>`,
  },
  {
    id: 'brain',
    label: 'Brain dump',
    desc: 'Empty your head: ideas, worries and next steps.',
    paper: 'plain',
    title: 'Brain dump',
    tags: ['brain dump'],
    body: `<h2>Brain dump</h2><p>Write everything in your head. No order needed.</p>
<ul><li>…</li><li>…</li><li>…</li></ul>
<h2>Next steps</h2><ol><li>…</li></ol>`,
  },
];
export const NOTE_TEMPLATE_IDS = NOTE_TEMPLATES.map((t) => t.id);

export function noteTemplate(id) {
  return NOTE_TEMPLATES.find((t) => t.id === id) || null;
}

export function noteFromTemplate(id, now = new Date().toISOString()) {
  const t = noteTemplate(id);
  if (!t) return null;
  return {
    id: uid('n'),
    title: t.title,
    subject: '',
    tags: [...t.tags],
    createdAt: now,
    updatedAt: now,
    body: t.body,
    paper: t.paper,
    pin: false,
  };
}

export function notePlainText(html) {
  return String(html || '')
    .replace(/<\/(p|h[1-6]|li|tr|blockquote|pre|div)>/gi, ' ')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

export function noteWordCount(html) {
  const text = notePlainText(html);
  return text ? text.split(/\s+/).length : 0;
}

export function noteCharCount(html) {
  return notePlainText(html).length;
}

// Pinned notes come first, then the most recently updated.
export function sortNotes(notes) {
  return [...(notes || [])].sort((a, b) => {
    const pa = a && a.pin === true ? 1 : 0;
    const pb = b && b.pin === true ? 1 : 0;
    if (pa !== pb) return pb - pa;
    return String((b && b.updatedAt) || '').localeCompare(String((a && a.updatedAt) || ''));
  });
}
