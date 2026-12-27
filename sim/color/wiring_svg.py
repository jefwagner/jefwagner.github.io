# /// script
# requires-python = ">=3.11"
# ///
"""Draw retina-wiring.svg, the center-surround circuit, into the color post.

Usage: uv run sim/color/wiring_svg.py

A schematic: signals run top to bottom. (In the eye the light comes from the
ganglion cell side, and passes through these layers to reach the cones.)
"""

from pathlib import Path

OUT = Path(__file__).resolve().parents[2] / "content/posts/color/retina-wiring.svg"
W, H = 440, 352
CX = 220                          # center column
CONES = [84, 146, CX, 294, 356]
TIP, BODY, END = 56, 100, 148     # cone tip, cell body, output terminal
HZ, BI, GA = 178, 232, 304        # horizontal, bipolar and ganglion cells


def text(x, y, s, cls="", anchor="start"):
    return f'<text x="{x}" y="{y}" text-anchor="{anchor}" class="{cls}">{s}</text>'


def line(d, cls="wire"):
    return f'<path class="{cls}" d="{d}"/>'


def cone(x):
    cls = "center" if x == CX else "around"
    return (line(f"M{x} {BODY}V{END}", f"wire {cls}")
            + f'<path class="cell {cls}" d="M{x - 4} {TIP}Q{x} {TIP - 5} {x + 4} {TIP}L{x + 9} {BODY - 14}H{x - 9}Z"/>'
            + f'<circle class="cell {cls}" cx="{x}" cy="{BODY}" r="10"/>'
            + f'<circle class="cell {cls}" cx="{x}" cy="{END}" r="5"/>'
            + line(f"M{x} 24V42", "light") + f'<path class="lighthead" d="M{x - 4} 41h8l-4 7z"/>')


def main():
    p = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" role="img">',
        "<title>Center-surround wiring in the retina</title>",
        """<style>
  :root { --bg:#0D1017; --fg:#BFBDB6; --fg-muted:#8A9199; --border:#1F2430;
    --c:#E6B450; --h:#59C2FF; }
  @media (prefers-color-scheme: light) { :root { --bg:#FCFCFC; --fg:#5C6166;
    --fg-muted:#6B7178; --border:#E1E4E8; --c:#B36B00; --h:#1F6FB2; } }
  text { font: 14px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
    fill: var(--fg); }
  .sub { fill: var(--fg-muted); font-size: 13px; } .sign { font-size: 20px; font-weight: 600; }
  .wire { fill: none; stroke: var(--fg-muted); stroke-width: 2; }
  .cell { fill: var(--fg-muted); } .halo { fill: none; stroke: var(--bg); stroke-width: 8; }
  .wire.center { stroke: var(--c); } .cell.center { fill: var(--c); }
  .wire.h { stroke: var(--h); } .cell.h { fill: var(--h); }
  .light { fill: none; stroke: var(--fg); stroke-width: 1.5; } .lighthead { fill: var(--fg); }
</style>""",
        f'<rect width="{W}" height="{H}" fill="var(--bg)"/>',
        text(CX, 16, "center", anchor="middle"),
        text((CONES[0] + CONES[1]) // 2, 16, "surround", anchor="middle"),
        text((CONES[3] + CONES[4]) // 2, 16, "surround", anchor="middle"),
        text(6, 34, "light", "sub"),
    ]
    p += [cone(x) for x in CONES]
    # horizontal cell: collects from the surround, feeds back on the center
    p.append(line(f"M{CONES[0]} {HZ}H{CONES[4]}", "wire h"))
    p += [line(f"M{x} {HZ}V{END + 8}", "wire h") for x in CONES if x != CX]
    p.append(f'<ellipse class="cell h" cx="115" cy="{HZ}" rx="15" ry="9"/>')
    for s in (-1, 1):
        p.append(line(f"M{CX + s * 34} {HZ}Q{CX + s * 32} {END} {CX + s * 15} {END}", "wire h"))
        p.append(f'<path class="cell h" d="M{CX + s * 8} {END}l{s * 9} -5v10z"/>')
    p.append(text(CX + 34, END - 4, "\u2212", "sign", "middle"))
    p.append(text(CX - 34, END - 4, "\u2212", "sign", "middle"))
    # center column, crossing over the horizontal cell
    p += [line(f"M{CX} {END + 12}V{BI}", "halo"),
          line(f"M{CX} {END + 9}V{GA}", "wire center"),
          line(f"M{CX - 7} {END + 9}H{CX + 7}", "wire center"),
          f'<ellipse class="cell center" cx="{CX}" cy="{BI}" rx="10" ry="14"/>',
          line(f"M{CX - 7} {GA - 22}H{CX + 7}", "wire center"),
          f'<circle class="cell center" cx="{CX}" cy="{GA}" r="15"/>']
    # axon with a spike train
    d = f"M{CX + 15} {GA}H262"
    for x in (262, 284, 306, 328, 350, 372):
        d += f"H{x}l3 -20l3 20"
    p += [line(d + "H400", "wire center"), f'<path class="cell center" d="M398 {GA - 5}l10 5l-10 5z"/>']
    p += [text(376, BODY + 5, "cones"),
          text(CONES[3] - 6, HZ + 20, "horizontal cell"),
          text(CX - 20, BI, "bipolar cell", anchor="end"),
          text(CX - 20, BI + 17, "ON or OFF", "sub", "end"),
          text(CX - 24, GA + 5, "ganglion cell", anchor="end"),
          text(320, GA + 24, "spikes to the brain", "sub", "middle"),
          "</svg>\n"]
    OUT.write_text("\n".join(p))
    print(f"wrote {OUT}")


if __name__ == "__main__":
    main()
