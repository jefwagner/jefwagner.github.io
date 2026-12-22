"""The four-phases figure: two SVG panels, drawn to scale at 10 units/mm.

Colours repeat static/style.css (an <img> SVG cannot read the page's tokens);
tests/test_weld_figures.py checks that the two agree.
"""

U = 10.0            # svg units per mm
CX, TOP = 180.0, 200.0
W, H = 360, 300

STYLE = """
  :root { --bg:#0D1017; --fg:#BFBDB6; --fg-muted:#8A9199; --border:#1F2430;
    --solid:#3A414D; --liquid:#E76624; --gas:#1C3A56; --air:#0D1017;
    --plasma:#9887EF; --metal:#6B7380; --ghost:#3A414D; }
  @media (prefers-color-scheme: light) { :root { --bg:#FCFCFC; --fg:#5C6166;
    --fg-muted:#6B7178; --border:#E1E4E8; --solid:#DDE0E5; --liquid:#F47230;
    --gas:#D3E6F8; --air:#FCFCFC; --plasma:#8F7BEA; --metal:#8A9199;
    --ghost:#C3C8D0; } }
  text { font: 13px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
    fill: var(--fg); }
  .phase { font-weight: 600; } .sub { fill: var(--fg-muted); font-size: 12px; }
  .on { fill: var(--fg); font-size: 12px; }
  .lead { stroke: var(--fg-muted); stroke-width: 1; fill: none; }
"""


def path(points, close=True):
    d = "M" + "L".join(f"{x:.1f} {y:.1f}" for x, y in points)
    return d + ("Z" if close else "")


def pool_path(edge):
    right = [(CX + x * U, TOP + z * U) for x, z in edge]
    left = [(2 * CX - x, y) for x, y in reversed(right[:-1])]
    return path(right + left)


def torch(ghost):
    """Electrode, nozzle, gas and arc. The arc meets the plate at r_b = 4 mm."""
    fill = (lambda c: "var(--ghost)") if ghost else (lambda c: f"var(--{c})")
    tip, e = TOP - 30, 12
    gas = path([(CX - 62, 96), (CX - 105, TOP), (CX + 105, TOP), (CX + 62, 96)])
    arc = path([(CX - 4, tip), (CX - 40, TOP), (CX + 40, TOP), (CX + 4, tip)])
    electrode = path([(CX - e, 20), (CX - e, tip - 26), (CX - 3, tip),
                      (CX + 3, tip), (CX + e, tip - 26), (CX + e, 20)])
    wall = lambda s: path([(CX + s * 76, 20), (CX + s * 76, 70), (CX + s * 62, 98),
                           (CX + s * 72, 98), (CX + s * 88, 72), (CX + s * 88, 20)])
    parts = []
    if not ghost:
        parts.append(f'<path d="{gas}" fill="{fill("gas")}"/>')
        parts.append(f'<rect x="{CX-76}" y="20" width="152" height="52" fill="{fill("gas")}"/>'
                     f'<path d="{path([(CX-76,70),(CX-62,98),(CX+62,98),(CX+76,70)])}" fill="{fill("gas")}"/>')
    line = ' stroke="var(--ghost)" stroke-width="1.5"' if ghost else ""
    shade = "none" if ghost else None
    parts.append(f'<path d="{arc}" fill="{shade or fill("plasma")}"{line}/>')
    parts.append(f'<path d="{electrode}" fill="{shade or fill("metal")}"{line}/>')
    for s in (-1, 1):
        parts.append(f'<path d="{wall(s)}" fill="{shade or fill("metal")}"{line}/>')
    if ghost:
        parts.append(f'<path d="{gas}" fill="none"{line} stroke-dasharray="4 4"/>')
    return "\n".join(parts)


def plate(edge):
    return (f'<rect x="0" y="{TOP}" width="{W}" height="{H-TOP}" fill="var(--solid)"/>'
            f'\n<path d="{pool_path(edge)}" fill="var(--liquid)"/>')


def label(x, y, name, sub=None, anchor="start", to=None):
    tone = "on" if y > TOP else "sub"      # full ink on the plate
    out = [f'<text x="{x}" y="{y}" text-anchor="{anchor}" class="phase">{name}</text>']
    if sub:
        out.append(f'<text x="{x}" y="{y+15}" text-anchor="{anchor}" class="{tone}">{sub}</text>')
    if to:
        out.append(f'<path class="lead" d="M{to[0]} {to[1]}L{to[2]} {to[3]}"/>')
    return "\n".join(out)


def svg(title, body):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" '
            f'width="{W}" height="{H}" role="img">\n<title>{title}</title>\n'
            f'<style>{STYLE}</style>\n<rect width="{W}" height="{H}" '
            f'fill="var(--air)"/>\n{body}\n</svg>\n')


def figures(edge):
    import math
    scale = (f'<path class="lead" d="M300 284H350M300 280V288M350 280V288"/>'
             f'<text x="325" y="276" text-anchor="middle" class="on">5 mm</text>')
    four = "\n".join([
        torch(False), plate(edge),
        label(8, 40, "electrode", "tungsten", to=(82, 36, CX - 10, 50)),
        label(352, 40, "nozzle", anchor="end", to=(296, 36, CX + 84, 44)),
        label(8, 118, "gas", "shielding", to=(42, 114, CX - 58, 130)),
        label(352, 118, "gas", "air", anchor="end"),
        label(352, 170, "plasma", "arc", anchor="end", to=(290, 166, CX + 24, 184)),
        label(8, 262, "liquid", "melt pool", to=(56, 256, CX - 12, TOP + 12)),
        label(CX, 276, "solid", "plate", anchor="middle"), scale])
    # Gaussian flux exp(-3 r^2 / r_b^2): curve and arrows, r_b = 4 mm
    f = lambda r: 78 * math.exp(-3 * r * r / 16)
    base = TOP - 4
    curve = path([(CX + r / 10 * U, base - f(r / 10)) for r in range(-70, 71, 2)], False)
    arrows = "".join(
        f'<path d="M{CX+r*U:.1f} {base-f(r):.1f}V{base-6}" stroke="var(--liquid)" stroke-width="2"/>'
        f'<path d="M{CX+r*U-4:.1f} {base-7}h8l-4 7z" fill="var(--liquid)"/>'
        for r in (-3, -2, -1, 0, 1, 2, 3) if f(r) > 12)
    level0 = "\n".join([
        torch(True), plate(edge),
        f'<path d="{curve}" fill="none" stroke="var(--liquid)" stroke-width="2"/>', arrows,
        label(352, 150, "heat flux", "Gaussian", anchor="end", to=(276, 146, CX + 20, 140)),
        f'<path class="lead" d="M{CX} {TOP+38}H{CX+40}M{CX} {TOP+34}V{TOP+42}'
        f'M{CX+40} {TOP+34}V{TOP+42}"/><text x="{CX+48}" y="{TOP+43}" class="on">'
        f'r<tspan dy="3" font-size="9">b</tspan></text>',
        label(8, 262, "liquid", "melt pool", to=(56, 256, CX - 12, TOP + 12)),
        label(CX, 276, "solid", "plate", anchor="middle"), scale])
    return {"four-phases.svg": svg("Four phases of matter in an arc weld", four),
            "level-0.svg": svg("What Level 0 keeps", level0)}
