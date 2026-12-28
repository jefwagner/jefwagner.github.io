# Color post: data and conventions

Behind the widgets in `content/posts/color/`. `sim/color/export.py` writes
`color-data.json`; `sim/color/wave_svg.py` draws `em-wave.svg` and
`sim/color/wiring_svg.py` draws `retina-wiring.svg`.

```text
uv run sim/color/export.py            # download, verify sha256, write the JSON
uv run sim/color/export.py --check    # compare the committed JSON with the source
uv run sim/color/wave_svg.py          # redraw the diagrams
uv run sim/color/wiring_svg.py
```

## Sources

All tables come from colour-science/colour, commit
`fd4f08c8e08baed1349a73abf05ec7eac24debd4`, copied unchanged. The original
publications were not opened; the citations are the ones that package gives.

| Data | In the package | Cited there as | Grid |
|---|---|---|---|
| L, M, S cones, 2° | `colorimetry/datasets/cmfs.py` | Stockman & Sharpe (2000), via CVRL | 390-830 nm, 1 nm |
| CRT primaries | `characterisation/datasets/displays/crt/primaries.py`, "Typical CRT Brainard 1997" | Machado (2010) | 380-780 nm, 5 nm |
| LCD primaries | `characterisation/datasets/displays/lcd/primaries.py`, "Apple Studio Display" | Fairchild & Wyble (1998); Machado (2010) | 380-780 nm, 5 nm |
| Cones to CIE 2015 2° XYZ | `colorimetry/transformations.py` | CVRL | 3x3 matrix |

- Cone units: linear energy, each curve scaled to a peak of 1. Peaks: L 570,
  M 543, S 442 nm.
- LCD and CRT units: relative power; only the shapes matter here.
- Idealized, not measured: LEDs are Gaussians at 630/525/465 nm, FWHM
  20/35/25 nm; lasers are single lines at 638/520/450 nm.
- Not used: the Zenodo set of 29 LED spectra (record 4051012) has no stated
  license.
- Not checked: cvrl.org was unreachable from the container, so the cone table
  has not been compared with the original.

## Conventions

- Integrals are sums on a 1 nm grid, 390-830 nm. Display spectra are
  interpolated linearly to it and are zero beyond 780 nm.
- White is 1 unit of power per nm. Each light source is scaled so that white
  needs P_R = P_G = P_B = 1.
- Single-wavelength and band targets have total power 100 (`LINE_POWER`), only
  so that their P values land near 1. Blackbodies average 1 per nm.
- In the cone widget the spectrum's total power is the intensity slider, 0 to
  1, so each bar is at most 1.
- Center-surround widget: `D = center - k * surround`, each side the mean of
  its cone types' excitations `Q` for a single wavelength of unit power. It
  uses `Q` for the response `R` (proportional in dim light), not
  Naka-Rushton. The rest rate (40/s) and gain (80/s per unit of `D`) are
  made up for illustration, not measured. Its curves are cone differences, not
  the perceptual (hue cancellation) curves, whose red-green one is also
  reddish at short wavelengths; here `L - M` is almost zero there.
- "Not reproducible" means some P is below zero by more than rounding (1e-9
  of the largest).

## Swatch colors

Cones to CIE 2015 XYZ (above), then XYZ to linear sRGB (IEC 61966-2-1), clip
negative channels to zero, scale by the brightest channel, apply the sRGB
curve. sRGB is defined with the 1931 observer, so using 2015 XYZ is an
approximation. No white adaptation: equal-energy white looks slightly pink
next to a D65 screen white.

Clipping was chosen over desaturating, which turned deep reds pink. Two
swatches shown together share one brightness scale. In the wavelength widget
the color below 390 nm is held at its 390 nm value and the fade to black at
both ends is for looks, not a sensitivity curve.

## License notice for the copied tables

```text
Copyright 2013 Colour Developers

Redistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this list of conditions and the following disclaimer.

2. Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following disclaimer in the documentation and/or other materials provided with the distribution.

3. Neither the name of the copyright holder nor the names of its contributors may be used to endorse or promote products derived from this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS “AS IS” AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE
```
