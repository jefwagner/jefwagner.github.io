# /// script
# requires-python = ">=3.11"
# ///
"""Draw em-wave.svg, the linearly polarized wave, into the color post.

Usage: uv run sim/color/wave_svg.py

Axes: travel is +x (right), E is y (up), B is z (towards the reader, drawn
down and to the left), so E x B points along the direction of travel.
"""

import math
from pathlib import Path

OUT = Path(__file__).resolve().parents[2] / "content/posts/color/em-wave.svg"
W, H = 440, 300
X0, Y0 = 84, 158           # start of the wave on the travel axis
LAM, CYCLES = 142, 2       # px per wavelength
E0, B0 = 78, 70            # px amplitudes
BX, BY = -0.52, 0.62       # unit z on screen


def project(x, e=0.0, b=0.0):
    return X0 + x + BX * b, Y0 - e + BY * b


def path(points, close=False):
    return "M" + "L".join(f"{x:.1f} {y:.1f}" for x, y in points) + ("Z" if close else "")


def arrow(tail, tip, cls, size=6):
    """A straight arrow, as a line and a filled head."""
    dx, dy = tip[0] - tail[0], tip[1] - tail[1]
    n = math.hypot(dx, dy)
    ux, uy = dx / n, dy / n
    base = (tip[0] - ux * size, tip[1] - uy * size)
    k = size * 0.45
    head = [tip, (base[0] - uy * k, base[1] + ux * k), (base[0] + uy * k, base[1] - ux * k)]
    return (f'<path class="{cls} line" d="{path([tail, base])}"/>'
            f'<path class="{cls} fill" d="{path(head, True)}"/>')


def lobe(field, half):
    """One half-wave: tinted area, outline and field vectors."""
    a, b = half * LAM / 2, (half + 1) * LAM / 2
    sample = lambda x: math.sin(2 * math.pi * x / LAM)
    at = (lambda x: project(x, e=E0 * sample(x))) if field == "e" else \
         (lambda x: project(x, b=B0 * sample(x)))
    curve = [at(a + (b - a) * i / 40) for i in range(41)]
    out = [f'<path class="{field} area" d="{path(curve, True)}"/>']
    for i in range(1, 6):
        x = a + (b - a) * i / 6
        out.append(arrow(project(x), at(x), field, 5))
    out.append(f'<path class="{field} curve" d="{path(curve)}"/>')
    return "".join(out)


def text(x, y, s, cls="", anchor="start"):
    return f'<text x="{x:.1f}" y="{y:.1f}" text-anchor="{anchor}" class="{cls}">{s}</text>'


def main():
    end = CYCLES * LAM
    parts = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" role="img">',
        "<title>Linearly polarized electromagnetic wave</title>",
        """<style>
  :root { --bg:#0D1017; --fg:#BFBDB6; --fg-muted:#8A9199; --border:#1F2430;
    --e:#E6B450; --b:#59C2FF; }
  @media (prefers-color-scheme: light) { :root { --bg:#FCFCFC; --fg:#5C6166;
    --fg-muted:#6B7178; --border:#E1E4E8; --e:#B36B00; --b:#1F6FB2; } }
  text { font: 14px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
    fill: var(--fg); }
  .name { font-weight: 600; font-size: 17px; }
  .line { fill: none; stroke-width: 1.2; } .curve { fill: none; stroke-width: 2.2; }
  .area { opacity: 0.14; }
  .e.line, .e.curve { stroke: var(--e); } .e.fill, .e.area { fill: var(--e); }
  .b.line, .b.curve { stroke: var(--b); } .b.fill, .b.area { fill: var(--b); }
  .axis.line, .dim.line { stroke: var(--fg-muted); } .axis.fill, .dim.fill { fill: var(--fg-muted); }
  .guide { stroke: var(--fg-muted); stroke-width: 1; stroke-dasharray: 3 3; fill: none; }
</style>""",
        f'<rect width="{W}" height="{H}" fill="var(--bg)"/>',
    ]
    # back to front: B away from the reader, the axis, E, B towards the reader
    parts += [lobe("b", h) for h in range(1, 2 * CYCLES, 2)]
    parts.append(arrow(project(-14), project(end + 50), "axis", 8))
    parts += [lobe("e", h) for h in range(2 * CYCLES)]
    parts += [lobe("b", h) for h in range(0, 2 * CYCLES, 2)]

    # wavelength, crest to crest of E
    c1, c2 = project(LAM / 4, e=E0), project(LAM * 5 / 4, e=E0)
    top = c1[1] - 22
    parts += [f'<path class="guide" d="M{c[0]:.1f} {c[1] - 3:.1f}V{top - 5:.1f}"/>' for c in (c1, c2)]
    mid = (c1[0] + c2[0]) / 2
    parts += [arrow((mid, top), (c1[0], top), "dim"), arrow((mid, top), (c2[0], top), "dim"),
              text(mid, top - 8, "wavelength λ", anchor="middle")]
    # amplitude, axis to crest of E, right of the second crest
    ax = c2[0] + 40
    parts += [f'<path class="guide" d="M{c2[0] + 3:.1f} {c2[1]:.1f}H{ax + 5:.1f}"/>',
              arrow((ax, (Y0 + c2[1]) / 2), (ax, Y0), "dim"),
              arrow((ax, (Y0 + c2[1]) / 2), (ax, c2[1]), "dim"),
              text(ax + 8, c2[1] + 16, "amplitude")]
    # polarization: the line E moves along
    px = 36
    parts += [arrow((px, Y0), (px, Y0 - E0), "e", 9), arrow((px, Y0), (px, Y0 + E0), "e", 9),
              text(6, Y0 + E0 + 20, "polarization"), text(6, Y0 + E0 + 37, "(along E)")]
    # field names and direction
    e = project(LAM / 4, e=E0)
    b = project(LAM * 5 / 4, b=B0)
    parts += [text(e[0] - 20, e[1] + 10, "E", "name", "end"),
              text(b[0] + 6, b[1] + 18, "B", "name"),
              text(W - 8, Y0 + 24, "travel", anchor="end")]
    parts.append("</svg>\n")
    OUT.write_text("\n".join(parts))
    print(f"wrote {OUT}")


if __name__ == "__main__":
    main()
