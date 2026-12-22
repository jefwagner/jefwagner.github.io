// Exercise the weld-0 drawing code without a browser.
//
//   node weld_draw_check.mjs DIR     (DIR: a copy of the post's js and json,
//                                     with a package.json of type "module")
//
// Draws every canvas figure at desktop and phone width on a recording
// context that rejects non-finite coordinates, then checks geometry against
// the exported data. Prints "ok NAME" per check; exits non-zero on failure.

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const dir = path.resolve(process.argv[2]);
const load = (f) => import(pathToFileURL(path.join(dir, f)));
const json = (f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
const draw = await load("weld-draw.js");
const data = json("weld-fields.json");
const theme = { bg: "#000", raised: "#111", fg: "#fff", muted: "#999",
                border: "#333", link: "#5cf", accent: "#eb5" };

function recorder(bounds) {
  const texts = [];
  let font = "12px x";
  const base = {
    texts, set font(f) { font = f; }, get font() { return font; },
    measureText: (s) => ({ width: s.length * 6 }),
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    createLinearGradient: (...a) => { a.forEach(finite); return { addColorStop() {} }; },
    fillText(s, x, y) {
      [x, y].forEach(finite);
      const size = Number(/(\d+)px/.exec(font)[1]), w = s.length * size * 0.5;
      const left = this.textAlign === "right" ? x - w : this.textAlign === "center" ? x - w / 2 : x;
      texts.push({ s, left, right: left + w, y });
      if (bounds) {
        assert.ok(left >= -4 && left + w <= bounds[0] + 4 && y > 0 && y <= bounds[1] + 2,
                  `text "${s}" leaves the canvas at ${x},${y} (${bounds})`);
      }
    },
  };
  return new Proxy(base, {
    get: (o, k) => (k in o ? o[k] : (...a) => a.forEach((v) => typeof v === "number" && finite(v))),
    set: (o, k, v) => { o[k] = v; return true; },
  });
}
const finite = (v) => assert.ok(Number.isFinite(v), `non-finite coordinate ${v}`);
const makeCanvas = (width, height) => ({ width, height, getContext: () => recorder() });
const check = (name, f) => { f(); console.log(`ok ${name}`); };

const SIZES = [[640, 560], [310, 560]];

check("heat ramp gets steadily lighter up to boiling", () => {
  const lum = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
  for (let t = 293; t + 20 <= draw.T_BOIL; t += 20) {
    assert.ok(lum(draw.heatRgb(t + 20)) > lum(draw.heatRgb(t)));
  }
  assert.deepEqual(draw.heatRgb(draw.T_BOIL + 1), draw.BOIL_RGB);
});

check("liquidus contour matches the reported pool", () => {
  const segs = draw.contour(data.grids.top, data.T_L);
  const y = segs.flatMap((s) => [s[0], s[2]]), x = segs.flatMap((s) => [s[1], s[3]]);
  assert.ok(Math.abs(2 * Math.max(...x) - data.pool.width) < 0.15);
  assert.ok(Math.abs(Math.max(...y) - Math.min(...y) - data.pool.length) < 0.15);
  const z = draw.contour(data.grids.peak, data.T_L).flatMap((s) => [s[1], s[3]]);
  assert.ok(Math.abs(Math.max(...z) - data.pool.depth) < 0.15);
  assert.equal(draw.chain(segs).length, 1);
});

for (const [w, h] of SIZES) {
  check(`cutaway at ${w}px`, () => {
    const ctx = recorder([w, h]);
    const L = draw.drawCutawayBase(ctx, w, h, data, theme, makeCanvas);
    assert.ok(L.chart.y + L.chart.h + 30 <= h, "chart fits");
    const v = data.params.v_mm_s, [x0] = L.front(draw.followed(L, data, 0), 1);
    const [x1] = L.front(draw.followed(L, data, 1), 1);
    assert.ok(Math.abs((x1 - x0) / L.s - v) < 1e-9, "metal moves right at v");
    let seen = 0;
    for (let t = 0; t < 30; t += 0.37) {
      const now = draw.drawCutawayMoving(ctx, L, data, theme, t, 0);
      assert.ok(now.y <= L.yMax && now.y >= L.yMin);
      seen = Math.max(seen, now.T);
    }
    assert.ok(seen > data.T_L, "the followed surface point melts");
  });
  check(`slices at ${w}px`, () => {
    const L = draw.drawSlices(recorder([w, h]), w, h, data, theme, makeCanvas);
    assert.ok(L.bar + 26 <= h, "colour key fits");
    const [px, py] = L.views[0].map(0, 0), p = draw.probe(L, data, px, py);
    assert.ok(Math.abs(p.T - draw.sample(data.grids.top, 0, 0)) < 1);
    draw.drawProbe(recorder([w, h]), w, p, theme);
    assert.equal(draw.probe(L, data, -5, -5), null);
    const c = L.views[2], a = draw.probe(L, data, ...c.map(3, 1)),
          b = draw.probe(L, data, ...c.map(-3, 1));
    assert.ok(Math.abs(a.T - b.T) < 1e-6, "cross-section is symmetric");
  });
  check(`etch at ${w}px`, () => {
    draw.drawEtch(recorder([w, 400]), w, 400, data, theme, makeCanvas);
  });
}

check("etch zones follow the thresholds", () => {
  assert.deepEqual([data.T_L, data.T_S, data.T_A1, 300].map((t) => draw.zoneOf(t, data)),
                   [0, 1, 2, 3]);
});

{
  const { figure } = await load("properties.js"), d = json("weld-materials.json");
  check("property curves cover sourced and extrapolated ranges", () => {
    for (const narrow of [false, true]) {
      const f = figure(d, theme, narrow);
      assert.equal(f.data.length, 8);
      f.data.forEach((c) => assert.equal(c.x.length, c.y.length));
      for (let i = 0; i < 8; i += 2) {
        d.T.forEach((_, j) => assert.ok(f.data[i].y[j] !== null || f.data[i + 1].y[j] !== null));
      }
    }
  });
}

if (fs.existsSync(path.join(dir, "weld-sweep.json"))) {
  const { drawExplorer, outline } = await load("explorer.js"), d = json("weld-sweep.json");
  check("explorer outlines match the reported pool length", () => {
    for (const r of d.runs) {
      const e = outline(r.half, d.y0, d.dy);
      const gap = e[e.length - 1][0] - e[0][0] - r.length;
      assert.ok(Math.abs(gap) < 0.15, `${r.P} ${r.v} ${r.rb}: ${gap}`);
    }
  });
  check("explorer draws every run", () => {
    for (const [w, h] of [[640, 420], [310, 420]]) {
      for (const r of d.runs) drawExplorer(recorder([w, h]), w, h, d, r, theme);
    }
  });
}
