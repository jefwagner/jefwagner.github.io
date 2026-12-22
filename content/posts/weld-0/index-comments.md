# Review comments: Physically Modeling Welding: Level 0

What remains for jef to write or decide. Mechanical fixes (typos, grammar,
inline-math backticks, LaTeX slips, units set upright, the variable list as a
table with units, the Gaussian switched from σ to the arc radius `r_b`) were
applied 2026-12-21 and are not listed. The post has no headings yet, so
sections are named by their opening words. Spaced hyphens are deliberate and
not flagged (`notes/post-conventions.md`).

## Open

From the simulation run of 2026-12-22 (`notes/weld-0-simulation.md`,
`notes/weld-0-materials.md`). Every figure has a `TODO: jef writes this`
caption waiting.

### Results (still to write)

- **The model runs far above boiling:** the peak is 4110 K and iron boils at
  3133 K. The purple patch in the figures is that region. It follows
  from ignoring fluid flow and evaporation, so the post needs to say so.
- Pool: 6.6 mm wide, 2.1 mm deep, 7.3 mm long.
- In the animation the dots go straight through the pool at `v`, because
  Level 0 has no fluid flow. Readers may take that for real pool motion.
- The figures are all at the end of the post for now; move them where the
  text wants them.

### Parameters ("To start we'll model autogenous TIG welding…")

- No value for `T_env`; the simulation uses 293 K.
- Optional: surface losses come out at 20 W of the 1260 W absorbed (1.6%),
  so the low `h_c^eff` hardly matters. One sentence would close the gap for
  expert readers.

### Material properties ("For the material properties…")

- "Easy to look up over the range of temperatures in our simulation" is not
  what the search found. No source covered 1018 up to melting. The curves
  join four sources, some for generic carbon steel or pure iron, and `k`
  and `ρ` are held constant above 2000 K.
- The solidus (1745 K) is for A36, not 1018. A much lower melting range
  changes the pool size by only 2-5%.

### Numerical method ("This is an elliptic boundary value problem…")

- Package (NGSolve), domain size and far-field conditions are not in the
  post yet; the simulation notes have them. No stabilization was needed:
  the element Péclet number stays below 1.
- **What is conserved:** with `ρ(T)` outside the derivative, the advected
  quantity is `∫ρ dh`, not `ρh`. The simulation balances energy with
  `∫ρ dh`, and that is exact for the equation as written. Worth a line in the
  thermal-expansion note if you discuss energy balance.

## Resolved

- Front matter: the title and description are written.
- Intro: "physic-y" is now "physics-y", and the goal (a numerical
  simulation) is stated up front.
- First simplifications: "linearly symmetric" replaced by a uniform
  cross-section (translational symmetry).
- Level 0 simplifications: all bullets now use "Ignore…".
- Heat-equation intro: the "using … model" repetition is gone.
- `𝐧` is defined (a table row), and `𝐮` is defined in the
  thermal-expansion note.
- `ρ(T)` versus "ignore thermal expansion": a note explains it, including
  the few-percent mass-conservation error.
- Advection term: now `∂h/∂t − v ∂h/∂y`, with `v` defined.
- Steady state versus `∂/∂t`: a note explains why it stays in.
- "where" now leads into the variable list.
- Variable list: "implicit function" removed, "torch frame" made consistent,
  and units given (which separates `Q_S` from `q''_S`).
- Liquid fraction: cubic smoothstep, now correctly described as `C¹`.
- `L_f` now sits on "latent heat of fusion", and is in the AISI 1018 list.
- The duplicate material-property list moved into the TODO, and now into
  the AISI 1018 section.
- `h` notation overlap: kept on purpose, and acknowledged in the text.
- "conductive" / "conductance": now "convective" heat loss with an
  "effective convective heat transfer coefficient".
- "Using these next set of simplifications": fixed.
- The heat source model is chosen (a Gaussian surface flux), with values for
  P, η and the arc radius.
- Gaussian normalization: now correct, in the `3ηP/(π r_b²)` form.
- The Gaussian's width now uses the welding-literature arc radius `r_b`
  (Pavelic/Goldak convention), and the text says it holds about 95% of the
  power.
- `r_b = 4 mm`: consistent with Tsai–Eagar σ ≈ 1.6 mm for a tight arc.
- η is now described as a fraction.
- Steady-state equation: `ρ(T)` restored, and the doubled "source terms"
  phrase removed.
- Boundary condition: now `+k ∂T/∂z`, consistent with `z` into the plate.
- Travel speed: `v = 2 mm/s` (about 4.7 ipm).
- The FEM setup (bead on plate, steady state, Galerkin) is described.
- Dashes: spaced hyphens are jef's style, not an issue.
- Weak form, Newton start, mesh grading, symmetry plane and domain size:
  settled in `sim/weld-0/solver.py` (2026-12-22).
- Material curves: sourced, with ranges and gaps, in
  `notes/weld-0-materials.md`.
