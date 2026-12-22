# weld-0: Level 0 simulation

Steady bead-on-plate TIG model for the weld-0 post: heat conduction,
advection in the torch frame and melting, with no fluid flow, evaporation or
radiation. Code in `sim/weld-0/`; material data in `weld-0-materials.md`.
Run 2026-12-22.

## Result

P = 1800 W, η = 0.7, r_b = 4 mm, v = 2 mm/s, h_c = 25 W/(m² K),
T_env = 293 K; pool measured at the liquidus, 1787 K.

| Peak T | Pool width | Depth | Length | Ahead of torch | Behind |
|---|---|---|---|---|---|
| 4110 K | 6.60 mm | 2.08 mm | 7.34 mm | 2.66 mm | 4.68 mm |

**The peak is about 1000 K above iron's boiling point (3133 K).** That is
what the model as posed predicts, not a numerical error (checks below).

## Checks

| Check | Required | Measured |
|---|---|---|
| Constant properties against the analytic moving Gaussian, 10 points | < 2% | 0.04% worst |
| Energy balance over the domain | < 2% | 0.02% |
| Heat crossing the plane y = -30 mm, by sampling | - | 0.05% |
| One mesh refinement (0.5 to 0.325 mm in the pool): width, depth | < 5% | 0.18%, 0.33% (130,269 unknowns) |
| Domain 1.4 times larger: width, depth | < 2% | 0.03%, 0.01% |
| Largest element Péclet number, v h / 2α | - | 0.82 |

- The domain balance is partly built into the finite-element method. The
  plane check is independent of it.
- Of 1260 W absorbed, 1239 W leaves with the metal, 20 W through the top
  surface and 1 W by conduction out of the upstream face.
- No stabilization is used; the Péclet number stays below 1.
- Melting range of 1693-1733 K instead of 1745-1787 K: pool 6.76 mm wide,
  2.17 mm deep, 7.57 mm long, so the uncertain solidus matters little.

## Method notes

- Half domain (x ≥ 0), quadratic elements, 66,608 unknowns, 50 mm upstream,
  100 mm downstream, 50 mm sideways and deep. The goal suggested 30 mm
  upstream; that let 1.2% of the heat reach the inflow face.
- **The advected quantity is G = ∫ρ dh.** With ρ(T) outside the derivative,
  ρ v ∂h/∂y equals v ∂G/∂y exactly, so G, not ρh, is what balances.
- The advection term is integrated by parts, so latent heat is conserved
  even where an element spans the whole melting range.
- Newton starts from a constant-property solution and sharpens the property
  curves in stages (80, 25, 8, 0 K smoothing). About 10 steps, no damping.
- **NGSolve's `sparsecholesky` gives a wrong answer on this nonsymmetric
  matrix without any error** (relative residual 34 in a test). It is used
  only to precondition GMRES, and the true residual is checked. UMFPACK is
  correct but took over 90 s to factor the production mesh.

## Reproduce

```text
uv run sim/weld-0/run.py base validate refine domain melt sweep
uv run sim/weld-0/export.py      # writes the data and SVGs into the post
python3 tests/test_weld_figures.py
```

`run.py` writes to `sim/weld-0/out/` (gitignored). One full solve took about
5 minutes with two cases sharing 4 CPUs.
