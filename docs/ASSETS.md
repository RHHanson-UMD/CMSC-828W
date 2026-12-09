# Assets and provenance

The default basis is `original-computed`: original SVG/code generated from this
repository's own parameters. `owner-created` covers original artwork; its
`reviewed` entry must record the owner's confirmation. Free access is not a
license to copy. The pinned standard also governs separately licensed and
public-domain assets; those need their own evidence and attribution.

Course pictures, textbook figures and lecture slides are never added as assets;
they are reference material only. Record each image in `content/figures.json`,
using its actual site-relative asset path in `page`. The existing favicon lives
at `assets/favicon.svg`; no new image is introduced. The validator checks metadata,
not provenance truth or publication permission. The test also inventories actual
images, requires exactly one record each and rejects whitespace in filenames.
