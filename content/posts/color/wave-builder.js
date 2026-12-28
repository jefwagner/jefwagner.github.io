// Add up five waves, and see the mix as a spectrum.
import { drawBuilder } from "./color-draw.js";
import { intensities } from "./color-math.js";
import { canvasIn, controls, loadData, slider } from "./color-page.js";

const WAVELENGTHS = [650, 600, 550, 500, 450];

export default async function mount(el) {
  const d = await loadData();
  const amplitudes = [1, 0.8, 0.5, 0.2, 0.3];
  let redraw = () => {};
  const rows = controls(el);
  WAVELENGTHS.forEach((nm, i) => slider(rows, `${nm} nm`,
    { min: 0, max: 1, step: 0.05, value: amplitudes[i], digits: 2 },
    (v) => { amplitudes[i] = v; redraw(); }));
  ({ redraw } = canvasIn(el, (ctx, w, h, theme) => {
    ctx.clearRect(0, 0, w, h);
    return drawBuilder(ctx, w, h, d, WAVELENGTHS, amplitudes, intensities(amplitudes), theme);
  }));
}
