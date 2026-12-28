# Review comments: color

What remains for jef to write or decide. Mechanical fixes (typos, grammar,
math markup, LaTeX slips) are applied directly and not listed. Spaced hyphens
are deliberate and not flagged. Last pass: 2026-12-28.

## Open

### To correct

- **History footnote, "so little precise quantitative data":** the biology was
  missing, but the perceptual data was careful and quantitative. XYZ was
  built on measured color matches (Wright, Guild, 1920s), not surveys.
- **Widget caption, `L-(L+M)`:** taken literally this is `-M`. The surround is
  an average, so `L-(L+M)/2`, and the same for `S`.

### To consider

- **`Q` or `R`:** `D` is built from responses `R`, but the three signals are
  written `L, M, S`, defined earlier as the excitations `Q_T`.
- **"Missing something important":** the weak red-green signal is partly real,
  because L and M overlap so much. The better evidence that something is
  missing is how large `k` must be: the green dip needs `k` above about 0.71,
  while Croner & Kaplan (1995) report an average near 0.55.
- **History footnote, opponent idea:** Lab was not inspired by cells, but it was
  inspired by opponency. Hering proposed red-green and blue-yellow pairs from
  perception in the 19th century, and Adams built on that. This would
  strengthen the point: perception found the structure first.
- **`S - (L + M)`:** S cones have their own dedicated wiring, so the simple
  center-surround picture is weakest here. A footnote would cover it.
- **`L + M`, "yellow region":** the peak is yellow-green, near 555 nm.
- **Lab has no math:** every other step has an equation. One line for `a*`
  would show the shared shape.
- **Cone list:** the widget draws L in red, but its peak is yellow-green. Red is
  signalled by L responding more than M.
- **Spectrum:** adding fields does not by itself mean intensities add. They do
  for ordinary incoherent light, and the RGB sum relies on it.
- **First definition:** still left at "NOT the full story". Colors with no
  single wavelength (magenta, white, brown) would show why.
- **RGB matching, gamut:** described, but the word is not given.
- **Matcher caption:** when a target is out of range, the target and clipped
  swatches often look the same, because the reader's screen clips both.
- **Rods and amacrine cells:** a clause each saying they are left out.

## Resolved

- Title and description written; all six captions written.
- M-field is now B-field, matching the diagram.
- Cone peaks corrected to 570/540/440 nm.
- The 7/10, 2/10, 1/10 example is in intensities, matching the widget.
- The logarithm is replaced by the cone excitation `Q_T`, with the
  Naka-Rushton response in a footnote (zero, saturation and log limits).
- The matrix equation uses `Q_T`; negative `P_C` and their meaning are covered.
- The duplicate top heading is gone, and `I(λ)` is no longer normalized.
- Metamers are named, the laser exception is stated, and the source spectra
  "can differ significantly".
- The cell list is down to the four that matter, with equations for the
  bipolar signal and the firing rate.
- Lab is the destination of the retina section.
- `L + M` now comes from a pooled center, and the surround always subtracts.
- Glutamate is only the photoreceptor's signal to the bipolar cell, and
  voltage is separated from spikes.
- The uniform patch pays off: the same light everywhere leaves a difference
  between cone types.
- The retina section has its own opening and ends on a definition; the
  perception bullet is gone from the intro.
- The `k` factors for the `L` and `S` centers use the surround average.
- The final definition includes brightness.
- The `L + M` factor is right, and all captions are written.
- Lab: the retina is offered as a justification, with a footnote saying it was
  not the inspiration. The gradient praise now singles out OKLab.
- History footnote: Hunter Lab and CIELAB both trace back to Adams (1942).
