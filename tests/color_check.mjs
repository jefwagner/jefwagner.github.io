// Check the color post's arithmetic, drawing and widgets without a browser.
//
//   node color_check.mjs DIR     (DIR: a copy of the post's js and json, with
//                                 a package.json of type "module")
//
// Drawing runs on a recording context that rejects non-finite coordinates
// and text outside the canvas; mounting runs on a stand-in DOM. Prints
// "ok NAME" per check; exits non-zero on failure.

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const dir = path.resolve(process.argv[2]);
const load = (f) => import(pathToFileURL(path.join(dir, f)));
const m = await load("color-math.js"), draw = await load("color-draw.js");
const { match } = await load("rgb-match.js");
const json = JSON.parse(fs.readFileSync(path.join(dir, "color-data.json"), "utf8"));
const d = m.build(json);
const check = async (name, f) => { await f(); console.log(`ok ${name}`); };
const near = (a, b, tol, msg) => a.forEach((x, i) =>
  assert.ok(Math.abs(x - b[i]) <= tol, `${msg}: ${a} against ${b}`));
const theme = { bg: "#000000", fg: "#ffffff", muted: "#999999", border: "#333333" };

// --- arithmetic --------------------------------------------------------------

/** Cone integrals of the mix, summed over the spectra rather than through
 *  the matrix, so this also checks the matrix. */
const mixed = (s, p) => m.cones(d, s.omega[0].map((_, i) =>
  s.omega.reduce((sum, o, k) => sum + p[k] * o[i], 0)));

await check("every solution reproduces the cone integrals", () => {
  const targets = [m.equalEnergy(), m.blackbody(2800), m.blackbody(6500)];
  for (let nm = 390; nm <= 750; nm += 3) targets.push(m.line(nm, m.LINE_POWER));
  for (const w of [5, 60, 200]) for (const nm of [390, 500, 620, 750]) targets.push(m.band(nm, w, 100));
  for (const [key, s] of Object.entries(d.sources)) {
    for (const t of targets) {
      const want = m.cones(d, t), got = mixed(s, m.solve(s, want)), top = Math.max(...want);
      // relative per cone; a cone that barely responds is judged on the largest
      want.forEach((x, i) => assert.ok(Math.abs(got[i] - x) <= 1e-6 * Math.max(x, 1e-6 * top),
                                       `${key}: ${got} against ${want}`));
    }
  }
});
await check("primaries solve to themselves and white to (1, 1, 1)", () => {
  for (const [key, s] of Object.entries(d.sources)) {
    near(m.solve(s, m.cones(d, m.equalEnergy())), [1, 1, 1], 1e-9, key);
    s.omega.forEach((o, k) => near(m.solve(s, m.cones(d, o)), [0, 1, 2].map((j) => +(j === k)), 1e-9, key));
  }
});
await check("CRT at 500 nm, and no spectral color on a CRT or LCD", () => {
  const p = m.spectralCurves(d, d.sources.crt)[110], top = Math.max(...p);
  near(p.map((x) => x / top), [-0.58, 1, 0.25], 0.005, "CRT 500 nm");
  for (const key of ["crt", "lcd"]) {
    m.spectralCurves(d, d.sources[key]).slice(0, 361).forEach((q, i) =>
      assert.ok(m.negative(q).some(Boolean), `${key} ${390 + i} nm`));
  }
  const laser = m.spectralCurves(d, d.sources.laser);
  for (const nm of [450, 520, 638]) assert.ok(!m.negative(laser[nm - 390]).some(Boolean), `laser ${nm}`);
});
await check("spectra carry the power asked for", () => {
  const sum = (s) => s.reduce((a, b) => a + b, 0);
  for (const nm of [390, 580, 750]) for (const w of [0, 5, 200]) near([sum(m.band(nm, w, 7))], [7], 1e-9, "band");
  // Wien: 5000 K peaks at 2.897772e-3 / 5000 = 580 nm
  const b = m.blackbody(5000);
  assert.ok(Math.abs(390 + b.indexOf(Math.max(...b)) - 579.6) <= 1);
  near([Math.max(...m.band(500, 40, 1)) / 2], [m.band(500, 40, 1)[130]], 1e-9, "fwhm");
});
await check("wave and intensities", () => {
  near(m.intensities([1, 0.5, 0]), [0.8, 0.2, 0], 1e-12, "squares");
  near(m.intensities([0, 0]), [0, 0], 0, "dark");
  near([m.wave([400, 600], [1, 0.5], 0), m.wave([400], [1], 200)], [1.5, -1], 1e-12, "wave");
});
await check("screen colors", () => {
  const hue = (nm) => { const c = m.spectral(d, nm); return c.indexOf(Math.max(...c)); };
  assert.deepEqual([650, 540, 450].map(hue), [0, 1, 2]);
  for (const nm of [380, 750]) assert.equal(m.css(m.spectralFaded(d, nm)), "rgb(0,0,0)");
  near(m.spectral(d, 380), m.spectral(d, 390), 0, "held below the data");
  const five = [650, 600, 550, 500, 450], mix = (...p) => m.mixColour(d, five, p);
  assert.equal(mix(0, 0, 0, 0, 0), "rgb(0,0,0)");
  assert.equal(mix(1, 0, 0, 0, 0), m.css(m.spectral(d, 650)));
  assert.equal(mix(1, 1, 0, 0, 1), mix(0.5, 0.5, 0, 0, 0.5));     // brightness is not shown
  // the published transform: Y of the cones is close to V(lambda), peak 1
  const y = d.lms.map((s) => m.apply(d.toXYZ, s)[1]);
  near([Math.max(...y)], [1], 0.01, "luminance peak");
});

await check("center and surround", () => {
  const both = { centre: true, surround: true }, run = (...a) => m.centreSurround(d, ...a);
  const q = d.lms[600 - 390];
  near([run("same", both, 600, 0.8).D, run("lm", both, 600, 1).D, run("ml", both, 600, 1).D],
       [0.2 * q[0], (q[0] - q[1]) / 2, (q[1] - q[0]) / 2], 1e-12, "D");
  assert.equal(run("same", both, 600, 1).D, 0);
  assert.ok(run("lm", both, 620, 1).D > 0 && run("lm", both, 500, 1).D < 0, "red against green");
  assert.ok(run("s", both, 440, 1).D > 0 && run("s", both, 570, 1).D < 0, "blue against yellow");
  const curve = (key) => m.centreSurroundCurves(d, key, both, 1).map((c) => c.D);
  const peak = (v, f) => 390 + v.indexOf(f(...v));
  assert.deepEqual([peak(curve("s"), Math.max), peak(curve("s"), Math.min)], [442, 554]);
  assert.deepEqual([peak(curve("lm"), Math.min), peak(curve("lm"), Math.max)], [520, 605]);
  near(curve("ml"), curve("lm").map((x) => -x), 1e-12, "M center mirrors L center");
  const dark = run("lm", { centre: false, surround: false }, 600, 1);
  assert.deepEqual([dark.D, dark.on, dark.off], [0, m.REST, m.REST]);
  for (const key of Object.keys(m.WIRINGS)) for (let nm = 390; nm <= 750; nm += 10) {
    for (const lit of [both, { centre: true, surround: false }, { centre: false, surround: true }]) {
      const r = run(key, lit, nm, 1);
      assert.ok(Math.abs(r.D) <= 1 && r.on >= 0 && r.off >= 0);
      assert.ok(Math.sign(r.on - m.REST) === Math.sign(r.D) && Math.sign(m.REST - r.off) === Math.sign(r.D));
    }
  }
});

// --- drawing -----------------------------------------------------------------

const finite = (v) => assert.ok(Number.isFinite(v), `non-finite coordinate ${v}`);
function recorder(w, h) {
  const texts = [];
  let font = "12px x";
  const base = {
    texts, set font(f) { font = f; }, get font() { return font; },
    fillText(s, x, y) {
      [x, y].forEach(finite);
      assert.ok(!/NaN|undefined|Infinity/.test(s), s);
      const size = Number(/(\d+)px/.exec(font)[1]), wide = s.length * size * 0.5;
      const left = x - (this.textAlign === "right" ? wide : this.textAlign === "center" ? wide / 2 : 0);
      assert.ok(left >= -4 && left + wide <= w + 4 && y > 0 && y <= h + 1, `"${s}" at ${x},${y} in ${w}x${h}`);
      texts.push(s);
    },
  };
  return new Proxy(base, {
    get: (o, k) => (k in o ? o[k] : (...a) => a.flat().forEach((v) => typeof v === "number" && finite(v))),
    set: (o, k, v) => { o[k] = v; return true; },
  });
}
for (const [w, big, tall] of [[620, 330, 400], [290, 430, 560]]) {
  await check(`drawing at ${w}px`, () => {
    for (const nm of [380, 390, 500, 580, 750]) draw.drawWavelength(recorder(w, 190), w, 190, d, nm, theme);
    for (const a of [[1, 1, 1, 1, 1], [0, 0, 0, 0, 0]]) {
      draw.drawBuilder(recorder(w, 390), w, 390, d, [650, 600, 550, 500, 450], a, m.intensities(a), theme);
    }
    for (const width of [0, 5, 200]) for (const k of [0, 1]) {
      const s = m.band(390, width);
      draw.drawCones(recorder(w, big), w, big, d, s, k, m.cones(d, s).map((x) => x * k), theme);
    }
    for (const s of Object.values(d.sources)) for (const nm of [390, 750]) {
      draw.drawSpectralRGB(recorder(w, big), w, big, m.spectralCurves(d, s), nm, theme);
    }
    for (const wiring of Object.keys(m.WIRINGS)) for (const centre of [true, false]) for (const surround of [true, false]) {
      const s = { wiring, lit: { centre, surround }, nm: 440, k: 1 }, tallest = w > 480 ? 466 : 656;
      draw.drawCentreSurround(recorder(w, tallest), w, tallest, d, s, m.centreSurround(d, wiring, s.lit, s.nm, s.k),
                              m.centreSurroundCurves(d, wiring, s.lit, s.k), theme);
    }
    for (const source of Object.keys(d.sources)) for (const t of ["single", "band", "white", "k2800", "k6500"]) {
      const ctx = recorder(w, tall), r = match(d, t, { nm: 500, width: 60 }, source);
      draw.drawMatch(ctx, w, tall, r, theme);
      const bad = r.p.some((x) => x < -1e-6);
      assert.equal(ctx.texts.some((s) => s.includes("not reproducible")), bad, `${source} ${t}`);
      assert.equal(ctx.texts.includes("clipped mix"), bad);
      if (t === "white") assert.ok(!bad);
    }
  });
}

// --- mounting ----------------------------------------------------------------

let observers = [];
class El {
  constructor(tag) { Object.assign(this, { tag, children: [], style: {}, on: {}, attrs: {} }); }
  get clientWidth() { return El.width; }
  get clientHeight() { return 660; }
  append(...c) { this.children.push(...c); }
  setAttribute(k, v) { this.attrs[k] = v; }
  addEventListener(t, f) { (this.on[t] ??= []).push(f); }
  fire(t, e = {}) { (this.on[t] ?? []).forEach((f) => f(e)); }
  getContext() { return this.ctx ??= recorder(El.width, 660); }
  all(tag) { return this.children.flatMap((c) => (c.all ? [...(c.tag === tag ? [c] : []), ...c.all(tag)] : [])); }
}
Object.assign(globalThis, {
  document: { createElement: (t) => new El(t), documentElement: new El("html") },
  window: { devicePixelRatio: 2 },
  getComputedStyle: () => ({ getPropertyValue: () => " #123456" }),
  matchMedia: () => ({ addEventListener() {} }),
  ResizeObserver: class { constructor(f) { this.f = f; } observe() { observers.push(this.f); } },
  fetch: async (url) => ({ ok: true, json: async () => JSON.parse(fs.readFileSync(fileURLToPath(url), "utf8")) }),
});
for (const width of [644, 300]) {
  El.width = width;
  for (const name of ["wavelength", "wave-builder", "cones", "spectral-rgb", "rgb-match", "center-surround"]) {
    await check(`${name} mounts at ${width}px`, async () => {
      const { default: mount } = await load(`${name}.js`);
      observers = [];
      const el = new El("div");
      await mount(el);
      observers.forEach((f) => f());
      const [canvas] = el.all("canvas"), label = () => canvas.attrs["aria-label"];
      assert.ok(label());
      for (const input of el.all("input")) {
        const old = input.value;
        const [low, high] = [input.min, input.max].map((v) => { input.value = v; input.fire("input"); return label(); });
        assert.notEqual(low, high, `${name}: a slider changes nothing`);
        input.value = old; input.fire("input");
      }
      for (const select of el.all("select")) {
        for (const o of select.all("option")) { select.value = o.value; select.fire("change"); assert.ok(label()); }
      }
      if (name === "spectral-rgb") {
        canvas.fire("pointerdown", { buttons: 1, offsetX: 0 });
        assert.match(label(), /At 390 nm/);
      }
    });
  }
}
