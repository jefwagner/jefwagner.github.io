# Review comments: color

What remains for jef to write or decide. Mechanical fixes (typos, grammar,
math fences and inline-math backticks, LaTeX slips, `math = true`) were applied
2026-12-24 and are not listed. Two of those to glance at: `R_R` in the RGB
vector became `P_R`, and `==` became `=` with parentheses around the matrices.
Spaced hyphens are deliberate and not flagged.

## Open

### Physics and biology to check

- **Interaction of light with photoreceptors, cone list:** L-cones do not peak
  at red/orange. In the Stockman & Sharpe (2000) 2° cone fundamentals (energy
  units) they peak at 570 nm, which is yellow-green; M peaks at 543 nm (green)
  and S at 442 nm (blue-violet). L and M
  overlap heavily, so "red" is signalled by L responding more than M, not by L
  alone. That also sets up the opponency section.
- **Spectrum, amplitude vs intensity:** the text goes from fractions of the
  total *amplitude* to `I(λ)` as *intensity*. Intensity goes as amplitude
  squared, so the 7/10, 2/10, 1/10 example should be one or the other. The
  linearity argument is about fields; intensities add only when
  the sources are incoherent (true for ordinary light, but it is an extra step,
  and the RGB sum relies on it).
- **Spectrum, normalization:** normalizing `I(λ)` to 1 discards the overall
  brightness, but the cone response `R_T` later depends on it. Say which `I(λ)`
  is meant there.
- **Cone response equation:** the logarithm is an approximation over a middle
  range; real cones saturate at high intensity, and `ln` goes to minus infinity
  in the dark. Much of the eye's range also comes from adaptation, not the
  response curve alone. The argument of `ln` needs a reference intensity to be
  dimensionless.
- **RGB matching:** nothing says the solution can have negative `P_C`. For many
  spectra (most single wavelengths, for example) it does, and a real
  display cannot make that color. This is the idea of a gamut, and it limits
  "Color is a combination of red, green, and blue lights".
- **Source footnote:** "spectral responses" reads as a detector property; these
  are emission spectra.
- **Center-Surround, two descriptions disagree:** the opening says bipolar cells
  receive a signal from neighboring *bipolar cells*; the subsection says the
  inhibition is the average of neighboring *photoreceptors*. The second is
  closer: the surround is carried mostly by horizontal cells, which are never
  named.
- **Uniform patch vs center-surround:** the model has every cell in the patch
  seeing the same spectrum. If center and surround pool the same cone types, a
  uniform patch largely cancels. A color signal survives when they weight cone
  types differently (L center, M surround). This may be the key link between
  the two halves of "Center-Surround and Color Opponency".
- **Heading, "Lab color space":** CIELAB is not a direct model of the retinal
  signals. It is an empirical space built from XYZ with a cube root, not a log.
  Its a*/b* axes are opponent-like, but differ from the cone-opponent axes
  (L-M and S-(L+M)). Worth deciding which one the section is headed for.

### From the figures (2026-12-24)

- **Captions:** six are marked `TODO: jef writes this`.
- **B or M:** the diagram labels the magnetic field B; the text writes
  "M-field".
- **Wave builder:** its spectrum bars are intensity (amplitude squared), while
  the 7/10, 2/10, 1/10 example in the text is in amplitudes.
- **Cone widget:** its bars are the integral before the logarithm, `e^{R_T}`
  in the matrix equation, not `R_T`. The caption should say so.
- **RGB matching, stronger than the note above:** with the measured CRT and
  LCD data, *every* wavelength from 390 to 750 nm needs a negative `P_C`.
  With three lasers, only the three laser wavelengths don't.
- **RGB matcher swatches:** when a target is out of range, the target and
  clipped swatches often look the same, because the reader's own screen clips
  the target too. Worth a sentence in the caption.

### Gaps and structure

- **Front matter:** title is still a TODO, and the description reads as a
  placeholder.
- **`# Color` heading:** the page template already prints the title as the top
  heading, so this will show as a second one. Drop it once the title is set.
- **Intro:** the fourth bullet promises a section on perception and illusions;
  there is no section or stub for it yet.
- **Sinusoidal Wave:** the first definition is left at "NOT the full story".
  Colors with no single wavelength (magenta, white, brown) would show why.
- **RGB matching:** two different spectra that give the same three responses
  look identical (metamers). The text uses this without naming it, and it is
  what makes the matrix problem meaningful.
- **RGB matching:** the section ends at the definition of `X_TC`, without
  saying the matrix is inverted to get `P_C`, or what follows from it.
- **Notation:** `R` is both a response (`R_T`) and the red channel (`P_R`,
  `ω_R`), and `X` may collide with CIE XYZ if that appears later.
- **Rods:** never mentioned. One clause saying they are ignored would do.
- **Color opponency, opening:** its first two sentences nearly repeat the
  opening of the RGB section, so it does not say what is new: the step from
  cone responses to signals sent to the brain.
- **Center-Surround and Color Opponency:** stops after the bipolar cells.
  Color opponency, the ganglion cells and the quantitative model promised in
  the opening are still to be written.

## Resolved
