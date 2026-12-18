#!/usr/bin/env node
// Validate every entry (or the ids given): JSON Schema plus the checks a schema cannot express.
// Exit code 1 when any entry has an error. No network, no rendering.
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { readComponent, elementDependencies, publicFiles } from "./remotion.mjs";
import * as fframes from "./fframes.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const ENTRIES = join(ROOT, "entries");
const ALLOWED_REMOTE = [/^https:\/\/cdn\.jsdelivr\.net\/npm\/gsap@3\.\d+\.\d+\/dist\/[\w.-]+\.js$/];

const ajv = new Ajv2020({ allErrors: true, strict: true, strictRequired: false, allowUnionTypes: true });
addFormats(ajv);
const validateSchema = ajv.compile(JSON.parse(readFileSync(join(ROOT, "schema/entry.schema.json"), "utf8")));

/** Read the root composition's attributes from demo/index.html without a DOM. */
export function readDemo(demoDir) {
  const html = readFileSync(join(demoDir, "index.html"), "utf8");
  const attr = (tag, name) => {
    const m = tag.match(new RegExp(`\\s${name}\\s*=\\s*(?:'([^']*)'|"([^"]*)")`));
    return m ? (m[1] ?? m[2]) : undefined;
  };
  const htmlTag = html.match(/<html\b[^>]*>/i)?.[0] ?? "";
  const rootTag = html.match(/<[a-z]+\b[^>]*\bdata-composition-id\s*=\s*["']main["'][^>]*>/i)?.[0] ?? "";
  let variables = [];
  const rawVars = attr(htmlTag, "data-composition-variables");
  if (rawVars) variables = JSON.parse(rawVars.replace(/&quot;/g, '"').replace(/&#39;/g, "'"));
  return {
    html,
    variables,
    duration: Number(attr(rootTag, "data-duration")),
    width: Number(attr(rootTag, "data-width")),
    height: Number(attr(rootTag, "data-height")),
    hasRoot: Boolean(rootTag),
  };
}

function* strings(value, path = "") {
  if (typeof value === "string") yield [path, value];
  else if (Array.isArray(value)) for (const [i, v] of value.entries()) yield* strings(v, `${path}[${i}]`);
  else if (value && typeof value === "object") for (const [k, v] of Object.entries(value)) yield* strings(v, `${path}.${k}`);
}

export function validateEntry(id) {
  const dir = join(ENTRIES, id);
  const errors = [];
  const warnings = [];
  const err = (m) => errors.push(m);

  const entryPath = join(dir, "entry.json");
  if (!existsSync(entryPath)) return { id, errors: ["entry.json is missing"], warnings };
  let entry;
  const raw = readFileSync(entryPath, "utf8");
  try {
    entry = JSON.parse(raw);
  } catch (e) {
    return { id, errors: [`entry.json is not JSON: ${e.message}`], warnings };
  }

  // 1. Schema
  if (!validateSchema(entry)) {
    for (const e of validateSchema.errors) err(`schema ${e.instancePath || "/"} ${e.message}${e.params?.allowedValues ? ` (${e.params.allowedValues.join(", ")})` : ""}`);
  }
  if (entry.id !== id) err(`id "${entry.id}" differs from folder "${id}"`);

  // 2. Vietnamese text must be NFC: decomposed marks break splitting and fall outside font subsets.
  for (const [p, s] of strings(entry)) if (s.normalize("NFC") !== s) err(`entry${p} is not NFC`);

  // 3. Files that every entry carries
  const demoDir = join(dir, "demo");
  const isRemotion = entry.engine === "remotion";
  const isFFrames = entry.engine === "fframes";
  const required = isRemotion ? ["prompt.md"] : isFFrames ? ["prompt.md", "demo/Cargo.toml", "demo/Cargo.lock", "demo/src/main.rs"] : ["demo/index.html", "demo/hyperframes.json", "prompt.md"];
  for (const f of required) if (!existsSync(join(dir, f))) err(`${f} is missing`);
  if (entry.same_brief_as) {
    const other = join(ENTRIES, entry.same_brief_as, "entry.json");
    if (!existsSync(other)) err(`same_brief_as "${entry.same_brief_as}" is not an entry`);
    else if (JSON.parse(readFileSync(other, "utf8")).engine === entry.engine) err(`same_brief_as "${entry.same_brief_as}" uses the same engine; it is for the same brief on another engine`);
  }
  if (["adapted", "vendored-unmodified"].includes(entry.relationship) && !existsSync(join(dir, "NOTICE.md")))
    err("NOTICE.md is required for adapted or vendored entries (what came from where, what changed)");

  // 4. prompt.md: both languages, NFC
  if (existsSync(join(dir, "prompt.md"))) {
    const prompt = readFileSync(join(dir, "prompt.md"), "utf8");
    if (prompt.normalize("NFC") !== prompt) err("prompt.md is not NFC");
    for (const h of ["## Tiếng Việt", "## English"]) if (!prompt.includes(h)) err(`prompt.md has no "${h}" section`);
  }

  // 5r. Remotion: one component file, props that match the variables, deterministic frames.
  if (isRemotion) validateRemotion(entry, demoDir, err);
  // 5f. fframes: a Rust crate pinned to engine_version, the variables as command-line flags, fonts in media/.
  if (isFFrames && existsSync(join(demoDir, "Cargo.toml"))) validateFFrames(entry, demoDir, err);

  // 5. The demo agrees with the manifest
  if (!isRemotion && !isFFrames && existsSync(join(demoDir, "index.html"))) {
    const demo = readDemo(demoDir);
    if (demo.html.normalize("NFC") !== demo.html) err("demo/index.html is not NFC");
    if (!demo.hasRoot) err('demo/index.html has no root with data-composition-id="main"');
    const f = entry.format ?? {};
    if (demo.duration !== f.duration_s) err(`demo duration ${demo.duration}s differs from format.duration_s ${f.duration_s}s`);
    if (demo.width !== f.width || demo.height !== f.height) err(`demo size ${demo.width}x${demo.height} differs from format ${f.width}x${f.height}`);
    if (f.width && f.height) {
      const r = f.width / f.height;
      const want = { "16:9": 16 / 9, "9:16": 9 / 16, "1:1": 1, "4:5": 4 / 5 }[f.aspect];
      if (want && Math.abs(r - want) > 0.01) err(`format.aspect ${f.aspect} does not match ${f.width}x${f.height}`);
    }

    const declared = new Map(demo.variables.map((v) => [v.id, v]));
    for (const v of entry.variables ?? []) {
      const d = declared.get(v.id);
      if (!d) { err(`variable "${v.id}" is not declared in demo/index.html`); continue; }
      if (d.type !== v.type) err(`variable "${v.id}" type ${v.type} vs demo ${d.type}`);
      if (JSON.stringify(d.default) !== JSON.stringify(v.default)) err(`variable "${v.id}" default ${JSON.stringify(v.default)} vs demo ${JSON.stringify(d.default)}`);
      if (v.type === "enum") {
        const opts = (d.options ?? []).map((o) => (typeof o === "object" ? o.value : o));
        if (JSON.stringify(opts) !== JSON.stringify(v.options)) err(`variable "${v.id}" options ${v.options} vs demo ${opts}`);
      }
      declared.delete(v.id);
    }
    for (const id2 of declared.keys()) err(`demo declares variable "${id2}" that entry.json does not list`);
    const lang = (entry.variables ?? []).find((v) => v.id === "lang");
    if (!lang || lang.type !== "enum" || JSON.stringify([...(lang.options ?? [])].sort()) !== '["en","vi"]')
      err('a "lang" enum variable with options vi and en is required');
    else if (lang.default !== "vi") err('"lang" must default to "vi" (snapshots and the clip probe use the defaults)');

    for (const t of [entry.demo?.poster_at, ...(entry.demo?.baseline_at ?? []), ...(entry.beats ?? []).map((b) => b.at)])
      if (typeof t === "number" && t >= f.duration_s) err(`time ${t}s is not inside the ${f.duration_s}s demo`);

    // Block-safe: once mounted, :root, html, body, #root and document.documentElement belong to the host page.
    const code = demo.html.replace(/<!--[\s\S]*?-->/g, "").replace(/\/\*[\s\S]*?\*\//g, "");
    if (/:root\b/.test(code)) err("demo uses :root; declare custom properties on [data-composition-id=\"main\"] (AUTHORING.md, Block-safe)");
    if (/document\.documentElement/.test(code)) err("demo uses document.documentElement; set lang and CSS variables on the composition root (AUTHORING.md, Block-safe)");
    if (/(^|[\s,}])#root\b[^{]*\{/m.test(code)) err("demo styles #root; style [data-composition-id=\"main\"] instead (AUTHORING.md, Block-safe)");
    for (const m of code.matchAll(/(?:^|[\s,}])(?:html|body)(?:\s*,\s*(?:html|body))?\s*\{([^}]*)\}/gm))
      if (/background|color|font|--/.test(m[1])) err(`demo paints html/body ("${m[1].trim().slice(0, 60)}"); paint the composition root instead (AUTHORING.md, Block-safe)`);

    // GSAP string targets ("#glow") search the whole page once mounted; they need a scope.
    if (/\.(?:to|from|fromTo|set)\(\s*["'][#.\[]/.test(code) && !/gsap\.context\([\s\S]*?,\s*ROOT\s*\)/.test(code))
      err('demo animates string selectors outside gsap.context(() => {...}, ROOT); they would also match the host page (AUTHORING.md, Block-safe)');

    // Remote resources: only pinned GSAP from jsDelivr. Everything else ships in demo/assets.
    for (const m of demo.html.matchAll(/(?:src|href)\s*=\s*["'](https?:\/\/[^"']+)["']|url\(\s*["']?(https?:\/\/[^"')]+)/g)) {
      const url = m[1] ?? m[2];
      if (!ALLOWED_REMOTE.some((re) => re.test(url))) err(`remote resource not allowed: ${url}`);
    }
    // Local files referenced by the demo exist (assets/...), and fonts ship a Vietnamese subset.
    const families = new Map();
    for (const m of demo.html.matchAll(/@font-face\s*{([^}]*)}/g)) {
      const block = m[1];
      const fam = block.match(/font-family:\s*["']?([^"';]+)/)?.[1]?.trim();
      const range = block.match(/unicode-range:\s*([^;]+)/)?.[1] ?? "";
      if (fam) {
        const s = families.get(fam) ?? { vi: false, any: false };
        s.any = true;
        if (!range || /1EA0/i.test(range)) s.vi = true;
        families.set(fam, s);
      }
    }
    for (const [fam, s] of families) if (!s.vi) err(`@font-face "${fam}" has no file covering Vietnamese (U+1EA0-1EF9)`);
    for (const m of demo.html.matchAll(/(?:src|href)\s*=\s*["']((?!https?:|data:|#)[^"']+)["']|url\(\s*["']?((?!https?:|data:)[^"')]+)/g)) {
      const rel = (m[1] ?? m[2]).split(/[?#]/)[0];
      if (rel.startsWith("/")) err(`asset path must be relative (assets/...), got ${rel}`);
      else if (!existsSync(join(demoDir, rel))) err(`demo references missing file ${rel}`);
    }
  }

  // 6. Baseline frames exist for every compared time and language
  const base = join(dir, "baseline");
  if (!existsSync(base) || readdirSync(base).length === 0) warnings.push("no baseline yet: run npm run build:baseline -- " + id);
  else for (const lang of entry.languages ?? []) for (const t of entry.demo?.baseline_at ?? [])
    if (!existsSync(join(base, `${lang}-${t}s.jpg`))) err(`baseline/${lang}-${t}s.jpg is missing`);

  return { id, errors, warnings };
}

function langRules(entry, err) {
  const lang = (entry.variables ?? []).find((v) => v.id === "lang");
  if (!lang || lang.type !== "enum" || JSON.stringify([...(lang.options ?? [])].sort()) !== '["en","vi"]')
    err('a "lang" enum variable with options vi and en is required');
  else if (lang.default !== "vi") err('"lang" must default to "vi" (snapshots and the clip probe use the defaults)');
  const f = entry.format ?? {};
  for (const t of [entry.demo?.poster_at, ...(entry.demo?.baseline_at ?? []), ...(entry.beats ?? []).map((b) => b.at)])
    if (typeof t === "number" && t >= f.duration_s) err(`time ${t}s is not inside the ${f.duration_s}s demo`);
  if (f.width && f.height) {
    const want = { "16:9": 16 / 9, "9:16": 9 / 16, "1:1": 1, "4:5": 4 / 5 }[f.aspect];
    if (want && Math.abs(f.width / f.height - want) > 0.01) err(`format.aspect ${f.aspect} does not match ${f.width}x${f.height}`);
  }
}

function validateRemotion(entry, demoDir, err) {
  const c = readComponent(demoDir);
  if (c.error) { err(`demo: ${c.error}`); return; }
  if (c.source.normalize("NFC") !== c.source) err(`demo/${c.file} is not NFC`);
  langRules(entry, err);
  // Props with defaults are the variables: ({ lang = "vi", product = "Nhịp" }: Props)
  const vars = new Map((entry.variables ?? []).map((v) => [v.id, v]));
  for (const [k, d] of Object.entries(c.defaults)) {
    const v = vars.get(k);
    if (!v) err(`prop "${k}" has a default in demo/${c.file} but is not a variable in entry.json`);
    else if (JSON.stringify(v.default) !== JSON.stringify(d)) err(`variable "${k}" default ${JSON.stringify(v.default)} vs demo ${JSON.stringify(d)}`);
  }
  for (const k of vars.keys()) if (!(k in c.defaults)) err(`variable "${k}" is not a prop with a default in demo/${c.file}`);
  for (const p of elementDependencies(c.imports).problems) err(`demo/${c.file}: ${p}`);
  const code = c.source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  // Every frame is a function of useCurrentFrame(): no clocks, no unseeded randomness, no CSS animation.
  if (/Math\.random\(|Date\.now\(|new Date\(|performance\.now\(/.test(code)) err(`demo/${c.file} uses a clock or Math.random(); use useCurrentFrame() and random(seed) from remotion`);
  if (/\b(transition|animation)\s*:/.test(code)) err(`demo/${c.file} uses a CSS transition or animation; they do not render frame by frame in Remotion`);
  if (/https?:\/\//.test(code)) err(`demo/${c.file} loads a remote URL; fonts come from @remotion/google-fonts, other files are not supported yet`);
  // Shipped files: demo/public/<id>/..., each one read with staticFile("<id>/...") and nothing else.
  const pub = publicFiles(demoDir);
  for (const f of pub) if (!f.startsWith(`${entry.id}/`)) err(`demo/public/${f} must live under demo/public/${entry.id}/ so it cannot clash with the user's own public files`);
  const refs = [...code.matchAll(/staticFile\(\s*["'`]([^"'`]+)["'`]\s*\)/g)].map((m) => m[1]);
  for (const r of refs) if (!pub.includes(r)) err(`staticFile("${r}") has no file at demo/public/${r}`);
  for (const f of pub) if (!refs.includes(f)) err(`demo/public/${f} is not used with staticFile()`);
  if (/staticFile\(\s*[^"'`\s]/.test(code)) err(`demo/${c.file}: pass staticFile() a string literal, so the files it needs can be checked`);
  if (/loadFont\(/.test(code) && !/subsets:\s*\[[^\]]*["']vietnamese["']/.test(code)) err(`demo/${c.file} loads a font without the "vietnamese" subset`);
}

/** HTTP clients a video crate has no use for: a render must not fetch anything. */
const NETWORK_CRATES = ["reqwest", "ureq", "hyper", "isahc", "attohttpc", "surf", "curl", "minreq", "ehttp", "tungstenite"];

function validateFFrames(entry, demoDir, err) {
  const c = fframes.readCrate(demoDir);
  if (c.error) { err(c.error); return; }
  langRules(entry, err);
  // One shared target directory (engines/fframes/target): package and binary are named after the entry.
  if (c.name !== entry.id) err(`demo/Cargo.toml: package name "${c.name}" must be the entry id "${entry.id}" (fframes entries share one target directory)`);
  if (c.bin !== entry.id) err(`demo/Cargo.toml: binary name "${c.bin}" must be the entry id "${entry.id}"`);
  if (!/^\[workspace\]\s*$/m.test(c.toml)) err("demo/Cargo.toml needs an empty [workspace] table, so the crate builds on its own");
  // Every fframes crate pinned exactly to engine_version: fframes, fframes_skia_renderer, fframes_native_player, fframes-dylib.
  if (!c.pins.some((p) => p.crate === "fframes")) err("demo/Cargo.toml does not depend on fframes");
  for (const p of c.pins) if (p.version !== `=${entry.engine_version}`) err(`demo/Cargo.toml: ${p.crate} must be pinned as "=${entry.engine_version}" (found ${p.version ?? "no version"})`);
  if (c.lock) {
    const lock = readFileSync(join(demoDir, "Cargo.lock"), "utf8");
    const locked = (name) => [...lock.matchAll(new RegExp(`^name = "${name}"\\nversion = "([^"]+)"`, "gm"))].map((m) => m[1]);
    for (const v of locked("fframes")) if (v !== entry.engine_version) err(`demo/Cargo.lock has fframes ${v}, entry.json says ${entry.engine_version}`);
    if (!locked(entry.id).length) err(`demo/Cargo.lock does not list the package "${entry.id}": run cargo build once after renaming`);
    for (const n of NETWORK_CRATES) if (locked(n).length) err(`demo/Cargo.lock pulls in ${n}: an fframes demo must not fetch anything over the network`);
  }
  // Build output never lives in the entry: it would end up in the zip and the site.
  for (const d of ["target", "frames"]) if (existsSync(join(demoDir, d))) err(`demo/${d}/ exists: build with CARGO_TARGET_DIR=engines/fframes/target (node tools/build.mjs does) and delete it`);
  // The variables are command-line flags of the video, global so they follow any subcommand: `render --lang en`.
  const vars = new Map((entry.variables ?? []).map((v) => [v.id, v]));
  for (const a of c.args) {
    const v = vars.get(a.id);
    if (!v) { err(`demo/src/main.rs: flag --${a.id} is not a variable in entry.json`); continue; }
    if (!a.long || !a.global) err(`demo/src/main.rs: flag --${a.id} needs #[arg(long, global = true)] so it works after any command (render --${a.id} ...)`);
    if (a.default === undefined) err(`demo/src/main.rs: flag --${a.id} has no default_value`);
    else if (a.default !== String(v.default)) err(`variable "${a.id}" default ${JSON.stringify(v.default)} vs demo/src/main.rs ${JSON.stringify(a.default)}`);
    if (v.type === "enum" && JSON.stringify(a.options) !== JSON.stringify(v.options)) err(`variable "${a.id}" options ${v.options} vs demo/src/main.rs value_parser ${a.options ?? "(none)"}`);
  }
  for (const k of vars.keys()) if (!c.args.some((a) => a.id === k)) err(`variable "${k}" is not a command-line flag (--${k}) in demo/src/main.rs`);
  // Sources: NFC, deterministic, offline.
  for (const { file, source } of fframes.rustSources(demoDir)) {
    if (source.normalize("NFC") !== source) err(`demo/${file} is not NFC`);
    const code = source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1"); // keep "https://..." strings
    if (file === "build.rs") continue; // build scripts run rustc and set link flags, not frames
    if (/SystemTime|Instant::now|thread_rng|rand::random|getrandom/.test(code)) err(`demo/${file} reads a clock or unseeded randomness; every frame must follow from frame.seconds()`);
    if (/https?:\/\/|std::net|TcpStream|UdpSocket/.test(code.replace(/"http:\/\/www\.w3\.org\/2000\/svg"/g, ""))) err(`demo/${file} reaches for the network; ship files in media/`);
  }
  // Fonts: files in media/, every one with the Vietnamese letters, plus their licence next to the crate.
  const media = join(demoDir, "media");
  const fonts = existsSync(media) ? readdirSync(media).filter((f) => /\.(ttf|otf)$/i.test(f)) : [];
  if (!fonts.length) err("demo/media/ has no .ttf or .otf font: fframes only draws fonts it embeds (system fonts differ per machine)");
  for (const f of fonts) {
    const missing = fframes.missingVietnamese(join(media, f));
    if (missing === null) err(`demo/media/${f} is not a TrueType/OpenType font that can be read`);
    else if (missing.length) err(`demo/media/${f} lacks ${missing.length} Vietnamese letters (${missing.slice(0, 6).join(", ")}${missing.length > 6 ? ", ..." : ""}); text falls back to another font`);
  }
  if (fonts.length && !readdirSync(demoDir).some((f) => /OFL|LICEN[CS]E/i.test(f))) err("demo/ has fonts in media/ but no font licence file (e.g. BeVietnamPro-OFL.txt)");
}

export function listEntries() {
  return readdirSync(ENTRIES).filter((d) => !d.startsWith(".") && statSync(join(ENTRIES, d)).isDirectory()).sort();
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const ids = process.argv.slice(2).length ? process.argv.slice(2) : listEntries();
  let failed = 0;
  for (const id of ids) {
    const r = validateEntry(id);
    const mark = r.errors.length ? "FAIL" : "ok  ";
    console.log(`${mark} ${id}${r.warnings.length ? `  (${r.warnings.length} warning)` : ""}`);
    for (const e of r.errors) console.log(`     ✗ ${e}`);
    for (const w of r.warnings) console.log(`     · ${w}`);
    if (r.errors.length) failed++;
  }
  console.log(`\n${ids.length - failed}/${ids.length} entries valid`);
  process.exit(failed ? 1 : 0);
}
