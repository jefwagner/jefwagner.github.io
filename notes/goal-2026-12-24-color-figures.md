# Goal: color post diagram and widgets

Approval: approved by jef, 2026-12-24

Base branch: `post/color` (not `main`; the draft exists only there).
Branch slug: `color-figures`.

## Goal

Build one diagram and five widgets for `content/posts/color/index.md`.
First read that post, `index-comments.md` beside it, `AGENTS.md`,
`notes/post-conventions.md`, and the weld-0 widgets as a code example.

### Data

- Cones: Stockman & Sharpe (2000) 2° fundamentals, linear energy units.
- CRT: "Typical CRT Brainard 1997". LCD: "Apple Studio Display".
- Take all three from github.com/colour-science/colour (BSD-3-Clause), pinned
  to a commit: `colour/colorimetry/datasets/cmfs.py` and
  `colour/characterisation/datasets/displays/{crt,lcd}/primaries.py`.
- Lasers: single lines at 638/520/450 nm. LEDs: Gaussians at 630/525/465 nm,
  FWHM 20/35/25 nm, labeled "idealized".
- Commit an export script and its JSON (under 200 kB). Put sources, commit,
  license notice and units in `notes/color-data.md`.
- Don't use the Zenodo LED set (no stated license). cvrl.org was unreachable
  from the container; list comparing values with it as a check for jef.

### Figures, in post order

1. **`em-wave.svg`**, Sinusoidal Wave: linearly polarized wave in perspective.
   E and B perpendicular, in phase, with E × B along the propagation
   direction. Label wavelength, amplitude, and polarization (along E).
2. **`wavelength.js`**, after the first color definition: slider from 750 to
   380 nm. Sine wave on a fixed length scale, over the approximate spectral
   color, fading to dark at both ends.
3. **`wave-builder.js`**, Spectrum: amplitude sliders for five visible
   wavelengths. Shows the summed wave and its spectrum as relative intensity
   (amplitude squared, summing to 1).
4. **`cones.js`**, after the response equation: L, M, S curves with an
   adjustable spectrum (center, width, intensity), down to a single
   wavelength. Bars show the integral before the logarithm.
5. **`spectral-rgb.js`**, after the matrix equations: P_R, P_G, P_B against
   wavelength for pure spectral light, 390-750 nm, with a slider marker and
   signed bars. Source switch: CRT, LCD, LED, laser.
6. **`rgb-match.js`**, after 5: choose a target (single wavelength, band,
   equal-energy white, or 2800 K / 6500 K blackbody) and a source set. Solve
   the matrix equation; show P values, both spectra and swatches. Mark
   negative values "not reproducible" and show the clipped color separately.

### Shared rules

- Scale P so that equal-energy white gives P_R = P_G = P_B = 1.
- One color module for all swatches: cones to linear sRGB through a published,
  cited transform, then a documented gamut mapping. Below 390 nm, only the
  background color may be extrapolated.
- Canvas only, no Plotly: canvas output can be rendered and checked here.
- Keep math, drawing and page code separate, and testable in node.
- Use the CSS tokens, support light and dark, fit phone width, and work by
  touch and keyboard. No animation needed.

## Constraints

- **All prose is jef's.** In `index.md`, add only figure markup,
  `widgets = true` and `TODO: jef writes this` captions. Leave the text and
  `draft = true` alone. Short labels, units and alt text are fine.
- Report content problems in `index-comments.md`; don't fix them.
- Don't change `.github/`, `.devcontainer/`, `static/vendor/`,
  `static/as-you-like-it/` or other posts. No new front-end libraries.
- There is no browser. Render canvas with `@napi-rs/canvas` and SVG with
  `resvg-py`, installed outside tracked files, with an explicit font file.
- Never invent data or a citation.

## Definition of done

- [ ] Exported data matches the pinned source; cone peaks are 570/543/442 nm.
- [ ] Every solution reproduces the target cone integrals to 1e-6 relative.
- [ ] Each source's own primaries solve to one nonzero P, and equal-energy
      white solves to (1, 1, 1).
- [ ] CRT at 500 nm gives about (-0.58, 1.00, 0.25) after dividing by the
      largest value.
- [ ] All six figures are in the post, rendered to PNG in light and dark at
      desktop and phone width, and looked at.
- [ ] `tests/test_color_figures.py` covers the data, math, drawing and widget
      mounting, and runs from `scripts/check`.
- [ ] `REQUIRE_NODE=1 scripts/check` and a `zola build --drafts` to a
      temporary directory pass.
- [ ] The summary lists what jef must check in a real browser.
- [ ] Branch pushed. If `gh` is missing, say there is no PR.

If a check can't be met, report the measured value; never loosen the check.
If the data can't be fetched, stop as `blocked`.

## Spend cap

$10 on the OpenRouter key, if the run uses pi. No `scripts/hero.py` paid
commands or other paid services. A Claude Code run is on jef's plan and has
no meter here.
