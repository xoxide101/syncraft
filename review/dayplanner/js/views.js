// View index for the Student planner mockup. app.js calls renderView(ctx) and
// receives the HTML for the active section.

export {
  VIEW_META, NAV_GROUPS, NAV_ALL, normalizeNavGroup, navGroupOf, sidebarHtml, topbarHtml, captureDialogHtml, quickCaptureDialogHtml, historyDialogHtml,
  searchDialogHtml, searchResultsHtml, searchEverything, subjectOf, themeDialogHtml, itemDialogHtml,
} from './views-core.js?v=20261217x';

export { viewToday, viewLibrary, viewDaily, viewWeekly, viewCalendar, viewTasks, formatClock } from './views-plan.js?v=20261217x';
export { viewTimer, viewProgress, viewFlashcards, dayLabel } from './views-study.js?v=20261217x';
export { viewNotes, viewGrades, viewVideos, notesListHtml, noteEditorHtml, filteredNotes, videoGridHtml } from './views-know.js?v=20261217x';
export { viewAi, viewRooms, aiMessagesHtml } from './views-connect.js?v=20261217x';
export { viewProductivity, viewHealth, viewCovers } from './views-more.js?v=20261217x';
export { viewWorkday, viewMatrix, viewSlots, viewMeetings, viewProjects, viewBreakdown, viewDeadlines, viewWeeklyReview } from './views-workday.js?v=20261217x';
export { viewIndex, viewMonthPlanner, viewBudget, viewMonthReview, viewQuarterly, viewYear, viewNoteTemplates, viewCustomPages } from './views-pages.js?v=20261217x';
export { viewHealthTrackers } from './views-health-trackers.js?v=20261217x';
export { viewYearlyGoals, viewYearlyReview, viewLetter, viewReadingList, viewBucketList, viewBirthdays, viewSelfcare, viewCleaning, viewGrocery, viewBills } from './views-lifestyle.js?v=20261217x';
export { viewTrack } from './views-track.js?v=20261217x';
export { viewLife, viewBackup } from './views-life.js?v=20261217x';
export { viewHabits } from './views-habits.js?v=20261217x';
export { objectDialogHtml } from './views-object.js?v=20261217x';

import { viewToday, viewLibrary, viewDaily, viewWeekly, viewCalendar, viewTasks } from './views-plan.js?v=20261217x';
import { viewTrack } from './views-track.js?v=20261217x';
import { viewLife, viewBackup } from './views-life.js?v=20261217x';
import { viewHabits } from './views-habits.js?v=20261217x';
import { viewTimer, viewProgress, viewFlashcards } from './views-study.js?v=20261217x';
import { viewNotes, viewGrades, viewVideos } from './views-know.js?v=20261217x';
import { viewAi, viewRooms } from './views-connect.js?v=20261217x';
import { viewProductivity, viewHealth, viewCovers } from './views-more.js?v=20261217x';
import { viewWorkday, viewMatrix, viewSlots, viewMeetings, viewProjects, viewBreakdown, viewDeadlines, viewWeeklyReview } from './views-workday.js?v=20261217x';
import { viewIndex, viewMonthPlanner, viewBudget, viewMonthReview, viewQuarterly, viewYear, viewNoteTemplates, viewCustomPages } from './views-pages.js?v=20261217x';
import { viewHealthTrackers } from './views-health-trackers.js?v=20261217x';
import { viewYearlyGoals, viewYearlyReview, viewLetter, viewReadingList, viewBucketList, viewBirthdays, viewSelfcare, viewCleaning, viewGrocery, viewBills } from './views-lifestyle.js?v=20261217x';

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
  const fn = VIEWS[ctx.ui.view] || viewToday;
  return fn(ctx);
}
