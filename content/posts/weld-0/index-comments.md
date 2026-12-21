# Review comments: Physically Modeling Welding: Level 0

What remains for jef to write or decide. Mechanical fixes (typos, grammar,
inline-math backticks, `k(t)` → `k(T)`, the variable list as a table with
units) were applied 2026-12-21 and are not listed. The post has no headings
yet, so sections are named by their opening words.

## Open

### Front matter

- `description` is still the placeholder.

### First simplifications ("Now the first set of simplifications")

- "infinitely long linearly symmetric joint": probably means translational
  symmetry along y (a uniform cross-section). "Linearly symmetric" isn't a
  standard term.

### Heat equation ("Using these next simplifications…")

- "Using these next simplifications we can now model the process using the
  heat equation to model…" repeats "using" and "model".
- `𝐧` in the boundary condition isn't defined (the outward unit normal). It
  could be a row in the variable table.

### Thermal-expansion note ("If we properly treated thermal expansion…")

- `𝐮` isn't defined.
- The real catch with keeping `ρ(T)`: a uniform `𝐮 = −v ŷ` together with a
  varying density breaks mass conservation. The error is the size of the
  thermal expansion (a few percent), which supports "doesn't hurt", but you
  could say that this is the approximation being made.

### Enthalpy and melting ("The material specific enthalpy…")

- "the latent heat of fusion across the melt range `L_f`": the symbol sits on
  "melt range" instead of "latent heat".
- **Smoothstep (math):** cubic smoothstep `3s² − 2s³` is C¹, not twice
  differentiable: its second derivative jumps at the ends (6 at `s = 0`).
  Quintic smootherstep `6s⁵ − 15s⁴ + 10s³` is C². C¹ may be enough, since it
  already gives a continuous effective heat capacity. Either fix the claim or
  switch to the quintic.

### Surface heat loss ("The heat loss through the surface…")

- "simple conductive heat loss" (just before the equation) still says
  "conductive", while the text after it says "convective" heat transfer
  coefficient. The two should match.
- "That's again a lot - so": a spaced hyphen standing in for a dash. The
  intro ("all 4 phases of matter -") and the time-derivative note ("fluid
  flows - all of which") do the same. Use an em dash or a comma,
  consistently.

### Still to write (from your TODO)

- The heat source model (a Gaussian surface flux? a Goldak double
  ellipsoid?) and its parameters.
- The AISI 1018 property curves.
- The domain, mesh and solver: a summary of the FEM setup.
- The results.

## Resolved

- Intro: "physic-y" is now "physics-y", and the goal (a numerical
  simulation) is stated up front.
- Level 0 simplifications: all bullets now use "Ignore…".
- `ρ(T)` versus "ignore thermal expansion": explained in a note (one point
  left open above).
- Advection term: now `∂h/∂t − v ∂h/∂y`, with `v` defined.
- Steady state versus `∂/∂t`: a note explains why it stays in.
- "where" now leads into the variable list.
- Variable list: "implicit function" removed, "torch frame" made consistent,
  and units given (which separates `Q_S` from `q''_S`).
- Liquid fraction: smoothstep chosen (see the open point on its smoothness).
- The duplicate material-property list moved into the TODO.
- `h` notation overlap: kept on purpose, and acknowledged in the text.
- "conductance": now an "effective convective heat transfer coefficient".
- "Using these next set of simplifications": fixed.
