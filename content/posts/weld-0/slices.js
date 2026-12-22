// Top, side and cross-section temperature slices with a readout.
import { drawProbe, drawSlices, probe } from "./weld-draw.js";
import { loadFields, makeCanvas, probedFigure } from "./weld-page.js";

export default async function mount(el) {
  const data = await loadFields();
  if (el.clientWidth < 480) el.style.height = "350px";
  probedFigure(el, "Temperature slices through the weld", data,
    (ctx, w, h, theme) => drawSlices(ctx, w, h, data, theme, makeCanvas), probe, drawProbe);
}
