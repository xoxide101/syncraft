// Planner templates gallery: ready-made dashboard layouts people can apply.
// They reuse the default layout and the saved layout profiles.

import { defaultDashLayout } from './dashboard.js?v=20261217zb';
import { defaultProfiles } from './profiles.js?v=20261217zb';

export const PLANNER_TEMPLATE_IDS = ['starter', 'launch', 'study', 'work', 'evening'];

export function defaultPlannerTemplates() {
  const profiles = defaultProfiles();
  return [
    {
      id: 'starter',
      title: 'Student starter',
      desc: 'Three screens: your day tools, your library and calendar, and the 14 launch tiles for every page.',
      layout: defaultDashLayout(),
    },
    {
      id: 'launch',
      title: 'Launch pad',
      desc: 'One screen with all 14 launch tiles. Best when you want every page in one place.',
      layout: profiles.launch,
    },
    {
      id: 'study',
      title: 'Study day',
      desc: 'One screen for classes: clock, timer, plan, flashcards, calendar, thoughts and to-dos.',
      layout: profiles.study,
    },
    {
      id: 'work',
      title: 'Work day',
      desc: 'One screen for work: clock, timer, plan, due tasks, thoughts and mini calendar.',
      layout: profiles.work,
    },
    {
      id: 'evening',
      title: 'Evening wind-down',
      desc: 'One screen for the evening: clock, weather, due tasks, thoughts, loose notes, checklists and needed list.',
      layout: profiles.evening,
    },
  ];
}

export function plannerTemplate(id) {
  return defaultPlannerTemplates().find((t) => t.id === id) || null;
}
