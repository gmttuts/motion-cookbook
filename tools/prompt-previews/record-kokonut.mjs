#!/usr/bin/env node
// Record previews of Kokonut UI components (MIT) from their own docs previews, on a virtual clock, with a scripted cursor.
//
// kokonut-harness.py first turns each docs page's <Preview> into one page (?c=<slug>); serve that folder, then:
//   PUPPETEER_CORE=/path/to/puppeteer-core.js node tools/prompt-previews/record-kokonut.mjs http://127.0.0.1:8795 [--only a,b] [--jobs 3] [--out dir]
import { mkdirSync, mkdtempSync, rmSync, readdirSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { homedir, tmpdir } from "node:os";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const args = process.argv.slice(2), opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const BASE = args[0], only = opt("--only") && new Set(opt("--only").split(",")), JOBS = +opt("--jobs", 3), OUT = resolve(opt("--out", join(ROOT, "prompt-library", "media", "kokonutui")));
const FPS = 30, W = 960;
// p: where the cursor is, [second, x, y]; d: when the button is held, [from, to]; w: width of the part shown; dur: seconds; dark: dark theme; poster: second shown as the still.
const arc = (t0, t1, cx, cy, r, a0, a1, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180; return [t0 + ((t1 - t0) * i) / n, cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
const click = (...t) => t.map((x) => [x, x + 0.1]);
const SWEEP = [[0, 160, 470], [1.4, 560, 180], [2.6, 780, 380], [3.8, 420, 430], [5, 200, 240]];
const J = {
  "background-paths": { p: SWEEP, w: 960 }, "caustics-background": { p: SWEEP, d: click(1.5, 3), w: 960 }, "dot-field": { p: SWEEP, d: click(1.4, 2.6, 3.8), w: 960 }, "drape-background": { p: [[0, 60, 330], [1.4, 860, 300], [2.4, 700, 420], [3.8, 120, 260], [5, 500, 460]], w: 960 },
  "flow-field": { p: SWEEP, w: 960, dark: 1 }, "halftone-background": { p: [[0, 160, 470], [1.4, 600, 250], [2.6, 780, 330], [3.8, 640, 420], [5, 300, 300]], d: click(2.6), w: 960 }, "ink-background": { p: [[0, 120, 480], [0.9, 420, 200], [1.5, 640, 330], [2, 820, 470], [5, 700, 540]], w: 960, dur: 8, poster: 1.1 }, "topo-background": { p: SWEEP, d: click(1.6, 3.4), w: 960 },
  "shape-hero": { p: [[0, 1000, 560], [0.8, 830, 690], [1.5, 560, 420], [2.4, 420, 690], [3.2, 760, 430], [4.4, 1040, 580]], d: [[0.8, 1.5], [2.4, 3.2]], w: 1152, vw: 1152, vh: 720, warm: 2.5 },
  "attract-button": { p: [[0, 660, 440], [1.2, 480, 300], [3.4, 480, 300], [4.6, 660, 430]], d: click(2.2), w: 400 }, "bell-button": { p: [[0, 640, 420], [0.9, 555, 302], [1.8, 555, 302], [2.4, 378, 302], [3.2, 378, 302], [3.9, 657, 302]], d: click(1.1, 2.6, 4.1), w: 560 },
  "break-glass-button": { p: [[0, 700, 520], [0.7, 440, 320], [1.4, 520, 340], [2.1, 470, 320], [3.4, 480, 329], [5, 480, 329]], d: click(0.8, 1.5, 2.2, 3.8), w: 640, poster: 1.7 }, "cart-button": { p: [[0, 720, 480], [0.8, 616, 197], [1.6, 638, 266], [2.4, 638, 266], [3, 616, 335], [4, 608, 404]], d: click(0.9, 1.7, 2.2, 3.1, 4.2), w: 620 },
  "hold-button": { p: [[0, 620, 420], [0.7, 480, 248], [3, 480, 248], [3.6, 480, 300]], d: [[0.8, 2.9], [3.7, 5]], w: 380 }, "particle-button": { p: [[0, 600, 400], [0.8, 432, 300], [2.6, 432, 300], [3, 548, 300]], d: click(0.9, 3.1), w: 420 },
  "pull-cord": { p: [[0, 620, 460], [0.7, 512, 312], [1.3, 524, 366], [1.9, 560, 420], [2.8, 512, 312], [3.4, 490, 368], [4.2, 420, 440]], d: [[0.75, 1.35], [2.9, 3.45]], w: 520 }, "save-button": { p: [[0, 620, 420], [0.8, 480, 176], [2, 480, 176], [2.8, 480, 230], [4, 600, 330]], d: click(0.9), w: 480, cy: 190, dur: 3.5, poster: 2 },
  "slide-to-confirm": { p: [[0, 420, 430], [0.7, 316, 300], [2.2, 650, 300], [3, 700, 400]], d: [[0.8, 2.3]], w: 560 }, "switch-button": { p: [[0, 600, 400], [0.7, 480, 300], [5, 480, 300]], d: click(1), w: 320, dur: 3, poster: 1.25 },
  "tear-button": { p: [[0, 700, 480], [0.7, 598, 208], [2.1, 770, 270], [2.8, 598, 300], [4.1, 770, 350]], d: [[0.8, 2.1], [2.9, 4.1]], w: 660, poster: 1.6 }, "undo-button": { p: [[0, 620, 420], [0.7, 480, 300], [5, 480, 300]], d: click(0.8, 2.8), w: 420 }, "slide-text-button": { p: [[0, 660, 420], [0.9, 480, 300], [2.4, 480, 300], [3.2, 660, 420], [4.2, 480, 300]], w: 420 },
  "activity-terrain": { p: [[0, 300, 470], [1.3, 460, 300], [2.4, 640, 330], [3, 706, 143], [4, 706, 143], [4.3, 761, 143]], d: click(3.1, 4.4), w: 760, dur: 6, poster: 1.3 }, "boarding-pass": { w: 620, dur: 7 }, "card-flip": { p: [[0, 640, 420], [0.6, 570, 300], [1.2, 400, 290], [2.6, 390, 300], [3.2, 580, 310], [4.2, 640, 400]], d: [[0.7, 1.2], [2.7, 3.2]], w: 700, poster: 0.95 },
  "liquid-gauge": { p: [[0, 640, 420], [0.6, 480, 290], [1.4, 470, 180], [1.9, 480, 190], [2.8, 500, 400], [3.6, 470, 280], [4.4, 620, 330]], d: [[0.7, 3.6]], w: 640, dark: 1 }, "page-flip": { p: [[0, 700, 380], [0.7, 557, 532], [5.4, 557, 532]], d: click(0.8, 2.3, 3.8), w: 960, dur: 6, poster: 2.75, warm: 1.5 },
  "spending-ring": { p: [[0, 640, 480], [0.7, 566, 412], [1.6, 394, 444], [2.5, 566, 444], [3.4, 394, 476], [4.3, 566, 476]], d: click(0.8, 1.7, 2.6, 3.5, 4.4), w: 760 }, "metric-card": { p: [[0, 700, 420], [0.6, 300, 280], [2.6, 640, 280], [3.3, 661, 103], [4, 661, 103]], d: click(3.4), w: 780 }, loader: { w: 460 }, "promise-toast": { p: [[0, 660, 420], [0.5, 480, 142], [1.5, 480, 194], [2.3, 480, 246], [3.4, 640, 340]], d: click(0.6, 1.6, 2.4), w: 820, dur: 6, poster: 3 },
  "helpful-rating": { p: [[0, 480, 480], [0.6, 341, 377], [1.4, 411, 377], [2.2, 480, 377], [3, 549, 377], [3.7, 619, 377], [5, 619, 377]], d: click(4), w: 560, poster: 4.6 }, "detent-dial": { p: [[0, 620, 460], ...arc(0.7, 2.4, 480, 300, 60, 150, 330), ...arc(2.6, 4.2, 480, 300, 60, 330, 210), [5, 560, 420]], d: [[0.8, 4.3]], w: 440 },
  "liquid-slider": { p: [[0, 620, 440], [0.6, 480, 330], [1.4, 480, 190], [1.9, 480, 190], [2.7, 480, 400], [3.6, 480, 270], [4.4, 620, 340]], d: [[0.7, 3.7]], w: 640 }, "signature-pad": { p: [[0, 560, 450], [0.5, 340, 300], [0.8, 380, 215], [1.05, 365, 320], [1.3, 410, 270], [1.5, 400, 310], [1.7, 440, 265], [1.9, 435, 315], [2.1, 470, 270], [2.35, 480, 310], [2.6, 520, 240], [2.85, 505, 315], [3.1, 550, 275], [3.4, 620, 300], [4.2, 660, 420]], d: [[0.55, 3.4]], w: 600, poster: 3.6 },
  "timezone-planner": { p: [[0, 600, 540], ...arc(0.7, 3.2, 312, 298, 118, -90, 60, 20), [4, 560, 500]], d: [[0.8, 3.2]], w: 960 }, "tip-selector": { p: [[0, 700, 520], [0.6, 480, 245], [1.6, 420, 245], [2.4, 540, 245], [3.1, 610, 322], [4, 480, 497]], d: [[0.7, 2.5], [3.2, 3.3], [4.2, 4.3]], w: 830 },
  "wheel-picker": { p: [[0, 620, 460], [0.6, 416, 320], [1.1, 416, 210], [1.8, 480, 200], [2.4, 480, 390], [3, 544, 320], [3.5, 544, 250], [4.4, 640, 420]], d: [[0.7, 1.1], [1.9, 2.4], [3.1, 3.5]], w: 400 }, "morphic-navbar": { p: [[0, 480, 420], [0.6, 416, 300], [1.5, 486, 300], [2.4, 553, 300], [3.3, 620, 300], [4.2, 340, 300]], d: click(0.7, 1.6, 2.5, 3.4, 4.3), w: 520 },
  "status-island": { p: [[0, 480, 460], [0.5, 291, 160], [2.4, 291, 160], [2.9, 416, 160], [4, 480, 545], [7, 480, 540]], d: click(0.6, 3), w: 480, cy: 450, dur: 7, poster: 5.4 }, "smooth-drawer": { p: [[0, 640, 420], [0.7, 480, 300], [1.6, 480, 300], [2.3, 480, 570], [5, 640, 470]], d: click(0.8, 2.4), w: 800, cy: 400, poster: 4 }, "marking-menu": { p: [[0, 620, 460], [0.6, 480, 330], [1.5, 480, 330], [2.1, 570, 250], [2.7, 580, 380], [3.2, 390, 330], [4, 390, 330]], d: [[0.7, 3.5]], w: 760, poster: 2.4 },
  "stack-panel": { p: [[0, 640, 480], [0.6, 480, 221], [2.2, 480, 266], [2.6, 340, 190], [3.4, 340, 190], [4, 480, 265]], d: click(0.8, 2.8, 4.2), w: 640 }, "balloon-text": { p: [[0, 620, 470], [0.6, 330, 290], [1.3, 420, 260], [2, 520, 310], [2.8, 620, 260], [3.4, 533, 434]], d: [[0.7, 1.3], [1.6, 2.1], [2.4, 2.9]], w: 860, warm: 2.5, dark: 0 },
  "cradle-text": { p: [[0, 360, 450], [0.7, 262, 346], [1.4, 120, 260], [2, 200, 440], [5, 260, 470]], d: [[0.8, 1.45]], w: 960, dur: 6, poster: 1.3 }, "extruded-text": { p: [[0, 250, 420], [1.2, 420, 180], [2.4, 700, 200], [3.6, 680, 430], [5, 300, 420]], w: 520 }, "marker-text": { w: 820, dur: 5, warm: 0.1, poster: 4 },
  "plucked-text": { p: [[0, 700, 460], [0.7, 480, 330], [1.3, 500, 420], [2.4, 560, 430], [2.8, 300, 250], [3.3, 320, 420], [3.8, 640, 230], [4.4, 680, 420]], d: [[0.8, 1.35]], w: 960, poster: 1.3 }, "shadow-text": { p: [[0, 200, 480], [1.6, 300, 160], [3, 760, 180], [5, 780, 460]], w: 960 }, "split-flap-text": { w: 620, dur: 5, warm: 2.8, dark: 1, poster: 1 },
  "spoiler-text": { p: [[0, 700, 480], [0.8, 570, 294], [2, 570, 294], [2.6, 414, 420]], d: click(1, 2.8), w: 640, poster: 1.2 }, "now-playing": { p: [[0, 520, 440], ...arc(0.7, 2.4, 368, 243, 30, -90, 270), ...arc(2.6, 4, 368, 243, 30, 270, 0), [4.8, 480, 420]], d: [[0.8, 4]], w: 560, dark: 1 }, "morph-popover": { p: [[0, 620, 420], [0.7, 480, 300], [5, 480, 300]], d: click(0.8), w: 800, cy: 370, dur: 3, poster: 2 },
};
const CLOCK = () => {
  let now = 0, id = 1; const raf = new Map(), timers = new Map(), D = Date, base = 1766000000000;
  window.requestAnimationFrame = (f) => (raf.set(++id, f), id); window.cancelAnimationFrame = (i) => raf.delete(i);
  performance.now = () => now; Object.defineProperty(Event.prototype, "timeStamp", { get: () => now }); Object.defineProperty(DocumentTimeline.prototype, "currentTime", { get: () => now });
  window.Date = class extends D { constructor(...a) { a.length ? super(...a) : super(base + now); } static now() { return base + now; } };
  const set = (rep) => (f, ms = 0, ...a) => (timers.set(++id, { f, at: now + Math.max(1, +ms || 0), ms: Math.max(4, +ms || 0), a, rep }), id);
  window.setTimeout = set(false); window.setInterval = set(true); window.clearTimeout = window.clearInterval = (i) => timers.delete(i);
  const vt = document.startViewTransition?.bind(document); if (vt) document.startViewTransition = (f) => { const t = vt(f); window.setTimeout(() => t.skipTransition(), 560); return t; }; // paused pseudo-elements never end by themselves
  const seen = new WeakMap();
  window.__tick = (t) => {
    now = t;
    for (const [i, x] of [...timers]) if (x.at <= t && timers.has(i)) { if (x.rep) x.at += x.ms; else timers.delete(i); try { typeof x.f === "function" && x.f(...x.a); } catch (e) { console.error(e); } }
    const q = [...raf.values()]; raf.clear(); for (const f of q) try { f(t); } catch (e) { console.error(e); }
    for (const a of document.getAnimations()) {
      if (a.timeline && !(a.timeline instanceof DocumentTimeline)) continue;
      if (!seen.has(a)) { seen.set(a, t - (+a.currentTime || 0)); if (a.playState === "running") a.pause(); }
      if (a.playState === "finished") continue;
      const at = t - seen.get(a), end = a.effect?.getComputedTiming().endTime; // a finished animation has to say so: exits wait for it
      if (Number.isFinite(end) && at >= end) a.finish(); else a.currentTime = at;
    }
  };
};
const CURSOR = `<svg width="26" height="26" viewBox="0 0 24 24" style="display:block;filter:drop-shadow(0 1px 2px rgb(0 0 0/.35))"><path d="M5 3l14 8.2-6.2 1.5-3.2 5.9z" fill="#111" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
function flat(file) {
  const out = execFileSync("ffmpeg", ["-v", "error", "-i", file, "-vf", "signalstats,metadata=print:file=-", "-f", "null", "-"], { encoding: "utf8", maxBuffer: 1 << 28 });
  return Math.max(...[...out.matchAll(/\.YDIF=([\d.]+)/g)].map((m) => +m[1])) < 0.02;
}
const chrome = process.env.CHROME_PATH || (() => { const b = join(homedir(), ".cache", "puppeteer", "chrome-headless-shell"); return join(b, readdirSync(b).sort().pop(), "chrome-headless-shell-mac-arm64", "chrome-headless-shell"); })();
const { default: puppeteer } = await import(process.env.PUPPETEER_CORE || "puppeteer-core");
const browser = await puppeteer.launch({ executablePath: chrome, args: ["--use-angle=metal", "--enable-gpu"] });
mkdirSync(OUT, { recursive: true });

async function record([slug, j]) {
  const page = await browser.newPage(), errors = [], dur = j.dur || 5, vh = j.vh || 600, vw = j.vw || W; page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewport({ width: vw, height: vh, deviceScaleFactor: j.w < 700 ? 2 : 1 });
  await page.evaluateOnNewDocument(CLOCK);
  await page.goto(`${BASE}/?c=${slug}${j.dark ? "&dark=1" : ""}`, { waitUntil: "load" });
  for (let i = 0; i < 200 && !(await page.evaluate(() => window.ready)); i++) await new Promise((r) => setTimeout(r, 25));
  await page.addStyleTag({ content: "*{user-select:none!important}input,textarea{user-select:text!important}" });
  await page.evaluate((c, on) => { if (!on) return; const d = document.createElement("div"); d.id = "__cur"; d.innerHTML = c; d.style.cssText = "position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;translate:-200px 0"; document.documentElement.append(d); }, CURSOR, !!j.p);
  const at = (t) => { const p = j.p; let i = p.findIndex((q) => q[0] > t); if (i < 0) return p.at(-1).slice(1); if (!i) return p[0].slice(1); const [a, b] = [p[i - 1], p[i]], k = (t - a[0]) / (b[0] - a[0] || 1), s = p.length > 12 ? k : k * k * (3 - 2 * k); return [a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s]; };
  const tick = (t) => page.evaluate((t) => window.__tick(t), t * 1000), warm = Math.round((j.warm ?? 1) * FPS), n = Math.round(dur * FPS);
  for (let i = 0; i < warm; i++) await tick(i / FPS);
  const w = j.w, h = (w * 5) / 8, clip = { x: (vw - w) / 2, y: Math.max(0, Math.min(vh - h, (j.cy ?? vh / 2) - h / 2)), width: w, height: h }, work = mkdtempSync(join(tmpdir(), "rec-")); let down = false;
  for (let i = 0; i < n; i++) {
    const t = i / FPS;
    if (j.p) {
      const [x, y] = at(t), want = (j.d || []).some(([a, b]) => t >= a && t < b);
      await page.mouse.move(x, y); if (want !== down) { await (want ? page.mouse.down() : page.mouse.up()); down = want; }
      await page.evaluate((x, y, k, d) => { const c = document.getElementById("__cur"); c.style.translate = `${x - 5 * k}px ${y - 3 * k}px`; c.style.scale = k * (d ? 0.86 : 1); c.style.transformOrigin = "0 0"; }, x, y, Math.max(0.62, w / 960), want);
    }
    await tick((warm + i) / FPS);
    await page.screenshot({ path: join(work, `${String(i).padStart(4, "0")}.jpg`), type: "jpeg", quality: 95, ...(w < vw || vh > h ? { clip } : {}), captureBeyondViewport: false });
  }
  await page.close();
  const base = join(OUT, `ko-${slug}`);
  execFileSync("ffmpeg", ["-v", "error", "-y", "-framerate", String(FPS), "-i", join(work, "%04d.jpg"), "-vf", "scale=768:480:flags=lanczos,format=yuv420p", "-c:v", "libx264", "-preset", "slow", "-crf", "26", "-maxrate", "1000k", "-bufsize", "2000k", "-movflags", "+faststart", "-an", `${base}.mp4`]);
  execFileSync("cwebp", ["-quiet", "-q", "80", "-resize", "640", "0", join(work, `${String(Math.min(n - 1, Math.round((j.poster ?? dur * 0.55) * FPS))).padStart(4, "0")}.jpg`), "-o", `${base}.webp`]);
  rmSync(work, { recursive: true, force: true });
  const still = flat(`${base}.mp4`); if (errors.length || still) { console.log(slug, still ? "STILL" : "", errors.slice(0, 2).join(" | ")); process.exitCode = 1; }
}
const q = Object.entries(J).filter(([k]) => !only || only.has(k)), total = q.length;
await Promise.all(Array.from({ length: JOBS }, async () => { while (q.length) { const x = q.shift(); try { await record(x); } catch (e) { console.log(x[0], "FAILED", e.message); process.exitCode = 1; } } }));
console.log("recorded", total); await browser.close();
