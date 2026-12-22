"""Material model for AISI 1018, from published data.

Sources, ranges and gaps are recorded in notes/weld-0-materials.md. SI units,
temperatures in K. Import `T`, `K`, `RHO`, `CP`, `FL`, `H`, `G` (tables on a
uniform 1 K grid) or call `table(name, T)`.

  H(T) specific enthalpy, J/kg, zero at T_ENV:  dH = cp dT + L_f df_l
  G(T) advected enthalpy per volume, J/m^3:     dG = rho(T) dH

The post's advection term rho(T) v dh/dy is exactly v dG/dy, so G is what the
solver transports and what the energy balance must use.
"""

import numpy as np

T_ENV = 293.0
C, MN = 0.18, 0.75          # wt%: 1018 mid-range
T_A1 = 990.0                                                    # Mills Eq. 15
T_A3 = 1171 - 584 * C + 593 * C**2 - 190 * C**3                 # Mills Eq. 13
T_L = (1801 - 60.1 * C - 6.14 * C**2 - 4.26 * MN
       + 0.453 * MN * C)                                        # Mills Eq. 9
T_S = 1745.0                # ASTM A36 (Zhang, Kim & DebRoy 2004), not 1018
T_BOIL = 3133.0             # iron, 1 bar (JANAF)
M_FE = 55.845e-3            # kg/mol
L_F = (72.452 - 58.645) * 1e3 / M_FE                            # JANAF
CP_LIQ = 46.024 / M_FE                                          # JANAF
K_RHO_MAX = 2000.0          # end of Mills' k and rho data; held beyond
# JANAF gamma-Fe heat capacity, J/(mol K); the last value is extrapolated
# along the same line to cover steel, which stays austenitic up to melting.
JANAF_GAMMA = ([1473.0, 1500, 1600, 1665, 1800],
               [36.300, 36.526, 37.363, 37.907, 39.037])


def smoothstep(t, a, b):
    s = np.clip((t - a) / (b - a), 0, 1)
    return s * s * (3 - 2 * s)


def liquid_fraction(t):
    return smoothstep(t, T_S, T_L)


def cp_solid(t):
    """EN 1993-1-2 to 1200 C, then JANAF gamma iron."""
    c = np.asarray(t, float) - 273.0
    low = 425 + 0.773 * c - 1.69e-3 * c**2 + 2.22e-6 * c**3
    with np.errstate(divide="ignore", invalid="ignore"):
        rise = 666 + 13002 / (738 - c)
        fall = 545 + 17820 / (c - 731)
    out = np.where(c < 600, low, np.where(c < 735, rise,
                   np.where(c < 900, fall, 650.0)))
    gamma = np.interp(t, *JANAF_GAMMA) / M_FE
    return np.where(c > 1200, gamma, out)


def k_solid(t):
    """EN 1993-1-2 ferrite to 800 C, Mills Eq. 40 austenite above 1184 K."""
    ferrite = 54 - 0.0333 * (np.asarray(t, float) - 273)
    austenite = 25.4 + 0.013 * (t - 1184.0)
    bridge = np.interp(t, [1073.0, 1184.0], [54 - 0.0333 * 800, 25.4])
    return np.where(t < 1073, ferrite, np.where(t < 1184, bridge, austenite))


def k_liquid(t):
    """Mills: k_l(T_l) = k_s(T_l)/1.07, rising 0.015 W/(m K^2)."""
    return (k_solid(np.array(T_L)) / 1.07
            + 0.015 * (np.minimum(t, K_RHO_MAX) - T_L))


def rho_solid(t):
    c = np.asarray(t, float) - 273.0
    alpha = 7870 - 0.297 * c - 5.62e-5 * c**2                   # Mills Eq. 25
    gamma = (8100 - 0.506 * c) * (1 - 1.46e-2 * C)              # Eqs. 24, 26
    f = smoothstep(t, T_A1, T_A3)
    return (1 - f) * alpha + f * gamma


def rho_liquid(t):
    at_melt = rho_solid(np.array(T_L)) - 42 - 250    # gamma->delta->liquid
    return at_melt - 0.835 * (np.minimum(t, K_RHO_MAX) - T_L)   # Eq. 28


def mix(solid, liquid, t):
    f = liquid_fraction(t)
    return (1 - f) * solid(t) + f * liquid(t)


def cumulative(y, x):
    return np.concatenate([[0], np.cumsum((y[1:] + y[:-1]) / 2 * np.diff(x))])


T_FINE = np.linspace(T_ENV - 93, 8000, 78001)
_cp = mix(cp_solid, lambda t: np.full_like(t, CP_LIQ), T_FINE)
_fl = liquid_fraction(T_FINE)
_rho = mix(rho_solid, rho_liquid, T_FINE)
_dh = (_cp[1:] + _cp[:-1]) / 2 * np.diff(T_FINE) + L_F * np.diff(_fl)
_h = np.concatenate([[0], np.cumsum(_dh)])
_g = np.concatenate([[0], np.cumsum((_rho[1:] + _rho[:-1]) / 2 * _dh)])
_h -= np.interp(T_ENV, T_FINE, _h)
_g -= np.interp(T_ENV, T_FINE, _g)

T = np.arange(T_ENV - 93, 8000.5, 1.0)
CP, FL, RHO, H, G = (np.interp(T, T_FINE, a) for a in (_cp, _fl, _rho, _h, _g))
K = mix(k_solid, k_liquid, T)


def table(name, t):
    return np.interp(t, T, globals()[name])


if __name__ == "__main__":
    print(f"T_A1 {T_A1:.0f}  T_A3 {T_A3:.0f}  T_S {T_S:.0f}  T_L {T_L:.1f} K"
          f"  L_f {L_F/1e3:.1f} kJ/kg  cp_liq {CP_LIQ:.0f}")
    print("T_K    k     rho    cp     h(MJ/kg)  G(GJ/m3)")
    for t in (293, 500, 800, 1000, 1008, 1084, 1200, 1473, 1700, 1745, 1766,
              1787, 2000, 3133, 4500):
        print(f"{t:5d} {table('K',t):6.2f} {table('RHO',t):7.1f}"
              f" {table('CP',t):6.0f} {table('H',t)/1e6:8.4f}"
              f" {table('G',t)/1e9:8.4f}")
