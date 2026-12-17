// One registry for every page in the app: title, icon, sidebar group and
// sidebar visibility. VIEW_META and NAV_GROUPS in views-core.js are built
// from this list, so a new page is described once.

export const PAGE_GROUP_DEFS = [
  { id: 'plan', label: 'Plan' },
  { id: 'pages', label: 'Pages' },
  { id: 'lifestyle', label: 'Lifestyle' },
  { id: 'workday', label: 'Workday' },
  { id: 'learn', label: 'Learn' },
  { id: 'know', label: 'Know' },
  { id: 'connect', label: 'Connect' },
  { id: 'life', label: 'Life' },
  { id: 'more', label: 'More' },
];

// Sidebar order per group. Any page not listed here stays out of the sidebar
// (for example the Syncraft library page, which opens from the dashboard tile).
export const PAGE_GROUP_ITEMS = [
  { id: 'plan', label: 'Plan', items: ['today', 'minimap', 'index', 'daily', 'weekly', 'calendar', 'tasks', 'track'] },
  { id: 'pages', label: 'Pages', items: ['monthplanner', 'budget', 'monthreview', 'quarterly', 'year', 'yearlygoals', 'yearlyreview', 'letter', 'notetemplates', 'custompages', 'healthtrackers', 'templates'] },
  { id: 'lifestyle', label: 'Lifestyle', items: ['readinglist', 'bucketlist', 'birthdays', 'selfcare', 'cleaning', 'grocery', 'bills'] },
  { id: 'workday', label: 'Workday', items: ['workday', 'matrix', 'slots', 'meetings', 'projects', 'breakdown', 'deadlines', 'weeklyreview'] },
  { id: 'learn', label: 'Learn', items: ['timer', 'progress', 'flashcards'] },
  { id: 'know', label: 'Know', items: ['notes', 'grades', 'videos'] },
  { id: 'connect', label: 'Connect', items: ['ai', 'rooms'] },
  { id: 'life', label: 'Life', items: ['life', 'habits', 'backup'] },
  { id: 'more', label: 'More', items: ['productivity', 'health', 'covers'] },
];

export const PAGE_REGISTRY = [
  { id: 'today', title: 'Dashboard', icon: 'glance', group: 'plan' },
  { id: 'minimap', title: 'Mini map', icon: 'board', group: 'plan' },
  { id: 'daily', title: 'Daily page', icon: 'sun', group: 'plan' },
  { id: 'weekly', title: 'Weekly page', icon: 'calendar', group: 'plan' },
  { id: 'calendar', title: 'Calendar', icon: 'calendar', group: 'plan' },
  { id: 'tasks', title: 'Tasks', icon: 'tasks', group: 'plan' },
  { id: 'track', title: 'Task tracker', icon: 'board', group: 'plan' },
  { id: 'timer', title: 'Focus timer', icon: 'timer', group: 'learn' },
  { id: 'progress', title: 'Progress', icon: 'progress', group: 'learn' },
  { id: 'flashcards', title: 'Flashcards', icon: 'cards', group: 'learn' },
  { id: 'notes', title: 'Notes', icon: 'notes', group: 'know' },
  { id: 'library', title: 'Syncraft library', icon: 'book', group: 'plan', sidebar: false },
  { id: 'grades', title: 'Grade calculator', icon: 'grades', group: 'know' },
  { id: 'videos', title: 'Video learning', icon: 'video', group: 'know' },
  { id: 'ai', title: 'AI helper', icon: 'ai', group: 'connect' },
  { id: 'rooms', title: 'Shared rooms', icon: 'rooms', group: 'connect' },
  { id: 'index', title: 'Planner index', icon: 'doc', group: 'plan' },
  { id: 'templates', title: 'Planner templates', icon: 'doc', group: 'pages' },
  { id: 'monthplanner', title: 'Monthly planner', icon: 'calendar', group: 'pages' },
  { id: 'budget', title: 'Budget planner', icon: 'calculator', group: 'pages' },
  { id: 'monthreview', title: 'Monthly review', icon: 'star', group: 'pages' },
  { id: 'quarterly', title: 'Quarterly overview', icon: 'progress', group: 'pages' },
  { id: 'year', title: 'Year overview', icon: 'calendar', group: 'pages' },
  { id: 'notetemplates', title: 'Notes templates', icon: 'notes', group: 'pages' },
  { id: 'custompages', title: 'Custom pages', icon: 'edit', group: 'pages' },
  { id: 'healthtrackers', title: 'Health trackers', icon: 'heart', group: 'pages' },
  { id: 'yearlygoals', title: 'Yearly goals', icon: 'target', group: 'pages' },
  { id: 'yearlyreview', title: 'Yearly review', icon: 'star', group: 'pages' },
  { id: 'letter', title: 'Letter to myself', icon: 'mail', group: 'pages' },
  { id: 'readinglist', title: 'Reading list', icon: 'book', group: 'lifestyle' },
  { id: 'bucketlist', title: 'Bucket list', icon: 'star', group: 'lifestyle' },
  { id: 'birthdays', title: 'Birthdays & dates', icon: 'calendar', group: 'lifestyle' },
  { id: 'selfcare', title: 'Self-care', icon: 'heart', group: 'lifestyle' },
  { id: 'cleaning', title: 'Cleaning planner', icon: 'spark', group: 'lifestyle' },
  { id: 'grocery', title: 'Grocery list', icon: 'tasks', group: 'lifestyle' },
  { id: 'bills', title: 'Bill tracker', icon: 'doc', group: 'lifestyle' },
  { id: 'workday', title: 'Workday planner', icon: 'sun', group: 'workday' },
  { id: 'matrix', title: 'Priority matrix', icon: 'glance', group: 'workday' },
  { id: 'slots', title: '15-min schedule', icon: 'clock', group: 'workday' },
  { id: 'meetings', title: 'Meeting notes', icon: 'chat', group: 'workday' },
  { id: 'projects', title: 'Project planner', icon: 'flag', group: 'workday' },
  { id: 'breakdown', title: 'Task breakdown', icon: 'tasks', group: 'workday' },
  { id: 'deadlines', title: 'Deadline tracker', icon: 'calendar', group: 'workday' },
  { id: 'weeklyreview', title: 'Weekly review', icon: 'star', group: 'workday' },
  { id: 'productivity', title: 'Productivity', icon: 'target', group: 'more' },
  { id: 'health', title: 'Health & fitness', icon: 'heart', group: 'more' },
  { id: 'covers', title: 'Covers', icon: 'book', group: 'more' },
  { id: 'life', title: 'Life planner', icon: 'star', group: 'life' },
  { id: 'habits', title: 'Habit tracker', icon: 'flame', group: 'life' },
  { id: 'backup', title: 'Settings & backup', icon: 'download', group: 'life' },
];

export const PAGE_REGISTRY_MAP = new Map(PAGE_REGISTRY.map((p) => [p.id, p]));

export function pageEntry(id) {
  return PAGE_REGISTRY_MAP.get(id) || null;
}

export function pageGroupLabel(groupId) {
  const g = PAGE_GROUP_DEFS.find((x) => x.id === groupId);
  return g ? g.label : 'Plan';
}

export function pageNavGroup(view) {
  const item = PAGE_GROUP_ITEMS.find((g) => g.items.includes(view));
  return item ? item.id : 'all';
}
