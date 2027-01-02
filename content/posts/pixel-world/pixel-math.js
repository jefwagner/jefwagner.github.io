// Arithmetic for the pixel-world post's widgets. No DOM and no drawing, so
// node can test it. Screen units are pixels, y down; pixel centers are at
// half-integers.

/** The demo's sizes: L x W floor tile, 2P x Q diamond, walls V high. */
export const L = 14, W = 7, P = 10, Q = 10, V = 12;

// A center exactly on a top or left edge is inside. Moving every sample right
// by a hair, and down by a much smaller one, decides all ties that way.
const RIGHT = 1e-6, DOWN = 1e-9;

/** Pixels [column, row] inside a 2p x q diamond centered at (cx, cy). */
export function diamondPixels(cx, cy, p = P, q = Q) {
  const out = [];
  for (let j = Math.floor(cy - q / 2) - 1; j <= cy + q / 2 + 1; j++) {
    for (let i = Math.floor(cx - p) - 1; i <= cx + p + 1; i++) {
      const x = i + 0.5 + RIGHT - cx, y = j + 0.5 + DOWN - cy;
      if (Math.abs(x) / p + Math.abs(y) / (q / 2) < 1) out.push([i, j]);
    }
  }
  return out;
}

/** Pixels per row, top to bottom, as [row, count]. */
export function rowCounts(pixels) {
  const rows = new Map();
  for (const [, j] of pixels) rows.set(j, (rows.get(j) ?? 0) + 1);
  return [...rows].sort((a, b) => a[0] - b[0]);
}

// --- blocks ------------------------------------------------------------------

/** Screen steps of one tile along the world's x and z, for view 0 to 7. */
export function groundSteps(view) {
  const c = Math.round(Math.cos(view * Math.PI / 4) * Math.SQRT2);
  const s = Math.round(Math.sin(view * Math.PI / 4) * Math.SQRT2);
  const [a, b] = view % 2 ? [P, Q / 2] : [L, W];
  const k = (t) => (view % 2 ? t : Math.sign(t)) || 0;
  return { x: [a * k(c), b * k(s)], z: [-a * k(s), b * k(c)] };
}

/** Camera elevation in radians. */
export const elevation = (view) => (view % 2
  ? Math.atan2(Q / (Math.SQRT2 * L), Math.cos(Math.asin(W / L))) : Math.asin(W / L));

/** The sides of a block that face the viewer: origin and direction on the
 *  ground in tiles, and which side of the picture they are on. */
function wallsInView({ x: ex, z: ez }) {
  const sides = [[[0, 0], [0, 1], [-1, 0]], [[1, 0], [0, 1], [1, 0]],
                 [[0, 0], [1, 0], [0, -1]], [[0, 1], [1, 0], [0, 1]]];
  const out = [];
  for (const [from, along, n] of sides) {
    if (n[0] * ex[1] + n[1] * ez[1] <= 0) continue;          // faces away
    const nx = n[0] * ex[0] + n[1] * ez[0];
    out.push({ from, along, face: nx < 0 ? "left" : nx > 0 ? "right" : "front" });
  }
  return out;
}

/**
 * Draw unit blocks, all their faces included, with a depth test per pixel.
 * (cx, cy) is where the ground point (0, 0), raised to the top of the blocks,
 * falls on the screen. Returns [{i, j, block, face}].
 */
export function rasterBlocks(blocks, view, cx, cy) {
  const steps = groundSteps(view), { x: ex, z: ez } = steps, el = elevation(view);
  const det = ex[0] * ez[1] - ex[1] * ez[0], walls = wallsInView(steps);
  // nearness of a screen point on a wall grows with its height above the ground
  // line under it; both terms are in screen pixels along the line of sight
  const near = (ground, height) => ground / Math.tan(el) + height * Math.tan(el);
  const corners = blocks.flatMap(([x, z]) => [[x, z], [x + 1, z], [x, z + 1], [x + 1, z + 1]]
    .map(([a, b]) => [cx + a * ex[0] + b * ez[0], cy + a * ex[1] + b * ez[1]]));
  const xs = corners.map((c) => c[0]), ys = corners.map((c) => c[1]), out = [];
  for (let j = Math.floor(Math.min(...ys)) - 1; j <= Math.max(...ys) + V + 1; j++) {
    for (let i = Math.floor(Math.min(...xs)) - 1; i <= Math.max(...xs) + 1; i++) {
      const sx = i + 0.5 + RIGHT - cx, sy = j + 0.5 + DOWN - cy;
      const a = (sx * ez[1] - sy * ez[0]) / det, b = (sy * ex[0] - sx * ex[1]) / det;
      let best = -Infinity, hit = null;
      const offer = (n, block, face) => { if (n > best) { best = n; hit = { i, j, block, face }; } };
      blocks.forEach(([x, z], block) => {
        if (a >= x && a < x + 1 && b >= z && b < z + 1) offer(near(sy, V), block, "top");
        for (const { from, along, face } of walls) {
          const dx = along[0] * ex[0] + along[1] * ez[0], dy = along[0] * ex[1] + along[1] * ez[1];
          const ox = (x + from[0]) * ex[0] + (z + from[1]) * ez[0];
          const oy = (x + from[0]) * ex[1] + (z + from[1]) * ez[1];
          const s = (sx - ox) / dx, ground = oy + s * dy, down = sy - ground;
          if (s >= 0 && s < 1 && down >= 0 && down < V) offer(near(ground, V - down), block, face);
        }
      });
      if (hit) out.push(hit);
    }
  }
  return out;
}

// --- scrolling ---------------------------------------------------------------

/** For a ball at x >= 0: the whole grid pixel it is drawn on, and how far the
 *  whole grid is shifted. On screen the ball is at pixel + shift = x. */
export function scrollState(x) {
  const pixel = Math.floor(x);
  return { pixel, shift: x - pixel };
}

/** Back-and-forth position after travelling a distance along [0, span]. */
export function bounce(distance, span) {
  const d = distance % (2 * span);
  return d <= span ? d : 2 * span - d;
}
