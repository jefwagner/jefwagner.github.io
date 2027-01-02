# Review comments: pixel-world

What remains for jef to write or decide. Typos, grammar and math markup are
fixed directly and not listed. Claims were checked against the demo's code (the
pixel-world repo, commit `bbb127e`). Last pass: 2027-01-02.

## Open

### Needs fixing

- **Pixel positioning, "a single vertical stripe of pixels from the other side
  block":** the figure doesn't show this. With the demo's geometry, 18x10 has one
  extra column of wall at each outer side, where the block's own top is missing.
  No face between two blocks is ever visible, in either version. The old
  `even_q.gif` does show slivers between blocks, but it was drawn with other
  sizes. Your conclusion, that 20x9 suits the walls better, still holds.
- **Tiling, "As long as the":** the sentence stops there.
- **Camera constraints:** both TODOs are open: the pipeline list, and the section
  itself.
- **Up-Sampling and Smooth Scrolling:** only the theme note is there.
- **Captions:** six, each marked `TODO: jef writes this`.

### Structure

- **One picture per view** is what the third goal rests on: each tile is drawn
  separately for the views, and nothing is warped to fit. The post first hints at
  it with "pre-distorted textures", near the end. It belongs near the goals, as the
  reason why tile footprints matter.
- **The camera grid** follows directly from choosing 20x9, so it could close *Pixel
  positioning*. In the code (`snapCamera()`), the camera stands on whole pixels in
  x and y in cardinal views, and on whole x and half-integer y in diagonal views.
- **The pipeline outline** needs only two steps: placing vertices, and looking up a
  texel for each pixel. The second is where the demo differs from the usual.
- **There is no ending.** Candidates: lighting, which your notes call the point to
  stress, the scrolling trade-off, and the open problems that now follow the demo.
- **Sprites, roofs and turning** are in the demo but not explained. The post should
  say they are left out.

### Claims to adjust

- **Smooth scrolling, widget and demo differ.** In the widget, the grid slides and
  the ball is smooth on screen. In the demo (`followCamera()`), the hero stays still
  on screen and the world moves by whole art pixels. The text must say which is
  which.
- **Smooth scrolling comes from upscaling.** At 4x, the window can move in quarter
  art pixels. On a real Game Boy Advance screen, one art pixel is one screen pixel,
  so it couldn't.
- **"Easily doubled":** L=28 keeps the same angles and scales, but its diamond cell is
  40x19, not twice 20x9. Diamond tiles would have to be redrawn, not just enlarged.
- **After the demo, "realized all these goals":** exact pixels hold in the eight still
  views. During a turn, the demo takes the nearest texel instead.
- **Tiling, near 30 degrees:** clean 2-to-1 lines need `p = q`, not just an angle near
  30. Four of the table's eight rows have that.
- **Tiling, "VERY good match":** the row `34, 17, 24, 24` matches more closely. What
  sets L=14 apart is that it's the smallest size in the table.

### To consider

- **`V`** is listed as an unknown to solve for, but the two `V` equations only fix
  `s_y cos(theta_45) = cos(theta_0)`. Any whole number works. The post doesn't say
  so, or that the demo uses 12.
- **The table's limits** aren't stated: L up to 34, `q` even, `theta_0` within 2
  degrees of 30, stretches within 1.1%, and angles within 0.6 degrees of each other.
  The last column is a fraction of 30 degrees.
- **Why `q` is even** isn't explained. An odd `q` puts every other row of diamonds
  half a pixel off, so the floor needs two shapes.
- **The ground tile in a diagonal view, "classic isometric":** 2-to-1 pixel art is
  usually called isometric, but true isometric has an angle of 35.26 degrees.
- **The demo's hidden keys:** `B` changes the world and `G` turns the camera grid off,
  which shows what goes wrong without it. That could help the camera section.

### For the pixel-world project, not the post

- Its notes say that 18x10 "doesn't tile cleanly". The floor does: every pixel is
  covered exactly once. Only the walls differ.
- Its old parameter notebook uses half diagonals for both `p` and `q`.

## Resolved

- `q` is now the full short diagonal in both the text and the equation.
- The hero can't walk from a roof to the ground, and the text says so.
