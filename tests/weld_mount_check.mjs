// Mount every weld-0 widget on a minimal stand-in DOM and use its controls.
// Catches runtime errors in the page code; it is not a browser test.
//
//   node weld_mount_check.mjs DIR        (DIR as for weld_draw_check.mjs)

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const dir = path.resolve(process.argv[2]);
let frames = [], observers = [], intersect = [], plots = [], reduced = false;

const context = () => new Proxy({ measureText: (s) => ({ width: 6 * s.length }),
  createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
  createLinearGradient: () => ({ addColorStop() {} }) },
  { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => { o[k] = v; return true; } });

class El {
  constructor(tag) { Object.assign(this, { tag, children: [], style: {}, on: {}, dataset: {}, attrs: {} }); }
  get clientWidth() { return El.width; }
  get clientHeight() { return 500; }
  append(...c) { this.children.push(...c); }
  setAttribute(k, v) { this.attrs[k] = v; }
  addEventListener(t, f) { (this.on[t] ??= []).push(f); }
  fire(t, e = {}) { (this.on[t] ?? []).forEach((f) => f(e)); }
  getContext() { return this.ctx ??= context(); }
  all(tag) { return this.children.flatMap((c) => (c.all ? [...(c.tag === tag ? [c] : []), ...c.all(tag)] : [])); }
}
Object.assign(globalThis, {
  document: { createElement: (t) => new El(t), documentElement: new El("html") },
  window: { devicePixelRatio: 2 },
  getComputedStyle: () => ({ getPropertyValue: () => " #123456" }),
  matchMedia: (q) => ({ matches: q.includes("reduced-motion") && reduced, addEventListener() {} }),
  requestAnimationFrame: (f) => frames.push(f),
  ResizeObserver: class { constructor(f) { this.f = f; } observe() { observers.push(this.f); } },
  IntersectionObserver: class { constructor(f) { intersect.push(f); } observe() {} },
  Plotly: { react: async (el, data, layout) => plots.push({ data, layout }) },
  fetch: async (url) => ({ ok: true, json: async () => JSON.parse(fs.readFileSync(fileURLToPath(url), "utf8")) }),
});
const step = (t) => { const f = frames; frames = []; f.forEach((g) => g(t)); return f.length; };

for (const width of [644, 308]) {
  El.width = width;
  for (const name of ["slices", "etch", "properties", "explorer", "cutaway"]) {
    if (name === "explorer" && !fs.existsSync(path.join(dir, "weld-sweep.json"))) continue;
    const { default: mount } = await import(pathToFileURL(path.join(dir, `${name}.js`)));
    observers = []; intersect = []; frames = [];
    const el = new El("div");
    await mount(el);
    observers.forEach((f) => f());
    for (const c of el.all("canvas")) {
      for (const [x, y] of [[100, 60], [5, 5], [300, 200]]) c.fire("pointermove", { offsetX: x, offsetY: y });
      c.fire("pointerleave", { pointerType: "mouse" });
      assert.ok(c.attrs["aria-label"]);
    }
    for (const s of el.all("input")) {
      s.value = s.max; s.fire("input"); s.value = s.min; s.fire("input");
    }
    if (name === "cutaway") {
      const [button] = el.all("button");
      intersect.forEach((f) => f([{ isIntersecting: true }]));
      assert.equal(button.textContent, "pause");
      for (let t = 0; t < 500; t += 16) assert.equal(step(t), 1, "one animation loop");
      button.fire("click"); button.fire("click"); button.fire("click");
      step(600); assert.equal(step(616), 0, "paused");
      button.fire("click"); assert.equal(step(700), 1, "resumed");
      intersect.forEach((f) => f([{ isIntersecting: false }]));
      step(716); assert.equal(step(732), 0, "stopped off screen");
      reduced = true;
      const still = new El("div"); intersect = []; frames = [];
      await mount(still);
      intersect.forEach((f) => f([{ isIntersecting: true }]));
      assert.equal(still.all("button")[0].textContent, "play");
      assert.equal(step(0), 0, "reduced motion starts paused");
      reduced = false;
    }
    console.log(`ok ${name} mounts at ${width}px`);
  }
}
assert.equal(plots.length, 2);
