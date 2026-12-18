#!/usr/bin/env node
// Build dist/index.html (a static, bilingual gallery) and dist/catalog.json (the machine-readable list)
// from entries/*/entry.json, entries/*/verification.json and the renders in dist/<id>/.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { listEntries } from "./validate.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DIST = join(ROOT, "dist");
mkdirSync(DIST, { recursive: true });

const read = (p) => (existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : null);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const items = listEntries().flatMap((id) => {
  let e;
  try { e = read(join(ROOT, "entries", id, "entry.json")); } catch { e = null; }
  if (!e?.title || !e?.about) { console.warn(`skip ${id}: no usable entry.json`); return []; }
  const v = read(join(ROOT, "entries", id, "verification.json"));
  const has = (f) => existsSync(join(DIST, id, f));
  return [{
    id,
    kind: e.kind,
    status: e.status,
    title: e.title,
    summary: e.summary,
    video_type: e.video_type,
    tags: e.tags,
    engine: e.engine,
    engine_version: e.engine_version,
    engine_reason: e.engine_reason,
    libraries: e.libraries,
    format: e.format,
    languages: e.languages,
    variables: e.variables.map(({ id, type, default: d, options }) => ({ id, type, default: d, ...(options ? { options } : {}) })),
    relationship: e.relationship,
    license: e.license,
    asset_licenses: e.asset_licenses,
    upstream: e.upstream ?? null,
    attribution: e.attribution ?? null,
    prompt_kind: e.prompt.kind,
    made_by: e.made_by,
    paths: { entry: `entries/${id}/entry.json`, prompt: `entries/${id}/prompt.md`, demo: `entries/${id}/demo/` },
    preview: Object.fromEntries(e.languages.map((l) => [l, {
      video: has(`${id}-${l}.mp4`) ? `${id}/${id}-${l}.mp4` : null,
      poster: has(`poster-${l}.jpg`) ? `${id}/poster-${l}.jpg` : null,
      contact_sheet: has(`contact-${l}.jpg`) ? `${id}/contact-${l}.jpg` : null,
    }])),
    verification: v,
    _about: e.about,
    _good_fit: e.good_fit,
    _not_for: e.not_for,
  }];
});

const catalog = {
  name: "motion-cookbook",
  generated_at: new Date().toISOString(),
  count: items.length,
  items: items.map(({ _about, _good_fit, _not_for, ...rest }) => rest),
};
writeFileSync(join(DIST, "catalog.json"), JSON.stringify(catalog, null, 2) + "\n");

const types = [...new Set(items.flatMap((i) => i.video_type))].sort();
const badge = (v) => {
  if (!v) return `<span class="b b-none" data-i18n-vi="chưa build" data-i18n-en="not built">chưa build</span>`;
  const ok = v.status === "ok";
  return `<span class="b ${ok ? "b-ok" : "b-bad"}" title="checked ${esc(v.checked_at)}">${ok ? "✓" : "✗"} ${esc(v.engine)} ${esc(v.engine_version)}</span>`;
};
const card = (i) => {
  const vi = i.preview.vi ?? {};
  const en = i.preview.en ?? {};
  const v = i.verification;
  const aspectClass = i.format.width < i.format.height ? "tall" : "wide";
  return `
<article class="card ${aspectClass}" data-types="${esc(i.video_type.join(" "))}">
  <div class="media">
    <figure><video src="${esc(vi.video)}" poster="${esc(vi.poster)}" muted loop playsinline preload="none"></video><figcaption>VI</figcaption></figure>
    <figure><video src="${esc(en.video)}" poster="${esc(en.poster)}" muted loop playsinline preload="none"></video><figcaption>EN</figcaption></figure>
  </div>
  <div class="body">
    <div class="meta">${badge(v)}<span class="b">${esc(i.kind)}</span>${i.video_type.map((t) => `<span class="b">${esc(t)}</span>`).join("")}<span class="b">${i.format.width}×${i.format.height} · ${i.format.duration_s}s</span></div>
    <h2 data-i18n-vi="${esc(i.title.vi)}" data-i18n-en="${esc(i.title.en)}">${esc(i.title.vi)}</h2>
    <p data-i18n-vi="${esc(i.summary.vi)}" data-i18n-en="${esc(i.summary.en)}">${esc(i.summary.vi)}</p>
    <details>
      <summary data-i18n-vi="Chi tiết" data-i18n-en="Details">Chi tiết</summary>
      <dl>
        <dt data-i18n-vi="Bạn thấy gì" data-i18n-en="What you see">Bạn thấy gì</dt><dd data-i18n-vi="${esc(i._about.what_you_see.vi)}" data-i18n-en="${esc(i._about.what_you_see.en)}">${esc(i._about.what_you_see.vi)}</dd>
        <dt data-i18n-vi="Vì sao chọn engine này" data-i18n-en="Why this engine">Vì sao chọn engine này</dt><dd data-i18n-vi="${esc(i.engine_reason.vi)}" data-i18n-en="${esc(i.engine_reason.en)}">${esc(i.engine_reason.vi)}</dd>
        <dt data-i18n-vi="Hợp với" data-i18n-en="Good for">Hợp với</dt><dd data-i18n-vi="${esc(i._good_fit.vi.join(" · "))}" data-i18n-en="${esc(i._good_fit.en.join(" · "))}">${esc(i._good_fit.vi.join(" · "))}</dd>
        <dt data-i18n-vi="Không hợp" data-i18n-en="Not for">Không hợp</dt><dd data-i18n-vi="${esc(i._not_for.vi.join(" · "))}" data-i18n-en="${esc(i._not_for.en.join(" · "))}">${esc(i._not_for.vi.join(" · "))}</dd>
        <dt data-i18n-vi="Biến" data-i18n-en="Variables">Biến</dt><dd><code>${i.variables.map((x) => esc(x.id)).join("</code> <code>")}</code></dd>
        <dt data-i18n-vi="Nguồn và giấy phép" data-i18n-en="Source and licence">Nguồn và giấy phép</dt><dd>${esc(i.relationship)} · ${esc(i.license)}${i.upstream ? ` · <a href="${esc(i.upstream.url)}">${esc(i.upstream.repo)}</a>` : ""}</dd>
        <dt data-i18n-vi="Kiểm tra" data-i18n-en="Checks">Kiểm tra</dt><dd>${v ? `check ${v.check?.ok ? "ok" : "✗"} · baseline SSIM ${v.baseline_min_ssim ?? "—"} · clip probe ${v.probes_not_applicable?.clip_probe ? "n/a" : `${v.clip_probe_strong_pixels ?? "—"} px`} · ${esc(v.checked_at)}` : "—"}</dd>
      </dl>
      <p class="files"><code>${esc(i.paths.demo)}</code> <code>${esc(i.paths.prompt)}</code></p>
    </details>
  </div>
</article>`;
};

const html = `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Motion Cookbook</title>
<style>
  :root { --bg:#0e1014; --panel:#171a21; --line:#272b35; --ink:#eef0f4; --muted:#9ba3b4; --ok:#4cc38a; --bad:#ff6b6b; --accent:#ff8a3d; }
  * { box-sizing: border-box; }
  body { margin:0; background:var(--bg); color:var(--ink); font:15px/1.5 system-ui, -apple-system, "Segoe UI", sans-serif; }
  header { padding:28px 32px 12px; display:flex; flex-wrap:wrap; gap:16px; align-items:end; justify-content:space-between; }
  h1 { margin:0; font-size:26px; letter-spacing:-0.01em; }
  header p { margin:4px 0 0; color:var(--muted); }
  .controls { display:flex; gap:8px; flex-wrap:wrap; }
  button { background:var(--panel); color:var(--ink); border:1px solid var(--line); border-radius:999px; padding:6px 12px; font:inherit; cursor:pointer; }
  button[aria-pressed="true"] { border-color:var(--accent); color:var(--accent); }
  main { padding:12px 32px 48px; display:grid; grid-template-columns:repeat(auto-fill, minmax(520px, 1fr)); gap:20px; }
  .card { background:var(--panel); border:1px solid var(--line); border-radius:14px; overflow:hidden; }
  .card[hidden] { display:none; }
  .media { display:grid; grid-template-columns:1fr 1fr; gap:2px; background:#000; }
  .tall .media { grid-template-columns:1fr 1fr; padding:0 18%; }
  figure { margin:0; position:relative; }
  video { width:100%; display:block; background:#000; aspect-ratio:16/9; object-fit:contain; }
  .tall video { aspect-ratio:9/16; }
  figcaption { position:absolute; top:8px; left:8px; font-size:11px; font-weight:700; letter-spacing:.08em; background:rgba(0,0,0,.6); padding:2px 6px; border-radius:4px; }
  .body { padding:14px 16px 16px; }
  .meta { display:flex; flex-wrap:wrap; gap:6px; }
  .b { font-size:12px; color:var(--muted); border:1px solid var(--line); border-radius:6px; padding:1px 7px; }
  .b-ok { color:var(--ok); border-color:color-mix(in srgb, var(--ok) 40%, transparent); }
  .b-bad { color:var(--bad); border-color:color-mix(in srgb, var(--bad) 40%, transparent); }
  h2 { margin:10px 0 4px; font-size:19px; }
  .body > p { margin:0; color:#cfd4de; }
  details { margin-top:10px; }
  summary { cursor:pointer; color:var(--muted); }
  dl { display:grid; grid-template-columns:150px 1fr; gap:6px 12px; margin:10px 0 0; font-size:14px; }
  dt { color:var(--muted); }
  dd { margin:0; }
  code { font-size:12.5px; background:#0b0d11; border:1px solid var(--line); border-radius:4px; padding:0 4px; }
  a { color:var(--accent); }
  .files { margin:10px 0 0; display:flex; gap:6px; flex-wrap:wrap; }
  @media (max-width:600px) { main { grid-template-columns:1fr; padding:12px; } header { padding:20px 12px 8px; } dl { grid-template-columns:1fr; } }
</style>
</head>
<body>
<header>
  <div>
    <h1 data-i18n-vi="Motion Cookbook" data-i18n-en="Motion Cookbook">Motion Cookbook</h1>
    <p data-i18n-vi="${items.length} mục · mỗi mục có demo tiếng Việt và tiếng Anh, render và kiểm tra tự động" data-i18n-en="${items.length} entries · each with a Vietnamese and an English demo, rendered and checked automatically">${items.length} mục · mỗi mục có demo tiếng Việt và tiếng Anh, render và kiểm tra tự động</p>
  </div>
  <div class="controls">
    <button id="lang" type="button">English</button>
    <button type="button" class="f" data-type="" aria-pressed="true" data-i18n-vi="Tất cả" data-i18n-en="All">Tất cả</button>
    ${types.map((t) => `<button type="button" class="f" data-type="${esc(t)}" aria-pressed="false">${esc(t)}</button>`).join("")}
  </div>
</header>
<main>${items.map(card).join("")}</main>
<script>
  let lang = "vi";
  document.getElementById("lang").addEventListener("click", (ev) => {
    lang = lang === "vi" ? "en" : "vi";
    document.documentElement.lang = lang;
    ev.currentTarget.textContent = lang === "vi" ? "English" : "Tiếng Việt";
    document.querySelectorAll("[data-i18n-vi]").forEach((el) => { el.textContent = el.getAttribute("data-i18n-" + lang); });
  });
  document.querySelectorAll("button.f").forEach((b) => b.addEventListener("click", () => {
    document.querySelectorAll("button.f").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    const t = b.dataset.type;
    document.querySelectorAll(".card").forEach((c) => { c.hidden = t && !c.dataset.types.split(" ").includes(t); });
  }));
  // Play on hover / when visible
  const io = new IntersectionObserver((es) => es.forEach((e) => e.target.querySelectorAll("video").forEach((v) => e.isIntersecting ? v.play().catch(() => {}) : v.pause())), { threshold: 0.4 });
  document.querySelectorAll(".card").forEach((c) => io.observe(c));
</script>
</body>
</html>
`;
writeFileSync(join(DIST, "index.html"), html);
console.log(`catalog: ${items.length} entries -> dist/index.html, dist/catalog.json`);
