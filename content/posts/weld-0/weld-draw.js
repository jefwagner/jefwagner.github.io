// Drawing for the weld-0 figures: pure functions of (ctx, size, data, theme),
// with no DOM access, so tests can run them in node. Lengths in mm, T in K.
// Page plumbing (canvas, theme, resize, data loading) is in weld-page.js.
//
// A grid is {u0, du, nu, w0, dw, nw, t}: t[j * nu + i] is T at u0 + i*du
// (screen-horizontal) and w0 + j*dw. Grids are half-planes, x >= 0.

export const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

// Heat ramp from T_env to boiling, lightness rising throughout; anything
// above boiling is one flat colour outside the ramp.
const RAMP = [
  [293, [43, 27, 32]], [800, [104, 31, 28]], [1200, [160, 48, 26]],
  [1787, [228, 104, 28]], [2400, [247, 168, 58]], [3133, [253, 234, 164]],
];
export const T_BOIL = 3133;
export const BOIL_RGB = [178, 160, 255];

export function heatRgb(t) {
  if (t > T_BOIL) return BOIL_RGB;
  for (let i = 1; i < RAMP.length; i++) {
    const [b, cb] = RAMP[i];
    if (t <= b || i === RAMP.length - 1) {
      const [a, ca] = RAMP[i - 1];
      const f = Math.min(1, Math.max(0, (t - a) / (b - a)));
      return ca.map((c, k) => Math.round(c + f * (cb[k] - c)));
    }
  }
}

export const css = (rgb, a = 1) => `rgba(${rgb.join(",")},${a})`;

/** Bilinear T at (u, w); clamped to the grid. */
export function sample(g, u, w) {
  const x = Math.min(g.nu - 1.000001, Math.max(0, (u - g.u0) / g.du));
  const y = Math.min(g.nw - 1.000001, Math.max(0, (w - g.w0) / g.dw));
  const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j;
  const k = j * g.nu + i;
  return (1 - b) * ((1 - a) * g.t[k] + a * g.t[k + 1])
    + b * ((1 - a) * g.t[k + g.nu] + a * g.t[k + g.nu + 1]);
}

/** Marching squares: line segments [u1, w1, u2, w2] where T = level. */
export function contour(g, level) {
  const out = [];
  for (let j = 0; j < g.nw - 1; j++) {
    for (let i = 0; i < g.nu - 1; i++) {
      const k = j * g.nu + i;
      const c = [g.t[k], g.t[k + 1], g.t[k + g.nu + 1], g.t[k + g.nu]];
      const p = [[0, 0], [1, 0], [1, 1], [0, 1]], hit = [];
      for (let e = 0; e < 4; e++) {
        const a = c[e], b = c[(e + 1) % 4];
        if ((a > level) !== (b > level)) {
          const f = (level - a) / (b - a), q = p[(e + 1) % 4];
          hit.push(g.u0 + (i + p[e][0] + f * (q[0] - p[e][0])) * g.du,
                   g.w0 + (j + p[e][1] + f * (q[1] - p[e][1])) * g.dw);
        }
      }
      for (let h = 0; h + 3 < hit.length; h += 4) out.push(hit.slice(h, h + 4));
    }
  }
  return out;
}

/** Colour image of the grid window [u1,u2] x [w1,w2], `n` pixels per mm. */
export function image(g, win, n, colour, makeCanvas) {
  const [u1, u2, w1, w2] = win;
  const nx = Math.max(1, Math.round((u2 - u1) * n));
  const ny = Math.max(1, Math.round((w2 - w1) * n));
  const c = makeCanvas(nx, ny), x = c.getContext("2d");
  const im = x.createImageData(nx, ny);
  for (let j = 0, p = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++, p += 4) {
      const t = sample(g, u1 + (i + 0.5) / nx * (u2 - u1),
                       w1 + (j + 0.5) / ny * (w2 - w1));
      const [r, gr, b] = colour(t);
      im.data[p] = r; im.data[p + 1] = gr; im.data[p + 2] = b; im.data[p + 3] = 255;
    }
  }
  x.putImageData(im, 0, 0);
  return c;
}

/** Affine map (u, w) mm -> screen: origin + u*(ux,uy) + w*(wx,wy). */
export const affine = (ox, oy, ux, uy, wx, wy) => {
  const f = (u, w) => [ox + u * ux + w * wx, oy + u * uy + w * wy];
  f.m = [ox, oy, ux, uy, wx, wy];
  return f;
};

export function paint(ctx, img, win, map) {
  const [ox, oy, ux, uy, wx, wy] = map.m, [u1, u2, w1, w2] = win;
  const a = (u2 - u1) / img.width, b = (w2 - w1) / img.height;
  ctx.save();
  ctx.transform(ux * a, uy * a, wx * b, wy * b,
                ox + u1 * ux + w1 * wx, oy + u1 * uy + w1 * wy);
  ctx.drawImage(img, 0, 0);
  ctx.restore();
}

export function strokeSegments(ctx, segs, map, { colour, width = 1.5, dash = [] }) {
  ctx.save();
  ctx.lineCap = dash.length ? "butt" : "round";
  ctx.beginPath();
  // join segments into runs, so dashes flow along the line
  for (const run of chain(segs)) {
    run.forEach(([u, w], i) => (i ? ctx.lineTo : ctx.moveTo).call(ctx, ...map(u, w)));
  }
  ctx.setLineDash(dash);
  ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.lineJoin = "round";
  ctx.stroke();
  ctx.restore();
}

export function chain(segs) {
  const key = (u, w) => `${u.toFixed(5)},${w.toFixed(5)}`, at = new Map();
  segs.forEach((s, i) => {
    for (const k of [key(s[0], s[1]), key(s[2], s[3])]) {
      at.set(k, [...(at.get(k) ?? []), i]);
    }
  });
  const used = new Set(), runs = [];
  const walk = (run) => {
    for (;;) {
      const [u, w] = run[run.length - 1], k = key(u, w);
      const i = (at.get(k) ?? []).find((n) => !used.has(n));
      if (i === undefined) return run;
      used.add(i);
      const s = segs[i];
      run.push(key(s[0], s[1]) === k ? [s[2], s[3]] : [s[0], s[1]]);
    }
  };
  segs.forEach((s, i) => {
    if (used.has(i)) return;
    used.add(i);
    const run = walk([[s[0], s[1]], [s[2], s[3]]]);
    runs.push(walk(run.reverse()));
  });
  return runs;
}

const clipTo = (ctx, win, map, draw) => {
  const [u1, u2, w1, w2] = win;
  ctx.save();
  ctx.beginPath();
  [[u1, w1], [u2, w1], [u2, w2], [u1, w2]].forEach((p, i) =>
    (i ? ctx.lineTo : ctx.moveTo).call(ctx, ...map(...p)));
  ctx.closePath(); ctx.clip();
  draw();
  ctx.restore();
};

const LIQ = "#FFFFFF", HALO = "rgba(0,0,0,0.55)";

function meltLines(ctx, g, map, data) {
  const liq = contour(g, data.T_L), sol = contour(g, data.T_S);
  strokeSegments(ctx, liq, map, { colour: HALO, width: 3.5 });
  strokeSegments(ctx, sol, map, { colour: LIQ, width: 1, dash: [3, 3] });
  strokeSegments(ctx, liq, map, { colour: LIQ, width: 1.5 });
}

export function text(ctx, s, x, y, { colour, size = 12, align = "left",
                                     base = "alphabetic", weight = "" }) {
  ctx.font = `${weight} ${size}px ${ctx.fontFamily ?? FONT}`.trim();
  ctx.fillStyle = colour; ctx.textAlign = align; ctx.textBaseline = base;
  ctx.fillText(s, x, y);
}

/** Horizontal temperature key with melting and boiling marks. */
export function colourBar(ctx, x, y, w, tMax, data, theme) {
  const h = 10, X = (t) => x + (t - 293) / (tMax - 293) * w;
  for (let i = 0; i < w; i++) {
    ctx.fillStyle = css(heatRgb(293 + (i + 0.5) / w * (tMax - 293)));
    ctx.fillRect(x + i, y, 1.5, h);
  }
  const mark = (t, label, align) => {
    ctx.fillStyle = theme.fg;
    ctx.fillRect(X(t) - 0.5, y - 3, 1, h + 6);
    text(ctx, label, X(t), y + h + 15, { colour: theme.muted, size: 11, align });
  };
  if (X(data.T_L) - x > 60) text(ctx, "293 K", x, y + h + 15, { colour: theme.muted, size: 11 });
  mark(data.T_L, "melts", "center");
  mark(T_BOIL, "boils", "center");
  if (x + w - X(T_BOIL) > 62) text(ctx, `${Math.round(tMax)} K`, x + w, y + h + 15,
       { colour: theme.muted, size: 11, align: "right" });
}

// ---------------------------------------------------------------------------
// 3D cutaway. The block is cut along x = 0: the front face is the y-z plane,
// the top face runs back in x. Screen x is -y, so metal moves left to right.

export function cutawayLayout(w, h) {
  const span = Math.min(50, Math.max(26, w / 12.5));   // mm of travel shown
  const back = 11, deep = 9, skew = [-0.38, -0.5];
  const yMax = Math.min(14, span * 0.36), yMin = yMax - span;
  const s = (w - 16) / (span + back * -skew[0]);
  const ox = 8 + back * -skew[0] * s, oy = Math.max(74, 5.2 * s) + back * 0.5 * s;
  const front = affine(ox + yMax * s, oy, -s, 0, 0, s);
  const top = affine(ox + yMax * s, oy, -s, 0, skew[0] * s, skew[1] * s);
  const bottom = oy + deep * s;
  return { s, yMin, yMax, back, deep, front, top, bottom,
           chart: { x: 46, y: bottom + 66, w: w - 60,
                    h: Math.max(60, h - bottom - 66 - 36) } };
}

/** The part that never changes: temperatures, melt lines, torch, key. */
export function drawCutawayBase(ctx, w, h, data, theme, makeCanvas) {
  const L = cutawayLayout(w, h), { yMin, yMax, back, deep } = L;
  const { top, side } = data.grids;
  const tw = [yMin, yMax, 0, back], sw = [yMin, yMax, 0, deep];
  // upstream end face: at the ambient end of the ramp
  ctx.beginPath();
  [L.top(yMax, 0), L.top(yMax, back)].forEach((p, i) =>
    (i ? ctx.lineTo : ctx.moveTo).call(ctx, ...p));
  const [bx, by] = L.top(yMax, back);
  ctx.lineTo(bx, by + deep * L.s); ctx.lineTo(...L.front(yMax, deep));
  ctx.closePath(); ctx.fillStyle = css(heatRgb(293)); ctx.fill();
  const n = 2.5 * L.s;
  paint(ctx, image(top, tw, n, heatRgb, makeCanvas), tw, L.top);
  paint(ctx, image(side, sw, n, heatRgb, makeCanvas), sw, L.front);
  clipTo(ctx, tw, L.top, () => meltLines(ctx, top, L.top, data));
  clipTo(ctx, sw, L.front, () => meltLines(ctx, side, L.front, data));
  // edges
  ctx.strokeStyle = theme.muted; ctx.lineWidth = 1;
  ctx.beginPath();
  const edge = (...ps) => ps.forEach((p, i) =>
    (i ? ctx.lineTo : ctx.moveTo).call(ctx, ...p));
  edge(L.front(yMin, 0), L.front(yMin, deep), L.front(yMax, deep),
       L.front(yMax, 0), L.front(yMin, 0), L.top(yMin, back),
       L.top(yMax, back), L.front(yMax, 0));
  edge(L.top(yMax, back), [bx, by + deep * L.s], L.front(yMax, deep));
  ctx.stroke();
  // torch: electrode tip and arc, cut along the same plane
  const [cx, cy] = L.front(0, 0), s = L.s, r = data.params.rb_mm * s;
  const gap = 3 * s, g = ctx.createLinearGradient(0, cy - gap, 0, cy);
  g.addColorStop(0, css(BOIL_RGB, 0.75)); g.addColorStop(1, css(BOIL_RGB, 0.12));
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(cx - 0.4 * s, cy - gap);
  ctx.lineTo(cx + 0.4 * s, cy - gap); ctx.lineTo(cx + r, cy);
  ctx.lineTo(cx - r, cy); ctx.fill();
  ctx.fillStyle = theme.muted;
  ctx.beginPath(); ctx.moveTo(cx, cy - gap);
  const e = 1.2 * s, eTop = Math.min(cy - gap - e * 2 - 4, 22);
  ctx.lineTo(cx + e, cy - gap - e * 2); ctx.lineTo(cx + e, eTop);
  ctx.lineTo(cx - e, eTop); ctx.lineTo(cx - e, cy - gap - e * 2); ctx.fill();
  text(ctx, "torch (fixed)", cx + e + 6, eTop + 10, { colour: theme.fg });
  // direction of travel
  const [ax] = L.front(yMin, 0), ay = L.bottom + 14;
  ctx.strokeStyle = ctx.fillStyle = theme.fg; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(ax - 46, ay); ctx.lineTo(ax - 8, ay); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax - 9, ay - 4);
  ctx.lineTo(ax - 9, ay + 4); ctx.fill();
  text(ctx, `metal, ${data.params.v_mm_s} mm/s`, ax - 52, ay + 4,
       { colour: theme.fg, align: "right" });
  // key, tucked under the block on the left
  colourBar(ctx, 12, L.bottom + 10, Math.min(190, w * 0.42), data.pool.peak, data, theme);
  return L;
}

/** Position (mm) of the followed point after `time` seconds; loops. */
export function followed(L, data, time) {
  const span = L.yMax - L.yMin;
  return L.yMax - (((time * data.params.v_mm_s) % span) + span) % span;
}

export function drawCutawayMoving(ctx, L, data, theme, time, depth) {
  const y0 = followed(L, data, time), gap = 5;
  const first = L.yMin + ((((y0 - L.yMin) % gap) + gap) % gap);
  const side = data.grids.side;
  ctx.save();
  // ticks along the cut edge and dots on both faces, all moving at v
  for (let y = first; y < L.yMax; y += gap) {
    ctx.strokeStyle = "rgba(255,255,255,0.75)"; ctx.lineWidth = 1;
    const a = L.front(y, 0), b = L.front(y, 0.7);
    ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b);
    const c = L.front(y, L.deep), d = L.front(y, L.deep - 0.7);
    ctx.moveTo(...c); ctx.lineTo(...d); ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    ctx.strokeStyle = HALO;
    for (const [map, rows] of [[L.top, [2, 5, 8]], [L.front, [1.5, 4, 6.5]]]) {
      for (const w of rows) {
        const [px, py] = map(y, w);
        ctx.beginPath(); ctx.arc(px, py, 1.7, 0, 7); ctx.fill(); ctx.stroke();
      }
    }
  }
  const [px, py] = L.front(y0, depth);
  ctx.beginPath(); ctx.arc(px, py, 5.5, 0, 7);
  ctx.fillStyle = theme.link; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = "#FFFFFF"; ctx.stroke();
  ctx.restore();

  // thermal cycle of the followed point; t = 0 as it passes under the torch
  const { x, y, w, h } = L.chart, v = data.params.v_mm_s;
  const X = (yy) => x + (L.yMax - yy) / (L.yMax - L.yMin) * w;
  const tTop = Math.ceil(data.pool.peak / 500) * 500;
  const Y = (t) => y + h - t / tTop * h;
  ctx.fillStyle = theme.raised;
  ctx.fillRect(x, Y(data.T_L), w, Math.max(1.5, Y(data.T_S) - Y(data.T_L)));
  ctx.lineWidth = 1;
  for (let t = 0; t <= tTop; t += 1000) {
    ctx.strokeStyle = theme.border;
    ctx.beginPath(); ctx.moveTo(x, Y(t)); ctx.lineTo(x + w, Y(t)); ctx.stroke();
    text(ctx, String(t), x - 6, Y(t) + 4, { colour: theme.muted, size: 11, align: "right" });
  }
  for (const [t, label, dash] of [[data.T_L, "melts", []], [T_BOIL, "boils", [4, 4]]]) {
    ctx.save(); ctx.setLineDash(dash); ctx.strokeStyle = theme.muted;
    ctx.beginPath(); ctx.moveTo(x, Y(t)); ctx.lineTo(x + w, Y(t)); ctx.stroke();
    ctx.restore();
    text(ctx, label, x + w, Y(t) - 4, { colour: theme.muted, size: 11, align: "right" });
  }
  for (let s = Math.ceil(-L.yMax / v / 5) * 5; s <= -L.yMin / v; s += 5) {
    text(ctx, String(s), X(-s * v), y + h + 15,
         { colour: theme.muted, size: 11, align: "center" });
  }
  text(ctx, "T (K)", x - 38, y - 8, { colour: theme.fg });
  text(ctx, "t (s)", x + w, y + h + 30, { colour: theme.fg, align: "right" });
  const line = (to, colour, width) => {
    ctx.beginPath();
    for (let yy = L.yMax; yy > to; yy -= 0.2) ctx.lineTo(X(yy), Y(sample(side, yy, depth)));
    ctx.lineTo(X(to), Y(sample(side, to, depth)));
    ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.lineJoin = "round"; ctx.stroke();
  };
  line(L.yMin, theme.muted, 1);
  line(y0, theme.link, 2);
  const T = sample(side, y0, depth);
  ctx.beginPath(); ctx.arc(X(y0), Y(T), 4.5, 0, 7);
  ctx.fillStyle = theme.link; ctx.fill();
  const flip = X(y0) > x + w * 0.75;
  text(ctx, `${Math.round(T)} K`, X(y0) + (flip ? -9 : 9), Math.max(Y(T) - 8, y + 4),
       { colour: theme.fg, align: flip ? "right" : "left", weight: "600" });
  return { y: y0, T };
}

// ---------------------------------------------------------------------------
// Flat slices, and the virtual cut-and-etch

export function slicesLayout(w, h) {
  const u = [-10, 20], pad = 30, s = (w - pad - 10) / (u[1] - u[0]);
  // view: name, grid, horizontal range, vertical range, mirrored axis
  const half = Math.min(6, (h - 130) / s / 3.05), deep = half;
  let y = 22;
  const views = [];
  const add = (name, grid, hr, vr, mapOf, H) => {
    views.push({ name, grid, hr, vr, x: pad + (hr[0] - u[0]) * s, y,
                 w: (hr[1] - hr[0]) * s, h: H * s, map: mapOf(y) });
    y += H * s + 26;
  };
  const X = (q) => pad + (q - u[0]) * s;
  // horizontal coordinate is -y for the first two, x for the cross-section
  add("top, z = 0", "top", u, [-half * 0.85, half * 0.85],
      (o) => affine(X(0), o + half * 0.85 * s, -s, 0, 0, s), half * 1.7);
  add("side, x = 0", "side", u, [0, deep * 0.7],
      (o) => affine(X(0), o, -s, 0, 0, s), deep * 0.7);
  add("cross", "cross", [-10, 10], [0, deep * 0.7],
      (o) => affine(X(0), o, s, 0, 0, s), deep * 0.7);
  const narrow = w < 480;
  return { s, views, narrow, bar: narrow ? y + 14 : y - 6 };
}

/** Draw one half-plane grid on both sides of its symmetry line. */
function mirrored(ctx, g, view, colour, makeCanvas, lines) {
  const { map, hr, vr, grid } = view, [ox, oy, ux, uy, wx, wy] = map.m;
  const wrap = grid === "top"
    ? [[map, [-hr[1], -hr[0], 0, vr[1]]],
       [affine(ox, oy, ux, uy, -wx, -wy), [-hr[1], -hr[0], 0, vr[1]]]]
    : grid === "side" ? [[map, [-hr[1], -hr[0], 0, vr[1]]]]
      : [[map, [0, hr[1], 0, vr[1]]],
         [affine(ox, oy, -ux, -uy, wx, wy), [0, hr[1], 0, vr[1]]]];
  const img = image(g, wrap[0][1], 2.5 * Math.abs(ux), colour, makeCanvas);
  for (const [m, win] of wrap) {
    paint(ctx, img, win, m);
    clipTo(ctx, win, m, () => lines(m));
  }
}

const frame = (ctx, v, theme) => {
  ctx.strokeStyle = theme.border; ctx.lineWidth = 1;
  ctx.strokeRect(v.x, v.y, v.w, v.h);
};

function scaleBar(ctx, x, y, s, mm, theme) {
  ctx.fillStyle = theme.fg;
  ctx.fillRect(x - mm * s, y, mm * s, 2);
  text(ctx, `${mm} mm`, x - mm * s / 2, y + 16, { colour: theme.fg, align: "center" });
}

export function drawSlices(ctx, w, h, data, theme, makeCanvas) {
  const L = slicesLayout(w, h);
  for (const v of L.views) {
    const g = data.grids[v.grid];
    mirrored(ctx, g, v, heatRgb, makeCanvas, (m) => meltLines(ctx, g, m, data));
    frame(ctx, v, theme);
    const name = v.grid === "cross" ? `cross-section, y = ${data.y_cut} mm` : v.name;
    text(ctx, name, v.x, v.y - 6, { colour: theme.fg });
  }
  // line key and scale: beside the cross-section, or below it when narrow
  const c = L.views[2], x = L.narrow ? 30 : c.x + c.w + 12;
  const ky = L.narrow ? c.y + c.h + 12 : c.y + 8;
  const sx = L.narrow ? x + 86 : x, sy = L.narrow ? ky : ky + 18;
  text(ctx, "liquidus", x + 28, ky + 4, { colour: theme.fg });
  text(ctx, "solidus", sx + 28, sy + 4, { colour: theme.fg });
  ctx.strokeStyle = theme.fg; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(x, ky); ctx.lineTo(x + 22, ky); ctx.stroke();
  ctx.save(); ctx.setLineDash([3, 3]); ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + 22, sy); ctx.stroke();
  ctx.restore();
  scaleBar(ctx, w - 10, c.y + c.h - 18, L.s, 5, theme);
  colourBar(ctx, 30, L.bar, Math.min(420, w - 40), data.pool.peak, data, theme);
  return L;
}

/** Temperature and position under screen point (px, py), or null. */
export function probe(L, data, px, py) {
  for (const v of L.views) {
    if (px < v.x || px > v.x + v.w || py < v.y || py > v.y + v.h) continue;
    const [ox, oy, ux, , , wy] = v.map.m;
    const u = (px - ox) / ux, q = (py - oy) / wy, g = data.grids[v.grid];
    const cross = v.grid === "cross" || v.grid === "peak";
    const T = sample(g, cross ? Math.abs(u) : u, Math.abs(q));
    const pos = cross ? { x: u, z: q } : v.grid === "top" ? { x: q, y: u } : { y: u, z: q };
    return { T, pos, px, py };
  }
  return null;
}

export function drawProbe(ctx, w, p, theme) {
  const where = Object.entries(p.pos)
    .map(([k, v]) => `${k} ${(Math.abs(v) < 0.05 ? 0 : v).toFixed(1)}`).join(", ");
  const lines = [`${Math.round(p.T)} K`, `${where} mm`];
  ctx.font = `12px ${ctx.fontFamily ?? FONT}`;
  const bw = Math.max(...lines.map((s) => ctx.measureText(s).width)) + 16, bh = 40;
  const x = p.px + 12 + bw > w ? p.px - 12 - bw : p.px + 12;
  const y = p.py - bh - 8 < 0 ? p.py + 12 : p.py - bh - 8;
  ctx.fillStyle = theme.bg; ctx.strokeStyle = theme.muted; ctx.lineWidth = 1;
  ctx.fillRect(x, y, bw, bh); ctx.strokeRect(x, y, bw, bh);
  text(ctx, lines[0], x + 8, y + 16, { colour: theme.fg, weight: "600" });
  text(ctx, lines[1], x + 8, y + 32, { colour: theme.muted });
  ctx.beginPath(); ctx.arc(p.px, p.py, 3.5, 0, 7);
  ctx.strokeStyle = "#FFFFFF"; ctx.lineWidth = 2; ctx.stroke();
}

// Etched-steel greys for unmelted metal; the fusion zone keeps the melt hue.
export const ZONES = [
  { name: "fusion zone", rgb: [228, 104, 28] },
  { name: "partly melted", rgb: [247, 190, 120] },
  { name: "heat-affected zone", rgb: [92, 99, 112] },
  { name: "base metal", rgb: [168, 174, 184] },
];

export function zoneOf(t, data) {
  return t >= data.T_L ? 0 : t >= data.T_S ? 1 : t >= data.T_A1 ? 2 : 3;
}

export function etchLayout(w, h) {
  const X = 9, s = (w - 20) / (2 * X);
  const deep = Math.min(7, (h - 100) / s);
  const v = { grid: "peak", hr: [-X, X], vr: [0, deep], x: 10, y: 40,
              w: 2 * X * s, h: deep * s, map: affine(10 + X * s, 40, s, 0, 0, s) };
  return { s, views: [v], legend: 40 + deep * s + 20 };
}

export function drawEtch(ctx, w, h, data, theme, makeCanvas) {
  const L = etchLayout(w, h), v = L.views[0], { s } = L, g = data.grids.peak;
  mirrored(ctx, g, v, (t) => ZONES[zoneOf(t, data)].rgb, makeCanvas, (m) => {
    strokeSegments(ctx, contour(g, data.T_L), m, { colour: "#2B1B20", width: 1.5 });
    strokeSegments(ctx, contour(g, data.T_A1), m, { colour: "#2B1B20", width: 1 });
  });
  frame(ctx, v, theme);
  // pool width above, depth on the centreline
  const [cx, cy] = v.map(0, 0), hw = data.pool.width / 2 * s, d = data.pool.depth * s;
  ctx.strokeStyle = theme.fg; ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx - hw, cy - 10); ctx.lineTo(cx + hw, cy - 10);
  for (const q of [-hw, hw]) { ctx.moveTo(cx + q, cy - 15); ctx.lineTo(cx + q, cy - 2); }
  ctx.stroke();
  text(ctx, `${data.pool.width.toFixed(1)} mm`, cx, cy - 18, { colour: theme.fg, align: "center" });
  ctx.strokeStyle = "#2B1B20";
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy + d);
  ctx.moveTo(cx - 5, cy + d); ctx.lineTo(cx + 5, cy + d); ctx.stroke();
  const inside = hw > 80;
  text(ctx, `${data.pool.depth.toFixed(1)} mm`, inside ? cx + 6 : cx, cy + (inside ? d / 2 + 4 : d + 16),
       { colour: inside ? "#2B1B20" : "#FFFFFF", align: inside ? "left" : "center" });
  // legend, two per row when narrow
  const cols = w < 480 ? 2 : 4, cw = (w - 20) / cols;
  ZONES.forEach((z, i) => {
    const x = 10 + (cols === 2 ? i >> 1 : i) * cw, y = L.legend + (cols === 2 ? i % 2 : 0) * 20;
    ctx.fillStyle = css(z.rgb); ctx.fillRect(x, y - 9, 12, 12);
    text(ctx, z.name, x + 18, y + 1, { colour: theme.fg });
  });
  return L;
}
