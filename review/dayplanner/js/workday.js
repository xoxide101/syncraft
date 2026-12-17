// Workday planner: undated pages inspired by a printable work planner.
// Pure data helpers only, so the tests can run them alone.

import { addDays, dateKey, startOfWeek, uid } from './logic.js';

export const MATRIX_QUADRANTS = [
  { id: 'do', num: 1, label: 'Do first', hint: 'Important & urgent' },
  { id: 'schedule', num: 2, label: 'Schedule', hint: 'Important & not urgent' },
  { id: 'delegate', num: 3, label: 'Delegate', hint: 'Not important & urgent' },
  { id: 'eliminate', num: 4, label: 'Eliminate', hint: 'Not important & not urgent' },
];
export const MATRIX_KEYS = MATRIX_QUADRANTS.map((q) => q.id);
export const PROJECT_STATUSES = ['Planning', 'In progress', 'Waiting', 'Done'];
export const DEADLINE_PRIORITIES = ['high', 'medium', 'low'];
export const REVIEW_PRIORITY_COUNT = 3;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;
const SLOT_START = 7 * 60;
const SLOT_END = 22 * 60;

function clean(value, max = 240) {
  return String(value == null ? '' : value).trim().slice(0, max);
}

function longText(value, max = 2000) {
  return String(value == null ? '' : value).slice(0, max);
}

function validDate(value) {
  const s = clean(value, 10);
  return DATE_RE.test(s) ? s : '';
}

export function timeToMinutes(value) {
  const m = TIME_RE.exec(String(value || ''));
  return m ? Number(m[1]) * 60 + Number(m[2]) : -1;
}

export function minutesToTime(minutes) {
  const n = ((Math.round(minutes) % 1440) + 1440) % 1440;
  return `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
}

// Every 15-minute line from 07:00 to 21:45.
export function slotTimes() {
  const out = [];
  for (let m = SLOT_START; m < SLOT_END; m += 15) out.push(minutesToTime(m));
  return out;
}

export const SLOT_TIMES = slotTimes();

/* ------------------------------------------------------------ normalizers */

function normMatrix(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const quadrants = {};
  for (const key of MATRIX_KEYS) {
    const list = [];
    for (const item of Array.isArray(src.quadrants && src.quadrants[key]) ? src.quadrants[key] : []) {
      if (!item || typeof item !== 'object') continue;
      const text = clean(item.text, 160);
      if (!text) continue;
      list.push({ id: clean(item.id, 60) || uid('mx'), text, done: item.done === true });
    }
    quadrants[key] = list;
  }
  return {
    goal: clean(src.goal, 160),
    date: validDate(src.date),
    quadrants,
    priorities: Array.from({ length: REVIEW_PRIORITY_COUNT }, (_, i) => clean(src.priorities && src.priorities[i], 120)),
    notes: longText(src.notes, 1000),
  };
}

function normSchedule(raw) {
  const days = {};
  const src = raw && typeof raw === 'object' ? raw : {};
  const rawDays = src.days && typeof src.days === 'object' ? src.days : {};
  for (const [day, map] of Object.entries(rawDays)) {
    if (!DATE_RE.test(day) || !map || typeof map !== 'object') continue;
    const slots = {};
    for (const [time, value] of Object.entries(map)) {
      if (timeToMinutes(time) < 0) continue;
      const text = clean(value, 120);
      if (text) slots[time] = text;
    }
    if (Object.keys(slots).length) days[day] = slots;
  }
  return { days };
}

function normActions(raw) {
  const out = [];
  for (const item of Array.isArray(raw) ? raw : []) {
    if (!item || typeof item !== 'object') continue;
    const text = clean(item.text, 160);
    if (!text) continue;
    out.push({ id: clean(item.id, 60) || uid('ma'), text, due: validDate(item.due), done: item.done === true });
  }
  return out;
}

function normMeetings(raw) {
  const out = [];
  for (const item of Array.isArray(raw) ? raw : []) {
    if (!item || typeof item !== 'object') continue;
    const topic = clean(item.topic, 120);
    if (!topic) continue;
    out.push({
      id: clean(item.id, 60) || uid('mt'),
      topic,
      date: validDate(item.date),
      time: clean(item.time, 5) && timeToMinutes(item.time) >= 0 ? clean(item.time, 5) : '',
      discussion: longText(item.discussion, 2000),
      takeaways: longText(item.takeaways, 2000),
      followUp: longText(item.followUp, 1000),
      actions: normActions(item.actions),
    });
  }
  return out;
}

function normMilestones(raw) {
  const out = [];
  for (const item of Array.isArray(raw) ? raw : []) {
    if (!item || typeof item !== 'object') continue;
    const text = clean(item.text, 160);
    if (!text) continue;
    out.push({ id: clean(item.id, 60) || uid('pm'), text, date: validDate(item.date), done: item.done === true });
  }
  return out;
}

function normProjects(raw) {
  const out = [];
  for (const item of Array.isArray(raw) ? raw : []) {
    if (!item || typeof item !== 'object') continue;
    const name = clean(item.name, 120);
    if (!name) continue;
    out.push({
      id: clean(item.id, 60) || uid('pr'),
      name,
      due: validDate(item.due),
      status: PROJECT_STATUSES.includes(item.status) ? item.status : 'Planning',
      objective: longText(item.objective, 1200),
      notes: longText(item.notes, 2000),
      resources: longText(item.resources, 1200),
      budget: clean(item.budget, 80),
      people: longText(item.people, 400),
      challenges: longText(item.challenges, 1200),
      tasks: normActions(item.tasks),
      milestones: normMilestones(item.milestones),
    });
  }
  return out;
}

function normSteps(raw) {
  const out = [];
  for (const item of Array.isArray(raw) ? raw : []) {
    if (!item || typeof item !== 'object') continue;
    const text = clean(item.text, 160);
    if (!text) continue;
    const mins = Math.round(Number(item.minutes));
    out.push({
      id: clean(item.id, 60) || uid('bs'),
      text,
      minutes: Number.isFinite(mins) && mins > 0 ? Math.min(600, mins) : 0,
      done: item.done === true,
    });
  }
  return out;
}

function normBreakdowns(raw) {
  const out = [];
  for (const item of Array.isArray(raw) ? raw : []) {
    if (!item || typeof item !== 'object') continue;
    const title = clean(item.title, 140);
    if (!title) continue;
    out.push({ id: clean(item.id, 60) || uid('bd'), title, due: validDate(item.due), steps: normSteps(item.steps) });
  }
  return out;
}

function normDeadlines(raw) {
  const out = [];
  for (const item of Array.isArray(raw) ? raw : []) {
    if (!item || typeof item !== 'object') continue;
    const title = clean(item.title, 140);
    if (!title) continue;
    out.push({
      id: clean(item.id, 60) || uid('dl'),
      title,
      date: validDate(item.date),
      priority: DEADLINE_PRIORITIES.includes(item.priority) ? item.priority : 'medium',
      done: item.done === true,
    });
  }
  return out;
}

function normReviews(raw) {
  const out = {};
  const src = raw && typeof raw === 'object' ? raw : {};
  for (const [key, value] of Object.entries(src)) {
    if (!DATE_RE.test(key) || !value || typeof value !== 'object') continue;
    out[key] = {
      wins: longText(value.wins, 2000),
      challenges: longText(value.challenges, 2000),
      lessons: longText(value.lessons, 2000),
      notes: longText(value.notes, 2000),
      priorities: Array.from({ length: REVIEW_PRIORITY_COUNT }, (_, i) => clean(value.priorities && value.priorities[i], 120)),
    };
  }
  return out;
}

export function normalizeWorkday(raw, base) {
  let source = raw && typeof raw === 'object' ? raw : null;
  if (!source) source = base && typeof base === 'object' ? base : {};
  return {
    matrix: normMatrix(source.matrix),
    schedule: normSchedule(source.schedule),
    meetings: normMeetings(source.meetings),
    projects: normProjects(source.projects),
    breakdown: normBreakdowns(source.breakdown),
    deadlines: normDeadlines(source.deadlines),
    reviews: normReviews(source.reviews),
  };
}

/* --------------------------------------------------------------- defaults */

export function defaultWorkday(todayKey = dateKey()) {
  const t = validDate(todayKey) || dateKey();
  return normalizeWorkday({
    matrix: {
      goal: 'Keep the week calm and finish the lab report first',
      date: t,
      quadrants: {
        do: [
          { id: 'mx1', text: 'Finish cell division lab report', done: false },
          { id: 'mx2', text: 'Quiz revision: cell cycle', done: false },
        ],
        schedule: [
          { id: 'mx3', text: 'Outline the history essay', done: false },
          { id: 'mx4', text: 'Practice integration problems', done: false },
        ],
        delegate: [
          { id: 'mx5', text: 'Ask Priya to share her mitosis diagrams', done: false },
        ],
        eliminate: [
          { id: 'mx6', text: 'Reorganise the whole notes app', done: false },
        ],
      },
      priorities: ['Lab report draft', 'History essay outline', 'Integration practice'],
      notes: 'Do first: one focused block before lunch.',
    },
    schedule: {
      days: {
        [t]: {
          '09:00': 'Cell division review',
          '10:00': 'Lab report draft',
          '14:00': 'History essay outline',
        },
      },
    },
    meetings: [
      {
        id: 'mt1',
        topic: 'Study group check-in',
        date: t,
        time: '16:00',
        discussion: 'Mitosis vs meiosis: which diagrams help most?\nPlan the lab report sections.',
        takeaways: 'Start with the checkpoint diagram. Share notes by Friday.',
        followUp: 'Send the diagram to Priya after the session.',
        actions: [
          { id: 'ma1', text: 'Send mitosis diagram to Priya', due: addDays(t, 1), done: false },
          { id: 'ma2', text: 'Book library room for next session', due: addDays(t, 3), done: false },
        ],
      },
    ],
    projects: [
      {
        id: 'pr1',
        name: 'History essay',
        due: addDays(t, 6),
        status: 'In progress',
        objective: 'Compare two causes of the Industrial Revolution in 1,500 words.',
        notes: 'Use the course reading list first, then one primary source.',
        resources: 'Course reader, chapter 4\nLibrary database: primary sources',
        budget: '£0',
        people: 'Ms. Carter (tutor), Sam (peer review)',
        challenges: 'Finding a primary source that is short and clear.',
        tasks: [
          { id: 'pt1', text: 'Pick three possible essay questions', done: true },
          { id: 'pt2', text: 'Collect two sources for each cause', done: false },
          { id: 'pt3', text: 'Write the essay outline', done: false },
        ],
        milestones: [
          { id: 'pm1', text: 'Outline done', date: addDays(t, 2), done: false },
          { id: 'pm2', text: 'First draft', date: addDays(t, 5), done: false },
        ],
      },
    ],
    breakdown: [
      {
        id: 'bd1',
        title: 'Cell division lab report',
        due: addDays(t, 2),
        steps: [
          { id: 'bs1', text: 'Read the lab brief', minutes: 10, done: true },
          { id: 'bs2', text: 'Draw the mitosis stages from notes', minutes: 20, done: false },
          { id: 'bs3', text: 'Write the method section', minutes: 25, done: false },
          { id: 'bs4', text: 'Proofread and submit', minutes: 15, done: false },
        ],
      },
    ],
    deadlines: [
      { id: 'dl1', title: 'Quiz: cell cycle', date: addDays(t, 1), priority: 'high', done: false },
      { id: 'dl2', title: 'Cell division lab report', date: addDays(t, 2), priority: 'high', done: false },
      { id: 'dl3', title: 'History essay outline', date: addDays(t, 4), priority: 'medium', done: false },
      { id: 'dl4', title: 'Library book return', date: addDays(t, 8), priority: 'low', done: false },
    ],
    reviews: {},
  });
}

/* ----------------------------------------------------------------- matrix */

export function addMatrixItem(workday, quadrant, text) {
  const norm = normalizeWorkday(workday);
  const list = norm.matrix.quadrants[quadrant];
  const label = clean(text, 160);
  if (!list || !label) return norm;
  list.push({ id: uid('mx'), text: label, done: false });
  return norm;
}

export function toggleMatrixItem(workday, quadrant, itemId) {
  const norm = normalizeWorkday(workday);
  const list = norm.matrix.quadrants[quadrant] || [];
  const item = list.find((i) => i.id === itemId);
  if (item) item.done = !item.done;
  return norm;
}

export function moveMatrixItem(workday, fromQuadrant, itemId, toQuadrant) {
  const norm = normalizeWorkday(workday);
  if (!MATRIX_KEYS.includes(toQuadrant) || fromQuadrant === toQuadrant) return norm;
  const from = norm.matrix.quadrants[fromQuadrant];
  const to = norm.matrix.quadrants[toQuadrant];
  if (!from || !to) return norm;
  const at = from.findIndex((i) => i.id === itemId);
  if (at < 0) return norm;
  const [item] = from.splice(at, 1);
  let id = item.id;
  while (to.some((i) => i.id === id)) id = `${id}-${to.length + 1}`;
  item.id = id;
  to.push(item);
  return norm;
}

export function removeMatrixItem(workday, quadrant, itemId) {
  const norm = normalizeWorkday(workday);
  const list = norm.matrix.quadrants[quadrant];
  if (list) norm.matrix.quadrants[quadrant] = list.filter((i) => i.id !== itemId);
  return norm;
}

export function setMatrixField(workday, field, value, index = 0) {
  const norm = normalizeWorkday(workday);
  const m = norm.matrix;
  if (field === 'goal') m.goal = clean(value, 160);
  else if (field === 'date') m.date = validDate(value);
  else if (field === 'notes') m.notes = longText(value, 1000);
  else if (field === 'priority') {
    const i = Number(index);
    if (i >= 0 && i < m.priorities.length) m.priorities[i] = clean(value, 120);
  }
  return norm;
}

/* --------------------------------------------------------------- schedule */

export function setScheduleSlot(workday, dayKey, time, value) {
  const norm = normalizeWorkday(workday);
  if (!DATE_RE.test(String(dayKey || '')) || timeToMinutes(time) < 0) return norm;
  const label = clean(value, 120);
  if (label) {
    if (!norm.schedule.days[dayKey]) norm.schedule.days[dayKey] = {};
    norm.schedule.days[dayKey][time] = label;
  } else if (norm.schedule.days[dayKey]) {
    delete norm.schedule.days[dayKey][time];
    if (!Object.keys(norm.schedule.days[dayKey]).length) delete norm.schedule.days[dayKey];
  }
  return norm;
}

export function clearScheduleDay(workday, dayKey) {
  const norm = normalizeWorkday(workday);
  if (DATE_RE.test(String(dayKey || ''))) delete norm.schedule.days[dayKey];
  return norm;
}

/* --------------------------------------------------------------- meetings */

export function addMeeting(workday, data = {}) {
  const norm = normalizeWorkday(workday);
  const topic = clean(data.topic, 120);
  if (!topic) return norm;
  norm.meetings.unshift({
    id: uid('mt'),
    topic,
    date: validDate(data.date),
    time: timeToMinutes(data.time) >= 0 ? clean(data.time, 5) : '',
    discussion: '',
    takeaways: '',
    followUp: '',
    actions: [],
  });
  return norm;
}

export function updateMeeting(workday, meetingId, patch = {}) {
  const norm = normalizeWorkday(workday);
  const meeting = norm.meetings.find((m) => m.id === meetingId);
  if (!meeting) return norm;
  if (patch.topic !== undefined) {
    const topic = clean(patch.topic, 120);
    if (topic) meeting.topic = topic;
  }
  if (patch.date !== undefined) meeting.date = validDate(patch.date);
  if (patch.time !== undefined) meeting.time = timeToMinutes(patch.time) >= 0 ? clean(patch.time, 5) : '';
  if (patch.discussion !== undefined) meeting.discussion = longText(patch.discussion, 2000);
  if (patch.takeaways !== undefined) meeting.takeaways = longText(patch.takeaways, 2000);
  if (patch.followUp !== undefined) meeting.followUp = longText(patch.followUp, 1000);
  return norm;
}

export function removeMeeting(workday, meetingId) {
  const norm = normalizeWorkday(workday);
  norm.meetings = norm.meetings.filter((m) => m.id !== meetingId);
  return norm;
}

export function addMeetingAction(workday, meetingId, text, due = '') {
  const norm = normalizeWorkday(workday);
  const meeting = norm.meetings.find((m) => m.id === meetingId);
  const label = clean(text, 160);
  if (!meeting || !label) return norm;
  meeting.actions.push({ id: uid('ma'), text: label, due: validDate(due), done: false });
  return norm;
}

export function toggleMeetingAction(workday, meetingId, actionId) {
  const norm = normalizeWorkday(workday);
  const meeting = norm.meetings.find((m) => m.id === meetingId);
  const action = meeting && meeting.actions.find((a) => a.id === actionId);
  if (action) action.done = !action.done;
  return norm;
}

export function removeMeetingAction(workday, meetingId, actionId) {
  const norm = normalizeWorkday(workday);
  const meeting = norm.meetings.find((m) => m.id === meetingId);
  if (meeting) meeting.actions = meeting.actions.filter((a) => a.id !== actionId);
  return norm;
}

/* --------------------------------------------------------------- projects */

export function addProject(workday, data = {}) {
  const norm = normalizeWorkday(workday);
  const name = clean(data.name, 120);
  if (!name) return norm;
  norm.projects.unshift({
    id: uid('pr'),
    name,
    due: validDate(data.due),
    status: 'Planning',
    objective: '',
    notes: '',
    resources: '',
    budget: '',
    people: '',
    challenges: '',
    tasks: [],
    milestones: [],
  });
  return norm;
}

export function updateProject(workday, projectId, patch = {}) {
  const norm = normalizeWorkday(workday);
  const project = norm.projects.find((p) => p.id === projectId);
  if (!project) return norm;
  if (patch.name !== undefined) {
    const name = clean(patch.name, 120);
    if (name) project.name = name;
  }
  if (patch.due !== undefined) project.due = validDate(patch.due);
  if (patch.status !== undefined && PROJECT_STATUSES.includes(patch.status)) project.status = patch.status;
  if (patch.objective !== undefined) project.objective = longText(patch.objective, 1200);
  if (patch.notes !== undefined) project.notes = longText(patch.notes, 2000);
  if (patch.resources !== undefined) project.resources = longText(patch.resources, 1200);
  if (patch.budget !== undefined) project.budget = clean(patch.budget, 80);
  if (patch.people !== undefined) project.people = longText(patch.people, 400);
  if (patch.challenges !== undefined) project.challenges = longText(patch.challenges, 1200);
  return norm;
}

export function removeProject(workday, projectId) {
  const norm = normalizeWorkday(workday);
  norm.projects = norm.projects.filter((p) => p.id !== projectId);
  return norm;
}

export function addProjectTask(workday, projectId, text) {
  const norm = normalizeWorkday(workday);
  const project = norm.projects.find((p) => p.id === projectId);
  const label = clean(text, 160);
  if (!project || !label) return norm;
  project.tasks.push({ id: uid('pt'), text: label, done: false });
  return norm;
}

export function toggleProjectTask(workday, projectId, taskId) {
  const norm = normalizeWorkday(workday);
  const project = norm.projects.find((p) => p.id === projectId);
  const task = project && project.tasks.find((t) => t.id === taskId);
  if (task) task.done = !task.done;
  return norm;
}

export function removeProjectTask(workday, projectId, taskId) {
  const norm = normalizeWorkday(workday);
  const project = norm.projects.find((p) => p.id === projectId);
  if (project) project.tasks = project.tasks.filter((t) => t.id !== taskId);
  return norm;
}

export function addProjectMilestone(workday, projectId, text, date = '') {
  const norm = normalizeWorkday(workday);
  const project = norm.projects.find((p) => p.id === projectId);
  const label = clean(text, 160);
  if (!project || !label) return norm;
  project.milestones.push({ id: uid('pm'), text: label, date: validDate(date), done: false });
  return norm;
}

export function toggleProjectMilestone(workday, projectId, milestoneId) {
  const norm = normalizeWorkday(workday);
  const project = norm.projects.find((p) => p.id === projectId);
  const milestone = project && project.milestones.find((m) => m.id === milestoneId);
  if (milestone) milestone.done = !milestone.done;
  return norm;
}

export function removeProjectMilestone(workday, projectId, milestoneId) {
  const norm = normalizeWorkday(workday);
  const project = norm.projects.find((p) => p.id === projectId);
  if (project) project.milestones = project.milestones.filter((m) => m.id !== milestoneId);
  return norm;
}

/* -------------------------------------------------------------- breakdown */

export function addBreakdown(workday, data = {}) {
  const norm = normalizeWorkday(workday);
  const title = clean(data.title, 140);
  if (!title) return norm;
  norm.breakdown.unshift({ id: uid('bd'), title, due: validDate(data.due), steps: [] });
  return norm;
}

export function updateBreakdown(workday, breakdownId, patch = {}) {
  const norm = normalizeWorkday(workday);
  const item = norm.breakdown.find((b) => b.id === breakdownId);
  if (!item) return norm;
  if (patch.title !== undefined) {
    const title = clean(patch.title, 140);
    if (title) item.title = title;
  }
  if (patch.due !== undefined) item.due = validDate(patch.due);
  return norm;
}

export function removeBreakdown(workday, breakdownId) {
  const norm = normalizeWorkday(workday);
  norm.breakdown = norm.breakdown.filter((b) => b.id !== breakdownId);
  return norm;
}

export function addBreakdownStep(workday, breakdownId, text, minutes = 0) {
  const norm = normalizeWorkday(workday);
  const item = norm.breakdown.find((b) => b.id === breakdownId);
  const label = clean(text, 160);
  if (!item || !label) return norm;
  const mins = Math.round(Number(minutes));
  item.steps.push({ id: uid('bs'), text: label, minutes: Number.isFinite(mins) && mins > 0 ? Math.min(600, mins) : 0, done: false });
  return norm;
}

export function toggleBreakdownStep(workday, breakdownId, stepId) {
  const norm = normalizeWorkday(workday);
  const item = norm.breakdown.find((b) => b.id === breakdownId);
  const step = item && item.steps.find((s) => s.id === stepId);
  if (step) step.done = !step.done;
  return norm;
}

export function removeBreakdownStep(workday, breakdownId, stepId) {
  const norm = normalizeWorkday(workday);
  const item = norm.breakdown.find((b) => b.id === breakdownId);
  if (item) item.steps = item.steps.filter((s) => s.id !== stepId);
  return norm;
}

/* -------------------------------------------------------------- deadlines */

export function addDeadline(workday, data = {}) {
  const norm = normalizeWorkday(workday);
  const title = clean(data.title, 140);
  if (!title) return norm;
  norm.deadlines.push({
    id: uid('dl'),
    title,
    date: validDate(data.date),
    priority: DEADLINE_PRIORITIES.includes(data.priority) ? data.priority : 'medium',
    done: false,
  });
  return norm;
}

export function updateDeadline(workday, deadlineId, patch = {}) {
  const norm = normalizeWorkday(workday);
  const item = norm.deadlines.find((d) => d.id === deadlineId);
  if (!item) return norm;
  if (patch.title !== undefined) {
    const title = clean(patch.title, 140);
    if (title) item.title = title;
  }
  if (patch.date !== undefined) item.date = validDate(patch.date);
  if (patch.priority !== undefined && DEADLINE_PRIORITIES.includes(patch.priority)) item.priority = patch.priority;
  return norm;
}

export function toggleDeadline(workday, deadlineId) {
  const norm = normalizeWorkday(workday);
  const item = norm.deadlines.find((d) => d.id === deadlineId);
  if (item) item.done = !item.done;
  return norm;
}

export function removeDeadline(workday, deadlineId) {
  const norm = normalizeWorkday(workday);
  norm.deadlines = norm.deadlines.filter((d) => d.id !== deadlineId);
  return norm;
}

/* ----------------------------------------------------------- weekly review */

function blankReview() {
  return { wins: '', challenges: '', lessons: '', notes: '', priorities: Array(REVIEW_PRIORITY_COUNT).fill('') };
}

export function reviewFor(workday, weekKey) {
  const norm = normalizeWorkday(workday);
  const key = DATE_RE.test(String(weekKey || '')) ? startOfWeek(weekKey) : startOfWeek(dateKey());
  return norm.reviews[key] ? { ...norm.reviews[key], priorities: norm.reviews[key].priorities.slice() } : blankReview();
}

export function setReviewField(workday, weekKey, field, value, index = 0) {
  const norm = normalizeWorkday(workday);
  if (!DATE_RE.test(String(weekKey || ''))) return norm;
  const key = startOfWeek(weekKey);
  if (!norm.reviews[key]) norm.reviews[key] = blankReview();
  const review = norm.reviews[key];
  if (field === 'priority') {
    const i = Number(index);
    if (i >= 0 && i < review.priorities.length) review.priorities[i] = clean(value, 120);
  } else if (['wins', 'challenges', 'lessons', 'notes'].includes(field)) {
    review[field] = longText(value, 2000);
  }
  return norm;
}

/* ---------------------------------------------------------------- summary */

export function workdaySummary(workday, todayKey = dateKey()) {
  const norm = normalizeWorkday(workday);
  const matrixOpen = MATRIX_KEYS.reduce((n, k) => n + norm.matrix.quadrants[k].filter((i) => !i.done).length, 0);
  const daySlots = Object.keys(norm.schedule.days[todayKey] || {}).length;
  const meetingActionsOpen = norm.meetings.reduce((n, m) => n + m.actions.filter((a) => !a.done).length, 0);
  const projectsOpen = norm.projects.filter((p) => p.status !== 'Done').length;
  let stepsTotal = 0;
  let stepsDone = 0;
  for (const item of norm.breakdown) {
    stepsTotal += item.steps.length;
    stepsDone += item.steps.filter((s) => s.done).length;
  }
  const deadlinesOpen = norm.deadlines.filter((d) => !d.done).length;
  const deadlinesLate = norm.deadlines.filter((d) => !d.done && d.date && d.date < todayKey).length;
  return {
    matrixOpen,
    daySlots,
    meetings: norm.meetings.length,
    meetingActionsOpen,
    projects: norm.projects.length,
    projectsOpen,
    stepsTotal,
    stepsDone,
    deadlinesOpen,
    deadlinesLate,
    reviews: Object.keys(norm.reviews).length,
  };
}
