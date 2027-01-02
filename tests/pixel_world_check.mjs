// Check the pixel-world post's arithmetic, drawing and widgets without a browser.
//
//   node pixel_world_check.mjs DIR     (DIR: a copy of the post's js, with a
//                                       package.json of type "module")
//
// Drawing runs on a recording context that rejects non-finite coordinates and
// text outside the canvas; mounting runs on a stand-in DOM. Prints "ok NAME"
// per check; exits non-zero on failure.

import assert from "node:assert/strict";
import path from "node:path";
import { pathToFileURL } from "node:url";

const load = (f) => import(pathToFileURL(path.join(path.resolve(process.argv[2]), f)));
const m = await load("pixel-math.js"), draw = await load("pixel-draw.js");
const check = async (name, f) => { await f(); console.log(`ok ${name}`); };
const theme = { bg: "#000000", fg: "#ffffff", muted: "#999999", border: "#333333", accent: "#ffaa00" };
const counts = (x, y) => m.rowCounts(m.diamondPixels(x, y)).map((r) => r[1]);
const DIAGONAL = [1, 3, 5, 7];

// --- arithmetic --------------------------------------------------------------

await check("the two diamond shapes", () => {
  assert.deepEqual(counts(0, 0.5), [4, 8, 12, 16, 20, 16, 12, 8, 4]);
  assert.deepEqual(counts(0, 0), [2, 6, 10, 14, 18, 18, 14, 10, 6, 2]);
  for (let x = 0; x < 1; x += 0.05) for (let y = 0; y < 1; y += 0.05) {
    assert.equal(m.diamondPixels(x, y).length, 100, `${x}, ${y}`);
  }
});
await check("both shapes cover a floor exactly once", () => {
  for (const half of [0.5, 0]) {
    const seen = new Map();
    for (let a = -5; a <= 5; a++) for (let b = -5; b <= 5; b++) {
      for (const p of m.diamondPixels(m.P * (a + b), half + m.Q / 2 * (a - b))) {
        seen.set(String(p), (seen.get(String(p)) ?? 0) + 1);
      }
    }
    for (let i = -20; i < 20; i++) for (let j = -10; j < 10; j++) assert.equal(seen.get(`${i},${j}`), 1);
  }
});
await check("blocks: whole tops, and wall-only columns with 18x10", () => {
  for (const view of DIAGONAL) for (const half of [0.5, 0]) {
    const pixels = m.rasterBlocks([[0, 0]], view, 0, half);
    const columns = [...new Set(pixels.map((p) => p.i))].sort((a, b) => a - b);
    const bare = columns.filter((i) => !pixels.some((p) => p.i === i && p.face === "top"));
    assert.equal(columns.length, 20);
    assert.deepEqual(bare, half ? [] : [columns[0], columns[19]], `view ${view}`);
    // the top, drawn through the block code, is the diamond drawn directly
    const top = pixels.filter((p) => p.face === "top");
    assert.deepEqual(m.rowCounts(top.map((p) => [p.i, p.j])).map((r) => r[1]), counts(0, half));
  }
  for (const view of [0, 2, 4, 6]) {
    const faces = m.rasterBlocks([[0, 0]], view, 0, 0).map((p) => p.face);
    assert.equal(faces.filter((f) => f === "top").length, m.L * m.W);
    assert.equal(faces.filter((f) => f === "front").length, m.L * m.V);
    assert.equal(faces.length, m.L * (m.W + m.V));
  }
});
await check("no face between two blocks is ever seen", () => {
  for (let view = 0; view < 8; view++) for (const half of [0.5, 0]) {
    const { x: ex, z: ez } = m.groundSteps(view);
    // the block that a left, right or front face looks onto
    const beyond = { };
    for (const n of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (n[0] * ex[1] + n[1] * ez[1] <= 0) continue;
      const nx = n[0] * ex[0] + n[1] * ez[0];
      beyond[nx < 0 ? "left" : nx > 0 ? "right" : "front"] = n;
    }
    for (const { block, face } of m.rasterBlocks(draw.GROUP, view, 0, half)) {
      if (face === "top") continue;
      const [x, z] = draw.GROUP[block], n = beyond[face];
      assert.ok(!draw.GROUP.some(([a, b]) => a === x + n[0] && b === z + n[1]), `view ${view} ${half}`);
    }
  }
});
await check("scrolling: the ball is smooth, the world is not", () => {
  let jumps = 0, last = null;
  for (let k = 0; k <= 4 * draw.SPAN * 64; k++) {
    const { x, pixel, shift } = draw.scrollScene(k / 64);
    assert.equal(pixel + shift, x);
    assert.ok(Number.isInteger(pixel) && shift >= 0 && shift < 1);
    assert.ok(x >= 0 && x <= draw.SPAN);
    if (last) {
      assert.equal(Math.abs(x - last.x), 1 / 64);
      if (Math.abs(shift - last.shift) > 0.5) jumps++;
    }
    last = { x, shift };
  }
  assert.ok(jumps >= 4 * draw.SPAN - 4, `${jumps} jumps`);
});

// --- drawing -----------------------------------------------------------------

function recorder(w, h) {
  const calls = [], state = { globalAlpha: 1, font: "", textAlign: "left" };
  return new Proxy(state, {
    set: (o, k, v) => { if (k === "globalAlpha") assert.ok(v >= 0 && v <= 1); o[k] = v; return true; },
    get: (o, k) => (k === "calls" ? calls : k in o ? o[k] : (...args) => {
      args.filter((a) => typeof a === "number").forEach((a) => assert.ok(Number.isFinite(a), `${String(k)} ${args}`));
      if (k === "fillText") {
        const width = args[0].length * parseFloat(o.font.match(/([\d.]+)px/)[1]) * 0.62;
        const left = args[1] - width * { left: 0, center: 0.5, right: 1 }[o.textAlign];
        assert.ok(left >= -1 && left + width <= w + 1 && args[2] >= 0 && args[2] <= h, `text "${args[0]}"`);
      }
      calls.push([k, ...args]);
    }),
  });
}
await check("drawings stay finite, inside and on whole device pixels", () => {
  for (const w of [280, 300, 479, 480, 614]) for (const ratio of [1, 1.5, 2, 3]) {
    const runs = [
      ...[[-2, -2], [2, 2], [0.35, 0.5]].map(([x, y]) => [draw.diamondHeight, (c, h) => draw.drawDiamond(c, w, h, { x, y }, theme, ratio)]),
      ...[0, 1, 2, 3, 4, 5, 6, 7].map((v) => [draw.blocksHeight, (c, h) => draw.drawBlocks(c, w, h, v, theme, ratio)]),
      ...[0, 5.3, 12, 17.9].map((d) => [draw.scrollHeight, (c, h) => draw.drawScroll(c, w, h, d, theme, ratio)]),
    ];
    for (const [height, run] of runs) {
      const h = height(w), ctx = recorder(w, h);
      assert.ok(run(ctx, h).length > 10);
      for (const [name, ...a] of ctx.calls) {
        if (name !== "fillRect") continue;
        for (const v of a) assert.ok(Math.abs(v * ratio - Math.round(v * ratio)) < 1e-6, `${v} at ratio ${ratio}`);
        assert.ok(a[0] >= -1 && a[1] >= -1 && a[0] + a[2] <= w + 1 && a[1] + a[3] <= h + 1, `outside: ${a} in ${w}x${h}`);
      }
    }
  }
});

// --- widgets -----------------------------------------------------------------

let frames = [], observers = [], remote = [];
class El {
  constructor(tag) { Object.assign(this, { tag, children: [], style: {}, on: {}, attrs: {} }); }
  get clientWidth() { return El.width; }
  get clientHeight() { return parseFloat(this.style.height) || 300; }
  set src(v) { this.url = v; if (/^https?:/.test(v)) remote.push(v); }
  get src() { return this.url; }
  append(...c) { this.children.push(...c); }
  replaceChildren(...c) { this.children = c; }
  setAttribute(k, v) { this.attrs[k] = v; }
  setPointerCapture() {}
  focus() { El.focused = this; }
  addEventListener(t, f) { (this.on[t] ??= []).push(f); }
  async fire(t, e = {}) { for (const f of this.on[t] ?? []) await f(e); }
  getContext() { return recorder(El.width, this.clientHeight); }
  all(tag) { return this.children.flatMap((c) => [...(c.tag === tag ? [c] : []), ...c.all(tag)]); }
}
Object.assign(globalThis, {
  document: { createElement: (t) => new El(t), documentElement: new El("html") },
  window: { devicePixelRatio: 2 },
  getComputedStyle: () => ({ getPropertyValue: () => " #123456" }),
  matchMedia: () => ({ matches: false, addEventListener() {} }),
  requestAnimationFrame: (f) => frames.push(f),
  ResizeObserver: class { constructor(f) { this.f = f; } observe() { observers.push(this.f); } },
  fetch: () => assert.fail("no widget fetches anything"),
});
const gpu = (adapter) => Object.defineProperty(globalThis, "navigator",
  { value: { gpu: adapter === undefined ? undefined : { requestAdapter: async () => adapter } }, configurable: true });
const tick = (t) => { const f = frames; frames = []; f.forEach((g) => g(t)); return f.length; };
const mount = async (name) => {
  frames = []; observers = []; remote = [];
  const el = new El("div");
  (await load(name)).default(el);
  observers.forEach((f) => f());
  assert.equal(frames.length, 0, "nothing moves until started");
  return el;
};
const named = (el, label) => el.all("button").find((b) => b.textContent === label);
const label = (el) => el.all("canvas")[0].attrs["aria-label"];

for (const width of [614, 300]) {
  El.width = width;
  await check(`diamond-pixels at ${width}px`, async () => {
    const el = await mount("diamond-pixels.js"), [canvas] = el.all("canvas");
    await named(el, "20×9").fire("click");
    assert.match(label(el), /100 pixels in 9 rows: 4, 8/);
    await named(el, "18×10").fire("click");
    assert.match(label(el), /100 pixels in 10 rows: 2, 6/);
    const before = el.all("input").map((i) => Number(i.value));
    await canvas.fire("pointermove", { clientX: 90, clientY: 90 });
    assert.deepEqual(el.all("input").map((i) => Number(i.value)), before, "hover alone doesn't drag");
    await canvas.fire("pointerdown", { clientX: 100, clientY: 100, pointerId: 1 });
    await canvas.fire("pointermove", { clientX: 900, clientY: 100 });
    assert.deepEqual(el.all("input").map((i) => Number(i.value)), [draw.REACH, 0]);
    await canvas.fire("pointerup");
    for (const s of el.all("input")) { s.value = s.min; await s.fire("input"); }
  });
  await check(`block-rotation at ${width}px`, async () => {
    const el = await mount("block-rotation.js"), [back, on] = el.all("button");
    const seen = [];
    for (let k = 0; k < 8; k++) { await on.fire("click"); seen.push(label(el).match(/from (\w+)/)[1]); }
    assert.deepEqual(seen, ["E", "SE", "S", "SW", "W", "NW", "N", "NE"]);
    await back.fire("click");
    assert.match(label(el), /from N,/);
    await named(el, "play").fire("click");
    for (let t = 0; t <= 1000; t += 50) assert.equal(tick(t), 1, "one loop");
    assert.match(label(el), /from NE/);
    await on.fire("click");
    tick(1050); assert.equal(tick(1100), 0, "stepping stops it");
  });
  await check(`smooth-scroll at ${width}px`, async () => {
    const el = await mount("smooth-scroll.js");
    assert.match(label(el), /Ball at 2.00/);
    await named(el, "step").fire("click");
    assert.match(label(el), /Ball at 2.25: drawn on grid pixel 2, grid shifted by 0.25/);
    await named(el, "play").fire("click");
    for (let t = 0; t <= 1000; t += 50) tick(t);
    assert.match(label(el), /Ball at 3.25/);
    await named(el, "step").fire("click");
    assert.match(label(el), /Ball at 3.50/);
    tick(1050); assert.equal(tick(1100), 0, "stepping stops it");
  });
  await check(`demo at ${width}px`, async () => {
    const { DEMO, frameHeight } = await load("demo.js");
    for (const adapter of [undefined, null]) {
      gpu(adapter);
      const el = await mount("demo.js");
      assert.deepEqual(remote, []);
      await el.all("button")[0].fire("click");
      assert.deepEqual(remote, [], "no WebGPU, no demo");
      assert.equal(el.all("img").length, 1);
      assert.match(el.all("span")[0].textContent, /WebGPU/);
    }
    gpu({});
    const el = await mount("demo.js");
    assert.deepEqual(remote, [], "nothing remote before the click");
    await el.all("button")[0].fire("click");
    assert.deepEqual(remote, [DEMO]);
    const [frame] = el.all("iframe");
    await frame.fire("load");
    assert.equal(El.focused, frame);
    assert.equal(el.all("img").length, 0);
    // the whole-number picture that fits the width also fits the height
    for (const ratio of [1, 1.5, 2, 3]) {
      const scale = Math.floor(width * ratio / 160);
      assert.ok(frameHeight(width, ratio) - 48 >= scale * 120 / ratio);
    }
  });
}
