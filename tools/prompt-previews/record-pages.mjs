#!/usr/bin/env node
// Record previews of single-file web pieces: Dinggao UI (12 components) and InstaLanding motion studies (7).
//
// Each page is the author's own index.html, opened in headless Chrome on a virtual clock: requestAnimationFrame,
// performance.now, Date, timers, CSS animations and SMIL all read the frame number, so every frame is exact and
// nothing is dropped. Pages that wait for a visitor get a few scripted moves (click, drag, scroll), listed below.
//
// Local only. Needs Chrome headless shell, ffmpeg with libx264, cwebp and puppeteer-core.
//   PUPPETEER_CORE=/path/to/puppeteer-core.js node tools/prompt-previews/record-pages.mjs <folder with dinggao-ui/ and instalanding/> [--only id,id] [--jobs 2] [--out dir]
import { mkdirSync, mkdtempSync, rmSync, readdirSync, existsSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";
import { homedir, tmpdir } from "node:os";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const args = process.argv.slice(2), opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const SRC = resolve(args[0] || ""), only = opt("--only") && new Set(opt("--only").split(",")), JOBS = +opt("--jobs", 2);
const OUT = resolve(opt("--out", join(ROOT, "prompt-library", "media")));
const FPS = 30;
const glide = (t, a, b, x0, x1) => { const k = Math.max(0, Math.min(1, (t - a) / (b - a))); return x0 + (x1 - x0) * k * k * (3 - 2 * k); };

// clicks: [second, x, y]; scroll(t) and drag(t): state at second t; crop: the centre part of the page to keep, so small controls can be read.
const INSTA = {
  "elastic-portrait-accordion": { dur: 7, warm: 1.5, clicks: [[0.4, 0.27, 0.5], [2.1, 0.5, 0.5], [3.8, 0.78, 0.5], [5.5, 0.78, 0.5]] },
  "hello-world-water": { dur: 10, warm: 2, poster: 0.16 },
  "only-the-wind": { dur: 8, warm: 4, clicks: [[2.5, 0.5, 0.6]] },
  "pixel-swell": { dur: 6, warm: 0.5, poster: 0, scroll: (t) => (t < 3 ? glide(t, 0.2, 2.9, 0, 1) : glide(t, 3.1, 5.8, 1, 0)) },
  "t-minus": { dur: 10, warm: 0 },
  "jelly-squeeze": { dur: 6, warm: 1, drag: (t) => [0.5, t < 1.4 ? glide(t, 0.3, 1.2, 0.3, 0.62) : t < 2.2 ? glide(t, 1.4, 1.65, 0.62, 0.25) : t < 4 ? glide(t, 3.0, 3.5, 0.25, 0.68) : glide(t, 4, 4.25, 0.68, 0.25)], crop: 0.72 },
  "stretch-type": { dur: 6, warm: 0 },
};
const jobs = [
  ...readdirSync(join(SRC, "dinggao-ui", "components")).filter((d) => /^\d\d-/.test(d)).map((d) => ({ id: `dg-${d.slice(3)}`, src: "dinggao-ui", file: join(SRC, "dinggao-ui", "components", d, "index.html"), w: 960, h: 600, dur: 5, warm: 1, crop: /harmonic/.test(d) ? 1 : /dock|capsule|command|vernier/.test(d) ? 0.82 : 0.64 })),
  ...Object.entries(INSTA).map(([m, o]) => ({ id: `insta-${m}`, src: "instalanding", file: join(SRC, "instalanding", "motion", m, "index.html"), w: 1280, h: 720, ...o })),
].filter((j) => !only || only.has(j.id));

const CLOCK = () => {
  let now = 0, id = 1; const raf = new Map(), timers = new Map(), D = Date, base = 1766000000000;
  window.requestAnimationFrame = (f) => (raf.set(++id, f), id); window.cancelAnimationFrame = (i) => raf.delete(i);
  performance.now = () => now;
  window.Date = class extends D { constructor(...a) { a.length ? super(...a) : super(base + now); } static now() { return base + now; } };
  const set = (rep) => (f, ms = 0, ...a) => (timers.set(++id, { f, at: now + Math.max(1, +ms || 0), ms: Math.max(4, +ms || 0), a, rep }), id);
  window.setTimeout = set(false); window.setInterval = set(true); window.clearTimeout = window.clearInterval = (i) => timers.delete(i);
  const seen = new WeakMap();
  window.__tick = (t) => {
    now = t;
    for (const [i, x] of [...timers]) if (x.at <= t && timers.has(i)) { if (x.rep) x.at += x.ms; else timers.delete(i); try { typeof x.f === "function" && x.f(...x.a); } catch (e) { console.error(e); } }
    const q = [...raf.values()]; raf.clear(); for (const f of q) try { f(t); } catch (e) { console.error(e); }
    for (const a of document.getAnimations()) {
      if (a.timeline && !(a.timeline instanceof DocumentTimeline)) continue;
      if (!seen.has(a)) { seen.set(a, t); a.pause(); }
      a.currentTime = t - seen.get(a);
    }
    for (const s of document.querySelectorAll("svg")) if (!s.ownerSVGElement) { s.pauseAnimations(); s.setCurrentTime(t / 1000); }
  };
};
const chrome = process.env.CHROME_PATH || (() => { const b = join(homedir(), ".cache", "puppeteer", "chrome-headless-shell"); return join(b, readdirSync(b).sort().pop(), "chrome-headless-shell-mac-arm64", "chrome-headless-shell"); })();
const { default: puppeteer } = await import(process.env.PUPPETEER_CORE || "puppeteer-core");
const browser = await puppeteer.launch({ executablePath: chrome, args: ["--use-angle=metal", "--enable-gpu", "--allow-file-access-from-files"] });

// Chrome sometimes hands back an empty picture when several WebGL pages start together: count frames of one flat colour.
function blankFrames(file) {
  const out = execFileSync("ffmpeg", ["-v", "error", "-i", file, "-vf", "signalstats,metadata=print:file=-", "-f", "null", "-"], { encoding: "utf8", maxBuffer: 1 << 28 });
  const low = [...out.matchAll(/\.YMIN=(\d+)/g)], high = [...out.matchAll(/\.YMAX=(\d+)/g)];
  // A film in which nothing ever moves means that the canvas itself was not drawn.
  if (Math.max(...[...out.matchAll(/\.YDIF=([\d.]+)/g)].map((m) => +m[1])) < 0.02) return low.length;
  return low.filter((m, i) => high[i][1] - m[1] < 24).length;
}
async function record(j, tries = 4) {
  const page = await browser.newPage(), errors = []; page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewport({ width: j.w, height: j.h, deviceScaleFactor: j.crop < 1 ? 1.5 : 1 });
  const c = j.crop || 1, clip = { x: j.w * (1 - c) / 2, y: j.h * (1 - c) / 2, width: j.w * c, height: j.h * c };
  await page.evaluateOnNewDocument(CLOCK);
  await page.goto(pathToFileURL(j.file).href, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready.then(() => true));
  const tick = (t) => page.evaluate((t) => window.__tick(t), t * 1000), step = 1 / FPS, warm = Math.round(j.warm * FPS), n = Math.round(j.dur * FPS);
  for (let i = 0; i < warm; i++) await tick(i * step);
  const work = mkdtempSync(join(tmpdir(), "rec-")), clicks = [...(j.clicks || [])]; let down = false;
  for (let i = 0; i < n; i++) {
    const t = i * step;
    while (clicks.length && clicks[0][0] <= t) { const [, x, y] = clicks.shift(); await page.mouse.click(x * j.w, y * j.h); }
    if (j.scroll) await page.evaluate((k) => scrollTo(0, k * (document.documentElement.scrollHeight - innerHeight)), j.scroll(t));
    if (j.drag) { const [x, y] = j.drag(t); await page.mouse.move(x * j.w, y * j.h); if (!down) { await page.mouse.down(); down = true; } }
    await tick((warm + i) * step);
    await page.screenshot({ path: join(work, `${String(i).padStart(4, "0")}.jpg`), type: "jpeg", quality: 95, ...(c < 1 && { clip }), captureBeyondViewport: false }); // beyond the viewport Chrome resizes the page: it jumps to the top and WebGL can come out empty
  }
  await page.close();
  const dir = join(OUT, j.src), base = join(dir, j.id); mkdirSync(dir, { recursive: true });
  const [w, h] = j.w === 960 ? [768, 480] : [854, 480];
  execFileSync("ffmpeg", ["-v", "error", "-y", "-framerate", String(FPS), "-i", join(work, "%04d.jpg"), "-vf", `scale=${w}:${h}:flags=lanczos,format=yuv420p`, "-c:v", "libx264", "-preset", "slow", "-crf", "26", "-maxrate", "1100k", "-bufsize", "2200k", "-movflags", "+faststart", "-an", `${base}.mp4`]);
  execFileSync("cwebp", ["-quiet", "-q", "80", "-resize", "640", "0", join(work, `${String(Math.round(n * (j.poster ?? 0.45))).padStart(4, "0")}.jpg`), "-o", `${base}.webp`]);
  rmSync(work, { recursive: true, force: true });
  const blank = blankFrames(`${base}.mp4`);
  if (blank && tries > 1) { console.log(j.id, `${blank} blank frames, again`); return record(j, tries - 1); }
  if (blank) throw new Error(`${blank} blank frames`);
  console.log(j.id, w, h, j.dur, errors.length ? errors.slice(0, 2).join(" | ") : "ok");
}
const q = [...jobs]; await Promise.all(Array.from({ length: JOBS }, async () => { while (q.length) { const j = q.shift(); try { await record(j); } catch (e) { console.log(j.id, "FAILED", e.message); process.exitCode = 1; } } }));
await browser.close();
