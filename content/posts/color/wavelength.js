// One wavelength: a sine wave on a fixed length scale over its colour.
import { drawWavelength } from "./color-draw.js";
import { canvasIn, controls, loadData, slider } from "./color-page.js";

export default async function mount(el) {
  const d = await loadData();
  let nm = 580, redraw = () => {};
  // runs from long to short, as the text does
  const rows = controls(el);
  const { input } = slider(rows, "wavelength", { min: 380, max: 750, value: nm, unit: " nm" },
                           (v) => { nm = v; redraw(); });
  input.style.direction = "rtl";
  ({ redraw } = canvasIn(el, (ctx, w, h, theme) => drawWavelength(ctx, w, h, d, nm, theme)));
}
