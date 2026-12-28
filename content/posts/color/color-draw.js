// Canvas drawing for the color post's widgets. Every function takes a 2D
// context, a size in CSS px, state and theme; no DOM, so node can test it.
import { css, GRID, mixColour, negative, REST, spectral, spectralFaded, wave, WIRINGS } from "./color-math.js";

/** R, G, B lights and L, M, S cones. Each also has its own dash pattern and
 *  letter, because red and green are close for some colour-blind readers. */
export const HUES = ["#D03B3B", "#2CA463", "#2F5FD0"];
const DASH = [[], [7, 4], [2, 3]];

/** Horizontal span of the wavelength widget, nm. */
export const WAVE_SPAN = 3000;
/** Horizontal span of the wave builder, nm. */
export const SUM_SPAN = 6000;

export const num = (x, digits = 2) => {
  const s = Math.abs(x).toFixed(digits);
  return (x < 0 && Number(s) !== 0 ? "\u2212" : "") + s;
};

export function text(ctx, s, x, y, { colour, align = "left", weight = "400", size = 12 }) {
  ctx.font = `${weight} ${size}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
  ctx.fillStyle = colour; ctx.textAlign = align; ctx.textBaseline = "alphabetic";
  ctx.fillText(s, x, y);
}

function stroke(ctx, points, colour, width = 2, dash = []) {
  ctx.save();
  ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.lineJoin = "round"; ctx.setLineDash(dash);
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke(); ctx.restore();
}

function area(ctx, points, base, colour, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha; ctx.fillStyle = colour; ctx.beginPath();
  ctx.moveTo(points[0][0], base);
  points.forEach(([x, y]) => ctx.lineTo(x, y));
  ctx.lineTo(points[points.length - 1][0], base);
  ctx.closePath(); ctx.fill(); ctx.restore();
}

/** Two boxes: side by side when wide, stacked on a phone. */
export function split(w, h, right, below) {
  if (w >= 480) {
    return [{ x: 0, y: 0, w: w - right, h }, { x: w - right, y: 0, w: right, h }];
  }
  return [{ x: 0, y: 0, w, h: h - below }, { x: 0, y: h - below, w, h: below }];
}

const PAD = { l: 38, r: 10, t: 24, b: 36 };

/** Frame for a plot against wavelength; returns the two scales. */
function frame(ctx, box, y0, y1, ticks, theme, { title, xLabel = true, digits = 1 }) {
  const l = box.x + PAD.l, r = box.x + box.w - PAD.r;
  const t = box.y + PAD.t, b = box.y + box.h - (xLabel ? PAD.b : 10);
  const X = (nm) => l + (nm - 390) / 360 * (r - l);
  const Y = (v) => b - (v - y0) / (y1 - y0) * (b - t);
  for (const v of ticks) {
    stroke(ctx, [[l, Y(v)], [r, Y(v)]], theme.border, 1);
    text(ctx, num(v, digits), l - 6, Y(v) + 4, { colour: theme.muted, align: "right", size: 11 });
  }
  if (y0 <= 0) stroke(ctx, [[l, Y(0)], [r, Y(0)]], theme.muted, 1);
  if (xLabel) {
    for (const nm of [400, 500, 600, 700]) {
      stroke(ctx, [[X(nm), b], [X(nm), b + 4]], theme.muted, 1);
      text(ctx, String(nm), X(nm), b + 16, { colour: theme.muted, align: "center", size: 11 });
    }
    text(ctx, "wavelength (nm)", (l + r) / 2, b + 31, { colour: theme.muted, align: "center", size: 11 });
  }
  if (title) text(ctx, title, box.x + 4, box.y + 14, { colour: theme.fg, weight: "600" });
  return { X, Y, l, r, t, b };
}

/** Round tick step giving about n ticks over a span. */
export function step(span, n = 5) {
  const raw = span / n, p = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 5, 10].map((k) => k * p).find((s) => s >= raw - 1e-12);
}
const ticksFor = (lo, hi, s) => {
  const out = [];
  for (let i = Math.ceil(lo / s - 1e-9); i * s <= hi + 1e-9; i++) out.push(i * s);
  return out;
};

const visible = (values, f) => {
  const out = [];
  for (let nm = 390; nm <= 750; nm++) out.push(f(nm, values[nm - GRID.lo]));
  return out;
};

/** A signed bar per item, with its letter below the axis and value above. */
function bars(ctx, l, r, Y, values, letters, theme, { digits = 2, y = null, muted = [] } = {}) {
  const slot = (r - l) / values.length, bw = Math.min(28, slot * 0.6);
  const top = y ?? Y(0) + 16;
  values.forEach((v, i) => {
    const x = l + slot * (i + 0.5), a = Math.min(Y(v), Y(0)), height = Math.abs(Y(v) - Y(0));
    ctx.fillStyle = HUES[i]; ctx.fillRect(x - bw / 2, a, bw, height);
    text(ctx, letters[i], x, top, { colour: theme.fg, align: "center", weight: "600" });
    text(ctx, num(v, digits), x, top + 15, { colour: muted[i] ?? theme.fg, align: "center", size: 11 });
  });
  stroke(ctx, [[l, Y(0)], [r, Y(0)]], theme.muted, 1);
}

// --- 1. one wavelength ---------------------------------------------------------

export function drawWavelength(ctx, w, h, d, nm, theme) {
  const rgb = spectralFaded(d, nm);
  const lum = 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  const ink = lum > 0.18 ? "#000000" : "#FFFFFF";     // the better contrast
  ctx.fillStyle = css(rgb); ctx.fillRect(0, 0, w, h);
  const px = w / WAVE_SPAN, mid = h * 0.56, amp = h * 0.22, x0 = 14;
  const pts = [];
  for (let x = 0; x <= w; x++) pts.push([x, mid - amp * Math.cos(2 * Math.PI * (x - x0) / (nm * px))]);
  stroke(ctx, pts, ink, 2.5);
  // crest to crest, starting at the first crest
  const x1 = x0 + nm * px, y = mid - amp - 12;
  stroke(ctx, [[x0, y], [x1, y]], ink, 1.5);
  for (const x of [x0, x1]) stroke(ctx, [[x, y - 5], [x, y + 5]], ink, 1.5);
  text(ctx, `λ = ${nm} nm`, x0, y - 11, { colour: ink, weight: "600", size: 14 });
  const s = 1000 * px, right = w - 14, low = h - 14;
  stroke(ctx, [[right - s, low], [right, low]], ink, 2);
  text(ctx, "1000 nm", right - s - 8, low + 4, { colour: ink, align: "right" });
  return `Sine wave of wavelength ${nm} nm on its approximate spectral color`;
}

// --- 2. adding waves -------------------------------------------------------------

export function drawBuilder(ctx, w, h, d, wavelengths, amplitudes, shares, theme) {
  const boxH = 34, full = h;
  h -= boxH + 26;                      // the mixed colour goes underneath
  const top = { t: 24, b: h * 0.5 - 6 }, mid = (top.t + top.b) / 2 + 4;
  const scale = (top.b - top.t) / 2 / wavelengths.length;
  text(ctx, "sum of the waves", 4, 14, { colour: theme.fg, weight: "600" });
  stroke(ctx, [[0, mid], [w, mid]], theme.border, 1);
  const curve = (ws, as) => {
    const pts = [];
    for (let x = 0; x <= w; x++) pts.push([x, mid - scale * wave(ws, as, (x / w - 0.5) * SUM_SPAN)]);
    return pts;
  };
  stroke(ctx, curve(wavelengths, amplitudes), theme.fg, 2);
  const s = 1000 / SUM_SPAN * w;
  stroke(ctx, [[w - 10 - s, 10], [w - 10, 10]], theme.muted, 2);
  text(ctx, "1000 nm", w - 16 - s, 14, { colour: theme.muted, align: "right", size: 11 });
  const box = { x: 0, y: h * 0.5 + 4, w, h: h * 0.5 - 4 };
  const { X, Y } = frame(ctx, box, 0, 1, [0, 0.5, 1], theme, { title: "spectrum: relative intensity" });
  const bw = Math.min(26, (X(wavelengths[1]) - X(wavelengths[0])) * 0.6);
  wavelengths.forEach((nm, i) => {
    const y = Y(shares[i]);
    ctx.fillStyle = css(spectral(d, nm)); ctx.fillRect(X(nm) - bw / 2, y, bw, Y(0) - y);
    ctx.strokeStyle = theme.muted; ctx.lineWidth = 1; ctx.strokeRect(X(nm) - bw / 2, y, bw, Y(0) - y);
    text(ctx, num(shares[i]), X(nm), y - 5, { colour: theme.fg, align: "center", size: 11 });
  });
  const colour = mixColour(d, wavelengths, shares);
  text(ctx, "approximate color", 4, full - boxH - 8, { colour: theme.fg, weight: "600" });
  ctx.fillStyle = colour; ctx.fillRect(4, full - boxH - 1, w - 8, boxH);
  ctx.strokeStyle = theme.border; ctx.lineWidth = 1; ctx.strokeRect(4, full - boxH - 1, w - 8, boxH);
  return `Sum of five waves, mixed color ${colour}; relative intensity ${wavelengths.map((nm, i) => `${num(shares[i])} at ${nm} nm`).join(", ")}`;
}

// --- 3. cone responses -------------------------------------------------------------

export function drawCones(ctx, w, h, d, spectrum, intensity, response, theme) {
  const [plot, side] = split(w, h, 170, 150);
  const f = frame(ctx, plot, 0, 1.05, [0, 0.5, 1], theme, { title: "cone sensitivity" });
  const top = Math.max(...spectrum), k = top > 0 ? intensity / top : 0;
  const single = spectrum.filter((x) => x > 0).length === 1;
  if (single) {
    const nm = GRID.lo + spectrum.indexOf(top);
    stroke(ctx, [[f.X(nm), f.Y(0)], [f.X(nm), f.Y(intensity)]], theme.fg, 3);
  } else {
    const pts = visible(spectrum, (nm, p) => [f.X(nm), f.Y(p * k)]);
    area(ctx, pts, f.Y(0), theme.fg, 0.18); stroke(ctx, pts, theme.fg, 1.5);
  }
  for (let t = 0; t < 3; t++) {
    stroke(ctx, visible(d.lms, (nm, s) => [f.X(nm), f.Y(s[t])]), HUES[t], 2, DASH[t]);
  }
  [["L", 612, "left"], ["M", 520, "right"], ["S", 462, "left"]].forEach(([s, nm, align], t) => {
    text(ctx, s, f.X(nm) + (align === "left" ? 5 : -5), f.Y(d.lms[nm - GRID.lo][t]) - 3,
         { colour: theme.fg, weight: "700", size: 14, align });
  });
  // bars share the plot's 0 to 1 scale
  const l = side.x + 16, r = side.x + side.w - 8, t = side.y + PAD.t, b = side.y + side.h - PAD.b;
  text(ctx, "∫ I(λ) S(λ) dλ", side.x + 8, side.y + 14, { colour: theme.fg, weight: "600" });
  bars(ctx, l, r, (v) => b - v / 1.05 * (b - t), response, ["L", "M", "S"], theme);
  return `Cone responses before the logarithm: L ${num(response[0])}, M ${num(response[1])}, S ${num(response[2])}`;
}

// --- 4. RGB amounts for pure spectral light -------------------------------------------

/** Where the curve panel puts wavelengths, for dragging the marker. */
export function spectralAt(w, h, x) {
  const [plot] = split(w, h, 150, 150), l = PAD.l, r = plot.w - PAD.r;
  return Math.min(750, Math.max(390, Math.round(390 + (x - l) / (r - l) * 360)));
}

export function drawSpectralRGB(ctx, w, h, curves, nm, theme) {
  const [plot, side] = split(w, h, 150, 150);
  const shown = curves.slice(0, 361).flat();
  const lo = Math.min(...shown), hi = Math.max(...shown), pad = 0.06 * (hi - lo);
  const s = step(hi - lo), digits = s < 0.1 ? 2 : s < 1 ? 1 : 0;
  const y0 = lo - pad, y1 = hi + pad;
  const f = frame(ctx, plot, y0, y1, ticksFor(y0, y1, s), theme, { title: "P for a single wavelength", digits });
  for (let k = 0; k < 3; k++) {
    stroke(ctx, visible(curves, (x, p) => [f.X(x), f.Y(p[k])]), HUES[k], 2, DASH[k]);
    let best = 0;                      // letter each curve at its peak
    for (let i = 0; i <= 360; i++) if (curves[i][k] > curves[best][k]) best = i;
    text(ctx, "RGB"[k], f.X(390 + best) + 12, f.Y(curves[best][k]) + 5, { colour: theme.fg, weight: "700", size: 14 });
  }
  const p = curves[nm - GRID.lo];
  stroke(ctx, [[f.X(nm), f.t], [f.X(nm), f.b]], theme.fg, 1);
  p.forEach((v, k) => {
    ctx.beginPath(); ctx.arc(f.X(nm), f.Y(v), 4.5, 0, 7);
    ctx.fillStyle = HUES[k]; ctx.fill();
    ctx.strokeStyle = theme.bg; ctx.lineWidth = 2; ctx.stroke();
  });
  const wide = side.x > 0, l = side.x + (wide ? 12 : 40), r = side.x + side.w - (wide ? 8 : 40);
  const b = side.y + side.h - PAD.b, t = side.y + PAD.t;
  const Y = wide ? f.Y : (v) => b - (v - y0) / (y1 - y0) * (b - t);
  text(ctx, `at ${nm} nm`, l, side.y + 14, { colour: theme.fg, weight: "600" });
  bars(ctx, l, r, Y, p, ["R", "G", "B"], theme, { y: b + 16 });
  return `At ${nm} nm: P_R ${num(p[0])}, P_G ${num(p[1])}, P_B ${num(p[2])}`;
}

// --- 5. RGB match for any spectrum ------------------------------------------------------

/** One spectrum panel, scaled to fit. parts: [{values, colour, dash}]. */
function spectrumPanel(ctx, box, parts, lines, theme, title, xLabel) {
  const all = parts.flatMap((p) => p.values.slice(0, 361));
  const top = Math.max(...all.map(Math.abs), 1e-12);
  const y0 = Math.min(...all) < -1e-9 * top ? Math.min(...all) / top * 1.05 : 0;
  const f = frame(ctx, box, y0, 1.05, [], theme, { title, xLabel });
  stroke(ctx, [[f.l, f.Y(0)], [f.r, f.Y(0)]], theme.muted, 1);
  parts.forEach(({ values, colour, dash = [] }) => {
    if (lines || values.filter((v) => v !== 0).length === 1) {
      const i = values.findIndex((v) => v !== 0);
      if (i >= 0) stroke(ctx, [[f.X(GRID.lo + i), f.Y(0)], [f.X(GRID.lo + i), f.Y(values[i] / top)]], colour, 4);
      return;
    }
    const pts = visible(values, (nm, v) => [f.X(nm), f.Y(v / top)]);
    area(ctx, pts, f.Y(0), colour, 0.18); stroke(ctx, pts, colour, 1.75, dash);
  });
}

/** m: {target, source, p, colours: [target, clipped mix]}. */
export function drawMatch(ctx, w, h, m, theme) {
  const [plot, side] = split(w, h, 190, 220), half = plot.h / 2;
  const neg = negative(m.p), bad = neg.some(Boolean);
  spectrumPanel(ctx, { ...plot, h: half - 8 }, [{ values: m.target, colour: theme.fg }], false, theme,
                "target spectrum", false);
  spectrumPanel(ctx, { ...plot, y: plot.y + half - 8, h: half + 8 },
                m.source.omega.map((o, k) => ({ values: o.map((x) => x * m.p[k]), colour: HUES[k], dash: DASH[k] })),
                m.source.lines, theme, `${m.source.name}: R, G, B parts`, true);
  const l = side.x + 12, r = side.x + side.w - 8;
  const t = side.y + PAD.t, b = side.y + side.h * 0.5 - 24;
  text(ctx, "P (white = 1, 1, 1)", l, side.y + 14, { colour: theme.fg, weight: "600" });
  const hi = Math.max(...m.p, 0), lo = Math.min(...m.p, 0), span = hi - lo || 1;
  bars(ctx, l, r, (v) => b - (v - lo) / span * (b - t), m.p, ["R", "G", "B"], theme, { y: b + 17 });
  const y = side.y + side.h * 0.5 + 34, gap = 10, sw = (r - l - gap) / 2;
  text(ctx, bad ? "✕ not reproducible" : "✓ reproducible", l, y - 6, { colour: theme.fg, weight: "600" });
  const sh = Math.max(24, Math.min(90, side.y + side.h - y - 40));
  m.colours.forEach((c, i) => {
    const x = l + i * (sw + gap);
    ctx.fillStyle = c; ctx.fillRect(x, y + 4, sw, sh);
    ctx.strokeStyle = theme.border; ctx.lineWidth = 1; ctx.strokeRect(x, y + 4, sw, sh);
    text(ctx, i ? (bad ? "clipped mix" : "RGB mix") : "target", x, y + sh + 19, { colour: theme.fg, size: 11 });
  });
  return `P_R ${num(m.p[0])}, P_G ${num(m.p[1])}, P_B ${num(m.p[2])}: ${bad ? "not reproducible" : "reproducible"}`;
}

// --- 6. center and surround -------------------------------------------------------------

/** Seconds of spike train shown. */
export const TRAIN = 0.5;

/** Height of the curve panel under the patch and the spike trains. */
const CURVES = 216;

/** D against wavelength for the ON cell, mirrored for the OFF cell, over the
 *  center and surround parts it is made from. */
function responseCurves(ctx, y, w, s, r, curves, theme) {
  text(ctx, "D at each wavelength", 4, y + 14, { colour: theme.fg, weight: "600" });
  const styles = {
    on: [theme.fg, 2.5, []], off: [theme.fg, 1.75, [7, 4]],
    centre: [theme.muted, 1.25, []], surround: [theme.muted, 1.25, [2, 3]],
  };
  const key = [["ON", "on", 44], ["OFF", "off", 50], ["center", "centre", 64], ["\u2212k \u00d7 surround", "surround", 104]];
  let x = 4;
  for (const [label, name, wide] of key) {
    stroke(ctx, [[x, y + 29], [x + 18, y + 29]], ...styles[name]);
    text(ctx, label, x + 22, y + 33, { colour: theme.fg, size: 11 });
    x += wide + 8;
  }
  const f = frame(ctx, { x: 0, y: y + 18, w, h: CURVES - 18 }, -1, 1, [-1, 0, 1], theme, { digits: 0 });
  const plot = (name, value) => stroke(ctx, visible(curves, (nm, c) => [f.X(nm), f.Y(value(c))]), ...styles[name]);
  if (s.lit.centre) plot("centre", (c) => c.centre);
  if (s.lit.surround) plot("surround", (c) => -s.k * c.surround);
  plot("off", (c) => -c.D);
  plot("on", (c) => c.D);
  stroke(ctx, [[f.X(s.nm), f.t], [f.X(s.nm), f.b]], theme.fg, 1);
  for (const v of [-r.D, r.D]) {
    ctx.beginPath(); ctx.arc(f.X(s.nm), f.Y(v), 4.5, 0, 7);
    ctx.fillStyle = theme.fg; ctx.fill();
    ctx.strokeStyle = theme.bg; ctx.lineWidth = 2; ctx.stroke();
  }
}

/** s: {wiring, lit, nm, k}; r: the result of centreSurround(); curves: of
 *  centreSurroundCurves(), for the same settings. */
export function drawCentreSurround(ctx, w, h, d, s, r, curves, theme) {
  h -= CURVES;
  responseCurves(ctx, h, w, s, r, curves, theme);
  const wide = w >= 480;
  const field = wide ? { x: 0, w: 230, h } : { x: 0, w, h: 190 };
  const side = wide ? { x: 250, y: 0, w: w - 256 } : { x: 4, y: 200, w: w - 8 };
  const [, inner, outer] = WIRINGS[s.wiring];

  // the patch: a disc and a ring, filled with the light that falls on them
  const cx = field.w / 2, cy = field.h / 2 + 8, R = Math.min(field.w / 2 - 6, field.h / 2 - 18), r0 = R * 0.42;
  const light = css(spectral(d, s.nm));
  text(ctx, "cones and light", 4, 14, { colour: theme.fg, weight: "600" });
  for (const [radius, on] of [[R, s.lit.surround], [r0, s.lit.centre]]) {
    ctx.beginPath(); ctx.arc(cx, cy, radius, 0, 2 * Math.PI);
    ctx.fillStyle = on ? light : "#000000"; ctx.fill();
    ctx.strokeStyle = theme.muted; ctx.lineWidth = 1.5; ctx.stroke();
  }
  const cone = (x, y, t) => {
    ctx.beginPath(); ctx.arc(x, y, 11, 0, 2 * Math.PI);
    ctx.fillStyle = theme.bg; ctx.fill();
    ctx.strokeStyle = HUES[t]; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, "LMS"[t], x, y + 4.5, { colour: theme.fg, align: "center", weight: "700" });
  };
  inner.forEach((t, i) => cone(cx + (i - (inner.length - 1) / 2) * 27, cy, t));
  for (let i = 0; i < 8; i++) {
    const a = Math.PI * (i + 0.5) / 4, q = (R + r0) / 2;
    cone(cx + q * Math.cos(a), cy + q * Math.sin(a), outer[i % outer.length]);
  }

  // the subtraction, as bars on one scale from -1 to 1
  const name = 82, value = 42, l = side.x + name, right = side.x + side.w - value;
  const X = (v) => l + (v + 1) / 2 * (right - l);
  text(ctx, "D = center \u2212 k \u00d7 surround", side.x, side.y + 14, { colour: theme.fg, weight: "600" });
  [["center", r.centre], ["\u2212k \u00d7 surround", -s.k * r.surround], ["D", r.D]].forEach(([label, v], i) => {
    const y = side.y + 28 + i * 26, last = i === 2;
    text(ctx, label, side.x, y + 13, { colour: theme.fg, size: 11, weight: last ? "700" : "400" });
    ctx.fillStyle = last ? theme.fg : theme.muted;
    ctx.fillRect(Math.min(X(0), X(v)), y + 2, Math.abs(X(v) - X(0)), 14);
    text(ctx, num(v), side.x + side.w, y + 13, { colour: theme.fg, align: "right", size: 11, weight: last ? "700" : "400" });
  });
  stroke(ctx, [[X(0), side.y + 24], [X(0), side.y + 104]], theme.muted, 1);

  // spike trains, evenly spaced at each rate
  [["ON cell", r.on], ["OFF cell", r.off]].forEach(([label, rate], i) => {
    const y = side.y + 122 + i * 58, end = side.x + side.w, change = Math.round(rate - REST);
    text(ctx, label, side.x, y + 12, { colour: theme.fg, weight: "600" });
    text(ctx, `${Math.round(rate)} spikes/s, ${change > 0 ? "above rest" : change < 0 ? "below rest" : "at rest"}`,
         end, y + 12, { colour: theme.fg, align: "right", size: 11 });
    stroke(ctx, [[side.x, y + 42], [end, y + 42]], theme.muted, 1.5);
    for (let t = 0.5; t < rate * TRAIN; t++) {
      const x = side.x + t / (rate * TRAIN) * side.w;
      stroke(ctx, [[x, y + 42], [x, y + 21]], theme.fg, 1.5);
    }
  });
  const lit = s.lit.centre ? (s.lit.surround ? "center and surround" : "center only") : s.lit.surround ? "surround only" : "nothing";
  return `${WIRINGS[s.wiring][0]}, ${s.nm} nm light on ${lit}: D ${num(r.D)}, ON ${Math.round(r.on)} and OFF ${Math.round(r.off)} spikes per second`;
}
