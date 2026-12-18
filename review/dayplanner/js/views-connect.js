// Connect views for the day planner mockup: AI helper, Shared rooms.

import { icon } from './icons.js?v=20261217zu';
import {
  esc, colorForName, initials, timeAgo, formatTime, addDays, relativeDue, monthShort, dayDiff,
  openTasks, dueCards, minutesOn, formatDayMonth,
} from './logic.js?v=20261217zu';
import { subjectOf, subjChip, optionsSubjects, pl, cut } from './views-core.js?v=20261217zu';
import { calendarItems, eventCategory, calCatStyle, calCatLabel } from './calendar.js?v=20261217zu';
import {
  ROOM_ROLES, ROOM_ROLE_LABELS, canEditRoom, canManageRoom, roomRole, roomRoleLabel,
} from './permissions.js?v=20261217zu';

/* ---------------------------------------------------------------------- AI */

const AI_PROMPTS = [
  'Plan my evening',
  'What is due this week?',
  'Quiz me on Biology',
  'How is my grade in Mathematics?',
  'Make a 3-day revision plan',
];

export function aiMessagesHtml(ctx) {
  const { state, ui } = ctx;
  const chat = state.chat || [];
  if (!chat.length && !ui.aiPending) {
    const first = String((state.profile && state.profile.name) || 'there').split(/\s+/)[0];
    return `<div class="msg assistant">
      <div class="msg-meta">${icon('spark', 12)} AI helper</div>
      <div class="bubble">${esc(`Hi ${first}. Ask me about your deadlines, your week or a topic you are revising. In this mockup I read only the planner data on this page.`)}</div>
    </div>`;
  }
  const html = chat.map((m) => `<div class="msg ${m.role === 'user' ? 'user' : 'assistant'}">
      <div class="msg-meta">${m.role === 'user' ? 'You' : `${icon('spark', 12)} AI helper`} · ${esc(formatTime(m.at))}</div>
      <div class="bubble">${esc(m.text)}</div>
    </div>`).join('');
  const pending = ui.aiPending
    ? `<div class="msg assistant"><div class="msg-meta">${icon('spark', 12)} AI helper</div><div class="bubble">Thinking about your planner…</div></div>`
    : '';
  return html + pending;
}

export function viewAi(ctx) {
  const { state, ui, todayKey } = ctx;
  const open = openTasks(state.tasks);
  const late = open.filter((t) => t.due && t.due < todayKey).length;
  const cardsDue = (state.decks || []).reduce((n, d) => n + dueCards(d.cards, todayKey).length, 0);
  const next = [...open].filter((t) => t.due).sort((a, b) => String(a.due).localeCompare(String(b.due)))[0] || null;
  const focusToday = minutesOn(state.sessions, todayKey);
  const chat = state.chat || [];

  return `<div class="page-head">
      <div class="page-head-main">
        <div class="eyebrow">Connect</div>
        <h1 class="page-title">AI helper</h1>
        <p class="page-sub">Ask about your week, your deadlines or a topic. Answers here come from your own planner data on this page.</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn" data-act="ai-clear">${icon('trash', 14)} Clear chat</button>
      </div>
    </div>
    <div class="ai-layout">
      <section class="card chat-box">
        <div class="form-row" style="padding:10px 12px;border-bottom:1px solid var(--card-line-soft);flex-wrap:nowrap">
          <span class="status-chip mock">${icon('spark', 12)} Demo replies</span>
          <span class="hint">Google Gemini in the real build</span>
          <span class="hint" style="margin-left:auto">${pl(chat.length, 'message')} saved</span>
        </div>
        <div class="chat-scroll" id="chat-scroll">${aiMessagesHtml(ctx)}</div>
        <div class="chip-row" aria-label="Suggested questions">
          ${AI_PROMPTS.map((p) => `<button type="button" class="prompt-chip" data-act="ai-chip" data-text="${esc(p)}">${esc(p)}</button>`).join('')}
        </div>
        <form class="chat-compose" data-form="ai-send">
          <input class="input" id="ai-input" name="text" placeholder="Ask about your day, deadlines, notes or a subject…" aria-label="Message the helper" autocomplete="off" required maxlength="400" />
          <button class="btn primary" type="submit" aria-label="Send message">${icon('send', 15)}</button>
        </form>
      </section>
      <div class="stack">
        <section class="card">
          <div class="card-head">
            <span class="card-title">${icon('spark', 15)} Gemini connection</span>
            <span class="status-chip mock" style="margin-left:auto">Not connected</span>
          </div>
          <div class="gemini-row">
            <span class="gemini-logo" aria-hidden="true">${icon('spark', 18)}</span>
            <div>
              <div style="font-weight:700">Google Gemini AI</div>
              <div class="hint">Mockup only. No request leaves this page.</div>
            </div>
          </div>
          <div class="mock-note" style="margin-top:12px">${icon('info', 15)}<span>In the real build you add a Gemini API key. The helper then sends your question plus a short summary of your planner. Chat history stays in your account.</span></div>
        </section>
        <section class="card">
          <div class="card-head">
            <span class="card-title">${icon('eye', 15)} What the helper can see</span>
          </div>
          <div class="context-list">
            <div>${icon('tasks', 14)} ${pl(open.length, 'open task')}${late ? ` · ${late} overdue` : ''}</div>
            <div>${icon('flag', 14)} ${next ? `Next deadline: ${esc(cut(next.title, 34))} (${esc(relativeDue(next.due, todayKey))})` : 'No dated tasks yet'}</div>
            <div>${icon('cards', 14)} ${pl(cardsDue, 'flashcard')} due for review</div>
            <div>${icon('timer', 14)} ${focusToday} focus min today</div>
            <div>${icon('notes', 14)} ${pl((state.notes || []).length, 'note')} in Notes</div>
          </div>
          <p class="hint" style="margin-top:10px">Demo answers use simple rules over these numbers. The full build would pass the same summary to Gemini.</p>
        </section>
        <section class="card">
          <div class="card-head">
            <span class="card-title">${icon('book', 15)} Planner support</span>
          </div>
          <div class="context-list">
            <div>${icon('calendar', 14)} Plan a realistic focus block for tonight</div>
            <div>${icon('notes', 14)} Explain a concept from your notes</div>
            <div>${icon('cards', 14)} Quiz you with questions on a subject</div>
            <div>${icon('grades', 14)} Check what mark you need on the final</div>
          </div>
        </section>
      </div>
    </div>`;
}

/* ------------------------------------------------------------------- rooms */

const STICKY_COLORS = {
  yellow: '#ffe08a',
  blue: '#b9d9f7',
  pink: '#f8bfd0',
  green: '#c3e6bd',
  orange: '#f8d2a8',
  violet: '#d9cdf8',
};

function avatar(who, me, size = '') {
  return `<span class="avatar${size ? ' ' + size : ''}${who === me ? ' me' : ''}" style="--av:${colorForName(who)}" title="${esc(who)}">${esc(initials(who))}</span>`;
}

function roomChatHtml(room, state, canEdit = true) {
  const me = (state.profile && state.profile.name) || 'You';
  const msgs = [...(room.chat || [])].sort((a, b) => String(a.at).localeCompare(String(b.at)));
  const body = msgs.length
    ? msgs.map((m) => {
      const mine = m.who === me;
      return `<div class="room-msg${mine ? ' me' : ''}">
        ${avatar(m.who, me)}
        <div class="room-msg-main">
          <div class="room-msg-head"><b>${esc(m.who)}${mine ? ' (you)' : ''}</b><span>${esc(timeAgo(m.at))}</span></div>
          <button type="button" class="room-msg-bubble" data-act="obj-open" data-object="room-msg" data-id="${esc(m.id)}" title="View message" style="text-align:left">${esc(m.text)}</button>
        </div>
      </div>`;
    }).join('')
    : '<div class="empty">No messages yet. Say hello and share what you are studying.</div>';
  const compose = canEdit
    ? `<form class="chat-compose" data-form="room-chat" style="border-radius:10px;border:1px solid var(--card-line-soft);margin-top:8px">
      <input class="input" name="text" placeholder="Message the room…" aria-label="Message the room" autocomplete="off" required maxlength="500" />
      <button class="btn primary" type="submit" aria-label="Send message">${icon('send', 15)}</button>
    </form>
    <p class="hint" style="margin-top:8px">Mockup: messages save in this browser only. The real build shares them live between room members.</p>`
    : '<p class="hint" style="margin-top:10px">Read-only: your role in this room cannot post messages.</p>';
  return `<div class="room-chat-scroll" id="room-chat-scroll">${body}</div>${compose}`;
}

function roomBoardHtml(room, state, todayKey, canEdit = true) {
  const board = room.board || [];
  const tasks = state.tasks || [];
  const notesHtml = board.map((s, i) => {
    const isTodo = s.kind === 'todo';
    const task = isTodo && s.taskId ? tasks.find((t) => t.id === s.taskId) : null;
    const done = isTodo ? (task ? Boolean(task.done) : Boolean(s.done)) : false;
    const x = Math.max(1, Math.min(66, Number(s.x) || 5));
    const y = Math.max(2, Math.min(80, Number(s.y) || 8));
    const rot = (((i % 5) - 2) * 0.8).toFixed(1);
    const col = STICKY_COLORS[s.color] || STICKY_COLORS.yellow;
    const byline = `${s.author || ''}${s.ideaId ? ' · thought' : ''}${isTodo ? (task ? ' · linked task' : ' · to-do') : s.kind === 'item' ? ` · ${s.refType || 'dashboard'} item` : ''}`;
    const check = isTodo
      ? (canEdit
        ? `<button type="button" class="sticky-check${done ? ' on' : ''}" data-act="wb-todo-toggle" data-id="${esc(s.id)}" aria-pressed="${done}" aria-label="${done ? 'Reopen to-do' : 'Complete to-do'}: ${esc(s.text)}">${icon('check', 11)}</button>`
        : `<span class="sticky-check${done ? ' on' : ''}" aria-hidden="true">${done ? icon('check', 11) : ''}</span>`)
      : '';
    const edit = canEdit
      ? `<button type="button" class="icon-btn tiny" data-act="obj-open" data-object="room-sticky" data-id="${esc(s.id)}" title="View and edit note" aria-label="View and edit note: ${esc(s.text)}" style="position:absolute;top:3px;right:3px;width:20px;height:20px;background:transparent">${icon('edit', 11)}</button>`
      : '';
    return `<div class="sticky${isTodo ? ' sticky-todo' : ''}${done ? ' done' : ''}" data-sticky="${esc(s.id)}" style="left:${x}%;top:${y}%;--sticky:${col};--rot:${rot}deg">${check}${edit}<span class="sticky-text">${esc(s.text)}</span><small>${esc(byline)}</small></div>`;
  }).join('');

  const items = calendarItems(state);
  const pinTasks = items.filter((it) => it.refType === 'task' && !it.done && it.end >= todayKey).slice(0, 10);
  const pinEvents = items.filter((it) => it.refType === 'event' && it.end >= todayKey).slice(0, 8);
  const pinLoose = items.filter((it) => it.refType === 'loose').slice(0, 8);
  const pinOpt = (it) => `<option value="${it.refType}:${esc(it.refId)}">${esc(cut(it.title, 46))}${it.refType === 'task' ? ` · due ${esc(formatDayMonth(it.end))}` : it.refType === 'event' ? ` · ${esc(formatDayMonth(it.start))}${it.start !== it.end ? `–${esc(formatDayMonth(it.end))}` : ''} · ${esc(calCatLabel(eventCategory(it.item)))}` : ' · loose card'}</option>`;
  const pinGroups = [
    pinTasks.length ? `<optgroup label="Today’s plan and open tasks">${pinTasks.map(pinOpt).join('')}</optgroup>` : '',
    pinEvents.length ? `<optgroup label="Calendar events">${pinEvents.map(pinOpt).join('')}</optgroup>` : '',
    pinLoose.length ? `<optgroup label="Loose items">${pinLoose.map(pinOpt).join('')}</optgroup>` : '',
  ].join('');

  const guide = canEdit
    ? 'Drag a note to move it. To-do scraps have a checkbox and stay linked to their task. Double-click a note to remove it. Positions save in this browser.'
    : 'Read-only: your role in this room can read the board, but cannot move, edit or add notes.';
  const controls = canEdit
    ? `<div class="wb-forms">
      <form class="quick-add" data-form="room-sticky">
        <input class="input" name="text" placeholder="Add a sticky note…" aria-label="Sticky note text" autocomplete="off" required maxlength="120" />
        <button class="btn primary" type="submit">${icon('plus', 14)} Add note</button>
      </form>
      <form class="quick-add" data-form="wb-todo-add">
        <input class="input" name="text" placeholder="Add a to-do scrap…" aria-label="To-do scrap text" autocomplete="off" required maxlength="120" />
        <button class="btn primary" type="submit">${icon('check', 14)} Add to-do</button>
      </form>
    </div>
    <form class="wb-pin-form" data-form="wb-pin">
      <label class="field"><span class="field-label">Pin a dashboard item to the board</span>
        <select class="input small" name="ref" aria-label="Pin dashboard item to whiteboard" required>
          <option value="">Pick a task, event or loose item…</option>
          ${pinGroups}
        </select>
      </label>
      <button class="btn small primary" type="submit">${icon('link', 13)} Pin to board</button>
    </form>
    <p class="hint" style="margin-top:8px">Pinned tasks become to-do scraps with a checkbox linked to the task. Pinned events and loose items become linked notes. A to-do scrap can also be added as a task from the Calendar.</p>`
    : '';
  return `<p class="hint" style="margin-bottom:10px">${guide}</p>
    <div class="wb-board" id="wb-board">
      <div class="wb-todo-zone"><span>To-do scraps${board.some((s) => s.kind === 'todo') ? ` · ${board.filter((s) => s.kind === 'todo').length}` : ''}</span></div>
      ${notesHtml || '<div class="empty" style="position:absolute;inset:0 0 38% 0;display:flex;align-items:center;justify-content:center;z-index:1">No sticky notes yet. Add the first note or to-do scrap below.</div>'}
    </div>
    ${controls}`;
}

function roomDocsHtml(room, state, ui, canEdit = true) {
  const docs = room.docs || [];
  const selected = docs.find((d) => d.id === ui.docId) || docs[0] || null;
  return `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px;align-items:start">
    <div>
      <div class="card-head">
        <span class="card-title">${icon('doc', 15)} Shared docs</span>
        <span class="hint" style="margin-left:auto">${pl(docs.length, 'file')}</span>
      </div>
            ${docs.length ? docs.map((d) => `<div style="display:flex;align-items:center;gap:4px">
          <button type="button" class="doc-row" data-act="room-doc" data-id="${esc(d.id)}">
            <span class="ico-wrap tone-blue">${icon('doc', 15)}</span>
            <span class="doc-main">
              <span class="doc-title${d.id === (selected && selected.id) ? ' on' : ''}">${esc(d.title)}</span>
              <span class="doc-sub">${esc(d.author || 'Someone')} · ${esc(timeAgo(d.updatedAt))}</span>
            </span>
          </button>
          ${canEdit ? `<button type="button" class="icon-btn tiny" data-act="obj-open" data-object="room-doc" data-id="${esc(d.id)}" title="View and edit doc" aria-label="View and edit doc: ${esc(d.title)}">${icon('edit', 12)}</button>` : ''}
        </div>`).join('') : '<div class="empty">No shared docs yet. Add the first one below.</div>'} 
      ${canEdit ? `<form class="quick-add" data-form="room-doc-add">
        <input class="input" name="title" placeholder="New doc title…" aria-label="New document title" autocomplete="off" required maxlength="80" />
        <button class="btn small primary" type="submit">${icon('plus', 13)} Create doc</button>
      </form>` : ''}
    </div>
    <div>
      ${selected ? `<div class="card-head">
          <span class="card-title">${icon('edit', 15)} <button type="button" class="item-open-btn" data-act="obj-open" data-object="room-doc" data-id="${esc(selected.id)}" title="View doc">${esc(selected.title)}</button></span>
          <span class="hint" style="margin-left:auto">by ${esc(selected.author || 'Someone')}</span>
        </div>
        <textarea class="input doc-preview" data-room-doc-body="${esc(selected.id)}" rows="10" style="width:100%;min-height:210px;resize:vertical" aria-label="${canEdit ? 'Edit' : 'Read'} ${esc(selected.title)}"${canEdit ? '' : ' readonly'}>${esc(selected.body || '')}</textarea>
        <p class="hint" style="margin-top:8px">${canEdit ? 'Mockup: you can edit this shared doc in place. The real build would sync edits live between room members.' : 'Read-only: your role in this room cannot edit shared docs.'}</p>`
        : '<div class="empty">Pick a document on the left to read it.</div>'}
    </div>
  </div>`;
}

function roomCalendarHtml(room, todayKey, canEdit = true) {
  const events = [...(room.events || [])].sort((a, b) => String(a.date).localeCompare(String(b.date)));
  return `${events.length ? events.map((e) => {
      const diff = dayDiff(todayKey, e.date);
      const rel = diff === 0 ? 'Today' : diff === 1 ? 'Tomorrow' : relativeDue(e.date, todayKey);
      return `<div class="event-row">
        <div class="event-date"><b>${esc(String(Number(e.date.slice(8, 10))))}</b><span>${esc(monthShort(e.date).split(' ')[0])}</span></div>
        <div class="task-main">
          <button type="button" class="task-title item-open-btn" style="font-size:13px" data-act="obj-open" data-object="room-event" data-id="${esc(e.id)}" title="View room event">${esc(e.title)}</button>
          <div class="task-meta" style="margin-top:3px">
            <span>Added by ${esc(e.by || 'Someone')}</span>
            <span class="due-chip${diff === 0 ? ' today' : ''}">${icon('clock', 12)} ${esc(rel)}</span>
          </div>
        </div>
        ${canEdit ? `<button type="button" class="icon-btn tiny" data-act="room-event-del" data-id="${esc(e.id)}" title="Remove event" aria-label="Remove event ${esc(e.title)}">${icon('close', 13)}</button>` : ''}
      </div>`;
    }).join('') : '<div class="empty">No group dates yet. Add a session, quiz or deadline so everyone sees it.</div>'}
    ${canEdit ? `<form class="quick-add" data-form="room-event-add">
      <input class="input" name="title" placeholder="Group event or deadline…" aria-label="Event title" autocomplete="off" required maxlength="90" />
      <input class="input small" name="date" type="date" value="${esc(addDays(todayKey, 1))}" aria-label="Event date" required />
      <button class="btn small primary" type="submit">${icon('plus', 13)} Add to shared calendar</button>
    </form>
    <p class="hint" style="margin-top:8px">Mockup: the shared calendar stays in this browser. The real build shows it to every room member.</p>`
      : '<p class="hint" style="margin-top:10px">Read-only: your role in this room cannot add or remove shared dates.</p>'}`;
}

function roomMembersHtml(room, state, ui, canManage, canEdit) {
  const me = (state.profile && state.profile.name) || 'You';
  const members = room.members || [];
  const roles = room.roles && typeof room.roles === 'object' ? room.roles : {};
  const rows = members.map((name) => {
    const role = ROOM_ROLES.includes(roles[name]) ? roles[name] : 'editor';
    if (canManage) {
      return `<div class="room-member-row">
          ${avatar(name, me)}
          <span class="room-member-name">${esc(name)}${name === me ? ' (you)' : ''}</span>
          <select class="input small" data-room-role data-member="${esc(name)}" aria-label="Role for ${esc(name)}">${ROOM_ROLES.map((r) => `<option value="${r}"${r === role ? ' selected' : ''}>${esc(ROOM_ROLE_LABELS[r])}</option>`).join('')}</select>
          <button type="button" class="icon-btn tiny" data-act="room-member-del" data-member="${esc(name)}" title="Remove member" aria-label="Remove ${esc(name)} from the room">${icon('close', 12)}</button>
        </div>`;
    }
    return `<div class="room-member-row">${avatar(name, me)}<span class="room-member-name">${esc(name)}${name === me ? ' (you)' : ''}</span><span class="status-chip">${esc(ROOM_ROLE_LABELS[role])}</span></div>`;
  }).join('');
  const addForm = canManage
    ? `<form class="room-member-form" data-form="room-member-add">
        <input class="input small" name="name" placeholder="Invite by name…" maxlength="80" autocomplete="off" aria-label="Member name" required />
        <select class="input small" name="role" aria-label="Role for the new member"><option value="editor">Editor</option><option value="viewer">Viewer (read-only)</option><option value="owner">Owner</option></select>
        <button type="submit" class="btn small primary">${icon('plus', 12)} Add member</button>
      </form>`
    : '<p class="hint" style="margin-top:10px">Only a room owner can add members or change roles.</p>';
  const guestBox = room.isPublic
    ? `<div class="room-guest-box">${icon('globe', 14)}<span><b>Public guest view.</b> Anyone with the guest link can read this room, but cannot post or change it.</span><button type="button" class="btn small" data-act="room-guest-open" data-id="${esc(room.id)}">${icon('eye', 12)} Preview guest view</button><button type="button" class="btn small" data-act="room-guest-link">${icon('link', 12)} Copy guest link</button></div>`
    : `<div class="room-guest-box">${icon('lock', 14)}<span><b>Private room.</b> Only invited members can open it. Guests have no access.</span></div>`;
  return `<p class="hint" style="margin-bottom:10px">Room roles: owners manage members and settings, editors can change chat, board, docs and dates, viewers and guests are read-only.${canEdit ? '' : ' This room is read-only for you.'}</p>
    <div class="room-member-list">${rows || '<div class="empty">No members yet.</div>'}</div>
    ${addForm}
    ${guestBox}`;
}

export function viewRooms(ctx) {
  const { state, ui, todayKey } = ctx;
  const me = (state.profile && state.profile.name) || 'You';
  const rooms = state.rooms || [];
  const active = ui.roomId ? rooms.find((r) => r.id === ui.roomId) : null;
  const defaultSubject = (state.subjects[0] && state.subjects[0].id) || '';

  if (ui.roomId && !active) {
    return `<div class="page-head"><div class="page-head-main"><div class="eyebrow">Connect</div><h1 class="page-title">Shared rooms</h1><p class="page-sub">That room no longer exists.</p></div></div>
      <section class="card"><div class="empty">Pick another room or create a new one.<br><br><button type="button" class="btn primary" data-act="room-back">${icon('left', 14)} All rooms</button></div></section>`;
  }

  if (active) {
    const room = active;
    const subj = subjectOf(room.subject);
    const tab = ui.roomTab || 'chat';
    const role = roomRole(room, state, ui);
    if (!role) {
      return `<div class="page-head">
          <div class="page-head-main"><div class="eyebrow">Connect · Shared rooms</div><h1 class="page-title">${esc(room.name)}</h1>
          <p class="page-sub">This room is private. Your current role has no access.</p></div>
          <div class="page-actions"><button type="button" class="btn small" data-act="room-back">${icon('left', 14)} All rooms</button></div>
        </div>
        <section class="card"><div class="empty">${icon('lock', 18)}<br />This private room is invite only. Ask a room owner to add you as a member.<br /><br /><button type="button" class="btn primary" data-act="room-back">${icon('left', 14)} All rooms</button></div></section>`;
    }
    const canEdit = canEditRoom(room, state, ui);
    const canManage = canManageRoom(room, state, ui);
    const tabs = [
      ['chat', 'Chat', 'chat', (room.chat || []).length],
      ['board', 'Whiteboard', 'board', (room.board || []).length],
      ['docs', 'Docs', 'doc', (room.docs || []).length],
      ['calendar', 'Calendar', 'calendar', (room.events || []).length],
      ['members', 'Members', 'teacher', (room.members || []).length],
    ];
    let body = '';
    if (tab === 'members') body = roomMembersHtml(room, state, ui, canManage, canEdit);
    else if (tab === 'board') body = roomBoardHtml(room, state, todayKey, canEdit);
    else if (tab === 'docs') body = roomDocsHtml(room, state, ui, canEdit);
    else if (tab === 'calendar') body = roomCalendarHtml(room, todayKey, canEdit);
    else body = roomChatHtml(room, state, canEdit);
    const readonlyNote = canEdit
      ? ''
      : `<div class="room-readonly-banner">${icon('lock', 14)}<span><b>Read-only room view.</b> Your role is ${esc(roomRoleLabel(role))}. You can read every section, but posting and edits are off.</span></div>`;

    return `<div class="page-head">
        <div class="page-head-main">
          <div class="eyebrow">Connect · Shared rooms</div>
          <h1 class="page-title"><button type="button" class="item-open-btn" data-act="obj-open" data-object="room" data-id="${esc(room.id)}" title="${canEdit ? 'View and edit room' : 'View room'}">${esc(room.name)}</button></h1>
        </div>
        <div class="page-actions">
          <button type="button" class="btn small" data-act="room-back">${icon('left', 14)} All rooms</button>
        </div>
      </div>
      <section class="card room-head-card" style="margin-bottom:14px">
        <div class="room-head">
          <span class="ico-wrap lg" style="background:${esc(subj.color)}1f;color:${esc(subj.color)}">${icon('rooms', 20)}</span>
          <div class="task-main">
            <h2><button type="button" class="item-open-btn" data-act="obj-open" data-object="room" data-id="${esc(room.id)}" title="${canEdit ? 'View and edit room' : 'View room'}">${esc(room.name)}</button></h2>
            <div class="room-head-sub">
              ${subjChip(state, room.subject)}
              <span class="status-chip">${icon(room.isPublic ? 'globe' : 'lock', 12)} ${room.isPublic ? 'Public room' : 'Private room'}</span>
              <span class="status-chip role-chip role-${esc(role)}">${icon(canEdit ? 'teacher' : 'lock', 12)} ${esc(roomRoleLabel(role))}</span>
              <span><span class="live-dot"></span> ${Number(room.online) || 0} online</span>
              <span>${pl((room.members || []).length, 'member')}</span>
            </div>
            <p class="room-desc" style="margin-top:6px">${esc(room.desc || '')}</p>
            <div class="room-meta" style="margin-top:8px">
              <span class="avatars">${(room.members || []).slice(0, 6).map((m) => avatar(m, me)).join('')}</span>
              <span>${room.isPublic ? 'Anyone with the guest link can view read-only' : 'Only invited members can open this room'}</span>
            </div>
          </div>
        </div>
        ${readonlyNote}
        <div class="room-tabs" role="tablist" aria-label="Room sections">
          ${tabs.map(([key, label, ic, count]) => `<button type="button" class="room-tab${tab === key ? ' on' : ''}" data-act="room-tab" data-tab="${key}" role="tab" aria-selected="${tab === key}">${icon(ic, 14)} ${label} <span class="count">${count}</span></button>`).join('')}
        </div>
      </section>
      <section class="card">${body}</section>`;
  }

  const visibleRooms = rooms.filter((room) => roomRole(room, state, ui) !== null);
  const cards = visibleRooms.map((room) => {
    const subj = subjectOf(room.subject);
    const members = room.members || [];
    const role = roomRole(room, state, ui);
    const editable = canEditRoom(room, state, ui);
    return `<article class="card room-card">
      <div class="room-strip" style="--room-c:${esc(subj.color)}"></div>
      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px">
        <h3><button type="button" class="item-open-btn" data-act="obj-open" data-object="room" data-id="${esc(room.id)}" title="${editable ? 'View and edit room' : 'View room'}">${esc(room.name)}</button></h3>
        <span class="status-chip">${icon(room.isPublic ? 'globe' : 'lock', 12)} ${room.isPublic ? 'Public' : 'Private'}</span>
      </div>
      <p class="room-desc">${esc(room.desc || '')}</p>
      <div class="room-meta">
        ${subjChip(state, room.subject)}
        <span class="status-chip role-chip role-${esc(role)}">${icon(editable ? 'teacher' : 'lock', 11)} ${esc(roomRoleLabel(role))}</span>
        <span class="avatars">${members.slice(0, 4).map((m) => avatar(m, me)).join('')}${members.length > 4 ? `<span class="hint">+${members.length - 4}</span>` : ''}</span>
        <span><span class="live-dot"></span> ${Number(room.online) || 0} online</span>
      </div>
      <div class="room-meta">
        <span>${(room.chat || []).length} chat</span>·<span>${(room.board || []).length} sticky notes</span>·<span>${(room.docs || []).length} docs</span>·<span>${(room.events || []).length} events</span>
      </div>
      <button type="button" class="btn primary block" data-act="room-open" data-id="${esc(room.id)}">${icon('rooms', 14)} ${editable ? 'Open room' : 'Open read-only'}</button>
    </article>`;
  }).join('');

  return `<div class="page-head">
      <div class="page-head-main">
        <div class="eyebrow">Connect</div>
        <h1 class="page-title">Shared rooms</h1>
        <p class="page-sub">A home for a class, a project or a group: chat, a shared whiteboard, docs and a shared calendar in one place.</p>
      </div>
      <div class="page-actions">
        <span class="status-chip mock">${icon('lock', 12)} Mockup · local only</span>
      </div>
    </div>

    <div class="mock-note" style="margin-bottom:16px">${icon('info', 15)}<span><b>Roles work in this browser.</b> Room owners manage members, editors can change the room, viewers and guests are read-only. Data still saves in this browser only; live sharing between devices needs a real-time server.</span></div>

    ${visibleRooms.length ? `<div class="room-grid" style="margin-bottom:16px">${cards}</div>` : '<section class="card" style="margin-bottom:16px"><div class="empty">No rooms are visible for your current role. Switch back to your owner view to see private rooms.</div></section>'}

    <section class="card">
      <div class="card-head">
        <span class="card-title">${icon('plus', 15)} Create a shared room</span>
        <span class="hint" style="margin-left:auto">Public rooms can be found by anyone · private rooms are invite only</span>
      </div>
      <form class="form-grid" data-form="create-room">
        <div class="field full"><label for="cr-name">Room name</label><input class="input" id="cr-name" name="name" placeholder="e.g. Project team — weekly check-in" required maxlength="70" /></div>
        <div class="field"><label for="cr-subject">Subject</label><select class="input" id="cr-subject" name="subject">${optionsSubjects(state, defaultSubject)}</select></div>
        <div class="field"><label for="cr-vis">Who can join?</label><select class="input" id="cr-vis" name="visibility"><option value="public">Public — anyone with the link</option><option value="private">Private — invited members only</option></select></div>
        <div class="field full"><label for="cr-desc">What is the room for?</label><input class="input" id="cr-desc" name="desc" placeholder="e.g. Go through the lab checklist together on Thursday" maxlength="140" /></div>
        <div class="form-foot full"><button class="btn primary" type="submit">${icon('plus', 14)} Create room</button></div>
      </form>
    </section>`;
}
