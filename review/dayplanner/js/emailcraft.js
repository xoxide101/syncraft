// Emailcraft mailbox data for the day planner mockup.
// Emailcraft keeps one mailbox document: account details plus a list of
// messages. The Emails tile reads this block and shows the newest first.

import { addDays } from './logic.js?v=20261217zf';

function at(dayKey, hour, minute = 0) {
  const [y, m, d] = dayKey.split('-').map(Number);
  return new Date(y, m - 1, d, hour, minute, 0, 0).toISOString();
}

function cleanLine(value, max) {
  return String(value == null ? '' : value).replace(/\s+/g, ' ').trim().slice(0, max);
}

export function makeEmailcraftSeed(today = new Date().toISOString().slice(0, 10)) {
  const t = today;
  const mailbox = 'maya.chen@northfield.edu';
  const messages = [
    { id: 'em-01', from: 'Dr. Lena Ortiz', fromEmail: 'l.ortiz@northfield.edu', subject: 'Lab report feedback', preview: 'Your cell division draft is strong. Check the spindle checkpoint paragraph before Friday.', receivedAt: at(addDays(t, 0), 9, 42), unread: true, starred: true },
    { id: 'em-02', from: 'Northfield Library', fromEmail: 'library@northfield.edu', subject: 'Book return reminder', preview: 'The chapter five reading list is due back tomorrow. Renew it online if you still need it.', receivedAt: at(addDays(t, 0), 8, 15), unread: true },
    { id: 'em-03', from: 'Field Notes Supply', fromEmail: 'orders@fieldnotessupply.co', subject: 'Cork sample pack shipped', preview: 'Your second sample pack ships today. The tracking link is in your account.', receivedAt: at(addDays(t, 0), 7, 50), unread: true },
    { id: 'em-04', from: 'Sam Rivera', fromEmail: 'sam.rivera@northfield.edu', subject: 'Cell cycle slides', preview: 'I shared the study group slides and the two checkpoint diagrams we drew.', receivedAt: at(addDays(t, -1), 18, 20) },
    { id: 'em-05', from: 'Prof. Daniel Hart', fromEmail: 'd.hart@northfield.edu', subject: 'WWI essay sources', preview: 'Start with the two primary sources on the reading list and cite them in your outline.', receivedAt: at(addDays(t, -1), 16, 5) },
    { id: 'em-06', from: 'Print Studio', fromEmail: 'hello@printstudio.local', subject: 'Menu cards proof ready', preview: 'The first menu card proof is ready to check. Reply with any changes before Thursday.', receivedAt: at(addDays(t, -1), 12, 40), unread: true },
    { id: 'em-07', from: 'Math Help Centre', fromEmail: 'mathhelp@northfield.edu', subject: 'Problem set 6 session', preview: 'Drop-in help for integration runs Tuesday at 16:00 in Room 204.', receivedAt: at(addDays(t, -2), 17, 30) },
    { id: 'em-08', from: 'Priya Nair', fromEmail: 'priya.nair@example.com', subject: 'Cork stall on Saturday?', preview: 'Are you free to share the market stall this Saturday morning? I can bring the table.', receivedAt: at(addDays(t, -2), 11, 10), unread: true },
    { id: 'em-09', from: 'Bookshop on Mill Street', fromEmail: 'orders@millstreetbooks.co', subject: 'Order collected', preview: 'Thanks for picking up your order. Your receipt is attached for your records.', receivedAt: at(addDays(t, -2), 9, 5) },
    { id: 'em-10', from: 'CS Teaching Team', fromEmail: 'cs-teaching@northfield.edu', subject: 'Recursion quiz room change', preview: 'The algorithms quiz moves to Lecture Hall B on Friday at 11:00.', receivedAt: at(addDays(t, -3), 15, 45) },
    { id: 'em-11', from: 'Noa Williams', fromEmail: 'noa.williams@northfield.edu', subject: 'Flashcards for history', preview: 'I added ten new cards for the imperialism chapter. Feel free to copy the deck.', receivedAt: at(addDays(t, -3), 10, 20) },
    { id: 'em-12', from: 'Studio Co-op', fromEmail: 'admin@studiocoop.local', subject: 'Invoice for cork press', preview: 'Invoice 2041 for the cork press hire is ready to pay by the end of the month.', receivedAt: at(addDays(t, -4), 18, 0) },
    { id: 'em-13', from: 'Dr. Lena Ortiz', fromEmail: 'l.ortiz@northfield.edu', subject: 'Extra lab slot on Thursday', preview: 'I opened one extra lab slot on Thursday afternoon if you want to finish your practical.', receivedAt: at(addDays(t, -4), 13, 15), starred: true },
    { id: 'em-14', from: 'Student Services', fromEmail: 'services@northfield.edu', subject: 'Bursary form received', preview: 'We received your bursary form. No more documents are needed right now.', receivedAt: at(addDays(t, -5), 9, 30) },
    { id: 'em-15', from: 'Northfield Library', fromEmail: 'library@northfield.edu', subject: 'Hold ready: Cell Biology', preview: 'Your reserved copy of Cell Biology is ready to collect from the front desk.', receivedAt: at(addDays(t, -5), 8, 10) },
    { id: 'em-16', from: 'Sam Rivera', fromEmail: 'sam.rivera@northfield.edu', subject: 'Group project outline', preview: 'Here is the outline we agreed in class. Add your part before Monday.', receivedAt: at(addDays(t, -6), 16, 50) },
    { id: 'em-17', from: 'Field Notes Supply', fromEmail: 'orders@fieldnotessupply.co', subject: 'Care sheet for cork testers', preview: 'Keep the samples dry and press each one for at least two days before you judge it.', receivedAt: at(addDays(t, -6), 11, 0) },
    { id: 'em-18', from: 'Prof. Daniel Hart', fromEmail: 'd.hart@northfield.edu', subject: 'Essay outline feedback', preview: 'Your causes of WWI outline is clear. Tighten the second paragraph and add one source.', receivedAt: at(addDays(t, -7), 14, 25) },
    { id: 'em-19', from: 'Campus Print', fromEmail: 'print@northfield.edu', subject: 'Flashcard printing quote', preview: 'A pack of 200 cards on thick stock costs 14 pounds and takes two days.', receivedAt: at(addDays(t, -7), 9, 45) },
    { id: 'em-20', from: 'Priya Nair', fromEmail: 'priya.nair@example.com', subject: 'Stall photos for the launch', preview: 'I sorted the stall photos from last week. The three best ones are in this folder.', receivedAt: at(addDays(t, -8), 17, 5) },
    { id: 'em-21', from: 'Math Dept', fromEmail: 'maths@northfield.edu', subject: 'Quiz revision sheet', preview: 'The revision sheet for the integration quiz is now on the course page.', receivedAt: at(addDays(t, -8), 10, 30) },
    { id: 'em-22', from: 'Noa Williams', fromEmail: 'noa.williams@northfield.edu', subject: 'Notes from Friday’s lecture', preview: 'I typed up my notes from Friday. Check the section on the spindle checkpoint.', receivedAt: at(addDays(t, -9), 15, 0) },
    { id: 'em-23', from: 'Bookshop on Mill Street', fromEmail: 'orders@millstreetbooks.co', subject: 'New biology workbook', preview: 'The new biology workbook is in stock. We can hold a copy for you until Friday.', receivedAt: at(addDays(t, -9), 8, 40) },
    { id: 'em-24', from: 'Studio Co-op', fromEmail: 'admin@studiocoop.local', subject: 'Booth rota for the market', preview: 'The market rota is open. Pick a two hour slot for Saturday or Sunday.', receivedAt: at(addDays(t, -10), 18, 10) },
    { id: 'em-25', from: 'Student Services', fromEmail: 'services@northfield.edu', subject: 'Library card renewal', preview: 'Your library card expires at the end of the month. Renew it at the front desk.', receivedAt: at(addDays(t, -10), 12, 5) },
    { id: 'em-26', from: 'Campus Print', fromEmail: 'print@northfield.edu', subject: 'Flashcard order proof', preview: 'Your flashcard order proof is attached. Confirm the wording and we will print it.', receivedAt: at(addDays(t, -11), 16, 35) },
    { id: 'em-27', from: 'CS Teaching Team', fromEmail: 'cs-teaching@northfield.edu', subject: 'Big-O recap recording', preview: 'The recap recording from this week is online. It covers the quiz topics in 20 minutes.', receivedAt: at(addDays(t, -11), 9, 20) },
    { id: 'em-28', from: 'Dr. Lena Ortiz', fromEmail: 'l.ortiz@northfield.edu', subject: 'Midterm quiz reminders', preview: 'Bring a pencil and your student card. The quiz covers the cell cycle and mitosis stages.', receivedAt: at(addDays(t, -12), 14, 0) },
    { id: 'em-29', from: 'Northfield Library', fromEmail: 'library@northfield.edu', subject: 'Overdue fine cleared', preview: 'Your overdue fine is cleared after you returned the book on Monday. Thank you.', receivedAt: at(addDays(t, -12), 8, 30) },
    { id: 'em-30', from: 'Sam Rivera', fromEmail: 'sam.rivera@northfield.edu', subject: 'Weekend study plan', preview: 'Shall we study at the library on Saturday morning? I booked a room for two hours.', receivedAt: at(addDays(t, -13), 17, 10) },
    { id: 'em-31', from: 'Field Notes Supply', fromEmail: 'orders@fieldnotessupply.co', subject: 'New cork samples arrived', preview: 'Three new cork grades are in stock. Tell us which one you want to test next.', receivedAt: at(addDays(t, -13), 10, 15) },
    { id: 'em-32', from: 'Prof. Daniel Hart', fromEmail: 'd.hart@northfield.edu', subject: 'Reading list for week 8', preview: 'Next week we cover the treaty negotiations. Read chapters four and five before class.', receivedAt: at(addDays(t, -14), 15, 40) },
    { id: 'em-sent-1', from: 'Maya Chen', fromEmail: mailbox, subject: 'Re: Cork sample pack shipped', preview: 'Thanks. Please send the firmer grade as well.', receivedAt: at(addDays(t, 0), 10, 5), folder: 'sent' },
  ];
  return {
    account: { name: 'Maya Chen', address: mailbox },
    messages: messages.map((msg) => ({ to: mailbox, folder: 'inbox', unread: false, starred: false, ...msg })),
  };
}

export function normalizeEmailcraft(raw, base) {
  const fallback = base && typeof base === 'object' ? base : makeEmailcraftSeed();
  const source = raw && typeof raw === 'object' ? raw : {};
  const accountRaw = source.account && typeof source.account === 'object' ? source.account : {};
  const account = {
    name: cleanLine(accountRaw.name, 80) || cleanLine(fallback.account && fallback.account.name, 80) || 'Emailcraft user',
    address: cleanLine(accountRaw.address, 120) || cleanLine(fallback.account && fallback.account.address, 120) || 'inbox@emailcraft.local',
  };
  const rawMessages = Array.isArray(source.messages)
    ? source.messages
    : (Array.isArray(fallback.messages) ? fallback.messages : []);
  const messages = [];
  const seen = new Set();
  for (const item of rawMessages) {
    if (!item || typeof item !== 'object') continue;
    let id = cleanLine(item.id, 60) || `em-${messages.length + 1}`;
    while (seen.has(id)) id = `${id}-${messages.length + 1}`;
    const from = cleanLine(item.from || item.fromName || item.sender, 120) || cleanLine(item.fromEmail, 120) || 'Emailcraft';
    const subject = cleanLine(item.subject, 180) || '(No subject)';
    const preview = cleanLine(item.preview != null ? item.preview : item.snippet, 400);
    let receivedAt = '';
    const when = new Date(item.receivedAt || item.date || item.at || '');
    if (Number.isFinite(when.getTime())) receivedAt = when.toISOString();
    messages.push({
      id,
      from,
      fromEmail: cleanLine(item.fromEmail || item.email, 120),
      subject,
      preview,
      receivedAt,
      unread: Boolean(item.unread),
      starred: Boolean(item.starred),
      folder: cleanLine(item.folder, 30).toLowerCase() || 'inbox',
    });
    seen.add(id);
    if (messages.length >= 300) break;
  }
  return { account, messages };
}

// Inbox messages only, sorted newest to oldest. limit 0 returns every message.
export function emailcraftInbox(rawEmailcraft, limit = 0) {
  const data = normalizeEmailcraft(rawEmailcraft);
  const inbox = data.messages
    .filter((msg) => msg.folder === 'inbox')
    .sort((a, b) => {
      const ta = a.receivedAt ? Date.parse(a.receivedAt) : -Infinity;
      const tb = b.receivedAt ? Date.parse(b.receivedAt) : -Infinity;
      if (tb !== ta) return tb - ta;
      return a.id.localeCompare(b.id);
    });
  const max = Math.floor(Number(limit) || 0);
  return max > 0 ? inbox.slice(0, max) : inbox;
}
