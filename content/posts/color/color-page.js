// Page plumbing shared by the color widgets: data, theme tokens, canvas,
// controls. Arithmetic is in color-math.js, drawing in color-draw.js.
import { build } from "./color-math.js";

let cached;

/** The cone and display data, fetched once and shared by every widget. */
export function loadData() {
  cached ??= fetch(new URL("color-data.json", import.meta.url)).then(async (r) => {
    if (!r.ok) throw new Error(`color-data.json: HTTP ${r.status}`);
    return build(await r.json());
  });
  return cached;
}

function readTheme() {
  const style = getComputedStyle(document.documentElement);
  const t = (name) => style.getPropertyValue(name).trim();
  return { bg: t("--bg"), fg: t("--fg"), muted: t("--fg-muted"), border: t("--border") };
}

/** A canvas that fills the rest of the widget. draw(ctx, w, h, theme) returns
 *  a one-line description, used as the accessible label. Redraws on resize
 *  and when the colour scheme changes; returns {canvas, redraw}. */
export function canvasIn(el, draw) {
  const box = document.createElement("div"), canvas = document.createElement("canvas");
  box.className = "widget-plot";
  box.style.position = "relative";
  Object.assign(canvas.style, { position: "absolute", inset: "0", width: "100%", height: "100%" });
  canvas.setAttribute("role", "img");
  box.append(canvas);
  el.append(box);
  const redraw = () => {
    const w = box.clientWidth, h = box.clientHeight, r = window.devicePixelRatio || 1;
    if (!w || !h) return;
    canvas.width = Math.round(w * r); canvas.height = Math.round(h * r);
    const ctx = canvas.getContext("2d");
    ctx.setTransform(r, 0, 0, r, 0, 0);
    canvas.setAttribute("aria-label", draw(ctx, w, h, readTheme()));
  };
  new ResizeObserver(redraw).observe(box);
  matchMedia("(prefers-color-scheme: light)").addEventListener("change", redraw);
  return { canvas, redraw };
}

/** A container for control rows. */
export function controls(el) {
  const rows = document.createElement("div");
  Object.assign(rows.style, { display: "grid", gap: "0.25rem" });
  el.append(rows);
  return rows;
}

function row(rows, name, input) {
  const label = document.createElement("label"), title = document.createElement("span");
  label.className = "widget-controls";
  title.textContent = name; title.style.width = "10ch";
  input.style.minWidth = "0";
  label.append(title, input);
  rows.append(label);
  return label;
}

/** A labelled slider; change(value) runs on input. Returns {input, set, show}. */
export function slider(rows, name, { min, max, step = 1, value, unit = "", digits = 0 }, change) {
  const input = document.createElement("input"), out = document.createElement("output");
  Object.assign(input, { type: "range", min, max, step, value });
  out.style.minWidth = "7ch"; out.style.textAlign = "right";
  const label = row(rows, name, input);
  label.append(out);
  const show = () => { out.textContent = `${Number(input.value).toFixed(digits)}${unit}`; };
  input.addEventListener("input", () => { show(); change(Number(input.value)); });
  show();
  return { input, set: (v) => { input.value = v; show(); change(Number(v)); },
           show: (on) => { label.style.display = on ? "" : "none"; } };
}

/** A labelled drop-down of [value, text] options. */
export function choice(rows, name, options, value, change) {
  const select = document.createElement("select");
  for (const [key, label] of options) {
    const o = document.createElement("option");
    o.value = key; o.textContent = label;
    select.append(o);
  }
  select.value = value;
  Object.assign(select.style, { flex: "1", font: "inherit", padding: "0.25rem" });
  row(rows, name, select);
  select.addEventListener("change", () => change(select.value));
  return select;
}

export const sourceOptions = (d) => Object.entries(d.sources).map(([key, s]) => [key, s.name]);
