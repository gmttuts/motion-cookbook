// The films of the home page hero, packed so the page downloads four files at most instead of a hundred:
//   web/hero/<size>.webp  one sheet with a still of every film (a cell = one layer of the texture array in web/hero.js)
//   web/hero/<size>.mp4   one silent six-second loop with the films that move, side by side (one decoder for all of them)
//   web/hero/<size>.json  the grid of both
// Run it again after changing web/hero/films.json: node tools/hero.mjs   (needs ffmpeg and cwebp)
import { readFileSync, writeFileSync, existsSync, rmSync, statSync } from "node:fs";
import { spawn } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), ".."), OUT = join(ROOT, "web", "hero"), MEDIA = join(ROOT, "prompt-library", "media");
const { films } = JSON.parse(readFileSync(join(OUT, "films.json"), "utf8"));
for (const f of films) for (const x of [".webp", ".mp4"]) if (!existsSync(join(MEDIA, f + x))) throw new Error(`hero: ${f}${x} is missing`);
const run = (cmd, args) => new Promise((ok, no) => { const p = spawn(cmd, args, { stdio: ["ignore", "ignore", "pipe"] }); let e = ""; p.stderr.on("data", (d) => (e += d)); p.on("close", (c) => (c ? no(new Error(`${cmd}: ${e.slice(-800)}`)) : ok())); });
const cell = (w, h) => `scale=${w}:${h}:force_original_aspect_ratio=increase:flags=lanczos,crop=${w}:${h},setsar=1`;
const stack = (n, cols, w, h) => `${Array.from({ length: n }, (_, i) => `[c${i}]`).join("")}xstack=inputs=${n}:fill=black:layout=${Array.from({ length: n }, (_, i) => `${(i % cols) * w}_${Math.floor(i / cols) * h}`).join("|")}`;

async function pack({ name, n, cols, w, h, vw, vh, every, vcols, q, crf }) {
  const list = films.slice(0, n), live = list.map((_, i) => i).filter((i) => i % every === 0);
  const cells = Array.from({ length: Math.ceil(n / cols) * cols }, (_, i) => list[i % n]); // the last row is filled up: the sheet is also the backdrop without WebGL2
  const png = join(OUT, `${name}.tmp.png`), sheet = join(OUT, `${name}.webp`), video = join(OUT, `${name}.mp4`);
  await Promise.all([
    run("ffmpeg", ["-y", "-v", "error", ...cells.flatMap((f) => ["-i", join(MEDIA, f + ".webp")]), "-filter_complex", `${cells.map((_, i) => `[${i}]${cell(w, h)},format=rgb24[c${i}]`).join(";")};${stack(cells.length, cols, w, h)}`, "-frames:v", "1", png])
      .then(() => run("cwebp", ["-quiet", "-m", "6", "-q", String(q), png, "-o", sheet])).then(() => rmSync(png)),
    run("ffmpeg", ["-y", "-v", "error", ...live.flatMap((i) => ["-t", "6", "-i", join(MEDIA, list[i] + ".mp4")]), "-filter_complex", `${live.map((_, k) => `[${k}:v]fps=24,${cell(vw, vh)}[c${k}]`).join(";")};${stack(live.length, vcols, vw, vh)},format=yuv420p`,
      "-t", "6", "-an", "-c:v", "libx264", "-preset", "slow", "-crf", String(crf), "-g", "48", "-movflags", "+faststart", video]),
  ]);
  writeFileSync(join(OUT, `${name}.json`), JSON.stringify({ n, cols, w, h, vw, vh, live, vcols }) + "\n");
  console.log(`${name}: ${n} films, ${live.length} moving, sheet ${(statSync(sheet).size / 1024) | 0} KB, video ${(statSync(video).size / 1024) | 0} KB`);
}
await Promise.all([
  pack({ name: "wide", n: 61, cols: 8, w: 480, h: 300, vw: 400, vh: 250, every: 4, vcols: 4, q: 58, crf: 35 }),
  pack({ name: "small", n: 36, cols: 6, w: 320, h: 200, vw: 288, vh: 180, every: 5, vcols: 4, q: 58, crf: 34 }),
]);
