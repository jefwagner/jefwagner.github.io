# /// script
# requires-python = ">=3.10"
# ///
"""Draw tile-geometry.svg, one floor and one wall tile in both kinds of view.

Usage: uv run sim/pixel-world/tile_svg.py

Sizes are the demo's, 10 drawing units per pixel: L 14, W 7, V 12, p 10, q 10.
"""

from pathlib import Path

OUT = Path(__file__).resolve().parents[2] / "content/posts/pixel-world/tile-geometry.svg"
K = 10
L, W, V, P, Q = (K * n for n in (14, 7, 12, 10, 10))
WIDTH, HEIGHT = 560, 325


def text(x, y, s, anchor="middle", cls="label"):
    return f'<text x="{x:g}" y="{y:g}" text-anchor="{anchor}" class="{cls}">{s}</text>'


def shape(points, cls):
    return f'<polygon class="{cls}" points="{" ".join(f"{x:g},{y:g}" for x, y in points)}"/>'


def measure(x1, y1, x2, y2):
    """A dimension line with a tick at each end. Horizontal or vertical."""
    dx, dy = (0, 4) if y1 == y2 else (4, 0)
    return "".join(f'<path class="dim" d="M{a:g} {b:g}L{c:g} {d:g}"/>' for a, b, c, d in (
        (x1, y1, x2, y2), (x1 - dx, y1 - dy, x1 + dx, y1 + dy), (x2 - dx, y2 - dy, x2 + dx, y2 + dy)))


def guide(x1, y1, x2, y2):
    return f'<path class="guide" d="M{x1:g} {y1:g}L{x2:g} {y2:g}"/>'


def cardinal(x, y):
    """Floor tile with a wall below its near edge; (x, y) is the top left."""
    return [
        shape([(x, y), (x + L, y), (x + L, y + W), (x, y + W)], "floor"),
        shape([(x, y + W), (x + L, y + W), (x + L, y + W + V), (x, y + W + V)], "wall"),
        measure(x, y - 14, x + L, y - 14), text(x + L / 2, y - 21, "L"),
        measure(x - 14, y, x - 14, y + W), text(x - 22, y + W / 2 + 5, "W", "end"),
        measure(x - 14, y + W, x - 14, y + W + V), text(x - 22, y + W + V / 2 + 5, "V", "end"),
    ]


def diagonal(x, y):
    """The same from a corner; (x, y) is the diamond's left corner."""
    low = y + Q / 2                                   # near corner
    right, foot = x + 2 * P, low + V
    return [
        shape([(x, y), (x + P, y - Q / 2), (right, y), (x + P, low)], "floor"),
        shape([(x, y), (x + P, low), (x + P, foot), (x, y + V)], "wall"),
        guide(x, y, x, y - Q / 2 - 14), guide(right, y, right, y - Q / 2 - 14),
        measure(x, y - Q / 2 - 14, right, y - Q / 2 - 14), text(x + P, y - Q / 2 - 21, "2p"),
        guide(x + P, y - Q / 2, right + 14, y - Q / 2), guide(x + P, low, right + 14, low),
        measure(right + 14, y - Q / 2, right + 14, low), text(right + 22, y + 5, "q", "start"),
        measure(x - 14, y, x - 14, y + V), text(x - 22, y + V / 2 + 5, "V", "end"),
        guide(x, y + V, x, foot + 14), guide(x + P, foot, x + P, foot + 14),
        measure(x, foot + 14, x + P, foot + 14), text(x + P / 2, foot + 31, "p"),
        guide(x, y + V, x + P + 14, y + V), guide(x + P, foot, x + P + 14, foot),
        measure(x + P + 14, y + V, x + P + 14, foot), text(x + P + 22, y + V + Q / 4 + 5, "q/2", "start"),
    ]


def svg():
    parts = [text(125, 16, "cardinal view", cls="title"), text(412, 16, "diagonal view", cls="title"),
             *cardinal(55, 61), *diagonal(312, 111)]
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {WIDTH} {HEIGHT}" role="img">
<style>
  :root {{ --bg: #0D1017; --fg: #BFBDB6; --fg-muted: #8A9199; --border: #1F2430; --floor: #35533A; --wall: #6B3A3F; }}
  @media (prefers-color-scheme: light) {{
    :root {{ --bg: #FCFCFC; --fg: #5C6166; --fg-muted: #6B7178; --border: #E1E4E8; --floor: #C6E3C4; --wall: #EBC4C4; }}
  }}
  polygon {{ stroke: var(--fg); stroke-width: 1.5; stroke-linejoin: round; }}
  .floor {{ fill: var(--floor); }} .wall {{ fill: var(--wall); }}
  .dim {{ stroke: var(--fg); stroke-width: 1.25; }}
  .guide {{ stroke: var(--fg-muted); stroke-width: 1; stroke-dasharray: 3 3; }}
  text {{ fill: var(--fg); font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }}
  .label {{ font-size: 17px; font-style: italic; }}
  .title {{ font-size: 15px; font-weight: 600; }}
</style>
<rect width="{WIDTH}" height="{HEIGHT}" fill="var(--bg)"/>
{chr(10).join(parts)}
</svg>
"""


if __name__ == "__main__":
    OUT.write_text(svg())
    print(OUT)
