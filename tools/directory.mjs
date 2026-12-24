// The directory: third-party motion skills and prompt collections the library links to.
// Data lives in directory/skills.json and directory/prompts.json (arrays). Motion Cookbook only links to these
// items and describes them in its own words; it copies none of their content.
// Usage: node tools/directory.mjs   (validates both files, exits 1 on errors)
import { readFileSync, existsSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

export const ENUMS = {
  skillKinds: ["skill", "skill-pack", "plugin", "toolkit", "extension", "rules", "mcp"],
  promptKinds: ["gallery", "prompt-repo", "awesome-list", "template-pack", "marketplace", "newsletter", "showcase"],
  agents: ["claude-code", "claude-ai", "claude", "codex", "chatgpt", "gemini-cli", "gemini", "antigravity", "cursor", "windsurf", "kiro", "opencode", "copilot", "any-mcp-client", "any-agent-skills", "any"],
  engines: ["remotion", "hyperframes", "openmotion", "html-css", "gsap", "motion-dev", "three", "lottie", "rive", "manim", "motion-canvas", "revideo", "fframes", "after-effects", "premiere", "davinci", "blender", "ffmpeg", "capcut", "canvas", "svg", "unity", "genai-video", "mixed", "other"],
  focus: ["saas", "launch-video", "explainer", "kinetic-type", "charts", "captions", "ui-demo", "ui-animation", "3d", "logo", "social-vertical", "editing", "principles", "showreel", "genai-video", "general"],
  price: ["free", "freemium", "paid"],
  cautions: ["account", "cloud", "credits", "paid-app", "writes-app", "runs-code", "telemetry", "edits-config", "curl-sh", "name-clash", "bundles-others", "copyleft"],
};

const PERMISSIVE = /^(MIT|MIT-0|Apache-2\.0|BSD-[23]-Clause|ISC|0BSD|Unlicense|CC0-1\.0|CC-BY-4\.0|Zlib)$/;
const COPYLEFT = /^(A?GPL|LGPL|MPL|EPL|CC-BY-SA|CC-BY-NC)/;
/** Licence bucket used by the page filter: permissive, copyleft, none, other. */
export function licenseGroup(l) {
  if (!l || l === "none" || l === "NOASSERTION") return "none";
  if (PERMISSIVE.test(l)) return "permissive";
  if (COPYLEFT.test(l)) return "copyleft";
  return "other";
}

function check(item, i, kinds, file, ids, errors) {
  const at = `${file}[${i}]${item && item.id ? ` (${item.id})` : ""}`;
  const err = (m) => errors.push(`${at}: ${m}`);
  if (!item || typeof item !== "object") return err("not an object");
  if (!/^[a-z0-9][a-z0-9-]*$/.test(item.id || "")) err("id must be kebab-case");
  if (ids.has(item.id)) err("duplicate id");
  ids.add(item.id);
  if (!kinds.includes(item.kind)) err(`kind "${item.kind}" not in ${kinds.join(", ")}`);
  for (const k of ["name", "url", "author", "license", "notability", "checked"]) if (!item[k] || typeof item[k] !== "string") err(`missing ${k}`);
  if (item.url && !/^https:\/\//.test(item.url)) err("url must be https");
  if (item.repo != null && !/^[\w.-]+\/[\w.-]+$/.test(item.repo)) err("repo must be owner/name or null");
  for (const [k, list] of [["agents", ENUMS.agents], ["engines", ENUMS.engines], ["focus", ENUMS.focus]]) {
    if (!Array.isArray(item[k]) || !item[k].length) err(`${k} must be a non-empty array`);
    else for (const v of item[k]) if (!list.includes(v)) err(`${k}: unknown "${v}"`);
  }
  if (!ENUMS.price.includes(item.price)) err(`price "${item.price}"`);
  for (const lang of ["vi", "en"]) {
    const s = item.summary && item.summary[lang];
    if (!s || typeof s !== "string") err(`summary.${lang} missing`);
    else {
      if (s.length > 320) err(`summary.${lang} longer than 320 characters`);
      if (s !== s.normalize("NFC")) err(`summary.${lang} is not NFC`);
    }
  }
  if (item.cautions != null && (!Array.isArray(item.cautions) || item.cautions.some((c) => !ENUMS.cautions.includes(c)))) err(`cautions must be codes from ${ENUMS.cautions.join(", ")}`);
  if (item.install_by != null) {
    if (typeof item.install_by !== "object" || Array.isArray(item.install_by)) err("install_by must be an object {agent: command}");
    else for (const [a, c] of Object.entries(item.install_by)) if (!ENUMS.agents.includes(a) || typeof c !== "string" || !c) err(`install_by: bad entry "${a}"`);
  }
  if (item.featured != null && !(Number.isInteger(item.featured) && item.featured > 0)) err("featured must be a rank (1 = first)");
  if (item.stars != null && !Number.isInteger(item.stars)) err("stars must be an integer or null");
  if (item.last_update != null && !/^\d{4}-\d{2}-\d{2}$/.test(item.last_update)) err("last_update must be YYYY-MM-DD");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(item.checked || "")) err("checked must be YYYY-MM-DD");
}

export function loadDirectory(root) {
  const errors = [];
  const out = {};
  for (const [key, file, kinds] of [["skills", "skills.json", ENUMS.skillKinds], ["prompts", "prompts.json", ENUMS.promptKinds]]) {
    const p = join(root, "directory", file);
    if (!existsSync(p)) { out[key] = []; continue; }
    let data;
    try { data = JSON.parse(readFileSync(p, "utf8")); } catch (e) { errors.push(`directory/${file}: ${e.message}`); out[key] = []; continue; }
    if (!Array.isArray(data)) { errors.push(`directory/${file}: must be an array`); out[key] = []; continue; }
    const ids = new Set();
    data.forEach((item, i) => check(item, i, kinds, `directory/${file}`, ids, errors));
    out[key] = data;
  }
  return { ...out, errors };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const d = loadDirectory(root);
  for (const e of d.errors) console.log(`✗ ${e}`);
  console.log(`directory: ${d.skills.length} skills, ${d.prompts.length} prompt collections, ${d.errors.length} errors`);
  process.exit(d.errors.length ? 1 : 0);
}
