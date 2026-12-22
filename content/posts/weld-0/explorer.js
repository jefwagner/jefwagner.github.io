// Pool shape over precomputed runs in power, speed and arc radius.
import { canvasIn, readTheme } from "./weld-page.js";
import { css, T_BOIL, text } from "./weld-draw.js";

/** Pool edge [y, half-width] points. The square of the half-width is close to
 *  linear in y near the rounded ends, so interpolate that, not the width. */
export function outline(half, y0, dy) {
  const q = half.map((h) => h * h), on = half.flatMap((h, i) => (h > 0 ? [i] : []));
  if (on.length < 2) return [];
  const a = on[0], b = on[on.length - 1], end = (i, j) => Math.min(1, q[i] / Math.max(q[j] - q[i], 1e-9));
  const pts = [], at = (i, f, sq) => pts.push([y0 + (i + f) * dy, Math.sqrt(Math.max(0, sq))]);
  const fa = end(a, a + 1), fb = end(b, b - 1);
  for (let k = 0; k < 8; k++) at(a, -fa * (1 - k / 8), q[a] * k / 8);
  for (let i = a; i < b; i++) {
    for (let k = 0; k < 4; k++) at(i, k / 4, q[i] + (q[i + 1] - q[i]) * k / 4);
  }
  for (let k = 0; k <= 8; k++) at(b, fb * k / 8, q[b] * (1 - k / 8));
  return pts;
}

/** Draw run r: top-surface outline above, centreline depth below. */
export function drawExplorer(ctx, w, h, d, r, theme) {
  const yMax = 9, span = 34, s = Math.min((w - 20) / span, (h - 110) / 16);
  const X = (y) => 10 + (yMax - y) * s, mid = 26 + 5.5 * s, edge = mid + 5.5 * s + 40;
  const fill = (pts, base, both) => {
    ctx.beginPath();
    pts.forEach(([y, q]) => ctx.lineTo(X(y), base + q * s));
    if (both) [...pts].reverse().forEach(([y, q]) => ctx.lineTo(X(y), base - q * s));
    ctx.closePath(); ctx.fillStyle = css([228, 104, 28]); ctx.fill();
  };
  const edgeOf = outline(r.half, d.y0, d.dy);
  const depth = r.deep.flatMap((q, i) => (q > 0 ? [[d.y0 + i * d.dy, q]] : []));
  if (edgeOf.length) {               // the side view shares the pool's ends
    depth.unshift([edgeOf[0][0], 0]); depth.push([edgeOf[edgeOf.length - 1][0], 0]);
  }
  ctx.strokeStyle = theme.border; ctx.lineWidth = 1;
  ctx.strokeRect(10, mid - 5.5 * s, span * s, 11 * s);
  ctx.strokeRect(10, edge, span * s, 5 * s);
  fill(edgeOf, mid, true); fill(depth, edge, false);
  // arc radius on the surface
  ctx.save(); ctx.setLineDash([4, 4]); ctx.strokeStyle = theme.fg;
  ctx.beginPath(); ctx.arc(X(0), mid, r.rb * 1e3 * s, 0, 7); ctx.stroke(); ctx.restore();
  text(ctx, "top", 10, mid - 5.5 * s - 6, { colour: theme.fg });
  text(ctx, "side", 10, edge - 6, { colour: theme.fg });
  ctx.fillStyle = theme.fg; const bx = 10 + span * s;
  ctx.fillRect(bx - 5 * s, edge - 16, 5 * s, 2);
  text(ctx, "5 mm", bx - 5 * s - 6, edge - 11, { colour: theme.fg, align: "right" });
  const by = edge + 5 * s + 20, f = (v) => v.toFixed(1);
  text(ctx, `peak ${Math.round(r.peak)} K${r.peak > T_BOIL ? " (above boiling)" : ""}`,
       10, by, { colour: theme.fg, weight: "600" });
  text(ctx, r.width ? `pool ${f(r.width)} × ${f(r.depth)} × ${f(r.length)} mm (w × d × l)` : "no melting",
       10, by + 18, { colour: theme.fg });
}

export default async function mount(el) {
  const res = await fetch(new URL("weld-sweep.json", import.meta.url));
  if (!res.ok) throw new Error(`weld-sweep.json: HTTP ${res.status}`);
  const d = await res.json(), pick = { P: 1800, v: 0.002, rb: 0.004 };
  const rows = document.createElement("div");
  Object.assign(rows.style, { display: "grid", gap: "0.25rem" });
  let redraw = () => {};
  for (const [key, name, unit, k] of [["P", "power", "W", 1], ["v", "speed", "mm/s", 1e3],
                                      ["rb", "arc radius", "mm", 1e3]]) {
    const values = [...new Set(d.runs.map((r) => r[key]))].sort((a, b) => a - b);
    const label = document.createElement("label"), input = document.createElement("input");
    const out = document.createElement("output"), title = document.createElement("span");
    label.className = "widget-controls";
    title.textContent = name; title.style.width = "10ch";
    out.style.minWidth = "9ch"; input.style.minWidth = "0";
    Object.assign(input, { type: "range", min: 0, max: values.length - 1, step: 1,
                           value: values.indexOf(pick[key]) });
    const show = () => {
      pick[key] = values[input.value];
      out.textContent = `${+(pick[key] * k).toFixed(1)} ${unit}`;
      redraw();
    };
    input.addEventListener("input", show);
    label.append(title, input, out); rows.append(label); show();
  }
  if (el.clientWidth < 480) el.style.height = "400px";
  el.append(rows);
  ({ redraw } = canvasIn(el, "Melt pool shape for the chosen settings", (ctx, w, h) => {
    const r = d.runs.find((q) => ["P", "v", "rb"].every((key) => q[key] === pick[key]));
    ctx.clearRect(0, 0, w, h);
    drawExplorer(ctx, w, h, d, r, readTheme());
  }));
}
