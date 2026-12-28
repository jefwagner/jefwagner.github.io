// The R, G, B amounts that would match each single wavelength.
import { drawSpectralRGB, spectralAt } from "./color-draw.js";
import { spectralCurves } from "./color-math.js";
import { canvasIn, choice, controls, loadData, slider, sourceOptions } from "./color-page.js";

export default async function mount(el) {
  const d = await loadData();
  if (el.clientWidth < 505) el.style.height = "560px";     // panels stack
  let nm = 500, curves = spectralCurves(d, d.sources.crt), size = [1, 1], redraw = () => {};
  const rows = controls(el);
  choice(rows, "source", sourceOptions(d), "crt",
         (key) => { curves = spectralCurves(d, d.sources[key]); redraw(); });
  const pick = slider(rows, "wavelength", { min: 390, max: 750, value: nm, unit: " nm" },
                      (v) => { nm = v; redraw(); });
  const view = canvasIn(el, (ctx, w, h, theme) => {
    size = [w, h];
    ctx.clearRect(0, 0, w, h);
    return drawSpectralRGB(ctx, w, h, curves, nm, theme);
  });
  redraw = view.redraw;
  // the marker can also be dragged on the plot
  const drag = (e) => { if (e.buttons) pick.set(spectralAt(...size, e.offsetX)); };
  view.canvas.style.touchAction = "pan-y";
  view.canvas.addEventListener("pointerdown", drag);
  view.canvas.addEventListener("pointermove", drag);
}
