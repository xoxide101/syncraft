// One registry for every dashboard widget.
//
// Each entry holds the facts that used to be copied in four places:
//   - tile builder spec: id, title, icon, span, minW, defaultH, options
//   - tile template defaults: cardClass, headClass, head, tools
//   - dashboard list and tidy priority: priority
//   - launch target and mini map page: launch, nav, page
//
// tile-builder.js, tile-templates.js, dashboard.js and the mini map all read
// this list, so a new widget is described once.

export const WIDGET_REGISTRY = [
  { id: 'ideas', title: 'Thought inbox', icon: 'spark', span: 6, minW: 5, defaultH: 0, options: [], cardClass: 'idea-inbox-card', page: 'daily', priority: 5 },
  { id: 'plan', title: 'Today’s plan', icon: 'tasks', span: 12, minW: 6, defaultH: 0, options: [], page: 'daily', priority: 1 },
  { id: 'due', title: 'Due next', icon: 'flag', span: 12, minW: 6, defaultH: 0, options: [], page: 'tasks', priority: 2 },
  { id: 'calendarMini', title: 'Mini calendar', icon: 'calendar', span: 6, minW: 5, defaultH: 0, options: ['Month / Week / Day view'], page: 'calendar', priority: 6 },
  { id: 'timer', title: 'Focus timer', icon: 'timer', span: 6, minW: 3, defaultH: 0, options: ['Focus / short / long mode', 'Editable lengths'], head: false, tools: 'corner', page: 'timer', priority: 4 },
  { id: 'capture', title: 'Add a thought', icon: 'spark', span: 6, minW: 3, defaultH: 0, options: [], page: 'today', priority: 11 },
  { id: 'calculator', title: 'Calculator', icon: 'calculator', span: 6, minW: 3, defaultH: 0, options: ['Compact and large popup'], page: 'today', priority: 12 },
  { id: 'library', title: 'Syncraft library', icon: 'book', span: 24, minW: 8, defaultH: 0, options: [], cardClass: 'lib-card', headClass: 'lib-head', page: 'library', priority: 17 },
  { id: 'calendarMonth', title: 'Month calendar', icon: 'calendar', span: 16, minW: 8, defaultH: 0, options: [], cardClass: 'dash-cal-month', page: 'calendar', priority: 18 },
  { id: 'history', title: 'Today’s history', icon: 'clock', span: 8, minW: 4, defaultH: 0, options: [], page: 'track', priority: 14 },
  { id: 'cards', title: 'Flashcards ready', icon: 'cards', span: 8, minW: 4, defaultH: 0, options: [], page: 'flashcards', priority: 15 },
  { id: 'pulse', title: 'Subject pulse', icon: 'progress', span: 8, minW: 3, defaultH: 0, options: [], page: 'progress', priority: 16 },
  { id: 'todos', title: 'To-dos', icon: 'check', span: 8, minW: 3, defaultH: 0, options: [], cardClass: 'dash-todos-card', page: 'tasks', priority: 7 },
  { id: 'loose', title: 'Loose notes & scraps', icon: 'spark', span: 8, minW: 3, defaultH: 0, options: [], cardClass: 'dash-loose-card', page: 'notes', priority: 9 },
  { id: 'checklists', title: 'Checklists', icon: 'notes', span: 8, minW: 3, defaultH: 0, options: [], cardClass: 'dash-checklists-card', page: 'tasks', priority: 8 },
  { id: 'needed', title: 'Needed list', icon: 'check', span: 8, minW: 3, defaultH: 0, options: ['Categories, item types, notes, filter, print and share'], cardClass: 'dash-needed-card', page: 'tasks', priority: 10 },
  { id: 'emails', title: 'Emails', icon: 'mail', span: 24, minW: 8, defaultH: 0, options: ['5 / 10 / 15 / 20 / 30 emails'], cardClass: 'dash-emails-card', page: 'today', priority: 19 },
  { id: 'timeDate', title: 'Time & date', icon: 'clock', span: 12, minW: 3, defaultH: 0, options: ['Clock style', 'Font', '12 / 24 hour', 'Date format', 'Seconds'], cardClass: 'dash-clock-card', head: false, tools: 'corner', page: 'today', priority: 3 },
  { id: 'weather', title: 'Weather', icon: 'cloud', span: 12, minW: 6, defaultH: 0, options: ['Outlook range', '°F / °C', 'Place'], cardClass: 'dash-weather-card', head: false, tools: 'corner', page: 'today', priority: 13 },
  { id: 'yearlyGoals', title: 'Yearly goals', icon: 'target', span: 6, minW: 4, defaultH: 0, options: ['Opens Yearly goals'], cardClass: 'dash-launch-card', launch: true, nav: 'yearlygoals', priority: 20 },
  { id: 'yearlyReview', title: 'Yearly review', icon: 'star', span: 6, minW: 4, defaultH: 0, options: ['Opens Yearly review'], cardClass: 'dash-launch-card', launch: true, nav: 'yearlyreview', priority: 21 },
  { id: 'letter', title: 'Letter to myself', icon: 'mail', span: 6, minW: 4, defaultH: 0, options: ['Opens Letter to myself'], cardClass: 'dash-launch-card', launch: true, nav: 'letter', priority: 22 },
  { id: 'readingList', title: 'Reading list', icon: 'book', span: 6, minW: 4, defaultH: 0, options: ['Opens Reading list'], cardClass: 'dash-launch-card', launch: true, nav: 'readinglist', priority: 23 },
  { id: 'bucketList', title: 'Bucket list', icon: 'flag', span: 6, minW: 4, defaultH: 0, options: ['Opens Bucket list'], cardClass: 'dash-launch-card', launch: true, nav: 'bucketlist', priority: 24 },
  { id: 'birthdays', title: 'Birthdays & dates', icon: 'calendar', span: 6, minW: 4, defaultH: 0, options: ['Opens Birthdays & dates'], cardClass: 'dash-launch-card', launch: true, nav: 'birthdays', priority: 25 },
  { id: 'selfCare', title: 'Self-care', icon: 'heart', span: 6, minW: 4, defaultH: 0, options: ['Opens Self-care'], cardClass: 'dash-launch-card', launch: true, nav: 'selfcare', priority: 26 },
  { id: 'cleaning', title: 'Cleaning planner', icon: 'spark', span: 6, minW: 4, defaultH: 0, options: ['Opens Cleaning planner'], cardClass: 'dash-launch-card', launch: true, nav: 'cleaning', priority: 27 },
  { id: 'grocery', title: 'Grocery list', icon: 'check', span: 6, minW: 4, defaultH: 0, options: ['Opens Grocery list'], cardClass: 'dash-launch-card', launch: true, nav: 'grocery', priority: 28 },
  { id: 'bills', title: 'Bill tracker', icon: 'doc', span: 6, minW: 4, defaultH: 0, options: ['Opens Bill tracker'], cardClass: 'dash-launch-card', launch: true, nav: 'bills', priority: 29 },
  { id: 'customPages', title: 'Custom pages', icon: 'edit', span: 6, minW: 4, defaultH: 0, options: ['Opens Custom pages'], cardClass: 'dash-launch-card', launch: true, nav: 'custompages', priority: 30 },
  { id: 'noteTemplates', title: 'Note templates', icon: 'doc', span: 6, minW: 4, defaultH: 0, options: ['Opens Notes templates'], cardClass: 'dash-launch-card', launch: true, nav: 'notetemplates', priority: 31 },
  { id: 'notes', title: 'Notes', icon: 'notes', span: 6, minW: 4, defaultH: 0, options: ['Opens Notes'], cardClass: 'dash-launch-card', launch: true, nav: 'notes', priority: 32 },
  { id: 'healthTrackers', title: 'Health trackers', icon: 'heart', span: 6, minW: 4, defaultH: 0, options: ['Opens Health trackers'], cardClass: 'dash-launch-card', launch: true, nav: 'healthtrackers', priority: 33 },
  { id: 'journal', title: 'Journal', icon: 'edit', span: 6, minW: 4, defaultH: 0, options: ['Opens Journal'], cardClass: 'dash-launch-card', launch: true, nav: 'journal', priority: 34 },
];

export const WIDGET_REGISTRY_MAP = new Map(WIDGET_REGISTRY.map((w) => [w.id, w]));

export function registryWidget(id) {
  return WIDGET_REGISTRY_MAP.get(id) || null;
}

// Launch tiles in registry order: they live together on dashboard screen 3.
export const REGISTRY_LAUNCH_IDS = WIDGET_REGISTRY.filter((w) => w.launch).map((w) => w.id);

// Tidy order for smart tidy: registry priority, then the stack widgets.
export const REGISTRY_PRIORITY_IDS = WIDGET_REGISTRY.slice().sort((a, b) => a.priority - b.priority).map((w) => w.id);

// Page a tile opens from the mini map.
export function widgetPage(id) {
  const w = registryWidget(id);
  if (!w) return 'today';
  return (w.launch && w.nav) || w.page || 'today';
}
