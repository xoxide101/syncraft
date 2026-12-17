// Backup summary helpers. The summary is shown after a backup import so the
// user can see what came back before changing anything.

export function backupSummary(data) {
  const d = data && typeof data === 'object' ? data : {};
  const settings = d.settings && typeof d.settings === 'object' ? d.settings : {};
  const tasks = Array.isArray(d.tasks) ? d.tasks.length : 0;
  const subjects = Array.isArray(d.subjects) ? d.subjects.length : 0;
  const notes = Array.isArray(d.notes) ? d.notes.length : 0;
  const decks = Array.isArray(d.decks) ? d.decks : [];
  const cards = decks.reduce((n, deck) => n + (deck && Array.isArray(deck.cards) ? deck.cards.length : 0), 0);
  const neededCats = d.needed && Array.isArray(d.needed.categories) ? d.needed.categories : [];
  const neededAll = neededCats.reduce((list, cat) => list.concat(cat && Array.isArray(cat.items) ? cat.items : []), []);
  const neededItems = neededAll.length;
  const neededOpen = neededAll.filter((item) => item && !item.done).length;

  const builderTiles = settings.tileBuilder && settings.tileBuilder.tiles && typeof settings.tileBuilder.tiles === 'object'
    ? Object.keys(settings.tileBuilder.tiles).length
    : 0;
  const templateStore = settings.tileTemplates && typeof settings.tileTemplates === 'object' ? settings.tileTemplates : {};
  const templates = templateStore.templates && typeof templateStore.templates === 'object' ? Object.keys(templateStore.templates).length : 0;
  const templateAssignments = templateStore.assignments && typeof templateStore.assignments === 'object' ? Object.keys(templateStore.assignments).length : 0;
  const revTargets = settings.revisions && settings.revisions.targets && typeof settings.revisions.targets === 'object' ? settings.revisions.targets : {};
  const revisions = Object.values(revTargets).reduce((n, list) => n + (Array.isArray(list) ? list.length : 0), 0);
  const profiles = settings.profiles && typeof settings.profiles === 'object' && !Array.isArray(settings.profiles)
    ? Object.keys(settings.profiles).length
    : 0;
  const statLinks = Array.isArray(settings.statLinks) ? settings.statLinks.length : 0;
  const layout = settings.dashLayout && typeof settings.dashLayout === 'object' ? settings.dashLayout : {};
  const pages = Array.isArray(layout.pages) ? layout.pages : [];
  const widgets = pages.reduce((n, page) => n + (Array.isArray(page) ? page.length : 0), 0);
  const history = Array.isArray(d.history) ? d.history.length : 0;
  const profileName = d.profile && typeof d.profile === 'object' && d.profile.name ? String(d.profile.name).slice(0, 60) : '';

  return {
    profileName,
    tasks,
    subjects,
    notes,
    decks: decks.length,
    cards,
    neededCategories: neededCats.length,
    neededItems,
    neededOpen,
    history,
    customTiles: builderTiles,
    templates,
    templateAssignments,
    revisions,
    profiles,
    statLinks,
    screens: pages.length,
    widgets,
  };
}

export function backupSummaryRows(summary) {
  const s = summary && typeof summary === 'object' ? summary : {};
  const n = (key) => Number(s[key]) || 0;
  return [
    ['Tasks', n('tasks')],
    ['Subjects', n('subjects')],
    ['Notes', n('notes')],
    ['Flashcard decks', n('decks')],
    ['Flashcards', n('cards')],
    ['Needed items', `${n('neededOpen')} open / ${n('neededItems')} total`],
    ['History events', n('history')],
    ['Dashboard screens', n('screens')],
    ['Tiles on screens', n('widgets')],
    ['Layout profiles', n('profiles')],
    ['Stat tile links', n('statLinks')],
    ['Custom builder tiles', n('customTiles')],
    ['Custom tile templates', n('templates')],
    ['Template assignments', n('templateAssignments')],
    ['Saved revisions', n('revisions')],
  ];
}
