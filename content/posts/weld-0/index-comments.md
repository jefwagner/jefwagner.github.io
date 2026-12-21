# Review comments: Physically Modeling Welding: Level 0

What remains for jef to write or decide. Mechanical fixes (typos, grammar,
inline-math backticks, LaTeX slips, units set upright, the variable list as a
table with units, the Gaussian switched from σ to the arc radius `r_b`) were
applied 2026-12-21 and are not listed. The post has no headings yet, so
sections are named by their opening words. Spaced hyphens are deliberate and
not flagged (`notes/post-conventions.md`).

## Open

### Parameters ("To start we'll model autogenous TIG welding…")

- No value for `T_env` (room temperature, about 293 K?).
- Optional: `h_c^eff = 25 W/(m²·K)` is low near the pool, where radiation
  alone is worth about 100–200 W/(m²·K) at about 1800 K. A rough estimate
  puts all surface losses at about 1% of the 1260 W absorbed, so it hardly
  matters at Level 0. One sentence saying so would close the gap for expert
  readers.

### Material properties ("For the material properties…")

- The AISI 1018 values or curves still need to be written (TODO).

### Numerical method (simulation setup, "This is an elliptic boundary value problem…")

- **Advection and stability:** at 2 mm/s the mesh Péclet number
  `Pe_h = v·h/(2α)` stays below about 1 everywhere: about 0.4 at 5 mm in
  the cold far field, about 0.7 at 0.5 mm in the mushy zone, where `c_eff`
  lowers `α`. So plain Galerkin should be fine. Check `Pe_h` per element
  after the first run. A sentence saying why there's no stabilization would
  pre-empt FEM readers. SUPG would be needed only for faster processes.
- **Weak form:** keep the advection term as `ρ v ∂h(T)/∂y` with `h(T)`
  evaluated directly, not `ρ c_eff ∂T/∂y`. Otherwise an under-resolved
  mushy zone silently loses latent heat.
- **Nonlinear solve:** start from a constant-property linear solve, then
  run Newton with `k(T)`, `h(T)`, ramping `P` or `L_f` if Newton stalls.
- **Domain truncation:** the post doesn't say where the mesh stops or what
  the far-field conditions are. Rosenthal's `exp(−v(R+ξ)/2α)/R` sets the
  sizes (`2α/v ≈ 7–14 mm`):
  - upstream (+y, inflow): a few cm, Dirichlet `T_env`;
  - sides and depth: about 5+ cm;
  - downstream (−y): longest, about 10+ cm, because the wake decays only as
    `1/R`; natural (zero-conductive-flux) outflow condition;
  - symmetry plane `x = 0`, meshed for `x ≥ 0` only;
  - mesh graded from about 0.25–0.5 mm near the source, with one refinement
    as a convergence check (pool width and depth).
- **Package:** NGSolve (Netgen/OCC meshing, built-in Newton) or FEniCSx.
  Say which one, once chosen.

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
