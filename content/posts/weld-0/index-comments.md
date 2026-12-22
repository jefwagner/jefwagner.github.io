# Review comments: Physically Modeling Welding: Level 0

What remains for jef to write or decide. Mechanical fixes (typos, grammar,
inline-math backticks, LaTeX slips, units set upright, the variable list as a
table with units, the Gaussian switched from σ to the arc radius `r_b`) were
applied 2026-12-21 and are not listed. The post has no headings yet, so
sections are named by their opening words. Spaced hyphens are deliberate and
not flagged (`notes/post-conventions.md`).

## Open

Third review, 2026-12-22. Numbers are from `notes/weld-0-simulation.md`,
`notes/weld-0-materials.md` and the figure data.

### Numerical method

- **Two footnotes to add** (jef wants these in, placement was the question):
  - *Other faces:* on the sentence giving the box size ("The problem was
    discretized on a box…"). Facts: upstream face fixed at `T_env`; no
    conductive flux through the symmetry plane, far side, bottom and
    downstream face; heat leaves downstream only by being carried out with
    the metal. A box 1.4 times larger changed the pool size by 0.03% or less.
  - *Nonlinear:* on "This is an elliptic boundary value problem…". Facts:
    `k`, `ρ` and `h` depend on the unknown `T`; solved with Newton's method,
    starting from a constant-property solution and sharpening the property
    curves in stages, in about 10 steps.
- `T_env` (293 K) still has no value. It fits beside `h_c^eff` in the
  parameter paragraph.
- Optional: name the package (NGSolve).

### Results

- **Tighter arc, narrower pool** is true at the default settings but not
  everywhere. Going from 5 to 3 mm, the pool gets deeper in all 15
  power/speed combinations but wider in 4 of them (1200 W at every speed,
  1500 W at 4 mm/s).
- **Equal energy per length:** the statement is right, but no reason is given.
  Slower travel gives the heat more time to spread into the plate.
- "In the next section" near the end: the next post?

### Material properties

- The dotted parts of the curves (extrapolated or held constant) are not
  explained.
- Some curves are for generic carbon steel or pure iron, and the solidus is
  for A36, not 1018. The references are listed, but nothing in the text
  points to them or says which source gave which property.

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
- Figures are placed in the text, and the first caption is written.
- Surface losses: the footnote gives 20 W of 1260 W.
- "Easy to look up" replaced: the text says no single source covers the range
  and that `k` and `ρ` are held constant above 2000 K.
- The conserved quantity `G = ∫ρ dh` is explained.
- The three "Note" paragraphs are now footnotes.
- Explorer speeds (1, 2, 4 mm/s) and the sign of `y` in the domain: fixed.
- Boiling: the peak (4110 K) and iron's boiling point are given, TIG is noted
  as untypical, and missing fluid flow is named as the cause.
- The macrograph is described as the maximum temperature reached.
- The explorer text now has takeaways, not only instructions.
- Pool width and length: left out on purpose (jef, 2026-12-22).
- Purple region, heat-affected zone and tracer dots: explained.
- Penetration: now an expectation to be tested against measurements.
- "Such a macrograph": reintroduced. "Discontinuities": now changes in slope.
- Explorer: the equal-energy statement now matches the runs.
- Solver validation, unknown count and an ending are in the text.
- References added from `notes/weld-0-materials.md`.
