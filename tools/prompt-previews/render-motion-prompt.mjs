#!/usr/bin/env node
// Render a looping preview video and a poster for each Motion Prompt item in the prompt library.
//
// Every Motion Prompt element ships a Canvas 2D reference implementation (MIT, © 2026 Shohei Ohtaki):
// api/v1/en/e/<NNN>.txt plus the kit of its pack, api/v1/kit/<pack>.js. Each cell is a pure function of
// time u in [0, cycle), so frame f of the video is the cell drawn at u = f / fps. Nothing is recorded
// from a live page and nothing is invented: the pictures are the author's code. Its Japanese sample copy is
// shown in English (motion-prompt-text.mjs); nothing else is changed.
//
// Local only (CI does not render): needs Chrome headless shell, ffmpeg with libx264, cwebp and
// puppeteer-core (npm i --no-save puppeteer-core, or PUPPETEER_CORE=/path/to/puppeteer-core).
//
//   node tools/prompt-previews/render-motion-prompt.mjs <checkout of showheyohtaki/motion-prompt> [--only mp-001-pop-in,...] [--force]
//
// Output: prompt-library/media/motion-prompt/<id>.mp4 and <id>.webp, listed in prompt-library/previews.json.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawn, execFileSync } from "node:child_process";
import { homedir } from "node:os";
import { readdirSync } from "node:fs";
import { english, FIT } from "./motion-prompt-text.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const args = process.argv.slice(2);
const SRC = resolve(args.find((a) => !a.startsWith("--")) || "");
const only = args.includes("--only") ? new Set(args[args.indexOf("--only") + 1].split(",")) : null;
const force = args.includes("--force");
if (!existsSync(join(SRC, "api", "v1", "kit"))) { console.error("usage: render-motion-prompt.mjs <motion-prompt checkout>"); process.exit(2); }

const FPS = 30, OW = 960, OH = 540;
const lib = JSON.parse(readFileSync(join(ROOT, "prompt-library", "motion-prompt.json"), "utf8"));
const commit = lib.source.snapshot.commit;
const OUT = join(ROOT, "prompt-library", "media", "motion-prompt");
const META = join(ROOT, "prompt-library", "previews.json");
mkdirSync(OUT, { recursive: true });
const meta = existsSync(META) ? JSON.parse(readFileSync(META, "utf8")) : {};

function chrome() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const base = join(homedir(), ".cache", "puppeteer", "chrome-headless-shell");
  const v = readdirSync(base).sort().pop();
  return join(base, v, "chrome-headless-shell-mac-arm64", "chrome-headless-shell");
}
const { default: puppeteer } = await import(process.env.PUPPETEER_CORE || "puppeteer-core");

// The page: the cell drawn centred on a 16:9 canvas, scaled to the full width; the margins take the
// colour of the cell's own background so the frame reads as one picture.
const page = (kit, el, w, h) => `<!doctype html><html><body style="margin:0;background:#000">
<canvas id="c" width="${OW}" height="${OH}"></canvas>
<script>${FIT}</script>
<script>${kit}</script>
<script>${el}</script>
<script>
(() => {
// In its own scope: kits declare globals of their own (bg, W, ...).
const W = ${w}, H = ${h}, cell = CELLS.find(Boolean);
const c = document.getElementById("c"), k = c.getContext("2d");
const s = Math.min(${OW} / W, ${OH} / H), ox = (${OW} - W * s) / 2, oy = (${OH} - H * s) / 2;
const probe = document.createElement("canvas"); probe.width = W; probe.height = H;
const pk = probe.getContext("2d");
pk.save(); cell(pk, W, H, 0); pk.restore();
const px = pk.getImageData(1, 1, 1, 1).data, bg = "rgb(" + px[0] + "," + px[1] + "," + px[2] + ")";
window.draw = (u) => {
  k.setTransform(1, 0, 0, 1, 0, 0); k.fillStyle = bg; k.fillRect(0, 0, ${OW}, ${OH});
  k.save(); k.translate(ox, oy); k.scale(s, s); k.beginPath(); k.rect(0, 0, W, H); k.clip();
  k.save(); cell(k, W, H, u); k.restore(); k.restore();
};
window.grab = (u) => { window.draw(u); return c.toDataURL("image/png").slice(22); };
// The busiest of 16 sampled moments, for the poster.
window.busiest = (cyc) => {
  const t = document.createElement("canvas"); t.width = 96; t.height = 54; const tk = t.getContext("2d");
  let best = 0, bu = cyc * 0.4;
  for (let i = 1; i < 16; i++) {
    const u = (cyc * i) / 16; window.draw(u); tk.drawImage(c, 0, 0, 96, 54);
    const d = tk.getImageData(0, 0, 96, 54).data; let m = 0, q = 0;
    for (let j = 0; j < d.length; j += 4) { const y = d[j] * .3 + d[j + 1] * .59 + d[j + 2] * .11; m += y; q += y * y; }
    const n = d.length / 4, v = q / n - (m / n) ** 2;
    if (v > best) { best = v; bu = u; }
  }
  return bu;
};
})();
</script></body></html>`;

const items = lib.items.filter((it) => (only ? only.has(it.id) : force || !meta[it.id]));
const browser = await puppeteer.launch({ executablePath: chrome(), headless: "shell", args: ["--no-sandbox", "--font-render-hinting=none"] });
let n = 0;
async function one(it) {
  const num = it.id.match(/^mp-(\d{3})-/)[1];
  const raw = readFileSync(join(SRC, "api", "v1", "en", "e", `${num}.txt`), "utf8"), el = english(raw, num);
  const pack = el.match(/^\/\/ Needs: kit (\S+)/m)[1];
  const [, w, h] = el.match(/^\/\/ Size: (\d+)x(\d+) px/m).map(Number);
  const cyc = Number(el.match(/Cycle: ([\d.]+) s/)[1]);
  const kitRaw = readFileSync(join(SRC, "api", "v1", "kit", `${pack}.js`), "utf8"), kit = english(kitRaw, pack);
  const changed = el !== raw || kit !== kitRaw;
  const p = await browser.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(String(e)));
  await p.setViewport({ width: OW, height: OH });
  await p.setContent(page(kit, el, w, h), { waitUntil: "load" });
  await p.evaluate(() => document.fonts.ready);
  if (errors.length) throw new Error(errors.join("; "));
  const frames = Math.round(cyc * FPS);
  const mp4 = join(OUT, `${it.id}.mp4`), webp = join(OUT, `${it.id}.webp`);
  const ff = spawn("ffmpeg", ["-v", "error", "-y", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "png", "-i", "-", "-c:v", "libx264", "-preset", "slow", "-crf", "27", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an", mp4], { stdio: ["pipe", "inherit", "inherit"] });
  const done = new Promise((ok, no) => ff.on("close", (c) => (c ? no(new Error(`ffmpeg ${c}`)) : ok())));
  for (let f = 0; f < frames; f++) {
    const b64 = await p.evaluate((u) => window.grab(u), f / FPS);
    if (!ff.stdin.write(Buffer.from(b64, "base64"))) await new Promise((r) => ff.stdin.once("drain", r));
  }
  ff.stdin.end();
  await done;
  const pu = await p.evaluate((c) => window.busiest(c), cyc);
  const png = Buffer.from(await p.evaluate((u) => window.grab(u), pu), "base64");
  const tmp = `${webp}.png`;
  writeFileSync(tmp, png);
  execFileSync("cwebp", ["-quiet", "-q", "78", "-resize", "640", "0", tmp, "-o", webp]);
  execFileSync("rm", [tmp]);
  await p.close();
  meta[it.id] = {
    video: `media/motion-prompt/${it.id}.mp4`, poster: `media/motion-prompt/${it.id}.webp`, width: OW, height: OH, duration_s: cyc, loop: true,
    how: "rendered", from: `api/v1/en/e/${num}.txt + api/v1/kit/${pack}.js at ${commit}${changed ? ", sample copy in English" : ""}`,
    credit: "Reference implementation by Shohei Ohtaki (MIT); rendered by Motion Cookbook",
  };
  console.log(`${++n}/${items.length} ${it.id} ${cyc}s`);
}
const queue = [...items];
await Promise.all(Array.from({ length: 4 }, async () => { while (queue.length) { const it = queue.shift(); try { await one(it); } catch (e) { console.log(`✗ ${it.id}: ${e.message}`); } } }));
await browser.close();
const sorted = Object.fromEntries(Object.keys(meta).sort().map((k) => [k, meta[k]]));
writeFileSync(META, JSON.stringify(sorted, null, 1) + "\n");
console.log(`previews.json: ${Object.keys(sorted).length} items`);
