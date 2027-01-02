# Figures of the pixel-world post

What is behind the figures in `content/posts/pixel-world/`, and how to change
them.

## Source

- jef's pixel-world repo, <https://github.com/jefwagner/pixel-world>, commit
  `bbb127e`, MIT license, copyright Jef Wagner.
- `village-ne.png` is copied unchanged from its `notes/pictures/`. That picture is
  made by the repo's own tools.
- No code is copied. The widgets use the same sizes, and the geometry is written
  again for this post.
- The live demo is loaded from <https://jefwagner.github.io/pixel-world/>, only
  after a click. Its page layout (a 160 x 120 picture at a whole-number scale, with
  one line of help below) sets the frame's height in `demo.js`.

## Files

| File | What it does |
|---|---|
| `pixel-math.js` | diamond pixels, block rasterizer, scroll state |
| `pixel-draw.js` | canvas drawing for the three drawn widgets |
| `pixel-page.js` | canvas, buttons, sliders, play loop |
| `demo.js`, `diamond-pixels.js`, `block-rotation.js`, `smooth-scroll.js` | the widgets |
| `sim/pixel-world/tile_svg.py` | writes `tile-geometry.svg` |
| `sim/pixel-world/sizes.py` | prints the post's table of sizes |

`tests/test_pixel_world_figures.py` checks them all. It fails if the table or the
diagram no longer matches its script.

## Geometry

- The diamond is `2p` wide and `q` high. Neighbors are `(p, q/2)` apart, so `q` is
  even.
- Pixel centers are at half-integers. A center on a top or left edge is inside.
- 20x9 and 18x10 are the same diamond, centered on a half-integer or a whole y.
- The block rasterizer draws every face of every block with a depth test, hidden
  ones included. It shows no face between two blocks in any view.

## Widget heights

These widgets set their own height from their width (`canvasIn` in
`pixel-page.js`), so nothing is squeezed on a phone. The `height` in the post is
only the space reserved until they load.
