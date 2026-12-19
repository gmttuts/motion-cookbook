#!/usr/bin/env node
// Preview clips for the 24 effects of apenasdouglas/ai-motion-library, cut from the author's own GIFs.
//
// The repository (MIT) shows its 24 effects in four animated GIFs (versoes/documental/assets/escuro/
// biblioteca-1..4-*.gif), each a 2x3 grid with one effect per cell, numbered 01-24 in the README's order.
// Each effect's preview is its own cell, cut out, scaled 2x and padded to 16:9 with the cell's colour.
// The 10 scene recipes and the Ken Burns tip have no demo, so they keep the generated cover.
//
// Local only (needs ffmpeg with libx264 and cwebp):
//   node tools/prompt-previews/ai-motion-library-gifs.mjs [--force]
// Output: prompt-library/media/ai-motion-library/<id>.mp4 and <id>.webp, listed in prompt-library/previews.json.
import { readFileSync, writeFileSync, existsSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const force = process.argv.includes("--force");
const lib = JSON.parse(readFileSync(join(ROOT, "prompt-library", "ai-motion-library.json"), "utf8"));
const commit = lib.source.snapshot.commit;
const OUT = join(ROOT, "prompt-library", "media", "ai-motion-library");
const META = join(ROOT, "prompt-library", "previews.json");
mkdirSync(OUT, { recursive: true });
const meta = existsSync(META) ? JSON.parse(readFileSync(META, "utf8")) : {};
const run = (cmd, a) => execFileSync(cmd, a, { stdio: ["ignore", "pipe", "pipe"] }).toString();

const GIFS = ["1-entradas", "2-ritmo", "3-texto-e-numeros", "4-formas-e-transicoes"];
// Cell interiors in the 540x675 GIFs (1 px border at x 22/274, y 119/294/470; cells 244x167 with the border).
const COLS = [23, 275], ROWS = [120, 295, 471], CW = 242, CH = 164, BG = "0x121817";

const tmp = mkdtempSync(join(tmpdir(), "aml-"));
try {
  const gifs = {};
  for (const g of GIFS) {
    const f = join(tmp, `${g}.gif`);
    const r = await fetch(`https://raw.githubusercontent.com/apenasdouglas/ai-motion-library/${commit}/versoes/documental/assets/escuro/biblioteca-${g}.gif`, { signal: AbortSignal.timeout(120000) });
    if (!r.ok) throw new Error(`${r.status} ${g}`);
    writeFileSync(f, Buffer.from(await r.arrayBuffer()));
    const [w, h] = run("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", f]).trim().split(",").map(Number);
    if (w !== 540 || h !== 675) throw new Error(`${g}: ${w}x${h}, the cell grid assumes 540x675`);
    gifs[g] = f;
  }
  for (const it of lib.items) {
    const m = it.id.match(/^aml-(\d{2})-/);
    if (!m || (meta[it.id] && !force)) continue;
    const n = Number(m[1]) - 1, g = GIFS[Math.floor(n / 6)], c = n % 6;
    const x = COLS[c % 2], y = ROWS[Math.floor(c / 2)];
    const mp4 = join(OUT, `${it.id}.mp4`), webp = join(OUT, `${it.id}.webp`), png = join(tmp, "p.png");
    const vf = `crop=${CW}:${CH}:${x}:${y},scale=${CW * 2}:${CH * 2}:flags=lanczos,pad=584:328:(ow-iw)/2:(oh-ih)/2:${BG},fps=30`;
    run("ffmpeg", ["-v", "error", "-y", "-i", gifs[g], "-vf", vf, "-c:v", "libx264", "-preset", "slow", "-crf", "24", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an", mp4]);
    run("ffmpeg", ["-v", "error", "-y", "-ss", "4", "-i", mp4, "-frames:v", "1", png]);
    run("cwebp", ["-quiet", "-q", "80", png, "-o", webp]);
    meta[it.id] = {
      video: `media/ai-motion-library/${it.id}.mp4`, poster: `media/ai-motion-library/${it.id}.webp`, width: 584, height: 328, duration_s: 6, loop: true,
      how: "author-gif", from: `cell ${c + 1} of versoes/documental/assets/escuro/biblioteca-${g}.gif at ${commit}`,
      credit: "Demo by Douglas Januário (MIT), cut from the author's GIF",
    };
    console.log(`${it.id}: ${g} cell ${c + 1}`);
  }
} finally { rmSync(tmp, { recursive: true, force: true }); }
const sorted = Object.fromEntries(Object.keys(meta).sort().map((k) => [k, meta[k]]));
writeFileSync(META, JSON.stringify(sorted, null, 1) + "\n");
console.log(`previews.json: ${Object.keys(sorted).length} items`);
