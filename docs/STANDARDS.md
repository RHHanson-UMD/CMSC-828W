# Pinned standards

This starter follows portal revision **99e3aeb**:

- [Platform targets and portability v1.1](https://github.com/RHHanson-UMD/RHHanson-UMD.github.io/blob/99e3aeb/docs/standards/CROSS-PLATFORM.md).
- [Figure provenance](https://github.com/RHHanson-UMD/RHHanson-UMD.github.io/blob/99e3aeb/docs/standards/FIGURE-PROVENANCE.md).
- [Mathematical validation](https://github.com/RHHanson-UMD/RHHanson-UMD.github.io/blob/99e3aeb/docs/standards/MATHEMATICAL-VALIDATION.md).
- [Source provenance](https://github.com/RHHanson-UMD/RHHanson-UMD.github.io/blob/99e3aeb/docs/standards/SOURCE-PROVENANCE.md).
- [Rights and takedown](https://github.com/RHHanson-UMD/RHHanson-UMD.github.io/blob/99e3aeb/docs/RIGHTS.md).

To bump the pin, review the upstream change, update the SHA in links and the
vendor directory, fetch byte-identical validator/schema files with their original
scripts/schemas layout, update SHA256SUMS, run the vendored-file hash test and
full suite, and describe the bump in the PR. Do not silently modify vendored code.

## Course teaching order and citations

Each section cites the textbook chapter or section it covers (where the course lists a textbook) and links at least one open source. Course sites show no dates and no lesson or lecture numbers. Order lessons in the course's teaching order (the order `content/course-plan.json` records). Parts are topic labels over consecutive runs of lessons. Match the course's notation, terminology, conventions and proof approach; where an open source uses a different convention, say so neutrally ("Some references write …; this page uses …"). Write all text, examples and figures as original work: never copy or closely paraphrase course documents, slide layouts, figures, worked examples, homework or exam material.

## Navigation

Generate the primary nav (Topics, Study guide, Resources, Search) and the Study
tools bar (Mixed review, Reference sheet, Mastery checks) from `courseNavigation`,
and the topic order from `content/course-plan.json`. The header between the site-nav markers is generated and
must never be hand-edited. Run the sequence generator and its `--check` mode.
Topics and Study guide share one topic order; section anchors belong in the
On this page row, while Builds on / Next stays at the foot of lessons.

When retiring a URL, retain a redirect stub with the generated header,
`meta http-equiv="refresh"`, a canonical link, and a visible destination link.
Hidden aliases and a tiny script carry legacy fragments to their matching
anchors on the new page. Exclude redirects and hidden aliases from search.
