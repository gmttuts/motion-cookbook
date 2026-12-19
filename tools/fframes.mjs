// fframes entries: demo/ is a Rust crate (Cargo.toml pinning fframes, Cargo.lock, src/, media/ with the
// fonts). Every fframes entry builds into one shared target directory, engines/fframes/target, so the
// engine (Skia, FFmpeg, fframes) compiles once for all of them; each crate is its own package with its
// own binary there. The build runs that binary: `inspect` as the check, `render` for the videos.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, dirname, resolve, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const TARGET = process.env.FFRAMES_TARGET_DIR || join(ROOT, "engines", "fframes", "target");
/** Files and folders of a crate that are build output, never part of the entry. */
const SKIP = new Set(["target", "frames", "out.mp4", "strip.png", "onion.png", "test_render"]);

/** Files of the crate, relative to demo/, without build output or dotfiles. */
export function crateFiles(demoDir) {
  const out = [];
  const walk = (d) => {
    for (const f of readdirSync(d).sort()) {
      if (f.startsWith(".") || SKIP.has(f)) continue;
      const p = join(d, f);
      if (statSync(p).isDirectory()) walk(p);
      else out.push(relative(demoDir, p).split("\\").join("/"));
    }
  };
  if (existsSync(demoDir)) walk(demoDir);
  return out;
}

/**
 * What validate needs from the crate, read without Cargo: the package and binary name, every
 * version requirement of an fframes crate, and the command-line flags of the video (clap fields of
 * the args struct in src/main.rs: `#[arg(long, default_value = "vi", ...)] lang: String`).
 */
export function readCrate(demoDir) {
  const tomlPath = join(demoDir, "Cargo.toml");
  if (!existsSync(tomlPath)) return { error: "demo/Cargo.toml is missing" };
  const toml = readFileSync(tomlPath, "utf8");
  const pkg = toml.split(/^\[(?!package\])/m)[0];
  const name = toml.match(/^\[package\][\s\S]*?^name\s*=\s*"([^"]+)"/m)?.[1];
  const bin = toml.match(/^\[\[bin\]\][\s\S]*?^name\s*=\s*"([^"]+)"/m)?.[1] ?? name;
  // fframes, fframes_skia_renderer, fframes_native_player, fframes-dylib: `= { version = "=1.5.0", ... }` or `= "=1.5.0"`
  const pins = [...toml.matchAll(/^(fframes[\w-]*)\s*=\s*(?:\{[^}\n]*?version\s*=\s*"([^"]*)"[^}\n]*\}|"([^"]*)"|\{([^}\n]*)\})/gm)]
    .map((m) => ({ crate: m[1], version: m[2] ?? m[3] ?? null, raw: m[0] }));
  const mainPath = join(demoDir, "src", "main.rs");
  const main = existsSync(mainPath) ? readFileSync(mainPath, "utf8") : "";
  const args = [];
  const struct = main.match(/#\[derive\([^)]*clap::Args[^)]*\)\]\s*(?:pub\s+)?struct\s+\w+\s*\{([\s\S]*?)\n\}/)?.[1] ?? "";
  for (const m of struct.matchAll(/((?:\s*(?:\/\/\/[^\n]*|#\[[^\n]*\]))+)\s*(?:pub\s+)?(\w+)\s*:\s*([\w<>]+)\s*,/g)) {
    const attrs = m[1];
    const arg = attrs.match(/#\[arg\(([^\n]*)\)\]/)?.[1] ?? "";
    const def = arg.match(/default_value\s*=\s*"((?:[^"\\]|\\.)*)"/)?.[1];
    const options = arg.match(/value_parser\s*=\s*\[([^\]]*)\]/)?.[1];
    args.push({
      id: m[2],
      type: m[3],
      default: def === undefined ? undefined : JSON.parse(`"${def}"`),
      options: options ? [...options.matchAll(/"([^"]*)"/g)].map((o) => o[1]) : null,
      long: /\blong\b/.test(arg),
      global: /\bglobal\s*=\s*true\b/.test(arg),
    });
  }
  return { toml, pkg, name, bin, pins, main, args, lock: existsSync(join(demoDir, "Cargo.lock")) };
}

/** The Rust sources of the crate (src/**.rs, build.rs). */
export function rustSources(demoDir) {
  return crateFiles(demoDir).filter((f) => f.endsWith(".rs")).map((f) => ({ file: f, source: readFileSync(join(demoDir, f), "utf8") }));
}

// ---------- fonts ----------
/** Letters a Vietnamese font must have: ă â đ ê ô ơ ư (both cases) and every precomposed letter U+1EA0–1EF9. */
export const VIETNAMESE = [0x102, 0x103, 0xc2, 0xe2, 0x110, 0x111, 0xca, 0xea, 0xd4, 0xf4, 0x1a0, 0x1a1, 0x1af, 0x1b0, ...Array.from({ length: 0x1ef9 - 0x1ea0 + 1 }, (_, i) => 0x1ea0 + i)];

/** Code points a TrueType/OpenType file maps (cmap formats 4 and 12), or null if it cannot be read. */
export function fontCodePoints(file) {
  const f = readFileSync(file);
  const tag = f.toString("latin1", 0, 4);
  if (!["\0\x01\0\0", "OTTO", "true"].includes(tag)) return null;
  const tables = {};
  for (let i = 0, n = f.readUInt16BE(4); i < n; i++) { const o = 12 + i * 16; tables[f.toString("latin1", o, o + 4)] = f.readUInt32BE(o + 8); }
  const cmap = tables.cmap;
  if (cmap === undefined) return null;
  const cps = new Set();
  for (let i = 0, n = f.readUInt16BE(cmap + 2); i < n; i++) {
    const platform = f.readUInt16BE(cmap + 4 + i * 8), encoding = f.readUInt16BE(cmap + 6 + i * 8);
    if (!(platform === 0 || (platform === 3 && (encoding === 1 || encoding === 10)))) continue;
    const st = cmap + f.readUInt32BE(cmap + 8 + i * 8);
    const format = f.readUInt16BE(st);
    if (format === 4) {
      const segs = f.readUInt16BE(st + 6) / 2;
      const ends = st + 14, starts = ends + segs * 2 + 2, deltas = starts + segs * 2, ranges = deltas + segs * 2;
      for (let s = 0; s < segs; s++) {
        const end = f.readUInt16BE(ends + s * 2), start = f.readUInt16BE(starts + s * 2);
        const delta = f.readInt16BE(deltas + s * 2), rangeOffset = f.readUInt16BE(ranges + s * 2);
        for (let c = start; c <= end && c !== 0xffff; c++) {
          let g;
          if (rangeOffset === 0) g = (c + delta) & 0xffff;
          else { const at = ranges + s * 2 + rangeOffset + (c - start) * 2; g = f.readUInt16BE(at); if (g) g = (g + delta) & 0xffff; }
          if (g) cps.add(c);
        }
      }
    } else if (format === 12) {
      for (let g = 0, n = f.readUInt32BE(st + 12); g < n; g++) {
        const o = st + 16 + g * 12;
        const start = f.readUInt32BE(o), end = f.readUInt32BE(o + 4), glyph = f.readUInt32BE(o + 8);
        for (let c = start; c <= end; c++) if (glyph + (c - start)) cps.add(c);
      }
    }
  }
  return cps;
}

/** Vietnamese letters a font file does not map, as "U+1EA0" strings ([] when it covers them all). */
export function missingVietnamese(file) {
  const cps = fontCodePoints(file);
  if (!cps) return null;
  return VIETNAMESE.filter((c) => !cps.has(c)).map((c) => `U+${c.toString(16).toUpperCase().padStart(4, "0")}`);
}

// ---------- build ----------
function run(cmd, argv, opts = {}) {
  const t0 = performance.now();
  const r = spawnSync(cmd, argv, { encoding: "utf8", maxBuffer: 64 << 20, ...opts, env: { ...process.env, NO_COLOR: "1", CARGO_TARGET_DIR: TARGET, ...(opts.env ?? {}) } });
  return { ...r, seconds: +((performance.now() - t0) / 1000).toFixed(2) };
}

/** `cargo build --release --locked` into the shared target directory. Returns the binary's path. */
export function build(demoDir) {
  const c = readCrate(demoDir);
  if (c.error) return { ok: false, error: c.error };
  const r = run("cargo", ["build", "--release", "--locked", "--manifest-path", join(demoDir, "Cargo.toml")]);
  const bin = join(TARGET, "release", c.bin);
  if (r.status !== 0 || !existsSync(bin)) return { ok: false, error: (r.stderr || r.stdout || "").slice(-1500), seconds: r.seconds };
  return { ok: true, bin, seconds: r.seconds };
}

/** Command-line flags for variable values: `--lang en --accent #3fb8ff`. */
export function flags(values) {
  return Object.entries(values).flatMap(([k, v]) => [`--${k.replace(/_/g, "-")}`, String(v)]);
}

/** Findings of `inspect` that mean Vietnamese (or any) text is drawn in the wrong font or not at all. */
const FONT_PROBLEM = /Fallback from|No match for|font-family|glyph/i;
function findingCode(f) {
  const m = f.message ?? "";
  if (/^Fallback from/i.test(m)) return "font-fallback";
  if (/No match for|font-family/i.test(m)) return "missing-font";
  if (/glyph/i.test(m)) return "missing-glyph";
  if (/cut off by the canvas edge/.test(m)) return "text-clipped";
  if (/outside the canvas/.test(m)) return "text-off-canvas";
  if (/frame is empty/.test(m)) return "empty-frame";
  if (/panicked/.test(m)) return "panic";
  if (/is not in the media provider/.test(m)) return "missing-media";
  return "renderer-warning";
}

/**
 * `<bin> inspect --all-frames --json` for one set of values: missing fonts and glyphs, font
 * fallbacks, text pushed off the canvas, panics, in every frame, without rendering pixels.
 * A font fallback is how a missing Vietnamese glyph shows up, so it fails like an error does.
 */
export function inspect(bin, values) {
  const r = run(bin, ["inspect", "--all-frames", "--json", "--fail-on", "never", ...flags(values)]);
  let json = null;
  try { json = JSON.parse(r.stdout); } catch { return { ok: false, seconds: r.seconds, error: `inspect did not return JSON: ${(r.stderr || r.stdout || "").slice(-600)}`, errors: [], warnings: [] }; }
  const findings = (json.findings ?? []).map((f) => ({ severity: f.severity, code: findingCode(f), message: String(f.message ?? "").slice(0, 300), first_seconds: f.first_seconds, frames: f.frames }));
  const errors = findings.filter((f) => f.severity === "error" || FONT_PROBLEM.test(f.message));
  const warnings = findings.filter((f) => f.severity === "warning" && !errors.includes(f));
  return { ok: r.status === 0 && errors.length === 0, checked_frames: json.checked_frames, errors, warnings, seconds: r.seconds, stderr: (r.stderr || "").trim().slice(-600) };
}

/** `<bin> render -o out` with the given values (H.264, as main.rs sets the encoder). */
export function renderVideo(bin, values, out) {
  const r = run(bin, ["render", "-o", out, ...flags(values)]);
  return r.status === 0 && existsSync(out) ? { ok: true, seconds: r.seconds } : { ok: false, error: (r.stderr || r.stdout || "").slice(-800), seconds: r.seconds };
}

/** README of the downloadable crate. */
export function readme(entry, crate, pageUrl) {
  const vars = entry.variables.map((v) => `    --${v.id} ${JSON.stringify(v.default)}${v.options ? `   (${v.options.join(" | ")})` : ""}   ${v.label.en}`).join("\n");
  return `# ${entry.title.en}

${entry.summary.en}

A Rust crate for fframes ${entry.engine_version} (https://github.com/dmtrKovalenko/fframes, MIT).

## Prerequisites

Rust (https://rustup.rs), then the system libraries FFmpeg links against:

    # macOS
    brew install pkg-config ffmpeg x264 x265 opus nasm ninja
    # Debian / Ubuntu
    sudo apt-get install -y yasm nasm ffmpeg libx264-dev libx265-dev libopus-dev libclang-dev clang ninja-build libvpx-dev libasound2-dev libfreetype-dev libfontconfig1-dev mesa-vulkan-drivers libvulkan1
    # Arch
    sudo pacman -S ninja yasm nasm ffmpeg x264 x265 opus clang

On macOS and Linux (arm64, x86_64) the first build downloads prebuilt Skia and FFmpeg libraries
and takes a few minutes; later builds take seconds. It renders with Skia on the GPU: Metal on
macOS, Vulkan on Linux (without a GPU, Mesa's lavapipe works).
Tested on Ubuntu 24.04: there, build with FFMPEG_FORCE_BUILD=1, because the prebuilt FFmpeg
expects another libx264 version ("undefined reference: x264_encoder_open_163"); the first build
then takes about 15 minutes. Windows needs a prebuilt FFmpeg and no H.264 feature: see the fframes README.

## Render and preview

    cargo run --release -- render --lang vi -o ${entry.id}-vi.mp4
    cargo run --release -- render --lang en -o ${entry.id}-en.mp4
    cargo run --release -- preview            # real-time window; right-click to leave a review comment
    cargo run --release -- frame ${entry.demo.poster_at}s          # one PNG into frames/
    cargo run --release -- inspect            # missing fonts and glyphs, font fallbacks, panics

## Variables (command-line flags)

${vars}

    cargo run --release -- render --lang en --product "Your name" --accent "#3fb8ff" -o title.mp4

Other text lives in the \`VI\` and \`EN\` copy tables in src/lib.rs: edit both languages there.
Fonts are the files in media/ (Be Vietnam Pro, OFL-1.1, see BeVietnamPro-OFL.txt).

Licence: this code is ${entry.license}; fframes is MIT.
Page: ${pageUrl}
`;
}
