// Match a chosen spectrum with red, green and blue lights.
import { drawMatch } from "./color-draw.js";
import { band, blackbody, cones, equalEnergy, line, LINE_POWER, respond, solve, swatches }
  from "./color-math.js";
import { canvasIn, choice, controls, loadData, slider, sourceOptions } from "./color-page.js";

const TARGETS = {
  single: ["single wavelength", (s) => line(s.nm, LINE_POWER)],
  band: ["band", (s) => band(s.nm, s.width, LINE_POWER)],
  white: ["equal-energy white", equalEnergy],
  k2800: ["blackbody, 2800 K", () => blackbody(2800)],
  k6500: ["blackbody, 6500 K", () => blackbody(6500)],
};

/** Everything the drawing needs for one target and source. */
export function match(d, key, settings, sourceKey) {
  const target = TARGETS[key][1](settings), source = d.sources[sourceKey];
  const lms = cones(d, target), p = solve(source, lms);
  const clipped = respond(source, p.map((x) => Math.max(0, x)));
  return { target, source, lms, p, clipped, colours: swatches(d, [lms, clipped]) };
}

export default async function mount(el) {
  const d = await loadData();
  if (el.clientWidth < 505) el.style.height = "760px";     // panels stack
  const s = { nm: 500, width: 60 };
  let target = "band", source = "crt", redraw = () => {};
  const rows = controls(el);
  choice(rows, "target", Object.entries(TARGETS).map(([k, [name]]) => [k, name]), target,
         (key) => { target = key; fit(); redraw(); });
  const nm = slider(rows, "center", { min: 390, max: 750, value: s.nm, unit: " nm" },
                    (v) => { s.nm = v; redraw(); });
  const width = slider(rows, "width", { min: 5, max: 200, step: 5, value: s.width, unit: " nm" },
                       (v) => { s.width = v; redraw(); });
  choice(rows, "source", sourceOptions(d), source, (key) => { source = key; redraw(); });
  function fit() {
    nm.show(target === "single" || target === "band");
    width.show(target === "band");
  }
  fit();
  ({ redraw } = canvasIn(el, (ctx, w, h, theme) => {
    ctx.clearRect(0, 0, w, h);
    return drawMatch(ctx, w, h, match(d, target, s, source), theme);
  }));
}
