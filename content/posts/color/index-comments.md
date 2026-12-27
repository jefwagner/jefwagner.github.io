# Review comments: color

What remains for jef to write or decide. Mechanical fixes (typos, grammar,
math markup, LaTeX slips) are applied directly and not listed. Spaced hyphens
are deliberate and not flagged. Last pass: 2026-12-27.

## Open

### To correct

- **Three structures, the `k` factors:** `D` uses the *average* over the
  surround, and an even L and M surround averages to `(L + M)/2`. So:
  - `L` center: `D = L - k(L + M)/2 = (1 - k/2) L - (k/2) M`, not
    `(1 - k) L - k M`. As written, `k = 1` leaves `-M` alone and no
    difference at all; with the average it leaves `(L - M)/2`.
  - `S` center: `S - k(L + M)/2`.
  - `L + M` center: `(1 - k)(L + M)/2`; right up to the factor of 2.

  The widget already uses the averages.
- **Final definition:** it leaves out the brightness signal `L + M`, one of the
  three just listed. Without it, orange and brown are the same color, and so
  are white and gray. Include it, or say the definition is of hue only.
- **`L*a*b*`, "physically motivated justification":** too strong. CIELAB was
  fitted to perceptual data, starting from XYZ rather than cones. What it
  shares with the retina is the shape: compress, then take differences.
  OKLab is a closer match: cone-like values, cube root, then differences.
- **"These spaces" and gradients:** CIELAB gradients are known for blues
  drifting to purple; OKLab was designed partly to fix that. The praise fits
  OKLab better than both.

### To consider

- **`Q` or `R`:** `D` is built from responses `R`, but the three signals are
  written `L, M, S`, defined earlier as the excitations `Q_T`.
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

### Still to write

- **Center-surround widget caption:** still marked `TODO: jef writes this`. Worth
  saying there: the spike rates are illustrative, and the widget uses the cone
  excitation `Q` in place of the response `R`.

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
