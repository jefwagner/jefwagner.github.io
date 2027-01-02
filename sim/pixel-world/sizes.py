# /// script
# requires-python = ">=3.10"
# ///
"""Tile sizes that fit both kinds of view: the table in the pixel-world post.

Usage: uv run sim/pixel-world/sizes.py      (prints the markdown table)

L x W is the floor tile in a straight view. In a diagonal view it is a diamond
2p wide and q high. The straight views have scale 1. The diagonal views have
scales s_x and s_y and their own viewing angle, fixed by
    p = s_x L / sqrt(2),  q = sqrt(2) s_y L sin(theta45),
    s_y cos(theta45) = cos(theta0)      (walls equally tall in every view).
Neighboring diamonds are q/2 apart vertically, so q must be even.
"""

from math import asin, atan2, cos, degrees, hypot, radians, sqrt

MAX_L = 34
MAX_TILT = 2.0        # degrees of theta0 from 30
MAX_STRETCH = 0.011   # of s_x and s_y from 1
MAX_MISMATCH = 0.6    # degrees between theta0 and theta45
DEMO = (14, 7, 10, 10)


def camera(L, W, p, q):
    """s_x, s_y, theta0 and theta45 (degrees)."""
    theta0 = asin(W / L)
    up, along = q / (sqrt(2) * L), cos(theta0)      # s_y sin, s_y cos of theta45
    return sqrt(2) * p / L, hypot(up, along), degrees(theta0), degrees(atan2(up, along))


def search():
    """All (L, W, p, q) within the limits above, sorted."""
    found = []
    for L in range(2, MAX_L + 1):
        for W in range(1, L):
            for p in range(1, L + 1):
                for q in range(2, 2 * L, 2):
                    sx, sy, t0, t45 = camera(L, W, p, q)
                    if (abs(t0 - 30) <= MAX_TILT + 1e-9 and abs(t45 - t0) <= MAX_MISMATCH
                            and max(abs(sx - 1), abs(sy - 1)) <= MAX_STRETCH):
                        found.append((L, W, p, q))
    return found


def row(size):
    sx, sy, t0, t45 = camera(*size)
    cells = [*map(str, size), f"{abs(sx - 1):.4f}", f"{abs(sy - 1):.4f}", f"{abs(t0 - t45) / 30:.4f}"]
    if size == DEMO:
        cells = [f"**{c}**" for c in cells]
    return "| " + " | ".join(cells) + " |"


def table():
    head = [r"`$L$`", r"`$W$`", r"`$p$`", r"`$q$`", r"`$\lvert s_x - 1\rvert$`",
            r"`$\lvert s_y - 1\rvert$`", r"`$\lvert\theta_0 - \theta_{45}\rvert / 30°$`".replace("°", r"^\circ")]
    return "\n".join(["| " + " | ".join(head) + " |", "|" + "--:|" * len(head), *map(row, search())])


if __name__ == "__main__":
    print(table())
