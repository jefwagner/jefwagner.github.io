// Slide a diamond over the pixel grid and see which pixels are inside it.
import { diamondGrid, diamondHeight, drawDiamond, REACH } from "./pixel-draw.js";
import { button, canvasIn, row, slider } from "./pixel-page.js";

const STEP = 0.05;
const clamp = (v) => {
  const c = Math.max(-REACH, Math.min(REACH, v));
  return Number((Math.round(c / STEP) * STEP).toFixed(2));
};

export default function mount(el) {
  const at = { x: 0.3, y: 0.3 };
  const { canvas, redraw } = canvasIn(el, diamondHeight, (ctx, w, h, theme, ratio) =>
    drawDiamond(ctx, w, h, at, theme, ratio));
  const options = { min: -REACH, max: REACH, step: STEP, show: (v) => v.toFixed(2) };
  const sliders = {
    x: slider(el, "x", { ...options, value: at.x }, (v) => { at.x = clamp(v); redraw(); }),
    y: slider(el, "y", { ...options, value: at.y }, (v) => { at.y = clamp(v); redraw(); }),
  };
  const move = (x, y) => {
    at.x = clamp(x); at.y = clamp(y);
    sliders.x.set(at.x); sliders.y.set(at.y);
    redraw();
  };
  const buttons = row(el);
  button(buttons, "20×9", () => move(0, 0.5));
  button(buttons, "18×10", () => move(0, 0));

  let grab = null;
  canvas.style.touchAction = "none"; canvas.style.cursor = "grab";
  canvas.addEventListener("pointerdown", (e) => {
    grab = { px: e.clientX, py: e.clientY, ...at };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!grab) return;
    const { size } = diamondGrid(canvas.clientWidth, canvas.clientHeight, window.devicePixelRatio || 1);
    move(grab.x + (e.clientX - grab.px) / size, grab.y + (e.clientY - grab.py) / size);
  });
  for (const end of ["pointerup", "pointercancel"]) canvas.addEventListener(end, () => { grab = null; });
}
