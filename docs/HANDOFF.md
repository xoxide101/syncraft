# Syncraft — handoff and project map

Last update: December 23, 2026 (Build 163).

This page is the short way into the project. It says where the work lives, what
the app does now, how to check a change, how to ship it, and what comes next.

## Where the project lives

| What | Where |
| --- | --- |
| GitHub project folder | <https://github.com/xoxide101/syncraft> — the repo root is the app folder |
| Live site (the same files) | <https://xoxide101.github.io/syncraft/> — GitHub Pages serves `main`, repo root |
| Dayplanner review app | <https://xoxide101.github.io/syncraft/review/dayplanner/> — files in `review/dayplanner/` |
| Workspace copy | `apps/syncraft/` in the Craft workspace |
| Fonts for the Craft apps | <https://github.com/xoxide101/craft-fonts> |

GitHub Pages serves the same folder that holds the code. There is no build
output and no second copy to keep in step. A push to `main` changes the live
site. `index.html` must stay at the repo root for Pages to find it.

## State of the work (Build 163)

- `build.json`: app `syncraft`, version 1, revision 163.
- Build 163 is a documentation build. The app code is the same as Build 162.
- Tests: 253, all pass (`npm test` in this folder).
- No build step, no backend, no API keys. Static HTML, CSS and ES modules.
- The top bar shows the build number from `build.json`.

## What the app is

Syncraft takes the OneNote idea (shelves, binders, folders, pages) and gives
every page a freeform board. Shelves hold binders, binders hold folders,
folders hold pages. The Inbox holds ideas that have no page yet. Every page is
a board of cards, strings, ink and loose items.

Main parts:

1. **Whiteboard view** — cards (note, list, document, group, table, chart and
   more), strings between cards with flow numbers (`1`, `1a`, `1b`, `↺` for a
   loop), 16 colours plus a custom colour, 8 resize handles, fit and zoom, ink.
2. **Notebook view** — the same page as a OneNote-style sheet. One block per
   card, edit in place. A document tree shows shelves › binders › sections ›
   pages. Edits save into the same cards the whiteboard shows.
3. **Library** — shelves, binders, folders and pages; the Workbench, Loose,
   Groups, Boards, Folders, Binders, Shelves and Resting lists; the section
   switch in the top bar corner.
4. **Views** — Board, List, Explorer, Sheet (sortable), Pie, Tree and Calendar.
   The view and the sort come back after a reload.
5. **Windows and pages** — page window (full or docked), a Word-like page with
   movable components (Equation, Diagram, Table, Formula table, Position box);
   a rich text editor on cards; interfaces (Classic board, Windows Mobile).
6. **Files** — import Word, Excel, PowerPoint, OpenDocument, PDF, EPUB, comic
   books, a Trillium HTML zip, pictures and more (73 file types through
   `js/vendor/craftworks-import.js`); export and import boards; print and PDF.
7. **Gather research** — pull real records from 18 open sources into cards.
   See the section below.
8. **Doors for other tools** — `window.__SYNCRAFT__.getState()`,
   `dispatch(action)`, `index.html?export=state`, **Copy agent snapshot**, and
   the optional server copy (`syncraft.sync`).

The full feature list in plain words is in [README.md](../README.md). The
product model and open questions are in [SPEC.md](SPEC.md).

### Gather research (Builds 158–162)

- Opens from **Insert → Research…**, the **Research** button in the View panel,
  or **⋯ → Gather research…**.
- **18 sources**, all read from the browser with no key: OpenAlex, arXiv
  (through OpenAlex), Crossref, Semantic Scholar, Europe PMC (PubMed, PMC,
  bioRxiv, medRxiv, PLOS, eLife), ClinicalTrials.gov, DOAJ, Zenodo, DataCite,
  HAL, INSPIRE-HEP, Hugging Face Papers, Internet Archive, ERIC, USGS
  Publications (through OpenAlex), PubMed, Harvard Dataverse and NASA Images.
  **All sources** searches every source at once and joins the answers.
- Sources that need a key, a token or a server read stay out of the list: CORE,
  BASE, Google Scholar, DBLP, OpenReview, NASA NTRS, OSTI, CERN CDS, OpenAIRE,
  Dryad, GBIF, OSF, Open Library and ADS.
- **Subject areas**: All subjects, Computing & AI, Physics, Medicine & biology,
  Earth & environment, Education & social, Data & software, History & books.
- **Content** row (6 boxes): Abstract, Authors, Subjects, Keywords, Details,
  Links. The choice changes the result list, the **Details** view, the saved
  card text and every export.
- **Depth → Results**: Quick (10 results, 3 from each source, cap 30), Standard
  (25 / 5 / 60, the default), Deep (50 / 8 / 90).
- **Depth → Import**: Summary (no abstract), Standard (abstract up to 2,400
  characters), Deep (up to 4,000), Custom (**Text limit** 0 to 20,000).
- **Load more**: results show 10 at a time. The button shows the next 10. The
  status line says how many are shown and how many are still to come.
- **Recent** keeps the last 6 searches. **Saved** keeps up to 12 searches:
  press **Save this search**, press a chip to run it again, press **×** to
  remove it.
- **Subject search**: **Find subjects** for the picked source. OpenAlex topics,
  MeSH names for Europe PMC and PubMed, each source's own subject field, or the
  subjects found in its works.
- **Filters**: Open access only, With PDF link, Year from.
- **Save as card** makes a new card or merges into the card picked in **Into**.
  Tick **Pick** on results, then press **Save picked** or **Merge picked** (up
  to 40 records in one card, within `NOTE_TEXT_MAX`).
- **A research card keeps its search** (`note.research.search`, kept by
  `cleanResearch` in `js/model.js`). Right-click the card and pick **Gather more
  from this search…** to open the window with that search and run it again.
- **Exports**: BibTeX, RIS, JSON, Markdown and CSV — the results on screen, or
  the records kept on a research card.
- Settings persist in localStorage `syncraft.research.v1`.
- Code: `js/research.js` holds the source adapters and pure helpers (search,
  subject lookup, filters, record sections, exports). The research window, state
  and card menu live in `js/app.js`. Tests are in `test/research.test.js`, with
  saved source answers in `testdata/research/`.

## Files

    index.html              app shell and dialogs; holds the ?v= marks
    app.css                 one stylesheet
    build.json, VERSION     the build number and one note per build
    check-vendor.mjs        checks the syncraft. prefix change on vendor files
    js/app.js               the app: library, board, notes, filing, save, undo,
                            research window, menus and dialogs
    js/research.js          research sources, search, subjects, filters,
                            record sections and exports
    js/model.js             the saved document, checked on load
    js/cards.js             the text and the parts of every card
    js/notebook.js          Notebook view helpers: blocks, reading order, lines
    js/strings.js           where a string meets a card, and its flow number
    js/ink.js               the ink of a board
    js/library.js           the ladder from one idea up to the whole library
    js/boards.js            the board tree and its helpers
    js/space.js             3D look at one board
    js/ai.js                the AI panel (a model on this computer, when running)
    js/showcase.js          the showcase board
    js/core/                storage, sql-store, sync, figures, diagrams, math,
                            book-map, pdf-book
    js/vendor/              third-party scripts (sql.js, PDF.js, Craft editor,
                            colour tool, clip-art picker, craftworks-import);
                            run node check-vendor.mjs after updating one
    test/                   node --test suites: model, library, notebook,
                            figures, book-map, research (253 tests)
    testdata/               saved source answers for the research tests
    docs/                   SPEC.md, HANDOFF.md (this file), API-MAP.md,
                            BOARD-MAP.md, SESSION-MAP.md
    img/                    pictures used by the README
    review/                 Dayplanner review app and Standalone Planner

## Storage

- SQLite runs in the page (`js/vendor/sql-wasm.js`, sql.js, MIT). The database
  file sits in IndexedDB `syncraft-sql`, row `work.db` (`js/core/sql-store.js`).
  Tables: `binders`, `notebooks`, `sections`, `pages`, `inbox`, `meta`.
- `persist()` hands the document to `saveStore()`, which waits 500 ms, writes,
  and puts the file down 2 seconds after that.
- localStorage keeps the small marks: `syncraft.ui.v1`,
  `syncraft.link-rules.v1`, `syncraft.input-plugins.v1`,
  `syncraft.research.v1`. An older copy in `syncraft.v1` is moved in once at
  the first start, checked, and then cleared.
- The optional server copy is off until this browser holds `syncraft.sync`
  (`{ url, token, boardId }`). It reads `GET /boards/{id}` and sends
  `PUT /boards/{id}` with `If-Match: <revision>`. No server ships with the app.
- Every key starts with `syncraft.`, so apps on the same web address do not
  mix. `node check-vendor.mjs` guards the two shared scripts that need the
  prefix.

## Run and check

    cd apps/syncraft
    python3 -m http.server 8000      # then open http://localhost:8000/
    node --check js/app.js && node --check js/research.js && node --check js/model.js
    node check-vendor.mjs
    npm test                         # node --test: 253 tests

## How to ship a build

The live repo root is the app folder.

1. Make the change in this folder. If a script or stylesheet changed, bump its
   `?v=` mark in `index.html` (and the import line in `js/app.js` for
   `research.js`).
2. Bump `"revision"` in `build.json`, add a line at the top of `VERSION`, and
   update `README.md` and `docs/SPEC.md` where the change is described.
3. Run the checks above and `npm test`.
4. Copy the changed files into a clone of `xoxide101/syncraft`, commit with a
   message `Build N: …`, and push to `main`.
5. Poll `https://xoxide101.github.io/syncraft/build.json` until it shows
   `"revision": N`. GitHub Pages takes a few seconds to a minute.
6. In the Craft workspace, `bash scripts/package.sh` makes the zip, and
   `bash scripts/ship.sh "Build N: …"` runs checks, packaging, the workspace
   push, the `syncraft` subtree push and the live check.

## Build history (recent)

| Build | Commit | What changed |
| --- | --- | --- |
| 158 | `2ddb20a`, `4aa7572` | Gather research: pull 18 open sources into cards; clean HTML entities in titles and words |
| 159 | `7712470` | Subject search, filters, more sources, export formats |
| 160 | `6955014` | Content choices, depth limits, recent searches, remembered settings in Gather research |
| 161 | `77cd741` | Re-run the search at the new depth when Results changes; try again after a failed search |
| 162 | `d9dab07` | Load more, Pick records with Save/Merge picked, a card keeps its search (Gather more from this search…), Saved searches |
| 163 | this docs build | Project handoff and docs index, API map updated |

## Docs index

- [README.md](../README.md) — how to use the app, in plain words.
- [SPEC.md](SPEC.md) — the product model, forms, data and open questions.
- [HANDOFF.md](HANDOFF.md) — this file.
- [API-MAP.md](API-MAP.md) — how another tool reads and changes the work.
- [BOARD-MAP.md](BOARD-MAP.md) — cards, strings, numbers and views.
- [SESSION-MAP.md](SESSION-MAP.md) — record of the Build 70/71 review fixes.

## Open items (Syncraft)

From `STATE.md` in the Craft workspace:

1. A very long note as one card with pages, not 19 cards.
2. A page that frees its room: a click on a row of **Room in this browser**
   opens that page, so a big page is easy to delete.
3. Write one page to disk, not the whole file (SQLite with OPFS).
4. A small SQL window for advanced use.
5. Order a group by title or date.
6. A CraftWorks editor on a card, with one undo step for each save.
7. `testdata/seed-docs.js` and `seed-code.js` still write `syncraft.v1` in
   localStorage; point them at the SQL store.
8. Add `launcher.json` so Syncraft appears in the Craft Hub.
9. Optional AccountCraft sign-in and a sync endpoint, so shelves and binders
   follow a person from one device to another.

## Next project: FontCraft

- Stated December 23, 2026: the next project is **FontCraft**.
- Not started. No code, repo or build yet.
- Direction from the Craft Suite gist: an offline font studio in the browser
  (make `.ttf` / `.woff2` fonts), in the shared Craft look. Fonts used by the
  Craft apps are kept in `xoxide101/craft-fonts`.
- Planned home, by the Syncraft pattern: repo `xoxide101/fontcraft`, live site
  <https://xoxide101.github.io/fontcraft/>, plain static files, docs in
  `docs/`, tests with `node --test`.

## First steps for a new session

1. Read this page, then `README.md` and `docs/SPEC.md` as needed.
2. Run `npm test` in `apps/syncraft` to see the starting state.
3. Keep the repo root as the live site: `index.html` stays at the root.
4. Keep `build.json`, `VERSION` and the `?v=` marks in step.
