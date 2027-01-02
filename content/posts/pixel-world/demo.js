// The live demo, loaded only when the reader starts it. It needs WebGPU and a
// keyboard; without WebGPU the picture stays. The plain link is in the post.
import { button, row } from "./pixel-page.js";

export const DEMO = "https://jefwagner.github.io/pixel-world/";
const PICTURE = { w: 160, h: 120 };
// Room under the demo's picture for its one line of help, which wraps when narrow.
const HELP = { wide: 50, narrow: 76 };

/** Height of the frame: the largest whole-number picture that fits the width,
 *  in device pixels as the demo counts them, and the help line. */
export function frameHeight(width, ratio) {
  const scale = Math.max(1, Math.floor(width * ratio / PICTURE.w));
  return Math.ceil(scale * PICTURE.h / ratio) + (width < 420 ? HELP.narrow : HELP.wide);
}

export default function mount(el) {
  el.style.height = "auto";
  const stage = document.createElement("div"), image = document.createElement("img");
  image.src = new URL("village-ne.png", import.meta.url).href;
  image.alt = "A pixel-art village seen from a corner: brick buildings, trees, paths and people";
  Object.assign(image, { width: 640, height: 480 });
  Object.assign(image.style, { display: "block", width: "100%", maxWidth: "640px", height: "auto",
                               margin: "0 auto", imageRendering: "pixelated" });
  stage.append(image);
  el.append(stage);
  const controls = row(el);
  const say = (message) => {
    const note = document.createElement("span");
    note.setAttribute("role", "status");
    note.textContent = message;
    controls.append(note);
  };
  const start = button(controls, "start the demo", async () => {
    start.disabled = true;
    let adapter = null;
    try { adapter = await navigator.gpu?.requestAdapter(); } catch { /* treated as missing */ }
    if (!adapter) { say("The demo needs WebGPU, which this browser doesn't offer."); return; }
    const frame = document.createElement("iframe");
    frame.title = "pixel-world demo";
    const fit = () => { frame.style.height = `${frameHeight(stage.clientWidth, window.devicePixelRatio || 1)}px`; };
    Object.assign(frame.style, { display: "block", width: "100%", border: "0" });
    fit();
    new ResizeObserver(fit).observe(stage);
    frame.addEventListener("load", () => frame.focus());
    frame.src = DEMO;
    stage.replaceChildren(frame);
    start.style.display = "none";
  });
}
