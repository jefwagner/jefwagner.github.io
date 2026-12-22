// Page plumbing shared by the weld-0 widgets: theme tokens, data, canvas.
// Drawing itself is in weld-draw.js.

let cached;

/** Simulation fields, fetched once and shared by every figure. */
export function loadFields() {
  cached ??= fetch(new URL("weld-fields.json", import.meta.url)).then((r) => {
    if (!r.ok) throw new Error(`weld-fields.json: HTTP ${r.status}`);
    return r.json();
  });
  return cached;
}

export function readTheme() {
  const style = getComputedStyle(document.documentElement);
  const t = (name) => style.getPropertyValue(name).trim();
  return { bg: t("--bg"), raised: t("--bg-raised"), fg: t("--fg"),
           muted: t("--fg-muted"), border: t("--border"), link: t("--link"),
           accent: t("--accent") };
}

export function makeCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return c;
}

/** A canvas that fills its box; calls draw(ctx, w, h) on resize and when the
 *  colour scheme changes. Returns {canvas, redraw}. */
export function canvasIn(el, label, draw) {
  const box = document.createElement("div"), canvas = document.createElement("canvas");
  box.className = "widget-plot";
  box.style.position = "relative";
  Object.assign(canvas.style, { position: "absolute", inset: "0", width: "100%", height: "100%" });
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", label);
  box.append(canvas);
  el.append(box);
  const redraw = () => {
    const w = box.clientWidth, h = box.clientHeight, r = window.devicePixelRatio || 1;
    if (!w || !h) return;
    canvas.width = Math.round(w * r); canvas.height = Math.round(h * r);
    const ctx = canvas.getContext("2d");
    ctx.setTransform(r, 0, 0, r, 0, 0);
    draw(ctx, w, h);
  };
  new ResizeObserver(redraw).observe(box);
  matchMedia("(prefers-color-scheme: light)").addEventListener("change", redraw);
  return { canvas, redraw };
}

/** A figure with a static picture plus a temperature readout under the
 *  pointer. paint(ctx, w, h, theme) returns the layout probe() needs. */
export function probedFigure(el, label, data, paint, probe, drawProbe) {
  let base, layout, size, at = null;
  const { canvas, redraw } = canvasIn(el, label, (ctx, w, h) => {
    base = makeCanvas(canvas.width, canvas.height);
    const b = base.getContext("2d");
    b.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
    layout = paint(b, w, h, readTheme());
    size = [w, h];
    show();
  });
  const show = () => {
    const ctx = canvas.getContext("2d"), [w, h] = size;
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(base, 0, 0, w, h);
    const p = at && probe(layout, data, ...at);
    if (p) drawProbe(ctx, w, p, readTheme());
  };
  canvas.style.touchAction = "pan-y";
  const move = (e) => { at = [e.offsetX, e.offsetY]; if (base) show(); };
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerdown", move);
  canvas.addEventListener("pointerleave", (e) => {
    if (e.pointerType === "mouse") { at = null; if (base) show(); }
  });
  return redraw;
}
