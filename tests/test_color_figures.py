"""Checks for the color post's data, diagram and widgets.

Usage: python3 tests/test_color_figures.py      (stdlib only; needs node)

Node is found on PATH or under ~/.nvm. Without it the widget checks are
skipped, or fail when REQUIRE_NODE=1. No network: comparing the data with its
source is `uv run sim/color/export.py --check`.
"""

import json
import os
import re
import shutil
import subprocess
import tempfile
import unittest
import xml.etree.ElementTree as ET
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
POST = REPO / "content/posts/color"
WIDGETS = ["wavelength.js", "wave-builder.js", "cones.js", "spectral-rgb.js", "rgb-match.js",
           "center-surround.js"]


def find_node():
    if node := shutil.which("node"):
        return node
    found = sorted(Path.home().glob(".nvm/versions/node/*/bin/node"))
    return str(found[-1]) if found else None


class Data(unittest.TestCase):

    @classmethod
    def setUpClass(cls):
        cls.d = json.loads((POST / "color-data.json").read_text())

    def test_ranges_and_size(self):
        for key, start, step, n in (("cones", 390, 1, 441), ("crt", 380, 5, 81), ("lcd", 380, 5, 81)):
            t = self.d[key]
            self.assertEqual((t["start"], t["step"], len(t["values"])), (start, step, n), key)
            self.assertTrue(all(len(v) == 3 and min(v) >= 0 for v in t["values"]), key)
        self.assertLess((POST / "color-data.json").stat().st_size, 200_000)

    def test_peaks(self):
        def peaks(t):
            return [t["start"] + t["step"] * max(range(len(t["values"])), key=lambda i: t["values"][i][k])
                    for k in range(3)]
        self.assertEqual(peaks(self.d["cones"]), [570, 543, 442])
        self.assertEqual(peaks(self.d["crt"]), [625, 530, 445])
        self.assertEqual(peaks(self.d["lcd"]), [615, 540, 435])

    def test_license_notice(self):
        self.assertIn("BSD-3-Clause", self.d["license"])
        self.assertIn("Redistribution and use in source", (REPO / "notes/color-data.md").read_text())


class Post(unittest.TestCase):

    def test_diagrams_use_the_site_tokens(self):
        def tokens(css):
            dark, light = css.split("prefers-color-scheme: light", 1)
            find = lambda s: dict(re.findall(r"--([\w-]+):\s*(#[0-9A-Fa-f]{6})", s))
            return find(dark), find(light)
        site = tokens((REPO / "static/style.css").read_text())
        for name, labels in (
            ("em-wave.svg", ("wavelength", "amplitude", "polarization", ">E<", ">B<")),
            ("retina-wiring.svg", ("cones", "horizontal", "bipolar", "ganglion", "center", "surround")),
        ):
            svg = (POST / name).read_text()
            ET.fromstring(svg)
            for label in labels:
                self.assertIn(label, svg)
            for ours, theirs in zip(tokens(svg), site):
                for token in ("bg", "fg", "fg-muted", "border"):
                    self.assertEqual(ours[token], theirs[token], (name, token))

    def test_figures_are_placed_in_order(self):
        text = (POST / "index.md").read_text()
        places = [text.index('src="em-wave.svg"')]
        places += [text.index(f'<widget src="{src}"') for src in WIDGETS]
        self.assertEqual(places, sorted(places))
        self.assertLess(places[-2], text.index('src="retina-wiring.svg"'))
        self.assertLess(text.index('src="retina-wiring.svg"'), places[-1])
        self.assertRegex(text, r"(?m)^widgets = true")


class Widgets(unittest.TestCase):

    def test_widget_code(self):
        node = find_node()
        if not node:
            if os.environ.get("REQUIRE_NODE") == "1":
                self.fail("node not found (REQUIRE_NODE=1)")
            self.skipTest("node not found")
        with tempfile.TemporaryDirectory() as tmp:
            for p in [*POST.glob("*.js"), *POST.glob("*.json")]:
                shutil.copy(p, tmp)
            Path(tmp, "package.json").write_text('{"type": "module"}')
            r = subprocess.run([node, str(REPO / "tests/color_check.mjs"), tmp],
                               capture_output=True, text=True, timeout=120)
            self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
            self.assertEqual(r.stdout.count("ok "), 21, r.stdout)


if __name__ == "__main__":
    unittest.main()
