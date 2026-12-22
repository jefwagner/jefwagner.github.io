# Goal: weld-0 simulation and figures

Approval: approved by jef, 2026-12-22

Base branch: `post/weld-0` (not `main`; the draft exists only there).
Branch slug: `weld-0-figures`.

## Goal

Build the Level 0 welding simulation described in
`content/posts/weld-0/index.md`, and the figures that show it in the post.
Read that post, `index-comments.md` beside it, `AGENTS.md` and
`notes/post-conventions.md` first.

### Simulation (`sim/weld-0/`)

Python scripts run with `uv run`, dependencies pinned inline (PEP 723).
Use NGSolve (6.2.2608 is known to install and run here).

- Steady 3D heat equation in the torch frame, exactly as in the post:
  workpiece moves in -y, z points into the plate, Gaussian surface flux,
  convective loss on the top surface, latent heat through a cubic smoothstep.
- P = 1800 W, eta = 0.7, r_b = 4 mm, v = 2 mm/s, h_c = 25 W/(m^2 K),
  T_env = 293 K.
- Weak form: advect h(T) directly, not c_eff dT/dy.
- Mesh x >= 0 only (symmetry at x = 0). T = T_env at the upstream inflow;
  zero conductive flux at the outflow, sides and bottom. Start from 3 cm
  upstream, 10 cm downstream, 5 cm sideways and deep. Grade from
  0.25-0.5 mm near the pool.
- Newton from a constant-property solution; ramp P or L_f if it stalls.
- Report the mesh Peclet number. Add stabilization only if it is needed, and
  say so.
- **Pure Level 0:** no boosted liquid conductivity, evaporation, radiation
  or temperature cap. Expect a peak near 4500 K, far above boiling. That is
  a result to show, not a bug to fix.

### Material data

Source rho, c_p, k, L_f, T_s and T_l for AISI 1018 from published data.
Record every value, its source and its temperature range in
`notes/weld-0-materials.md`. Where 1018 data is missing (likely at high
temperature and in the liquid), use a similar low-carbon steel and label it.
Never invent a value or a citation. Do not count latent heat twice if a
source's c_p already includes it. Hold properties constant beyond the data
and mark that range as extrapolated in the notes and the plot.

### Figures (in `content/posts/weld-0/`)

1. **Four phases:** static SVG, two panels. Left: cross-section with
   tungsten electrode, nozzle, arc plasma, shielding gas, air, melt pool and
   solid plate, with short labels. Right: the same drawing with everything
   Level 0 drops greyed out, leaving the plate, pool and Gaussian flux. Pool
   and r_b to scale with each other, from the simulation.
2. **Material properties:** k, rho, c_p and h against T, melt range marked.
   Plotly basic.
3. **3D cutaway animation (centerpiece):** fixed camera, canvas, no WebGL.
   Block cut open along x = 0, showing the top and cut faces with
   temperature colours and the melt boundary fixed. Tick marks and tracers
   move in -y at v, straight through the pool. One tracer is highlighted and
   its T(t) is drawn alongside in step. Real time by default, with
   play/pause; starts paused under `prefers-reduced-motion`.
4. **Slices:** top, side and cross-section views with solidus and liquidus
   contours, and T on hover or touch. Canvas.
5. **Virtual cut-and-etch:** maximum T over y at each (x, z), showing the
   fusion zone and an approximate heat-affected zone, with a cited threshold.
6. **Stretch, only after 1-5 are done:** explorer over precomputed runs in
   P, v and r_b, showing pool outline and peak T.

Every figure works in light and dark mode using the CSS tokens, fits a phone
width, and follows the `mount(el)` contract. Keep drawing code separate from
page code so it can be tested in node. Total data for figures 2-5 under
2 MB. Mark temperatures above boiling on the colour scale.

## Constraints

- **All prose is jef's.** In `index.md`, only add figure markup, needed
  front matter switches, and `TODO: jef writes this` caption placeholders.
  Do not change existing text, or `draft = true`. Axis labels, units and
  short part names in figures are fine; explanatory sentences are not.
- Report physics or content problems in `index-comments.md`.
- Do not change `.github/`, `.devcontainer/`, `static/vendor/` or
  `static/as-you-like-it/`. No new front-end libraries.
- The simulation is not run by `scripts/check` or CI; its exported data is
  committed. Do not commit meshes, raw solutions or caches.
- Do not work around the missing browser. Headless Chromium fails here on
  missing system libraries. Render canvas code with `@napi-rs/canvas` and
  SVG with `resvg-py`, both installed outside the repo's tracked files. The
  container has no fonts: load a font file explicitly to check labels.
- Memory is limited (about 5 GB free) and there are 4 CPUs. Time one solve
  before sizing refinements or sweeps, and never run solves in parallel if
  they could exceed memory. Total solver time at most 3 hours.

## Definition of done

- [ ] Constant-property run (no latent heat or surface loss) matches the
      analytic moving-Gaussian solution within 2% of temperature rise at
      sample points in and near the pool. Tighten mesh or domain if not.
- [ ] Full run converges, and its energy balance (absorbed power against
      outflow enthalpy, surface loss and boundary conduction) closes
      within 2%.
- [ ] Pool width and depth change by less than 5% on one mesh refinement,
      and by less than 2% on a larger domain.
- [ ] Peak T, pool width, depth and length, and the check results are in
      `notes/weld-0-simulation.md`, with the commands to reproduce them.
- [ ] Material data is sourced as above.
- [ ] Figures 1-5 are in the post, rendered to PNG in both colour schemes
      and at phone width, and looked at. Anything not checked in a real
      browser is listed for jef in the summary.
- [ ] Automated tests cover the exported data and widget modules, and run
      from `scripts/check`.
- [ ] `REQUIRE_NODE=1 scripts/check` passes, and `zola build --drafts` to a
      temporary directory succeeds.
- [ ] Branch pushed. `gh` is not installed, so no PR; say so in the summary.

If a numerical check cannot be met, report the measured value; never loosen
the check. If the simulation cannot be made to work, stop as `blocked`. Do
not build figures on made-up data.

## Spend cap

$10 on the OpenRouter key, if the run uses pi. No `scripts/hero.py` paid
commands or other paid services. A Claude Code run is on jef's plan and has
no meter here.
