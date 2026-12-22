"""Moving Gaussian surface source on a half-space, constant properties."""

import numpy as np


def moving_gaussian(xs, ys, zs, k, rho_cp, Q, v, rb, n=4000, s_max=60.0):
    """Temperature rise (K) at points in mm. Steady torch frame, wake at -y.

    Superposes instantaneous Gaussian sources of age t; t = s^2 removes the
    1/sqrt(t) singularity. s_max = 60 is an age of an hour (7 m of travel).
    """
    xs, ys, zs = (np.asarray(a, float)[..., None] * 1e-3 for a in (xs, ys, zs))
    al, a2 = k / rho_cp, rb**2 / 3
    q = (np.arange(n) + 0.5) / n
    s, ds = s_max * q**3, s_max * 3 * q**2 / n
    t = s * s
    e = (zs**2 / (4 * al * t)
         + (xs**2 + (ys + v * t) ** 2) / (4 * al * t + a2))
    f = np.exp(-e) / (np.pi * (4 * al * t + a2)) / np.sqrt(4 * np.pi * al)
    return 2 * Q / rho_cp * (f * 2 * ds).sum(-1)
