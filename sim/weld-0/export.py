# /// script
# requires-python = ">=3.12"
# dependencies = ["numpy==2.4.1"]
# ///
"""Write the figure data and SVGs for the weld-0 post from run.py's output.

Usage:  uv run sim/weld-0/export.py          (after: run.py base sweep)
"""

import json
from pathlib import Path

import numpy as np

import materials as m
import phases

HERE = Path(__file__).parent
OUT, POST = HERE / "out", HERE.parents[1] / "content/posts/weld-0"


def dump(name, data):
    path = POST / name
    path.write_text(json.dumps(data, separators=(",", ":")) + "\n")
    print(f"{name}: {path.stat().st_size / 1e3:.0f} kB")


def grid(u, w, t):
    """t[w, u] as whole kelvins, row by row."""
    return dict(u0=float(u[0]), du=float(u[1] - u[0]), nu=len(u),
                w0=float(w[0]), dw=float(w[1] - w[0]), nw=len(w),
                t=np.rint(t).astype(int).ravel().tolist())


def fields():
    f = np.load(OUT / "base.npz")
    info = json.loads((OUT / "base.json").read_text())
    pool = {k: round(v, 3) for k, v in info["liquidus"].items()}
    dump("weld-fields.json", dict(
        params=dict(P=1800, eta=0.7, rb_mm=4, v_mm_s=2, h_c=25, T_env=293),
        T_S=m.T_S, T_L=round(float(m.T_L), 1), T_A1=m.T_A1,
        T_A3=round(float(m.T_A3), 1), y_cut=float(f["y_cut"]), pool=pool,
        grids=dict(top=grid(f["ys"], f["xs"], f["top"]),
                   side=grid(f["ys"], f["zs"], f["side"]),
                   cross=grid(f["xs"], f["zs"], f["cross"]),
                   peak=grid(f["xs"], f["zs"], f["peak"]))))
    return f, pool


def materials():
    """Curves for plotting. Each property has [start, end] ranges that are
    extrapolated or held constant beyond its data."""
    t = np.unique(np.r_[np.arange(293, 3401, 12), np.arange(980, 1050, 2),
                        np.arange(1740, 1792, 2), 2000, 3133])
    r = lambda name, d, k=1.0: (m.table(name, t) * k).round(d).tolist()
    dump("weld-materials.json", dict(
        T=t.tolist(), T_S=m.T_S, T_L=round(float(m.T_L), 1),
        k=r("K", 2), rho=r("RHO", 1), cp=r("CP", 1), h=r("H", 4, 1e-6),
        extrapolated=dict(k=[[2000, 3400]], rho=[[2000, 3400]],
                          cp=[[1665, m.T_S], [3133, 3400]], h=[[3133, 3400]])))


def sweep():
    path = OUT / "sweep.json"
    if not path.exists():
        print("no sweep.json: skipped the parameter explorer data")
        return
    d = json.loads(path.read_text())
    keep = ("P", "v", "rb", "peak", "width", "depth", "length", "half", "deep")
    runs = [{k: (round(r[k], 3) if isinstance(r[k], float) and k not in ("v", "rb")
                 else r[k]) for k in keep} for r in d["runs"]]
    dump("weld-sweep.json", dict(y0=d["runs"][0]["y0"], dy=d["runs"][0]["dy"],
                                 T_L=round(float(m.T_L), 1), runs=runs))


if __name__ == "__main__":
    f, pool = fields()
    materials()
    sweep()
    # pool boundary in cross-section: furthest x melted, at each depth
    peak, xs, zs = f["peak"], f["xs"], f["zs"]
    edge = [(float(np.interp(-m.T_L, -row, xs)), float(z))
            for row, z in zip(peak, zs) if row[0] > m.T_L]
    edge.append((0.0, pool["depth"]))
    for name, svg in phases.figures(edge).items():
        (POST / name).write_text(svg)
        print(name)
