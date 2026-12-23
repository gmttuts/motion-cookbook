// The prompt library: openly licensed motion prompts imported from other collections, with Vietnamese translations.
// Data: prompt-library/<source>.json ({ source, items }), licence texts in prompt-library/licenses/<source>.txt,
// preview videos in prompt-library/media/ listed in prompt-library/previews.json.
// Only CC0-1.0, CC-BY-4.0, MIT and Apache-2.0 sources are allowed; each item keeps its source link and licence.
// Usage: node tools/prompt-library.mjs   (validates, exits 1 on errors; prints how many items still lack Vietnamese)
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

export const OPEN_LICENSES = ["CC0-1.0", "CC-BY-4.0", "MIT", "Apache-2.0"];
// Licences whose notice must travel with copies: a licences/<source>.txt file is required.
const NEEDS_TEXT = ["MIT", "Apache-2.0", "CC-BY-4.0"];
const ENGINES = ["html-css", "gsap", "three", "canvas", "svg", "remotion", "hyperframes", "motion-dev", "lottie", "manim", "blender", "cpp", "webgl", "other"];
const FOCUS = ["launch-video", "explainer", "kinetic-type", "charts", "captions", "ui-demo", "ui-animation", "3d", "logo", "social-vertical", "showreel", "background", "transition", "general"];

const nfcOk = (s) => typeof s === "string" && s === s.normalize("NFC");

export function loadPromptLibrary(root) {
  const dir = join(root, "prompt-library");
  const errors = [];
  const sources = [];
  const items = [];
  if (!existsSync(dir)) return { sources, items, errors };
  const ids = new Set();
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".json") && f !== "previews.json").sort()) {
    let data;
    try { data = JSON.parse(readFileSync(join(dir, f), "utf8")); } catch (e) { errors.push(`${f}: ${e.message}`); continue; }
    const s = data.source || {};
    const at = `prompt-library/${f}`;
    const err = (m) => errors.push(`${at}: ${m}`);
    for (const k of ["id", "name", "url", "author", "license", "license_url", "attribution"]) if (!s[k]) err(`source.${k} missing`);
    if (s.id && `${s.id}.json` !== f) err(`source.id "${s.id}" must match the file name`);
    if (!OPEN_LICENSES.includes(s.license)) err(`source.license "${s.license}" is not an open licence (${OPEN_LICENSES.join(", ")})`);
    if (NEEDS_TEXT.includes(s.license) && !existsSync(join(dir, "licenses", `${s.id}.txt`))) err(`licenses/${s.id}.txt missing (${s.license} notice must travel with the copies)`);
    if (!Array.isArray(data.items) || !data.items.length) { err("items must be a non-empty array"); continue; }
    sources.push({ ...s, count: data.items.length });
    data.items.forEach((it, i) => {
      const e = (m) => errors.push(`${at} items[${i}]${it && it.id ? ` (${it.id})` : ""}: ${m}`);
      if (!/^[a-z0-9][a-z0-9-]*$/.test(it.id || "")) e("id must be kebab-case");
      if (ids.has(it.id)) e("duplicate id across the library");
      ids.add(it.id);
      if (!it.title || !it.title.en) e("title.en missing");
      if (!it.summary || !it.summary.en) e("summary.en missing");
      if (!it.prompt || !it.prompt.orig || !String(it.prompt.orig).trim()) e("prompt.orig missing");
      if (!it.prompt || !it.prompt.lang) e("prompt.lang missing");
      if (!/^https:\/\//.test(it.source_url || "")) e("source_url must be https");
      if (it.license && it.license !== s.license && !OPEN_LICENSES.includes(it.license)) e(`license "${it.license}" is not open`);
      for (const [k, list] of [["engines", ENGINES], ["focus", FOCUS]]) {
        if (!Array.isArray(it[k])) e(`${k} must be an array`);
        else for (const v of it[k]) if (!list.includes(v)) e(`${k}: unknown "${v}"`);
      }
      for (const v of [it.title?.vi, it.summary?.vi, it.prompt?.vi, it.title?.en, it.summary?.en]) if (v != null && !nfcOk(v)) e("text is not NFC");
      items.push({ ...it, source: s.id });
    });
  }
  // previews.json: { <item id>: { video, poster, width, height, how, credit, ... } }, files under prompt-library/.
  const pf = join(dir, "previews.json");
  if (existsSync(pf)) {
    let pv = {};
    try { pv = JSON.parse(readFileSync(pf, "utf8")); } catch (e) { errors.push(`prompt-library/previews.json: ${e.message}`); }
    for (const [id, v] of Object.entries(pv)) {
      const at = `prompt-library/previews.json (${id})`;
      if (!ids.has(id)) errors.push(`${at}: no prompt with this id`);
      for (const k of ["video", "poster", "width", "height", "how", "credit", "from"]) if (v[k] == null) errors.push(`${at}: ${k} missing`);
      if (!["rendered", "author-film", "recorded-demo", "author-gif"].includes(v.how)) errors.push(`${at}: how must be rendered, author-film, recorded-demo or author-gif`);
      for (const k of ["video", "poster"]) if (v[k] && !existsSync(join(dir, v[k]))) errors.push(`${at}: ${v[k]} not found`);
    }
  }
  return { sources, items, errors };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const p = loadPromptLibrary(root);
  for (const e of p.errors) console.log(`✗ ${e}`);
  const noVi = p.items.filter((i) => !i.prompt?.vi || !i.title?.vi || !i.summary?.vi).length;
  console.log(`prompt library: ${p.sources.length} sources, ${p.items.length} prompts, ${noVi} without Vietnamese, ${p.errors.length} errors`);
  process.exit(p.errors.length ? 1 : 0);
}
