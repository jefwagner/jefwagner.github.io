"""Checks for the weld-0 post's simulation data, SVGs and widget modules.

Usage: python3 tests/test_weld_figures.py      (stdlib only; needs node)

Node is found on PATH or under ~/.nvm. Without it the drawing checks are
skipped, or fail when REQUIRE_NODE=1. The simulation itself is not run here.
"""

import json
import math
import os
import re
import shutil
import subprocess
import tempfile
import unittest
import xml.etree.ElementTree as ET
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
POST = REPO / "content/posts/weld-0"
WIDGETS = ["cutaway.js", "slices.js", "etch.js", "properties.js", "explorer.js"]


def find_node():
    if node := shutil.which("node"):
        return node
    found = sorted(Path.home().glob(".nvm/versions/node/*/bin/node"))
    return str(found[-1]) if found else None


class Fields(unittest.TestCase):

    @classmethod
    def setUpClass(cls):
        cls.d = json.loads((POST / "weld-fields.json").read_text())

    def test_grids_are_complete(self):
        for name, g in self.d["grids"].items():
            self.assertEqual(len(g["t"]), g["nu"] * g["nw"], name)
            self.assertGreaterEqual(min(g["t"]), 292, name)

    def test_steady_state_shape(self):
        top = self.d["grids"]["top"]
        row = top["t"][:top["nu"]]
        self.assertAlmostEqual(max(row), self.d["pool"]["peak"], delta=5)
        self.assertLess(row[-1], 330)               # still cold ahead
        # far wake: Rosenthal's point source on the centreline, Q / (2 pi k R)
        rise = 0.7 * 1800 / (2 * math.pi * 49.0 * -top["u0"] * 1e-3)
        self.assertAlmostEqual(row[0], 293 + rise, delta=0.1 * rise)

    def test_peak_grid_bounds_the_cross_section(self):
        cross, peak = (self.d["grids"][k]["t"] for k in ("cross", "peak"))
        self.assertTrue(all(p >= c - 15 for p, c in zip(peak, cross)))

    def test_pool_and_thresholds(self):
        d = self.d
        self.assertLess(d["T_A1"], d["T_A3"])
        self.assertLess(d["T_A3"], d["T_S"])
        self.assertLess(d["T_S"], d["T_L"])
        self.assertGreater(d["pool"]["width"], 2 * d["pool"]["depth"])

    def test_total_size(self):
        size = sum(p.stat().st_size for p in POST.glob("weld-*.json")
                   if p.name != "weld-sweep.json")
        self.assertLess(size, 2_000_000)


class Materials(unittest.TestCase):

    def test_curves(self):
        d = json.loads((POST / "weld-materials.json").read_text())
        n = len(d["T"])
        for key in ("k", "rho", "cp", "h"):
            self.assertEqual(len(d[key]), n)
            self.assertIn(key, d["extrapolated"])
        self.assertEqual(d["h"], sorted(d["h"]))
        rise = [h for t, h in zip(d["T"], d["h"]) if d["T_S"] <= t <= d["T_L"] + 2]
        self.assertAlmostEqual(rise[-1] - rise[0], 0.28, delta=0.03)


class Svg(unittest.TestCase):
    """An <img> SVG can't read the page's tokens, so it repeats them."""

    def tokens(self, css):
        dark, light = css.split("prefers-color-scheme: light", 1)
        find = lambda s: dict(re.findall(r"--([\w-]+):\s*(#[0-9A-Fa-f]{6})", s))
        return find(dark), find(light)

    def test_tokens_match_the_site(self):
        site = self.tokens((REPO / "static/style.css").read_text())
        for name in ("four-phases.svg", "level-0.svg"):
            svg = (POST / name).read_text()
            ET.fromstring(svg)
            for ours, theirs in zip(self.tokens(svg), site):
                for token in ("bg", "fg", "fg-muted", "border"):
                    self.assertEqual(ours[token], theirs[token], (name, token))


class Post(unittest.TestCase):

    def test_figures_are_placed_and_exist(self):
        text = (POST / "index.md").read_text()
        for src in re.findall(r'<widget src="([^"]+)"|src="([\w.-]+\.svg)"', text):
            self.assertTrue((POST / (src[0] or src[1])).is_file(), src)
        for src in WIDGETS:
            self.assertIn(f'<widget src="{src}"', text)
            self.assertIn("export default", (POST / src).read_text())
        self.assertIn("plotly = true", text)


class Drawing(unittest.TestCase):

    def test_drawing_code(self):
        node = find_node()
        if not node:
            if os.environ.get("REQUIRE_NODE") == "1":
                self.fail("node not found (REQUIRE_NODE=1)")
            self.skipTest("node not found")
        with tempfile.TemporaryDirectory() as tmp:
            for p in [*POST.glob("*.js"), *POST.glob("weld-*.json")]:
                shutil.copy(p, tmp)
            Path(tmp, "package.json").write_text('{"type": "module"}')
            for script, least in (("weld_draw_check.mjs", 9),
                                  ("weld_mount_check.mjs", 8)):
                r = subprocess.run([node, str(REPO / "tests" / script), tmp],
                                   capture_output=True, text=True, timeout=120)
                self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
                self.assertGreaterEqual(r.stdout.count("ok "), least, script)


if __name__ == "__main__":
    unittest.main()
