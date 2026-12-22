# /// script
# requires-python = ">=3.12,<3.13"
# dependencies = ["ngsolve==6.2.2608", "numpy==2.4.1"]
# ///
"""Run the weld-0 simulation cases. Not run by scripts/check or CI.

Usage:  uv run sim/weld-0/run.py CASE [CASE ...]

  validate  constant properties against the analytic solution
  base      the post's parameters; also samples the fields for export.py
  refine    as base, on a finer mesh
  domain    as base, on a domain 1.4 times larger
  melt      as base, sensitivity to the melting range (solidus/liquidus)
  sweep     coarser runs over P, v and r_b for the parameter explorer

Each case writes out/<case>.json (and .npz fields); out/ is gitignored.
notes/weld-0-simulation.md records the results.
"""

import itertools
import json
import sys
from multiprocessing import get_context
from pathlib import Path

import numpy as np

import analytic
import materials as m
import solver as s

OUT = Path(__file__).parent / "out"
H = 0.5                             # base element size in the pool box, mm
# sampled planes, mm: fine enough that bilinear interpolation is smooth
XS, YS, ZS = (np.arange(0, 20.01, 0.25), np.arange(-40, 16.01, 0.25),
              np.arange(0, 15.01, 0.25))


def save(name, **data):
    OUT.mkdir(exist_ok=True)
    (OUT / f"{name}.json").write_text(json.dumps(data, indent=1) + "\n")
    print(name, json.dumps(data))


def validate():
    k, c = 30.0, 5.4e6
    sol = s.solve(s.make_mesh(H), s.Params(h_c=0, constant=(k, c)))
    pts = np.array([(0, 0, 0), (0, -3, 0), (2, -1, 0), (3.4, -1, 0),
                    (0, 2.8, 0), (0, -1, 2), (0, -4.6, 0), (3, -3, 2),
                    (0, -15, 0), (8, -5, 5)], float)
    exact = analytic.moving_gaussian(*pts.T, k, c, 1260.0, 2e-3, 4e-3)
    fem = sol.at(*pts.T) - m.T_ENV
    save("validate", **sol.info, points_mm=pts.tolist(),
         exact_rise_K=exact.round(2).tolist(), fem_rise_K=fem.round(2).tolist(),
         max_error=float(np.abs(fem / exact - 1).max()))


def report(name, sol, **extra):
    save(name, **sol.info, liquidus=s.pool(sol), solidus=s.pool(sol, m.T_S),
         **extra)


def base():
    sol = s.solve(s.make_mesh(H))
    # independent of the FEM test functions: heat crossing the plane y = -30
    d = 0.5
    xs, zs = np.arange(d / 2, 50, d), np.arange(d / 2, 50, d)
    a, b, c = (sol.at(xs[:, None], y, zs[None]) for y in (-30.5, -30.0, -29.5))
    cell = (d * 1e-3) ** 2
    # advection carries heat towards -y; conduction does too if dT/dy > 0
    crossing = ((sol.p.v * m.table("G", b) + m.table("K", b) * (c - a) / 1e-3)
                .sum() * cell)
    xt, yt = np.arange(d / 2, 50, d), np.arange(-30 + d / 2, 50, d)
    loss = sol.p.h_c * (sol.at(xt[:, None], yt[None], 0) - m.T_ENV).sum() * cell
    inflow = sol.info["balance_W"]["inflow_conduction"]
    report("base", sol, plane_check_W=dict(
        crossing=float(crossing), loss_upstream=float(loss), inflow=inflow,
        error=float(1 - (crossing + loss + inflow) / 630)))
    top = sol.at(XS[:, None], YS[None], 0)
    side = sol.at(0, YS[None], ZS[:, None])
    # peak temperature seen by each (x, z), and the deepest cross-section
    fine = np.arange(-40, 10.01, 0.2)
    X, Z = np.meshgrid(XS, ZS)
    stack = np.array([sol.at(X, y, Z) for y in fine])
    j = np.array([(side[:, i] > m.T_L).sum() for i in range(len(YS))])
    depth = [np.interp(-m.T_L, -side[:, i], ZS) if j[i] else 0
             for i in range(len(YS))]
    y_cut = float(YS[int(np.argmax(depth))])
    np.savez_compressed(OUT / "base.npz", xs=XS, ys=YS, zs=ZS, top=top,
                        side=side, peak=stack.max(0), y_cut=y_cut,
                        cross=sol.at(X, y_cut, Z))


def refine():
    report("refine", s.solve(s.make_mesh(H * 0.65)))


def domain():
    report("domain", s.solve(s.make_mesh(H, scale=1.4)))


def melt():
    """The solidus is the least certain input: try a much lower range."""
    ts, tl = 1693.0, 1733.0            # MakeItFrom's generic 1018 entry
    fl = m.smoothstep(m.T, ts, tl)
    old = m.FL.copy()
    dG = m.RHO[1:] * m.L_F * np.diff(fl - old)
    m.G = m.G + np.concatenate([[0], np.cumsum(dG)])
    sol = s.solve(s.make_mesh(0.7))
    save("melt", **sol.info, T_S=ts, T_L=tl, liquidus=s.pool(sol, tl),
         liquidus_as_base=s.pool(sol))


def sweep_group(group):
    """All powers for one (r_b, v), each warm-started from the last."""
    rb, v = group
    done = OUT / f"sweep-{rb*1e3:.0f}-{v*1e3:.0f}.json"
    if done.exists():                  # resume an interrupted sweep
        return json.loads(done.read_text())
    s.SetNumThreads(1)
    runs, last, me = [], None, s.make_mesh(0.8)
    xs, ys = np.arange(0, 12.01, 0.1), np.arange(-25, 9.01, 0.25)
    zs = np.arange(0, 9.01, 0.1)
    for P in (1200.0, 1500.0, 1800.0, 2100.0, 2400.0):
        sol = s.solve(me, s.Params(P=P, v=v, rb=rb), widths=(25, 0),
                      start=last, log=lambda *a, **k: None)
        last = sol.T
        top = sol.at(xs[:, None], ys[None], 0)
        side = sol.at(0, ys[None], zs[:, None])
        half = [float(np.interp(-m.T_L, -top[:, i], xs))
                if top[0, i] > m.T_L else 0.0 for i in range(len(ys))]
        deep = [float(np.interp(-m.T_L, -side[:, i], zs))
                if side[0, i] > m.T_L else 0.0 for i in range(len(ys))]
        runs.append(dict(P=P, v=v, rb=rb, **s.pool(sol),
                         balance_error=sol.info["balance_W"]["error"],
                         seconds=sol.info["seconds"], y0=ys[0], dy=0.25,
                         half=np.round(half, 2).tolist(),
                         deep=np.round(deep, 2).tolist()))
        print(P, v, rb, {k: round(runs[-1][k], 2) for k in
                         ("peak", "width", "depth", "length")},
              round(sol.info["seconds"]), flush=True)
    done.write_text(json.dumps(runs))
    return runs


def sweep():
    """Pool outlines and peak T over P, v and r_b, three groups at a time.

    Delete out/sweep-*.json to recompute finished groups."""
    groups = list(itertools.product((3e-3, 4e-3, 5e-3), (1e-3, 2e-3, 4e-3)))
    with get_context("spawn").Pool(3) as pool:
        runs = sum(pool.map(sweep_group, groups, chunksize=1), [])
    save("sweep", runs=runs)


if __name__ == "__main__":
    cases = dict(validate=validate, base=base, refine=refine, domain=domain,
                 melt=melt, sweep=sweep)
    if not sys.argv[1:] or set(sys.argv[1:]) - set(cases):
        sys.exit(__doc__)
    for case in sys.argv[1:]:
        cases[case]()
