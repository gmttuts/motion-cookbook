#!/usr/bin/env node
// Build the public site into site/ from entries/ and the renders in dist/.
//   SITE_URL=https://example.org node tools/site.mjs
// HTML pages come from the design templates in web/templates/ (see tools/web.mjs); vi at /, en at /en/.
// Output (all static):
//   index.html, en/index.html                 home: showreel + prompt, goal shelves, collections, recipes, agents
//   recipes/, e/<id>/ (+ en/)                 recipe index (Remotion Elements as ?view=elements) and recipe pages
//   agents/, about/ (+ en/), 404.html         using it from agents; method, sources and licences; not found
//   elements/ (+ en/)                         old URL, redirects to recipes/?view=elements
//   assets/d/<page>.css|js                    one stylesheet and one script per page design
//   media/<id>/...                            videos, posters, contact sheets
//   src/<id>/...                              the exact demo files, browsable
//   dl/<id>.zip                               the demo as a runnable HyperFrames or Remotion project, or fframes crate
//   r/registry.json, r/blocks/<id>/...        HyperFrames registry: `hyperframes add <id>`
//   r/elements/<id>.json                      Remotion Element payloads (also embedded in the entry pages)
//   compare/, en/compare/                     the same brief on two engines, side by side
//   skills/, prompts/ (+ en/)                 directory of third-party motion skills and prompt collections (links only)
//   prompt-library/, p/<id>/ (+ en/)          openly licensed motion prompts with Vietnamese translations, credited to their source
//   api/catalog.json, api/entries/<id>.json   public JSON
//   install/<id>.md, llms.txt, llms-full.txt, sitemap.xml, robots.txt
import { buildWeb, routeOf, HERO_FILES } from "./web.mjs";
import { filmSkills } from "./film-skills.mjs";
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync, cpSync, readdirSync, statSync } from "node:fs";
import { join, dirname, resolve, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { listEntries } from "./validate.mjs";
import { blockHtml, assetFiles, declaredVariables, mountSnippet } from "./blockify.mjs";
import * as remotion from "./remotion.mjs";
import * as fframes from "./fframes.mjs";
import { loadDirectory, licenseGroup } from "./directory.mjs";
import { loadPromptLibrary } from "./prompt-library.mjs";
import { principlesHTML } from "./principles.mjs";
import { specOfPrompt, specOfTimeline } from "./motion-spec.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DIST = join(ROOT, "dist");
const OUT = join(ROOT, "site");
const config = JSON.parse(readFileSync(join(ROOT, "site.config.json"), "utf8"));
const SITE = (process.env.SITE_URL || config.siteUrl).replace(/\/$/, "");
const BASE = new URL(SITE).pathname.replace(/\/$/, ""); // "" at a domain root, "/repo" on a project site
const HF = "hyperframes@0.10.49";
const abs = (p) => SITE + p;
const href = (p) => BASE + p;
const LANGS = ["vi", "en"];
const STARTER_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>html, body { margin: 0; width: 1920px; height: 1080px; overflow: hidden; background: #000; }</style>
  </head>
  <body>
    <!-- data-duration = total length in seconds (the sum of the scenes). -->
    <div id="root" data-composition-id="root" data-start="0" data-duration="18" data-width="1920" data-height="1080">
      <!--
        One scene per line: run "npx --yes ${HF} add <id> --no-clipboard", then paste the entry's
        mount snippet (install.mount_snippet in ${SITE}/api/entries/<id>.json) here.
        - data-start: when the scene begins (the sum of the durations before it).
        - data-variable-values: your copy, colours and "lang".
        - id: unique per scene; data-track-index: 1, 2, 3... per scene.
        Other text lives in the COPY table inside compositions/<id>.html.
      -->
    </div>
    <script>
      window.__timelines = window.__timelines || {};
      window.__timelines["root"] = gsap.timeline({ paused: true });
    </script>
  </body>
</html>
`;
const STARTER_README = `# Starter for a video made of library entries

1. Pick entries at ${SITE}/ (or ${SITE}/api/catalog.json).
2. For each: npx --yes ${HF} add <id> --no-clipboard, then paste its mount snippet into index.html (see the comment there).
3. Set each scene's data-start and the root's data-duration, then:

    npx --yes ${HF} check
    npx --yes ${HF} preview
    npx --yes ${HF} render -o renders/video.mp4

hyperframes.json points "registry" at this library. Set it back to
https://raw.githubusercontent.com/heygen-com/hyperframes/main/registry for HeyGen's own blocks.
`;

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const write = (p, s) => { mkdirSync(dirname(join(OUT, p)), { recursive: true }); writeFileSync(join(OUT, p), s); };
const read = (p) => JSON.parse(readFileSync(p, "utf8"));
const REVIEWS = existsSync(join(ROOT, "reviews.json")) ? read(join(ROOT, "reviews.json")) : {};
const SPDX_URL = (id) => `https://spdx.org/licenses/${id}.html`;

// ---------- text ----------
const fold = (x) => String(x).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
const pageUrl = (lang, id) => (lang === "vi" ? (id ? `/e/${id}/` : "/") : id ? `/en/e/${id}/` : "/en/");

// ---------- load ----------
function promptSections(md) {
  const vi = md.split(/^## Tiếng Việt\s*$/m)[1]?.split(/^## English\s*$/m)[0]?.trim() ?? "";
  const en = md.split(/^## English\s*$/m)[1]?.trim() ?? "";
  return { vi, en };
}
function walk(dir, base = dir) {
  const out = [];
  for (const f of readdirSync(dir).sort()) {
    if (f.startsWith(".") || f === "node_modules" || f === "renders") continue;
    const p = join(dir, f);
    if (statSync(p).isDirectory()) out.push(...walk(p, base));
    else out.push(relative(base, p));
  }
  return out;
}

const entries = [];
for (const id of listEntries()) {
  const dir = join(ROOT, "entries", id);
  if (!existsSync(join(dir, "entry.json"))) { console.warn(`skip ${id}: no entry.json`); continue; }
  const e = read(join(dir, "entry.json"));
  const v = existsSync(join(dir, "verification.json")) ? read(join(dir, "verification.json")) : null;
  // reviews.json (repo root) records which entries a person has reviewed the copy of: { "<id>": { "date": "YYYY-MM-DD" } }.
  if (v) v.human_review = Boolean(REVIEWS[id]);
  const rendered = LANGS.every((l) => existsSync(join(DIST, id, `${id}-${l}.mp4`)));
  if (!v || v.status !== "ok" || !rendered) { console.warn(`skip ${id}: not built ok (status ${v?.status ?? "none"})`); continue; }
  entries.push({ e, v, dir, prompt: promptSections(readFileSync(join(dir, "prompt.md"), "utf8")), demoFiles: e.engine === "fframes" ? fframes.crateFiles(join(dir, "demo")) : walk(join(dir, "demo")), report: existsSync(join(DIST, id, "report.json")) ? read(join(DIST, id, "report.json")) : null });
}
entries.sort((a, b) => a.e.id.localeCompare(b.e.id));

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

const REMOTION_LICENSE_URL = "https://www.remotion.dev/docs/license";
const FFRAMES_URL = "https://github.com/dmtrKovalenko/fframes";
const FFRAMES_LICENSE_URL = `${FFRAMES_URL}/blob/main/LICENSE.txt`;
/** System libraries FFmpeg links against, per OS (fframes README). Rust itself: https://rustup.rs */
const FFRAMES_PREREQS = {
  rust: "https://rustup.rs",
  macos: "brew install pkg-config ffmpeg x264 x265 opus nasm ninja",
  debian: "sudo apt-get install -y yasm nasm ffmpeg libx264-dev libx265-dev libopus-dev libclang-dev clang ninja-build libvpx-dev libasound2-dev libfreetype-dev libfontconfig1-dev mesa-vulkan-drivers libvulkan1",
  arch: "sudo pacman -S ninja yasm nasm ffmpeg x264 x265 opus clang",
};
function remotionReadme(e, file) {
  return `# ${e.title.en}

${e.summary.en}

    npm install
    npx remotion studio                                   # preview, edit props
    npx remotion render ${e.id} out/${e.id}.mp4           # Vietnamese (default props)
    npx remotion render ${e.id} out/${e.id}-en.mp4 --props='{"lang":"en"}'

The component is src/${file}: its props are the variables, other text is in its COPY table.
To use it in another Remotion project instead: npx remotion elements use ${abs(pageUrl("en", e.id))} --composition <YourComposition>

Licence: this code is ${e.license}. Remotion itself has its own licence (free for individuals, organisations of up to 3 people and non-profits; companies of 4 or more need a Company License): ${REMOTION_LICENSE_URL}
Page: ${abs(pageUrl("en", e.id))}
`;
}

// ---------- per-entry artifacts ----------
const iso = (s) => `PT${Math.round(s * 10) / 10}S`;
const durationBucket = (s) => (s <= 5 ? "short" : s <= 8 ? "medium" : "long");
for (const x of entries) {
  const { e } = x;
  const id = e.id;
  const demo = join(x.dir, "demo");
  // media
  for (const l of LANGS) {
    for (const f of [`${id}-${l}.mp4`, `poster-${l}.jpg`, `contact-${l}.jpg`]) cpSync(join(DIST, id, f), join(OUT, "media", id, f));
  }
  // exact source, browsable
  for (const f of x.demoFiles) cpSync(join(demo, f), join(OUT, "src", id, "demo", f));
  for (const f of ["entry.json", "prompt.md", "NOTICE.md", "verification.json"]) if (existsSync(join(x.dir, f))) cpSync(join(x.dir, f), join(OUT, "src", id, f));
  if (existsSync(join(x.dir, "upstream"))) cpSync(join(x.dir, "upstream"), join(OUT, "src", id, "upstream"), { recursive: true });
  // zip: the demo as a runnable project, plus licence notes
  const stage = join(DIST, ".zip", id);
  rmSync(stage, { recursive: true, force: true });
  if (e.engine === "remotion") {
    for (const [rel, text] of Object.entries(remotion.projectFiles(e, demo))) { mkdirSync(dirname(join(stage, rel)), { recursive: true }); writeFileSync(join(stage, rel), text); }
    if (existsSync(join(demo, "public"))) cpSync(join(demo, "public"), join(stage, "public"), { recursive: true });
    writeFileSync(join(stage, "README.md"), remotionReadme(e, remotion.readComponent(demo).file));
  } else if (e.engine === "fframes") {
    // The crate as it is in git (no build output), its .gitignore, and a README with prerequisites.
    for (const f of [...x.demoFiles, ".gitignore"]) if (existsSync(join(demo, f))) { mkdirSync(dirname(join(stage, f)), { recursive: true }); cpSync(join(demo, f), join(stage, f)); }
    writeFileSync(join(stage, "README.md"), fframes.readme(e, fframes.readCrate(demo), abs(pageUrl("en", e.id))));
  } else cpSync(demo, stage,{ recursive: true, filter: (p) => !/[/\\](\.hyperframes|renders|node_modules)$/.test(p) });
  for (const f of ["prompt.md", "NOTICE.md"]) if (existsSync(join(x.dir, f))) cpSync(join(x.dir, f), join(stage, f));
  if (existsSync(join(x.dir, "upstream"))) cpSync(join(x.dir, "upstream"), join(stage, "upstream"), { recursive: true });
  mkdirSync(join(OUT, "dl"), { recursive: true });
  const z = spawnSync("zip", ["-qrX", join(OUT, "dl", `${id}.zip`), "."], { cwd: stage });
  if (z.status !== 0) throw new Error(`zip ${id}: ${z.stderr}`);
  rmSync(join(DIST, ".zip"), { recursive: true, force: true });
  if (e.engine === "remotion") {
    // Remotion Element: the payload is embedded in the entry pages and served as JSON for `elements use`.
    // Files in demo/public are served next to the payload; `elements use` downloads them into public/.
    for (const rel of remotion.publicFiles(demo)) cpSync(join(demo, "public", rel), join(OUT, "r", "elements", "assets", rel));
    // Each page embeds the payload in its own language; the JSON stays the entry's default.
    x.element = remotion.elementPayload(e, demo, (rel) => abs(`/r/elements/assets/${rel}`));
    x.elementHtml = Object.fromEntries(LANGS.map((l) => [l, remotion.elementPayload(e, demo, (rel) => abs(`/r/elements/assets/${rel}`), l).html]));
    write(`r/elements/${id}.json`, JSON.stringify(x.element.payload) + "\n");
    x.sourceLines = readFileSync(join(demo, x.element.file), "utf8").split("\n").length;
    continue;
  }
  if (e.engine === "fframes") {
    // No registry item: an fframes entry is a standalone crate. The video's code is src/lib.rs.
    x.sourceLines = readFileSync(join(demo, "src", "lib.rs"), "utf8").split("\n").length;
    continue;
  }
  x.sourceLines = readFileSync(join(demo, "index.html"), "utf8").split("\n").length;
  // registry block
  const rdir = join(OUT, "r", "blocks", id);
  mkdirSync(rdir, { recursive: true });
  writeFileSync(join(rdir, `${id}.html`), blockHtml(id, demo));
  const assets = assetFiles(demo);
  for (const rel of assets) cpSync(join(demo, rel), join(rdir, rel));
  const item = {
    $schema: "https://hyperframes.heygen.com/schema/registry-item.json",
    name: id,
    type: "hyperframes:block",
    title: e.title.en,
    description: e.summary.en,
    tags: [...new Set([...e.video_type, ...e.tags])],
    dimensions: { width: e.format.width, height: e.format.height },
    duration: e.format.duration_s,
    files: [
      { path: `${id}.html`, target: `compositions/${id}.html`, type: "hyperframes:composition" },
      ...assets.map((rel) => ({ path: rel, target: rel, type: "hyperframes:asset" })),
    ],
    variables: declaredVariables(demo),
    preview: { video: abs(`/media/${id}/${id}-en.mp4`), poster: abs(`/media/${id}/poster-en.jpg`) },
    author: "motion-cookbook",
    license: e.license,
  };
  writeFileSync(join(rdir, "registry-item.json"), JSON.stringify(item, null, 2) + "\n");
  x.item = item;
}
// Starter: an empty host project for composing several entries into one video.
{
  const st = join(DIST, ".starter");
  rmSync(st, { recursive: true, force: true });
  mkdirSync(st, { recursive: true });
  writeFileSync(join(st, "hyperframes.json"), JSON.stringify({ $schema: "https://hyperframes.heygen.com/schema/hyperframes.json", registry: abs("/r"), paths: { blocks: "compositions", components: "compositions/components", assets: "assets" } }, null, 2) + "\n");
  writeFileSync(join(st, "package.json"), JSON.stringify({ name: "my-video", private: true, type: "module", scripts: { dev: `npx --yes ${HF} preview`, check: `npx --yes ${HF} check`, render: `npx --yes ${HF} render -o renders/video.mp4` } }, null, 2) + "\n");
  writeFileSync(join(st, "index.html"), STARTER_HTML);
  writeFileSync(join(st, "README.md"), STARTER_README);
  const z = spawnSync("zip", ["-qrX", join(OUT, "dl", "starter.zip"), "."], { cwd: st });
  if (z.status !== 0) throw new Error(`zip starter: ${z.stderr}`);
  rmSync(st, { recursive: true, force: true });
}
// The eight film skills, one folder per zip, for people whose assistant takes an uploaded skill.
mkdirSync(join(OUT, "dl", "skills"), { recursive: true });
for (const { id, dir } of filmSkills(true)) {
  const z = spawnSync("zip", ["-qrX", join(OUT, "dl", "skills", `${id}.zip`), id], { cwd: dirname(dir) });
  if (z.status !== 0) throw new Error(`zip skill ${id}: ${z.stderr}`);
}
write("r/registry.json", JSON.stringify({
  $schema: "https://hyperframes.heygen.com/schema/registry.json",
  name: "motion-cookbook",
  homepage: abs("/"),
  items: entries.filter((x) => x.e.engine === "hyperframes").map((x) => ({ name: x.e.id, type: "hyperframes:block" })),
}, null, 2) + "\n");

// ---------- public JSON ----------
function install(x) {
  const id = x.e.id;
  const defaults = Object.fromEntries(x.e.variables.map((v) => [v.id, v.default]));
  if (x.e.engine === "remotion") {
    const page = abs(pageUrl("en", id));
    const attrs = Object.entries({ ...defaults, lang: "en" }).map(([k, val]) => `${k}=${typeof val === "string" ? JSON.stringify(val) : `{${JSON.stringify(val)}}`}`).join(" ");
    return {
      element_page: page,
      element_json: abs(`/r/elements/${id}.json`),
      use: `npx remotion elements use ${page} --composition <YourComposition> --yes`,
      dry_run: `npx remotion elements use ${page} --composition <YourComposition> --dry-run`,
      component: x.element.component,
      jsx: `<${x.element.component} ${attrs} />`,
      zip: abs(`/dl/${id}.zip`),
      zip_steps: [`curl -fLO ${abs(`/dl/${id}.zip`)}`, `unzip ${id}.zip -d ${id}`, `cd ${id}`, "npm install", "npx remotion studio", `npx remotion render ${id} out/${id}-en.mp4 --props='{"lang":"en"}'`],
      engine_license: { name: "Remotion License", url: REMOTION_LICENSE_URL, note: "Free for individuals, organisations of up to 3 people and non-profits; companies of 4 or more need a Company License." },
      files: x.demoFiles.map((f) => ({ path: `demo/${f}`, url: abs(`/src/${id}/demo/${f}`) })),
    };
  }
  if (x.e.engine === "fframes") {
    const flags = (values) => Object.entries(values).map(([k, val]) => `--${k} ${/^[\w.-]+$/.test(String(val)) ? val : JSON.stringify(String(val))}`).join(" ");
    return {
      crate: id,
      zip: abs(`/dl/${id}.zip`),
      prerequisites: FFRAMES_PREREQS,
      zip_steps: [`curl -fLO ${abs(`/dl/${id}.zip`)}`, `unzip ${id}.zip -d ${id}`, `cd ${id}`, `cargo run --release -- render --lang vi -o ${id}-vi.mp4`, `cargo run --release -- render --lang en -o ${id}-en.mp4`, "cargo run --release -- preview"],
      render: `cargo run --release -- render ${flags({ ...defaults, lang: "en" })} -o ${id}-en.mp4`,
      flags: x.e.variables.map((v) => `--${v.id}`),
      engine_license: { name: "MIT", url: FFRAMES_LICENSE_URL, note: "fframes is MIT licensed." },
      files: x.demoFiles.map((f) => ({ path: `demo/${f}`, url: abs(`/src/${id}/demo/${f}`) })),
    };
  }
  return {
    registry: abs("/r"),
    hyperframes_json: { registry: abs("/r") },
    add: `npx --yes ${HF} add ${id} --no-clipboard`,
    mount_snippet: mountSnippet(x.e, { ...defaults, lang: "en" }),
    zip: abs(`/dl/${id}.zip`),
    zip_steps: [`curl -fLO ${abs(`/dl/${id}.zip`)}`, `unzip ${id}.zip -d ${id}`, `cd ${id}`, `npx --yes ${HF} preview`, `npx --yes ${HF} render --strict-variables --variables '{"lang":"en"}' -o ${id}-en.mp4`],
    files: x.demoFiles.map((f) => ({ path: `demo/${f}`, url: abs(`/src/${id}/demo/${f}`) })),
  };
}
function apiEntry(x) {
  const { e, v } = x;
  return {
    id: e.id,
    url: { vi: abs(pageUrl("vi", e.id)), en: abs(pageUrl("en", e.id)) },
    kind: e.kind, status: e.status, title: e.title, summary: e.summary, about: e.about,
    good_fit: e.good_fit, not_for: e.not_for, you_bring: e.you_bring, tags: e.tags, video_type: e.video_type,
    engine: e.engine, engine_version: e.engine_version, engine_reason: e.engine_reason, libraries: e.libraries,
    same_brief: sameBrief(e.id),
    format: e.format, languages: e.languages, variables: e.variables, beats: e.beats, swaps: e.swaps,
    preview: Object.fromEntries(LANGS.map((l) => [l, { video: abs(`/media/${e.id}/${e.id}-${l}.mp4`), poster: abs(`/media/${e.id}/poster-${l}.jpg`), contact_sheet: abs(`/media/${e.id}/contact-${l}.jpg`) }])),
    prompt: { kind: e.prompt.kind, vi: x.prompt.vi, en: x.prompt.en, url: abs(`/src/${e.id}/prompt.md`) },
    install: install(x),
    relationship: e.relationship, license: e.license, asset_licenses: e.asset_licenses, upstream: e.upstream ?? null, attribution: e.attribution ?? null,
    made_by: e.made_by, known_issues: e.known_issues ?? null,
    verification: v,
  };
}
/** Ids of entries that render the same brief on another engine (same_brief_as, either direction). */
function sameBrief(id) {
  const me = entries.find((x) => x.e.id === id)?.e;
  const root = me?.same_brief_as ?? id;
  return entries.filter((x) => x.e.id !== id && (x.e.id === root || x.e.same_brief_as === root)).map((x) => x.e.id);
}
// Timing read out of the HyperFrames timeline by tools/motion-tweens.mjs; the ports of a recipe share it.
function motionOf(id) {
  const base = id.replace(/-(remotion|fframes)$/, ""), f = join(ROOT, "entries", base, "motion.json"); if (!existsSync(f)) return null;
  const m = JSON.parse(readFileSync(f, "utf8")), now = createHash("sha1").update(readFileSync(join(ROOT, "entries", base, "demo", "index.html"))).digest("hex");
  if (m.sha1 !== now) throw new Error(`entries/${base}/motion.json is older than its demo: run tools/motion-tweens.mjs ${base}`);
  const s = specOfTimeline(m.rows); return { ...s, rows: s.rows.slice(0, 40), ...(s.rows.length > 40 ? { more: s.rows.length - 40 } : {}), ...(id !== base ? { port: true } : {}) };
}
const api = entries.map(apiEntry).map((a) => ({ ...a, motion: motionOf(a.id) }));
for (const a of api) write(`api/entries/${a.id}.json`, JSON.stringify(a, null, 2) + "\n");
const byId = Object.fromEntries(entries.map((x) => [x.e.id, x]));
const compareUrl = (lang) => (lang === "vi" ? "/compare/" : "/en/compare/");
/** Groups of entries with the same brief, the HyperFrames original first. */
const pairs = api.filter((a) => a.same_brief.length && !byId[a.id].e.same_brief_as).map((a) => [a.id, ...a.same_brief]);
const elementsUrl = (lang) => (lang === "vi" ? "/elements/" : "/en/elements/");
const relements = api.filter((a) => a.engine === "remotion");
const DIR = loadDirectory(ROOT);
if (DIR.errors.length) { console.error(DIR.errors.join("\n")); process.exit(1); }
const dirUrl = (lang, kind) => (lang === "vi" ? `/${kind}/` : `/en/${kind}/`);
const KINDS = ["skills", "prompts"];
// Preview images fetched by tools/directory-previews.mjs; items without one get a generated cover.
const DPREV = existsSync(join(ROOT, "directory", "previews.json")) ? JSON.parse(readFileSync(join(ROOT, "directory", "previews.json"), "utf8")) : {};
if (existsSync(join(ROOT, "directory", "previews"))) cpSync(join(ROOT, "directory", "previews"), join(OUT, "directory", "previews"), { recursive: true });
// Strongest first: vendor-made, then featured, then GitHub stars / skills.sh installs.
// Skills: vendor-made first. Prompt collections: the hand-picked featured ones first (vendor registries are not prompt collections first and foremost).
const score = (d) => (d.featured ? 4e9 - d.featured * 1e7 : (d.official ? 1e9 : 0) + (d.stars || 0) + (d.installs || 0) / 5);
for (const k of KINDS) DIR[k].sort((a, b) => score(b) - score(a) || a.name.localeCompare(b.name));
const PL = loadPromptLibrary(ROOT);
if (PL.errors.length) { console.error(PL.errors.join("\n")); process.exit(1); }
{
  const rank = (id) => PL.sources.find((x) => x.id === id)?.rank ?? 99;
  PL.sources.sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99));
  PL.items.sort((a, b) => rank(a.source) - rank(b.source));
}
// A prompt's code may read theme tokens that its author keeps in a separate stylesheet (prompt-library/tokens/<source>.json).
// The ones it uses go in front of the code, with the author's own values, so it also works on an empty page.
for (const src of PL.sources) {
  const f = join(ROOT, "prompt-library", "tokens", `${src.id}.json`);
  if (!existsSync(f)) continue;
  const T = JSON.parse(readFileSync(f, "utf8"));
  for (const it of PL.items.filter((x) => x.source === src.id && x.code)) {
    const used = [...new Set([...it.code.matchAll(/var\((--[\w-]+)/g)].map((m) => m[1]))].filter((k) => T.light[k] && !new RegExp(`${k}\\s*:`).test(it.code));
    if (!used.length) continue;
    const css = (o) => used.filter((k) => o[k]).map((k) => `${k}:${o[k]}`).join(";");
    it.code = `<!-- Theme colours, ${T.license}, ${T.attribution}: ${T.source_url} -->\n<style>\n:root{${css(T.light)}}\n@media (prefers-color-scheme:dark){:root{${css(T.dark)}}}\n</style>\n${it.code}`;
  }
}
const plUrl = (lang) => (lang === "vi" ? "/prompt-library/" : "/en/prompt-library/");
const pUrl = (lang, id) => (lang === "vi" ? `/p/${id}/` : `/en/p/${id}/`);
const plSource = Object.fromEntries(PL.sources.map((x) => [x.id, x]));
// Preview videos made by tools/prompt-previews/*.mjs (rendered from the author's code, or the author's own film).
const PLPREV = existsSync(join(ROOT, "prompt-library", "previews.json")) ? JSON.parse(readFileSync(join(ROOT, "prompt-library", "previews.json"), "utf8")) : {};
if (existsSync(join(ROOT, "prompt-library", "media"))) cpSync(join(ROOT, "prompt-library", "media"), join(OUT, "prompt-library", "media"), { recursive: true });
const plPreview = (id) => { const v = PLPREV[id]; return v ? { video: abs(`/prompt-library/${v.video}`), poster: abs(`/prompt-library/${v.poster}`), width: v.width, height: v.height, duration_s: v.duration_s, ...(v.film_s ? { film_s: v.film_s } : {}), ...(v.key_frames ? { key_frames: v.key_frames } : {}), made: v.how, credit: v.credit } : null; };
const plIndex = (it) => ({ id: it.id, title: it.title, summary: it.summary, source: it.source, license: it.license || plSource[it.source].license, lang: it.prompt.lang, has_vi: Boolean(it.prompt.vi), engines: it.engines, focus: it.focus, tags: it.tags || [], model: it.meta?.model ?? null, url: abs(pUrl("en", it.id)), json: abs(`/api/prompt-library/${it.id}.json`), source_url: it.source_url, preview: plPreview(it.id) });
if (PL.items.length) {
  write("api/prompt-library.json", JSON.stringify({ name: `${config.name.en}: motion prompt library`, url: abs(plUrl("en")), note: "Openly licensed prompts imported from other collections, each with its source link and licence; Vietnamese translations by Motion Cookbook under the same licence as the original.", sources: PL.sources.map(({ notes, ...x }) => x), count: PL.items.length, items: PL.items.map(plIndex) }, null, 2) + "\n");
  for (const it of PL.items) write(`api/prompt-library/${it.id}.json`, JSON.stringify({ ...it, license: it.license || plSource[it.source].license, attribution: plSource[it.source].attribution, source_info: { name: plSource[it.source].name, url: plSource[it.source].url, license_url: plSource[it.source].license_url }, motion: specOfPrompt(it), preview: plPreview(it.id) }, null, 2) + "\n");
  if (existsSync(join(ROOT, "prompt-library", "licenses"))) cpSync(join(ROOT, "prompt-library", "licenses"), join(OUT, "prompt-library", "licenses"), { recursive: true });
}
/** directory/inspiration.json, checked: a broken line stops the build. */
function inspiration() {
  const L = JSON.parse(readFileSync(join(ROOT, "directory", "inspiration.json"), "utf8")).items, seen = new Set(), two = (v) => typeof v?.vi === "string" && v.vi.trim() && typeof v?.en === "string" && v.en.trim();
  for (const x of L) {
    const bad = !/^\d{15,20}$/.test(x.id) ? "id" : seen.has(x.id) ? "id is there twice" : !/^\w{1,15}$/.test(x.by) ? "by" : !x.name ? "name" : !/^\d{4}-\d\d-\d\d$/.test(x.date) ? "date" : !["launch", "explain", "film", "reel", "web", "style", "guide"].includes(x.kind) ? "kind" : !["post", "reply", "none", "guide"].includes(x.at) ? "at"
      : !/^(Opus|Fable|Sonnet|Haiku|GPT|Gemini|Grok)\b/.test(x.model || "") ? "model" : x.img && !/^https:\/\/pbs\.twimg\.com\/[\w/.-]+$/.test(x.img) ? "img" : !two(x.title) ? "title" : !two(x.why) ? "why" : x.prompt ? (two(x.prompt) ? "" : "prompt") : x.kind === "guide" ? "" : "prompt";
    if (bad) throw new Error(`directory/inspiration.json, ${x.id}: ${bad}`);
    seen.add(x.id);
  }
  return L;
}
const dirApi = (d) => ({ ...d, license_group: licenseGroup(d.license) });
for (const k of KINDS) write(`api/${k}.json`, JSON.stringify({ name: `${config.name.en}: ${k === "skills" ? "motion skills" : "motion prompt collections"}`, url: abs(dirUrl("en", k)), note: "Third-party items. Motion Cookbook links to them and describes them in its own words; their content belongs to their authors.", count: DIR[k].length, items: DIR[k].map(dirApi) }, null, 2) + "\n");
// Motion made from prompts, found on X: the link to each post, its maker, date and model, our own note and our own prompt. X shows the picture and plays the video.
write("api/inspiration.json", JSON.stringify({ name: `${config.name.en}: inspiration`, url: abs(routeOf("inspiration", "en")), note: "Posts and videos belong to their makers and are shown by X; only links are kept here. The notes and prompts are written by Motion Cookbook and are not the makers' own prompts.", items: inspiration() }, null, 2) + "\n");
// What the page needs to draw its cards. The notes and prompts (api/inspiration.json, five times as big) come after the first cards are on screen.
write("api/inspiration-list.json", JSON.stringify({ items: inspiration().map(({ why, prompt, ...x }) => ({ ...x, has: !!prompt })) }) + "\n");
// Remotion Element library: a gallery page without payloads (per Remotion's docs) and a Markdown index for agents.
if (relements.length) write("elements/llms.txt", `# ${config.name.en}: Remotion Elements

> ${relements.length} Remotion Elements for product videos. Every one renders in Vietnamese and English (the \`lang\` prop), is checked on every build, and has a HyperFrames twin. Code ${[...new Set(relements.map((a) => a.license))].join(", ")}; Remotion itself needs a Company License for companies of 4 or more people (${REMOTION_LICENSE_URL}).

Add the library to Remotion Studio: \`npx remotion elements add-library ${abs("/en/elements/")}\`
Install one Element: \`npx remotion elements use <Element page> --composition <YourComposition>\`

${relements.map((a) => `- [${a.title.en}](${abs(`/install/${a.id}.md`)}): ${a.summary.en}\n  Element page: ${abs(pageUrl("en", a.id))}`).join("\n")}
`);
write("api/catalog.json", JSON.stringify({
  name: "motion-cookbook", url: abs("/"), generated_at: new Date().toISOString(), count: api.length,
  endpoints: { entry: abs("/api/entries/{id}.json"), registry: abs("/r/registry.json"), remotion_element: abs("/r/elements/{id}.json"), install: abs("/install/{id}.md"), llms: abs("/llms.txt") },
  items: api.map((a) => ({ id: a.id, url: a.url, kind: a.kind, title: a.title, summary: a.summary, video_type: a.video_type, tags: a.tags, engine: a.engine, engine_version: a.engine_version, same_brief: a.same_brief, format: a.format, languages: a.languages, license: a.license, relationship: a.relationship, model: a.made_by?.model ?? null, poster: a.preview.en.poster, entry_json: abs(`/api/entries/${a.id}.json`), install_md: abs(`/install/${a.id}.md`), checked_at: a.verification?.checked_at, status: a.verification?.status })),
}, null, 2) + "\n");

// ---------- install.md + llms ----------
function installMd(a) {
  return `# ${a.title.en} (\`${a.id}\`)

${a.summary.en}

- Page: ${a.url.en} (Tiếng Việt: ${a.url.vi})
- Engine: ${a.engine} ${a.engine_version}${a.libraries.length ? ` · ${a.libraries.join(", ")}` : ""}
- Format: ${a.format.width}×${a.format.height}, ${a.format.fps} fps, ${a.format.duration_s} s
- Languages: ${a.languages.join(", ")} (switch with the \`lang\` variable)
- Licence: ${a.license}${a.relationship !== "original" ? ` · ${a.relationship} from ${a.upstream?.url ?? ""}` : ""}
- Preview: ${a.preview.en.video}
- Verified ${a.verification?.checked_at}: ${a.verification?.check_tool ?? "hyperframes check"} ${a.verification?.check?.ok ? "ok" : "failed"}, render vi/en ok, clip probe ${probeText(a.verification, "clip_probe")}, mount probe ${probeText(a.verification, "mount_probe")}${a.same_brief.length ? `\n- Same brief on another engine: ${a.same_brief.map((o) => abs(`/install/${o}.md`)).join(", ")}` : ""}
${a.engine === "remotion" ? remotionInstallMd(a) : a.engine === "fframes" ? fframesInstallMd(a) : hyperframesInstallMd(a)}
## Beats

${a.beats.map((b) => `- ${b.at} s: ${b.en}`).join("\n")}

## Remix prompt (makes something like it; the files above are the exact version)

${a.prompt.en}

## Files

${a.install.files.map((f) => `- ${f.url}`).join("\n")}
`;
}
function remotionInstallMd(a) {
  const vars = a.variables.map((v) => `| \`${v.id}\` | ${v.type}${v.options ? ` (${v.options.join(", ")})` : ""} | \`${JSON.stringify(v.default)}\` | ${v.label.en} |`).join("\n");
  return `
Licence note: the code is ${a.license}, but it runs on Remotion, which has its own licence: free for individuals, organisations of up to 3 people and non-profits; companies of 4 or more need a Company License (${a.install.engine_license.url}).

## Option A: add it to a Remotion project as an Element

Needs Remotion 4.0.542 or later. Preview first, then install:

\`\`\`bash
${a.install.dry_run}
${a.install.use}
\`\`\`

It writes \`${a.id}.element.tsx\` next to the composition's component, installs missing packages (${a.libraries.join(", ") || "none"}) and inserts the Element at frame 0 in a \`<Sequence>\`. The payload is embedded in ${a.install.element_page} and also served at ${a.install.element_json}. Then set the props:

\`\`\`tsx
${a.install.jsx}
\`\`\`

## Option B: download the standalone project

\`\`\`bash
${a.install.zip_steps.join("\n")}
\`\`\`

## Props

| Prop | Type | Default | Meaning |
|---|---|---|---|
${vars}

Other text lives in the \`const COPY = { vi: {...}, en: {...} }\` table at the top of the component file: edit both languages there. The exit is timed from the end of the Sequence, so a longer Sequence holds the scene longer.
`;
}
/** A probe result for text: "12 px", or "not applicable (reason)" for engines it does not apply to. */
function probeText(v, key) {
  const na = v?.probes_not_applicable?.[key];
  return na ? `not applicable (${na.replace(/\.$/, "")})` : `${v?.[`${key}_strong_pixels`]} px`;
}
function fframesInstallMd(a) {
  const vars = a.variables.map((v) => `| \`--${v.id}\` | ${v.type}${v.options ? ` (${v.options.join(", ")})` : ""} | \`${JSON.stringify(v.default)}\` | ${v.label.en} |`).join("\n");
  const p = a.install.prerequisites;
  return `
A Rust crate for fframes ${a.engine_version} (${FFRAMES_URL}, MIT). It renders with Skia on the GPU (Metal on macOS, Vulkan on Linux) and encodes H.264 with FFmpeg; there is no block or component to mount in another project.

## Prerequisites

Rust (${p.rust}), then the system libraries FFmpeg links against:

\`\`\`bash
# macOS
${p.macos}
# Debian / Ubuntu (24.04: run cargo with FFMPEG_FORCE_BUILD=1)
${p.debian}
# Arch
${p.arch}
\`\`\`

The first build downloads prebuilt Skia and FFmpeg libraries (macOS and Linux, arm64 and x86_64) and takes a few minutes; later builds take seconds.

## Download, render, preview

\`\`\`bash
${a.install.zip_steps.join("\n")}
\`\`\`

\`preview\` opens a real-time window; right-click the picture to leave a review comment (\`preview --json\` prints each one as a JSON line for an agent). \`cargo run --release -- inspect\` reports missing fonts, font fallbacks and clipped text without rendering.

With your own values:

\`\`\`bash
${a.install.render}
\`\`\`

## Flags

| Flag | Type | Default | Meaning |
|---|---|---|---|
${vars}

Other text lives in the \`VI\` and \`EN\` copy tables in \`src/lib.rs\`: edit both languages there. Fonts are the TTF files in \`media/\`.
`;
}
function hyperframesInstallMd(a) {
  const vars = a.variables.map((v) => `| \`${v.id}\` | ${v.type}${v.options ? ` (${v.options.join(", ")})` : ""} | \`${JSON.stringify(v.default)}\` | ${v.label.en} |`).join("\n");
  return `
## Option A: add it to a HyperFrames project

No project yet, or putting several entries in one video: start from ${abs("/dl/starter.zip")}. It has the registry set and an empty root composition that explains where scenes go.

1. In the project's \`hyperframes.json\`, set \`"registry": "${a.install.registry}"\`. The field takes one registry; set it back to \`https://raw.githubusercontent.com/heygen-com/hyperframes/main/registry\` for HeyGen's own blocks.
2. Run \`${a.install.add}\`. It writes \`compositions/${a.id}.html\` and the files under \`assets/\`.
3. Mount it inside your root composition and set the variables you need:

\`\`\`html
${a.install.mount_snippet}
\`\`\`

## Option B: download the standalone project

\`\`\`bash
${a.install.zip_steps.join("\n")}
\`\`\`

## Variables

| Variable | Type | Default | Meaning |
|---|---|---|---|
${vars}

Other text lives in the \`const COPY = { vi: {...}, en: {...} }\` table in the composition's script: edit both languages there. Render with \`--strict-variables\` so an unknown variable fails instead of being ignored.
`;
}
for (const a of api) write(`install/${a.id}.md`, installMd(a));

write("llms.txt", `# ${config.name.en}

> ${config.tagline.en} Every entry renders in Vietnamese and English from one composition (HyperFrames, or Remotion or fframes for entries marked so), and is checked on every build (layout or strict types or fframes inspect, baseline frames, cut-diacritic probe, mounted-block probe; the two probes do not apply to fframes and say so). Some briefs exist on several engines: see "same_brief" in the JSON and ${abs("/en/compare/")}.

How to use it as an agent:
- List entries: ${abs("/api/catalog.json")}
- One entry, with install steps, variables, beats and the remix prompt: ${abs("/api/entries/{id}.json")} or ${abs("/install/{id}.md")}
- Install into a HyperFrames project: set \`"registry": "${abs("/r")}"\` in hyperframes.json, then \`npx --yes ${HF} add <id> --no-clipboard\`
- No project yet, or several scenes in one video: start from ${abs("/dl/starter.zip")} (registry preset, root composition with instructions), add each entry, and paste its mount snippet with its own data-start
- Remotion Element library: ${abs("/en/elements/")} (Markdown index ${abs("/elements/llms.txt")}); add it to Remotion Studio with \`npx remotion elements add-library ${abs("/en/elements/")}\`
- Remotion entries (engine "remotion"): \`npx remotion elements use ${abs("/en/e/{id}/")} --composition <YourComposition>\` installs the component as a Remotion Element (Remotion ≥ 4.0.542). Remotion has its own licence: companies of 4 or more people need a Company License (${REMOTION_LICENSE_URL}).
- fframes entries (engine "fframes", Rust, MIT): ${abs("/dl/{id}.zip")} is a Rust crate. Install Rust and the FFmpeg system libraries (\`${FFRAMES_PREREQS.macos}\` on macOS; Linux lines in install/{id}.md), then \`cargo run --release -- render --lang vi -o out.mp4\` or \`cargo run --release -- preview\`. The entry's variables are command-line flags (\`--lang\`, \`--product\`, ...).
- One entry as a standalone video: ${abs("/dl/{id}.zip")} (HyperFrames project, a Remotion project: npm install, then npx remotion render, or an fframes crate: cargo run --release -- render)
- Everything in one file: ${abs("/llms-full.txt")}

## Prompt library (openly licensed, with Vietnamese translations)

- ${PL.items.length} motion prompts from ${PL.sources.length} openly licensed collections (${PL.sources.map((x) => `${x.name}, ${x.license}`).join("; ")}), each with its original text, a Vietnamese translation and its source link: ${abs(plUrl("en"))}; index JSON ${abs("/api/prompt-library.json")}; one prompt ${abs("/api/prompt-library/{id}.json")}

## Directory (third-party, links only)

- Motion skills, plugins and MCP servers for coding agents (${DIR.skills.length}): ${abs(dirUrl("en", "skills"))}, JSON ${abs("/api/skills.json")}
- Motion prompt collections and galleries (${DIR.prompts.length}): ${abs(dirUrl("en", "prompts"))}, JSON ${abs("/api/prompts.json")}

${DIR.skills.map((d) => `- [${d.name}](${d.url}) (skill; ${d.agents.join(", ")}; ${d.engines.join(", ")}; ${d.license})${d.install ? `: \`${d.install}\`` : ""}. ${d.summary.en}`).join("\n")}
${DIR.prompts.map((d) => `- [${d.name}](${d.url}) (prompt collection; ${d.size || ""}; ${d.license}). ${d.summary.en}`).join("\n")}

## Entries

${api.map((a) => `- [${a.title.en}](${abs(`/install/${a.id}.md`)}): ${a.summary.en} (${a.engine}; ${a.video_type.join(", ")}; ${a.format.width}×${a.format.height}, ${a.format.duration_s} s; ${a.license})`).join("\n")}

## Optional

- [Vietnamese typography and block-safe rules](${config.repoUrl ? `${config.repoUrl}/blob/main/AUTHORING.md` : abs("/AUTHORING.md")})
- [HyperFrames registry index](${abs("/r/registry.json")})
`);
cpSync(join(ROOT, "AUTHORING.md"), join(OUT, "AUTHORING.md"));
const LOGOS = new Set(readdirSync(join(ROOT, "web", "logos")).filter((f) => /\.(svg|webp)$/.test(f)).map((f) => f.replace(/\.\w+$/, "")));
cpSync(join(ROOT, "web", "logos"), join(OUT, "assets", "logos"), { recursive: true, filter: (p) => !p.endsWith(".md") });
cpSync(join(ROOT, "web", "films"), join(OUT, "assets", "films"), { recursive: true });
cpSync(join(ROOT, "web", "brand"), join(OUT, "assets", "brand"), { recursive: true });
for (const f of HERO_FILES) cpSync(join(ROOT, "web", "hero", f), join(OUT, "assets", "hero", f));
cpSync(join(ROOT, "schema"), join(OUT, "schema"), { recursive: true });
write("llms-full.txt", `# ${config.name.en}: full text\n\n${config.tagline.en}\n\n` + api.map(installMd).join("\n---\n\n"));
write("robots.txt", `User-agent: *\nAllow: /\nSitemap: ${abs("/sitemap.xml")}\n`);
write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${LANGS.map((l) => `  <url><loc>${abs(pageUrl(l))}</loc>${LANGS.map((o) => `<xhtml:link rel="alternate" hreflang="${o}" href="${abs(pageUrl(o))}"/>`).join("")}</url>`).join("\n")}
${PL.items.length ? [plUrl, ...PL.items.map((it) => (l) => pUrl(l, it.id))].flatMap((u) => LANGS.map((l) => `  <url><loc>${abs(u(l))}</loc>${LANGS.map((o) => `<xhtml:link rel="alternate" hreflang="${o}" href="${abs(u(o))}"/>`).join("")}</url>`)).join("\n") : ""}
${KINDS.filter((k) => DIR[k].length).flatMap((k) => LANGS.map((l) => `  <url><loc>${abs(dirUrl(l, k))}</loc>${LANGS.map((o) => `<xhtml:link rel="alternate" hreflang="${o}" href="${abs(dirUrl(o, k))}"/>`).join("")}</url>`)).join("\n")}
${["recipes", "principles", "inspiration", "agents", "record", "about"].flatMap((k) => LANGS.map((l) => `  <url><loc>${abs(routeOf(k, l))}</loc>${LANGS.map((o) => `<xhtml:link rel="alternate" hreflang="${o}" href="${abs(routeOf(k, o))}"/>`).join("")}</url>`)).join("\n")}
${pairs.length ? LANGS.map((l) => `  <url><loc>${abs(compareUrl(l))}</loc>${LANGS.map((o) => `<xhtml:link rel="alternate" hreflang="${o}" href="${abs(compareUrl(o))}"/>`).join("")}</url>`).join("\n") : ""}
${api.flatMap((a) => LANGS.map((l) => `  <url><loc>${abs(pageUrl(l, a.id))}</loc>${LANGS.map((o) => `<xhtml:link rel="alternate" hreflang="${o}" href="${abs(pageUrl(o, a.id))}"/>`).join("")}
    <video:video><video:thumbnail_loc>${a.preview[l].poster}</video:thumbnail_loc><video:title>${esc(a.title[l])}</video:title><video:description>${esc(a.summary[l])}</video:description><video:content_loc>${a.preview[l].video}</video:content_loc><video:duration>${Math.round(a.format.duration_s)}</video:duration></video:video>
  </url>`)).join("\n")}
</urlset>
`);

// ---------- HTML: fonts (pages themselves come from tools/web.mjs) ----------
const fontFace = `<link rel="preload" href="${href("/assets/fonts/be-vietnam-pro-vietnamese-400-normal.woff2")}" as="font" type="font/woff2" crossorigin>`;
mkdirSync(join(OUT, "assets/fonts"), { recursive: true });
// The site uses the woff2 subsets; the TTFs in shared/fonts are for fframes entries (media/).
for (const f of readdirSync(join(ROOT, "shared/fonts")).filter((f) => /\.(woff2|txt)$/.test(f))) cpSync(join(ROOT, "shared/fonts", f), join(OUT, "assets/fonts", f));
const faces = ["400", "600", "800"].flatMap((w) => [
  `@font-face{font-family:"Be Vietnam Pro";font-weight:${w};font-display:swap;src:url(${href(`/assets/fonts/be-vietnam-pro-latin-${w}-normal.woff2`)}) format("woff2");unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}`,
  `@font-face{font-family:"Be Vietnam Pro";font-weight:${w};font-display:swap;src:url(${href(`/assets/fonts/be-vietnam-pro-vietnamese-${w}-normal.woff2`)}) format("woff2");unicode-range:U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB}`,
]).join("");

const pick = (o, lang) => (o && (o[lang] || o.en)) || "";

// ---------- Engine comparison data (read by the /compare/ page from <template id="cmp-data">) ----------
const CT = {
  vi: { renderTime: "Render (vi)", fileSize: "MP4 (vi)", codeSize: "Mã nguồn", installVia: "Cài bằng", lines: "dòng", similarity: "Độ giống khung poster (SSIM)", similarityTo: "Độ giống khung poster so với HyperFrames (SSIM)" },
  en: { renderTime: "Render (vi)", fileSize: "MP4 (vi)", codeSize: "Source", installVia: "Install with", lines: "lines", similarity: "Poster frame similarity (SSIM)", similarityTo: "Poster frame similarity to HyperFrames (SSIM)" },
};
function ssimOf(a, b) {
  const r = spawnSync("ffmpeg", ["-i", a, "-i", b, "-lavfi", "ssim", "-f", "null", "-"], { encoding: "utf8" });
  return Number((r.stderr || "").match(/All:([0-9.]+)/)?.[1] ?? NaN);
}
const mb = (bytes) => `${(bytes / 1048576).toFixed(2)} MB`;
// Links here are root-relative without the site base: the page script adds it.
function pairBlock(lang, ids) {
  const t = CT[lang];
  const ORDER = ["hyperframes", "remotion", "fframes"]; // the original brief first
  const rank = (x) => (ORDER.includes(x.e.engine) ? ORDER.indexOf(x.e.engine) : ORDER.length);
  const xs = ids.map((i) => byId[i]).sort((p, q) => rank(p) - rank(q) || p.e.engine.localeCompare(q.e.engine));
  const sim = xs.length === 2 ? ssimOf(join(DIST, xs[0].e.id, `poster-${lang}.jpg`), join(DIST, xs[1].e.id, `poster-${lang}.jpg`)) : NaN;
  const ref = xs.length > 2 ? xs.find((x) => x.e.engine === "hyperframes") : null;
  const simTo = (x) => (x === ref ? "—" : ssimOf(join(DIST, x.e.id, `poster-${lang}.jpg`), join(DIST, ref.e.id, `poster-${lang}.jpg`)).toFixed(3));
  const source = (x) => x.demoFiles.find((f) => /\.(tsx|html)$/.test(f) || f === "src/lib.rs");
  const install = (x) => (x.e.engine === "remotion" ? "<code>remotion elements use</code>" : x.e.engine === "fframes" ? `<code>cargo run --release</code> (<a href="/dl/${x.e.id}.zip">crate</a>)` : "<code>hyperframes add</code>");
  const row = (label, f) => `<tr><td>${label}</td>${xs.map((x) => `<td>${f(x)}</td>`).join("")}</tr>`;
  return `<div class="pair">${xs.map((x) => `<figure><figcaption>${x.e.engine} ${x.e.engine_version}</figcaption></figure>`).join("")}</div>
<table><thead><tr><th></th>${xs.map((x) => `<th><a href="${pageUrl(lang, x.e.id)}">${x.e.engine}</a></th>`).join("")}</tr></thead><tbody>
${row(t.renderTime, (x) => `${x.v.render?.vi?.seconds ?? "—"} s`)}
${row(t.fileSize, (x) => mb(statSync(join(DIST, x.e.id, `${x.e.id}-vi.mp4`)).size))}
${row(t.codeSize, (x) => `${x.sourceLines} ${t.lines} · <a href="/src/${x.e.id}/demo/${source(x)}">${esc(source(x))}</a>`)}
${row(t.installVia, install)}
${isNaN(sim) ? "" : `<tr><td>${t.similarity}</td><td colspan="${xs.length}">${sim.toFixed(3)}</td></tr>`}${ref ? `\n${row(t.similarityTo, simTo)}` : ""}
</tbody></table>`;
}
const cmpData = (lang) => `<template id="cmp-data">${pairs.map((ids) => `<section class="cmp"><h2>${esc(byId[ids[0]].e.title[lang])}</h2>${pairBlock(lang, ids)}</section>`).join("\n")}</template>`;

// ---------- HTML pages (design D, from web/templates via tools/web.mjs) ----------
{
  const PREV = existsSync(join(ROOT, "directory", "previews.json")) ? JSON.parse(readFileSync(join(ROOT, "directory", "previews.json"), "utf8")) : {};
  const build = new Date().toISOString().slice(0, 10);
  const fontCss = faces;
  const page = buildWeb({
    root: ROOT, write, href, abs, config, LANGS, build, fontCss, fontPreload: fontFace,
    colImages: Object.fromEntries(DIR.prompts.filter((d) => PREV[d.id]?.file).map((d) => [d.id, [PREV[d.id].source, PREV[d.id].credit, PREV[d.id].fetched]])),
    thumbs: Object.keys(PREV).filter((k) => PREV[k]?.file).sort(),
    // First engine of each directory item: a generated cover takes its tint from it.
    // Real logos on the covers of items without an image: the tools a skill works with, the model a collection is about.
    coverMarks: Object.fromEntries([...DIR.skills.map((d) => [d, false]), ...DIR.prompts.map((d) => [d, true])].filter(([d]) => !PREV[d.id]?.file).map(([d, collection]) => {
      const named = [[/cinema4d/, "cinema4d"], [/spine/, "spine"], [/davinci/, "davinci"]].find(([re]) => re.test(d.id))?.[1];
      const about = `${d.id} ${d.name} ${(d.models || []).join(" ")}`, model = collection && (/claude|opus/i.test(about) ? "claude" : /gpt|astra/i.test(about) ? "openai" : "");
      const tools = d.engines?.[0] === "mixed" ? [] : (d.engines || []).filter((e) => LOGOS.has(e)).slice(0, 3);
      return [d.id, named ? [named] : model ? [model] : tools.length ? tools : !collection && d.agents?.includes("claude-code") ? ["claude"] : []];
    }).filter(([, m]) => m.length)),
    coverEngines: Object.fromEntries([...DIR.skills, ...DIR.prompts].map((d) => [d.id, d.engines?.[0] || ""])),
    defaultPromptId: PL.items.find((it) => PLPREV[it.id])?.id || PL.items[0]?.id,
    defaultRecipeId: api.find((a) => a.id === "kinetic-title") ? "kinetic-title" : api[0].id,
  });
  const W = (name, lang, opts) => { const out = routeOf(name, lang, opts.id); write(out.endsWith("/") ? `${out.slice(1)}index.html` : out.slice(1), page(name, lang, opts)); };
  const name = config.name;
  const H = {
    index: { vi: [`${name.vi}: trọn bộ công thức motion, không giấu một dòng`, config.tagline.vi], en: [`${name.en}: full motion recipes, not a line hidden`, config.tagline.en] },
    "prompt-library": { vi: [`Mẫu video và hiệu ứng web · ${name.vi}`, `${api.length} công thức video và ${PL.items.length} prompt motion miễn phí. Chọn mẫu, điền nội dung của bạn, dán vào trợ lý AI. Ghi rõ nguồn và giấy phép.`], en: [`Video templates and web effects · ${name.en}`, `${api.length} video recipes and ${PL.items.length} motion prompts, free. Pick one, fill in your content, paste it into your AI assistant. Sources and licences included.`] },
    skills: { vi: [`Skill cho trợ lý AI · ${name.vi}`, `${DIR.skills.length} skill, plugin và MCP server giúp agent làm hoạt hình, video và motion bằng code.`], en: [`Skills for your AI assistant · ${name.en}`, `${DIR.skills.length} skills, plugins and MCP servers that teach coding agents animation, video and motion in code.`] },
    collections: { vi: [`Nơi tìm thêm · ${name.vi}`, `${DIR.prompts.length} thư viện video, kho GitHub và bộ template prompt motion do người khác tuyển chọn.`], en: [`More sources · ${name.en}`, `${DIR.prompts.length} video galleries, GitHub repos and template packs of motion prompts curated by others.`] },
    recipes: { vi: [`Công thức video · ${name.vi}`, `${api.length} công thức video do Motion Cookbook viết và render, có demo tiếng Việt và tiếng Anh, cài bằng một lệnh.`], en: [`Video recipes · ${name.en}`, `${api.length} video recipes written and rendered by Motion Cookbook, with Vietnamese and English demos, installable with one command.`] },
    compare: { vi: [`So sánh công cụ dựng video · ${name.vi}`, "Cùng một brief dựng trên HyperFrames, Remotion và fframes, render từ mã trong thư viện."], en: [`Compare video tools · ${name.en}`, "The same brief built on HyperFrames, Remotion and fframes, rendered from the code in this library."] },
    agents: { vi: [`Cách dùng · ${name.vi}`, "Ba bước cho người mới: chọn mẫu, điền nội dung, dán vào trợ lý AI. Cài plugin Claude Code, MCP server, llms.txt và JSON API để agent tìm prompt, skill và công thức motion."], en: [`How to use · ${name.en}`, "Three steps for newcomers: pick a template, fill in your content, paste it into an AI assistant. The Claude Code plugin, MCP server, llms.txt and JSON API that let agents find motion prompts, skills and recipes."] },
    principles: { vi: [`Nguyên lý chuyển động · ${name.vi}`, "Easing, lấy đà, vượt đà, co giãn, so le, dư âm, nhịp nghỉ: mỗi nguyên lý có hình so sánh chạy được, con số để bắt đầu và cách làm trong After Effects."], en: [`Motion principles · ${name.en}`, "Easing, anticipation, overshoot, squash and stretch, stagger, follow-through, holds: each with a live comparison, numbers to start from and how to do it in After Effects."] },
    record: { vi: [`Quay HTML thành video · ${name.vi}`, "Chọn một file HTML, bấm quay, nhận file video để đăng Facebook, TikTok. Chạy ngay trong trình duyệt, file không rời máy bạn."], en: [`Record HTML as a video · ${name.en}`, "Choose an HTML file, press record and get a video you can post. It runs in your browser and the file never leaves your computer."] },
    inspiration: { vi: [`Cảm hứng từ prompt · ${name.vi}`, "Video, showreel và cảnh 3D làm bằng Opus 5.6, GPT-6.3 Astra và Opus 5.5 từ prompt: có tên tác giả, model, ngày đăng, link bài gốc trên X và một prompt để bạn thử."], en: [`Inspired by prompts · ${name.en}`, "Videos, showreels and 3D scenes made from prompts with Opus 5.6, GPT-6.3 Astra and Opus 5.5: author, model, date, a link to the original X post and a prompt to try."] },
    saved: { vi: [`Mẫu đã lưu · ${name.vi}`, "Các mẫu bạn đã lưu trong trình duyệt này, gom thành bộ và chia sẻ bằng một đường link."], en: [`Saved templates · ${name.en}`, "Templates saved in this browser, grouped into collections you can share with one link."] },
    about: { vi: [`Giới thiệu, phương pháp, nguồn và giấy phép · ${name.vi}`, "Motion Cookbook thu thập prompt thế nào, làm video xem trước ra sao, và mỗi phần thuộc giấy phép nào."], en: [`About, method, sources and licences · ${name.en}`, "How Motion Cookbook gathers prompts, how the preview videos are made, and which licence covers each part."] },
  };
  const site = { "@type": "WebSite", name: name.en, url: abs("/") };
  for (const lang of LANGS) {
    for (const k of Object.keys(H)) {
      if (k === "compare" && !pairs.length) continue;
      const [title, description] = H[k][lang];
      W(k, lang, { title, description, noindex: k === "saved", ...(k === "principles" ? { pre: { "pr-body": principlesHTML(lang, (key) => { const id = key.slice(2); if (key[0] === "e") { const a = api.find((x) => x.id === id); return a && { title: a.title[lang], poster: a.preview[lang].poster, href: href(routeOf("recipe", lang, id)) }; } const it = PL.items.find((x) => x.id === id), pv = plPreview(id); return it && pv && { title: pick(it.title, lang), poster: pv.poster, href: href(routeOf("prompt", lang, id)) }; }, href(routeOf("prompt-library", lang)) + "?get=fx") } } : {}), extra: k === "compare" ? cmpData(lang) : "", jsonld: { "@context": "https://schema.org", ...(k === "index" ? site : { "@type": "CollectionPage", name: title, description, isPartOf: site }) } });
    }
    for (const it of PL.items) {
      const src = plSource[it.source], lic = it.license || src.license, pv = plPreview(it.id);
      const title = pick(it.title, lang), summary = pick(it.summary, lang);
      const text = (lang === "vi" && it.prompt.vi) || it.prompt.orig || it.prompt.vi || "";
      W("prompt", lang, {
        id: it.id, title: `${title} · ${lang === "vi" ? "Prompt motion" : "Motion prompt"} · ${name[lang]}`, description: summary, image: pv?.poster,
        jsonld: { "@context": "https://schema.org", "@type": "CreativeWork", name: title, description: summary, inLanguage: lang, license: src.license_url || lic, author: src.attribution, isBasedOn: it.source_url, isPartOf: site, ...(pv ? { video: { "@type": "VideoObject", name: title, description: summary, thumbnailUrl: pv.poster, contentUrl: pv.video, uploadDate: build } } : {}) },
        pre: { detail: `<article class="pre"><h1>${esc(title)}</h1>${pv ? `<img src="${esc(pv.poster)}" alt="" width="${pv.width}" height="${pv.height}">` : ""}<p>${esc(summary)}</p><p>${esc(src.name)} · ${esc(lic)} · <a href="${esc(it.source_url)}">${lang === "vi" ? "Nguồn" : "Source"}</a></p><pre>${esc(text)}</pre></article>` },
      });
    }
    for (const a of api) {
      W("recipe", lang, {
        id: a.id, title: `${a.title[lang]} · ${lang === "vi" ? "Công thức video" : "Video recipe"} · ${name[lang]}`, description: a.summary[lang], image: a.preview[lang].poster,
        jsonld: { "@context": "https://schema.org", "@type": "VideoObject", name: a.title[lang], description: a.summary[lang], thumbnailUrl: a.preview[lang].poster, contentUrl: a.preview[lang].video, duration: iso(a.format.duration_s), uploadDate: build, license: SPDX_URL(a.license), isPartOf: site },
        // `npx remotion elements use <page>` reads this script; without it the command finds no Element.
        head: byId[a.id].elementHtml ? `\n<script type="application/vnd.remotion.element+json">${byId[a.id].elementHtml[lang]}</script>` : "",
        pre: { detail: `<article class="pre"><h1>${esc(a.title[lang])}</h1><p>${esc(a.summary[lang])}</p><p><a href="${href(`/install/${a.id}.md`)}">install/${a.id}.md</a> · ${esc(a.license)}</p></article>` },
      });
    }
    // Old URL: Remotion Elements now live in the recipes page.
    if (relements.length) { const to = href(routeOf("recipes", lang)) + "?view=elements"; write(`${elementsUrl(lang).slice(1)}index.html`, `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><title>Remotion Elements · ${esc(name[lang])}</title><link rel="canonical" href="${abs(routeOf("recipes", lang))}"><meta http-equiv="refresh" content="0; url=${to}"></head><body><a href="${to}">Remotion Elements</a></body></html>\n`); }
  }
  W("404", "vi", { title: `404 · ${name.vi}`, description: config.tagline.vi, noindex: true });
}

// The plugin points at this site: its MCP config and the skill's fallback URL follow SITE_URL.
const PLUGIN = join(ROOT, "plugins", "motion-cookbook");
writeFileSync(join(PLUGIN, ".mcp.json"), JSON.stringify({ mcpServers: { "motion-cookbook": { command: "node", args: ["${CLAUDE_PLUGIN_ROOT}/mcp/server.mjs"], env: { MOTION_COOKBOOK_URL: SITE } } } }, null, 2) + "\n");
const skillPath = join(PLUGIN, "skills", "motion-cookbook", "SKILL.md");
writeFileSync(skillPath, readFileSync(skillPath, "utf8").replace(/(<!-- library-url -->)[^<]*(<!-- \/library-url -->)/, `$1${SITE}$2`));

const size = spawnSync("du", ["-sh", OUT], { encoding: "utf8" }).stdout.split("\t")[0];
// Guard: `npx remotion elements use <recipe page>` needs the payload in every Remotion recipe page.
for (const x of entries.filter((x) => x.element)) for (const p of [`e/${x.e.id}`, `en/e/${x.e.id}`])
  if (!readFileSync(join(OUT, p, "index.html"), "utf8").includes('type="application/vnd.remotion.element+json"')) throw new Error(`${p}: Remotion Element payload missing`);
console.log(`site: ${api.length} entries (${api.filter((a) => a.engine === "remotion").length} Remotion, ${api.filter((a) => a.engine === "fframes").length} fframes), ${pairs.length} comparisons, directory ${DIR.skills.length} skills + ${DIR.prompts.length} prompt collections, prompt library ${PL.items.length} prompts, ${spawnSync("find", [OUT, "-name", "*.html", "-not", "-path", "*/src/*", "-not", "-path", "*/r/*"], { encoding: "utf8" }).stdout.trim().split("\n").length} pages, ${size} -> site/ (SITE_URL ${SITE})`);
