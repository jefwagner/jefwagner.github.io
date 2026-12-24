# /// script
# requires-python = ">=3.11"
# ///
"""Export the color post's cone and display data to its page bundle.

Usage: uv run sim/color/export.py            (writes color-data.json)
       uv run sim/color/export.py --check    (compares the committed file)

Downloads the tables from colour-science/colour at a pinned commit, checks
each file's sha256, and parses the literals without running any of the code.
Needs the network; not run by CI. Sources: notes/color-data.md.
"""

import ast
import hashlib
import json
import sys
import urllib.request
from pathlib import Path

COMMIT = "fd4f08c8e08baed1349a73abf05ec7eac24debd4"
BASE = f"https://raw.githubusercontent.com/colour-science/colour/{COMMIT}/colour/"
OUT = Path(__file__).resolve().parents[2] / "content/posts/color/color-data.json"
CONES = ("colorimetry/datasets/cmfs.py", "DATA_CMFS_LMS",
         "Stockman & Sharpe 2 Degree Cone Fundamentals",
         "a53076b9e6be4843443067986c925898d40a3c32c4eef9cb32ff08ca42e6493d")
CRT = ("characterisation/datasets/displays/crt/primaries.py",
       "DATA_DISPLAY_PRIMARIES_CRT", "Typical CRT Brainard 1997",
       "49148ee6ebd0b05220456fad4a62572ba41bd6051f1a71e348297838d3422bfe")
LCD = ("characterisation/datasets/displays/lcd/primaries.py",
       "DATA_DISPLAY_PRIMARIES_LCD", "Apple Studio Display",
       "decee7ccb2d7c2db2f5c55788746749d6b867cc714d1bfe967c960b55c69f81e")
TRANSFORM = ("colorimetry/transformations.py",
             "LMS_2_degree_cmfs_to_XYZ_2_degree_cmfs",
             "bca95fc2d7209d63deb4e8e8123535719632a4662e1a585a976f2ab9c1d02aaa")


def fetch(path, sha):
    with urllib.request.urlopen(BASE + path, timeout=30) as r:
        raw = r.read()
    if hashlib.sha256(raw).hexdigest() != sha:
        raise SystemExit(f"{path}: sha256 differs from the pinned file")
    return ast.parse(raw)


def table(path, name, key, sha):
    """{start, step, values: [[a, b, c], ...]} for one evenly spaced table."""
    for node in fetch(path, sha).body:
        if isinstance(node, ast.AnnAssign) and node.target.id == name:
            rows = sorted(ast.literal_eval(node.value)[key].items())
            break
    else:
        raise SystemExit(f"{path}: no {name}")
    start, step = rows[0][0], rows[1][0] - rows[0][0]
    if any(w != start + i * step for i, (w, _) in enumerate(rows)):
        raise SystemExit(f"{key}: wavelengths are not evenly spaced")
    return {"name": key, "start": int(start), "step": int(step),
            "values": [list(v) for _, v in rows]}


def matrix(path, function, sha):
    """The 3x3 literal assigned to M inside the named function."""
    for node in fetch(path, sha).body:
        if isinstance(node, ast.FunctionDef) and node.name == function:
            for a in ast.walk(node):
                if isinstance(a, ast.Assign) and getattr(a.targets[0], "id", "") == "M":
                    return ast.literal_eval(a.value.args[0])
    raise SystemExit(f"{path}: no matrix in {function}")


def main():
    data = {
        "source": f"https://github.com/colour-science/colour/tree/{COMMIT}",
        "license": "BSD-3-Clause, Copyright 2013 Colour Developers; "
                   "full notice in notes/color-data.md",
        "cones": table(*CONES), "crt": table(*CRT), "lcd": table(*LCD),
        "lms_to_xyz": matrix(*TRANSFORM),
    }
    text = json.dumps(data, separators=(",", ":")) + "\n"
    if "--check" in sys.argv[1:]:
        if OUT.read_text() != text:
            raise SystemExit(f"{OUT.name} differs from the pinned source")
        print(f"{OUT.name} matches the pinned source")
    else:
        OUT.write_text(text)
        print(f"wrote {OUT} ({len(text)} bytes)")


if __name__ == "__main__":
    main()
