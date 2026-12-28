# Unsupervised run: color post diagram and widgets

2026-12-24, branch `agent/2026-12-24-color-figures`, from `post/color`.
Goal: `notes/goal-2026-12-24-color-figures.md`. Status: **done**, with
browser checks left for jef.

## Result

The wave diagram and all five widgets are in the color post, each with a
caption placeholder. The post's text is unchanged. With the measured CRT and
LCD spectra, **no single wavelength from 390 to 750 nm can be matched without
a negative R, G or B**.

## For jef to do

1. **Look at the post in a real browser** (`zola serve --drafts` on the
   host). The container has none, so these are unchecked:
   - sliders and menus by mouse, touch and keyboard. The wavelength slider
     runs right to left (750 to 380 nm), so check its arrow keys feel right;
   - dragging the marker on the "P for a single wavelength" plot;
   - layout with real fonts (previews used DejaVu Sans) and the spacing of
     the control rows, which were not rendered;
   - widget heights on a phone, where the panels stack;
   - following the system's light/dark setting, including the SVG.
2. **Write the six captions** (`TODO: jef writes this`).
3. **Read the new "From the figures" items** in
   `content/posts/color/index-comments.md`.
4. **Compare a few cone values with cvrl.org**, which was unreachable from
   here. In `color-data.json` the table starts at 390 nm in 1 nm steps.
5. Check the wording I had to supply: the diagram's alt text and the short
   labels in the figures.

There is no pull request: `gh` is not installed. Merge this branch into
`post/color`, not `main`.

## Done

- `em-wave.svg`, drawn by `sim/color/wave_svg.py`.
- `wavelength.js`, `wave-builder.js`, `cones.js`, `spectral-rgb.js`,
  `rgb-match.js`, on shared `color-math.js`, `color-draw.js`, `color-page.js`.
- `color-data.json` (17 kB), written by `sim/color/export.py` from a pinned
  colour-science commit. Sources, conventions and license:
  `notes/color-data.md`.
- `tests/test_color_figures.py` and `tests/color_check.mjs`, run by
  `scripts/check`. `AGENTS.md` lists the new files.

## Definition of done

| Item | Result |
|---|---|
| Data matches the pinned source; peaks 570/543/442 nm | yes, `export.py --check` |
| Solutions reproduce the cone integrals to 1e-6 | yes; see note |
| Primaries solve to one P, white to (1, 1, 1) | yes, within 1e-9 |
| CRT at 500 nm | (-0.58, 1.00, 0.25) |
| Figures rendered and looked at, light/dark, desktop/phone | yes, drawings only, not the controls |
| Tests run from `scripts/check` | yes |
| `REQUIRE_NODE=1 scripts/check`, drafts build | all six suites pass (137 tests); build succeeds |
| Browser checks listed | above |
| Branch pushed | yes, no PR |

Note: the 1e-6 is relative per cone. Where a cone's response is under a
millionth of the largest, rounding is judged against that floor instead.

## Learned

- Desaturating out-of-range colors turned deep reds pink, so swatches clip
  negative channels instead.
- When a target is out of range, the target and clipped swatches often look
  the same, because the reader's screen clips the target too. The P bars and
  the "not reproducible" label carry the point.
- Equal-energy white looks slightly pink next to a screen's D65 white.

## Next steps

Captions, then the opponency section. A center-surround widget could reuse
`color-math.js`.

## Spend

$0 on OpenRouter: a Claude Code run on jef's plan, with no paid command.
`spend.py` has no session to read here and exits with an error.

## For the catalog

- blog has reusable color code and data: cone sensitivities, CRT and LCD
  primaries, and an RGB matching solver in plain JS.
- colour-science/colour is a practical BSD-licensed source for color tables
  when cvrl.org is unreachable.
