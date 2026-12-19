#!/usr/bin/env node
// Record a preview video for each Lucian UX/UI Prompt element in the prompt library.
//
// The repository (MIT, Seokwoooo/lucian-uxui-prompt) builds a gallery page in which every element plays
// its own scripted demo (the @demo steps in src/elements/NNN-*.html: a ghost cursor that hovers, taps,
// drags). This script builds that page from a checkout, opens each element full screen in headless
// Chrome (dark theme, English copy), and records exactly one run of the author's demo with the
// DevTools screencast. The element fades in at the start and out at the end, so the clip loops.
// Nothing is added: no steps of our own, no edits to the element.
//
// Local only. Needs Chrome headless shell, ffmpeg with libx264, cwebp and puppeteer-core
// (npm i --no-save puppeteer-core, or PUPPETEER_CORE=/path/to/puppeteer-core).
//
//   node tools/prompt-previews/record-lucian.mjs <checkout of Seokwoooo/lucian-uxui-prompt> [--only lux-001-...,...] [--force] [--jobs 3]
//
// Output: prompt-library/media/lucian-uxui-prompt/<id>.mp4 and <id>.webp, listed in prompt-library/previews.json.
import { readFileSync, writeFileSync, existsSync, mkdirSync, mkdtempSync, rmSync, readdirSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";
import { homedir, tmpdir } from "node:os";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const args = process.argv.slice(2);
const SRC = resolve(args.find((a, i) => !a.startsWith("--") && !["--only", "--jobs"].includes(args[i - 1])) || "");
const only = args.includes("--only") ? new Set(args[args.indexOf("--only") + 1].split(",")) : null;
const force = args.includes("--force");
const JOBS = args.includes("--jobs") ? Number(args[args.indexOf("--jobs") + 1]) : 3;
if (!existsSync(join(SRC, "src", "build.mjs"))) { console.error("usage: record-lucian.mjs <lucian-uxui-prompt checkout>"); process.exit(2); }

const lib = JSON.parse(readFileSync(join(ROOT, "prompt-library", "lucian-uxui-prompt.json"), "utf8"));
const commit = lib.source.snapshot.commit;
const head = execFileSync("git", ["-C", SRC, "rev-parse", "HEAD"]).toString().trim();
if (head !== commit) { console.error(`checkout is at ${head}, the library snapshot is ${commit}`); process.exit(2); }
const OUT = join(ROOT, "prompt-library", "media", "lucian-uxui-prompt");
const META = join(ROOT, "prompt-library", "previews.json");
mkdirSync(OUT, { recursive: true });
const meta = existsSync(META) ? JSON.parse(readFileSync(META, "utf8")) : {};
const W = 1280, H = 720, FPS = 30, DPR = 2;

function chrome() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const base = join(homedir(), ".cache", "puppeteer", "chrome-headless-shell");
  const v = readdirSync(base).sort().pop();
  return join(base, v, "chrome-headless-shell-mac-arm64", "chrome-headless-shell");
}
const { default: puppeteer } = await import(process.env.PUPPETEER_CORE || "puppeteer-core");

const work = mkdtempSync(join(tmpdir(), "lucian-"));
const gallery = join(work, "gallery.html");
execFileSync("node", [join(SRC, "src", "build.mjs")], { env: { ...process.env, UX_OUT: gallery }, stdio: "ignore" });

// Only the stage: the gallery's header, captions and buttons are hidden and the stage fills the frame.
const CSS = ".g-top,.g-hud,.g-slide-meta,.g-rail,.g-skip,.g-toast{display:none!important}.g-slide-stage{position:absolute!important;inset:0!important;width:100%!important;height:100%!important}";

async function record(browser, it) {
  const num = it.id.match(/^lux-(\d{3})-/)[1];
  const page = await browser.newPage();
  await page.emulateMediaFeatures([{ name: "prefers-color-scheme", value: "dark" }, { name: "prefers-reduced-motion", value: "no-preference" }]);
  await page.setViewport({ width: W, height: H, deviceScaleFactor: DPR });
  await page.goto(`${pathToFileURL(gallery).href}?lang=en#${num}`, { waitUntil: "load" });
  await page.addStyleTag({ content: CSS });
  await page.evaluate(() => window.dispatchEvent(new Event("resize")));
  await new Promise((r) => setTimeout(r, 1500));
  const steps = await page.evaluate((num) => {
    const i = UXG.ITEMS.findIndex((x) => x.id === num);
    const P = UXG.players.find((p) => p.kind !== "tile" && p.idx === i);
    if (!P) return -1;
    UXG.setAuto(false);
    window.__rec = { P, start: 0, end: 0 };
    const r = P.fit.getBoundingClientRect();
    return { steps: P.steps.length, rect: [r.x, r.y, r.width, r.height] };
  }, num);
  if (steps < 0) throw new Error("no player for this element");
  const { steps: nSteps, rect } = steps;
  const cdp = await page.createCDPSession();
  const frames = [];
  cdp.on("Page.screencastFrame", (f) => { frames.push({ ts: f.metadata.timestamp, data: f.data }); cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {}); });
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 92, maxWidth: W * DPR, maxHeight: H * DPR, everyNthFrame: 1 });
  // Start the author's demo; mark when the element fades back in (start) and when the steps wrap (end).
  const span = await page.evaluate((steps) => new Promise((done) => {
    const R = window.__rec, P = R.P;
    if (!steps) { R.start = Date.now(); setTimeout(() => done([R.start, Date.now()]), 5000); return; }
    let seen = 0, prev = 0;
    const t0 = Date.now();
    UXG.setAuto(true);
    const tick = () => {
      const now = Date.now();
      if (!R.start && P.i >= 1) R.start = now - 420; // the fade-in and the 380 ms pause before the first step
      if (P.i > seen) seen = P.i;
      if (R.start && seen >= steps && P.i < prev) {
        R.end = now + 500;
        setTimeout(() => { P.fit.style.transition = "opacity .28s ease"; P.fit.style.opacity = "0"; }, 200);
        setTimeout(() => done([R.start, R.end]), 520);
        return;
      }
      prev = P.i;
      if (now - t0 > 25000) { done([R.start || t0, now]); return; }
      setTimeout(tick, 10);
    };
    tick();
  }), nSteps);
  await new Promise((r) => setTimeout(r, 150));
  await cdp.send("Page.stopScreencast");
  await page.close();
  const [s, e] = span.map((x) => x / 1000);
  const dir = mkdtempSync(join(work, `${num}-`));
  // A constant 30 fps from the timestamped screencast frames: each output frame shows the latest frame at that time.
  const fr = frames.filter((f) => f.ts <= e).sort((a, b) => a.ts - b.ts);
  if (fr.length < 5) throw new Error(`only ${fr.length} frames`);
  const n = Math.round((e - s) * FPS);
  let j = 0, last = -1;
  const list = [];
  for (let k = 0; k < n; k++) {
    const t = s + k / FPS;
    while (j + 1 < fr.length && fr[j + 1].ts <= t) j++;
    if (j !== last) { writeFileSync(join(dir, `${j}.jpg`), Buffer.from(fr[j].data, "base64")); last = j; }
    list.push(`file '${j}.jpg'\nduration ${(1 / FPS).toFixed(6)}`);
  }
  list.push(`file '${j}.jpg'`);
  writeFileSync(join(dir, "list.txt"), list.join("\n") + "\n");
  const mp4 = join(OUT, `${it.id}.mp4`), webp = join(OUT, `${it.id}.webp`);
  // Crop to the element's own box (which already leaves room for its motion) plus 4% on each side,
  // widened to 16:9, at least 480x270 CSS px.
  const [x, y, w, h] = rect;
  let cw = Math.max(w * 1.08, (h * 1.08 * 16) / 9, 480), ch = (cw * 9) / 16;
  if (cw > W) { cw = W; ch = H; }
  const cx = Math.min(Math.max(x + w / 2 - cw / 2, 0), W - cw), cy = Math.min(Math.max(y + h / 2 - ch / 2, 0), H - ch);
  // As fractions of the frame: the screencast may deliver frames smaller than W*DPR.
  const f = (v, of) => (v / of).toFixed(5);
  const crop = `trunc(iw*${f(cw, W)}/2)*2:trunc(ih*${f(ch, H)}/2)*2:iw*${f(cx, W)}:ih*${f(cy, H)}`;
  execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", join(dir, "list.txt"), "-vf", `fps=${FPS},crop=${crop},scale=960:540:flags=lanczos`, "-c:v", "libx264", "-preset", "slow", "-crf", "28", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an", mp4]);
  // Poster: the frame 45% of the way through the run, when the demo is under way.
  execFileSync("ffmpeg", ["-v", "error", "-y", "-ss", String(((e - s) * 0.45).toFixed(2)), "-i", mp4, "-frames:v", "1", join(dir, "p.png")]);
  execFileSync("cwebp", ["-quiet", "-q", "78", "-resize", "640", "0", join(dir, "p.png"), "-o", webp]);
  rmSync(dir, { recursive: true, force: true });
  meta[it.id] = {
    video: `media/lucian-uxui-prompt/${it.id}.mp4`, poster: `media/lucian-uxui-prompt/${it.id}.webp`, width: 960, height: 540, duration_s: Math.round((e - s) * 10) / 10, loop: true,
    how: "recorded-demo", from: `src/elements/${num}-*.html with its @demo steps, gallery built by src/build.mjs at ${commit}`,
    credit: "Element and demo by Seokwoooo (MIT); recorded by Motion Cookbook",
  };
  return (e - s).toFixed(1);
}

const items = lib.items.filter((it) => (only ? only.has(it.id) : force || !meta[it.id]));
const queue = [...items];
let done = 0;
try {
  await Promise.all(Array.from({ length: Math.min(JOBS, queue.length) }, async () => {
    const browser = await puppeteer.launch({ executablePath: chrome(), headless: "shell", args: ["--no-sandbox", "--lang=en-US", "--hide-scrollbars"] });
    try {
      while (queue.length) {
        const it = queue.shift();
        try { const d = await record(browser, it); console.log(`${++done}/${items.length} ${it.id} ${d}s`); }
        catch (e) { console.log(`✗ ${it.id}: ${e.message}`); }
      }
    } finally { await browser.close(); }
  }));
} finally { rmSync(work, { recursive: true, force: true }); }
const sorted = Object.fromEntries(Object.keys(meta).sort().map((k) => [k, meta[k]]));
writeFileSync(META, JSON.stringify(sorted, null, 1) + "\n");
console.log(`previews.json: ${Object.keys(sorted).length} items`);
