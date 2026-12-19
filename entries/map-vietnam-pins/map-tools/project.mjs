// Natural Earth 10m (v5.1.2, public domain) -> projected, simplified SVG geometry for the map-vietnam-pins demo.
// Usage: node project.mjs <countries_vnm.geojson> <disputed_areas.geojson> <out.json>
// Projection: Web/spherical Mercator, fitted to a box on the right of a 1920x1080 frame. Coordinates in px.
import { readFileSync, writeFileSync } from "node:fs";
const [vnmFile, dispFile, outFile] = process.argv.slice(2);
const vnm = JSON.parse(readFileSync(vnmFile, "utf8"));
const disp = JSON.parse(readFileSync(dispFile, "utf8"));

const polysOf = (g) => (g.type === "Polygon" ? [g.coordinates] : g.coordinates);
const vietnam = vnm.features.find((f) => f.properties.ADM0_A3 === "VNM" && f.properties.featurecla === "Admin-0 country");
const paracel = disp.features.find((f) => f.properties.BRK_NAME === "Paracel Is.");
const spratly = disp.features.find((f) => f.properties.BRK_NAME === "Spratly Is.");
if (!vietnam || !paracel || !spratly) throw new Error("feature not found");

const ringArea = (r) => { let a = 0; for (let k = 0; k < r.length - 1; k++) a += r[k][0] * r[k + 1][1] - r[k + 1][0] * r[k][1]; return a / 2; };
const centroid = (r) => {
  let a = 0, cx = 0, cy = 0;
  for (let k = 0; k < r.length - 1; k++) { const [x0, y0] = r[k], [x1, y1] = r[k + 1]; const c = x0 * y1 - x1 * y0; a += c; cx += (x0 + x1) * c; cy += (y0 + y1) * c; }
  if (Math.abs(a) < 1e-12) { const n = r.length - 1; return [r.slice(0, n).reduce((s, p) => s + p[0], 0) / n, r.slice(0, n).reduce((s, p) => s + p[1], 0) / n]; }
  return [cx / (3 * a), cy / (3 * a)];
};

// Split Vietnam's parts: island groups (east of 110.5 E) vs mainland and coastal islands.
const isGroup = (c) => c[0] > 110.5;
const vnParts = polysOf(vietnam.geometry);
const mainParts = vnParts.filter((p) => !isGroup(centroid(p[0])));
const vnGroupParts = vnParts.filter((p) => isGroup(centroid(p[0])));
const mainland = mainParts.reduce((a, b) => (Math.abs(ringArea(b[0])) > Math.abs(ringArea(a[0])) ? b : a));
const coastal = mainParts.filter((p) => p !== mainland && Math.abs(ringArea(p[0])) >= 0.001);

// Island points: every part of both groups, from the disputed-areas layer and the Vietnam point-of-view layer.
const groupPts = (feature, extra, latTest) => {
  const pts = [...polysOf(feature.geometry), ...extra.filter((p) => latTest(centroid(p[0])[1]))].map((p) => centroid(p[0]));
  return pts;
};
const hsRaw = groupPts(paracel, vnGroupParts, (lat) => lat > 14);
const tsRaw = groupPts(spratly, vnGroupParts, (lat) => lat < 12.5);

// Projection
const R = Math.PI / 180;
const mY = (lat) => Math.log(Math.tan(Math.PI / 4 + (lat * R) / 2));
const all = [...mainland[0], ...coastal.flatMap((p) => p[0]), ...hsRaw, ...tsRaw];
const lon0 = Math.min(...all.map((p) => p[0])), lon1 = Math.max(...all.map((p) => p[0]));
const lat0 = Math.min(...all.map((p) => p[1])), lat1 = Math.max(...all.map((p) => p[1]));
const BOX = { x: 930, y: 70, w: 880, h: 940 };
const s = Math.min(BOX.w / ((lon1 - lon0) * R), BOX.h / (mY(lat1) - mY(lat0)));
const W = (lon1 - lon0) * R * s, H = (mY(lat1) - mY(lat0)) * s;
const ox = BOX.x + BOX.w - W, oy = BOX.y + (BOX.h - H) / 2; // right-aligned, vertically centred
const P = ([lon, lat]) => [ox + (lon - lon0) * R * s, oy + (mY(lat1) - mY(lat)) * s];

// Douglas-Peucker in px
const dp = (pts, tol) => {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, ay] = pts[a], [bx, by] = pts[b];
    const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1;
    let md = -1, mi = -1;
    for (let i = a + 1; i < b; i++) { const d = Math.abs((pts[i][0] - ax) * dy - (pts[i][1] - ay) * dx) / L; if (d > md) { md = d; mi = i; } }
    if (md > tol) { keep[mi] = 1; stack.push([a, mi], [mi, b]); }
  }
  return pts.filter((_, i) => keep[i]);
};
// A closed ring: split at the vertex farthest from the first one, simplify both halves.
const dpRing = (pts, tol) => {
  let far = 0; pts.forEach((p, i) => { if (Math.hypot(p[0] - pts[0][0], p[1] - pts[0][1]) > Math.hypot(pts[far][0] - pts[0][0], pts[far][1] - pts[0][1])) far = i; });
  const a = dp(pts.slice(0, far + 1), tol), b = dp([...pts.slice(far), pts[0]], tol);
  return [...a, ...b.slice(1, -1)];
};
const f1 = (v) => +v.toFixed(1);
const pathD = (pts, close) => "M" + pts.map(([x, y]) => `${f1(x)} ${f1(y)}`).join("L") + (close ? "Z" : "");
const len = (pts) => pts.slice(1).reduce((s2, p, i) => s2 + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);

// Mainland: open ring, split at the northernmost and southernmost vertices into two strokes that both start in the north.
const ring = mainland[0].slice(0, -1);
let n = 0, so = 0;
ring.forEach((p, i) => { if (p[1] > ring[n][1]) n = i; if (p[1] < ring[so][1]) so = i; });
const walk = (from, to, step) => { const out = []; for (let i = from; ; i = (i + step + ring.length) % ring.length) { out.push(ring[i]); if (i === to) break; } return out; };
const halfA = walk(n, so, 1).map(P), halfB = walk(n, so, -1).map(P);
const TOL = 0.45;
const sa = dp(halfA, TOL), sb = dp(halfB, TOL);
// Which half is the coast (east)? The one with the larger mean x.
const meanX = (pts) => pts.reduce((t, p) => t + p[0], 0) / pts.length;
const [coast, border] = meanX(sa) > meanX(sb) ? [sa, sb] : [sb, sa];
const fill = [...coast, ...border.slice(1, -1).reverse()];

// Island dots: merge points closer than 7 px into one dot (their mean).
const cluster = (pts, d) => {
  const out = [];
  for (const p of pts.map(P)) {
    const c = out.find((q) => Math.hypot(q.x - p[0], q.y - p[1]) < d);
    if (c) { c.n++; c.sx += p[0]; c.sy += p[1]; c.x = c.sx / c.n; c.y = c.sy / c.n; }
    else out.push({ x: p[0], y: p[1], sx: p[0], sy: p[1], n: 1 });
  }
  return out.map((c) => [f1(c.x), f1(c.y)]).sort((a, b) => a[0] - b[0]);
};
const hs = cluster(hsRaw, 7), ts = cluster(tsRaw, 7);

const CITIES = {
  hanoi: [105.8542, 21.0285],
  danang: [108.2022, 16.0544],
  hcmc: [106.7009, 10.7769],
};
const out = {
  projection: { kind: "mercator", lon0, lon1, lat0, lat1, scale_px_per_rad: +s.toFixed(2), origin: [f1(ox), f1(oy)], size: [f1(W), f1(H)] },
  coast: { d: pathD(coast), n: coast.length, len: f1(len(coast)) },
  border: { d: pathD(border), n: border.length, len: f1(len(border)) },
  fill: { d: pathD(fill, true), n: fill.length },
  // Coastal islands: those within 8 px of the mainland (river-mouth islands of the Mekong and Red River deltas) are
  // drawn as fill only, so they merge with the land; offshore ones (Phú Quốc, Côn Đảo, Cát Bà...) get the outline too.
  coastal: coastal.map((p) => {
    const pts = p[0].slice(0, -1).map(P);
    const c = P(centroid(p[0]));
    const near = Math.min(...ring.map(P).map((q) => Math.hypot(q[0] - c[0], q[1] - c[1]))) < 8;
    return { d: pathD(dpRing(pts, TOL), true), near };
  }),
  hs, ts,
  hsCenter: P([111.95, 16.45]).map(f1), tsCenter: P([114.45, 9.85]).map(f1),
  cities: Object.fromEntries(Object.entries(CITIES).map(([k, v]) => [k, P(v).map(f1)])),
  graticule: {
    lons: [102, 104, 106, 108, 110, 112, 114, 116].map((l) => f1(P([l, 0])[0])),
    lats: [8, 10, 12, 14, 16, 18, 20, 22, 24].map((l) => f1(P([0, l])[1])),
  },
  geo: (lon, lat) => P([lon, lat]),
  counts: { raw_main: ring.length, hsParts: hsRaw.length, tsParts: tsRaw.length, coastalParts: coastal.length },
};
const extra = process.argv[5] ? JSON.parse(process.argv[5]) : {};
for (const [k, v] of Object.entries(extra)) out[k] = P(v).map(f1);
delete out.geo;
writeFileSync(outFile, JSON.stringify(out, null, 1));
console.log(JSON.stringify({ projection: out.projection, counts: out.counts, coast: out.coast.n, border: out.border.n, fill: out.fill.n, coastal: out.coastal.length, hs: hs.length, ts: ts.length, cities: out.cities, hsC: out.hsCenter, tsC: out.tsCenter, grat: out.graticule, bytes: JSON.stringify(out).length }, null, 0));
