// View index for the Student planner mockup. app.js calls renderView(ctx) and
// receives the HTML for the active section.

export {
  VIEW_META, NAV_GROUPS, sidebarHtml, topbarHtml, captureDialogHtml, quickCaptureDialogHtml, historyDialogHtml,
  searchDialogHtml, searchResultsHtml, searchEverything, subjectOf, themeDialogHtml, itemDialogHtml,
} from './views-core.js?v=20261217o';

export { viewToday, viewLibrary, viewDaily, viewWeekly, viewCalendar, viewTasks, formatClock } from './views-plan.js?v=20261217o';
export { viewTimer, viewProgress, viewFlashcards, dayLabel } from './views-study.js?v=20261217o';
export { viewNotes, viewGrades, viewVideos, notesListHtml, noteEditorHtml, filteredNotes, videoGridHtml } from './views-know.js?v=20261217o';
export { viewAi, viewRooms, aiMessagesHtml } from './views-connect.js?v=20261217o';
export { viewProductivity, viewHealth, viewCovers } from './views-more.js?v=20261217o';
export { viewTrack } from './views-track.js?v=20261217o';
export { viewLife, viewBackup } from './views-life.js?v=20261217o';
export { viewHabits } from './views-habits.js?v=20261217o';
export { objectDialogHtml } from './views-object.js?v=20261217o';

import { viewToday, viewLibrary, viewDaily, viewWeekly, viewCalendar, viewTasks } from './views-plan.js?v=20261217o';
import { viewTrack } from './views-track.js?v=20261217o';
import { viewLife, viewBackup } from './views-life.js?v=20261217o';
import { viewHabits } from './views-habits.js?v=20261217o';
import { viewTimer, viewProgress, viewFlashcards } from './views-study.js?v=20261217o';
import { viewNotes, viewGrades, viewVideos } from './views-know.js?v=20261217o';
import { viewAi, viewRooms } from './views-connect.js?v=20261217o';
import { viewProductivity, viewHealth, viewCovers } from './views-more.js?v=20261217o';

const VIEWS = {
  today: viewToday,
  library: viewLibrary,
  daily: viewDaily,
  weekly: viewWeekly,
  calendar: viewCalendar,
  tasks: viewTasks,
  track: viewTrack,
  life: viewLife,
  habits: viewHabits,
  backup: viewBackup,
  timer: viewTimer,
  progress: viewProgress,
  flashcards: viewFlashcards,
  notes: viewNotes,
  grades: viewGrades,
  videos: viewVideos,
  ai: viewAi,
  rooms: viewRooms,
  productivity: viewProductivity,
  health: viewHealth,
  covers: viewCovers,
};

export function renderView(ctx) {
  const fn = VIEWS[ctx.ui.view] || viewToday;
  return fn(ctx);
}
