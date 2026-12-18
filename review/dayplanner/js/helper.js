// Helper layer behind the shared record model. It answers questions about
// records, accounts and sync from stateRecords(), so it covers every kind.

import { stateRecords, summarizeRecords, filterRecords, RECORD_TYPE_LABELS } from './record-model.js';
import { syncSummary } from './account.js';

const KIND_WORDS = {
  task: ['task'],
  note: ['note'],
  event: ['event'],
  tracker: ['tracker', 'sleep log', 'health log'],
  gym: ['gym', 'workout', 'exercise'],
  idea: ['thought', 'idea'],
  needed: ['needed'],
  libcard: ['library card', 'syncraft card'],
  card: ['flashcard', 'card'],
  video: ['video'],
  module: ['grade module', 'module'],
  goal: ['life goal', 'goal'],
  deadline: ['deadline'],
  book: ['book', 'reading list'],
  bucket: ['bucket'],
  bill: ['bill'],
  grocery: ['grocery'],
  project: ['project'],
  meeting: ['meeting'],
  habit: ['habit'],
  subject: ['subject'],
};

function pl(n, word) {
  return `${n} ${word}${Number(n) === 1 ? '' : 's'}`;
}

export function helperRecordSummary(state, todayKey = '') {
  const records = stateRecords(state, todayKey);
  const sum = summarizeRecords(records);
  const used = Object.keys(sum.byType)
    .filter((type) => sum.byType[type] > 0)
    .map((type) => ({ type, label: RECORD_TYPE_LABELS[type] || type, count: sum.byType[type] }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
  return { total: sum.total, done: sum.done, open: sum.open, byType: sum.byType, used };
}

// Answers record, account and sync questions. Returns null when the question
// is not about these, so the AI helper can fall back to its other replies.
export function helperReply(state, todayKey, rawQuestion) {
  const q = String(rawQuestion || '').toLowerCase().trim();
  if (!q) return null;
  const summary = helperRecordSummary(state, todayKey);

  if (q.includes('sync') || q.includes('account') || q.includes('signed in') || q.includes('sign in') || q.includes('my email')) {
    const s = syncSummary(state, todayKey);
    if (!s.signedIn) return 'You are signed out. Open Ownership & config and sign in to turn on sync for your records.';
    const last = s.lastSyncAt ? new Date(s.lastSyncAt).toLocaleString() : 'never';
    const pending = s.pending
      ? `${pl(s.pending, 'change')} not synced yet. Press Sync now on Ownership & config.`
      : 'Everything is synced.';
    return `Account: ${s.name || 'Unnamed'}${s.email ? ` (${s.email})` : ''}.\nSync version ${s.version} · ${pl(s.records, 'record')} · last sync ${last}.\n${pending}`;
  }

  if (q.includes('record')) {
    if (q.includes('done') && !q.includes('open')) {
      return `You have ${pl(summary.done, 'done record')} and ${pl(summary.open, 'open record')}.`;
    }
    if (q.includes('open') && !q.includes('all')) {
      return `You have ${pl(summary.open, 'open record')} and ${pl(summary.done, 'done record')}.`;
    }
    const top = summary.used.slice(0, 8).map((u) => `${u.count} ${u.label.toLowerCase()}${u.count === 1 ? '' : 's'}`).join(', ');
    return `The shared record model holds ${pl(summary.total, 'record')} (${summary.done} done, ${summary.open} open).\nTop kinds: ${top || 'none yet'}.\nOpen Records to filter them or run bulk actions.`;
  }

  const wantsList = q.includes('how many') || q.includes('count') || q.startsWith('show') || q.startsWith('list') || q.includes('do i have') || q.includes('records of');
  if (wantsList) {
    const records = stateRecords(state, todayKey);
    for (const type of Object.keys(KIND_WORDS)) {
      if (!KIND_WORDS[type].some((word) => q.includes(word))) continue;
      const list = filterRecords(records, { type });
      if (!list.length) return `You have no ${RECORD_TYPE_LABELS[type].toLowerCase()} records yet.`;
      const open = list.filter((r) => !r.done).length;
      const sample = list.slice(0, 4).map((r) => `• ${r.title}${r.done ? ' · done' : ''}`).join('\n');
      return `You have ${pl(list.length, RECORD_TYPE_LABELS[type].toLowerCase())} (${open} open, ${list.length - open} done):\n${sample}${list.length > 4 ? `\n…and ${list.length - 4} more.` : ''}`;
    }
  }
  return null;
}
