// Light a patch of cones and follow the subtraction to the spike rates.
import { drawCentreSurround } from "./color-draw.js";
import { centreSurround, centreSurroundCurves, WIRINGS } from "./color-math.js";
import { canvasIn, choice, controls, loadData, slider } from "./color-page.js";

const LIGHT = {
  both: ["center and surround", { centre: true, surround: true }],
  centre: ["center only", { centre: true, surround: false }],
  surround: ["surround only", { centre: false, surround: true }],
  none: ["nothing (dark)", { centre: false, surround: false }],
};
const options = (o) => Object.entries(o).map(([key, [name]]) => [key, name]);

export default async function mount(el) {
  const d = await loadData();
  if (el.clientWidth < 505) el.style.height = "840px";     // panels stack
  const s = { wiring: "same", lit: LIGHT.both[1], nm: 600, k: 0.9 };
  let redraw = () => {};
  const rows = controls(el);
  choice(rows, "cones", options(WIRINGS), s.wiring, (key) => { s.wiring = key; redraw(); });
  choice(rows, "light on", options(LIGHT), "both", (key) => { s.lit = LIGHT[key][1]; redraw(); });
  slider(rows, "wavelength", { min: 390, max: 750, value: s.nm, unit: " nm" }, (v) => { s.nm = v; redraw(); });
  slider(rows, "k", { min: 0, max: 1, step: 0.05, value: s.k, digits: 2 }, (v) => { s.k = v; redraw(); });
  ({ redraw } = canvasIn(el, (ctx, w, h, theme) => {
    ctx.clearRect(0, 0, w, h);
    return drawCentreSurround(ctx, w, h, d, s, centreSurround(d, s.wiring, s.lit, s.nm, s.k),
                              centreSurroundCurves(d, s.wiring, s.lit, s.k), theme);
  }));
}
