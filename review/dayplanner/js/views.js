// View index for the Student planner mockup. app.js calls renderView(ctx) and
// receives the HTML for the active section.

export {
  VIEW_META, NAV_GROUPS, sidebarHtml, topbarHtml, captureDialogHtml, quickCaptureDialogHtml, historyDialogHtml,
  searchDialogHtml, searchResultsHtml, searchEverything, subjectOf, themeDialogHtml, itemDialogHtml,
} from './views-core.js?v=20261217u';

export { viewToday, viewLibrary, viewDaily, viewWeekly, viewCalendar, viewTasks, formatClock } from './views-plan.js?v=20261217u';
export { viewTimer, viewProgress, viewFlashcards, dayLabel } from './views-study.js?v=20261217u';
export { viewNotes, viewGrades, viewVideos, notesListHtml, noteEditorHtml, filteredNotes, videoGridHtml } from './views-know.js?v=20261217u';
export { viewAi, viewRooms, aiMessagesHtml } from './views-connect.js?v=20261217u';
export { viewProductivity, viewHealth, viewCovers } from './views-more.js?v=20261217u';
export { viewWorkday, viewMatrix, viewSlots, viewMeetings, viewProjects, viewBreakdown, viewDeadlines, viewWeeklyReview } from './views-workday.js?v=20261217u';
export { viewIndex, viewMonthPlanner, viewBudget, viewMonthReview, viewQuarterly, viewYear, viewNoteTemplates, viewCustomPages } from './views-pages.js?v=20261217u';
export { viewHealthTrackers } from './views-health-trackers.js?v=20261217u';
export { viewTrack } from './views-track.js?v=20261217u';
export { viewLife, viewBackup } from './views-life.js?v=20261217u';
export { viewHabits } from './views-habits.js?v=20261217u';
export { objectDialogHtml } from './views-object.js?v=20261217u';

import { viewToday, viewLibrary, viewDaily, viewWeekly, viewCalendar, viewTasks } from './views-plan.js?v=20261217u';
import { viewTrack } from './views-track.js?v=20261217u';
import { viewLife, viewBackup } from './views-life.js?v=20261217u';
import { viewHabits } from './views-habits.js?v=20261217u';
import { viewTimer, viewProgress, viewFlashcards } from './views-study.js?v=20261217u';
import { viewNotes, viewGrades, viewVideos } from './views-know.js?v=20261217u';
import { viewAi, viewRooms } from './views-connect.js?v=20261217u';
import { viewProductivity, viewHealth, viewCovers } from './views-more.js?v=20261217u';
import { viewWorkday, viewMatrix, viewSlots, viewMeetings, viewProjects, viewBreakdown, viewDeadlines, viewWeeklyReview } from './views-workday.js?v=20261217u';
import { viewIndex, viewMonthPlanner, viewBudget, viewMonthReview, viewQuarterly, viewYear, viewNoteTemplates, viewCustomPages } from './views-pages.js?v=20261217u';
import { viewHealthTrackers } from './views-health-trackers.js?v=20261217u';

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
  index: viewIndex,
  monthplanner: viewMonthPlanner,
  budget: viewBudget,
  monthreview: viewMonthReview,
  quarterly: viewQuarterly,
  year: viewYear,
  notetemplates: viewNoteTemplates,
  custompages: viewCustomPages,
  healthtrackers: viewHealthTrackers,
  workday: viewWorkday,
  matrix: viewMatrix,
  slots: viewSlots,
  meetings: viewMeetings,
  projects: viewProjects,
  breakdown: viewBreakdown,
  deadlines: viewDeadlines,
  weeklyreview: viewWeeklyReview,
  productivity: viewProductivity,
  health: viewHealth,
  covers: viewCovers,
};

export function renderView(ctx) {
  const fn = VIEWS[ctx.ui.view] || viewToday;
  return fn(ctx);
}
