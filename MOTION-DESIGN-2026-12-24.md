# Motion and copy · 24 December 2026

The owner asked for real motion design, far more fluidity, and above all much
shorter, sharper texts, while keeping the idea and the art direction. This pass
builds on the desktop of 4 October (`DESKTOP-DESIGN-2026-10-04.md`). It replaces
that note's rule of finite entrances only, and its unchanged copy. Everything
else in it still holds.

## One idea of movement

The method is the movement: **several possible states settle into one.** Each
motion shows that, or answers a gesture. Nothing floats, loops or decorates.

| Where | What happens |
|---|---|
| Home desk | Widgets and folders come out of the dock and take their place. On scroll, each one goes back into the tile where it can be found again. |
| Home desk, by hand | Folders drag, glide when thrown, and answer to a selection drawn on the empty board. |
| The Collapse (home) | 9,216 squares perform the method: overlapping grids, one square, a page, then a whole set of uses. The scroll drives it, both ways. |
| Works, testimonials | A pile of prints opens into a wall. |
| First statement | Words light up as they are reached. |
| Lists | One highlight travels from row to row, for the mouse and the keyboard. |
| Choice at the foot | The colour fills from the point of entry. |
| Voice player | The wave follows the measured loudness of the recording, and only while it plays. |
| Page to page | The clicked picture travels to the case that opens. |
| Essays | The question stays in view while its answer passes. |
| Sections | Titles resolve from a double image, windows open, rows are ruled, tiles are stamped. Once each. |

## Limits kept

- Every page reads whole without a script, and prints whole.
- `prefers-reduced-motion` switches everything off, live.
- No autoplay, no scroll hijacking, no custom cursor, no external library.
- Native touch scrolling; the scene is as tall as its scroll, nothing is held back.
- No colour was added: only the canonical tokens, white, and ink or white with alpha.
- What was already painted is never hidden again to be revealed.
- Without WebGL 2 the method is its four plain entries (`.is-still`).

## Files

- `assets/desktop.mjs`: clock, dock, desk, piles, rows, reveals, player.
- `assets/collapse.mjs`: the scene, loaded as it comes near (26 KB, 9 KB compressed).
- `assets/desktop.css`: all styles, including the scroll-driven animations.
- `scripts/build.mjs`: page transitions, prefetch, French typography (non-breaking spaces, curved apostrophes).
- `src/audio-levels.json`: loudness of the two recordings. After changing an
  mp3 run `node scripts/audio-levels.mjs` (needs ffmpeg); until then the build
  leaves the wave out rather than show a wrong one.
- `scripts/images.mjs`: `--missing` and `--only <routes>` render part of the
  sharing images. A card now ends on a whole sentence.

## Before editing

- **Timelines go through custom properties** (`--tl-page`, `--tl-read`, …).
  Written directly, lightningcss 1.30 folds them into the `animation`
  shorthand and they stop working.
- **The scene's layout is written twice**, in `layout()` of `collapse.mjs` and
  in the matching media queries of `desktop.css`. Change both. The set of uses
  must stay under 9,216 squares.
- **The hero has its own zone** between the widgets and the dock.
  `tests/motion-design.mjs clearance` measures it on fourteen windows.
- Drags listen on the window: a quick hand leaves the item before its first move.

## Copy

First person, one idea per sentence, no fact added. Visible words in `<main>`,
French edition, folded text and the decorative desktop excluded:

| Page | Before | After |
|---|---:|---:|
| Home | 923 | 612 |
| Practice | 746 | 399 |
| About | 402 | 209 |
| Work | 634 | 493 |
| Start | 393 | 297 |
| Method | 431 | 311 |
| Selvaggi | 1,043 | 564 |
| Verne Jewels | 995 | 536 |
| Rapp & Esen | 723 | 389 |
| Seven mandates | 3,305 | 1,804 |

The six essays went from 6,382 to 3,674 words over both languages, with their
titles, headings, arguments and examples kept. The full versions are in Git
before this change.

Kept as they were: every page title, description, canonical address, alternate
and internal link; quotations; the archive records
(`src/archive/practice-copy.json`) and `src/evidence.json`. Case pages now open
with their story; it used to follow the archive images and the sources.

## Checks

```sh
npm run build
BASE_URL=http://localhost:3017 node tests/motion-design.mjs   # this note, in Chrome
BASE_URL=http://localhost:3017 node tests/motion.mjs          # dock, tips, touch
BASE_URL=http://localhost:3017 npm run test:restoration       # new baseline of 24 December
```

Two older checks already failed on production and still do: the price rule in
`tests/site.test.mjs` and in `tests/editorial-audit.mjs`. They forbid the Brand
MRI prices that the December search pass published in `llms.txt` and on the
mandate pages. The rule or those pages need an owner decision.

Seen in Chrome and in WebKit 26 (Safari's engine), desktop and phone. Firefox
was not available on the machine.
