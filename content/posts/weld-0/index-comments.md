# Review comments: Physically Modeling Welding: Level 0

What remains for jef to write or decide. Mechanical fixes (typos, grammar,
inline-math backticks, LaTeX slips, units set upright, the variable list as a
table with units, the Gaussian switched from σ to the arc radius `r_b`) were
applied 2026-12-21 and are not listed. The post has no headings yet, so
sections are named by their opening words.

## Open

### Dashes (title, intro, notes, surface heat loss)

- Spaced hyphens stand in for dashes: the title ("Level 0 - the spherical
  cow"), the intro ("all 4 phases of matter -"), the time-derivative note
  ("fluid flows - all of which") and "That's again a lot - so". Use an em
  dash or a comma, consistently.

### Heat source ("For the final step before we can assemble…")

- You could say what `r_b` means: the radius holding about 95% of the power,
  where the flux has fallen to about 5% of its peak (`e⁻³`).

### Simulation setup ("Finally we come to building our numerical simulation…")

- **`ρ(T)` dropped:** the steady-state equation reads `−v ∂h/∂y = ∇·(k∇T)`.
  It should be `−ρ(T) v ∂h/∂y = ∇·(k∇T)`.
- **Boundary-condition sign (physics):** with `z` pointing into the plate,
  the outward normal is `−ẑ`, so the general BC gives
  `+k ∂T/∂z = h(T−T_env) − q''_S`, not `−k ∂T/∂z`. Sanity check: under the
  torch, T drops with depth (`∂T/∂z < 0`), and the right-hand side is
  negative there.
- "and explicit heat loss and boundary source terms" appears twice, once
  before the steady-state equation and once after it.
- **Domain truncation:** the plate is semi-infinite in z but also infinite in
  x and y. A mesh has to stop somewhere, so it needs far-field conditions
  (T → T_env, or zero flux on the symmetry plane `x = 0` if you mesh only
  half). Worth a sentence.
- **Galerkin plus advection:** at welding speeds the Péclet number is large.
  Plain Galerkin oscillates unless the mesh is fine or you add upwinding
  (SUPG). "Elliptic" is still right, but FEM readers will look for this.

### Parameters ("To start we'll model autogenous TIG welding…")

- Missing values: the travel speed `v` (the key one: it sets the shape of
  the weld pool), and `T_env`.
- `r_b = 3 mm` for a tight arc is plausible but on the narrow side. It
  means σ ≈ 1.2 mm, a bit below the smallest σ that Tsai and Eagar measured
  (about 1.5–1.6 mm for short arcs, at 100 A), and σ grows with current.
  For a tight arc at 150 A, σ ≈ 1.5–2 mm gives `r_b ≈ 3.7–5 mm`. Check
  which convention your 3 mm source uses.
- The AISI 1018 property list leaves out the latent heat `L_f`, which the
  enthalpy model needs.

### Still to write (from your TODO)

- Material property plots (if needed).
- The results.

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
- `L_f` now sits on "latent heat of fusion".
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
  (Pavelic/Goldak convention), not σ.
- η is now described as a fraction.
- The FEM setup (bead on plate, steady state, Galerkin) is described.
