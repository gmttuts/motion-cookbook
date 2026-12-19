#!/usr/bin/env node
// Preview clips for the 15 prompts of Vincentwei1021/mg-styles-15, cut from the author's own films.
//
// The README releases "the code, prompts, docs and films made for this project" under MIT. The films'
// soundtracks use recorded instrument samples that keep their own licences, so the previews are silent:
// the audio stream is dropped. Each film is scaled down to fit 960x540 (vertical films 540x960) and
// re-encoded small; the poster is the author's cover frame.
//
// Local only (needs ffmpeg with libx264 and cwebp):
//   node tools/prompt-previews/mg-styles-15-films.mjs [--force]
// Output: prompt-library/media/mg-styles-15/<id>.mp4 and <id>.webp, listed in prompt-library/previews.json.
import { readFileSync, writeFileSync, existsSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const force = process.argv.includes("--force");
const lib = JSON.parse(readFileSync(join(ROOT, "prompt-library", "mg-styles-15.json"), "utf8"));
const commit = lib.source.snapshot.commit;
const OUT = join(ROOT, "prompt-library", "media", "mg-styles-15");
const META = join(ROOT, "prompt-library", "previews.json");
mkdirSync(OUT, { recursive: true });
const meta = existsSync(META) ? JSON.parse(readFileSync(META, "utf8")) : {};
const run = (cmd, a) => execFileSync(cmd, a, { stdio: ["ignore", "pipe", "pipe"], maxBuffer: 64 << 20 }).toString();

async function download(url, file) {
  const r = await fetch(url, { signal: AbortSignal.timeout(300000) });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  writeFileSync(file, Buffer.from(await r.arrayBuffer()));
}

const tmp = mkdtempSync(join(tmpdir(), "mg15-"));
try {
  for (const it of lib.items) {
    if (meta[it.id] && !force) continue;
    const film = it.source_url.split("/").pop().replace(/\.md(#.*)?$/, "");
    const raw = `https://raw.githubusercontent.com/Vincentwei1021/mg-styles-15/${commit}/videos/${film}`;
    const src = join(tmp, `${film}.mp4`), cov = join(tmp, `${film}.jpg`);
    await download(`${raw}.mp4`, src);
    await download(`${raw}.jpg`, cov);
    const [w, h, dur] = run("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height:format=duration", "-of", "csv=p=0:s=,", src]).trim().split(/[\n,]+/).map(Number);
    const tall = h > w;
    const box = tall ? "540:960" : "960:540";
    const mp4 = join(OUT, `${it.id}.mp4`), webp = join(OUT, `${it.id}.webp`);
    run("ffmpeg", ["-v", "error", "-y", "-i", src, "-an", "-vf", `scale=${box}:force_original_aspect_ratio=decrease:force_divisible_by=2,fps=30`, "-c:v", "libx264", "-preset", "slow", "-crf", "29", "-pix_fmt", "yuv420p", "-movflags", "+faststart", mp4]);
    run("cwebp", ["-quiet", "-q", "78", "-resize", tall ? "0" : "640", tall ? "640" : "0", cov, "-o", webp]);
    const [ow, oh] = run("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", mp4]).trim().split(",").map(Number);
    meta[it.id] = {
      video: `media/mg-styles-15/${it.id}.mp4`, poster: `media/mg-styles-15/${it.id}.webp`, width: ow, height: oh, duration_s: Math.round(dur * 10) / 10, loop: true,
      how: "author-film", from: `videos/${film}.mp4 and videos/${film}.jpg at ${commit}`,
      credit: "Film by Vincentwei1021 (MIT), shown without sound",
    };
    console.log(`${it.id}: ${w}x${h} ${dur.toFixed(1)}s -> ${ow}x${oh}`);
    rmSync(src); rmSync(cov);
  }
} finally { rmSync(tmp, { recursive: true, force: true }); }
const sorted = Object.fromEntries(Object.keys(meta).sort().map((k) => [k, meta[k]]));
writeFileSync(META, JSON.stringify(sorted, null, 1) + "\n");
console.log(`previews.json: ${Object.keys(sorted).length} items`);
