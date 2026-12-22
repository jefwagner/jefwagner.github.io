// Material properties against temperature: four panels, one axis each.
// Solid lines are sourced data, dotted ones extrapolated or held constant.
import { readTheme } from "./weld-page.js";

const PANELS = [
  ["k", "k, W/(m K)"], ["rho", "ρ, kg/m³"], ["cp", "c<sub>p</sub>, J/(kg K)"],
  ["h", "h, MJ/kg"],
];

/** Plotly {data, layout} for the given curves; pure, for the tests. */
export function figure(d, theme, narrow) {
  const data = [], layout = {
    margin: { l: 48, r: 12, t: 28, b: 40 }, showlegend: false,
    paper_bgcolor: theme.bg, plot_bgcolor: theme.bg,
    font: { color: theme.fg, size: 12 }, hovermode: "closest",
    shapes: [], annotations: [],
  };
  PANELS.forEach(([key, title], i) => {
    const n = i ? String(i + 1) : "", col = narrow ? 0 : i % 2;
    const row = narrow ? i : i >> 1, rows = narrow ? 4 : 2, gap = narrow ? 0.07 : 0.14;
    const xd = narrow ? [0, 1] : col ? [0.56, 1] : [0, 0.44];
    const step = (1 + gap) / rows, y1 = 1 - row * step;
    const out = (t) => d.extrapolated[key].some(([a, b]) => t >= a && t <= b);
    const inside = d.T.map((t, j) =>
      (d.extrapolated[key].some(([a, b]) => t > a && t < b) ? null : d[key][j]));
    const beyond = d.T.map((t, j) => (out(t) ? d[key][j] : null));
    const line = { color: theme.link, width: 2 }, axes = { xaxis: `x${n}`, yaxis: `y${n}` };
    const hovertemplate = `%{x} K, %{y}<extra></extra>`;
    data.push({ x: d.T, y: inside, mode: "lines", line, hovertemplate, ...axes },
              { x: d.T, y: beyond, mode: "lines", line: { ...line, dash: "dot" },
                hovertemplate, ...axes });
    const axis = { gridcolor: theme.border, zerolinecolor: theme.border, fixedrange: true };
    layout[`xaxis${n}`] = { ...axis, domain: xd, anchor: `y${n}`, range: [293, 3400],
                            title: row === rows - 1 ? { text: "T, K", standoff: 4 } : undefined };
    layout[`yaxis${n}`] = { ...axis, domain: [y1 - step + gap, y1], anchor: `x${n}`,
                            rangemode: key === "rho" ? "normal" : "tozero" };
    layout.shapes.push({ type: "rect", xref: `x${n}`, yref: `y${n} domain`, layer: "below",
                         x0: d.T_S, x1: d.T_L, y0: 0, y1: 1, line: { width: 0 },
                         fillcolor: theme.accent, opacity: 0.45 });
    layout.annotations.push({ text: title, xref: `x${n} domain`, yref: `y${n} domain`,
                              x: 0, y: 1, xanchor: "left", yanchor: "bottom", showarrow: false });
  });
  return { data, layout };
}

export default async function mount(el) {
  const r = await fetch(new URL("weld-materials.json", import.meta.url));
  if (!r.ok) throw new Error(`weld-materials.json: HTTP ${r.status}`);
  const d = await r.json(), plot = document.createElement("div");
  plot.className = "widget-plot";
  const narrow = el.clientWidth < 480;
  if (narrow) el.style.height = "820px";
  el.append(plot);
  const draw = () => {
    const f = figure(d, readTheme(), narrow);
    return Plotly.react(plot, f.data, f.layout, { displayModeBar: false, responsive: true });
  };
  matchMedia("(prefers-color-scheme: light)").addEventListener("change", draw);
  await draw();
}
