// Page plumbing shared by the pixel-world widgets: theme, canvas, controls.

function readTheme() {
  const style = getComputedStyle(document.documentElement);
  const t = (name) => style.getPropertyValue(name).trim();
  return { bg: t("--bg"), fg: t("--fg"), muted: t("--fg-muted"), border: t("--border"), accent: t("--accent") };
}

/** A canvas as wide as the widget, heightFor(width) tall. draw(ctx, w, h,
 *  theme, ratio) returns a one-line description, used as the label. */
export function canvasIn(el, heightFor, draw) {
  const canvas = document.createElement("canvas");
  el.style.height = "auto";           // the canvas sets the height, also on a phone
  Object.assign(canvas.style, { display: "block", width: "100%" });
  canvas.setAttribute("role", "img");
  el.append(canvas);
  const redraw = () => {
    const w = canvas.clientWidth, ratio = window.devicePixelRatio || 1;
    if (!w) return;
    const h = heightFor(w);
    canvas.style.height = `${h}px`;
    canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio);
    const ctx = canvas.getContext("2d");
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    canvas.setAttribute("aria-label", draw(ctx, w, h, readTheme(), ratio));
  };
  new ResizeObserver(redraw).observe(canvas);
  matchMedia("(prefers-color-scheme: light)").addEventListener("change", redraw);
  return { canvas, redraw };
}

/** A row of controls. */
export function row(el) {
  const div = document.createElement("div");
  div.className = "widget-controls";
  div.style.flexWrap = "wrap";
  el.append(div);
  return div;
}

export function button(parent, label, press) {
  const b = document.createElement("button");
  b.type = "button"; b.textContent = label;
  Object.assign(b.style, { font: "inherit", padding: "0.3rem 0.7rem", minWidth: "2.75rem", minHeight: "2.25rem" });
  b.addEventListener("click", press);
  parent.append(b);
  return b;
}

/** A labelled slider on its own row. Returns {set}, which doesn't call change. */
export function slider(el, name, { min, max, step, value, show }, change) {
  const label = document.createElement("label"), title = document.createElement("span");
  const input = document.createElement("input"), out = document.createElement("output");
  label.className = "widget-controls";
  title.textContent = name; title.style.minWidth = "5ch";
  Object.assign(input, { type: "range", min, max, step, value });
  input.style.minWidth = "0";
  Object.assign(out.style, { minWidth: "6ch", textAlign: "right" });
  const print = () => { out.textContent = show(Number(input.value)); };
  input.addEventListener("input", () => { print(); change(Number(input.value)); });
  label.append(title, input, out);
  el.append(label);
  print();
  return { set: (v) => { input.value = v; print(); } };
}

/** Calls tick(seconds) every frame while playing. Returns {toggle, stop}. */
export function player(onChange, tick) {
  let playing = false, last = null;
  const frame = (now) => {
    if (!playing) return;
    // a hidden tab pauses the frames; don't jump when it comes back
    if (last !== null) tick(Math.min(0.1, (now - last) / 1000));
    last = now;
    requestAnimationFrame(frame);
  };
  const set = (on) => {
    if (on === playing) return;
    playing = on; last = null; onChange(on);
    if (on) requestAnimationFrame(frame);
  };
  return { toggle: () => set(!playing), stop: () => set(false) };
}
