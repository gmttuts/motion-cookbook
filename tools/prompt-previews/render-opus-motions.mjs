#!/usr/bin/env node
// Render previews of the Opus Motion Library (MIT): each motion with its own default settings, 1920x1080 at half size -> 854x480, at most 10 seconds.
//
//   mkdir work && cd work && npm install --ignore-scripts remotion @remotion/bundler @remotion/renderer react react-dom <what the motions import>
//   cp -R <opus-motion-library>/src/{core,motions} src/
//   CHROME_PATH=/path/to/chrome-headless-shell node <this file> <opus-motion-library> [--jobs 3] [--only id,id] [--out dir]
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", ".."), args = process.argv.slice(2), opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const OUT = resolve(opt("--out", join(ROOT, "prompt-library", "media", "opus-motion-library"))), only = opt("--only") && opt("--only").split(",");
const req = createRequire(join(process.cwd(), "x.js")), load = (m) => import(pathToFileURL(req.resolve(m)));
const { bundle } = await load("@remotion/bundler"), { getCompositions, renderMedia, openBrowser } = await load("@remotion/renderer");
const ids = new Set(JSON.parse(readFileSync(join(ROOT, "prompt-library", "opus-motion-library.json"), "utf8")).items.map((i) => i.id.slice(3)));
const cat = JSON.parse(readFileSync(join(resolve(args[0]), "catalog.json"), "utf8")), L = (cat.motions || cat).filter((m) => (only ? only.includes(m.id) : ids.has(m.id)));
const camel = (s) => s.replace(/-(\w)/g, (_, c) => c.toUpperCase());
writeFileSync("src/Root.tsx", `import React from 'react';\nimport {Composition} from 'remotion';\n${L.map((m, i) => `import {${camel(m.id)} as m${i}} from './${m.file.replace(/^src\//, "").replace(/\.tsx?$/, "")}';`).join("\n")}\nconst L: any[] = [${L.map((_, i) => "m" + i)}];\nexport const Root: React.FC = () => <>{L.map((m) => <Composition key={m.id} id={m.id} component={m.component} width={1920} height={1080} fps={30} durationInFrames={m.durationInFrames} defaultProps={m.defaultProps} />)}</>;\n`);
writeFileSync("src/index.ts", "import {registerRoot} from 'remotion';\nimport {Root} from './Root';\nregisterRoot(Root);\n");
const serveUrl = await bundle({ entryPoint: resolve("src/index.ts") }), browser = await openBrowser("chrome", { browserExecutable: process.env.CHROME_PATH, chromiumOptions: { gl: "angle" } });
mkdirSync(OUT, { recursive: true });
const q = (await getCompositions(serveUrl, { puppeteerInstance: browser })).filter((c) => !existsSync(join(OUT, `om-${c.id}.mp4`)));
await Promise.all(Array.from({ length: +opt("--jobs", 3) }, async () => {
  while (q.length) {
    const c = q.shift(), b = join(OUT, `om-${c.id}`), n = Math.min(c.durationInFrames, 300);
    try {
      await renderMedia({ serveUrl, composition: c, codec: "h264", outputLocation: b + ".raw.mp4", puppeteerInstance: browser, scale: 0.5, concurrency: 2, crf: 16, muted: true, frameRange: [0, n - 1], logLevel: "error", timeoutInMilliseconds: 60000 });
      execFileSync("ffmpeg", ["-v", "error", "-y", "-i", b + ".raw.mp4", "-an", "-vf", "scale=854:480:flags=lanczos,format=yuv420p", "-c:v", "libx264", "-preset", "slow", "-crf", "27", "-maxrate", "900k", "-bufsize", "1800k", "-movflags", "+faststart", b + ".mp4"]);
      // The still is the fullest of seven frames: the one that makes the largest file.
      let best = 0;
      for (const k of [0.45, 0.55, 0.62, 0.7, 0.78, 0.86, 0.93]) { execFileSync("ffmpeg", ["-v", "error", "-y", "-ss", String((n / 30) * k), "-i", b + ".mp4", "-frames:v", "1", b + ".png"]); execFileSync("cwebp", ["-quiet", "-q", "80", "-resize", "640", "0", b + ".png", "-o", b + ".try.webp"]); const s = statSync(b + ".try.webp").size; if (s > best) { best = s; writeFileSync(b + ".webp", readFileSync(b + ".try.webp")); } }
      for (const e of [".raw.mp4", ".png", ".try.webp"]) unlinkSync(b + e);
    } catch (e) { console.log(c.id, "FAILED", String(e.message).slice(0, 200)); process.exitCode = 1; }
  }
}));
await browser.close({ silent: true }); console.log("rendered", L.length); process.exit();
