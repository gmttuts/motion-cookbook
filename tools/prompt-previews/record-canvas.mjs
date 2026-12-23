#!/usr/bin/env node
// Record previews of two sources whose pieces draw on a canvas:
//   html-ppt-skill (MIT): its 20 canvas effects, each alone on a dark slide, on a virtual clock and with seeded random numbers;
//   code-animation-skill (MIT): its four finished films, asked for one exact time after another (window.renderFrame).
//   PUPPETEER_CORE=/path/to/puppeteer-core.js THREE=/path/to/node_modules/three node tools/prompt-previews/record-canvas.mjs <folder with both checkouts> [--only id,id] [--jobs 2] [--out dir] [--q 0.5]
import { mkdirSync, mkdtempSync, rmSync, readdirSync, readFileSync, existsSync, statSync } from "node:fs";
import { join, dirname, resolve, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { homedir, tmpdir } from "node:os";
import http from "node:http";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const args = process.argv.slice(2), opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const SRC = resolve(args[0]), only = opt("--only") && new Set(opt("--only").split(",")), OUT = resolve(opt("--out", join(ROOT, "prompt-library", "media"))), FPS = 30;
const PPT = join(SRC, "html-ppt-skill", "assets", "animations", "fx"), KIT = join(SRC, "code-animation-skill", "kit");
// [seconds before the first frame, seconds shown, extra attributes, second of the still]
const FX = { "letter-explode": [0, 2, 'data-fx-text-value="MOTION"', 0.2], "counter-explosion": [0.1, 6, 'data-fx-to="2400"'], "typewriter-multi": [0.1, 6, 'data-fx-line1="> open the menu" data-fx-line2="> warm up the oven" data-fx-line3="> ready to serve_"'], "word-cascade": [1, 6], firework: [1.5, 6], "matrix-rain": [4, 6], "confetti-cannon": [0.1, 5], "particle-burst": [0.1, 5, "", 0.4], "data-stream": [2, 6], "sparkle-trail": [2, 5] };
const jobs = [
  ...readdirSync(PPT).filter((f) => !f.startsWith("_")).map((f) => f.slice(0, -3)).map((n) => ({ id: `fx-${n}`, src: "html-ppt-skill", fx: n, warm: FX[n]?.[0] ?? 2, dur: FX[n]?.[1] ?? 6, attr: FX[n]?.[2] || "", still: FX[n]?.[3] })),
  ...["folk_art", "light_painting", "oil_paint", "woodblock"].map((n) => ({ id: `ca-${n.replace("_", "-")}`, src: "code-animation-skill", film: n, dur: 5 })),
].filter((j) => !only || only.has(j.id));

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json" };
const srv = http.createServer((q, r) => {
  const u = decodeURIComponent(new URL(q.url, "http://x").pathname), f = u.startsWith("/node_modules/three/") ? join(process.env.THREE || "", u.slice(20)) : u.startsWith("/fx/") ? join(PPT, u.slice(4)) : join(KIT, u.endsWith("/") ? u + "index.html" : u);
  if (u.includes("..") || !existsSync(f) || !statSync(f).isFile()) { r.statusCode = 404; return r.end(); }
  r.setHeader("Content-Type", TYPES[extname(f)] || "application/octet-stream"); r.end(readFileSync(f));
}).listen(0, "127.0.0.1"); await new Promise((r) => srv.once("listening", r));
const URL0 = `http://127.0.0.1:${srv.address().port}`;
const CLOCK = () => { let now = 0, id = 1, s = 7; const raf = new Map(), T = new Map(); Math.random = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; window.requestAnimationFrame = (f) => (raf.set(++id, f), id); window.cancelAnimationFrame = (i) => raf.delete(i); performance.now = () => now; Date.now = () => 1766e9 + now;
  const set = (rep) => (f, ms = 0, ...a) => (T.set(++id, { f, at: now + Math.max(1, ms), ms: Math.max(4, ms), a, rep }), id); window.setTimeout = set(false); window.setInterval = set(true); window.clearTimeout = window.clearInterval = (i) => T.delete(i);
  window.__tick = (t) => { now = t; for (const [i, x] of [...T]) if (x.at <= t && T.has(i)) { if (x.rep) x.at += x.ms; else T.delete(i); x.f(...x.a); } const q = [...raf.values()]; raf.clear(); for (const f of q) f(t); }; };
const chrome = process.env.CHROME_PATH || (() => { const b = join(homedir(), ".cache", "puppeteer", "chrome-headless-shell"); return join(b, readdirSync(b).sort().pop(), "chrome-headless-shell-mac-arm64", "chrome-headless-shell"); })();
const { default: puppeteer } = await import(process.env.PUPPETEER_CORE || "puppeteer-core");
const browser = await puppeteer.launch({ executablePath: chrome, protocolTimeout: 600000, args: ["--use-angle=metal", "--enable-gpu"] });

async function record(j) {
  const page = await browser.newPage(), errors = [], n = j.dur * FPS, work = mkdtempSync(join(tmpdir(), "rec-")); page.on("pageerror", (e) => errors.push(e.message));
  const at = (i) => join(work, `${String(i).padStart(4, "0")}.jpg`), shot = (i) => page.screenshot({ path: at(i), type: "jpeg", quality: 95, captureBeyondViewport: false });
  if (j.fx) {
    await page.setViewport({ width: 960, height: 540, deviceScaleFactor: 1 }); await page.evaluateOnNewDocument(CLOCK); await page.goto(`${URL0}/scenes/start2d/scene.js`);
    await page.setContent(`<style>html,body{margin:0;height:100%;background:#0b0b14;font-family:Inter,system-ui,sans-serif}#h{position:fixed;inset:0;--accent:#7c5cff;--accent-2:#22d3ee;--text-1:#fff}</style><div id="h" ${j.attr}></div>`);
    for (const f of ["_util", j.fx]) await page.addScriptTag({ content: readFileSync(join(PPT, f + ".js"), "utf8") });
    await page.evaluate((n) => { window.HPX[n](document.getElementById("h"), {}); }, j.fx);
    const warm = Math.round(j.warm * 60); for (let i = 0; i < warm; i++) await page.evaluate((t) => window.__tick(t), (i * 1000) / 60);
    for (let i = 0; i < n; i++) { await page.evaluate((a, b) => { window.__tick(a); window.__tick(b); }, ((warm + i * 2) * 1000) / 60, ((warm + i * 2 + 1) * 1000) / 60); await shot(i); }
  } else {
    await page.setViewport({ width: 1080, height: 1920 }); await page.goto(`${URL0}/scenes/${j.film}/`, { waitUntil: "load" });
    await page.waitForFunction(() => window.ready && window.renderFrame, { timeout: 120000 }); await page.evaluate(() => window.ready);
    await page.evaluate(() => { const c = document.getElementById("c"); c.style.cssText = "width:1080px;height:1920px;display:block"; });
    for (let i = 0; i < n; i++) { const d = await page.evaluate(async (t, q) => { await window.renderFrame(t, q); return document.getElementById("c").toDataURL("image/jpeg", 0.95); }, i / FPS, +opt("--q", 0.5)); (await import("node:fs")).writeFileSync(at(i), Buffer.from(d.split(",")[1], "base64")); }
  }
  await page.close();
  const dir = join(OUT, j.src), base = join(dir, j.id), [w, h] = j.fx ? [854, 480] : [432, 768]; mkdirSync(dir, { recursive: true });
  execFileSync("ffmpeg", ["-v", "error", "-y", "-framerate", String(FPS), "-i", join(work, "%04d.jpg"), "-vf", `scale=${w}:${h}:flags=lanczos,format=yuv420p`, "-c:v", "libx264", "-preset", "slow", "-crf", "27", "-maxrate", "1100k", "-bufsize", "2200k", "-movflags", "+faststart", "-an", `${base}.mp4`]);
  execFileSync("cwebp", ["-quiet", "-q", "80", "-resize", j.fx ? "640" : "432", "0", at(Math.round(j.still ? j.still * FPS : n * (j.film ? 0.9 : 0.5))), "-o", `${base}.webp`]);
  rmSync(work, { recursive: true, force: true }); console.log(j.id, errors[0] || "ok"); if (errors.length) process.exitCode = 1;
}
const q = [...jobs]; await Promise.all(Array.from({ length: +opt("--jobs", 2) }, async () => { while (q.length) { const j = q.shift(); try { await record(j); } catch (e) { console.log(j.id, "FAILED", e.message.slice(0, 300)); process.exitCode = 1; } } }));
await browser.close(); srv.close();
