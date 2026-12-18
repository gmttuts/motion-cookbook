#!/usr/bin/env node
// Build the public site into site/ from entries/ and the renders in dist/.
//   SITE_URL=https://example.org node tools/site.mjs
// Output (all static):
//   index.html, en/index.html                 gallery (vi, en): search + filters
//   e/<id>/index.html, en/e/<id>/index.html   entry pages
//   media/<id>/...                            videos, posters, contact sheets
//   src/<id>/...                              the exact demo files, browsable
//   dl/<id>.zip                               the demo as a runnable HyperFrames project
//   r/registry.json, r/blocks/<id>/...        HyperFrames registry: `hyperframes add <id>`
//   api/catalog.json, api/entries/<id>.json   public JSON
//   install/<id>.md, llms.txt, llms-full.txt, sitemap.xml, robots.txt
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync, cpSync, readdirSync, statSync } from "node:fs";
import { join, dirname, resolve, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { listEntries } from "./validate.mjs";
import { blockHtml, assetFiles, declaredVariables, mountSnippet } from "./blockify.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DIST = join(ROOT, "dist");
const OUT = join(ROOT, "site");
const config = JSON.parse(readFileSync(join(ROOT, "site.config.json"), "utf8"));
const SITE = (process.env.SITE_URL || config.siteUrl).replace(/\/$/, "");
const BASE = new URL(SITE).pathname.replace(/\/$/, ""); // "" at a domain root, "/repo" on a project site
const HF = "hyperframes@0.10.46";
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
const SPDX_URL = (id) => `https://spdx.org/licenses/${id}.html`;

// ---------- text ----------
const T = {
  vi: {
    search: "Tìm theo tên, mô tả, thẻ…", all: "Tất cả", engine: "Engine", type: "Loại video", aspect: "Khung hình", duration: "Thời lượng",
    license: "Giấy phép", language: "Ngôn ngữ", results: "mục", none: "Không có mục nào khớp.", short: "≤ 5 s", medium: "5–8 s", long: "> 8 s",
    other: "English", otherHref: "/en/", home: "Thư viện", demo: "Demo", goodFit: "Hợp với", notFor: "Không hợp với", youBring: "Bạn cần mang",
    about: "Về mục này", whatYouSee: "Bạn thấy gì", whatToChange: "Đổi những gì", howBuilt: "Dựng thế nào", beats: "Nhịp theo thời gian",
    getIt: "Lấy mục này", exact: "Mã chính xác", exactNote: "Tái tạo đúng từng khung hình của demo.", remix: "Prompt remix",
    remixNote: "Dán cho agent của bạn để làm một bản tương tự với nội dung của bạn.", copy: "Chép", copied: "Đã chép",
    addTitle: "Cài vào dự án HyperFrames có sẵn", addNote: "Trỏ registry của dự án tới thư viện này, rồi cài. Trường registry chỉ nhận một địa chỉ: đổi lại về registry chính thức khi cần block của HeyGen.",
    mountNote: "Rồi gắn vào index.html của bạn (đổi giá trị biến tuỳ ý):",
    zipTitle: "Tải về dự án chạy được", zipNote: "Giải nén, xem trước và render:",
    files: "File", variables: "Biến", varId: "Biến", varType: "Kiểu", varDefault: "Mặc định", engineWhy: "Vì sao chọn engine này",
    provenance: "Nguồn gốc và giấy phép", relationship: { original: "Tự viết", adapted: "Phỏng theo", "vendored-unmodified": "Chép nguyên", linked: "Chỉ liên kết" },
    code: "Mã", fonts: "Font", images: "Ảnh", audio: "Âm thanh", footage: "Video nguồn", upstream: "Nguồn gốc", madeBy: "Làm bởi",
    verified: "Đã kiểm tra", checks: { check: "hyperframes check (vi + en)", baseline: "So baseline (SSIM thấp nhất)", clip: "Clip probe (dấu bị cắt)", mount: "Mount probe (khi gắn thành block)", render: "Thời gian render" },
    knownIssues: "Lưu ý", machine: "Cho agent", entryJson: "JSON của mục", installMd: "install.md", humanReview: "Chưa có người duyệt lời văn",
    prompt: { original: "prompt tự viết", "creator-as-posted": "prompt nguyên văn của tác giả", reconstructed: "prompt dựng lại" },
    agentsTitle: "Cho agent", agentsBody: "Mọi mục có JSON công khai, install.md, registry HyperFrames và MCP chỉ đọc.",
    copyNote: "Chữ còn lại nằm trong bảng COPY = { vi, en } ở script của composition: sửa cả hai ngôn ngữ ở đó. Render với --strict-variables để biến sai tên báo lỗi thay vì bị bỏ qua.",
    sample: "Thương hiệu \"Nhịp\" trong demo là hư cấu; số liệu và trích dẫn là nội dung mẫu.",
  },
  en: {
    search: "Search names, descriptions, tags…", all: "All", engine: "Engine", type: "Video type", aspect: "Aspect", duration: "Duration",
    license: "Licence", language: "Language", results: "entries", none: "No entries match.", short: "≤ 5 s", medium: "5–8 s", long: "> 8 s",
    other: "Tiếng Việt", otherHref: "/", home: "Library", demo: "Demo", goodFit: "Good for", notFor: "Not for", youBring: "You bring",
    about: "About", whatYouSee: "What you see", whatToChange: "What to change", howBuilt: "How it is built", beats: "Beats",
    getIt: "Get this entry", exact: "Exact code", exactNote: "Reproduces the demo frame for frame.", remix: "Remix prompt",
    remixNote: "Paste into your agent to make something like it with your own content.", copy: "Copy", copied: "Copied",
    addTitle: "Install into an existing HyperFrames project", addNote: "Point the project's registry at this library, then install. The registry field takes one address: switch it back to the official registry when you need HeyGen's blocks.",
    mountNote: "Then mount it in your index.html (change the variable values as you like):",
    zipTitle: "Download a runnable project", zipNote: "Unzip, preview and render:",
    files: "Files", variables: "Variables", varId: "Variable", varType: "Type", varDefault: "Default", engineWhy: "Why this engine",
    provenance: "Provenance and licence", relationship: { original: "Original", adapted: "Adapted", "vendored-unmodified": "Vendored", linked: "Linked only" },
    code: "Code", fonts: "Fonts", images: "Images", audio: "Audio", footage: "Footage", upstream: "Upstream", madeBy: "Made by",
    verified: "Verified", checks: { check: "hyperframes check (vi + en)", baseline: "Baseline (lowest SSIM)", clip: "Clip probe (cut marks)", mount: "Mount probe (as a block)", render: "Render time" },
    knownIssues: "Notes", machine: "For agents", entryJson: "Entry JSON", installMd: "install.md", humanReview: "Copy not yet reviewed by a person",
    prompt: { original: "original prompt", "creator-as-posted": "creator's prompt, verbatim", reconstructed: "reconstructed prompt" },
    agentsTitle: "For agents", agentsBody: "Every entry has public JSON, an install.md, a HyperFrames registry item and a read-only MCP.",
    copyNote: "Other text lives in the COPY = { vi, en } table in the composition's script: edit both languages there. Render with --strict-variables so a misspelt variable fails instead of being ignored.",
    sample: "The \"Nhịp\" brand in the demos is fictional; figures and quotes are sample content.",
  },
};
// Search ignores case and Vietnamese marks ("so" finds "số"); the page script folds the query the same way.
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
  const e = read(join(dir, "entry.json"));
  const v = existsSync(join(dir, "verification.json")) ? read(join(dir, "verification.json")) : null;
  const rendered = LANGS.every((l) => existsSync(join(DIST, id, `${id}-${l}.mp4`)));
  if (!v || v.status !== "ok" || !rendered) { console.warn(`skip ${id}: not built ok (status ${v?.status ?? "none"})`); continue; }
  entries.push({ e, v, dir, prompt: promptSections(readFileSync(join(dir, "prompt.md"), "utf8")), demoFiles: walk(join(dir, "demo")), report: existsSync(join(DIST, id, "report.json")) ? read(join(DIST, id, "report.json")) : null });
}
entries.sort((a, b) => a.e.id.localeCompare(b.e.id));

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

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
  cpSync(demo, stage, { recursive: true, filter: (p) => !/[/\\](\.hyperframes|renders|node_modules)$/.test(p) });
  for (const f of ["prompt.md", "NOTICE.md"]) if (existsSync(join(x.dir, f))) cpSync(join(x.dir, f), join(stage, f));
  if (existsSync(join(x.dir, "upstream"))) cpSync(join(x.dir, "upstream"), join(stage, "upstream"), { recursive: true });
  mkdirSync(join(OUT, "dl"), { recursive: true });
  const z = spawnSync("zip", ["-qrX", join(OUT, "dl", `${id}.zip`), "."], { cwd: stage });
  if (z.status !== 0) throw new Error(`zip ${id}: ${z.stderr}`);
  rmSync(join(DIST, ".zip"), { recursive: true, force: true });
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
write("r/registry.json", JSON.stringify({
  $schema: "https://hyperframes.heygen.com/schema/registry.json",
  name: "motion-cookbook",
  homepage: abs("/"),
  items: entries.map((x) => ({ name: x.e.id, type: "hyperframes:block" })),
}, null, 2) + "\n");

// ---------- public JSON ----------
function install(x) {
  const id = x.e.id;
  const defaults = Object.fromEntries(x.e.variables.map((v) => [v.id, v.default]));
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
    format: e.format, languages: e.languages, variables: e.variables, beats: e.beats, swaps: e.swaps,
    preview: Object.fromEntries(LANGS.map((l) => [l, { video: abs(`/media/${e.id}/${e.id}-${l}.mp4`), poster: abs(`/media/${e.id}/poster-${l}.jpg`), contact_sheet: abs(`/media/${e.id}/contact-${l}.jpg`) }])),
    prompt: { kind: e.prompt.kind, vi: x.prompt.vi, en: x.prompt.en, url: abs(`/src/${e.id}/prompt.md`) },
    install: install(x),
    relationship: e.relationship, license: e.license, asset_licenses: e.asset_licenses, upstream: e.upstream ?? null, attribution: e.attribution ?? null,
    made_by: e.made_by, known_issues: e.known_issues ?? null,
    verification: v,
  };
}
const api = entries.map(apiEntry);
for (const a of api) write(`api/entries/${a.id}.json`, JSON.stringify(a, null, 2) + "\n");
write("api/catalog.json", JSON.stringify({
  name: "motion-cookbook", url: abs("/"), generated_at: new Date().toISOString(), count: api.length,
  endpoints: { entry: abs("/api/entries/{id}.json"), registry: abs("/r/registry.json"), install: abs("/install/{id}.md"), llms: abs("/llms.txt") },
  items: api.map((a) => ({ id: a.id, url: a.url, kind: a.kind, title: a.title, summary: a.summary, video_type: a.video_type, tags: a.tags, engine: a.engine, engine_version: a.engine_version, format: a.format, languages: a.languages, license: a.license, relationship: a.relationship, poster: a.preview.en.poster, entry_json: abs(`/api/entries/${a.id}.json`), install_md: abs(`/install/${a.id}.md`), checked_at: a.verification?.checked_at, status: a.verification?.status })),
}, null, 2) + "\n");

// ---------- install.md + llms ----------
function installMd(a) {
  const vars = a.variables.map((v) => `| \`${v.id}\` | ${v.type}${v.options ? ` (${v.options.join(", ")})` : ""} | \`${JSON.stringify(v.default)}\` | ${v.label.en} |`).join("\n");
  return `# ${a.title.en} (\`${a.id}\`)

${a.summary.en}

- Page: ${a.url.en} (Tiếng Việt: ${a.url.vi})
- Engine: ${a.engine} ${a.engine_version}${a.libraries.length ? ` · ${a.libraries.join(", ")}` : ""}
- Format: ${a.format.width}×${a.format.height}, ${a.format.fps} fps, ${a.format.duration_s} s
- Languages: ${a.languages.join(", ")} (switch with the \`lang\` variable)
- Licence: ${a.license}${a.relationship !== "original" ? ` · ${a.relationship} from ${a.upstream?.url ?? ""}` : ""}
- Preview: ${a.preview.en.video}
- Verified ${a.verification?.checked_at}: check ${a.verification?.check?.ok ? "ok" : "failed"} (vi + en), render vi/en ok, clip probe ${a.verification?.clip_probe_strong_pixels} px, mount probe ${a.verification?.mount_probe_strong_pixels} px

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

## Beats

${a.beats.map((b) => `- ${b.at} s: ${b.en}`).join("\n")}

## Remix prompt (makes something like it; the files above are the exact version)

${a.prompt.en}

## Files

${a.install.files.map((f) => `- ${f.url}`).join("\n")}
`;
}
for (const a of api) write(`install/${a.id}.md`, installMd(a));

write("llms.txt", `# ${config.name.en}

> ${config.tagline.en} Every entry renders in Vietnamese and English from one HyperFrames composition, and is checked on every build (layout in both languages, baseline frames, cut-diacritic probe, mounted-block probe).

How to use it as an agent:
- List entries: ${abs("/api/catalog.json")}
- One entry, with install steps, variables, beats and the remix prompt: ${abs("/api/entries/{id}.json")} or ${abs("/install/{id}.md")}
- Install into a HyperFrames project: set \`"registry": "${abs("/r")}"\` in hyperframes.json, then \`npx --yes ${HF} add <id> --no-clipboard\`
- No project yet, or several scenes in one video: start from ${abs("/dl/starter.zip")} (registry preset, root composition with instructions), add each entry, and paste its mount snippet with its own data-start
- One entry as a standalone video: ${abs("/dl/{id}.zip")}
- Everything in one file: ${abs("/llms-full.txt")}

## Entries

${api.map((a) => `- [${a.title.en}](${abs(`/install/${a.id}.md`)}): ${a.summary.en} (${a.video_type.join(", ")}; ${a.format.width}×${a.format.height}, ${a.format.duration_s} s; ${a.license})`).join("\n")}

## Optional

- [Vietnamese typography and block-safe rules](${config.repoUrl ? `${config.repoUrl}/blob/main/AUTHORING.md` : abs("/AUTHORING.md")})
- [HyperFrames registry index](${abs("/r/registry.json")})
`);
cpSync(join(ROOT, "AUTHORING.md"), join(OUT, "AUTHORING.md"));
cpSync(join(ROOT, "schema"), join(OUT, "schema"), { recursive: true });
write("llms-full.txt", `# ${config.name.en}: full text\n\n${config.tagline.en}\n\n` + api.map(installMd).join("\n---\n\n"));
write("robots.txt", `User-agent: *\nAllow: /\nSitemap: ${abs("/sitemap.xml")}\n`);
write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${LANGS.map((l) => `  <url><loc>${abs(pageUrl(l))}</loc>${LANGS.map((o) => `<xhtml:link rel="alternate" hreflang="${o}" href="${abs(pageUrl(o))}"/>`).join("")}</url>`).join("\n")}
${api.flatMap((a) => LANGS.map((l) => `  <url><loc>${abs(pageUrl(l, a.id))}</loc>${LANGS.map((o) => `<xhtml:link rel="alternate" hreflang="${o}" href="${abs(pageUrl(o, a.id))}"/>`).join("")}
    <video:video><video:thumbnail_loc>${a.preview[l].poster}</video:thumbnail_loc><video:title>${esc(a.title[l])}</video:title><video:description>${esc(a.summary[l])}</video:description><video:content_loc>${a.preview[l].video}</video:content_loc><video:duration>${Math.round(a.format.duration_s)}</video:duration></video:video>
  </url>`)).join("\n")}
</urlset>
`);

// ---------- HTML ----------
const CSS = `
:root{--bg:#0d0f13;--panel:#15181e;--panel2:#1b1f27;--line:#272c36;--ink:#eef0f4;--muted:#9aa2b2;--soft:#c9cfda;--ok:#4cc38a;--accent:#ff8a3d;--radius:14px}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--ink);font:15.5px/1.55 "Be Vietnam Pro",system-ui,-apple-system,"Segoe UI",sans-serif}
a{color:var(--accent);text-decoration:none}a:hover{text-decoration:underline}
code,pre{font:13px/1.5 ui-monospace,SFMono-Regular,Menlo,monospace}
.wrap{max-width:1240px;margin:0 auto;padding:0 28px}
header.top{border-bottom:1px solid var(--line);background:rgba(13,15,19,.9);position:sticky;top:0;z-index:5;backdrop-filter:blur(8px)}
header.top .wrap{display:flex;align-items:center;gap:18px;height:60px}
.brand{font-weight:800;color:var(--ink);letter-spacing:-.01em;display:flex;align-items:center;gap:10px}
.brand i{width:22px;height:22px;border-radius:6px;background:var(--accent);display:inline-block}
.spacer{flex:1}.navlink{color:var(--muted);font-size:14px}
.hero{padding:44px 0 18px}.hero h1{font-size:40px;line-height:1.15;margin:0 0 10px;letter-spacing:-.02em}.hero p{color:var(--soft);max-width:760px;margin:0;font-size:17px}
.toolbar{display:grid;grid-template-columns:minmax(220px,1.6fr) repeat(6,minmax(110px,1fr));gap:10px;padding:18px 0 8px}
.toolbar input,.toolbar select{width:100%;background:var(--panel);color:var(--ink);border:1px solid var(--line);border-radius:10px;padding:9px 12px;font:inherit;font-size:14px}
.toolbar label{display:flex;flex-direction:column;gap:4px;font-size:12px;color:var(--muted)}
.count{color:var(--muted);font-size:14px;padding:6px 0 14px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:18px;padding-bottom:60px}
.card{background:var(--panel);border:1px solid var(--line);border-radius:var(--radius);overflow:hidden;display:flex;flex-direction:column;color:inherit}
.card:hover{border-color:#3a4150;text-decoration:none}
[hidden]{display:none!important}
.thumb{position:relative;aspect-ratio:16/9;background:#000;overflow:hidden}
.thumb img,.thumb video{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
.thumb video{opacity:0;transition:opacity .2s}.card:hover .thumb video{opacity:1}
.card .body{padding:14px 16px 16px;display:flex;flex-direction:column;gap:6px}
.card h2{font-size:18px;margin:0}.card p{margin:0;color:var(--soft);font-size:14px}
.chips{display:flex;flex-wrap:wrap;gap:6px}.chip{font-size:12px;color:var(--muted);border:1px solid var(--line);border-radius:999px;padding:1px 9px;white-space:nowrap}
.chip.ok{color:var(--ok);border-color:rgba(76,195,138,.35)}
.empty{color:var(--muted);padding:40px 0;display:none}
footer{border-top:1px solid var(--line);color:var(--muted);font-size:13px;padding:22px 0 40px}
footer p{margin:4px 0}
/* entry page */
.crumbs{padding:22px 0 0;font-size:14px;color:var(--muted)}
.ehead{padding:10px 0 18px}.ehead h1{font-size:36px;margin:6px 0 8px;letter-spacing:-.02em}.ehead p{color:var(--soft);font-size:17px;margin:0 0 12px;max-width:820px}
.demos{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.demos.tall{grid-template-columns:repeat(2,minmax(0,330px));justify-content:center}
.demos figure{margin:0;background:#000;border-radius:12px;overflow:hidden;position:relative}
.demos video{width:100%;display:block}
.demos figcaption{position:absolute;top:10px;left:10px;font-size:11px;font-weight:700;letter-spacing:.08em;background:rgba(0,0,0,.65);padding:2px 7px;border-radius:5px}
.cols{display:grid;grid-template-columns:1fr 1fr 1fr;gap:14px;margin:22px 0}
.box{background:var(--panel);border:1px solid var(--line);border-radius:var(--radius);padding:16px 18px}
.box h3{margin:0 0 8px;font-size:13px;text-transform:uppercase;letter-spacing:.08em;color:var(--muted)}
.box ul{margin:0;padding-left:18px}.box li{margin:3px 0}
section.s{margin:30px 0}section.s>h2{font-size:22px;margin:0 0 12px;letter-spacing:-.01em}
.about{display:grid;grid-template-columns:1fr 1fr 1fr;gap:14px}.about p{margin:0;color:var(--soft)}
.beats{list-style:none;margin:0;padding:0;border-left:2px solid var(--line)}
.beats li{position:relative;padding:6px 0 6px 18px}.beats li::before{content:"";position:absolute;left:-6px;top:13px;width:10px;height:10px;border-radius:50%;background:var(--accent)}
.beats b{display:inline-block;min-width:54px;color:var(--ink);font-variant-numeric:tabular-nums}
.art{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.art .box{display:flex;flex-direction:column;gap:10px}
.art h3{font-size:16px;text-transform:none;letter-spacing:0;color:var(--ink);margin:0}
.muted{color:var(--muted);font-size:14px;margin:0}
pre{background:#0a0c10;border:1px solid var(--line);border-radius:10px;padding:12px 14px;overflow:auto;margin:0;white-space:pre-wrap;word-break:break-word;color:#dfe4ec}
.prompt pre{max-height:420px}
.copyrow{position:relative}.copybtn{position:absolute;top:8px;right:8px;background:var(--panel2);color:var(--ink);border:1px solid var(--line);border-radius:8px;padding:3px 10px;font:inherit;font-size:12px;cursor:pointer}
.files{columns:2;margin:0;padding-left:18px;font-size:13px}
table{border-collapse:collapse;width:100%;font-size:14px}th,td{text-align:left;padding:7px 10px;border-bottom:1px solid var(--line);vertical-align:top}th{color:var(--muted);font-weight:600}
dl.kv{display:grid;grid-template-columns:200px 1fr;gap:8px 14px;margin:0}dl.kv dt{color:var(--muted)}dl.kv dd{margin:0}
.btn{display:inline-block;background:var(--accent);color:#111;font-weight:700;border-radius:10px;padding:8px 14px}
.btn.ghost{background:transparent;color:var(--ink);border:1px solid var(--line)}
.brand{white-space:nowrap}
@media (max-width:600px){.navlink.machine{display:none}}
@media (max-width:900px){.toolbar{grid-template-columns:1fr 1fr}.cols,.about,.art{grid-template-columns:1fr}.demos{grid-template-columns:1fr}.files{columns:1}dl.kv{grid-template-columns:1fr}.hero h1{font-size:30px}}
`;
write("assets/site.css", CSS);
write("assets/site.js", `
document.querySelectorAll("[data-copy]").forEach((b) => b.addEventListener("click", async () => {
  const t = document.getElementById(b.dataset.copy).innerText;
  try { await navigator.clipboard.writeText(t); const o = b.textContent; b.textContent = b.dataset.done; setTimeout(() => (b.textContent = o), 1400); } catch {}
}));
document.querySelectorAll(".card").forEach((c) => {
  const v = c.querySelector("video"); if (!v) return;
  c.addEventListener("mouseenter", () => { v.preload = "auto"; v.play().catch(() => {}); });
  c.addEventListener("mouseleave", () => { v.pause(); v.currentTime = 0; });
});
const q = document.getElementById("q");
if (q) {
  const sel = [...document.querySelectorAll("select[data-f]")];
  const cards = [...document.querySelectorAll(".card")];
  const count = document.getElementById("count"), empty = document.getElementById("empty");
  const apply = () => {
    const words = q.value.toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").replace(/đ/g, "d").split(/\\s+/).filter(Boolean);
    let n = 0;
    for (const c of cards) {
      let ok = words.every((w) => c.dataset.text.includes(w));
      for (const s of sel) if (s.value && !c.dataset[s.dataset.f].split(" ").includes(s.value)) ok = false;
      c.hidden = !ok; if (ok) n++;
    }
    count.textContent = n + " " + count.dataset.unit; empty.style.display = n ? "none" : "block";
    const p = new URLSearchParams(); if (q.value) p.set("q", q.value); for (const s of sel) if (s.value) p.set(s.dataset.f, s.value);
    history.replaceState(null, "", p.toString() ? "?" + p : location.pathname);
  };
  const init = new URLSearchParams(location.search); q.value = init.get("q") || ""; for (const s of sel) s.value = init.get(s.dataset.f) || "";
  q.addEventListener("input", apply); sel.forEach((s) => s.addEventListener("change", apply)); apply();
}
`);

const fontFace = `<link rel="preload" href="${href("/assets/fonts/be-vietnam-pro-vietnamese-400-normal.woff2")}" as="font" type="font/woff2" crossorigin>`;
mkdirSync(join(OUT, "assets/fonts"), { recursive: true });
for (const f of readdirSync(join(ROOT, "shared/fonts"))) cpSync(join(ROOT, "shared/fonts", f), join(OUT, "assets/fonts", f));
const faces = ["400", "600", "800"].flatMap((w) => [
  `@font-face{font-family:"Be Vietnam Pro";font-weight:${w};font-display:swap;src:url(${href(`/assets/fonts/be-vietnam-pro-latin-${w}-normal.woff2`)}) format("woff2");unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}`,
  `@font-face{font-family:"Be Vietnam Pro";font-weight:${w};font-display:swap;src:url(${href(`/assets/fonts/be-vietnam-pro-vietnamese-${w}-normal.woff2`)}) format("woff2");unicode-range:U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB}`,
]).join("");

function layout(lang, { title, description, path, alt, body, jsonld, image }) {
  const t = T[lang];
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${abs(path)}">
${LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${abs(alt[l])}">`).join("\n")}
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${abs(path)}">${image ? `<meta property="og:image" content="${image}">` : ""}
<link rel="alternate" type="text/plain" title="llms.txt" href="${href("/llms.txt")}">
${fontFace}
<style>${faces}</style>
<link rel="stylesheet" href="${href("/assets/site.css")}">
${jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, "\\u003c")}</script>` : ""}
</head>
<body>
<header class="top"><div class="wrap">
  <a class="brand" href="${href(pageUrl(lang))}"><i></i>${esc(config.name[lang])}</a>
  <span class="spacer"></span>
  <a class="navlink machine" href="${href("/llms.txt")}">llms.txt</a>
  <a class="navlink machine" href="${href("/api/catalog.json")}">JSON</a>
  <a class="navlink" href="${href(alt[lang === "vi" ? "en" : "vi"])}" hreflang="${lang === "vi" ? "en" : "vi"}">${t.other}</a>
</div></header>
${body}
<footer><div class="wrap">
  <p>${esc(t.sample)}</p>
  <p>${esc(config.takedown[lang])}</p>
  <p>${t.agentsTitle}: <a href="${href("/llms.txt")}">llms.txt</a> · <a href="${href("/llms-full.txt")}">llms-full.txt</a> · <a href="${href("/api/catalog.json")}">catalog.json</a> · <a href="${href("/r/registry.json")}">registry.json</a> · <a href="${href("/sitemap.xml")}">sitemap.xml</a></p>
</div></footer>
<script src="${href("/assets/site.js")}" defer></script>
</body>
</html>
`;
}

function gallery(lang) {
  const t = T[lang];
  const uniq = (f) => [...new Set(api.flatMap(f))].sort();
  const select = (key, label, values, fmt = (v) => v) => `<label>${label}<select data-f="${key}"><option value="">${t.all}</option>${values.map((v) => `<option value="${esc(v)}">${esc(fmt(v))}</option>`).join("")}</select></label>`;
  const cards = api.map((a) => {
    const text = fold([a.id, a.title.vi, a.title.en, a.summary.vi, a.summary.en, ...a.tags, ...a.video_type].join(" "));
    const tall = a.format.height > a.format.width;
    return `<a class="card" href="${href(pageUrl(lang, a.id))}" data-text="${esc(text)}" data-engine="${a.engine}" data-type="${a.video_type.join(" ")}" data-aspect="${a.format.aspect}" data-duration="${durationBucket(a.format.duration_s)}" data-license="${a.license}" data-language="${a.languages.join(" ")}">
  <div class="thumb"><img loading="lazy" src="${href(`/media/${a.id}/poster-${lang}.jpg`)}" alt="${esc(a.title[lang])}"><video muted loop playsinline preload="none" src="${href(`/media/${a.id}/${a.id}-${lang}.mp4`)}"></video></div>
  <div class="body">
    <h2>${esc(a.title[lang])}</h2>
    <p>${esc(a.summary[lang])}</p>
    <div class="chips"><span class="chip ok">✓ ${a.engine} ${a.engine_version}</span>${a.video_type.map((v) => `<span class="chip">${v}</span>`).join("")}<span class="chip">${a.format.aspect} · ${a.format.duration_s} s</span><span class="chip">${a.license}</span>${tall ? "" : ""}</div>
  </div>
</a>`;
  }).join("\n");
  const body = `<main class="wrap">
<div class="hero"><h1>${esc(config.name[lang])}</h1><p>${esc(config.tagline[lang])}</p></div>
<div class="toolbar">
  <label>${lang === "vi" ? "Tìm" : "Search"}<input id="q" type="search" placeholder="${esc(t.search)}" autocomplete="off"></label>
  ${select("engine", t.engine, uniq((a) => [a.engine]))}
  ${select("type", t.type, uniq((a) => a.video_type))}
  ${select("aspect", t.aspect, uniq((a) => [a.format.aspect]))}
  ${select("duration", t.duration, ["short", "medium", "long"], (v) => t[v])}
  ${select("license", t.license, uniq((a) => [a.license]))}
  ${select("language", t.language, ["vi", "en"])}
</div>
<div class="count" id="count" data-unit="${t.results}">${api.length} ${t.results}</div>
<div class="grid">${cards}</div>
<p class="empty" id="empty">${t.none}</p>
</main>`;
  return layout(lang, { title: `${config.name[lang]}: ${config.tagline[lang]}`, description: config.tagline[lang], path: pageUrl(lang), alt: { vi: pageUrl("vi"), en: pageUrl("en") }, body });
}

function entryPage(lang, a) {
  const t = T[lang];
  const id = a.id;
  const v = a.verification;
  const tall = a.format.height > a.format.width;
  const list = (xs) => `<ul>${xs.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>`;
  const varRows = a.variables.map((x) => `<tr><td><code>${x.id}</code></td><td>${x.type}${x.options ? ` <span class="muted">(${x.options.join(", ")})</span>` : ""}</td><td><code>${esc(JSON.stringify(x.default))}</code></td><td>${esc(x.label[lang])}</td></tr>`).join("");
  const al = a.asset_licenses;
  const prov = [
    [t.provenance.split(" ")[0], `${t.relationship[a.relationship]} · <a href="${SPDX_URL(a.license)}">${a.license}</a>`],
    [`${t.code} / ${t.fonts} / ${t.images} / ${t.audio}`, `${al.code} / ${al.fonts} / ${al.images} / ${al.audio}${al.footage ? ` / ${t.footage}: ${al.footage}` : ""}`],
    ...(a.upstream ? [[t.upstream, `<a href="${esc(a.upstream.url)}">${esc(a.upstream.repo)}/${esc(a.upstream.path)}</a> @ <code>${a.upstream.commit.slice(0, 10)}</code> (${a.upstream.license}) · <a href="${href(`/src/${id}/NOTICE.md`)}">NOTICE.md</a>`]] : []),
    [t.madeBy, `${esc(a.made_by.agent)} · ${esc(a.made_by.model)}${a.made_by.effort ? ` · effort ${esc(a.made_by.effort)}` : ""}${a.made_by.iterations ? ` · ${a.made_by.iterations} ${lang === "vi" ? "vòng" : "iterations"}` : ""} · ${t.prompt[a.prompt.kind]}`],
  ];
  const checks = [
    [t.checks.check, v.check?.ok ? "✓" : "✗", (v.check?.warning_codes ?? []).join(", ")],
    [t.checks.baseline, v.baseline_min_ssim ?? "—", ""],
    [t.checks.clip, `${v.clip_probe_strong_pixels ?? "—"} px`, ""],
    [t.checks.mount, `${v.mount_probe_strong_pixels ?? "—"} px`, ""],
    [t.checks.render, `vi ${v.render?.vi?.seconds ?? "—"} s · en ${v.render?.en?.seconds ?? "—"} s`, ""],
  ];
  const jsonld = {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name: a.title[lang],
    description: a.summary[lang],
    thumbnailUrl: [a.preview[lang].poster],
    contentUrl: a.preview[lang].video,
    uploadDate: v.checked_at,
    duration: iso(a.format.duration_s),
    inLanguage: lang,
    width: a.format.width,
    height: a.format.height,
    license: SPDX_URL(a.license),
    isAccessibleForFree: true,
    url: abs(pageUrl(lang, id)),
  };
  const body = `<main class="wrap">
<div class="crumbs"><a href="${href(pageUrl(lang))}">${t.home}</a> / <code>${id}</code></div>
<div class="ehead">
  <div class="chips"><span class="chip ok">✓ ${t.verified} ${v.checked_at} · ${a.engine} ${a.engine_version}</span><span class="chip">${a.kind}</span>${a.video_type.map((x) => `<span class="chip">${x}</span>`).join("")}<span class="chip">${a.format.width}×${a.format.height} · ${a.format.fps} fps · ${a.format.duration_s} s</span><span class="chip">${a.license}</span></div>
  <h1>${esc(a.title[lang])}</h1>
  <p>${esc(a.summary[lang])}</p>
  <a class="btn" href="#get">${t.getIt}</a> <a class="btn ghost" href="${href(`/dl/${id}.zip`)}">${id}.zip</a>
</div>
<div class="demos${tall ? " tall" : ""}">
  ${(lang === "vi" ? ["vi", "en"] : ["en", "vi"]).map((l) => `<figure><video controls muted loop playsinline preload="metadata" poster="${href(`/media/${id}/poster-${l}.jpg`)}" src="${href(`/media/${id}/${id}-${l}.mp4`)}"></video><figcaption>${l.toUpperCase()}</figcaption></figure>`).join("")}
</div>
<div class="cols">
  <div class="box"><h3>${t.goodFit}</h3>${list(a.good_fit[lang])}</div>
  <div class="box"><h3>${t.notFor}</h3>${list(a.not_for[lang])}</div>
  <div class="box"><h3>${t.youBring}</h3>${list(a.you_bring[lang])}</div>
</div>
<section class="s"><h2>${t.about}</h2><div class="about">
  <div class="box"><h3>${t.whatYouSee}</h3><p>${esc(a.about.what_you_see[lang])}</p></div>
  <div class="box"><h3>${t.whatToChange}</h3><p>${esc(a.about.what_to_change[lang])}</p></div>
  <div class="box"><h3>${t.howBuilt}</h3><p>${esc(a.about.how_built[lang])}</p></div>
</div></section>
<section class="s"><h2>${t.beats}</h2><ol class="beats">${a.beats.map((b) => `<li><b>${b.at} s</b> ${esc(b[lang])}</li>`).join("")}</ol>
<p class="muted" style="margin-top:10px"><a href="${href(`/media/${id}/contact-${lang}.jpg`)}">contact sheet</a></p></section>
<section class="s" id="get"><h2>${t.getIt}</h2><div class="art">
  <div class="box">
    <h3>${t.exact}</h3><p class="muted">${t.exactNote}</p>
    <p class="muted"><b>${t.addTitle}.</b> ${t.addNote}</p>
    <div class="copyrow"><pre id="add-${id}">// hyperframes.json
"registry": "${a.install.registry}"

${a.install.add}</pre><button class="copybtn" data-copy="add-${id}" data-done="${t.copied}">${t.copy}</button></div>
    <p class="muted">${t.mountNote}</p>
    <div class="copyrow"><pre id="mount-${id}">${esc(a.install.mount_snippet)}</pre><button class="copybtn" data-copy="mount-${id}" data-done="${t.copied}">${t.copy}</button></div>
    <p class="muted"><b>${t.zipTitle}.</b> ${t.zipNote}</p>
    <div class="copyrow"><pre id="zip-${id}">${esc(a.install.zip_steps.join("\n"))}</pre><button class="copybtn" data-copy="zip-${id}" data-done="${t.copied}">${t.copy}</button></div>
    <p class="muted">${t.files}:</p>
    <ul class="files">${a.install.files.map((f) => `<li><a href="${href(new URL(f.url).pathname.slice(BASE.length))}">${esc(f.path)}</a></li>`).join("")}</ul>
  </div>
  <div class="box prompt">
    <h3>${t.remix}</h3><p class="muted">${t.remixNote}</p>
    <div class="copyrow"><pre id="prompt-${id}">${esc(a.prompt[lang])}</pre><button class="copybtn" data-copy="prompt-${id}" data-done="${t.copied}">${t.copy}</button></div>
    <p class="muted"><a href="${href(`/src/${id}/prompt.md`)}">prompt.md</a> (vi + en)</p>
  </div>
</div></section>
<section class="s"><h2>${t.variables}</h2><div class="box"><table><thead><tr><th>${t.varId}</th><th>${t.varType}</th><th>${t.varDefault}</th><th></th></tr></thead><tbody>${varRows}</tbody></table><p class="muted" style="margin-top:10px">${t.copyNote}</p></div></section>
<section class="s"><h2>${t.engineWhy}</h2><div class="box"><p style="margin:0">${esc(a.engine_reason[lang])}</p><p class="muted" style="margin-top:8px">${a.engine} ${a.engine_version}${a.libraries.length ? ` · ${a.libraries.join(", ")}` : ""}</p></div></section>
<section class="s"><h2>${t.provenance}</h2><div class="box"><dl class="kv">${prov.map(([k, val]) => `<dt>${esc(k)}</dt><dd>${val}</dd>`).join("")}${a.attribution ? `<dt></dt><dd class="muted">${esc(a.attribution)}</dd>` : ""}</dl></div></section>
<section class="s"><h2>${t.verified} · ${v.checked_at}</h2><div class="box"><table><tbody>${checks.map(([k, val, note]) => `<tr><td>${esc(k)}</td><td>${esc(String(val))}</td><td class="muted">${esc(note)}</td></tr>`).join("")}</tbody></table>
${!v.human_review ? `<p class="muted" style="margin-top:10px">${t.humanReview}.</p>` : ""}
${a.known_issues ? `<p style="margin:10px 0 0"><b>${t.knownIssues}:</b> ${a.known_issues[lang].map(esc).join(" ")}</p>` : ""}</div></section>
<section class="s"><h2>${t.machine}</h2><div class="box"><p style="margin:0"><a href="${href(`/api/entries/${id}.json`)}">${t.entryJson}</a> · <a href="${href(`/install/${id}.md`)}">${t.installMd}</a> · <a href="${href(`/r/blocks/${id}/registry-item.json`)}">registry-item.json</a> · <a href="${href(`/src/${id}/entry.json`)}">entry.json</a></p></div></section>
</main>`;
  return layout(lang, { title: `${a.title[lang]} · ${config.name[lang]}`, description: a.summary[lang], path: pageUrl(lang, id), alt: { vi: pageUrl("vi", id), en: pageUrl("en", id) }, body, jsonld, image: a.preview[lang].poster });
}

for (const lang of LANGS) {
  write(`${pageUrl(lang).slice(1)}index.html`, gallery(lang));
  for (const a of api) write(`${pageUrl(lang, a.id).slice(1)}index.html`, entryPage(lang, a));
}
write("404.html", layout("vi", { title: "404", description: "", path: "/404.html", alt: { vi: "/", en: "/en/" }, body: `<main class="wrap"><div class="hero"><h1>404</h1><p><a href="${href("/")}">${config.name.vi}</a> · <a href="${href("/en/")}">${config.name.en}</a></p></div></main>` }));

// The plugin points at this site: its MCP config and the skill's fallback URL follow SITE_URL.
const PLUGIN = join(ROOT, "plugins", "motion-cookbook");
writeFileSync(join(PLUGIN, ".mcp.json"), JSON.stringify({ mcpServers: { "motion-cookbook": { command: "node", args: ["${CLAUDE_PLUGIN_ROOT}/mcp/server.mjs"], env: { MOTION_COOKBOOK_URL: SITE } } } }, null, 2) + "\n");
const skillPath = join(PLUGIN, "skills", "motion-cookbook", "SKILL.md");
writeFileSync(skillPath, readFileSync(skillPath, "utf8").replace(/(<!-- library-url -->)[^<]*(<!-- \/library-url -->)/, `$1${SITE}$2`));

const size = spawnSync("du", ["-sh", OUT], { encoding: "utf8" }).stdout.split("\t")[0];
console.log(`site: ${api.length} entries, ${api.length * 2 + 2} pages, ${size} -> site/ (SITE_URL ${SITE})`);
