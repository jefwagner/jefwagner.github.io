// Canvas drawing for the pixel-world post's widgets. Every function takes a 2D
// context, a size in CSS px, state, theme and device pixel ratio, and returns
// a one-line description. No DOM, so node can test it.
import { bounce, diamondPixels, P, Q, rasterBlocks, rowCounts, scrollState, V } from "./pixel-math.js";

const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

function text(ctx, s, x, y, colour, { align = "left", size = 12, weight = "400" } = {}) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = colour; ctx.textAlign = align; ctx.textBaseline = "middle";
  ctx.fillText(s, x, y);
}

/** A grid of cols x rows square cells centered in a box. Cells are a whole
 *  number of device pixels, so their edges stay sharp. */
export function gridIn({ x, y, w, h }, cols, rows, ratio) {
  const device = Math.max(1, Math.floor(Math.min(w / cols, h / rows) * ratio));
  const size = device / ratio, snap = (v) => Math.round(v * ratio) / ratio;
  return { x: snap(x + (w - cols * size) / 2), y: snap(y + (h - rows * size) / 2), size, cols, rows, snap };
}

function cell(ctx, g, i, j, colour) {
  ctx.fillStyle = colour;
  ctx.fillRect(g.x + i * g.size, g.y + j * g.size, g.size, g.size);
}

function lines(ctx, g, colour, ratio, alpha = 1) {
  const px = 1 / ratio;
  ctx.save();
  ctx.globalAlpha = 0.35 * alpha; ctx.fillStyle = colour;
  for (let i = 0; i <= g.cols; i++) ctx.fillRect(g.x + i * g.size, g.y, px, g.rows * g.size + px);
  for (let j = 0; j <= g.rows; j++) ctx.fillRect(g.x, g.y + j * g.size, g.cols * g.size + px, px);
  ctx.restore();
}

// --- diamond -----------------------------------------------------------------

/** Farthest the diamond's center moves from the grid's middle, in pixels. */
export const REACH = 2;
const DIAMOND = { cols: 2 * (P + REACH) + 1, rows: Q + 2 * REACH + 1, label: 3 };
export const diamondHeight = (w) => Math.ceil(w * DIAMOND.rows / (DIAMOND.cols + DIAMOND.label)) + 4;
export const diamondGrid = (w, h, ratio) =>
  gridIn({ x: 0, y: 0, w, h }, DIAMOND.cols + DIAMOND.label, DIAMOND.rows, ratio);

export function drawDiamond(ctx, w, h, { x, y }, theme, ratio) {
  ctx.clearRect(0, 0, w, h);
  const g = { ...diamondGrid(w, h, ratio), cols: DIAMOND.cols };
  const mx = P + REACH, my = Q / 2 + REACH;
  const pixels = diamondPixels(mx + x, my + y), rows = rowCounts(pixels);
  for (const [i, j] of pixels) cell(ctx, g, i, j, theme.accent);
  lines(ctx, g, theme.muted, ratio);
  const size = Math.max(9, Math.min(13, g.size * 0.75));
  for (const [j, n] of rows) {
    text(ctx, String(n), g.x + (g.cols + 2) * g.size, g.y + (j + 0.5) * g.size, theme.fg, { align: "right", size });
  }
  const at = (i, j) => [g.x + (mx + x + i) * g.size, g.y + (my + y + j) * g.size];
  ctx.strokeStyle = theme.fg; ctx.lineWidth = 2; ctx.lineJoin = "round";
  ctx.beginPath();
  [[0, -Q / 2], [P, 0], [0, Q / 2], [-P, 0]].forEach((c, k) => (k ? ctx.lineTo(...at(...c)) : ctx.moveTo(...at(...c))));
  ctx.closePath(); ctx.stroke();
  return `${pixels.length} pixels in ${rows.length} rows: ${rows.map((r) => r[1]).join(", ")}`;
}

// --- rotating blocks ---------------------------------------------------------

export const VIEW_NAMES = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
export const GROUP = [[-1, -1], [0, -1], [-1, 0], [0, 0]];
/** Top, left, right and front color of each block. */
export const BLOCK_COLOURS = [
  { top: "#6F86E8", left: "#3A4A9C", right: "#26316B", front: "#3A4A9C" },
  { top: "#F0A04B", left: "#A85F18", right: "#6F3D0C", front: "#A85F18" },
  { top: "#E86A78", left: "#A12F3E", right: "#6B1B27", front: "#A12F3E" },
  { top: "#7CCB5A", left: "#3F8226", right: "#285617", front: "#3F8226" },
];
const PANEL = { cols: 42, rows: 2 * Q + V + 3 };
const TITLE = 22;
/** Where the group's middle falls in a panel. The half is the whole difference. */
const MIDDLE = { "20×9": 0.5, "18×10": 0 };
const stacked = (w) => w < 480;
export function blocksHeight(w) {
  const each = Math.floor((stacked(w) ? w : w / 2) / PANEL.cols) * PANEL.rows + TITLE;
  return stacked(w) ? 2 * each : each;
}

export function drawBlocks(ctx, w, h, view, theme, ratio) {
  ctx.clearRect(0, 0, w, h);
  const down = stacked(w), pw = down ? w : w / 2, ph = down ? h / 2 : h;
  Object.entries(MIDDLE).forEach(([name, half], k) => {
    const box = { x: down ? 0 : k * pw, y: down ? k * ph : 0 };
    const g = gridIn({ x: box.x, y: box.y + TITLE, w: pw, h: ph - TITLE }, PANEL.cols, PANEL.rows, ratio);
    const diagonal = view % 2 === 1;
    const cy = Q + 1 + (diagonal ? half : 0);
    for (const { i, j, block, face } of rasterBlocks(GROUP, view, PANEL.cols / 2, cy)) {
      cell(ctx, g, i, j, BLOCK_COLOURS[block][face]);
    }
    text(ctx, `${name} diamonds`, box.x + pw / 2, box.y + TITLE / 2, theme.fg, { align: "center", weight: "600" });
  });
  return `Four blocks seen from ${VIEW_NAMES[view]}, with 20×9 and with 18×10 diamonds`;
}

// --- smooth scrolling --------------------------------------------------------

const WINDOW = { cols: 16, rows: 8 }, MARGIN = 2;
const BALL = [[1, 2], [0, 4], [0, 4], [1, 2]];             // first pixel and length per row
const BALL_ROW = 2;
/** Pixels fixed in the world, in window coordinates, clear of the ball's rows. */
export const WORLD = [[3, 0], [12, 1], [8, 6]];
/** How far the ball travels: from one side of the window to the other. */
export const SPAN = WINDOW.cols - 4;
const COLS = WINDOW.cols + 2 * MARGIN, ROWS = WINDOW.rows + 2 * MARGIN;
// one spare column, because the grid slides right by up to one pixel
export const scrollHeight = (w) => Math.ceil(w * ROWS / (COLS + 1));

/** What is drawn for a distance travelled, in window pixels. */
export function scrollScene(distance) {
  const x = bounce(distance, SPAN), { pixel, shift } = scrollState(x);
  return { x, pixel, shift };
}

export function drawScroll(ctx, w, h, distance, theme, ratio) {
  ctx.clearRect(0, 0, w, h);
  const { x, pixel, shift } = scrollScene(distance);
  const still = gridIn({ x: 0, y: 0, w, h }, COLS + 1, ROWS, ratio);
  const g = { ...still, x: still.snap(still.x + shift * still.size), cols: COLS };
  const win = { x: still.x + MARGIN * g.size, y: g.y + MARGIN * g.size,
                w: WINDOW.cols * g.size, h: WINDOW.rows * g.size };
  const world = (alpha) => {
    ctx.save();
    ctx.globalAlpha = 0.55 * alpha;
    for (const [i, j] of WORLD) cell(ctx, g, i + MARGIN, j + MARGIN, theme.muted);
    ctx.globalAlpha = alpha;
    BALL.forEach(([from, n], r) => {
      for (let k = 0; k < n; k++) cell(ctx, g, MARGIN + pixel + from + k, MARGIN + BALL_ROW + r, theme.accent);
    });
    ctx.restore();
    lines(ctx, g, theme.muted, ratio, alpha);
  };
  world(0.4);
  ctx.fillStyle = theme.bg; ctx.fillRect(win.x, win.y, win.w, win.h);
  ctx.save();
  ctx.beginPath(); ctx.rect(win.x, win.y, win.w, win.h); ctx.clip();
  world(1); ctx.restore();
  ctx.strokeStyle = theme.fg; ctx.lineWidth = 2; ctx.strokeRect(win.x, win.y, win.w, win.h);
  return `Ball at ${x.toFixed(2)}: drawn on grid pixel ${pixel}, grid shifted by ${shift.toFixed(2)}`;
}
