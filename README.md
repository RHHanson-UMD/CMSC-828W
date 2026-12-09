# CMSC 828W: Foundations of Deep Learning

Independent learning companion for CMSC 828W, built from [course-template](https://github.com/RHHanson-UMD/course-template). Not an official university website.

- **Plan:** `content/course-plan.json` lists every topic in teaching order, in seven parts. Every topic starts as an Outline and becomes a Lesson when its page is written.
- **Sources:** each topic links open sources (arXiv and other landing pages, the course lecture videos). Every source is registered in `content/open-sources.json`. The textbook is Goodfellow, Bengio and Courville, *Deep Learning*.
- **Build:** `npm run build:sequence` regenerates the outline pages, index catalogue, study guide, reference sheet, Resources page and search index. `npm test` runs the checks.
- **Publishing:** the repository is private for now. The Pages job runs only once it is public; then set Settings > Pages > Source to GitHub Actions and rerun the deploy workflow.

## Design policy

Keep each course independently deployable and avoid dependencies on other
course repositories. Reusable mathematical logic can graduate to the versioned
`learning-core` library. Never check unreleased solutions into a public repo.

## Optional original practice pattern

The starter includes `site/practice.html`, linked from the homepage. It is an **independent example**, not course material: an eight-outcome probability question with a decimal answer, hint, instructive correct/incorrect/invalid feedback, and reset. `site/assets/practice-logic.mjs` contains the pure checker; `site/assets/practice.js` handles accessible DOM interaction. It is optional: new courses can adapt or delete the example without changing other courses.

Run `npm test` (Node 20+) for independent correctness, incorrectness, invalid input, and tolerance-boundary checks. Preview with `python -m http.server 8000 -d site`, then visit `/practice.html` to manually check keyboard, theme persistence, hint, answer and reset. CI is not a substitute for a browser or a live Pages check. No source-specific syllabus or instructor material is included.

## Creation and validation checklist

- Open the project-manager issue before anything else, and post a checkpoint comment after each merge batch.
- Fill in the plan first: list every topic in `content/course-plan.json` (see Plugging in a syllabus), then run
  `npm run build:sequence` so the site shows the whole course from the start.
- Replace every `COURSE-XXX`, including `COURSE-XXX-mastery-v1` in review.html.
- Keep standards pinned through `docs/STANDARDS.md`.
- Record each image in `content/figures.json` and keep the footer rights link.
- Run `npm test` before each PR, then `python3 scripts/check_publication.py`.
- The test command is `node --test test/*.test.mjs`; helpers live in `test/lib/`.
- The finished course reference sheet should print in six pages or fewer.
- Primary target: GitHub Pages on Actions Linux; secondary: a Linux static server.
  Local Windows is not a target or the deciding check.

## Lessons from the first three courses

- Keep one pure generator module per figure with an independent test.
- Each section cites the textbook chapter or section it covers (where the course lists a textbook) and links at least one open source. Course sites show no dates and no lesson or lecture numbers. Order lessons in the course's teaching order (the order `content/course-plan.json` records). Parts are topic labels over consecutive runs of lessons. Match the course's notation, terminology, conventions and proof approach; where an open source uses a different convention, say so neutrally ("Some references write …; this page uses …"). Write all text, examples and figures as original work: never copy or closely paraphrase course documents, slide layouts, figures, worked examples, homework or exam material.
- Link source material instead of copying restricted documents or artwork.
- Validate local anchors, labels, scripts and relative deployment paths.
- Keep one rights/takedown link in every page footer.
- Store practice logic separately from its DOM controller.
- Keep review checklists local to the device and provide a Clear control.
- Check keyboard use, remembered themes and print output explicitly.
- Verify the actual live Pages URL after deployment.

## Course teaching order and resources

`content/course-plan.json` is the single source of the teaching order. It lists every
planned topic, in order, grouped into parts:

```json
{"textbooks":[{"id":"main","citation":"Author, Title, 2nd ed. Publisher (2009).","short":"Author, Title"}],
 "parts":[{"id":"foundations","title":"Foundations","topics":[
   {"id":"equally-likely-outcomes","title":"Equally likely outcomes","summary":"One or two sentences in our own words.",
    "textbook":{"id":"main","section":"1.2"},"sources":["https://registered.example/open-source"],
    "status":"lesson","pages":["practice.html"]},
   {"id":"complementary-events","title":"Complementary events","summary":"…","sources":["…"],"status":"outline"}]}]}
```

- The order of parts and topics is the teaching order; parts label consecutive runs of topics.
- `id` values are lower-case words joined by hyphens and unique; a topic id is its reference anchor and its outline
  page name (`site/topics/<id>.html`). Unknown keys are rejected.
- `status` is `lesson` or `outline`. A lesson topic lists its existing `pages` in reading order; an entry is a path or
  `{"href","title"}` when a later page needs its own title in Builds on / Next. Each page belongs to exactly one topic.
  An outline topic has no pages: the generator owns its page.
- Every topic has `title`, `summary` and at least one `sources` URL registered in `content/open-sources.json`.
  `textbook` is optional; its `id` must match `textbooks`, whose citations come only from the course's reading list
  (`short`, if given, is what pages show).
- Saved progress is never renamed: a lesson topic may carry optional `review` (an anchor on review.html for its
  Practice link) and `mastery` (its anchor on mastery.html, default the topic id). Outline topics carry neither.
- Plan text follows the no-dates rules and is original wording. Pages show only the labels Lesson and Outline, never
  schedule or progress phrases; `test/plan.test.mjs` enforces this on the plan and every outline page.

`npm run build:sequence` regenerates everything that follows from the plan: the index Topics list (every topic by
part, labelled Lesson or Outline), the study guide (an outline topic shows only its Outline and Reference links), the
reference sheet (one entry per topic between the `<!-- reference-sheet -->` markers; hand-written lesson entries are
kept, outline entries are the summary and sources), each lesson and outline page's Builds on / Next bar in plan
order, the outline pages, Resources, search and the shared header. Mastery checks stay hand-written; tests require
an anchor for each lesson topic. `scripts/lib/plan.mjs` validates the plan and derives `courseSequence` (the reading
path the generators use) from it.

Outline pages are built from `scripts/templates/outline.html` and carry a generated-file marker. The generator only
rewrites or removes files with that marker, and fails rather than overwrite an unmarked file. When an outline topic
becomes a lesson, its outline page becomes a redirect stub (from `scripts/templates/redirect.html`) to the first
lesson page, so old links keep working. Use the same repeated `<!-- lesson-sequence -->` marker at both ends of the
managed bar on lesson pages; keep prose outside it.

Record open-source URLs, titles and licences in `content/open-sources.json`.
Every external reference in a lesson's main content must have a record. On
other pages, mark source anchors with `data-open-source`; registered URLs are
also discovered automatically. Navigation and rights links are not citations.
`npm run build:resources` regenerates the page-grouped inventory. Add textbook
citations only from the course's own reading list, and fill the cover-art
provenance placeholder when replacing the template artwork.

Run both generators and `npm test` before committing. The tests require the
committed HTML to match fresh output, and check the wording in visible text and
accessible labels. A standalone citation year is allowed. Preview resources
and lesson navigation at 375 px and 1280 px before review.

## Plugging in a syllabus

1. Each semester the owner adds the course syllabus. It stays private: never commit it, quote it or link it.
2. Put its topic list into `content/course-plan.json` in our own words and in syllabus order, every topic marked
   `outline`, each with a short original summary and at least one registered open source. Run
   `npm run build:sequence`; every topic now appears on the index, study guide and reference sheet.
3. As the class reaches a topic, write its lesson, set the topic to `lesson` with its pages, and move it to the
   position it was actually taught. Its outline page becomes a redirect to the lesson.
4. Topics the class has not reached stay short outlines.

## Page layout and browser tests
Every page uses one column, the header's 1180 px container: study pages (and a course's lesson pages) start on the
same left edge as the brand and the study-tools bar, figures, tables and widgets may use the full width, and paragraph
and list lines are capped at 75ch (rule at the end of `site/assets/styles.css`; a lesson page whose `main` uses its
own class goes into that rule's selector). `browser/layout.spec.mjs` checks it in Chromium on every pull request:
left edges within 1 px and a full-width column at 1280 px, prose near 75 characters, no horizontal overflow at 375 px.
Run it with `npm ci && npx playwright install chromium && npm run test:browser`. In a new course repository set
`base` in `browser/site.config.mjs` to `/COURSE-CODE/`.

### Browser tests

The full suite also discovers every non-redirect HTML page for clean loads,
console/local-request errors, overflow at 375 and 1280 px with culprit elements,
serious/critical axe findings, keyboard focus, remembered themes, and a visible
change on every page with controls in main. Interaction cases on pages without
controls are skipped with a clear reason. Existing layout and brand specs remain.
The browser job always reports; its scope filter skips Chromium installation
when only docs, content metadata or Python tooling changed.

Add per-figure readouts, original inputs, independently calculated expectations
and reset actions to `browser/figures/index.mjs`; its commented example shows the
shape. Every visualization page needs checks or a reason in `NO_CONTROLS`.
Checks without a reset must be listed in `NO_RESET`. An absent visualizations
folder is valid for this starter.

Record a known defect by exact page and rule in `SITE.known`, with a reason and
a follow-up issue. Keep the list exact: both new and disappearing findings fail.


## Navigation

`content/course-plan.json` is the source of the teaching order, and
`site/assets/course-sequence.js` holds `courseNavigation`: Topics, Study guide,
Resources and Search, followed by the lighter Study tools bar (Mixed review,
Reference sheet and Mastery checks). The index Topics list and the study guide
share the same ordered areas and topics. Each topic has a reference anchor; each
lesson topic also has a mastery anchor. Lesson and study
pages put their section anchors in an On this page row, while lesson neighbours
remain in the Builds on / Next bar.

Run `npm run build:sequence` after changing the plan or config. It generates the entire
header and Study tools bar between `<!-- site-nav -->` and `<!-- /site-nav -->`
on every HTML page, plus the study guide and shared-format search index. Never
hand-edit this generated block. `node scripts/build-sequence.mjs --check` checks
that all generated output is current without writing files. The search index
can also be refreshed with `node scripts/build-search-index.js`.

Retired URLs keep a small redirect page with the generated header, a canonical
link, a zero-delay meta refresh and a visible destination link. Keep hidden
aliases for old anchors, and use a small fragment-forwarding script to preserve
those links on the replacement page. Redirect pages are excluded from search.

Search defaults to This course. All courses combines the three public course
indexes on the portal hostname, labels results by course and tolerates missing
indexes. A local preview searches only its local index and displays that limit.

## Weekly link check

The Monday 09:00 UTC scheduled workflow (or manual dispatch after merge) checks
outside links with a polite standard-library client and maintains one
`link-check` issue for broken links. It never runs on PRs or pushes and never
blocks deployment. Unverified and redirected URLs are reported separately.
Run `python3 scripts/check_external_links.py --report report.md --json result.json`
for a network report, or add `--offline-fixtures test/fixtures/link_check` for a
fully offline dry run. Normal runs exit zero; `--strict` fails on broken links.
The header-only `scripts/link_check_ignore.txt` accepts explicit URL prefixes.

New courses copied from this template inherit this job. Scheduled workflows run only on the default branch.
