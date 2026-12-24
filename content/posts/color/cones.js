// An adjustable spectrum against the three cone sensitivities.
import { drawCones } from "./color-draw.js";
import { band, cones } from "./color-math.js";
import { canvasIn, controls, loadData, slider } from "./color-page.js";

export default async function mount(el) {
  const d = await loadData();
  if (el.clientWidth < 505) el.style.height = "600px";     // panels stack
  const s = { centre: 580, width: 40, intensity: 1 };
  let redraw = () => {};
  const rows = controls(el);
  const set = (key) => (v) => { s[key] = v; redraw(); };
  slider(rows, "center", { min: 390, max: 750, value: s.centre, unit: " nm" }, set("centre"));
  slider(rows, "width", { min: 0, max: 200, step: 5, value: s.width, unit: " nm" }, set("width"));
  slider(rows, "intensity", { min: 0, max: 1, step: 0.05, value: s.intensity, digits: 2 }, set("intensity"));
  ({ redraw } = canvasIn(el, (ctx, w, h, theme) => {
    ctx.clearRect(0, 0, w, h);
    const shape = band(s.centre, s.width);
    const response = cones(d, shape).map((x) => x * s.intensity);
    return drawCones(ctx, w, h, d, shape, s.intensity, response, theme);
  }));
}
