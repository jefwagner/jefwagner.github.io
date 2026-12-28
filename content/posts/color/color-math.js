// Colour arithmetic for the color post's widgets: no DOM, no drawing.
//
// Spectra are arrays of power per nm on a 1 nm grid, GRID.lo to GRID.hi, the
// range of the cone data. Integrals are sums over that grid. Data and
// conventions: notes/color-data.md.

export const GRID = { lo: 390, hi: 830 };
const N = GRID.hi - GRID.lo + 1;

/** Power of a single-wavelength or band target, where white has 1 per nm. */
export const LINE_POWER = 100;

// Linear sRGB from CIE XYZ (IEC 61966-2-1).
const XYZ_TO_SRGB = [[3.2406, -1.5372, -0.4986], [-0.9689, 1.8758, 0.0415],
                     [0.0557, -0.2040, 1.0570]];

export const apply = (m, v) => m.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]);

export function inverse(m) {
  const [[a, b, c], [d, e, f], [g, h, i]] = m;
  const A = e * i - f * h, B = f * g - d * i, C = d * h - e * g;
  const det = a * A + b * B + c * C;
  return [[A, c * h - b * i, b * f - c * e], [B, a * i - c * g, c * d - a * f],
          [C, b * g - a * h, a * e - b * d]].map((r) => r.map((x) => x / det));
}

// --- spectra ---------------------------------------------------------------

/** All the power at one wavelength (rounded to the grid). */
export function line(nm, power = 1) {
  const s = new Array(N).fill(0);
  const i = Math.round(nm) - GRID.lo;
  if (i >= 0 && i < N) s[i] = power;
  return s;
}

/** Gaussian of the given total power; fwhm 0 is a single wavelength. */
export function band(centre, fwhm, power = 1) {
  if (!(fwhm > 0)) return line(centre, power);
  const k = 4 * Math.LN2 / fwhm ** 2;
  const s = Array.from({ length: N }, (_, i) => Math.exp(-k * (GRID.lo + i - centre) ** 2));
  const sum = s.reduce((a, b) => a + b, 0);
  return s.map((x) => x * power / sum);
}

export const equalEnergy = () => new Array(N).fill(1);

/** Planck's law, scaled to an average of 1 per nm. */
export function blackbody(kelvin) {
  const s = Array.from({ length: N }, (_, i) => {
    const m = (GRID.lo + i) * 1e-9;
    return m ** -5 / Math.expm1(1.438776877e-2 / (m * kelvin));
  });
  const mean = s.reduce((a, b) => a + b, 0) / N;
  return s.map((x) => x / mean);
}

/** One column of a {start, step, values} table on the grid: linear between
 *  its points, zero outside them. */
function resample(t, col) {
  return Array.from({ length: N }, (_, i) => {
    const x = (GRID.lo + i - t.start) / t.step, j = Math.floor(x), f = x - j;
    if (x < 0 || x > t.values.length - 1) return 0;
    return t.values[j][col] * (1 - f) + (f ? t.values[j + 1][col] * f : 0);
  });
}

// --- cones and light sources -------------------------------------------------

/** Integral of I times S_T for T = L, M, S: the response before the log. */
export function cones(d, spectrum) {
  const r = [0, 0, 0];
  spectrum.forEach((p, i) => {
    if (p) for (let t = 0; t < 3; t++) r[t] += p * d.lms[i][t];
  });
  return r;
}

/** Unpack color-data.json. Each source's three spectra are scaled so that
 *  P = (1, 1, 1) matches equal-energy white. */
export function build(json) {
  const { cones: c } = json;
  if (c.start !== GRID.lo || c.step !== 1 || c.values.length !== N) {
    throw new Error("color-data.json: unexpected cone table");
  }
  const d = { lms: c.values, toXYZ: json.lms_to_xyz, sources: {} };
  const white = cones(d, equalEnergy());
  const raw = {
    crt: ["CRT", [0, 1, 2].map((k) => resample(json.crt, k))],
    lcd: ["LCD", [0, 1, 2].map((k) => resample(json.lcd, k))],
    led: ["LED (idealized)", [[630, 20], [525, 35], [465, 25]].map(([w, f]) => band(w, f))],
    laser: ["laser", [638, 520, 450].map((w) => line(w)), true],
  };
  for (const [key, [name, omega, lines = false]] of Object.entries(raw)) {
    const columns = omega.map((o) => cones(d, o));
    const X = [0, 1, 2].map((t) => columns.map((col) => col[t]));
    const w = apply(inverse(X), white);
    const scaled = omega.map((o, k) => o.map((x) => x * w[k]));
    const matrix = X.map((row) => row.map((x, k) => x * w[k]));
    d.sources[key] = { name, lines, omega: scaled, matrix, inverse: inverse(matrix) };
  }
  return d;
}

/** The P_R, P_G, P_B whose mix gives the same cone integrals. */
export const solve = (source, lms) => apply(source.inverse, lms);

/** Cone integrals of the mix P. */
export const respond = (source, p) => apply(source.matrix, p);

/** True where a value is negative beyond rounding. */
export function negative(p) {
  const top = Math.max(...p.map(Math.abs));
  return p.map((x) => x < -1e-9 * top);
}

/** P against wavelength for a single-wavelength light of LINE_POWER. */
export function spectralCurves(d, source) {
  return d.lms.map((s) => solve(source, s.map((x) => x * LINE_POWER)));
}

// --- approximate screen colours ----------------------------------------------

/** Linear sRGB for cone integrals; channels may be negative. */
export const toLinear = (d, lms) => apply(XYZ_TO_SRGB, apply(d.toXYZ, lms));

/** Clip negative channels: the usual way to put a colour the screen can't
 *  make on it. (Desaturating instead turned deep reds pink.) */
export const intoGamut = (rgb) => rgb.map((x) => Math.max(0, x));

const encode = (x) => (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055);
export const css = (rgb) => `rgb(${rgb.map((x) => Math.round(255 * encode(Math.min(1, Math.max(0, x))))).join(",")})`;

/** CSS colours for lights shown side by side, on one brightness scale set by
 *  the brightest channel among them. */
export function swatches(d, lights) {
  const rgb = lights.map((lms) => intoGamut(toLinear(d, lms)));
  const top = Math.max(...rgb.flat());
  return rgb.map((c) => css(top > 0 ? c.map((x) => x / top) : [0, 0, 0]));
}

/** Screen colour of single-wavelength lights mixed with the given powers, at
 *  full brightness; black when all are 0. */
export function mixColour(d, wavelengths, powers) {
  const lms = [0, 1, 2].map((t) =>
    wavelengths.reduce((s, nm, i) => s + powers[i] * d.lms[nm - GRID.lo][t], 0));
  return swatches(d, [lms])[0];
}

/** Linear sRGB of a pure spectral colour at full brightness. Below the cone
 *  data (390 nm) the colour at 390 nm is held: display only. */
export function spectral(d, nm) {
  const i = Math.min(N - 1, Math.max(0, Math.round(nm) - GRID.lo));
  const rgb = intoGamut(toLinear(d, d.lms[i])), top = Math.max(...rgb);
  return rgb.map((x) => x / top);
}

const smooth = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

/** Spectral colour that fades to black at 380 and 750 nm. The fade is for
 *  looks, not a sensitivity curve. */
export function spectralFaded(d, nm) {
  const f = smooth((nm - 380) / 45) * smooth((750 - nm) / 70);
  return spectral(d, nm).map((x) => x * f);
}

// --- center and surround ------------------------------------------------------

/** Cone types (0 L, 1 M, 2 S) pooled by the center and by the surround. */
export const WIRINGS = {
  same: ["L center, L surround", [0], [0]],
  lm: ["L center, L+M surround", [0], [0, 1]],
  ml: ["M center, L+M surround", [1], [0, 1]],
  s: ["S center, L+M surround", [2], [0, 1]],
  sum: ["L+M center, L+M surround", [0, 1], [0, 1]],
};

/** Illustrative spike rates, per second: at rest, and gained per unit of D. */
export const REST = 40, GAIN = 80;

/** D = center - k * surround, and the ON and OFF rates, for one wavelength of
 *  unit power. lit: which parts the light falls on. Responses are taken as
 *  proportional to the cone excitations (the dim-light limit). */
export function centreSurround(d, wiring, lit, nm, k) {
  const q = d.lms[nm - GRID.lo], [, inner, outer] = WIRINGS[wiring];
  const mean = (types) => types.reduce((s, t) => s + q[t], 0) / types.length;
  const centre = lit.centre ? mean(inner) : 0, surround = lit.surround ? mean(outer) : 0;
  const D = centre - k * surround;
  return { centre, surround, D, on: Math.max(0, REST + GAIN * D), off: Math.max(0, REST - GAIN * D) };
}

/** centreSurround() at every wavelength from 390 to 750 nm. */
export const centreSurroundCurves = (d, wiring, lit, k) =>
  Array.from({ length: 361 }, (_, i) => centreSurround(d, wiring, lit, GRID.lo + i, k));

// --- waves -------------------------------------------------------------------

/** Relative intensities (amplitude squared) summing to 1, or all 0. */
export function intensities(amplitudes) {
  const sq = amplitudes.map((a) => a * a), sum = sq.reduce((a, b) => a + b, 0);
  return sq.map((x) => (sum > 0 ? x / sum : 0));
}

/** Sum of cosines at x nm from the point where all crests line up. */
export function wave(wavelengths, amplitudes, x) {
  return wavelengths.reduce((s, w, i) => s + amplitudes[i] * Math.cos(2 * Math.PI * x / w), 0);
}
