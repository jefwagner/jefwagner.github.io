# Unsupervised run: weld-0 simulation and figures

2026-12-22, branch `agent/2026-12-22-weld-0-figures`, from `post/weld-0`.
Goal: `notes/goal-2026-12-22-weld-0-figures.md`. Status: **done**, with
browser checks left for jef.

## Result

The simulation works and all six figures, including the stretch explorer,
are in the post. The Level 0 model predicts a pool 6.6 mm wide, 2.1 mm deep
and 7.3 mm long, with a **peak of 4110 K, about 1000 K above boiling**. The
post needs to say why; the figures mark that region in purple.

## For jef to do

1. **Look at the post in a real browser** (`zola serve --drafts` on the
   host). Not checked here, because the container has no browser:
   - the Plotly property panels, never rendered as they will appear (only
     the same data, in matplotlib);
   - animation smoothness, sliders, play/pause, touch readout;
   - the SVG pair following the browser's light/dark setting;
   - real fonts: the previews used DejaVu Sans.
2. **Write the captions** (6, marked `TODO: jef writes this`) and move the
   figures: five sit at the end of the post, the phases pair near the top.
3. **Check the material sources** in `notes/weld-0-materials.md`. No source
   covered 1018 up to melting, so the curves join four. The solidus is for
   A36.
4. Read the new open items in `content/posts/weld-0/index-comments.md`.
5. Check the wording I had to supply: the two image `alt` texts, and the
   short labels in the figures.

There is no pull request: `gh` is not installed. The branch should merge into
`post/weld-0`, not `main`.

## Done

- `sim/weld-0/`: NGSolve solver, material model, analytic check, case driver,
  data export and SVG generator.
- Figures: four-phases SVG pair, property curves, 3D cutaway animation with a
  followed thermal cycle, slices with readout, cut-and-etch, and an explorer
  over 45 precomputed runs.
- `tests/test_weld_figures.py`, run by `scripts/check`: data, SVG colours,
  drawing at desktop and phone width, and mounting every widget on a
  stand-in DOM.
- `static/style.css`: small rules for figures and the two-panel pair.
- `index.md`: only markup, `plotly = true` and caption placeholders.

## Definition of done

| Item | Result |
|---|---|
| Analytic match within 2% | 0.04% worst of 10 points |
| Energy balance within 2% | 0.02% |
| Mesh refinement under 5% | width 0.18%, depth 0.33% |
| Larger domain under 2% | width 0.03%, depth 0.01% |
| Results and commands recorded | `notes/weld-0-simulation.md` |
| Materials sourced | yes, gaps labelled |
| Figures rendered and looked at | canvas and SVG yes; **Plotly panels no** |
| Tests in `scripts/check` | yes |
| `REQUIRE_NODE=1 scripts/check`, drafts build | all five suites pass (131 tests); build succeeds |
| Branch pushed | yes, no PR |

## Learned

- NGSolve's `sparsecholesky` silently gives wrong answers on nonsymmetric
  matrices. The solver uses it only as a preconditioner and checks the true
  residual.
- With `ρ(T)` outside the derivative, the conserved quantity is `∫ρ dh`.
- The melting range and domain size matter little to the pool size here
  (2-5% and under 0.2%). The other property curves were not varied.
- The sweep stopped three times on the inner linear solver's own accuracy
  check, which asked for more than roundoff allows near convergence. Fixed
  with a floor tied to Newton's tolerance; repeated cases gave the same results.

## Next steps

Level 1 could add evaporation or a raised liquid conductivity. For A36,
Zhang, Kim & DebRoy (2004) use 88.2 W/(m K).

## Spend

$0 on OpenRouter: this was a Claude Code run on jef's plan, and no paid
command was used. `spend.py` has no session to read here and exits with an
error.

## For the catalog

- blog can now carry simulation-backed posts: code in `sim/<slug>/`, exported
  data in the post bundle, no simulation in CI.
- NGSolve 6.2.2608 installs from PyPI and runs in the agent container.
- Container gaps: no browser libraries and no fonts, so web figures can only
  be checked with canvas and SVG renderers.
