"""Checks for the pixel-world post's diagram, table and widgets.

Usage: python3 tests/test_pixel_world_figures.py      (stdlib only; needs node)

Node is found on PATH or under ~/.nvm. Without it the widget checks are
skipped, or fail when REQUIRE_NODE=1.
"""

import os
import re
import shutil
import subprocess
import sys
import tempfile
import unittest
import xml.etree.ElementTree as ET
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
POST = REPO / "content/posts/pixel-world"
sys.dont_write_bytecode = True
sys.path.insert(0, str(REPO / "sim/pixel-world"))
import sizes  # noqa: E402
import tile_svg  # noqa: E402


def find_node():
    if node := shutil.which("node"):
        return node
    found = sorted(Path.home().glob(".nvm/versions/node/*/bin/node"))
    return str(found[-1]) if found else None


class Sizes(unittest.TestCase):

    def test_demo_camera(self):
        sx, sy, t0, t45 = sizes.camera(*sizes.DEMO)
        self.assertAlmostEqual(sx, 1.01015, 5)
        self.assertAlmostEqual(sy, 1.00255, 5)
        self.assertAlmostEqual(t0, 30, 9)
        self.assertAlmostEqual(t45, 30.25, 2)

    def test_table(self):
        found = sizes.search()
        self.assertEqual(len(found), 8)
        for size in (sizes.DEMO, (20, 10, 14, 14), (28, 14, 20, 20), (34, 17, 24, 24)):
            self.assertIn(size, found)
        self.assertIn(sizes.table(), (POST / "index.md").read_text())


class Post(unittest.TestCase):

    def test_diagram(self):
        svg = (POST / "tile-geometry.svg").read_text()
        self.assertEqual(svg, tile_svg.svg(), "run sim/pixel-world/tile_svg.py")
        ET.fromstring(svg)
        for label in ("L", "W", "V", "2p", "q", "p", "q/2"):
            self.assertIn(f">{label}</text>", svg)
        site = (REPO / "static/style.css").read_text()
        for ours, theirs in zip(svg.split("prefers-color-scheme: light", 1),
                                site.split("prefers-color-scheme: light", 1)):
            find = lambda s: dict(re.findall(r"--([\w-]+):\s*(#[0-9A-Fa-f]{6})", s))
            for token in ("bg", "fg", "fg-muted", "border"):
                self.assertEqual(find(ours)[token], find(theirs)[token], token)

    def test_figures_are_placed_in_order(self):
        text = (POST / "index.md").read_text()
        places = [text.index(s) for s in (
            '<widget src="demo.js"', "](https://jefwagner.github.io/pixel-world/)",
            'src="tile-geometry.svg"', sizes.table(), '<widget src="diamond-pixels.js"',
            '<widget src="block-rotation.js"', '<widget src="smooth-scroll.js"')]
        self.assertEqual(places, sorted(places))
        self.assertNotIn("**INCLUDE", text)
        self.assertRegex(text, r"(?m)^widgets = true")
        self.assertRegex(text, r"(?m)^math = true")


class Widgets(unittest.TestCase):

    def test_widget_code(self):
        node = find_node()
        if not node:
            if os.environ.get("REQUIRE_NODE") == "1":
                self.fail("node not found (REQUIRE_NODE=1)")
            self.skipTest("node not found")
        with tempfile.TemporaryDirectory() as tmp:
            for p in POST.glob("*.js"):
                shutil.copy(p, tmp)
            Path(tmp, "package.json").write_text('{"type": "module"}')
            r = subprocess.run([node, str(REPO / "tests/pixel_world_check.mjs"), tmp],
                               capture_output=True, text=True, timeout=120)
            self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
            self.assertEqual(r.stdout.count("ok "), 14, r.stdout)


if __name__ == "__main__":
    unittest.main()
