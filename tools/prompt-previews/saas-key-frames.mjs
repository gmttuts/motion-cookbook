#!/usr/bin/env node
// The four key frames of each theme page of tugrawork-creator/saas-motion-kit (MIT), as one short clip.
//   CHROME_PATH=/path/to/chrome-headless-shell node tools/prompt-previews/saas-key-frames.mjs <checkout> [--jobs 5] [--out dir]
// Needs puppeteer-core and ffmpeg. The pages load nothing from the network. Themes with a finished film by
// the author (002, 021, 058, 061, 075, 089, 110) use that film instead, from the repository's releases.
import puppeteer from "puppeteer-core";
import { readdirSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { pathToFileURL } from "node:url";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
const run = promisify(execFile), args = process.argv.slice(2), opt = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d);
const PAGES = join(resolve(args[0]), "docs", "themes"), OUT = resolve(opt("--out", "saas-clips")), JOBS = +opt("--jobs", 5);
const FILM = new Set(["002", "021", "058", "061", "075", "089", "110"]), tmp = mkdtempSync(join(tmpdir(), "saas-"));
mkdirSync(OUT, { recursive: true });
const queue = readdirSync(PAGES).filter((f) => /^\d{3}-.*\.html$/.test(f) && !FILM.has(f.slice(0, 3)));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH });
await Promise.all(Array.from({ length: JOBS }, async () => {
  const page = await browser.newPage(); await page.setViewport({ width: 1440, height: 1300, deviceScaleFactor: 2.5 });
  while (queue.length) {
    const f = queue.shift(), id = f.replace(/\.html$/, "");
    await page.goto(pathToFileURL(join(PAGES, f)).href); await page.addStyleTag({ content: ".cell{border-radius:0!important;box-shadow:none!important}" });
    await page.evaluate(() => document.fonts.ready); await new Promise((r) => setTimeout(r, 250));
    const cells = await page.$$eval(".cell", (els) => els.map((e) => { const r = e.getBoundingClientRect(); return { x: r.x + 0.5, y: r.y + scrollY + 0.5, width: r.width - 1, height: r.height - 1 }; }));
    if (cells.length !== 4) throw new Error(`${f}: ${cells.length} frames, expected 4`);
    const png = cells.map((_, i) => join(tmp, `${id}-${i}.png`));
    for (let i = 0; i < 4; i++) await page.screenshot({ path: png[i], clip: cells[i], captureBeyondViewport: true });
    const scale = png.map((_, i) => `[${i}]scale=720:720,setsar=1,fps=24[f${i}]`).join(";");
    await run("ffmpeg", ["-v", "error", "-y", ...png.flatMap((p) => ["-loop", "1", "-t", "2.6", "-i", p]), "-filter_complex",
      `${scale};[f0][f1]xfade=duration=0.3:offset=2.3[a];[a][f2]xfade=duration=0.3:offset=4.6[b];[b][f3]xfade=duration=0.3:offset=6.9,format=yuv420p`,
      "-an", "-c:v", "libx264", "-crf", "26", "-movflags", "+faststart", join(OUT, `saas-${id}.mp4`)]);
  }
}));
await browser.close(); rmSync(tmp, { recursive: true, force: true });
