// Fill the template with the projected geometry: node gen.mjs <map.json> <template> <out index.html>
import { readFileSync, writeFileSync } from "node:fs";
const [mapFile, tpl, out] = process.argv.slice(2);
const m = JSON.parse(readFileSync(mapFile, "utf8"));
const g = m.graticule;
// Lines every 2 degrees, inside the map box only (the outer frame lines are left out).
const [gx0, gx1] = [g.lons[0], g.lons[g.lons.length - 1]];
const [gy0, gy1] = [g.lats[g.lats.length - 1], g.lats[0]];
g.lons = g.lons.slice(1, -1); g.lats = g.lats.slice(1, -1);
const I = "        ";
const svg = [
  `${I}<g id="graticule">${g.lons.map((x) => `<line x1="${x}" y1="${gy0}" x2="${x}" y2="${gy1}"/>`).join("")}${g.lats.map((y) => `<line x1="${gx0}" y1="${y}" x2="${gx1}" y2="${y}"/>`).join("")}</g>`,
  `${I}<g id="land"><path d="${m.fill.d}"/></g>`,
  `${I}<g id="coastal">${m.coastal.map(({ d, near }) => `<path${near ? ' class="near"' : ""} d="${d}"/>`).join("")}</g>`,
  `${I}<!-- Mainland outline in two strokes from the northern tip: coast (east) and land border (west). -->`,
  `${I}<path id="coast" class="outline" pathLength="1" stroke-dasharray="1 2" stroke-dashoffset="1.02" d="${m.coast.d}"/>`,
  `${I}<path id="border" class="outline" pathLength="1" stroke-dasharray="1 2" stroke-dashoffset="1.02" d="${m.border.d}"/>`,
  `${I}<!-- Quần đảo Hoàng Sa and Quần đảo Trường Sa: one dot per island or cluster (closer than 7 px), at real positions. -->`,
  `${I}<g id="hs" class="isl">${m.hs.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.4"/>`).join("")}</g>`,
  `${I}<g id="ts" class="isl">${m.ts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.4"/>`).join("")}</g>`,
].join("\n");
const p = m.projection;
const proj = `{ lon0: ${p.lon0}, lat1: ${p.lat1}, s: ${p.scale_px_per_rad}, ox: ${p.origin[0]}, oy: ${p.origin[1]} }`;
let html = readFileSync(tpl, "utf8").replace("<!--@MAP-->", svg).replace("/*@PROJ*/null", proj);
writeFileSync(out, html.normalize("NFC"));
console.log("wrote", out, html.length);
