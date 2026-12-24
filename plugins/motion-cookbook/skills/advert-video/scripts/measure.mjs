#!/usr/bin/env node
// Measures a finished film the same way the films of the study were measured, and sets the numbers beside the study's.
//   node measure.mjs film.mp4 --type launch|saas|teach|showreel|logo|brand|ad|title [--sheet frames.jpg]
// Needs Node 18+ and ffmpeg/ffprobe. Reads the film only; writes nothing but the optional sheet of 24 frames.
// It is a mirror, not a mark: a film may leave a range on purpose, and being inside every range does not make it good.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const argv = process.argv.slice(2), opt = (k) => { const i = argv.indexOf(k); return i < 0 ? null : argv[i + 1]; };
const file = argv.find((a, i) => !a.startsWith("--") && !(argv[i - 1] ?? "").startsWith("--")), type = opt("--type"), sheet = opt("--sheet");
const T = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "references", "targets.json"), "utf8"));
if (!file || !T.types[type]) { console.error(`usage: node measure.mjs film.mp4 --type ${Object.keys(T.types).join("|")} [--sheet frames.jpg]`); process.exit(2); }
const run = (cmd, args) => { const r = spawnSync(cmd, args, { maxBuffer: 2 ** 30 }); if (r.error) { console.error(`${cmd} is not installed or not on the PATH`); process.exit(2); } if (r.status) { console.error(String(r.stderr).trim()); process.exit(1); } return r.stdout; };

const W = 96, H = 54, F = 10, N = W * H, med = (a) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const dur = Number(run("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]));
const raw = run("ffmpeg", ["-v", "error", "-i", file, "-vf", `fps=${F},scale=${W}:${H}`, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]);
const n = Math.floor(raw.length / (N * 3)), grey = [], lum = [], ground = [];
const edge = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (y < 3 || y >= H - 3 || x < 4 || x >= W - 4) edge.push(y * W + x);
for (let f = 0; f < n; f++) {
  const g = new Float32Array(N), o = f * N * 3; let s = 0;
  for (let i = 0; i < N; i++) { g[i] = (raw[o + 3 * i] + raw[o + 3 * i + 1] + raw[o + 3 * i + 2]) / 3; s += g[i]; }
  grey.push(g); lum.push(s / N);
  if (f % 5 === 0) ground.push([0, 1, 2].map((c) => med(edge.map((i) => raw[o + 3 * i + c]))));
}
const d = []; for (let f = 1; f < n; f++) { let s = 0; for (let i = 0; i < N; i++) s += Math.abs(grey[f][i] - grey[f - 1][i]); d.push(s / N); }
const around = d.map((_, i) => med(d.slice(Math.max(0, i - 5), i + 6)));
const cuts = d.flatMap((v, i) => (v > 14 && v > 3.2 * around[i] + 4 && v === Math.max(...d.slice(Math.max(0, i - 3), i + 4)) ? [(i + 1) / F] : []));
const shots = [...cuts, dur].map((t, i) => t - (i ? cuts[i - 1] : 0));
const holds = []; let r = 0; for (const v of [...d, 99]) { if (v < 0.35) r++; else { if (r >= 5) holds.push(r / F); r = 0; } }
const seen = []; for (const c of ground) { const q = seen.find((q) => q.c.every((v, i) => Math.abs(v - c[i]) < 36)); if (q) q.n++; else seen.push({ c, n: 1 }); }
let end = 0; while (end < d.length && d[d.length - 1 - end] <= 1) end++;
const m = {
  dur, cpm: (cuts.length / dur) * 60, shot: med(shots), still: d.filter((v) => v < 0.35).length / d.length, hold: med(holds),
  move: d.reduce((a, b) => a + b, 0) / d.length, grounds: seen.filter((q) => q.n >= Math.max(2, 0.05 * ground.length)).length,
  flips: lum.slice(1).filter((v, i) => Math.abs(v - lum[i]) > 50).length, end: end / F,
};
const t = T.types[type], fmt = (k, v) => (k === "still" ? `${Math.round(v * 100)}%` : `${+v.toFixed(k === "cpm" || k === "move" ? 1 : v < 10 ? 1 : 0)}`);
console.log(`${file}\n${T.names[type]}: ${t.n} films of the study rated 3 of 5 or better, middle half = 25th to 75th percentile\n`);
console.log(["", "this film", "middle half", "median", ""].map((s, i) => s.padEnd([30, 11, 15, 9, 0][i])).join(""));
for (const k of Object.keys(T.labels)) { const [a, b, c] = t[k], v = m[k]; console.log(T.labels[k].padEnd(30) + fmt(k, v).padEnd(11) + `${fmt(k, a)} to ${fmt(k, c)}`.padEnd(15) + fmt(k, b).padEnd(9) + (v < a ? "below" : v > c ? "above" : "inside")); }
console.log("\nEach line that says below or above: say why the film does that, or change it.");
if (sheet) { run("ffmpeg", ["-v", "error", "-y", "-i", file, "-vf", `fps=${(24.6 / dur).toFixed(4)}:round=down,scale=480:-2,tile=6x4:padding=6:color=gray`, "-frames:v", "1", "-q:v", "3", sheet]); console.log(`Frames: ${sheet} (left to right, top to bottom)`); }
