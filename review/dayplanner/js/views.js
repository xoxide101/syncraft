// View index for the Student planner mockup. app.js calls renderView(ctx) and
// receives the HTML for the active section.

export {
  VIEW_META, NAV_GROUPS, sidebarHtml, topbarHtml, captureDialogHtml, quickCaptureDialogHtml, historyDialogHtml,
  searchDialogHtml, searchResultsHtml, searchEverything, subjectOf, themeDialogHtml, itemDialogHtml,
} from './views-core.js';

export { viewToday, viewLibrary, viewDaily, viewWeekly, viewCalendar, viewTasks, formatClock } from './views-plan.js';
export { viewTimer, viewProgress, viewFlashcards, dayLabel } from './views-study.js';
export { viewNotes, viewGrades, viewVideos, notesListHtml, noteEditorHtml, filteredNotes, videoGridHtml } from './views-know.js';
export { viewAi, viewRooms, aiMessagesHtml } from './views-connect.js';
export { viewProductivity, viewHealth, viewCovers } from './views-more.js';
export { viewTrack } from './views-track.js';
export { viewLife, viewBackup } from './views-life.js';
export { viewHabits } from './views-habits.js';
export { objectDialogHtml } from './views-object.js';

import { viewToday, viewLibrary, viewDaily, viewWeekly, viewCalendar, viewTasks } from './views-plan.js';
import { viewTrack } from './views-track.js';
import { viewLife, viewBackup } from './views-life.js';
import { viewHabits } from './views-habits.js';
import { viewTimer, viewProgress, viewFlashcards } from './views-study.js';
import { viewNotes, viewGrades, viewVideos } from './views-know.js';
import { viewAi, viewRooms } from './views-connect.js';
import { viewProductivity, viewHealth, viewCovers } from './views-more.js';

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
