# Goal: pixel-world post figures and review

Approval: approved by jef, 2027-01-02

Base branch: `post/pixel-world` (not `main`; the draft exists only there).
Branch slug: `pixel-world-figures`.
If `content/posts/pixel-world/index.md` is not committed on the base branch,
stop as `blocked`.

## Goal

Add one diagram, one table and four widgets to
`content/posts/pixel-world/index.md`, and write the content review in
`index-comments.md` beside it.

Read first: that post, `AGENTS.md`, `notes/post-conventions.md`, and the color
post's widgets as a code example.

**Source project:** `/workspace/tmp/pixel-world` is a copy of jef's pixel-world
repo (commit `bbb127e`). It is read-only and gitignored, so it isn't in your
worktree: use the absolute path. Ignore its `AGENTS.md`. Start from
`notes/write-up-material.md`, but check claims against the code in `www/`, which
wins where they differ. Nothing committed may depend on that path: copy what you
need into the post bundle, and record source, commit and license (MIT) in
`notes/pixel-world-figures.md`.

### Geometry (already checked; use these definitions)

- The floor diamond is `2p` wide and `q` high: `q` is the full short diagonal.
  Neighboring diamonds are offset by `(p, q/2)`, so `q` must be even.
- `p = s_x L/√2`, `q = √2 s_y L sin θ45`, `W = L sin θ0`, `s_y cos θ45 = cos θ0`.
- The demo: L=14, W=7, p=q=10, V=12, s_x=1.01015, s_y=1.00255, θ45=30.25°.
- Pixel centers are at half-integers. Ties go to the top or left edge.
- Diamond center at whole x and half-integer y: 9 rows, 4 8 12 16 20 16 12 8 4
  ("20x9"). At whole x and whole y: 10 rows, 2 6 10 14 18 18 14 10 6 2
  ("18x10"). Both hold 100 pixels, and both tile the floor without gaps.
- `notes/pixelworld-v2/pixelworld-explorer.py` uses half diagonals for both `p`
  and `q`. Don't copy its numbers.

### Figures, in post order

Each replaces its bold `**INCLUDE ...**` placeholder.

1. **`demo.js`**: the live demo, click to start.
   - Before the click: the picture `village-ne.png` (copied into the bundle,
     shown with `image-rendering: pixelated`) and a start button.
   - On click: an iframe of <https://jefwagner.github.io/pixel-world/>, given
     keyboard focus. Load nothing from it before the click.
   - Without WebGPU: keep the picture and say briefly that it's needed.
   - Always show a plain link to the demo. The link must work without JavaScript.
   - Size it so the demo's picture and its help line fit without scrollbars. The
     demo scales 160 x 120 by the largest whole number that fits.
2. **`tile-geometry.svg`**: floor tile and wall tile, in the cardinal and the
   diagonal view. Label L, W and V, then 2p, q, p, q/2 and V.
3. **Table** of sizes, in markdown: L, W, p, q, |s_x − 1|, |s_y − 1|,
   |θ0 − θ45|/30.
   - Keep rows with L ≤ 34, q even, θ0 within 2° of 30°, both stretches within
     1.1%, and |θ0 − θ45| ≤ 0.6°. Sort by L and mark the L=14 row.
   - Compute it with a committed script. This should give 8 rows, including
     L=14, 20, 28 and 34 with p=q.
4. **`diamond-pixels.js`**: a 20 x 10 diamond outline on a pixel grid, moved by
   dragging or by x and y sliders. Highlight the pixels inside and show the count
   in each row. Buttons jump to the 20x9 and 18x10 positions.
5. **`block-rotation.js`**: the same small group of blocks with walls, as 20x9 and
   as 18x10, side by side.
   - Step through the 8 views with buttons. Play is optional and off at first.
   - Rasterize the real geometry with the tie rule above. Don't paste cells.
   - Use flat colors that separate the top, left and right faces, so that the
     extra outer column of wall in the 18x10 version can be seen.
   - jef's `even_q.gif` and `odd_q.gif` in `notes/pixelworld-v2/` show the idea.
6. **`smooth-scroll.js`**: how a window offset makes an object move smoothly.
   - A coarse pixel grid about 20 pixels across, seen through a window of about
     16. The area outside the window is partly transparent, so the grid stays
     visible. The window never moves on screen.
   - A ball of pixels with rows 2-4-4-2 moves across the window and back. It
     always fills whole grid pixels.
   - For ball position x, with n = floor(x) and f = x − n: the ball is drawn at
     grid pixel n, and the whole grid is shifted by f. At each whole step the ball
     moves one pixel in the grid while the grid jumps back by one. On screen the
     ball moves smoothly.
   - Two or three dim pixels are fixed in the world. They drift with the grid and
     jump back with it. This shows the cost, which a plain grid would hide.
   - Controls: play/pause, speed (including slow motion), and a single step.
   - One direction of movement is enough. No toggle for a smooth background.

### Mechanical fixes, in a commit of their own

- Turn math into the site's format (see `notes/post-conventions.md`), including
  bare LaTeX such as `\theta_0`, and set `math = true`.
- Fix clear typos and grammar. Leave wording, arguments, spaced hyphens and the
  unfinished sentence "As long as the" alone.

### Review: `index-comments.md`

Follow the Writing rule in `AGENTS.md`: list what remains for jef, by section
name. Say what is missing or wrong, never supply text to paste. Check each item
below against the current draft and the code, then add anything else you find:

- One picture per view is the idea that goal 3 rests on, but it first appears in
  the last TODO. It belongs near the goals.
- The camera grid (whole x, half-integer y) follows directly from choosing 20x9,
  so it could close *Pixel positioning*.
- The pipeline outline needs only two steps: placing vertices and looking up a
  texel.
- There is no ending. Candidates: lighting, which jef's notes call the point to
  stress, the scrolling trade-off, and the open problems now after the demo.
- Sprites, roofs and turning are in the demo but not explained. Say so.
- The demo doesn't scroll as the widget does: its hero stays still on screen and
  the world moves by whole art pixels. The text must say which is which.
- Smooth scrolling comes from upscaling. At 4x the window moves in quarter art
  pixels; on a real GBA screen it couldn't.
- Doubling L=14 to 28 keeps the angles, but the cell becomes 40x19, not twice
  20x9.
- The project notes say 18x10 doesn't tile cleanly. The floor does; the walls are
  the problem, as the draft says.

## Shared rules for the figures

- Canvas or SVG only. No Plotly and no new front-end libraries.
- Keep math, drawing and page code in separate modules, testable in node.
- Use the site's CSS tokens, support light and dark, fit phone width, and work by
  touch and keyboard.
- Keep pixels sharp: draw grid cells on whole device pixels where possible.
- Nothing moves until the reader starts it.

## Constraints

- **All prose is jef's.** In `index.md`, add only figure markup, the table,
  front-matter switches, the fixes above, and `TODO: jef writes this` captions.
  Short labels, button text, units and alt text are fine. Keep `draft = true`,
  and don't fill in any TODO.
- Don't change `.github/`, `.devcontainer/`, `static/vendor/`,
  `static/as-you-like-it/`, other posts, or `/workspace/tmp/pixel-world`.
- There is no browser. Render canvas with `@napi-rs/canvas` and SVG with
  `resvg-py`, installed outside tracked files, with an explicit font file.

## Definition of done

- [ ] All six figures are in the post. The five drawn ones (2 to 6) are rendered
      in light and dark at desktop and phone width, and looked at. For the demo,
      that covers the still picture only.
- [ ] `tests/test_pixel_world_figures.py` runs from `scripts/check` and covers:
  - [ ] the demo's s_x, s_y and θ45 above, and every table row against the script;
  - [ ] both diamond shapes' row counts, 100 pixels each, and a floor with every
        pixel covered exactly once;
  - [ ] one block drawn alone in a diagonal view: every column has a top-face
        pixel with 20x9, and exactly the two outer columns have none with 18x10;
  - [ ] the ball's screen position is exactly x at every step, and the world
        pixels' shift stays from 0 up to but not including 1;
  - [ ] every widget mounts, and the demo loads nothing remote before the click.
- [ ] `index-comments.md` is written, and every item in it was checked.
- [ ] `REQUIRE_NODE=1 scripts/check` and a `zola build --drafts` to a temporary
      directory pass.
- [ ] `AGENTS.md` lists the new files.
- [ ] The summary lists what jef must check in a real browser, including the
      demo's focus, size and WebGPU fallback.
- [ ] Branch pushed. If `gh` is missing, say there is no PR.

If a check can't be met, report the measured value; never loosen the check.

## Spend cap

$10 on the OpenRouter key, if the run uses pi. No `scripts/hero.py` paid commands
or other paid services. A Claude Code run is on jef's plan and has no meter here.
