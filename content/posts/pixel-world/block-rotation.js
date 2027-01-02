// The same four blocks with 20x9 and with 18x10 diamonds, in all eight views.
import { blocksHeight, drawBlocks, VIEW_NAMES } from "./pixel-draw.js";
import { button, canvasIn, player, row } from "./pixel-page.js";

const SECONDS_PER_VIEW = 0.8;

export default function mount(el) {
  let view = 1, waited = 0;
  const { redraw } = canvasIn(el, blocksHeight, (ctx, w, h, theme, ratio) =>
    drawBlocks(ctx, w, h, view, theme, ratio));
  const buttons = row(el), name = document.createElement("output");
  const turn = (by) => {
    view = (view + by + 8) % 8; waited = 0;
    name.textContent = `view ${VIEW_NAMES[view]}`;
    redraw();
  };
  let play;
  const loop = player((on) => { play.textContent = on ? "pause" : "play"; }, (seconds) => {
    waited += seconds;
    if (waited >= SECONDS_PER_VIEW) turn(1);
  });
  const step = (by) => () => { loop.stop(); turn(by); };
  button(buttons, "◀", step(-1)).setAttribute("aria-label", "previous view");
  button(buttons, "▶", step(1)).setAttribute("aria-label", "next view");
  play = button(buttons, "play", loop.toggle);
  name.textContent = `view ${VIEW_NAMES[view]}`;
  buttons.append(name);
}
