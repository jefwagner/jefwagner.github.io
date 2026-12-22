// Virtual cut-and-etch: zones by the peak temperature each point reached.
import { drawEtch, drawProbe, probe } from "./weld-draw.js";
import { loadFields, makeCanvas, probedFigure } from "./weld-page.js";

export default async function mount(el) {
  const data = await loadFields();
  if (el.clientWidth < 480) el.style.height = "240px";
  probedFigure(el, "Weld cross-section by peak temperature", data,
    (ctx, w, h, theme) => drawEtch(ctx, w, h, data, theme, makeCanvas), probe, drawProbe);
}
