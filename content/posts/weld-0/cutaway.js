// Cutaway animation: metal moving under a fixed torch, through a steady pool,
// with the thermal cycle of one followed point. Runs in real time.
import { drawCutawayBase, drawCutawayMoving } from "./weld-draw.js";
import { canvasIn, loadFields, makeCanvas, readTheme } from "./weld-page.js";

export default async function mount(el) {
  const data = await loadFields();
  let playing = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  let visible = true, time = 0, last = null, base, layout, theme, size;

  const controls = document.createElement("div");
  controls.className = "widget-controls";
  const button = document.createElement("button");
  button.type = "button";
  const label = document.createElement("label"), slider = document.createElement("input");
  const value = document.createElement("output");
  Object.assign(slider, { type: "range", min: "0", max: "8", step: "0.5", value: "1" });
  slider.style.minWidth = "0";
  Object.assign(label.style, { display: "flex", gap: "0.75rem", flex: "1", minWidth: "0" });
  label.append("depth", slider, value);
  controls.append(button, label);
  el.append(controls);

  const { canvas } = canvasIn(el, "Cutaway of the plate moving under the torch", (ctx, w, h) => {
    theme = readTheme();
    base = makeCanvas(canvas.width, canvas.height);
    const b = base.getContext("2d");
    b.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
    layout = drawCutawayBase(b, w, h, data, theme, makeCanvas);
    size = [w, h];
    show();
  });

  function show() {
    if (!base) return;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, ...size);
    ctx.drawImage(base, 0, 0, ...size);
    value.textContent = `${Number(slider.value).toFixed(1)} mm`;
    drawCutawayMoving(ctx, layout, data, theme, time, Number(slider.value));
  }
  let pending = false;
  function tick(now) {
    pending = false;
    if (!playing || !visible) { last = null; return; }
    // a long gap means the tab was hidden: don't jump
    if (last !== null) time += Math.min(0.1, (now - last) / 1000);
    last = now;
    show();
    start();
  }
  function start() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(tick);
  }
  const setLabel = () => { button.textContent = playing ? "pause" : "play"; };
  button.addEventListener("click", () => {
    playing = !playing; setLabel(); if (playing) start();
  });
  slider.addEventListener("input", show);
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting; if (visible && playing) start();
  }).observe(el);
  setLabel();
}
