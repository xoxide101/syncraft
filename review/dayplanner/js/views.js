// View index for the Student planner mockup. app.js calls renderView(ctx) and
// receives the HTML for the active section.

export {
  VIEW_META, NAV_GROUPS, NAV_ALL, normalizeNavGroup, navGroupOf, sidebarHtml, topbarHtml, captureDialogHtml, quickCaptureDialogHtml, historyDialogHtml,
  searchDialogHtml, searchResultsHtml, searchEverything, subjectOf, themeDialogHtml, itemDialogHtml, recordEditDialogHtml,
  accessBannerHtml, privatePageHtml,
} from './views-core.js?v=20261217zn';
import { canViewPage } from './permissions.js?v=20261217zn';
import { accessBannerHtml, privatePageHtml } from './views-core.js?v=20261217zn';

export { viewToday, viewLibrary, viewDaily, viewWeekly, viewCalendar, viewTasks, formatClock } from './views-plan.js?v=20261217zn';
export { viewTimer, viewProgress, viewFlashcards, dayLabel } from './views-study.js?v=20261217zn';
export { viewNotes, viewGrades, viewVideos, notesListHtml, noteEditorHtml, filteredNotes, videoGridHtml } from './views-know.js?v=20261217zn';
export { viewAi, viewRooms, aiMessagesHtml } from './views-connect.js?v=20261217zn';
export { viewProductivity, viewHealth, viewCovers } from './views-more.js?v=20261217zn';
export { viewWorkday, viewMatrix, viewSlots, viewMeetings, viewProjects, viewBreakdown, viewDeadlines, viewWeeklyReview } from './views-workday.js?v=20261217zn';
export { viewIndex, viewMonthPlanner, viewBudget, viewMonthReview, viewQuarterly, viewYear, viewNoteTemplates, viewCustomPages } from './views-pages.js?v=20261217zn';
export { viewHealthTrackers } from './views-health-trackers.js?v=20261217zn';
export { viewMinimap, viewTemplates, miniMapHtml } from './views-launcher.js?v=20261217zn';
export { viewYearlyGoals, viewYearlyReview, viewLetter, viewReadingList, viewBucketList, viewBirthdays, viewSelfcare, viewCleaning, viewGrocery, viewBills } from './views-lifestyle.js?v=20261217zn';
export { viewTrack } from './views-track.js?v=20261217zn';
export { viewLife, viewBackup } from './views-life.js?v=20261217zn';
export { viewHabits } from './views-habits.js?v=20261217zn';
export { viewRecords, viewOwnership, recordListHtml } from './views-records.js?v=20261217zn';
export { objectDialogHtml } from './views-object.js?v=20261217zn';

import { viewToday, viewLibrary, viewDaily, viewWeekly, viewCalendar, viewTasks } from './views-plan.js?v=20261217zn';
import { viewTrack } from './views-track.js?v=20261217zn';
import { viewLife, viewBackup } from './views-life.js?v=20261217zn';
import { viewHabits } from './views-habits.js?v=20261217zn';
import { viewRecords, viewOwnership } from './views-records.js?v=20261217zn';
import { viewTimer, viewProgress, viewFlashcards } from './views-study.js?v=20261217zn';
import { viewNotes, viewGrades, viewVideos } from './views-know.js?v=20261217zn';
import { viewAi, viewRooms } from './views-connect.js?v=20261217zn';
import { viewProductivity, viewHealth, viewCovers } from './views-more.js?v=20261217zn';
import { viewWorkday, viewMatrix, viewSlots, viewMeetings, viewProjects, viewBreakdown, viewDeadlines, viewWeeklyReview } from './views-workday.js?v=20261217zn';
import { viewIndex, viewMonthPlanner, viewBudget, viewMonthReview, viewQuarterly, viewYear, viewNoteTemplates, viewCustomPages } from './views-pages.js?v=20261217zn';
import { viewHealthTrackers } from './views-health-trackers.js?v=20261217zn';
import { viewMinimap, viewTemplates } from './views-launcher.js?v=20261217zn';
import { viewYearlyGoals, viewYearlyReview, viewLetter, viewReadingList, viewBucketList, viewBirthdays, viewSelfcare, viewCleaning, viewGrocery, viewBills } from './views-lifestyle.js?v=20261217zn';

const VIEWS = {
  today: viewToday,
  minimap: viewMinimap,
  templates: viewTemplates,
  library: viewLibrary,
  daily: viewDaily,
  weekly: viewWeekly,
  calendar: viewCalendar,
  tasks: viewTasks,
  records: viewRecords,
  track: viewTrack,
  life: viewLife,
  habits: viewHabits,
  ownership: viewOwnership,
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
  yearlygoals: viewYearlyGoals,
  yearlyreview: viewYearlyReview,
  letter: viewLetter,
  readinglist: viewReadingList,
  bucketlist: viewBucketList,
  birthdays: viewBirthdays,
  selfcare: viewSelfcare,
  cleaning: viewCleaning,
  grocery: viewGrocery,
  bills: viewBills,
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
  if (!canViewPage(ctx.state, ctx.ui, ctx.ui.view)) return privatePageHtml(ctx);
  const fn = VIEWS[ctx.ui.view] || viewToday;
  return `${accessBannerHtml(ctx)}${fn(ctx)}`;
}
