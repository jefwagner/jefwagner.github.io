"""Steady torch-frame heat conduction with advection and melting (NGSolve).

Solves, for x >= 0, the Level 0 model of content/posts/weld-0/index.md:

    -v dG(T)/dy = div(k(T) grad T),   k dT/dz = h_c (T - T_env) - q_S  at z=0

G is the advected enthalpy per volume (materials.py), so dG = rho dh. The
advection term is integrated by parts, which conserves latent heat however
coarsely the mushy zone is resolved. Lengths are in mm in the mesh and at the
interface of `Solution.at`; everything else is SI (see `solve`).
"""

import time
from dataclasses import dataclass, field

import numpy as np
from netgen.occ import Box, Glue, OCCGeometry, X, Y, Z
from ngsolve.krylovspace import GMRes
from ngsolve import (H1, BilinearForm, CoefficientFunction, GridFunction,
                     Integrate, LinearForm, Mesh, SetNumThreads, TaskManager,
                     VoxelCoefficient, dx, ds, exp, grad, specialcf, x, y)

import materials as m

SetNumThreads(4)
MM = 1e-3
POOL_BOX = (7.0, -14.0, 6.0, 5.0)      # x max, y min, y max, z max (mm)


@dataclass
class Params:
    P: float = 1800.0
    eta: float = 0.7
    rb: float = 4e-3
    v: float = 2e-3
    h_c: float = 25.0
    T_env: float = m.T_ENV
    constant: tuple | None = None      # (k, rho*cp): constant-property run


def make_mesh(h=0.5, scale=1.0, up=50.0, down=100.0, side=50.0, far=9.0):
    """Graded half-domain mesh; h is the element size in the pool box, mm."""
    up, down, side = up * scale, down * scale, side * scale
    outer = Box((0, -down, 0), (side, up, side))
    px, y0, y1, pz = POOL_BOX
    inner = Box((0, y0, 0), (px, y1, pz))
    inner.solids.maxh = h
    shape = Glue([outer - inner, inner])
    shape.solids.name = "steel"
    for f in shape.faces:
        c, n = f.center, None
        if abs(c.z) < 1e-9:
            f.name = "top"
        elif abs(c.y - up) < 1e-9:
            f.name = "inflow"
        elif abs(c.y + down) < 1e-9:
            f.name = "outflow"
        elif abs(c.x) < 1e-9:
            f.name = "symmetry"
        else:
            f.name = "far"
    return Mesh(OCCGeometry(shape).GenerateMesh(maxh=far, grading=0.25))


def curve(values, T):
    """Uniform 1 K table as a coefficient function of T (linear, clamped)."""
    return VoxelCoefficient((float(m.T[0]),), (float(m.T[-1]),), values,
                            linear=True, trafocf=T)


def smoothed(values, width):
    if width <= 0:
        return values
    n = int(4 * width)
    w = np.exp(-0.5 * (np.arange(-n, n + 1) / width) ** 2)
    # pad linearly so that constant slopes survive at the table ends
    left = values[0] + (values[1] - values[0]) * np.arange(-n, 0)
    right = values[-1] + (values[-1] - values[-2]) * np.arange(1, n + 1)
    return np.convolve(np.r_[left, values, right], w / w.sum(), "valid")


@dataclass
class Solution:
    mesh: object
    T: object
    p: Params
    info: dict = field(default_factory=dict)

    def at(self, xs, ys, zs):
        """Temperature (K) at points in mm; arrays broadcast together."""
        xs, ys, zs = np.broadcast_arrays(*(np.asarray(a, float)
                                           for a in (xs, ys, zs)))
        eps = 1e-7
        pts = self.mesh(np.maximum(xs, eps).ravel(), ys.ravel(),
                        np.maximum(zs, eps).ravel())
        return np.asarray(self.T(pts)).reshape(xs.shape)


def solve(mesh, p=Params(), order=2, widths=(80, 25, 8, 0), tol=1e-7,
          start=None, log=print, max_steps=40):
    """Damped Newton, sharpening the property curves through `widths` (K).

    The mesh is in mm. Scaling: k grad.grad dV gains 1e-3, advection 1e-6
    and surface terms 1e-6, so every term below is in watts.
    """
    t0 = time.time()
    V = H1(mesh, order=order, dirichlet="inflow")
    u, w = V.TnT()
    T = GridFunction(V)
    T.Set(CoefficientFunction(p.T_env))
    rb = p.rb / MM
    q = (3 * p.eta * p.P / (np.pi * p.rb**2)
         * exp(-3 * (x * x + y * y) / rb**2))
    dv, dt = dx(bonus_intorder=3), ds("top", bonus_intorder=6)
    dout = ds("outflow", bonus_intorder=3)

    def curves(width, constant):
        if constant:
            k0, c0 = constant
            zero = CoefficientFunction(0.0)
            return CoefficientFunction(k0), zero, c0 * (T - p.T_env), \
                CoefficientFunction(c0)
        k, g = smoothed(m.K, width), smoothed(m.G, width)
        return tuple(curve(a, T) for a in (k, np.gradient(k), g,
                                           np.gradient(g)))

    def forms(c):
        k, dk, g, dg = c
        gy = grad(w)[1]
        res = LinearForm(V)
        res += (MM * k * grad(T) * grad(w) + MM**2 * p.v * g * gy) * dv
        res += MM**2 * (p.h_c * (T - p.T_env) - q) * w * dt
        res += MM**2 * p.v * g * w * dout
        jac = BilinearForm(V)
        jac += (MM * (k * grad(u) * grad(w) + dk * u * grad(T) * grad(w))
                + MM**2 * p.v * dg * u * gy) * dv
        jac += MM**2 * p.h_c * u * w * dt + MM**2 * p.v * dg * u * w * dout
        return res, jac

    free = np.array(list(V.FreeDofs()))

    def linear_solve(mat, rhs, precond, rtol=1e-5):
        """GMRES, preconditioned by a Cholesky factor of the diffusion part.

        NGSolve's Cholesky must not be applied to the whole matrix: it is
        nonsymmetric, and the result is silently wrong. The true residual is
        checked here because GMRES reports the preconditioned one. It may be
        loose: Newton converges on the nonlinear residual, computed afresh.
        """
        size = lambda vec: np.linalg.norm(vec.FV().NumPy()[free])
        out, left = rhs.CreateVector(), rhs.CreateVector()
        out[:] = 0.0
        left.data = rhs
        total = max(size(rhs), 1e-300)
        # far below Newton's own target, a relative test is only roundoff
        floor = 1e-3 * tol * p.eta * p.P
        for _ in range(5):             # correct whatever residual remains
            out += GMRes(mat, left, pre=precond, maxsteps=400, tol=1e-8,
                         printrates=False)
            left.data = rhs - mat * out
            if size(left) < max(rtol * total, floor):
                break
        else:
            raise RuntimeError("linear solve failed: relative residual "
                               f"{size(left) / total:.1e}")
        return out

    def norm(res):
        res.Assemble()
        return np.linalg.norm(res.vec.FV().NumPy()[free])

    stages = [(0, p.constant)] if p.constant else [(w_, None) for w_ in widths]
    if start is not None:
        T.Set(start)
    elif not p.constant:
        stages = [(0, (30.0, 5.4e6))] + stages
    steps = 0
    with TaskManager():
        for width, constant in stages:
            res, jac = forms(curves(width, constant))
            r = norm(res)
            sym = BilinearForm(V, symmetric=True)
            sym += MM * curves(width, constant)[0] * grad(u) * grad(w) * dv
            sym += MM**2 * 25 * u * w * dt
            precond = sym.Assemble().mat.Inverse(V.FreeDofs(), "sparsecholesky")
            for it in range(max_steps):
                jac.Assemble()
                dT = linear_solve(jac.mat, res.vec, precond)
                old = T.vec.CreateVector()
                old.data = T.vec
                a = 1.0
                while True:
                    T.vec.data = old - a * dT
                    r_new = norm(res)
                    if r_new < (1 - 0.1 * a) * r or a < 1 / 64:
                        break
                    a /= 2
                r = r_new
                steps += 1
                change = a * np.abs(dT.FV().NumPy()).max()
                log(f"  width {width:3} it {it:2} damp {a:.3f} residual "
                    f"{r:.2e} W  max change {change:.2e} K"
                    f"  {time.time()-t0:.0f}s", flush=True)
                if r < tol * p.eta * p.P or change < 1e-3:
                    break
            else:
                if width == stages[-1][0]:
                    raise RuntimeError(f"Newton stalled: residual {r:.2e} W")

        # energy balance over the half domain, W; fluxes are direct integrals
        k, _, g, dg = curves(0, p.constant)
        n = specialcf.normal(3)
        I = lambda f, where: Integrate(f, mesh, definedon=mesh.Boundaries(where),
                                       order=8)
        flux = GridFunction(V ** 3)      # -k grad T, averaged onto nodes
        flux.Set(-k * grad(T))
        bal = dict(absorbed=MM**2 * I(q, "top"),
                   surface_loss=MM**2 * I(p.h_c * (T - p.T_env), "top"),
                   outflow=MM**2 * p.v * I(g, "outflow"),
                   inflow_conduction=MM * I(flux * n, "inflow"))
        bal["error"] = 1 - (bal["surface_loss"] + bal["outflow"]
                            + bal["inflow_conduction"]) / bal["absorbed"]
        # element Peclet number v h / (2 alpha), and where it peaks
        h = specialcf.mesh_size
        vol = Integrate(CoefficientFunction(1.0), mesh, element_wise=True)
        pe = Integrate(MM * p.v * h * dg / (2 * k), mesh, order=4,
                       element_wise=True)
        pe = np.array(pe) / np.array(vol)
    info = dict(ndof=V.ndof, elements=mesh.ne, newton_steps=steps,
                residual_W=float(r), seconds=round(time.time() - t0, 1),
                peclet_max=float(pe.max()),
                peclet_p99=float(np.percentile(pe, 99)),
                balance_W={a: float(b) for a, b in bal.items()})
    return Solution(mesh, T, p, info)


def pool(sol, T_iso=None, step=0.1):
    """Peak T and pool size (mm) from the T_iso isotherm (default liquidus)."""
    T_iso = m.T_L if T_iso is None else T_iso
    xs, zs = np.arange(0, 9.01, step), np.arange(0, 7.01, step)
    ys = np.arange(-20, 8.01, step)
    top = sol.at(xs[:, None], ys[None], 0.0)
    side = sol.at(0.0, ys[None], zs[:, None])

    def reach(grid, axis):
        """Furthest interpolated crossing along axis 0, over all y."""
        best = 0.0
        for j in range(grid.shape[1]):
            c = grid[:, j]
            i = np.flatnonzero(c > T_iso)
            if len(i) and i[-1] + 1 < len(c):
                i = i[-1]
                best = max(best, axis[i] + step * (c[i] - T_iso)
                           / (c[i] - c[i + 1]))
        return float(best)

    line = top[0]
    i = np.flatnonzero(line > T_iso)
    front = tail = 0.0
    if len(i):
        a, b = i[0], i[-1]
        tail = ys[a] - step * (line[a] - T_iso) / (line[a] - line[a - 1])
        front = ys[b] + step * (line[b] - T_iso) / (line[b] - line[b + 1])
    return dict(peak=float(top.max()), peak_y=float(ys[top.max(0).argmax()]),
                width=2 * reach(top, xs), depth=reach(side, zs),
                front=float(front), tail=float(tail),
                length=float(front - tail))
