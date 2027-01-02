+++
title = "A pixel-perfect fully 3D top-down world"
date = 2027-01-01
description = "The math behind a pixel-perfect 3D world"
draft = true

[extra]
math = true         # KaTeX; write math as ```math fences / `$...$` code
# plotly = true     # Plotly + widgets.js
widgets = true      # widgets.js only
# hero_image = "img/x.png"
+++

This post is about presenting my 'pixel-world' project, and describing the math and
rendering pipeline that makes it work. 

I grew up on pixel-art games and I loved that 'every pixel placed with intention' style
that these old games exhibited. The games that drew me in the most were the 
top-down adventure games where the world itself _felt_ 3D, such as exploring the 
mountains in the _Legend of Zelda: A Link to the Past_ or the town environments in 
_Chrono Trigger_ or _Final Fantasy VI_. I have ever since wondered if you can get a fully
3D world that allows you to change the camera while still maintaining the 'every pixel
placed with intention' feel of the old games. The newer HD-2D games come close, but those
suffer a little from the rendered environments not having the same pixel sizes as the
sprites, or even sometimes pixel-art simply rendered as a texture that yields non-square
pixels on the screen. I want something that feels like it could have appeared on the old
SNES or Game Boy Advance systems.

So I set out some time ago to try and create a playable demo that satisfied my
desires. I set myself some goals for the demo:

* Support multiple camera views
* The world should be tileable
* The pixel art should be shown exactly as authored and not distorted.

Let's lay down these requirements a bit more specifically. I want to support 8 views - 
the 4 cardinal directions and each of the four diagonal views: N, NE, E, SE, S, SW, W, 
NW. The four cardinal views would have the traditional top-down look, and the diagonal
views would have the classic isometric look. Next, by tileable, I mean that a repeating
pattern for grass or dirt-path should exactly fall on integer multiples of pixel
boundaries in all views. Last, I want the pixel art as created by the pixel artist to be
displayed _exactly_ as authored and not distorted by stretching or twisting or skewing,
the only transformation allowed is uniform integer scaling to preserve the crisp pixel
boundaries.

Below is the demo that realized all these goals. It shows a simple scene with tiled
ground and walls, with characters and objects (in this case bushes and trees) as pure
sprites. Use the arrow keys to move around and Q & E to rotate the camera.

<figure>
{{ <widget src="demo.js" height={540} /> }}
<figcaption>TODO: jef writes this</figcaption>
</figure>

[Open the demo on its own page](https://jefwagner.github.io/pixel-world/)

The demo is all that has been done: you can see it has a bit of an effect where you
can't always tell what is close/far or what's in front of or beside something else. It
gives a bit of a puzzle-y feel, where you could walk from a roof onto the ground like 
_Monument Valley_ or _Fez_ (and the transitions are completely inspired by _Fez_ and 
I've been calling them from the start 'Fez-like' transitions). But that is not the
intention, and the hero in the demo can clearly NOT do that; the world is meant to be a 
consistent and logical 3D world. So there are clearly still open problems to solve, such 
as making the world presentation across levels and navigation options clearer.

## Math

I want horizontal and vertical tiles to have an exact repeating pattern of pixels in
both the cardinal (N-E-S-W) and diagonal (NE-SE-SW-NW) views. In the cardinal view, a
square tile (as viewed from directly above) would look like a foreshortened rectangle
with length `$L$` and screen height `$W$`, and a vertical tile would have (foreshortened) 
height `$V$` and length `$L$`. In diagonal view, the square would look like a diamond with 
a long diagonal `$2p$` and short diagonal `$q$`. A vertical tile will be a parallelogram
with a (foreshortened) height of `$V$` and diagonal with a (screen) horizontal size `$p$`
and vertical size `$q/2$`. So we have the condition `$L, W, V, p, q/2$` are integers.

<figure>
<img src="tile-geometry.svg" width="560" height="325" alt="A floor tile and a wall tile in two views. Cardinal: a rectangle L wide and W high, above a wall V high. Diagonal: a diamond 2p wide and q high, above a slanted wall p wide, V high, whose lower edge drops by q/2." style="max-width:100%;height:auto">
<figcaption>TODO: jef writes this</figcaption>
</figure>

### Tiling

Here we can already start off with what appears to be a clear impossibility. We know that
the diagonal `$2p$` is exactly `$\sqrt{2} L$`, and since `$\sqrt{2}$` is irrational we can't
have both `$2p$` and `$L$` be integers. We can get around this issue by introducing our first
subtlety: in both cardinal and diagonal views, we are using an orthographic projection
which does not shrink lengths as they get further from the camera like a perspective
projection. But in that projection we CAN apply a non-uniform scale in the screen X and
screen Y coordinates AND we can have slightly different scales in the cardinal and
diagonal views. We can fix the scale of the cardinal views as 1, and define `$s_x$` and `$s_y$` as the
scale factors for the diagonal view. As a final subtlety, we can also have the viewing
angle of the orthographic projection be slightly different for the cardinal and diagonal
views as `$\theta_0$` and `$\theta_{45}$` separately. As long as the 

Given the scalings and angles above, the geometric relations between the measurements
are now:

```math
\begin{aligned}
W &= L \sin(\theta_0) \\
V &= V_{\text{true}} \cos(\theta_0) \\
p &= s_x L / \sqrt{2} \\
q &= \sqrt{2} s_y L \sin(\theta_{45}) \\
V &= s_y V_{\text{true}} \cos(\theta_{45})
\end{aligned}
```

Now the problem becomes the following: find values for `$L$`, `$W$`, `$p$`, `$q$`, and `$V$` such that
`$\theta_0 \approx \theta_{45}$` and `$s_x \approx s_y \approx 1$`. It turns out there are many
options. Because I like the clean 2-to-1 pixel lines for 'straight' lines in the
diagonal views, I limited my `$\theta$` viewing angles to near 30 degrees. With these
restrictions I found many good options as shown in the table below:

<figure style="overflow-x:auto">

| `$L$` | `$W$` | `$p$` | `$q$` | `$\lvert s_x - 1\rvert$` | `$\lvert s_y - 1\rvert$` | `$\lvert\theta_0 - \theta_{45}\rvert / 30^\circ$` |
|--:|--:|--:|--:|--:|--:|--:|
| **14** | **7** | **10** | **10** | **0.0102** | **0.0025** | **0.0084** |
| 20 | 10 | 14 | 14 | 0.0101 | 0.0025 | 0.0083 |
| 21 | 10 | 15 | 14 | 0.0102 | 0.0023 | 0.0081 |
| 27 | 13 | 19 | 18 | 0.0048 | 0.0048 | 0.0169 |
| 27 | 14 | 19 | 20 | 0.0048 | 0.0027 | 0.0086 |
| 28 | 14 | 20 | 20 | 0.0102 | 0.0025 | 0.0084 |
| 34 | 17 | 24 | 24 | 0.0017 | 0.0004 | 0.0014 |
| 34 | 18 | 24 | 26 | 0.0017 | 0.0060 | 0.0182 |

<figcaption>TODO: jef writes this</figcaption>
</figure>

For the demo, I chose to work with the `$L=14, W=7, p=q=10$` line because it has a VERY good
match between cardinal and diagonal views and it allowed for both chunky pixel art at
the small end, but could be easily doubled to allow for more detailed pixel art.

### Pixel positioning

The next problem comes from how to position these tiles on the screen. It helps to be
detailed here and describe the problem clearly. This description will be clear to
anybody who has worked with 3D graphics before. When you want to fill in a polygon, with
vertices defined as continuous real values, on a screen of pixels with integer sizes we
need to be specific on what it means for a pixel to be inside or outside of a polygon. We will
define the pixels to be squares with corners on the integer positions and centers at
the half-integer positions. A pixel will be 'inside' a polygon if the center lies
completely in the polygon OR it lies on an edge or corner that is on the 'top' or 'left'
edge. So the question becomes, how should we arrange the `$L \times W$` rectangles and `$2p \times q$` diamonds on
the grid?

The rectangles are easy: no matter how we slide them, they always contain a
contiguous set of 14x7 pixels. The diamonds on the other hand are a little more subtle.
As we slide the diamond around, the pattern of pixels inside changes, as
seen in the figure below.

<figure>
{{ <widget src="diamond-pixels.js" height={500} /> }}
<figcaption>TODO: jef writes this</figcaption>
</figure>

Since we want the displayed art to match the drawn art, we restrict where the diamond
falls on the pixel grid such that it will always appear the same. We are also big fans
of symmetry, so we now have 2 choices for the pixel diamonds 20x9 or 18x10. The figure
below shows 3D blocks with vertical walls with both setups in a rotating pattern.
As you can see, the 20x9 diamonds work with the vertical walls better, because otherwise
a single vertical stripe of pixels from the other side block is seen.

<figure>
{{ <widget src="block-rotation.js" height={340} /> }}
<figcaption>TODO: jef writes this</figcaption>
</figure>

### Camera constraints and texture sampling

So far I've only covered the math of tiling and how the tiles need to be aligned to the
pixel grid to guarantee good behavior. To go further we have to discuss a little bit
about how this is being accomplished. Even though we want a 2D pixel-art aesthetic, we
will use a standard 3D render pipeline where we represent the terrain and buildings as low
poly meshes and sample from textures to draw to the screen.

So let's give a brief outline of the 3D rendering pipeline.

* The 3D mesh is projected onto a 2D screen using a camera matrix - we will use an
orthographic projection. This is done once per vertex in the mesh using the vertex
shader.
TODO: finish the basic rendering pipeline including sampling texture to draw pixels

To get our art exactly as authored condition, we need to a) figure out mesh positions/camera
constraints to get the diamonds placed exactly on the pixel grid as specified above and
b) figure out how to sample from the pre-distorted textures so that the sampling from
texel to pixel is exactly 1-to-1.

TODO: finish section

## Up-Sampling and Smooth Scrolling

TODO: finish section - theme: keep the aesthetic - integer scaling, but keep some modern
convenience, smooth scrolling

<figure>
{{ <widget src="smooth-scroll.js" height={480} /> }}
<figcaption>TODO: jef writes this</figcaption>
</figure>
