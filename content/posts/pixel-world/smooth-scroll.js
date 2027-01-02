// A ball that moves smoothly although it only ever fills whole grid pixels:
// the grid slides under a fixed window, then jumps back as the ball steps on.
import { drawScroll, scrollHeight } from "./pixel-draw.js";
import { button, canvasIn, player, row, slider } from "./pixel-page.js";

/** One press of "step", in grid pixels. */
const STEP = 0.25;

export default function mount(el) {
  let distance = 2, speed = 1;
  const { redraw } = canvasIn(el, scrollHeight, (ctx, w, h, theme, ratio) =>
    drawScroll(ctx, w, h, distance, theme, ratio));
  const advance = (by) => { distance += by; redraw(); };
  const buttons = row(el);
  let play;
  const loop = player((on) => { play.textContent = on ? "pause" : "play"; },
                      (seconds) => advance(speed * seconds));
  play = button(buttons, "play", loop.toggle);
  button(buttons, "step", () => {
    loop.stop();
    advance((Math.floor(distance / STEP + 1e-9) + 1) * STEP - distance);
  });
  slider(el, "speed", { min: 0.25, max: 8, step: 0.25, value: speed, show: (v) => `${v} px/s` },
         (v) => { speed = v; });
}
