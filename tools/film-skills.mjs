// The eight film skills. Each one must work alone once installed, so what they share is copied into every folder.
//   node tools/film-skills.mjs          copies tools/film-skills/shared/ into each skill and checks all eight
//   node tools/film-skills.mjs --check  only checks; fails when a copy differs from the shared file (CI)
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), ".."), SHARED = join(ROOT, "tools/film-skills/shared"), SKILLS = join(ROOT, "plugins/motion-cookbook/skills");
export const FILM_SKILLS = ["launch-video", "saas-explainer", "knowledge-explainer", "showreel", "logo-animation", "brand-motion", "advert-video", "title-sequence"];
const walk = (d) => readdirSync(d).flatMap((f) => (f.startsWith(".") ? [] : statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));

export function filmSkills(check = false) {
  const errors = [], shared = walk(SHARED).map((f) => relative(SHARED, f)), T = JSON.parse(readFileSync(join(SHARED, "references/targets.json"), "utf8"));
  for (const id of FILM_SKILLS) {
    const dir = join(SKILLS, id), md = join(dir, "SKILL.md");
    if (!existsSync(md)) { errors.push(`${id}: no SKILL.md`); continue; }
    for (const f of shared) {
      const to = join(dir, f);
      if (check) { if (!existsSync(to) || readFileSync(to, "utf8") !== readFileSync(join(SHARED, f), "utf8")) errors.push(`${id}/${f}: differs from the shared file; run node tools/film-skills.mjs`); }
      else { mkdirSync(dirname(to), { recursive: true }); cpSync(join(SHARED, f), to); }
    }
    const s = readFileSync(md, "utf8"), fm = /^---\nname: (.+)\ndescription: (.+)\n(?:license: .+\n)?---\n/.exec(s);
    if (!fm) errors.push(`${id}: front matter must be name, description, license`);
    else { if (fm[1] !== id) errors.push(`${id}: name is ${fm[1]}`); if (fm[2].length > 1024) errors.push(`${id}: description over 1024 characters`); if (/^["']|: /.test(fm[2])) errors.push(`${id}: description needs quoting in YAML`); }
    if (s.split("\n").length > 500) errors.push(`${id}: SKILL.md over 500 lines`);
    for (const f of [md, ...walk(dir).filter((f) => f.endsWith(".md"))]) for (const m of readFileSync(f, "utf8").matchAll(/`((?:references|scripts)\/[\w./-]+)`/g)) if (!existsSync(join(dir, m[1]))) errors.push(`${id}: ${relative(dir, f)} names ${m[1]}, which is missing`);
    const type = /--type (\w+)/.exec(s)?.[1];
    if (!T.types[type]) errors.push(`${id}: measure type ${type} has no targets`);
  }
  if (errors.length) throw new Error(`film skills:\n  ${errors.join("\n  ")}`);
  return FILM_SKILLS.map((id) => ({ id, dir: join(SKILLS, id), files: walk(join(SKILLS, id)).map((f) => relative(join(SKILLS, id), f)) }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { const r = filmSkills(process.argv.includes("--check")); console.log(`film skills: ${r.length} ok (${r.map((x) => `${x.id} ${x.files.length} files`).join(", ")})`); } catch (e) { console.error(e.message); process.exit(1); }
}
