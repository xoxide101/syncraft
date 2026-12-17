# Dayplanner — at a glance day planner mockup

A mockup of an at-a-glance day planner for everyone. It is not just for students.
It is for anyone who has thoughts to organize and things to track day to day.
The day planner is the minimum: a familiar place for notes, to-dos and
information, so thoughts do not stay lost in your head. Catch a thought during
the day with where, how and why. Turn it into a task or join it to a larger
note. The planner keeps it on the calendar, in the history, in the goals and in
the charts.

This folder is a mockup under `mockups/`, not an app under `apps/`. The ship
script does not package it. Open it with a local static server from this folder,
so `/` is the mockup itself:

```
cd mockups/student-planner
python3 -m http.server 3000 --bind 0.0.0.0
# then open http://localhost:3000/
```

There is no build step, no login and no server call. All data stays in
`localStorage` under `studyplanner.mock.v1`.

Live review copy (inside the Syncraft GitHub Pages site, normal HTTPS):
https://xoxide101.github.io/syncraft/review/dayplanner/

The deployed copy lives at `apps/syncraft/review/dayplanner/`. Copy changes
there again when this mockup changes.

## What the mockup covers

| Section | What you can do |
| --- | --- |
| Dashboard | A customizable dashboard of 1, 2 or 3 screens with a fluid Android/iPhone-style pager. Swipe left or right with a finger, mouse drag or horizontal trackpad gesture; the track follows the gesture, resists at the ends and settles by distance or flick speed. Tap the page dots or the prev and next buttons above the stat tiles to jump to a screen. Those buttons work with fingers and mouse. A new screen starts at the top of the page. The Left and Right arrow keys also page on web when you are not typing. The greeting and a small 3-column info area sit in the static header. The info area shows Today, Study and Library facts in three columns with no table lines. The greeting does not repeat the Dashboard name and date because the topbar already shows them. The Dashboard | Boards shortcut toggle sits in the header controls to the left of the screen < > arrows, next to Edit tiles and Edit layout. On the Dashboard, the **Review due** button, the cover picker and **Full history** sit in the topbar next to Search on web, and in the sticky header on tablet and phone. The dashboard page scrolls in the main area at every width, and the pager height follows the active screen. **Edit layout** changes the screen count, adds removed widgets back, and turns on direct tile placement: drag any tile or its grip to a new place, or drop it on a screen dot to move it to that screen. On desktop, each tile keeps its column when you drop it, so other columns stay in place. Drag a tile’s bottom-right corner to resize its width in 24-column steps (3 to 24 columns on web) and its height in 24px steps. Compact tiles can shrink to 3 of 24 columns (one eighth width), so up to eight narrow tiles can sit across one row. Time & date, Focus timer, Subject pulse, To-dos, Checklists, Loose notes and Add a thought stop at 3 columns; Thought inbox and Mini calendar stop at 5; Today’s plan, Due next and Weather stop at 6; the library, month calendar and email tiles stop at 8. Older saved 12-column layouts scale up to 24 columns automatically. A **snug** tile fits its content and scrolls inside. Every tile has a tiny gear in its header that opens its own compact setup panel for clock style, weather range and place, email count, mini calendar view, tile size reset or removal, plus a **Zoom** button. Double-click a tile or double-tap it on a touch screen to open it in a large in-screen zoom dialog; tap outside the dialog or press Esc to go back. Tiles 6 of 24 columns wide or narrower also open zoom with a single tap on any area that is not a button or field. The zoom dialog keeps the tile interactive, so timers, checkboxes and quick-add forms still work. **Calculator** is a mini Google-style calculator tile with a display, expression line and a small working keypad (AC, sign, percent, divide, multiply, subtract, add, decimal, backspace and equals). Tap its display or the expand icon to open the large calculator keypad. Both share the current result, the large keypad also takes keyboard input, and the tile keeps the result. On a very small tile the working keypad hides and the tile shows a tiny calculator picture; tap it to open the large calculator. Screen count, widget order, tile sizes, clock settings and weather place are saved in `localStorage` between browser visits. Backup export includes these layout settings and import restores them. Sixteen compact stat tiles sit in one horizontal strip and are split into two sides: **Dashboard** shortcuts and **Boards** shortcuts. A small **Dashboard | Boards** toggle in the header, to the left of the screen **< >** arrows, switches which side shows. The Dashboard side covers focus, tasks, streak, thoughts, Syncraft cards, open to-dos, due flashcards and the next deadline. The Boards side covers the Syncraft ladder: Workbench, Boards, Loose, Groups, Folders, Binders, Shelves and Resting. Each tile shows a large main value on the left and two stacked secondary lines on the right, such as **55m** beside **46%** and **of 120**. Use the Office-style **<** and **>** buttons at the right end of the tile line, drag the tiles with a mouse, or swipe on a touch screen to move the strip. The arrows show only when the tiles overflow. Each stat tile is clickable and follows its connection to a page, a dashboard spot or a Syncraft ladder step. A spot connection switches to the right screen, scrolls to the widget and flashes it. A Syncraft library or ladder connection opens a focused Syncraft library page with only the cards and library section, without the dashboard calendar. A ladder connection also picks that ladder step. Use **Back to Dashboard** or the topbar **Dashboard** button to return. **Edit tiles** opens the Tile connections dialog to rename a tile, change its connection, add a custom shortcut tile, remove tiles or restore the defaults. Tiles and connections are saved in `localStorage`. The default first screen gives Thought inbox, Mini calendar, Focus timer and Add a thought a quarter width, Due next and Today's plan a half width, and adds three note sections: **To-dos** (to-dos and checklist items from every library card, each with a check button and a quick-add field; checked items stay in place with a filled check and a strike-through so a second click reopens them), **Loose notes & scraps** (loose cards that are not checklists or resting, plus Inbox scraps, each opening the shared card sheet, with a quick-add field) and **Checklists** (loose list cards with a progress bar, every item shown and a quick-add field; checked items keep a filled check and a strike-through so you can click again to reopen them). Each section scrolls inside its tile. **Emails** reads the Emailcraft mailbox data in `state.emailcraft` and lists the newest emails first, with sender, subject, preview, time and an unread dot. The tile’s gear panel chooses 5, 10, 15, 20 or 30 emails (default 10), and the choice saves with the layout. **Time & date** shows a live clock and date in four styles: **iOS** (centred lock-screen date over a thin large time), **Android** (bold left-aligned time with a date pill and rounded tonal card), **Minimal** (mono uppercase date and time with an accent edge) and **Analog** (SVG clock face with hour, minute and optional second hands beside the digital time). The tile’s gear panel chooses the style, 12 or 24 hour time, date format (long date, short date, DD/MM/YYYY or MM/DD/YYYY) and optional seconds. The clock updates every second and the choices save with the layout. **Weather** loads live weather from Open-Meteo (no key, browser friendly) and stores it in `state.weather` in the PluginsCraft `weather.state` shape (place, 14 live days, current conditions, alerts, sources). When the connection or request fails, it keeps the last saved data or the built-in demo data and shows a **Demo** badge. The tile is compact and Android-style: a place line with a **Live** badge, a single-line alert banner when needed, a large current temperature with icon, condition, high/low and small condition chips, and a short day strip under it (two days for Today + tomorrow, or a scrollable strip for longer ranges). The tile’s gear panel chooses Today, Today + tomorrow, 5 day, 7 day or 14 day (default Today + tomorrow), switches the temperature unit between °F and °C (default °F), searches for a new place by city name, uses the device location, or refreshes. Hover over a day in the strip to see its condition, high and low, wind, rain chance and any weather flag. The summary shows the current temperature and today’s high and low; the choice saves with the layout. Quick-add saves a new Inbox card in Syncraft. Open to-dos and checklist items show a due chip when they have a due date, with an overdue or today style. In the card sheet, checklist items and card to-dos edit as one item per line: a line that starts with `[x] ` is done, and a line that ends with `@YYYY-MM-DD` has a due date. The card sheet also has **Convert to checklist** for a note card and **Promote this scrap** for an Inbox card, with a board picker grouped by folder. Each Loose notes row has a small **Checklist** button. **Alt+Q** opens Quick capture from any page to save a scrap or a to-do, with an optional due date, to the Syncraft Inbox. Widgets include a unified Syncraft library block with clickable ladder tiles for Workbench, Boards, Loose, Groups, Folders, Binders, Shelves and Resting (each shows its count and rung, and each opens that step's list), shelf and binder tree, cards and filters for All, To-do, Resting and Inbox, thought inbox, today's plan, due next, focus timer, due flashcards, today's history, subject pulse, add-a-thought tiles and two calendars: a small **Mini calendar** you can place anywhere or remove, and a larger **Month calendar** with month flip and a selected-day list. **Today's plan** lists today's calendar events and the tasks due or spanning today, each with its calendar class chip, and has a Calendar link. In a narrow plan tile (320 px wide or less), task rows keep the subject, due and priority, show the category as a colour dot, and hide the type label and delete button; open the tile in zoom to delete. Both dashboard calendars show unified calendar items as category-coloured pills and dots, multi-day items as span bars, plus thoughts. The selected-day list shows calendar items and thoughts. Click a thought in either calendar to see its created and modified times, checklist and linked note or task. Thought inbox adds a thought from one field and keeps ideas with text, subject, when, where, how, why and next step, plus per-thought checklists, carry-to-tomorrow and bring-back actions, join, unjoin or move-to-another-note actions, and created/modified timestamps. Compact dashboard tiles hide the where/how/why facts; open the tile in zoom or edit the thought to see them. A thought can be edited, turned into a task (the first open checklist item becomes the task title when no next step is set) or placed on a shared room whiteboard as a sticky note. A thought placed on a whiteboard shows its room, and **Open whiteboard** jumps to it. |
| Daily page | A mini month calendar with Wk quick links and month tabs, hourly lines from 06:00 to 23:00 with task rows coloured by category, top 3 priorities, reminder, affirmation, for tomorrow, notes and a form to add a task to the day. Tap a task title to edit it in the shared item sheet. |
| Weekly page | Monday–Sunday task lists with inline add forms, five priorities, reminder, next week and a notes grid. |
| Calendar | Month, week and day views. Tasks, events and loose Syncraft cards share one calendar with six colour classes: Work / appointment, Lecture / meeting, Test, Quiz, Deadline and Loose item. Multi-day tasks and events show as true spans across days in month and week views. Week and day views use hour columns: timed items sit at their real time, and overlapping items split into side-by-side lanes with a red outline and a conflict note. The day card lists events, loose items created that day and tasks that touch the day, with the same category colours as the calendar blocks. Tap any task, event or loose item in the Calendar, Mini calendar, Dashboard or Daily page to open one shared detail sheet. Edit its title, date, time, category, priority and done state in place. The add form takes a date, an optional end date for spans and a calendar class. In week and day views, tap an empty hour to add an item. Drag a timed block to move it, or drag its bottom edge to resize it. Times snap to 15 minutes. When a move creates an overlap, a clear warning banner and toast show the clash and the blocks stay red. The side column has Deadlines and an open Loose items list sorted by latest update, with a quick add-to-do field on each card. Deadlines list and a reminders toggle. |
| Tasks | Add, complete, reopen and delete tasks. Filter by open, today, overdue, upcoming, done or all, and by subject. |
| Task tracker | Three tabs: Overview (today's priorities, what's coming up, progress ring, status donut, decision matrix and mini calendar), Kanban board (drag and drop across Backlog, To do, In progress, Review and Done, plus arrow buttons and add-card forms) and Timeline (Gantt chart of project phases with progress arrows, late badges and an add-phase form). |
| Focus timer | Focus, short break and long break modes. Editable lengths. Skip, pause and reset. Finished focus sessions log to the subject, history and progress. |
| Progress | Seven-day bar chart, subject totals, donut of task completion, five-week streak heatmap, goals with add and delete. |
| Flashcards | Decks with tags. SM-2 review with Again, Hard, Good and Easy. Keyboard keys 1–4 and Space. Add cards. Export and import a deck as JSON. |
| Notes | Rich text editor with a small toolbar, subject and tags, search, tag filter and auto-save. Shows the staged thoughts joined to each note with their time, where, how and why. Editing a joined thought updates its block in the note. Deleting a note moves its thoughts back to Waiting. "Send to Syncraft" copies the note text to the clipboard. |
| Grade calculator | Modules with weighted assessments (assignment, quiz, test, exam, project). Enter marks out of 100. A what-if slider projects the remaining work. |
| Video learning | Saved videos by playlist, watched state, bookmark timestamps and notes. YouTube search links and a "Save video" form. |
| AI helper | A chat panel with suggested prompts and saved history. Answers come from local rules over the planner data. |
| Shared rooms | Public and private rooms. Local chat, draggable sticky-note whiteboard with a bottom to-do zone (double-click to remove; thoughts added from the dashboard appear here as sticky notes), shared docs you can edit, shared calendar events and a create-room form. To-do scraps have a checkbox and link to a task: ticking the scrap completes the task, and ticking the task in the dashboard completes the scrap. Add a to-do scrap form creates a task due today plus its linked scrap. A pin form adds any open dashboard task, calendar event or loose item to the board: tasks become linked to-do scraps, events and loose items become linked notes. Seeds include two to-do scraps in the BIOL 201 room. |
| Productivity | Top priorities, today's to-do list, morning/afternoon/evening routines with add and delete, motivation and note fields, and a goal tracker summary. |
| Health & fitness | Daily mood, energy, water and sleep check-in, weekly body measurements table, weekly workout plan and habit tracker grid. More trackers: fitness journey reflections, vitamins and supplements, intermittent fasting window and days, period tracker with a simple prediction, and a running log. |
| Life planner | Six tabs: Goals (life areas, start and target dates, priority, motivation, milestones with due dates, action steps with To do / Doing / Done status, habit support, obstacles and notes, plus goal templates), Vision board (filter by life area, add image uploads, affirmations, notes, target year and priority), Journal (entries, moods and a daily quote), Travel (trip cards with dates and status), Learning (skill checklists) and Finances (monthly income, expenses and category bars). |
| Habit tracker | Monthly grid for every habit with month navigation, streaks, weekly and monthly consistency, perfect-day count and peak streak. Add or delete habits. Habits and ticks are shared with Health & fitness. |
| Calendar events | Calendar shows events, tasks and loose cards together. Add an event or task with date, optional end date for multi-day spans, calendar class, start and end time, subject, priority, location, reminder and notes. Set an event end date later than its date for a span; a task uses date as its start and end date as its due day. Optionally add the title to the weekly plan notes. |
| Settings & backup | Edit the display name, see what data is saved, export the whole planner as a JSON backup, import a backup file, and reset demo data. |
| Covers | Ten patterned planner covers drawn with pure CSS. Pick a cover and see it on your day planner. |

Dashboard extras:

- **Needed list** tile: reusable categories such as Groceries, Toiletries, Paper goods, Computers and School & gym. Add or remove categories, add items, tick items off, clear done items and expand or collapse each category. **Print** opens a clean printable sheet; **Share** uses the phone share sheet or copies the list as text. Saved in `studyplanner.mock.v1` under `needed`. Global search finds needed items and opens their category on the dashboard.
- **Quick command bar** under the stat tiles: `!` or `task:` adds a task for today, `#` or `note:` saves a note, `?` or `search:` opens search with the text, and plain text adds a thought.
- **Smart tidy** in Edit layout sorts the active screen by priority, fills gaps and saves a per-screen snapshot. **Restore tidy** puts that screen back.
- **Layout profiles** in Edit layout: load Work, Study or Evening, or save the current layout into a profile. Saved in `studyplanner.mock.profiles.v1`.
- **Expand in place**: double-click a tile, or tap a compact tile on touch, to grow it across the full grid; click the round close button or double-click again to collapse it.

Web, tablet and phone layout:

- The web dashboard uses all available width in a 24-column masonry grid from 900 pixels and wider, with the sidebar on wide screens. Tiles at 3 to 4 of 24 columns switch to a tighter narrow layout with shorter headers, stacked buttons and compact text. Each tile snaps to its actual content height, packs into open space without large blank areas and keeps scrollable sections inside itself with thin scrollbars. The dashboard page scrolls normally in the main area at every width, so the mouse wheel, trackpad, scrollbar and keyboard scroll the page in the usual way. Over a tile list, the wheel scrolls that list first. Scrollable tiles also scroll slowly on their own to show all their content. Auto-scroll runs on its own and pauses only while you type, click, scroll by hand or touch a tile, then resumes after a short idle pause and loops back to the top. Auto-scroll stops when the user asks for reduced motion. Quarter-width tiles use a compact layout. The top header and stat row stay tight. Users can resize any tile from its bottom-right corner in **Edit layout**. The header above the tiles sticks to the top while the tiles scroll on web, tablet and phone: it holds the greeting and 3-column info area, page dots, prev and next buttons, **Edit tiles** and **Edit layout**. The stat tiles stay in one horizontal strip at every width, with Office-style **<** and **>** buttons on the tiles line when the strip overflows, plus mouse drag and touch swipe. The topbar stays fixed on every view. A fixed hamburger button sits in the top-left corner at every width and stays in the same spot when the sidebar opens or closes. On web it collapses and restores the sidebar in place and remembers that choice in `localStorage`. On tablet and phone it opens and closes the sidebar drawer. Escape also closes the drawer. **Dashboard** is the home entry in the sidebar, and other pages show a **Dashboard** button in the topbar. Swipe also works on every device. The pager height follows the active screen, including when a thought detail opens.
- Tablets and unfolded foldables (761 to 1040 pixels wide) use a slide-out menu. From 761 to 899 pixels wide the tiles pack into two columns: tiles up to half width become half width, wider tiles become full width, and the Syncraft ladder wraps to four columns so labels stay readable. From 900 to 1040 pixels wide the 24-column tile grid applies, and tiles can still shrink to 3 columns. Phones (760 pixels and narrower) show tiles in one column; the bottom-right corner changes tile height only while dragging on a phone.
- While **Edit layout** is open, tiles stay in the packed masonry layout and gain a drag grip, a size badge showing width out of 24 columns, a remove button and a bottom-right resize corner. Click and hold a tile, or drag its grip, to place it; drag it over a screen dot to move it to that screen. Closing the editor hides the handles and keeps the packed layout. **Tidy screen** stretches tiles on the current screen into empty space below or to the right. Older saved layouts auto-tidy screens with large empty areas once on load. Height steps are 12 px, and **Fit height** in a tile gear panel returns that tile to its content height. **Stacks** in Edit layout combines Clock + Timer or Plan + Due into one tile with tabs. **Focus** in the dashboard header switches to a one-screen layout with the five priority tiles and switches back when clicked again.
- Phones use one column with larger touch targets and readable text. Every phone view has a fixed **Add a thought** button at the bottom. On narrow phones the month calendar shows one dot per thought and the selected-day list below it opens the thought details.
- The dashboard layout follows the screen size, so folding or unfolding a phone reflows the same widgets.

On small tiles, text that would become unreadable turns into icons with hover tooltips: **Add a thought** shows four icon buttons, header links become round icons, quick-add uses the plus icon, **Focus timer** uses round play and reset buttons, and **Calculator** shows a tiny calculator picture on the smallest tile until it is wider. **Time & date** and **Focus timer** drop their title row and put the setup gear in the corner; the clock time is larger and the date wraps to fit. **Weather** uses a condensed Android-style panel, and **Calculator** is a mini calculator until you open the large one.

Every dashboard card is built from a named template in `js/tile-templates.js`. A template holds default variables such as `title`, `icon`, `meta`, `links`, `body`, `head`, `tools`, `cardClass` and `attrs`. Change a default in `TILE_TEMPLATES` to update that tile everywhere, or pass the same variable to `tileCard('plan', { title: '…', links: [...], body: '…' })` to change one use. `tileDensity(columns)` sets `data-density` on each tile as `micro` (up to 4/24), `compact` (up to 6/24), `regular` (up to 12/24) or `wide`. Tile bodies stay in `js/views-plan.js` and are passed into the template as the `body` variable.

Custom templates and per-tile template choices save in `localStorage` under `studyplanner.mock.tiles.v1`. Open **Edit layout → Tile templates**, or the **Templates** button in any tile gear panel, to create, edit, copy, reset or delete templates. Each tile gear panel has a **Template** picker that calls any built-in or custom template for that tile. A custom template can change the title, icon, header row, gear position, classes, meta, attributes and optional body HTML; tile content stays with the widget when the body is empty. `tileCard('plan', { template: 'my-template', body: '…' })` calls a template directly in code. Backup export and import include the saved templates and assignments.

Global pieces:

- **Mini calendar** on the Dashboard has Month, Week and Day modes. Week and Day use the same hour-column timeline as the Calendar, with side-by-side lanes and a red outline when items overlap. Week and Day step by week or day with the arrows; Today returns to the current date. Month keeps the thought pills and the selected-day list.
- **Today's plan count** uses every task that is due today or spans today, so the Dashboard info line, the Tasks stat tile and the Plan list show the same done and total numbers.
- **Themes** in the topbar (palette button) offers six saved palettes: Light, Dark, Grey Slate, Night Slate, Blue Sapphire and Ruby Red Dark. The choice is stored in `localStorage` under `studyplanner.mock.theme.v1` and applies to every view, dialog and panel. Calendar category tints, day-card rows and Daily page tasks use each palette's own colours, so text stays readable on dark themes and on phone and foldable screens.
- **Add a thought** in the topbar opens a dialog with five entry points: task, note,
  flashcard, focus log and whiteboard. Only the main field shows first; subject, priority, due date, type, class, tags and extra notes sit under **More options**. The whiteboard entry adds the thought to Thought inbox and places it as a sticky note on a chosen Shared rooms whiteboard. Each save adds a line to the history with a date and time.
- **Quick capture** from any page with `Alt + Q` opens a small dialog with one text field. Type the text and press Enter or **Save**. Scrap is the default type; change it to To-do if you want an optional due date. The card saves to the Syncraft Inbox and shows in Loose notes & scraps (or To-dos). Escape closes the dialog.
- **Search** in the topbar (or `Ctrl/Cmd + K`) searches sections, tasks, notes,
  cards, videos, rooms and grade modules, and jumps to the result.
- **Full history** groups every thought, addition, completed task, note, card review,
  focus session and mark edit by month and day. On the Dashboard it sits in the
  topbar on web (or the sticky header on tablet and phone) next to Search.
- **Content detail sheet** opens from active points on tasks, events, loose cards, thoughts, checklists, goals, notes, modules, assessments, videos, bookmarks, flashcards, decks, subjects, projects, phases, life items, habits, health items, productive to-dos, routines, shared-room content and Syncraft library shelves, binders, folders, boards and cards. Every sheet shows the item's main storage place and record path, edits the real saved object, and has an **Open in ...** button that jumps back to the owning view and highlights the item. The note detail editor keeps rich note formatting. Existing task, event and loose-item sheets also show their storage reference.
- **Reset demo data** in the sidebar restores the sample state.

## Mock and real build

| Area | In this mockup | In a real build |
| --- | --- | --- |
| Storage | `localStorage` in one browser | An account and synced storage |
| AI assistant | Local rule-based replies, labelled "Demo replies" | Google Gemini with a saved API key and chat history |
| Videos | Saved cards, bookmarks and YouTube search links | Embedded YouTube player and real progress |
| Collaboration | Rooms, chat, whiteboard, docs and events on one device | Live shared rooms with real-time sync, permissions and public/private joins |
| Deadlines | A reminders toggle that marks due tasks in the calendar | Browser or push notifications |
| Syncraft library | Sample data in the Syncraft store shape (`binders`, `notebooks`, sections, pages, notes, inbox, links, deleted, activity) stored beside the planner data | Live read and write against the Syncraft store |
| Notes → Syncraft | Copy the note text to the clipboard | A direct hand-off to a Syncraft board |
| Charts | Inline SVG and CSS bars | Chart.js or another chart library if needed |

The "Fabric.js" whiteboard in the brief is replaced here by a small vanilla
drag layer. The mockup has no external dependencies.

## Files

```
index.html            page shell and dialogs
app.css               one stylesheet (theme tokens, six palettes, dashboard layout)
js/logic.js           pure helpers: dates, SM-2, grades, tasks, focus time
js/ideas.js           thought inbox helpers: normalize, link cleanup, timestamps, note blocks
js/dashboard.js       dashboard layout helpers: screens, widgets, move, Mini calendar mode, email count, clock and weather settings and local storage
js/calculator.js      Google-style calculator state: keys, arithmetic, percent, sign, repeat equals, backspace and keyboard mapping
js/tile-templates.js  named tile templates, variables, saved custom templates, per-tile assignment and tile density
js/emailcraft.js      Emailcraft mailbox data: seed messages, normalization and newest-first inbox list
js/clocktile.js       clock tile helpers: 12/24 hour time, date formats, analog hand angles and ISO week
js/weather.js         Live Open-Meteo weather fetch, geocoding, PluginsCraft-shaped data, normalization and outlook ranges
js/stat-links.js      clickable stat tiles: targets, edit/add/remove helpers and localStorage
js/theme.js           theme list, normalization, apply and localStorage persistence
js/library.js         unified Syncraft library helpers: normalize, summary, tree, card rows, ladder, to-do/loose/checklist dashboard lists, due dates, inbox quick-add, scrap promote and note-to-checklist convert
js/calendar.js        unified calendar items, colour classes, day lookup, week span bars and hour-scale timeline lanes
js/objects.js         content object registry: storage paths, owning views, editable fields and field updates
js/icons.js           inline SVG icon set
js/seed.js            sample data with dates relative to today, including Syncraft library, Emailcraft mailbox and weather outlook data
js/store.js           localStorage load, save and reset
js/views-core.js      sidebar, topbar, rows, item detail sheet, add-thought/history/search dialogs
js/views-object.js    shared content detail/editor sheet for every registered object type
js/covers.js          patterned cover list and small cover art helper
js/views-plan.js      Dashboard, Daily page, Weekly page, Calendar, Tasks
js/views-more.js      Productivity, Health & fitness, Covers
js/views-track.js     Task tracker: Overview, Kanban board, Project timeline
js/views-life.js      Life planner (Goals, Vision, Journal, Travel, Learning, Finances), Settings & backup
js/views-habits.js    Habit tracker: monthly grid, streaks and consistency
js/views-study.js     Focus timer, Progress, Flashcards (Learn group)
js/views-know.js      Notes, Grade calculator, Videos
js/views-connect.js   AI helper, Shared rooms
js/views.js           view index, dialog helpers and renderView(ctx)
js/needed.js          Needed list categories, items, text and print sheet
js/profiles.js        Work, Study and Evening layout profiles
js/actions.js         click, submit, input, change handlers and buddy replies
js/app.js             boot, render loop, dialogs, timer, routing
test/logic.test.js    pure-logic tests
```

## Tests

```
cd mockups/student-planner
npm test
npm run check
```

`npm test` runs the Node test runner on the pure logic. `npm run check` runs
`node --check` on every script.
