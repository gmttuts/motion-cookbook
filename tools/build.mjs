#!/usr/bin/env node
// Build every entry (or the ids given): check -> render vi/en -> poster -> contact sheet -> baseline compare.
//   node tools/build.mjs [ids...] [--update-baseline] [--skip-render]
// Writes dist/<id>/ (videos, posters, contact sheets, report.json; not in git)
// and entries/<id>/verification.json (in git). Exit 1 if any entry is broken.
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { validateEntry, listEntries } from "./validate.mjs";
import { hostProject } from "./blockify.mjs";
import * as remotion from "./remotion.mjs";
import * as fframes from "./fframes.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const REVIEWS = existsSync(join(ROOT, "reviews.json")) ? JSON.parse(readFileSync(join(ROOT, "reviews.json"), "utf8")) : {};
const args = process.argv.slice(2);
const UPDATE_BASELINE = args.includes("--update-baseline");
const SKIP_RENDER = args.includes("--skip-render");
const NO_MOUNT = args.includes("--no-mount-probe");
const ids = args.filter((a) => !a.startsWith("--"));
const SSIM_MIN = 0.97; // same machine, same engine version: renders should be near-identical
const CONTACT_FRAMES = 8;

// Telemetry and update checks stay off until the project owner decides otherwise.
const ENV = { ...process.env, HYPERFRAMES_NO_TELEMETRY: "1", HYPERFRAMES_NO_UPDATE_CHECK: "1", HYPERFRAMES_NO_WARM_CHECK: "1" };

function run(cmd, argv, opts = {}) {
  const t0 = performance.now();
  const r = spawnSync(cmd, argv, { encoding: "utf8", env: ENV, maxBuffer: 64 << 20, ...opts });
  return { ...r, seconds: +((performance.now() - t0) / 1000).toFixed(2) };
}
const ffmpeg = (...a) => run("ffmpeg", ["-v", "error", "-y", ...a]);

function frameAt(video, t, out, width) {
  const r = ffmpeg("-ss", String(t), "-i", video, "-frames:v", "1", "-vf", `scale=${width}:-2`, "-q:v", "3", out);
  if (r.status !== 0 || !existsSync(out)) throw new Error(`frame ${t}s of ${video}: ${r.stderr}`);
}

function ssim(a, b) {
  const r = run("ffmpeg", ["-i", a, "-i", b, "-lavfi", "ssim", "-f", "null", "-"]);
  const m = (r.stderr || "").match(/All:([0-9.]+)/);
  return m ? Number(m[1]) : 0;
}

function checkFindings(report) {
  const out = [];
  for (const [section, v] of Object.entries(report ?? {}))
    for (const f of v?.findings ?? []) out.push({ section, severity: f.severity ?? f.level ?? "unknown", code: f.code ?? f.rule ?? f.id ?? "unknown", message: (f.message ?? "").slice(0, 300) });
  return out;
}

function buildEntry(id) {
  const dir = join(ROOT, "entries", id);
  const demo = join(dir, "demo");
  const dist = join(ROOT, "dist", id);
  mkdirSync(dist, { recursive: true });
  const entry = JSON.parse(readFileSync(join(dir, "entry.json"), "utf8"));
  const hf = ["--yes", `hyperframes@${entry.engine_version}`];
  const report = { id, engine: entry.engine, engine_version: entry.engine_version, checked_at: new Date().toISOString().slice(0, 10), problems: [] };
  const problem = (m) => { report.problems.push(m); console.log(`   ✗ ${m}`); };

  // 0. Manifest
  const v = validateEntry(id);
  report.validate = { ok: v.errors.length === 0, errors: v.errors };
  for (const e of v.errors) if (!e.startsWith("baseline/")) problem(`validate: ${e}`);
  if (!["hyperframes", "remotion", "fframes"].includes(entry.engine)) { problem(`engine ${entry.engine} has no builder yet`); return finish(); }
  const isRemotion = entry.engine === "remotion";
  const isFFrames = entry.engine === "fframes";
  const isHF = !isRemotion && !isFFrames;
  let ff = null; // fframes: the entry's binary in the shared target directory
  if (isFFrames) {
    // 1. cargo build --release --locked (engines/fframes/target, shared by every fframes entry), then
    //    `inspect` once per language: missing fonts or glyphs, font fallbacks (how a missing Vietnamese
    //    glyph shows up), text off the canvas and panics in every frame, without rendering pixels.
    const b = fframes.build(demo);
    if (!b.ok) { report.check = { ok: false, tool: "fframes inspect", errors: [{ code: "cargo-build", message: (b.error ?? "").slice(-300) }], warning_codes: [], unreviewed_warnings: [], seconds: 0 }; problem(`cargo build failed: ${(b.error ?? "").slice(-600)}`); return finish(); }
    ff = b;
    report.check = { ok: true, tool: "fframes inspect", errors: [], warning_codes: [], unreviewed_warnings: [], seconds: 0, compile_seconds: b.seconds, by_lang: {} };
    for (const lang of entry.languages) {
      const c = fframes.inspect(ff.bin, { lang });
      const codes = [...new Set(c.warnings.map((w) => w.code))].sort();
      report.check.by_lang[lang] = { ok: c.ok, errors: c.errors.length, warning_codes: codes, checked_frames: c.checked_frames ?? null, seconds: c.seconds };
      report.check.ok &&= c.ok;
      report.check.errors.push(...c.errors.map((e) => ({ ...e, lang })));
      report.check.warning_codes = [...new Set([...report.check.warning_codes, ...codes])].sort();
      report.check.seconds = +(report.check.seconds + c.seconds).toFixed(2);
      if (!c.ok) problem(`inspect ${lang} failed: ${c.error ?? c.errors.map((e) => `${e.code}: ${e.message}`).join(" | ")}`);
    }
    report.check.unreviewed_warnings = report.check.warning_codes.filter((c) => !new Set((entry.accepted_warnings ?? []).map((w) => w.code)).has(c));
    console.log(`   cargo build in ${b.seconds}s, inspect ${report.check.ok ? "ok" : "FAILED"} (${Object.keys(report.check.by_lang).join("+")}) in ${report.check.seconds}s, warnings: ${report.check.warning_codes.join(", ") || "none"}`);
  }
  let rm = null; // Remotion: harness dir and bundle
  if (isRemotion) {
    if (entry.engine_version !== remotion.REMOTION_VERSION) problem(`engine_version ${entry.engine_version} differs from the harness (engines/remotion: ${remotion.REMOTION_VERSION})`);
    try { rm = remotion.prepare(entry, demo); } catch (e) { problem(`remotion: ${e.message}`); return finish(); }
    // 1. Strict TypeScript, as the Element compiles in the user's project, then one bundle for every render.
    const tc = remotion.typecheck(rm.work);
    report.check = { ok: tc.ok, tool: "tsc --strict", errors: tc.errors, warning_codes: [], unreviewed_warnings: [], seconds: tc.seconds };
    if (!tc.ok) problem(`tsc: ${tc.errors.slice(0, 5).join(" | ")}`);
    const b = remotion.bundle(rm.work);
    if (!b.ok) { problem(`remotion bundle failed: ${b.error}`); return finish(); }
    rm.bundle = b.dir;
    console.log(`   tsc ${tc.ok ? "ok" : "FAILED"} in ${tc.seconds}s, bundle in ${b.seconds}s`);
  }

  // 1. Structural check (lint, runtime, layout incl. text overflow, contrast), once per language.
  //    check has no --variables flag and lints the defaults, so other languages run on a copy whose
  //    lang default is switched. English copy is often longer and overflows where Vietnamese fits.
  const accepted = new Set((entry.accepted_warnings ?? []).map((w) => w.code));
  if (isHF) report.check = { ok: true, errors: [], warning_codes: [], unreviewed_warnings: [], seconds: 0, by_lang: {} };
  if (isHF) for (const lang of entry.languages) {
    const cwd = lang === "vi" ? demo : withDefaultLang(demo, join(dist, `.check-${lang}`), lang);
    const c = run("npx", [...hf, "check", "--json"], { cwd });
    if (cwd !== demo) rmSync(cwd, { recursive: true, force: true });
    let check = null;
    try { check = JSON.parse(c.stdout); } catch { problem(`check ${lang} did not return JSON: ${(c.stderr || "").slice(-400)}`); report.check.ok = false; continue; }
    const findings = checkFindings(check);
    const errors = findings.filter((f) => f.severity === "error").map((f) => ({ ...f, lang }));
    const warnings = [...new Set(findings.filter((f) => f.severity === "warning").map((f) => f.code))].sort();
    report.check.by_lang[lang] = { ok: check.ok === true, errors: errors.length, warning_codes: warnings, seconds: c.seconds };
    report.check.ok &&= check.ok === true;
    report.check.errors.push(...errors);
    report.check.warning_codes = [...new Set([...report.check.warning_codes, ...warnings])].sort();
    report.check.seconds = +(report.check.seconds + c.seconds).toFixed(2);
    if (check.ok !== true) problem(`check ${lang} failed: ${errors.map((e) => `${e.code}: ${e.message}`).join(" | ") || "see hyperframes check"}`);
  }
  if (isHF) report.check.unreviewed_warnings = report.check.warning_codes.filter((c) => !accepted.has(c));
  if (isHF) console.log(`   check ${report.check.ok ? "ok" : "FAILED"} (${Object.keys(report.check.by_lang).join("+")}) in ${report.check.seconds}s, warnings: ${report.check.warning_codes.join(", ") || "none"}${report.check.unreviewed_warnings.length ? `  (unreviewed: ${report.check.unreviewed_warnings.join(", ")})` : ""}`);

  // 2. Render each language with the same composition, only the lang variable changes
  report.render = {};
  for (const lang of entry.languages) {
    const out = join(dist, `${id}-${lang}.mp4`);
    if (!SKIP_RENDER || !existsSync(out)) {
      rmSync(out, { force: true });
      const r = isRemotion
        ? remotion.renderVideo(rm.bundle, { lang }, out)
        : isFFrames
          ? fframes.renderVideo(ff.bin, { lang }, out)
          : run("npx", [...hf, "render", "--quiet", "--strict-variables", "--variables", JSON.stringify({ lang }), "-o", out], { cwd: demo });
      if ((isRemotion || isFFrames ? !r.ok : r.status !== 0) || !existsSync(out)) { problem(`render ${lang} failed: ${(r.error || r.stderr || r.stdout || "").slice(-600)}`); report.render[lang] = { ok: false }; continue; }
      report.render[lang] = { ok: true, seconds: r.seconds };
    } else report.render[lang] = { ok: true, seconds: null, reused: true };
    const probe = run("ffprobe", ["-v", "error", "-show_entries", "format=duration:stream=width,height,codec_type", "-of", "json", out]);
    const p = JSON.parse(probe.stdout);
    const vstream = p.streams.find((s) => s.codec_type === "video");
    Object.assign(report.render[lang], { file: `${id}-${lang}.mp4`, bytes: statSync(out).size, duration_s: +Number(p.format.duration).toFixed(2), width: vstream?.width, height: vstream?.height });
    if (Math.abs(report.render[lang].duration_s - entry.format.duration_s) > 0.1) problem(`${lang} video is ${report.render[lang].duration_s}s, expected ${entry.format.duration_s}s`);
    if (vstream?.width !== entry.format.width || vstream?.height !== entry.format.height) problem(`${lang} video is ${vstream?.width}x${vstream?.height}`);

    // 3. Poster and contact sheet
    frameAt(out, entry.demo.poster_at, join(dist, `poster-${lang}.jpg`), 1280);
    const tmp = join(dist, `.sheet-${lang}`);
    rmSync(tmp, { recursive: true, force: true });
    mkdirSync(tmp);
    for (let i = 0; i < CONTACT_FRAMES; i++) {
      const t = +(((i + 0.5) * entry.format.duration_s) / CONTACT_FRAMES).toFixed(2);
      frameAt(out, t, join(tmp, `${String(i).padStart(2, "0")}.jpg`), 480);
    }
    ffmpeg("-i", join(tmp, "%02d.jpg"), "-vf", "tile=4x2:padding=6:color=0x222222", "-frames:v", "1", "-q:v", "3", join(dist, `contact-${lang}.jpg`));
    rmSync(tmp, { recursive: true, force: true });

    // 4. Baseline: small JPEG frames in git, compared on every build
    const base = join(dir, "baseline");
    mkdirSync(base, { recursive: true });
    report.baseline ??= { threshold: SSIM_MIN, frames: [] };
    for (const t of entry.demo.baseline_at) {
      const name = `${lang}-${t}s.jpg`;
      const fresh = join(dist, `.fresh-${name}`);
      frameAt(out, t, fresh, 640);
      if (UPDATE_BASELINE || !existsSync(join(base, name))) {
        writeFileSync(join(base, name), readFileSync(fresh));
        report.baseline.frames.push({ frame: name, ssim: null, created: true });
      } else {
        const s = ssim(fresh, join(base, name));
        report.baseline.frames.push({ frame: name, ssim: s });
        if (s < SSIM_MIN) problem(`baseline ${name}: SSIM ${s.toFixed(4)} < ${SSIM_MIN}`);
      }
      rmSync(fresh, { force: true });
    }
  }
  // 5. Clip probe: hyperframes check measures boxes, not glyphs, so a clip-path or overflow mask that
  //    cuts accents or descenders inside its own box passes. Re-render the held poster frame with every
  //    clip turned off; on a held frame nothing should change, so any difference is a clipped glyph.
  //    fframes: not applicable. The picture is an SVG tree drawn by Skia, with no CSS overflow, clip-path
  //    or mask to switch off from outside, so the probe is recorded as not run (never as a pass).
  if (isFFrames) report.clip_probe = notApplicable("fframes draws an SVG tree with Skia; there are no CSS clips to switch off from outside the crate. Check the mask padding (0.32em above, 0.18em below) in the contact sheet and at the first frame of each reveal.");
  else if (entry.languages.includes("vi") && report.render?.vi?.ok) report.clip_probe = isRemotion ? remotionClipProbe(entry, dist, rm) : clipProbe(entry, demo, dist, hf);
  if (report.clip_probe && report.clip_probe.applicable !== false && !report.clip_probe.ok) problem(`clip probe: ${report.clip_probe.strong_pixels} pixels change at ${entry.demo.poster_at}s with clips off (see dist/${id}/clip-probe-vi.png)`);

  // 6. Mount probe: the block from the registry must look the same mounted in someone else's project.
  //    Remotion: the Element source from the payload, inserted in a <Sequence> on a grey host composition.
  //    fframes: not applicable. An fframes entry ships as a standalone crate, not a block mounted in a host project.
  if (isFFrames) report.mount_probe = notApplicable("an fframes entry ships as a standalone Rust crate, not as a block or component mounted in someone else's project.");
  else if (!NO_MOUNT) report.mount_probe = isRemotion ? remotionMountProbe(entry, dist, rm) : mountProbe(entry, demo, dist, hf);
  if (report.mount_probe && report.mount_probe.applicable !== false && !report.mount_probe.ok) problem(`mount probe: ${report.mount_probe.strong_pixels ?? report.mount_probe.error} pixels differ between standalone and mounted ${isRemotion ? "Element" : "block"} (see dist/${id}/mount-probe.png)`);

  const scored = (report.baseline?.frames ?? []).filter((f) => f.ssim !== null);
  if (report.baseline) report.baseline.min_ssim = scored.length ? Math.min(...scored.map((f) => f.ssim)) : null;
  return finish();

  function finish() {
    report.status = report.problems.length ? "broken" : "ok";
    writeFileSync(join(dist, "report.json"), JSON.stringify(report, null, 2) + "\n");
    // verification.json: the part of the report that belongs with the entry in git
    const verification = {
      engine: report.engine,
      engine_version: report.engine_version,
      checked_at: report.checked_at,
      status: report.status,
      check: report.check ? { ok: report.check.ok, warning_codes: report.check.warning_codes, unreviewed_warnings: report.check.unreviewed_warnings } : null,
      render: Object.fromEntries(Object.entries(report.render ?? {}).map(([l, r]) => [l, { ok: r.ok, seconds: r.seconds ?? null }])),
      baseline_min_ssim: report.baseline?.min_ssim ?? null,
      clip_probe_strong_pixels: report.clip_probe?.strong_pixels ?? null,
      mount_probe_strong_pixels: report.mount_probe?.strong_pixels ?? null,
      check_tool: report.check?.tool ?? "hyperframes check",
      // Probes that do not apply to the engine (fframes): name and reason, so nothing reads null as a pass.
      ...(report.clip_probe?.applicable === false || report.mount_probe?.applicable === false
        ? { probes_not_applicable: Object.fromEntries([["clip_probe", report.clip_probe], ["mount_probe", report.mount_probe]].filter(([, p]) => p?.applicable === false).map(([k, p]) => [k, p.reason])) }
        : {}),
      vietnamese: report.check?.ok && report.clip_probe?.ok ? "auto-pass" : report.check?.ok && report.clip_probe?.applicable === false ? "auto-pass-fonts-only" : "fail",
      human_review: Boolean(REVIEWS[id]), // reviews.json: entries whose copy a person has reviewed
      problems: report.problems,
    };
    writeFileSync(join(dir, "verification.json"), JSON.stringify(verification, null, 2) + "\n");
    return report;
  }
}

/** A probe that does not apply to an engine: recorded with its reason, never counted as a pass. */
const notApplicable = (reason) => ({ applicable: false, ok: null, strong_pixels: null, reason });

/** Copy a demo and change variable defaults, for tools that only read defaults (check, snapshot). */
function withDefaults(demo, dir, values) {
  rmSync(dir, { recursive: true, force: true });
  cpSync(demo, dir, { recursive: true, filter: (p) => !/[/\\](\.hyperframes|renders|node_modules)$/.test(p) });
  const file = join(dir, "index.html");
  const html = readFileSync(file, "utf8");
  const m = html.match(/data-composition-variables\s*=\s*'([^']*)'/);
  if (!m) throw new Error("no data-composition-variables to switch");
  const vars = JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&#39;/g, "'"));
  for (const v of vars) if (v.id in values) v.default = values[v.id];
  writeFileSync(file, html.replace(m[0], `data-composition-variables='${JSON.stringify(vars).replace(/'/g, "&#39;")}'`));
  return dir;
}
const withDefaultLang = (demo, dir, lang) => withDefaults(demo, dir, { lang });

/** Lossless PNG of one moment of a project, using its variable defaults. */
function snapshot(hf, cwd, t, out) {
  const r = run("npx", [...hf, "snapshot", "--at", String(t), "--no-end", "--keep", "-o", out, "--json"], { cwd });
  const file = join(out, `at-${t}s.png`);
  return r.status === 0 && existsSync(file) ? file : null;
}

/** Pixels whose difference exceeds `threshold` (of 255): hard edges count, dithering and AA noise do not. */
function strongPixels(a, b, threshold = 48) {
  const diff = run("ffmpeg", ["-v", "error", "-i", a, "-i", b, "-filter_complex", "[0]format=gbrp[x];[1]format=gbrp[y];[x][y]blend=all_mode=difference,format=gray", "-f", "rawvideo", "-"], { encoding: "buffer" });
  if (diff.status !== 0) return Infinity;
  let n = 0;
  for (const v of diff.stdout) if (v > threshold) n++;
  return n;
}

function evidenceSheet(a, b, out) {
  ffmpeg("-i", a, "-i", b, "-filter_complex", "[0]format=gbrp,split[x][x2];[1]format=gbrp,split[y][y2];[x2][y2]blend=all_mode=difference,curves=all='0/0 0.02/1 1/1'[d];[x]scale=960:-2[p];[y]scale=960:-2[q];[d]scale=960:-2[r];[p][q][r]hstack=3", "-frames:v", "1", out);
}

/**
 * Mount probe: the registry ships each demo as a block that users mount in their own project.
 * Render the poster frame standalone and mounted, with the same non-default values (lang "en",
 * every colour variable changed); any difference means the block leaks into or reads from the host
 * page (document-level CSS variables, global ids, html/body styles).
 */
function mountProbe(entry, demo, dist, hf) {
  const MAX_STRONG_PIXELS = Math.ceil(entry.format.width * entry.format.height * 0.0005); // 0.05% of the frame
  const t = entry.demo.poster_at;
  const values = { lang: "en" };
  for (const v of entry.variables) if (v.type === "color") values[v.id] = "#3fb8ff";
  const tmp = join(dist, ".mount-probe");
  rmSync(tmp, { recursive: true, force: true });
  let a = null, b = null, error = null;
  try {
    a = snapshot(hf, withDefaults(demo, join(tmp, "standalone"), values), t, join(tmp, "a"));
    hostProject(entry, demo, join(tmp, "host"), values);
    b = snapshot(hf, join(tmp, "host"), t, join(tmp, "b"));
  } catch (e) { error = e.message; }
  if (!a || !b) { rmSync(tmp, { recursive: true, force: true }); return { ok: false, strong_pixels: null, error: error ?? "snapshot failed" }; }
  // Same renderer, same values: a mounted block should match almost exactly, so the threshold is low
  // enough to see a soft glow or background in the wrong colour, not just hard edges.
  const strong = strongPixels(a, b, 10);
  if (process.env.MOUNT_PROBE_DEBUG) console.log("   mount probe", [4, 10, 24, 48].map((t) => `${t}:${strongPixels(a, b, t)}`).join(" "));
  const ok = strong <= MAX_STRONG_PIXELS;
  // Kept on pass too: it is the reviewer's view of the block mounted with changed variables.
  evidenceSheet(a, b, join(dist, "mount-probe.png"));
  rmSync(tmp, { recursive: true, force: true });
  return { ok, strong_pixels: strong, max_strong_pixels: MAX_STRONG_PIXELS, values, at: t };
}

function clipProbe(entry, demo, dist, hf) {
  // Snapshots are lossless PNGs of the default variables (lang "vi" is the required default),
  // so an unclipped frame matches its probe exactly; video re-encodes would add noise.
  const MAX_STRONG_PIXELS = 40;
  const t = entry.demo.poster_at;
  const tmp = join(dist, ".clip-probe");
  rmSync(tmp, { recursive: true, force: true });
  // Both copies drop shadows and filters (a clipped shadow halo is not a clipped glyph); only "b" drops clips.
  const NO_FX = "text-shadow:none!important;box-shadow:none!important;filter:none!important";
  const variant = (name, css) => {
    const dir = join(tmp, name);
    cpSync(demo, dir, { recursive: true, filter: (p) => !/[/\\](\.hyperframes|renders|node_modules)$/.test(p) });
    const html = readFileSync(join(dir, "index.html"), "utf8");
    writeFileSync(join(dir, "index.html"), html.replace("</head>", `<style id="clip-probe">*,*::before,*::after{${css}}</style></head>`));
    return snapshot(hf, dir, t, join(tmp, `${name}-snap`));
  };
  const a = variant("a", NO_FX);
  const b = variant("b", `${NO_FX};overflow:visible!important;clip-path:none!important;mask:none!important;-webkit-mask:none!important`);
  if (!a || !b) { rmSync(tmp, { recursive: true, force: true }); return { ok: false, strong_pixels: null, error: "snapshot failed" }; }
  const strong = strongPixels(a, b);
  const ok = strong <= MAX_STRONG_PIXELS;
  if (!ok) evidenceSheet(a, b, join(dist, "clip-probe-vi.png"));
  else rmSync(join(dist, "clip-probe-vi.png"), { force: true });
  rmSync(tmp, { recursive: true, force: true });
  return { ok, strong_pixels: strong, max_strong_pixels: MAX_STRONG_PIXELS, at: t };
}

/** Remotion values for the probes: same as mountProbe (lang "en", every colour variable changed). */
function probeValues(entry) {
  const values = Object.fromEntries(entry.variables.map((v) => [v.id, v.default]));
  values.lang = "en";
  for (const v of entry.variables) if (v.type === "color") values[v.id] = "#3fb8ff";
  return values;
}

function remotionClipProbe(entry, dist, rm) {
  const MAX_STRONG_PIXELS = 40;
  const t = entry.demo.poster_at;
  const frame = Math.round(t * entry.format.fps);
  const tmp = join(dist, ".clip-probe");
  rmSync(tmp, { recursive: true, force: true });
  mkdirSync(tmp, { recursive: true });
  const defaults = Object.fromEntries(entry.variables.map((v) => [v.id, v.default]));
  const a = remotion.still(rm.bundle, "probe-a", frame, defaults, join(tmp, "a.png"));
  const b = remotion.still(rm.bundle, "probe-b", frame, defaults, join(tmp, "b.png"));
  if (!a || !b) { rmSync(tmp, { recursive: true, force: true }); return { ok: false, strong_pixels: null, error: "still failed" }; }
  const strong = strongPixels(a, b);
  const ok = strong <= MAX_STRONG_PIXELS;
  if (!ok) evidenceSheet(a, b, join(dist, "clip-probe-vi.png"));
  else rmSync(join(dist, "clip-probe-vi.png"), { force: true });
  rmSync(tmp, { recursive: true, force: true });
  return { ok, strong_pixels: strong, max_strong_pixels: MAX_STRONG_PIXELS, at: t };
}

function remotionMountProbe(entry, dist, rm) {
  const MAX_STRONG_PIXELS = Math.ceil(entry.format.width * entry.format.height * 0.0005);
  const t = entry.demo.poster_at;
  const frame = Math.round(t * entry.format.fps);
  const values = probeValues(entry);
  const tmp = join(dist, ".mount-probe");
  rmSync(tmp, { recursive: true, force: true });
  mkdirSync(tmp, { recursive: true });
  const a = remotion.still(rm.bundle, "main", frame, values, join(tmp, "a.png"));
  const b = remotion.still(rm.bundle, "element", frame, values, join(tmp, "b.png"));
  if (!a || !b) { rmSync(tmp, { recursive: true, force: true }); return { ok: false, strong_pixels: null, error: "still failed" }; }
  const strong = strongPixels(a, b, 10);
  evidenceSheet(a, b, join(dist, "mount-probe.png"));
  rmSync(tmp, { recursive: true, force: true });
  return { ok: strong <= MAX_STRONG_PIXELS, strong_pixels: strong, max_strong_pixels: MAX_STRONG_PIXELS, values, at: t };
}

const list = ids.length ? ids : listEntries();
let broken = 0;
const t0 = performance.now();
for (const id of list) {
  console.log(`▸ ${id}`);
  const r = buildEntry(id);
  const rs = Object.entries(r.render ?? {}).map(([l, x]) => `${l} ${x.seconds ?? "-"}s`).join(", ");
  console.log(`   ${r.status === "ok" ? "ok" : "BROKEN"}  render: ${rs || "-"}  baseline min SSIM: ${r.baseline?.min_ssim ?? "new"}`);
  if (r.status !== "ok") broken++;
}
console.log(`\n${list.length - broken}/${list.length} entries ok in ${((performance.now() - t0) / 1000).toFixed(1)}s`);
process.exit(broken ? 1 : 0);
