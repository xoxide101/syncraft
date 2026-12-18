// Sample data for the Student planner mockup. Dates sit around "today" so the
// calendar, deadlines, charts and history always look alive.

import { addDays, dateKey, startOfWeek } from './logic.js?v=20261217zt';
import { makeEmailcraftSeed } from './emailcraft.js?v=20261217zt';
import { makeWeatherSeed } from './weather.js?v=20261217zt';
import { NEEDED_DEFAULT } from './needed.js?v=20261217zt';
import { defaultWorkday } from './workday.js?v=20261217zt';
import { defaultPlannerPages } from './planner-pages.js?v=20261217zt';
import { defaultHealthTrackers } from './health-trackers.js?v=20261217zt';
import { defaultGym } from './gym.js?v=20261217zt';
import { defaultLifestyle } from './lifestyle.js?v=20261217zt';

function at(key, hour, minute = 0) {
  const [y, m, d] = String(key).split('-').map(Number);
  return new Date(y, m - 1, d, hour, minute, 0, 0).toISOString();
}

function youtube(query) {
  return 'https://www.youtube.com/results?search_query=' + encodeURIComponent(query);
}

function card(id, front, back, tags, extra = {}) {
  return {
    id,
    front,
    back,
    tags,
    ease: 2.5,
    interval: 0,
    reps: 0,
    lapses: 0,
    last: null,
    due: '',
    ...extra,
  };
}

export function makeSeed(today = dateKey()) {
  const t = today;

  const subjects = [
    { id: 'bio', name: 'Biology', code: 'BIOL 201', color: '#4f9a63' },
    { id: 'math', name: 'Mathematics', code: 'MATH 210', color: '#4a8fd8' },
    { id: 'hist', name: 'History', code: 'HIST 105', color: '#c9853a' },
    { id: 'cs', name: 'Computer Science', code: 'CS 101', color: '#8a72df' },
    { id: 'lit', name: 'Literature', code: 'LIT 120', color: '#c97498' },
  ];

  const tasks = [
    {
      id: 't1', title: 'Finish cell division lab report', subject: 'bio', priority: 'high',
      due: t, time: '17:00', type: 'assignment', done: false, doneAt: null,
      createdAt: at(addDays(t, -2), 14, 0),
    },
    {
      id: 't2', title: 'Read Chapter 7: Imperialism', subject: 'hist', priority: 'medium',
      due: t, time: '20:00', type: 'reading', done: false, doneAt: null,
      createdAt: at(addDays(t, -1), 18, 10),
    },
    {
      id: 't3', title: 'Practice derivatives problem set', subject: 'math', priority: 'medium',
      due: t, time: '09:00', type: 'assignment', done: true, doneAt: at(t, 8, 40),
      createdAt: at(addDays(t, -3), 10, 0),
    },
    {
      id: 't4', title: 'Review 20 flashcards: Cell cycle', subject: 'bio', priority: 'low',
      due: t, time: '10:00', type: 'revision', done: true, doneAt: at(t, 10, 5),
      createdAt: at(addDays(t, -1), 9, 0),
    },
    {
      id: 't5', title: 'Watch lecture: Big-O intuition', subject: 'cs', priority: 'low',
      due: t, time: '21:00', type: 'lecture', done: false, doneAt: null,
      createdAt: at(addDays(t, -1), 20, 0),
    },
    {
      id: 't6', title: 'Midterm quiz: Integration', subject: 'math', priority: 'high',
      due: addDays(t, 1), time: '09:00', type: 'test', cat: 'quiz', done: false, doneAt: null,
      createdAt: at(addDays(t, -5), 12, 0),
    },
    {
      id: 't7', title: 'Essay outline: Causes of WWI', subject: 'hist', priority: 'high',
      start: addDays(t, -1), due: addDays(t, 2), time: '23:59', type: 'assignment', cat: 'deadline', done: false, doneAt: null,
      createdAt: at(addDays(t, -1), 12, 0),
    },
    {
      id: 't8', title: 'Algorithms quiz: Recursion', subject: 'cs', priority: 'medium',
      due: addDays(t, 3), time: '11:00', type: 'test', cat: 'quiz', done: false, doneAt: null,
      createdAt: at(addDays(t, -2), 15, 0),
    },
    {
      id: 't9', title: 'Biology practical write-up', subject: 'bio', priority: 'medium',
      start: addDays(t, 1), due: addDays(t, 5), time: '23:59', type: 'assignment', cat: 'deadline', done: false, doneAt: null,
      createdAt: at(addDays(t, -2), 15, 30),
    },
    {
      id: 't10', title: 'Chapter 5 reading notes', subject: 'hist', priority: 'low',
      due: addDays(t, -1), time: '', type: 'reading', done: false, doneAt: null,
      createdAt: at(addDays(t, -4), 11, 0),
    },
    {
      id: 't11', title: 'Quiz: Cell structure', subject: 'bio', priority: 'medium',
      due: addDays(t, -1), time: '', type: 'test', cat: 'quiz', done: true, doneAt: at(addDays(t, -1), 15, 30),
      createdAt: at(addDays(t, -4), 9, 0),
    },
    {
      id: 't12', title: 'Problem set 4', subject: 'math', priority: 'medium',
      due: addDays(t, -2), time: '', type: 'assignment', done: true, doneAt: at(addDays(t, -2), 16, 20),
      createdAt: at(addDays(t, -6), 10, 0),
    },
    {
      id: 't13', title: 'Draft poem analysis', subject: 'lit', priority: 'low',
      due: addDays(t, -2), time: '', type: 'assignment', done: true, doneAt: at(addDays(t, -3), 19, 0),
      createdAt: at(addDays(t, -5), 13, 0),
    },
    {
      id: 't14', title: 'Reading: Hamlet Act I', subject: 'lit', priority: 'low',
      due: addDays(t, -3), time: '', type: 'reading', done: true, doneAt: at(addDays(t, -3), 20, 30),
      createdAt: at(addDays(t, -6), 16, 0),
    },
  ];

  const taskStages = {
    t1: 'todo', t2: 'inprogress', t3: 'done', t4: 'done', t5: 'backlog',
    t6: 'todo', t7: 'todo', t8: 'backlog', t9: 'backlog', t10: 'backlog',
    t11: 'done', t12: 'done', t13: 'done', t14: 'done',
  };
  for (const task of tasks) {
    if (!task.stage) task.stage = taskStages[task.id] || (task.done ? 'done' : 'backlog');
  }

  const notes = [
    {
      id: 'n1',
      title: 'Cell cycle & mitosis',
      subject: 'bio',
      pin: true,
      tags: ['unit 2', 'exam'],
      createdAt: at(addDays(t, -6), 11, 0),
      updatedAt: at(addDays(t, -1), 16, 20),
      body: `<h2>The cell cycle</h2>
<p>A cell grows, copies its DNA and divides. Most of a cell's life sits in <strong>interphase</strong>.</p>
<ul>
<li><strong>G1</strong> — the cell grows and makes proteins and organelles.</li>
<li><strong>S</strong> — DNA is copied (replicated).</li>
<li><strong>G2</strong> — the cell checks its DNA and gets ready for mitosis.</li>
</ul>
<h2>Mitosis in four steps</h2>
<ol>
<li><strong>Prophase</strong> — chromosomes condense and spindle fibres start to form.</li>
<li><strong>Metaphase</strong> — chromosomes line up at the middle of the cell.</li>
<li><strong>Anaphase</strong> — sister chromatids are pulled to opposite poles.</li>
<li><strong>Telophase</strong> — two nuclei form; cytokinesis splits the cytoplasm.</li>
</ol>
<blockquote>A checkpoint stops the cycle when DNA is damaged. It is a control point, not a phase.</blockquote>
<p><em>Exam tip:</em> remember <strong>PMAT</strong> — Prophase, Metaphase, Anaphase, Telophase.</p>`,
    },
    {
      id: 'n2',
      title: 'Integration rules to memorise',
      subject: 'math',
      tags: ['formulas', 'midterm'],
      createdAt: at(addDays(t, -4), 10, 0),
      updatedAt: at(addDays(t, -1), 19, 10),
      body: `<h2>Core rules</h2>
<pre><code>∫ xⁿ dx = xⁿ⁺¹ / (n + 1) + C      (n ≠ −1)
∫ 1/x dx = ln|x| + C
∫ eˣ dx = eˣ + C
∫ cos x dx = sin x + C</code></pre>
<h2>Integration by parts</h2>
<p>Use it when the integrand is a product: <strong>∫ u dv = uv − ∫ v du</strong>.</p>
<ul>
<li>Pick <em>u</em> so it gets simpler when you differentiate it.</li>
<li>Pick <em>dv</em> so it is easy to integrate.</li>
<li>Check the answer by differentiating it.</li>
</ul>
<p>Midterm quiz is on integration. Practice the tabular method for x·eˣ and x·sin x.</p>`,
    },
    {
      id: 'n3',
      title: 'Causes of the First World War',
      subject: 'hist',
      tags: ['essay', 'WWI'],
      createdAt: at(addDays(t, -5), 15, 0),
      updatedAt: at(addDays(t, -2), 17, 0),
      body: `<h2>The long causes: MAIN</h2>
<ul>
<li><strong>Militarism</strong> — an arms race and big armies made war look usable.</li>
<li><strong>Alliances</strong> — the Triple Entente and the Triple Alliance split Europe into two camps.</li>
<li><strong>Imperialism</strong> — competition for colonies and markets raised tension.</li>
<li><strong>Nationalism</strong> — groups wanted their own states; Serbia and Austria-Hungary clashed.</li>
</ul>
<h2>The spark</h2>
<p>Archduke Franz Ferdinand was assassinated in Sarajevo on <strong>28 June 1914</strong>. Austria-Hungary declared war on Serbia on 28 July, and the alliance system pulled the great powers in one by one.</p>
<blockquote>Essay question: “The alliance system, not the assassination, made a European war likely.” How far do you agree?</blockquote>
<p><em>Plan:</em> paragraph on alliances, paragraph on mobilisation plans (Schlieffen Plan), paragraph on the July Crisis.</p>`,
    },
    {
      id: 'n4',
      title: 'Big-O quick reference',
      subject: 'cs',
      tags: ['algorithms', 'cheat sheet'],
      createdAt: at(addDays(t, -5), 12, 0),
      updatedAt: at(addDays(t, -4), 13, 0),
      body: `<h2>Growth from fast to slow</h2>
<ul>
<li><strong>O(1)</strong> — constant: array index, hash lookup.</li>
<li><strong>O(log n)</strong> — binary search, balanced tree lookup.</li>
<li><strong>O(n)</strong> — one pass through a list.</li>
<li><strong>O(n log n)</strong> — merge sort, quick sort average case.</li>
<li><strong>O(n²)</strong> — nested loops, simple sort worst case.</li>
</ul>
<pre><code>for (let i = 0; i &lt; n; i++)
  for (let j = 0; j &lt; n; j++)
    work(i, j);   // O(n²)</code></pre>
<p><em>Remember:</em> drop constants and lower terms. O(3n + 4) is O(n).</p>`,
    },
    {
      id: 'n5',
      title: 'Hamlet: key themes',
      subject: 'lit',
      tags: ['essay', 'Shakespeare'],
      createdAt: at(addDays(t, -6), 18, 0),
      updatedAt: at(addDays(t, -5), 20, 10),
      body: `<h2>Themes to track</h2>
<ul>
<li><strong>Appearance vs reality</strong> — “I am but mad north-north-west.”</li>
<li><strong>Action vs inaction</strong> — the delay before revenge.</li>
<li><strong>Mortality</strong> — Yorick's skull, “To be, or not to be”.</li>
<li><strong>Corruption</strong> — “Something is rotten in the state of Denmark.”</li>
</ul>
<p>Use one short quotation per paragraph and link it to a theme. Draft the poem analysis first; it is due before the Hamlet essay.</p>`,
    },
  ];

  const decks = [
    {
      id: 'deck-bio',
      name: 'Biology — Cell cycle',
      subject: 'bio',
      tags: ['unit 2', 'exam'],
      createdAt: at(addDays(t, -6), 12, 0),
      cards: [
        card('c-b1', 'What are the four phases of mitosis?', 'Prophase, metaphase, anaphase and telophase.', ['mitosis'], { ease: 2.5, interval: 3, reps: 2, due: addDays(t, -1), last: addDays(t, -4) }),
        card('c-b2', 'What is the role of spindle fibres?', 'They pull sister chromatids apart to opposite poles of the cell.', ['mitosis'], { ease: 2.36, interval: 1, reps: 1, due: addDays(t, -1), last: addDays(t, -2) }),
        card('c-b3', 'During which phase is DNA replicated?', 'S phase of interphase.', ['interphase'], { ease: 2.5, interval: 1, reps: 1, due: t, last: addDays(t, -1) }),
        card('c-b4', 'What is cytokinesis?', 'The division of the cytoplasm into two daughter cells.', ['mitosis'], { ease: 2.5, interval: 0, reps: 0, due: t }),
        card('c-b5', 'What happens during G1?', 'The cell grows and makes proteins and organelles.', ['interphase'], { ease: 2.6, interval: 3, reps: 2, due: addDays(t, 2), last: addDays(t, -1) }),
        card('c-b6', 'What is a cell cycle checkpoint?', 'A control point that checks DNA and stops the cycle if something is wrong.', ['checkpoints'], { ease: 2.5, interval: 5, reps: 3, due: addDays(t, 6), last: addDays(t, 1) }),
        card('c-b7', 'How many chromosomes does a human body cell have?', '46 chromosomes — 23 pairs.', ['basics'], { ease: 2.3, interval: 12, reps: 4, due: addDays(t, 9), last: addDays(t, -3) }),
        card('c-b8', 'What is apoptosis?', 'Programmed cell death.', ['basics'], { ease: 2.5, interval: 15, reps: 4, due: addDays(t, 12), last: addDays(t, -3) }),
      ],
    },
    {
      id: 'deck-math',
      name: 'Mathematics — Integration',
      subject: 'math',
      tags: ['midterm', 'formulas'],
      createdAt: at(addDays(t, -4), 14, 0),
      cards: [
        card('c-m1', '∫ xⁿ dx (n ≠ −1)', 'xⁿ⁺¹ / (n + 1) + C', ['power rule'], { ease: 2.5, interval: 1, reps: 1, due: addDays(t, -2), last: addDays(t, -3) }),
        card('c-m2', '∫ 1/x dx', 'ln|x| + C', ['log rule'], { ease: 2.36, interval: 3, reps: 2, due: t, last: addDays(t, -3) }),
        card('c-m3', '∫ eˣ dx', 'eˣ + C', ['exponential'], { ease: 2.5, interval: 4, reps: 3, due: addDays(t, 3), last: addDays(t, -1) }),
        card('c-m4', 'Integration by parts formula', '∫ u dv = uv − ∫ v du', ['by parts'], { ease: 2.5, interval: 5, reps: 3, due: addDays(t, 4), last: addDays(t, -1) }),
        card('c-m5', '∫ sin x dx', '−cos x + C', ['trig'], { ease: 2.5, interval: 8, reps: 4, due: addDays(t, 8), last: addDays(t, -1) }),
      ],
    },
    {
      id: 'deck-hist',
      name: 'History — WWI causes',
      subject: 'hist',
      tags: ['essay', 'WWI'],
      createdAt: at(addDays(t, -5), 16, 0),
      cards: [
        card('c-h1', 'What does MAIN stand for?', 'Militarism, Alliances, Imperialism and Nationalism.', ['causes'], { ease: 2.5, interval: 4, reps: 2, due: addDays(t, 1), last: addDays(t, -2) }),
        card('c-h2', 'Which event sparked the war in 1914?', 'The assassination of Archduke Franz Ferdinand in Sarajevo on 28 June 1914.', ['causes'], { ease: 2.5, interval: 0, reps: 0, due: t }),
        card('c-h3', 'What was the Triple Entente?', 'The alliance between France, Russia and Britain.', ['alliances'], { ease: 2.5, interval: 6, reps: 3, due: addDays(t, 5), last: addDays(t, -1) }),
        card('c-h4', 'What was the Schlieffen Plan?', "Germany's plan to beat France quickly through Belgium, before turning east to Russia.", ['plans'], { ease: 2.5, interval: 9, reps: 3, due: addDays(t, 7), last: addDays(t, -2) }),
      ],
    },
  ];

  const sessions = [];
  const addSession = (id, subject, minutes, key, hour, minute) => {
    sessions.push({ id, subject, minutes, at: at(key, hour, minute) });
  };
  // Today: 25 min Mathematics + 30 min Biology = 55 min.
  addSession('s-today-1', 'math', 25, t, 9, 30);
  addSession('s-today-2', 'bio', 30, t, 10, 45);
  // A six-day streak, with rest days further back.
  addSession('s-1a', 'bio', 40, addDays(t, -1), 10, 0);
  addSession('s-1b', 'hist', 25, addDays(t, -1), 15, 15);
  addSession('s-2', 'math', 50, addDays(t, -2), 11, 0);
  addSession('s-3a', 'cs', 45, addDays(t, -3), 10, 0);
  addSession('s-3b', 'lit', 30, addDays(t, -3), 16, 0);
  addSession('s-4', 'hist', 35, addDays(t, -4), 14, 0);
  addSession('s-5a', 'bio', 30, addDays(t, -5), 9, 0);
  addSession('s-5b', 'math', 30, addDays(t, -5), 18, 0);
  // Day 6 is a rest day.
  addSession('s-7', 'math', 40, addDays(t, -7), 13, 0);
  addSession('s-8a', 'hist', 50, addDays(t, -8), 10, 0);
  addSession('s-8b', 'cs', 20, addDays(t, -8), 17, 0);
  addSession('s-9', 'bio', 30, addDays(t, -9), 12, 0);
  // Day 10 is a rest day.
  addSession('s-11', 'lit', 45, addDays(t, -11), 15, 0);
  addSession('s-12', 'cs', 25, addDays(t, -12), 16, 0);
  addSession('s-13', 'math', 40, addDays(t, -13), 11, 0);

  const reviews = [];
  const reviewPlan = [[0, 2], [1, 3], [2, 2], [3, 2], [4, 1], [5, 2]];
  for (const [off, count] of reviewPlan) {
    for (let i = 0; i < count; i += 1) {
      reviews.push({
        id: `rev-${off}-${i}`,
        at: at(addDays(t, -off), 18, 5 + i * 4),
        deckId: i % 3 === 0 ? 'deck-bio' : i % 3 === 1 ? 'deck-math' : 'deck-hist',
        cardId: `c-${['b', 'm', 'h'][i % 3]}${(i % 3) + 1}`,
        quality: 4,
      });
    }
  }

  const goals = [
    { id: 'g1', label: 'Focus 2 hours today', metric: 'minutesToday', target: 120 },
    { id: 'g2', label: 'Finish 8 tasks this week', metric: 'tasksWeek', target: 8 },
    { id: 'g3', label: 'Review 60 flashcards this week', metric: 'cardsWeek', target: 60 },
  ];

  const modules = [
    {
      id: 'mod-bio', name: 'Biology', code: 'BIOL 201', credits: 20,
      assessments: [
        { id: 'a-b1', name: 'Lab report 1', type: 'assignment', weight: 15, mark: 82 },
        { id: 'a-b2', name: 'Quiz 1: Cells', type: 'quiz', weight: 10, mark: 74 },
        { id: 'a-b3', name: 'Midterm', type: 'test', weight: 25, mark: 68 },
        { id: 'a-b4', name: 'Lab practical', type: 'assignment', weight: 20, mark: null },
        { id: 'a-b5', name: 'Final exam', type: 'exam', weight: 30, mark: null },
      ],
    },
    {
      id: 'mod-math', name: 'Mathematics', code: 'MATH 210', credits: 20,
      assessments: [
        { id: 'a-m1', name: 'Problem set 1', type: 'assignment', weight: 10, mark: 88 },
        { id: 'a-m2', name: 'Quiz 1', type: 'quiz', weight: 10, mark: 79 },
        { id: 'a-m3', name: 'Midterm', type: 'test', weight: 30, mark: 71 },
        { id: 'a-m4', name: 'Problem set 2', type: 'assignment', weight: 10, mark: 85 },
        { id: 'a-m5', name: 'Final exam', type: 'exam', weight: 40, mark: null },
      ],
    },
    {
      id: 'mod-hist', name: 'History', code: 'HIST 105', credits: 20,
      assessments: [
        { id: 'a-h1', name: 'Reading response 1', type: 'assignment', weight: 15, mark: 78 },
        { id: 'a-h2', name: 'Source analysis', type: 'assignment', weight: 15, mark: 84 },
        { id: 'a-h3', name: 'Essay', type: 'assignment', weight: 30, mark: null },
        { id: 'a-h4', name: 'Exam', type: 'exam', weight: 40, mark: null },
      ],
    },
  ];

  const videos = [
    {
      id: 'v1', title: 'The Cell Cycle, Mitosis and Meiosis', channel: 'Amoeba Sisters',
      duration: '8:42', minutes: 9, subject: 'bio', playlist: 'Exam prep', progress: 0.6, watched: false,
      url: youtube('The Cell Cycle Mitosis and Meiosis Amoeba Sisters'), createdAt: at(addDays(t, -3), 19, 0),
      bookmarks: [{ id: 'bm1', time: '3:15', label: 'Mitosis phases diagram' }],
    },
    {
      id: 'v2', title: 'Integration by Parts — The Tabular Method', channel: 'The Organic Chemistry Tutor',
      duration: '18:14', minutes: 18, subject: 'math', playlist: 'Exam prep', progress: 0, watched: false,
      url: youtube('Integration by Parts The Tabular Method'), createdAt: at(addDays(t, -2), 20, 30),
      bookmarks: [{ id: 'bm2', time: '6:20', label: 'Worked example 2' }],
    },
    {
      id: 'v3', title: 'Big-O Notation in 5 Minutes', channel: 'Fireship',
      duration: '5:13', minutes: 5, subject: 'cs', playlist: 'Algorithms', progress: 1, watched: true,
      url: youtube('Big-O Notation in 5 Minutes'), createdAt: at(addDays(t, -5), 18, 0),
      bookmarks: [{ id: 'bm3', time: '1:40', label: 'O(n log n) examples' }],
    },
    {
      id: 'v4', title: 'Causes of World War I — Short Documentary', channel: 'OverSimplified',
      duration: '12:30', minutes: 13, subject: 'hist', playlist: 'Exam prep', progress: 0.25, watched: false,
      url: youtube('Causes of World War I OverSimplified'), createdAt: at(addDays(t, -1), 21, 0),
      bookmarks: [{ id: 'bm4', time: '4:02', label: 'Alliance map' }],
    },
    {
      id: 'v5', title: 'Recursion in 100 Seconds', channel: 'Fireship',
      duration: '1:40', minutes: 2, subject: 'cs', playlist: 'Algorithms', progress: 0, watched: false,
      url: youtube('Recursion in 100 Seconds'), createdAt: at(addDays(t, -2), 21, 10),
      bookmarks: [],
    },
    {
      id: 'v6', title: 'Hamlet — Themes and Motifs', channel: 'Course Hero',
      duration: '9:05', minutes: 9, subject: 'lit', playlist: 'Watch later', progress: 0, watched: false,
      url: youtube('Hamlet Themes and Motifs'), createdAt: at(addDays(t, -4), 17, 0),
      bookmarks: [],
    },
  ];

  const chat = [
    {
      role: 'user',
      text: 'What should I focus on tonight?',
      at: at(t, 8, 50),
    },
    {
      role: 'assistant',
      text: 'Here is your evening, Maya:\n• Finish the Cell division lab report (Biology) — due today at 17:00, high priority.\n• Then read Chapter 7: Imperialism (History) — due today.\n• Review 4 due cards in Biology — Cell cycle (about 10 minutes).\n\nYour Integration quiz is tomorrow at 09:00, so a short 25-minute maths session will help more than a long one.',
      at: at(t, 8, 50),
    },
  ];

  const rooms = [
    {
      id: 'room-bio',
      name: 'BIOL 201 — Exam sprint',
      subject: 'bio',
      isPublic: true,
      desc: 'Cell cycle, mitosis and lab report prep.',
      members: ['Maya Chen', 'Jonas Weber', 'Priya Nair', 'Sam Okafor'],
      roles: { 'Maya Chen': 'owner', 'Jonas Weber': 'editor', 'Priya Nair': 'editor', 'Sam Okafor': 'editor' },
      online: 2,
      createdAt: at(addDays(t, -4), 10, 0),
      chat: [
        { id: 'rc-b1', who: 'Priya Nair', at: at(t, 8, 15), text: 'Morning! I added my mitosis diagram notes to Shared docs.' },
        { id: 'rc-b2', who: 'Jonas Weber', at: at(t, 8, 40), text: 'Who is free for a whiteboard session tonight?' },
        { id: 'rc-b3', who: 'Sam Okafor', at: at(t, 8, 52), text: 'I can do 7:00. I need help with the checkpoints.' },
      ],
      board: [
        { id: 'st-b1', x: 7, y: 12, text: 'Mitosis = PMAT', author: 'Priya Nair', color: 'yellow' },
        { id: 'st-b2', x: 34, y: 8, text: 'Checkpoints: G1, G2, M', author: 'Jonas Weber', color: 'blue' },
        { id: 'st-b3', x: 62, y: 16, text: 'Cytokinesis: cytoplasm splits', author: 'Maya Chen', color: 'pink' },
        { id: 'st-b4', x: 20, y: 38, text: 'Lab report due today 17:00', author: 'Priya Nair', color: 'green' },
        { id: 'st-b5', x: 56, y: 40, text: 'Quiz yourself: 4 cards due', author: 'Sam Okafor', color: 'yellow' },
        { id: 'st-b6', kind: 'todo', taskId: 't1', x: 6, y: 67, text: 'Finish cell division lab report', author: 'Maya Chen', color: 'green' },
        { id: 'st-b7', kind: 'todo', taskId: 't2', x: 24, y: 69, text: 'Read Chapter 7: Imperialism', author: 'Priya Nair', color: 'yellow' },
      ],
      docs: [
        {
          id: 'rd-b1', title: 'Cell cycle summary', author: 'Priya Nair', updatedAt: at(t, 8, 10),
          body: 'G1: growth and protein synthesis\nS: DNA replication\nG2: checks and preparation\nM: mitosis (PMAT), then cytokinesis\n\nWatch the G2/M checkpoint — it stops damaged cells from dividing.',
        },
        {
          id: 'rd-b2', title: 'Lab report checklist', author: 'Jonas Weber', updatedAt: at(addDays(t, -1), 17, 40),
          body: '1. Aim and hypothesis\n2. Method with variables\n3. Results table and graph\n4. Discussion: what the onion root tip shows\n5. Conclusion in two sentences',
        },
      ],
      events: [
        { id: 're-b1', date: addDays(t, 2), title: 'Group whiteboard session', by: 'Jonas Weber' },
        { id: 're-b2', date: addDays(t, 5), title: 'Practice quiz together', by: 'Priya Nair' },
      ],
    },
    {
      id: 'room-math',
      name: 'Calculus clinic',
      subject: 'math',
      isPublic: true,
      desc: 'Integration practice and problem set help.',
      members: ['Maya Chen', 'Leo Martins', 'Ana Sousa'],
      roles: { 'Maya Chen': 'owner', 'Leo Martins': 'editor', 'Ana Sousa': 'editor' },
      online: 1,
      createdAt: at(addDays(t, -7), 13, 0),
      chat: [
        { id: 'rc-m1', who: 'Leo Martins', at: at(addDays(t, -1), 19, 5), text: 'Does anyone have notes on integration by parts?' },
        { id: 'rc-m2', who: 'Maya Chen', at: at(addDays(t, -1), 19, 20), text: 'Yes — the Integration deck has the formula. I shared my worked example.' },
      ],
      board: [
        { id: 'st-m1', x: 8, y: 14, text: 'u dv = uv − ∫ v du', author: 'Maya Chen', color: 'yellow' },
        { id: 'st-m2', x: 38, y: 12, text: 'LIATE: pick u first', author: 'Leo Martins', color: 'blue' },
        { id: 'st-m3', x: 20, y: 38, text: 'Remember + C!', author: 'Ana Sousa', color: 'pink' },
      ],
      docs: [
        {
          id: 'rd-m1', title: 'Integration worked examples', author: 'Maya Chen', updatedAt: at(addDays(t, -1), 19, 25),
          body: '∫ x eˣ dx\nLet u = x, dv = eˣ dx.\nThen du = dx, v = eˣ.\n= x eˣ − ∫ eˣ dx = x eˣ − eˣ + C\n\n∫ x sin x dx\nLet u = x, dv = sin x dx.\n= −x cos x + ∫ cos x dx = −x cos x + sin x + C',
        },
      ],
      events: [
        { id: 're-m1', date: addDays(t, 1), title: 'Problem set swap', by: 'Leo Martins' },
      ],
    },
    {
      id: 'room-hist',
      name: 'History essay circle',
      subject: 'hist',
      isPublic: false,
      desc: 'Draft feedback and source sharing.',
      members: ['Maya Chen', 'Noor Haddad', 'Tom Blake'],
      roles: { 'Maya Chen': 'owner', 'Noor Haddad': 'editor', 'Tom Blake': 'editor' },
      online: 1,
      createdAt: at(addDays(t, -3), 16, 0),
      chat: [
        { id: 'rc-h1', who: 'Noor Haddad', at: at(addDays(t, -1), 17, 30), text: 'I posted the essay outline template. Add your MAIN paragraphs before Thursday.' },
        { id: 'rc-h2', who: 'Tom Blake', at: at(addDays(t, -1), 18, 2), text: 'The Sarajevo timeline is so confusing. Can we make a shared timeline?' },
      ],
      board: [
        { id: 'st-h1', x: 10, y: 14, text: 'Essay question: alliances?', author: 'Noor Haddad', color: 'yellow' },
        { id: 'st-h2', x: 44, y: 38, text: '28 Jun 1914 Sarajevo', author: 'Tom Blake', color: 'green' },
      ],
      docs: [
        {
          id: 'rd-h1', title: 'WWI essay outline template', author: 'Noor Haddad', updatedAt: at(addDays(t, -1), 17, 20),
          body: 'Paragraph 1 — Alliances: two camps, pledges, why a local war grew.\nParagraph 2 — Militarism: arms race, mobilisation timetables, Schlieffen Plan.\nParagraph 3 — Imperialism and nationalism: colonies, Serbia, Austria-Hungary.\nParagraph 4 — The July Crisis: how fast the choices were made.\nConclusion — weigh the long causes against the spark.',
        },
      ],
      events: [
        { id: 're-h1', date: addDays(t, 3), title: 'Draft feedback swap', by: 'Noor Haddad' },
      ],
    },
  ];

  const historySeed = [
    [t, 10, 45, 'focus', 'Focus session · 30 min Biology'],
    [t, 10, 5, 'task', 'Completed task · Review 20 flashcards: Cell cycle'],
    [t, 9, 30, 'focus', 'Focus session · 25 min Mathematics'],
    [t, 8, 40, 'task', 'Completed task · Practice derivatives problem set'],
    [addDays(t, -1), 18, 30, 'card', 'Reviewed 5 flashcards · Mathematics — Integration'],
    [addDays(t, -1), 16, 20, 'note', 'Saved note · Cell cycle & mitosis'],
    [addDays(t, -1), 15, 30, 'task', 'Completed task · Quiz: Cell structure'],
    [addDays(t, -1), 15, 15, 'focus', 'Focus session · 25 min History'],
    [addDays(t, -1), 10, 0, 'focus', 'Focus session · 40 min Biology'],
    [addDays(t, -2), 16, 20, 'task', 'Completed task · Problem set 4'],
    [addDays(t, -2), 17, 0, 'note', 'Saved note · Causes of the First World War'],
    [addDays(t, -2), 11, 0, 'focus', 'Focus session · 50 min Mathematics'],
    [addDays(t, -3), 19, 0, 'task', 'Completed task · Draft poem analysis'],
    [addDays(t, -3), 12, 0, 'capture', 'Captured task · Midterm quiz: Integration'],
    [addDays(t, -3), 10, 0, 'focus', 'Focus session · 45 min Computer Science'],
    [addDays(t, -4), 13, 0, 'note', 'Saved note · Big-O quick reference'],
    [addDays(t, -4), 14, 0, 'focus', 'Focus session · 35 min History'],
    [addDays(t, -5), 20, 10, 'note', 'Saved note · Hamlet: key themes'],
  ];
  const history = historySeed.map(([key, hour, minute, kind, text], i) => ({
    id: `h${i + 1}`, at: at(key, hour, minute), kind, text,
  }));

  const weekStart = startOfWeek(t);
  const tomorrow = addDays(t, 1);

  const ideas = [
    {
      id: 'id1', text: 'Ask Priya whether the checkpoint diagram should go in the conclusion',
      subject: 'bio', where: 'Library, 2nd floor', how: 'While re-reading my lab report draft',
      why: 'The conclusion feels thin without it', next: 'Message Priya before Thursday',
      checklist: [
        { id: 'chk-1', text: 'Open the lab report conclusion', done: true },
        { id: 'chk-2', text: 'Ask Priya about the checkpoint diagram', done: false },
      ],
      carriedFrom: '', carryCount: 0,
      createdAt: at(t, 9, 40), updatedAt: at(t, 10, 5), date: t, noteId: null, taskId: 't1',
    },
    {
      id: 'id2', text: 'Try the tabular method for integration by parts',
      subject: 'math', where: 'Math lecture', how: 'The lecturer used a table on the board',
      why: 'It could make the long problems faster', next: 'Do one practice problem with a table',
      checklist: [
        { id: 'chk-3', text: 'Write the row for x·eˣ', done: false },
        { id: 'chk-4', text: 'Check the answer by differentiating', done: false },
      ],
      carriedFrom: '', carryCount: 0,
      createdAt: at(t, 11, 15), updatedAt: at(t, 11, 25), date: t, noteId: null, taskId: null,
    },
    {
      id: 'id3', text: 'Compare the alliance system to a row of dominoes',
      subject: 'hist', where: 'On the bus home', how: 'A poster at the station reminded me of the essay',
      why: 'A strong hook for the essay intro', next: '',
      checklist: [
        { id: 'chk-5', text: 'Find one quote for the dominoes hook', done: false },
      ],
      carriedFrom: '', carryCount: 0,
      createdAt: at(addDays(t, -1), 17, 50), updatedAt: at(addDays(t, -1), 18, 5), date: addDays(t, -1), noteId: 'n3', taskId: null,
    },
    {
      id: 'id4', text: 'Check if the recursion quiz covers tree traversal',
      subject: 'cs', where: 'Study room', how: 'Sam mentioned the quiz after class',
      why: 'I need to know what to revise tonight', next: 'Ask Sam for the topic list',
      checklist: [
        { id: 'chk-6', text: 'Ask Sam for the topic list', done: false },
      ],
      carriedFrom: addDays(t, -1), carryCount: 1,
      createdAt: at(addDays(t, -1), 15, 10), updatedAt: at(t, 8, 5), date: t, noteId: null, taskId: null,
    },
  ];

  const planner = {
    days: {
      [t]: {
        priorities: [
          { text: 'Finish cell division lab report', done: false },
          { text: 'Review cell cycle flashcards', done: false },
          { text: 'Practice integration problems', done: false },
        ],
        reminder: 'Lab report due 17:00. Bring the onion root tip notes.',
        affirmation: 'Small steps every day add up.',
        tomorrow: 'Midterm quiz: Integration at 09:00',
        notes: 'Ask Priya to check the checkpoint diagram.',
        blocks: {
          '08:00': 'Breakfast + review cell cycle notes',
          '12:00': 'Lunch and a short walk',
          '15:00': 'Library study hour',
        },
      },
      [tomorrow]: {
        priorities: [
          { text: 'Prepare for the integration quiz', done: false },
          { text: 'Print the history essay outline', done: false },
          { text: 'Pack the lab report', done: false },
        ],
        reminder: 'Quiz at 09:00. Bring calculator and formula sheet.',
        affirmation: 'One step at a time.',
        tomorrow: 'History essay outline due Thursday',
        notes: '',
        blocks: { '09:00': 'Integration quiz', '16:00': 'Draft essay outline' },
      },
    },
    weeks: {
      [weekStart]: {
        priorities: [
          { text: 'Finish the lab report', done: false },
          { text: 'Prepare for the integration quiz', done: false },
          { text: 'Outline the history essay', done: false },
          { text: 'Review 60 flashcards', done: false },
          { text: 'Rest and reset on Sunday', done: false },
        ],
        reminder: 'Quiz Tuesday 09:00 · Essay outline due Thursday',
        nextWeek: 'Start the history essay draft. Book a study room for Thursday.',
        notes: 'Integration by parts: pick u with LIATE.\nCell cycle: checkpoints stop damaged cells.',
      },
    },
    events: [
      { id: 'ev1', title: 'Cell cycle study group', date: t, endDate: tomorrow, start: '16:00', end: '17:30', subject: 'bio', priority: 'high', cat: 'lecture', location: 'Library room 2', reminder: '15 min before', notes: 'Two-day revision block. Bring the mitosis diagram.' },
      { id: 'ev2', title: 'History essay office hour', date: addDays(t, 2), start: '13:00', end: '13:30', subject: 'hist', priority: 'medium', cat: 'lecture', location: 'Room 214', reminder: '30 min before', notes: 'Ask about the outline.' },
      { id: 'ev3', title: 'Movie night with friends', date: addDays(t, 3), start: '19:30', end: '22:00', subject: '', priority: 'low', cat: 'work', location: 'Campus cinema', reminder: '1 hour before', notes: '' },
    ],
  };

  const productivity = {
    priorities: [
      'Finish cell division lab report',
      'Practice integration problems',
      'Outline the history essay',
      'Review cell cycle flashcards',
      '', '',
    ],
    toDo: [
      { id: 'td1', text: 'Print the lab report checklist', done: true },
      { id: 'td2', text: 'Email Priya the checkpoint diagram', done: false },
      { id: 'td3', text: 'Book a library study room for Thursday', done: false },
      { id: 'td4', text: 'Buy folder tabs and index cards', done: false },
    ],
    routines: {
      morning: [
        { id: 'rm1', text: 'Drink a glass of water', done: true },
        { id: 'rm2', text: 'Read today’s top 3 priorities', done: false },
        { id: 'rm3', text: '10-minute stretch', done: false },
      ],
      afternoon: [
        { id: 'ra1', text: '45-minute deep work block', done: false },
        { id: 'ra2', text: 'Walk outside for 10 minutes', done: false },
        { id: 'ra3', text: 'Tidy the desk before the next block', done: false },
      ],
      evening: [
        { id: 're1', text: 'Pack the bag for tomorrow', done: false },
        { id: 're2', text: 'Write tomorrow’s top 3', done: false },
        { id: 're3', text: 'Read 10 pages, no phone', done: false },
      ],
    },
    motivation: 'You do not need a perfect day. You need the next right step.',
    note: 'Quiz Tuesday 09:00. Essay outline due Thursday.',
  };

  const habitLog = {};
  for (let i = 24; i >= 1; i -= 1) {
    const k = addDays(t, -i);
    habitLog[k] = {
      water: i % 5 !== 0,
      move: i % 3 !== 0,
      sleep: i % 4 !== 0,
      stretch: i % 3 === 0 || i % 4 === 0,
    };
  }
  habitLog[t] = { water: true, move: true, sleep: false, stretch: true };

  const health = {
    measurements: [
      { id: 'w1', label: 'Week 1', weight: '64.2', chest: '86', waist: '70', hip: '96', thigh: '54' },
      { id: 'w2', label: 'Week 2', weight: '63.8', chest: '86', waist: '69', hip: '96', thigh: '54' },
      { id: 'w3', label: 'Week 3', weight: '63.5', chest: '85', waist: '69', hip: '95', thigh: '53' },
      { id: 'w4', label: 'Week 4', weight: '', chest: '', waist: '', hip: '', thigh: '' },
    ],
    workouts: [
      { id: 'wo-mon', day: 'Mon', label: 'Monday', plan: 'Upper body · 45 min', done: true },
      { id: 'wo-tue', day: 'Tue', label: 'Tuesday', plan: 'Walk · 30 min', done: true },
      { id: 'wo-wed', day: 'Wed', label: 'Wednesday', plan: 'Rest and stretch', done: false },
      { id: 'wo-thu', day: 'Thu', label: 'Thursday', plan: 'Lower body · 45 min', done: false },
      { id: 'wo-fri', day: 'Fri', label: 'Friday', plan: 'Run · 3 km', done: false },
      { id: 'wo-sat', day: 'Sat', label: 'Saturday', plan: 'Yoga · 30 min', done: false },
      { id: 'wo-sun', day: 'Sun', label: 'Sunday', plan: 'Rest day', done: false },
    ],
    habits: [
      { id: 'water', name: 'Water · 8 cups', category: 'Health', target: '8 cups' },
      { id: 'move', name: 'Move · 30 min', category: 'Health', target: '30 min' },
      { id: 'sleep', name: 'Sleep · 8 h', category: 'Sleep', target: '8 h' },
      { id: 'stretch', name: 'Stretch · 10 min', category: 'Health', target: '10 min' },
    ],
    habitLog,
    checkins: {
      [addDays(t, -2)]: { mood: 4, energy: 3, water: 5, sleep: 7 },
      [addDays(t, -1)]: { mood: 3, energy: 4, water: 7, sleep: 8 },
      [t]: { mood: 4, energy: 3, water: 6, sleep: 7.5 },
    },
    vitamins: [
      { id: 'vit-d', name: 'Vitamin D', done: true },
      { id: 'vit-iron', name: 'Iron', done: false },
      { id: 'vit-b12', name: 'Vitamin B12', done: false },
      { id: 'vit-omega', name: 'Omega-3', done: false },
    ],
    journey: {
      monthlyGoal: 'Move 4 times a week and sleep 8 hours.',
      wentWell: 'I walked after lunch on most days and kept my water bottle close.',
      changeNext: 'Plan workouts on Sunday so I do not skip Thursday.',
      win: 'I can now do a 30-minute walk without getting out of breath.',
    },
    fasting: {
      goal: 16,
      start: '20:00',
      end: '12:00',
      log: {
        [addDays(t, -3)]: false,
        [addDays(t, -2)]: true,
        [addDays(t, -1)]: true,
        [t]: false,
      },
    },
    runs: [
      { id: 'run1', date: addDays(t, -5), km: '3.2', minutes: '24', note: 'Easy park loop' },
      { id: 'run2', date: addDays(t, -2), km: '4.0', minutes: '29', note: 'Felt strong' },
      { id: 'run3', date: addDays(t, -1), km: '2.5', minutes: '18', note: 'Short recovery run' },
    ],
    period: {
      lastStart: addDays(t, -17),
      cycleLength: '28',
      notes: 'Mild cramps on day 1. Rest and warm water helped.',
    },
  };

  const projects = [
    {
      id: 'proj-lab',
      title: 'Cell division lab report',
      subject: 'bio',
      color: '#4f9a63',
      start: addDays(t, -10),
      end: addDays(t, 5),
      phases: [
        { id: 'ph-l1', title: 'Research and notes', start: addDays(t, -10), end: addDays(t, -6), progress: 100 },
        { id: 'ph-l2', title: 'Draft report', start: addDays(t, -6), end: addDays(t, -1), progress: 75 },
        { id: 'ph-l3', title: 'Check and submit', start: addDays(t, -1), end: addDays(t, 2), progress: 30 },
      ],
    },
    {
      id: 'proj-essay',
      title: 'History essay: causes of WWI',
      subject: 'hist',
      color: '#c9853a',
      start: addDays(t, -3),
      end: addDays(t, 12),
      phases: [
        { id: 'ph-e1', title: 'Choose question and outline', start: addDays(t, -3), end: addDays(t, 2), progress: 60 },
        { id: 'ph-e2', title: 'Write first draft', start: addDays(t, 2), end: addDays(t, 8), progress: 0 },
        { id: 'ph-e3', title: 'Edit and submit', start: addDays(t, 8), end: addDays(t, 12), progress: 0 },
      ],
    },
    {
      id: 'proj-math',
      title: 'Integration study plan',
      subject: 'math',
      color: '#4a8fd8',
      start: addDays(t, -1),
      end: addDays(t, 10),
      phases: [
        { id: 'ph-m1', title: 'Review notes and formulas', start: addDays(t, -1), end: addDays(t, 3), progress: 40 },
        { id: 'ph-m2', title: 'Practice problem sets', start: addDays(t, 3), end: addDays(t, 7), progress: 0 },
        { id: 'ph-m3', title: 'Mock quiz', start: addDays(t, 7), end: addDays(t, 10), progress: 0 },
      ],
    },
  ];

  const life = {
    goals: [
      {
        id: 'lg1', area: 'health', title: 'Run a half marathon', target: '21 km', period: 'Q1',
        priority: 'high', start: addDays(t, -26), due: addDays(t, 60),
        motivation: 'I want to feel strong and prove to myself that I can finish hard things.',
        milestones: [
          { id: 'lm1', text: 'Build a consistent training routine', done: true, due: addDays(t, -14) },
          { id: 'lm2', text: 'Run 5K comfortably', done: true, due: addDays(t, -5) },
          { id: 'lm3', text: 'Run 10K', done: true, due: addDays(t, 20) },
          { id: 'lm4', text: 'Complete the half marathon', done: false, due: addDays(t, 60) },
          { id: 'lm5', text: 'Rest and stretch after each long run', done: false, due: addDays(t, 62) },
        ],
        steps: [
          { id: 'ls1', text: 'Book the race entry', status: 'done', due: addDays(t, -20) },
          { id: 'ls2', text: 'Run 3 times this week', status: 'doing', due: addDays(t, 2) },
          { id: 'ls3', text: 'Plan the long run route', status: 'todo', due: addDays(t, 4) },
        ],
        support: [
          { id: 'lsu1', text: 'Run 3 times per week', done: true },
          { id: 'lsu2', text: 'Strength training 2 times per week', done: false },
          { id: 'lsu3', text: 'Sleep 7 or more hours', done: true },
        ],
        notes: 'Long runs on Saturday morning. If my knee hurts, switch to a walk and stretch.',
      },
      {
        id: 'lg2', area: 'study', title: 'Finish the term with strong grades', target: 'Average 80%', period: 'Q4',
        priority: 'high', start: addDays(t, -40), due: addDays(t, 32),
        motivation: 'Strong grades open the door to the course I want next year.',
        milestones: [
          { id: 'lm6', text: 'Submit the cell division lab report', done: true, due: addDays(t, 1) },
          { id: 'lm7', text: 'Score 80% or more on the integration quiz', done: false, due: addDays(t, 2) },
          { id: 'lm8', text: 'Finish the history essay draft', done: false, due: addDays(t, 9) },
          { id: 'lm9', text: 'Review 60 flashcards each week', done: false, due: addDays(t, 28) },
        ],
        steps: [
          { id: 'ls4', text: 'Do 10 integration problems', status: 'doing', due: addDays(t, 1) },
          { id: 'ls5', text: 'Write the essay outline', status: 'todo', due: addDays(t, 3) },
          { id: 'ls6', text: 'Book a library room', status: 'done', due: addDays(t, -2) },
        ],
        support: [
          { id: 'lsu4', text: 'Study 30 minutes before class', done: true },
          { id: 'lsu5', text: 'Review flashcards on the bus', done: false },
          { id: 'lsu6', text: 'Phone away during focus blocks', done: false },
        ],
        notes: 'Ask Priya to check the lab report. Do not leave the essay to the last night.',
      },
      {
        id: 'lg3', area: 'personal', title: 'Read 12 books this year', target: '12 books', period: '2027',
        priority: 'medium', start: addDays(t, -15), due: addDays(t, 380),
        motivation: 'Reading helps me slow down and see the world from other points of view.',
        milestones: [
          { id: 'lm10', text: 'Read 2 books in December', done: true, due: addDays(t, 15) },
          { id: 'lm11', text: 'Read 2 books in January', done: false, due: addDays(t, 45) },
          { id: 'lm12', text: 'Join a book club or reading room', done: false, due: addDays(t, 80) },
        ],
        steps: [
          { id: 'ls7', text: 'Pick the next book', status: 'doing', due: addDays(t, 3) },
          { id: 'ls8', text: 'Read 10 pages before bed', status: 'todo', due: addDays(t, 7) },
        ],
        support: [
          { id: 'lsu7', text: 'Read 10 pages every night', done: false },
          { id: 'lsu8', text: 'Keep a book in my bag', done: true },
        ],
        notes: 'One book at a time. Stop scrolling in bed.',
      },
      {
        id: 'lg4', area: 'health', title: 'Build a steady morning routine', target: '5 days a week', period: 'Q4',
        priority: 'low', start: addDays(t, -30), due: addDays(t, -2),
        motivation: 'Calm mornings make the whole day easier.',
        milestones: [
          { id: 'lm13', text: 'Wake up at the same time for 7 days', done: true, due: addDays(t, -23) },
          { id: 'lm14', text: 'Drink water before breakfast', done: true, due: addDays(t, -15) },
          { id: 'lm15', text: 'Pack my bag the night before', done: true, due: addDays(t, -5) },
        ],
        steps: [
          { id: 'ls9', text: 'Set a morning alarm', status: 'done', due: addDays(t, -29) },
          { id: 'ls10', text: 'Keep a glass by the sink', status: 'done', due: addDays(t, -16) },
        ],
        support: [
          { id: 'lsu9', text: 'No phone for the first 20 minutes', done: true },
          { id: 'lsu10', text: 'Pack the bag before bed', done: true },
        ],
        notes: 'This one worked. Keep the same wake-up time on weekends.',
      },
    ],
    visions: [
      { id: 'v1', title: 'Morning walk by the sea', area: 'health', caption: 'I start each day with fresh air and a clear mind.', note: 'Move my body and get fresh air before class.', year: '2027', priority: 'high', theme: 'dawn', image: '' },
      { id: 'v2', title: 'Calm study corner', area: 'study', caption: 'A quiet desk helps me do my best work.', note: 'A clear desk, a plant and a cup of tea.', year: '2026', priority: 'medium', theme: 'study', image: '' },
      { id: 'v3', title: 'Confident exam day', area: 'study', caption: 'I walk in ready, with a plan and a steady breath.', note: 'Walk in ready, with a plan and steady breath.', year: '2026', priority: 'high', theme: 'focus', image: '' },
      { id: 'v4', title: 'Summer trip with friends', area: 'people', caption: 'Save a little each week for the trip.', note: 'Save a little each week for the trip.', year: '2027', priority: 'medium', theme: 'travel', image: '' },
    ],
    journal: [
      {
        id: 'j1', date: addDays(t, -1), title: 'A small win', mood: 'good',
        body: 'I finished the first full draft of my lab report. It is not perfect yet, but it exists. Tomorrow I will check the results section and ask Priya to read the conclusion.',
      },
      {
        id: 'j2', date: addDays(t, -3), title: 'What I need this week', mood: 'calm',
        body: 'Less screen time in the evening. One walk after lunch. Ask for help early instead of waiting until the night before the quiz.',
      },
    ],
    trips: [
      {
        id: 'tr1', place: 'Amalfi Coast, Italy', start: addDays(t, 60), end: addDays(t, 67),
        status: 'planning', note: 'Save for flights and a rail pass. Compare hostels near the bus line.',
      },
      {
        id: 'tr2', place: 'Study camp, Berlin', start: addDays(t, 20), end: addDays(t, 23),
        status: 'booked', note: 'Hostel booked. Bring the rail card and photo ID.',
      },
    ],
    learning: [
      {
        id: 'le1', title: 'Cell biology basics',
        items: [
          { id: 'li1', text: 'Watch the cell cycle lecture', done: true },
          { id: 'li2', text: 'Draw mitosis from memory', done: true },
          { id: 'li3', text: 'Review 20 flashcards', done: false },
          { id: 'li4', text: 'Teach the checkpoint step to a friend', done: false },
        ],
      },
      {
        id: 'le2', title: 'Integration practice',
        items: [
          { id: 'li5', text: 'Learn the formula sheet', done: true },
          { id: 'li6', text: 'Do 10 substitution problems', done: false },
          { id: 'li7', text: 'Do 10 by-parts problems', done: false },
          { id: 'li8', text: 'Take the mock quiz', done: false },
        ],
      },
    ],
    finance: {
      month: t.slice(0, 7),
      income: 900,
      expenses: [
        { id: 'ex1', label: 'Rent', category: 'Housing', amount: 320 },
        { id: 'ex2', label: 'Food and groceries', category: 'Food', amount: 180 },
        { id: 'ex3', label: 'Books and printing', category: 'Books', amount: 65 },
        { id: 'ex4', label: 'Bus pass', category: 'Transport', amount: 45 },
        { id: 'ex5', label: 'Cinema and snacks', category: 'Fun', amount: 70 },
      ],
    },
  };

  const scAt = (dayOffset, hour = 9, minute = 0) => at(addDays(t, dayOffset), hour, minute);
  const scRest = (dayOffset, hour = 9, minute = 0) => Date.parse(scAt(dayOffset, hour, minute));
  const todo = (label, done = false, due = '') => ({ text: label, done, due });
  const li = (id, label, done = false, due = '') => ({ id, text: label, done, due });
  const scCard = (id, title, extra = {}) => ({
    id,
    class: extra.class || 'note',
    title,
    text: extra.text || '',
    info: extra.info || '',
    subcategory: extra.sub || 'General',
    kind: extra.kind || 'note',
    tags: extra.tags || [],
    todos: extra.todos || [],
    list: extra.list || null,
    doc: extra.doc || null,
    parentId: extra.parentId || null,
    restedAt: extra.restedAt || null,
    color: extra.color || 'yellow',
    capture: extra.capture ? {
      type: extra.capture[0],
      form: extra.capture[1],
      linkId: null,
      linkLabel: '',
      linkKind: '',
      fileName: extra.file || '',
      mime: extra.file ? 'text/plain' : '',
      image: '',
    } : null,
    stage: extra.stage || (extra.class === 'index' ? 'group' : 'idea'),
    createdAt: extra.at || scAt(-1, 10, 0),
    updatedAt: extra.at || scAt(-1, 10, 0),
  });

  // The unified Syncraft library, in the same shape the Syncraft store uses:
  // binders = shelves, notebooks = binders, sections = folders, pages = boards.
  const syncraft = {
    binders: [
      { id: 'sh-studio', name: 'Studio', color: '#c9853a', note: 'Projects, launches and making' },
      { id: 'sh-study', name: 'Study', color: '#4a8fd8', note: 'Courses and revision' },
      { id: 'sh-life', name: 'Life', color: '#4f9a63', note: 'Home, money and plans' },
    ],
    notebooks: [
      {
        id: 'nb-field', name: 'Field Notes', color: '#6fb3ff', binderId: 'sh-studio',
        sections: [
          {
            id: 'sec-boards', name: 'Boards',
            pages: [
              {
                id: 'pg-welcome', name: 'Welcome', updatedAt: scAt(0, 8, 20),
                links: [
                  { id: 'sl-1', from: 'c-welcome', to: 'c-capture' },
                  { id: 'sl-2', from: 'c-capture', to: 'c-checklist' },
                ],
                notes: [
                  scCard('g-guide', 'How Syncraft works', { class: 'index', tags: ['guide', 'syncraft'], at: scAt(0, 8, 20) }),
                  scCard('c-welcome', 'Welcome to Syncraft', { parentId: 'g-guide', capture: ['Note', 'Idea'], text: 'OneNote structure, WBCraft surface. Shelves, binders and pages live on the left. Every page is a board.', info: 'Start here: one home for shelves, binders, boards and cards.', tags: ['guide', 'syncraft'], todos: [todo('Open the example board', true), todo('Stage one thought in Dayplanner')], at: scAt(0, 8, 20) }),
                  scCard('c-capture', 'Capture first', { parentId: 'g-guide', capture: ['Idea', 'Idea'], text: 'Write a quick idea in the Inbox. Drag it onto a page to file it.', info: 'Inbox items wait until they find a board.', tags: ['guide'], restedAt: scRest(-1, 17, 0), at: scAt(-1, 17, 0) }),
                  scCard('c-checklist', 'Board setup checklist', { kind: 'list', capture: ['Note', 'Outline'], info: 'Four steps to set up a clean board.', tags: ['guide', 'checklist'], list: { items: [li('cl-1', 'Pick a binder and a folder', true), li('cl-2', 'Name the board', true), li('cl-3', 'Add three cards', false, addDays(t, 1)), li('cl-4', 'Draw one string', false, addDays(t, -1))] }, at: scAt(0, 7, 50) }),
                  scCard('c-minutes', 'Launch minutes', { kind: 'doc', capture: ['Document', 'Collection'], info: 'Decisions from the launch meeting on Monday.', tags: ['notes', 'launch'], doc: { sections: [{ id: 'dm-1', kind: 'h1', text: 'Minutes, Monday' }, { id: 'dm-2', kind: 'p', text: 'Present: Maya, Sam, Dana. One small run first.' }, { id: 'dm-3', kind: 'check', text: 'Send notes to Dana', checked: true }, { id: 'dm-4', kind: 'mark', text: 'Pick one date before Friday.' }] }, at: scAt(-1, 15, 0) }),
                ],
              },
              {
                id: 'pg-strings', name: 'Strings & cards', updatedAt: scAt(-1, 11, 0),
                links: [{ id: 'sl-3', from: 'c-string-rule', to: 'c-doc-card' }],
                notes: [
                  scCard('c-string-rule', 'Strings show why', { capture: ['Note', 'Idea'], text: 'A link says two ideas are near. A string says why one led to the other, and how strong the tie is.', info: 'Use one string for each pair of cards.', tags: ['spec', 'strings'], todos: [todo('Add one string between two cards', true), todo('Name the string in the info field')], at: scAt(-1, 11, 0) }),
                  scCard('c-doc-card', 'Random ideas doc', { kind: 'doc', capture: ['Document', 'Collection'], info: 'Loose notes from the sticky wall.', tags: ['random', 'ideas'], restedAt: scRest(-1, 9, 30), doc: { sections: [{ id: 'rd-1', kind: 'h1', text: 'Random ideas' }, { id: 'rd-2', kind: 'bullet', text: 'A pin for every item' }, { id: 'rd-3', kind: 'bullet', text: 'A colour for each person' }] }, at: scAt(-2, 14, 0) }),
                  scCard('c-link-card', 'Cork supplier list', { capture: ['Link', 'Library'], text: 'https://example.com/cork-suppliers', info: 'Three suppliers to call.', tags: ['sources', 'cork'], at: scAt(-1, 9, 30) }),
                ],
              },
            ],
          },
          {
            id: 'sec-research', name: 'Research',
            pages: [
              {
                id: 'pg-cork', name: 'Cork tests', updatedAt: scAt(0, 10, 15),
                links: [
                  { id: 'sl-4', from: 'c-soft', to: 'c-plan' },
                  { id: 'sl-5', from: 'c-grain', to: 'c-soft' },
                  { id: 'sl-6', from: 'c-soft', to: 'c-brief' },
                ],
                notes: [
                  scCard('g-cork', 'Cork press', { class: 'index', tags: ['cork'], at: scAt(0, 10, 15) }),
                  scCard('c-soft', 'Soft cork failed press', { parentId: 'g-cork', capture: ['Reference', 'Library'], text: 'A soft cork sample failed the press. Keep the sample dry and try a slower press.', info: 'Soft sample. Keep it dry and press slower.', sub: 'Test notes', tags: ['cork', 'sample'], todos: [todo('Ask supplier for firmer grade', false, addDays(t, 1)), todo('Press second sample dry', false, addDays(t, 3)), todo('Photograph cork grain', true)], at: scAt(0, 10, 15) }),
                  scCard('c-grain', 'Cork grain sketch', { parentId: 'g-cork', capture: ['Sketch', 'Sketch'], sub: 'Material', info: 'Cork grain sample for the first test.', tags: ['cork', 'sketch'], at: scAt(-1, 16, 40) }),
                  scCard('c-plan', 'Small cork run', { parentId: 'g-cork', capture: ['Note', 'Product'], sub: 'Plan', info: 'First small run: one size, one finish, one box.', tags: ['cork', 'plan'], todos: [todo('Pick cork grade', true), todo('Press first sample', true), todo('Test box')], restedAt: scRest(-1, 8, 0), at: scAt(-1, 16, 10) }),
                ],
              },
              {
                id: 'pg-launch', name: 'Launch board', updatedAt: scAt(0, 11, 20),
                links: [{ id: 'sl-7', from: 'c-brief', to: 'c-risks' }],
                notes: [
                  scCard('c-brief', 'Launch brief', { capture: ['Note', 'Idea'], sub: 'Plan', info: 'Pick one date, one small run, one box.', tags: ['launch', 'plan'], todos: [todo('Pick launch date', true), todo('Post first photos', false, addDays(t, 2))], at: scAt(0, 11, 20) }),
                  scCard('c-risks', 'Risks and fixes', { capture: ['Note', 'Idea'], sub: 'Risk', info: 'Load support and dry cork are the top risks.', tags: ['launch', 'risk'], todos: [todo('Test box with two kg')], at: scAt(-1, 13, 0) }),
                  scCard('g-shops', 'Shops to visit', { class: 'index', tags: ['shops'], at: scAt(-2, 10, 0) }),
                  scCard('c-dana', 'Dana at the corner shop', { parentId: 'g-shops', capture: ['Note', 'Product'], sub: 'Shop', info: 'Dana wants two samples for the window.', tags: ['shops'], at: scAt(-2, 10, 0) }),
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'nb-project', name: 'Cork Studio', color: '#ef6f6c', binderId: 'sh-studio',
        sections: [{
          id: 'sec-launch', name: 'Launch',
          pages: [{
            id: 'pg-week', name: 'Week plan', updatedAt: scAt(0, 9, 0), links: [],
            notes: [
              scCard('c-week-goals', 'Three small wins this week', { capture: ['Note', 'Idea'], sub: 'Plan', info: 'One sample, one box test, one shop visit.', tags: ['week', 'plan'], todos: [todo('One sample', true), todo('One box test'), todo('One shop visit')], at: scAt(0, 9, 0) }),
              scCard('c-costs', 'Cost per box', { capture: ['Note', 'Idea'], sub: 'Money', info: 'Cardboard, cork, glue. Target cost is $2.80 per box.', tags: ['cost', 'cork'], at: scAt(-1, 12, 0) }),
              scCard('c-price-note', 'Pricing thought', { capture: ['Idea', 'Idea'], sub: 'Price', text: 'Charge $9 per box for a set of three?', info: 'Test the price with three shops first.', tags: ['price', 'idea'], at: scAt(-2, 18, 0) }),
            ],
          }],
        }],
      },
      {
        id: 'nb-study', name: 'Biology 201', color: '#4f9a63', binderId: 'sh-study',
        sections: [
          {
            id: 'sec-lectures', name: 'Lectures',
            pages: [{
              id: 'pg-cells', name: 'Cell division', updatedAt: scAt(0, 7, 30), links: [],
              notes: [
                scCard('g-cell', 'Mitosis', { class: 'index', tags: ['biology'], at: scAt(0, 7, 30) }),
                scCard('c-checkpoints', 'Checkpoints', { parentId: 'g-cell', capture: ['Note', 'Idea'], sub: 'Lecture 8', info: 'G1, G2 and spindle checkpoints stop the cell cycle.', tags: ['biology', 'exam'], todos: [todo('Draw the G1 checkpoint', true), todo('Explain the spindle checkpoint')], at: scAt(0, 7, 30) }),
                scCard('c-quiz-qs', 'Quiz questions', { kind: 'list', capture: ['Note', 'Outline'], sub: 'Lecture 8', info: 'Self-test before the midterm.', tags: ['biology', 'quiz'], list: { items: [li('qq-1', 'What starts mitosis?', true), li('qq-2', 'Role of spindle fibres'), li('qq-3', 'When does the G2 check run?'), li('qq-4', 'What stops a damaged cell?')] }, at: scAt(-1, 15, 0) }),
              ],
            }],
          },
          {
            id: 'sec-revision', name: 'Revision',
            pages: [{
              id: 'pg-exam', name: 'Exam map', updatedAt: scAt(-1, 19, 0), links: [],
              notes: [
                scCard('c-exam-map', 'Exam map: 3 topics', { capture: ['Note', 'Idea'], sub: 'Revision', info: 'Cell cycle, mitosis stages, checkpoint control.', tags: ['biology', 'exam'], restedAt: scRest(-2, 9, 0), at: scAt(-1, 19, 0) }),
              ],
            }],
          },
        ],
      },
      {
        id: 'nb-home', name: 'Home & Plans', color: '#c9853a', binderId: 'sh-life',
        sections: [{
          id: 'sec-life', name: 'Plans',
          pages: [{
            id: 'pg-summer', name: 'Summer plan', updatedAt: scAt(-2, 10, 0), links: [],
            notes: [
              scCard('c-trip', 'Trip ideas', { capture: ['Idea', 'Idea'], sub: 'Travel', info: 'Coast route, three nights, one backpack.', tags: ['travel', 'summer'], todos: [todo('Check train times'), todo('Book a hostel')], at: scAt(-2, 10, 0) }),
              scCard('c-budget', 'Monthly money check', { kind: 'list', capture: ['Note', 'Outline'], sub: 'Money', tags: ['money'], list: { items: [li('mb-1', 'Rent', true), li('mb-2', 'Food and groceries'), li('mb-3', 'Books and printing')] }, at: scAt(-3, 9, 0) }),
            ],
          }],
        }],
      },
      {
        id: 'nb-unsorted', name: 'Unsorted', color: '#8a72df', binderId: null,
        sections: [{
          id: 'sec-scratch', name: 'Scratch',
          pages: [{
            id: 'pg-scratch', name: 'Scratch board', updatedAt: scAt(-4, 16, 0), links: [],
            notes: [
              scCard('c-scratch', 'Call the library', { capture: ['Idea', 'Idea'], info: 'Ask for the chapter five reading list.', tags: ['todo'], todos: [todo('Call before noon')], at: scAt(-4, 16, 0) }),
            ],
          }],
        }],
      },
    ],
    inbox: {
      notes: [
        scCard('in-idea', 'Try staging a thought here first', { capture: ['Idea', 'Idea'], text: 'Catch a thought, then drag it onto a board.', tags: ['inbox', 'idea'], at: scAt(0, 8, 55) }),
        scCard('in-link', 'Read later: cork suppliers', { capture: ['Link', 'Library'], info: 'Three suppliers to call.', tags: ['read', 'cork'], at: scAt(0, 7, 40) }),
      ],
    },
    deleted: [
      { id: 'del-1', at: scAt(-1, 12, 0), kind: 'card', label: 'Old cork sketch' },
      { id: 'del-2', at: scAt(-2, 10, 0), kind: 'string', label: 'Old risk string' },
    ],
    activity: [
      { id: 'act-1', at: scAt(0, 10, 15), kind: 'card', label: 'Updated “Soft cork failed press”' },
      { id: 'act-2', at: scAt(0, 9, 0), kind: 'board', label: 'Added a card to “Week plan”' },
    ],
  };

  return {
    seededAt: new Date().toISOString(),
    knownToday: t,
    profile: { name: 'Maya Chen', callMe: 'Maya', pronouns: 'she/her', role: 'Student', cover: 'floral' },
    account: { signedIn: true, id: 'acct-maya-chen', name: 'Maya Chen', email: 'maya@local.dayplanner', signedInAt: at(t, 8, 0) },
    pageOwners: {},
    subjects,
    tasks,
    notes,
    ideas,
    decks,
    sessions,
    reviews,
    goals,
    modules,
    videos,
    chat,
    rooms,
    history,
    planner,
    productivity,
    health,
    projects,
    life,
    syncraft,
    emailcraft: makeEmailcraftSeed(t),
    weather: makeWeatherSeed(t),
    needed: { categories: NEEDED_DEFAULT.map((cat) => ({ ...cat, items: cat.items.map((item) => ({ ...item })) })) },
    workday: defaultWorkday(t),
    plannerPages: defaultPlannerPages(t),
    healthTrackers: defaultHealthTrackers(t),
    gym: defaultGym(t),
    reminders: {
      journal: { enabled: true, time: '20:00' },
      gym: { enabled: true, time: '18:00', days: [1, 3, 5] },
    },
    lifestyle: defaultLifestyle(t),
    timer: { focusMin: 25, shortMin: 5, longMin: 15, cycle: 0 },
  };
}
