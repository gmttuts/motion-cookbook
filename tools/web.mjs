// Motion Cookbook web layer (design "D").
// The page designs live as self-contained HTML templates in web/templates/ (the same files that
// were reviewed as mockups). This module turns them into the real site:
//   - styles and scripts are pulled out into one CSS and one JS file per template (assets/d/),
//   - the shared runtime is patched to read the language from the page and to use real routes
//     (/p/<id>/, /e/<id>/, /en/…) instead of mockup file names and ?lang=en,
//   - static strings are translated at build time for /en/ pages, so no page depends on JS to
//     be in the right language,
//   - every page gets its own <head> (title, description, canonical, hreflang, Open Graph, JSON-LD).
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import vm from "node:vm";

export const TEMPLATES = ["index", "prompt-library", "prompt", "skills", "collections", "recipes", "recipe", "compare", "agents", "about", "404", "saved", "principles", "record", "inspiration"];
// These two keep only their own main part, styles and script in web/pages/; the rest is the 404 template.
const PARTIAL = new Set(["saved", "principles", "record", "inspiration"]);

// Template file → route. "{id}" is filled from ?id=.
export const ROUTES = {
  index: "/", "prompt-library": "/prompt-library/", prompt: "/p/{id}/", skills: "/skills/", collections: "/prompts/",
  recipes: "/recipes/", recipe: "/e/{id}/", compare: "/compare/", agents: "/agents/", about: "/about/", saved: "/saved/", principles: "/principles/", record: "/record/", inspiration: "/inspiration/", 404: "/404.html",
};
export const routeOf = (name, lang, id) => {
  const p = ROUTES[name].replace("{id}", id ?? "");
  return name === "404" || lang === "vi" ? p : "/en" + p;
};

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const json = (x) => JSON.stringify(x).replace(/</g, "\\u003c");

/* ---------- small scanner: find the end of a balanced {…} starting at text[i] === "{" ---------- */
function matchBrace(text, i) {
  const stack = ["{"];
  let j = i + 1;
  while (j < text.length && stack.length) {
    const c = text[j];
    const top = stack[stack.length - 1];
    if (top === '"' || top === "'") {
      if (c === "\\") j++;
      else if (c === top) stack.pop();
    } else if (top === "`") {
      if (c === "\\") j++;
      else if (c === "`") stack.pop();
      else if (c === "$" && text[j + 1] === "{") { stack.push("${"); j++; }
    } else {
      if (c === '"' || c === "'" || c === "`") stack.push(c);
      else if (c === "/" && text[j + 1] === "/") { j = text.indexOf("\n", j); if (j < 0) j = text.length; continue; }
      else if (c === "/" && text[j + 1] === "*") { j = text.indexOf("*/", j) + 1; }
      else if (c === "{") stack.push("{");
      else if (c === "}") stack.pop();
    }
    j++;
  }
  if (stack.length) throw new Error("unbalanced braces from " + i);
  return j; // index just after the closing brace
}
const evalObj = (src) => vm.runInNewContext("(" + src + ")", {}, { timeout: 1000 });

/** All UI strings of one template: the runtime's `const S = {vi, en}` plus every Object.assign(MC.S.xx, {…}). */
function strings(js) {
  const out = { vi: {}, en: {} };
  const s0 = js.indexOf("const S = {");
  if (s0 >= 0) {
    const a = js.indexOf("{", s0);
    const S = evalObj(js.slice(a, matchBrace(js, a)));
    Object.assign(out.vi, S.vi); Object.assign(out.en, S.en);
  }
  const re = /Object\.assign\((?:MC\.)?S\.(vi|en),\s*\{/g;
  let m;
  while ((m = re.exec(js))) {
    const a = m.index + m[0].length - 1;
    try { Object.assign(out[m[1]], evalObj(js.slice(a, matchBrace(js, a)))); } catch (e) { throw new Error(`web.mjs: strings near "${js.slice(a, a + 60).trim()}" cannot be read at build time (${e.message}); use a function for a value that needs a variable`); }
  }
  return out;
}

/* ---------- runtime patches (each must apply exactly; a missed one fails the build) ---------- */
const WITHLANG = `function withLang(href) {
  if (!href || /^(https?:|mailto:|#|data:|blob:)/.test(href)) return href;
  if (href.startsWith("../site/")) return SITE + href.slice(7);
  const [path, hash = ""] = href.split("#");
  const [p, q = ""] = path.split("?");
  const sp = new URLSearchParams(q);
  sp.delete("lang");
  let route;
  const m = /^(?:\\.\\/)?([a-z0-9-]+)\\.html$/.exec(p);
  if (m && MC_ROUTES[m[1]]) {
    const id = sp.get("id");
    if (MC_ROUTES[m[1]].includes("{id}")) { sp.delete("id"); route = MC_ROUTES[m[1]].replace("{id}", encodeURIComponent(id || MC_DEFAULT_ID[m[1]] || "")); }
    else route = MC_ROUTES[m[1]];
    if (m[1] !== "404" && lang === "en") route = "/en" + route;
    route = SITE + route;
  } else if (p.startsWith(SITE + "/") || p === SITE) {
    const rest = p.slice(SITE.length).replace(/^\\/en(\\/|$)/, "/") || "/";
    const localised = rest === "/" || rest === "/prompt-library/" || /^\\/(p|e|skills|prompts|recipes|compare|elements|agents|about|saved|principles|record|inspiration)\\//.test(rest);
    route = SITE + (lang === "en" && localised ? "/en" + rest : rest);
  } else route = p;
  const qs = sp.toString();
  return route + (qs ? "?" + qs : "") + (hash ? "#" + hash : "");
}`;
const SETLANG = `function setLang(l) {
  if (l === lang) return;
  const rest = location.pathname.slice(SITE.length).replace(/^\\/en(\\/|$)/, "/");
  const sp = new URLSearchParams(location.search); sp.delete("lang");
  const qs = sp.toString(); window.MC_KEEP?.save();
  location.href = SITE + (l === "en" && rest !== "/404.html" ? "/en" + rest : rest) + (qs ? "?" + qs : "") + location.hash;
}`;
// Mockup anchors and script-built links still name template files (prompt.html?id=…); keep them on real routes.
const LINKFIX = `
;(() => {
  const RX = /^(?:\\.\\/)?([a-z0-9-]+)\\.html(?:[?#]|$)|^\\.\\.\\/site\\//;
  const fix = (a) => { const h = a.getAttribute("href"); if (h && RX.test(h)) { const m = /^(?:\\.\\/)?([a-z0-9-]+)\\.html/.exec(h); if (!m || MC_ROUTES[m[1]]) a.setAttribute("href", MC.withLang(h)); } };
  const run = (root) => { if (root.nodeType !== 1) return; if (root.matches?.("a[href]")) fix(root); root.querySelectorAll?.("a[href]").forEach(fix); };
  run(document.body);
  new MutationObserver((ms) => ms.forEach((m) => { if (m.type === "attributes") fix(m.target); else m.addedNodes.forEach(run); }))
    .observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["href"] });
})();
`;

const COVER_JS = readFileSync(new URL("../web/cover.js", import.meta.url), "utf8");
const SHARED_JS = ["shared.js", "keep.js", "saved.js", "films.js"].map((f) => readFileSync(new URL(`../web/${f}`, import.meta.url), "utf8")).join("\n");
// The message builder ("fill in, copy, paste where?"), on the pages that need it.
const KIT_PAGES = new Set(["prompt", "recipe", "agents", "saved", "principles"]);
const KIT_JS = ["forms.js", "kit.js", "spec.js"].map((f) => readFileSync(new URL(`../web/${f}`, import.meta.url), "utf8")).join("\n");
const KIT_CSS = readFileSync(new URL("../web/kit.css", import.meta.url), "utf8");
// The home page hero: films packed by tools/hero.mjs, copied to assets/hero/ by tools/site.mjs.
const HERO = new URL("../web/hero/", import.meta.url);
const HERO_JS = readFileSync(new URL("../web/hero.js", import.meta.url), "utf8");
const HERO_CSS = readFileSync(new URL("../web/hero.css", import.meta.url), "utf8");
export const HERO_FILES = ["wide.webp", "wide.mp4", "small.webp", "small.mp4"];
const heroData = (href) => Object.fromEntries(["wide", "small"].map((k) => {
  const url = (x) => { const f = `${k}.${x}`; return `${href(`/assets/hero/${f}`)}?v=${createHash("sha1").update(readFileSync(new URL(f, HERO))).digest("hex").slice(0, 8)}`; };
  return [k, { ...JSON.parse(readFileSync(new URL(`${k}.json`, HERO), "utf8")), sheet: url("webp"), video: url("mp4") }];
}));
const COVER_CSS = readFileSync(new URL("../web/cover.css", import.meta.url), "utf8") + "\n" + readFileSync(new URL("../web/shared.css", import.meta.url), "utf8");

function patchJs(js, name, ctx) {
  const must = (from, to, label) => {
    const before = js;
    js = typeof from === "string" ? js.split(from).join(to) : js.replace(from, to);
    if (js === before) throw new Error(`web.mjs: patch "${label}" did not apply to ${name}.html`);
  };
  must('const SITE = "../site";', "const SITE = window.MC_BASE || \"\";", "SITE");
  must('let lang = params().get("lang") === "en" ? "en" : "vi";', 'let lang = document.documentElement.lang === "en" ? "en" : "vi";', "lang");
  // Built pages have their language in the address (/en/…), never in ?lang=: Back and Forward must not switch it.
  must('window.addEventListener("popstate", () => { const l = params().get("lang") === "en" ? "en" : "vi"; if (l !== lang) { lang = l; applyI18n(); listeners.forEach((f) => f(lang)); } });', "", "popstate");
  must(/function withLang\(href\) \{[\s\S]*?\n\}/, WITHLANG, "withLang");
  must(/function setLang\(l\) \{[\s\S]*?\n\}/, SETLANG, "setLang");
  must(/const THUMBS = new Set\(\[[^\]]*\]\);/, `const THUMBS = new Set(${json(ctx.thumbs)});`, "THUMBS");
  if (name === "collections") must(/const PREV = \{.*\};/, `const PREV = ${json(ctx.colImages)};`, "PREV");
  must(/fmtDate\("\d{4}-\d{2}-\d{2}"\)/g, "fmtDate(window.MC_BUILD)", "build date");
  if (name === "prompt") must('MC.params().get("id") ||', '(window.MC_ID || MC.params().get("id")) ||', "prompt id");
  if (name === "recipe") must('const id = p.get("id") || DEFAULT_ID;', "const id = window.MC_ID || p.get(\"id\") || DEFAULT_ID;", "recipe id");
  // A toast may carry one link; it then stays long enough to be used.
  must("function toast(msg) {", "function toast(msg, link) {", "toast link");
  must("<span>${esc(msg)}</span>`;", "<span>${esc(msg)}${link ? ` <a href=\"${esc(link.href)}\">${esc(link.text)}</a>` : \"\"}</span>`;", "toast link html");
  must("setTimeout(() => el.remove(), 360); }, 2200);", "setTimeout(() => el.remove(), 360); }, link ? 9000 : 2200);", "toast link time");
  // Highlight only word starts, as the search does ("phụ đề" no longer lights up the "de" in "Video").
  must("while (i >= 0) { for (let k = i; k < i + tk.length; k++) marks[k] = true;", "while (i >= 0) { if (i === 0 || !/[\\p{L}\\p{N}]/u.test(text[i - 1])) for (let k = i; k < i + tk.length; k++) marks[k] = true;", "highlight");
  // Copying a prompt whose text points at "the code below" copies that code too.
  must('return p.license === "CC-BY-4.0" ? `${body}\\n\\n— ${p.attribution}` : body;', 'return (p.license === "CC-BY-4.0" ? `${body}\\n\\n— ${p.attribution}` : body) + (p.code && p.prompt?.orig ? MC_CODE(p.code) : "");', "copy with code");
  // Palette rows: only a real command is offered as "Copy install".
  must("h += it.install ? `<pre>", "h += it.install && MC_INSTALL.isCmd(it) ? `<pre>", "palette install");
  must('d.type === "skill" && d.it.install) copyInstall(d.it.install)', 'd.type === "skill" && MC_INSTALL.isCmd(d.it)) copyInstall(d.it.install)', "palette mod+enter");
  // Esc closes the palette from its buttons too, not only from the search field.
  must('document.addEventListener("focusin", (e) => { if (palette.isOpen', 'document.addEventListener("keydown", (e) => { if (e.key === "Escape" && palette.isOpen) { e.preventDefault(); palette.close(); } });\n  document.addEventListener("focusin", (e) => { if (palette.isOpen', "palette esc");
  // Shift+Tab leaves the field for the panel's buttons; it no longer changes the scope at the same time, which redrew the button it had just reached.
  must('else if (e.key === "Tab") { e.preventDefault(); const ks = palette.scopes()', 'else if (e.key === "Tab" && !e.shiftKey) { e.preventDefault(); const ks = palette.scopes()', "palette shift tab");
  // Palette search: Vietnamese marks count, the title weighs most, one typing slip is forgiven when nothing else matches.
  must(/function search\(q, type\) \{[\s\S]*?\n\}/, () => `function search(q, type) {
  if (!index || !q.trim()) return [];
  const T = (d) => (d.it.title ? d.it.title.vi + " " + d.it.title.en : d.it.name);
  const B = (d) => [d.it.summary?.vi, d.it.summary?.en, d.it.author, d.it.engine, ...(d.it.engines || []), ...(d.it.tags || []), ...(d.it.focus || []).flatMap((f) => [L.focus.vi[f], L.focus.en[f]]), d.it.id && MC_ALSO(d.it)].filter(Boolean).join(" . ");
  for (const loose of [false, true]) {
    const out = [];
    for (const d of index.docs) { if (type && d.type !== type) continue; const s = MC_MATCH(q, d, () => T(d), () => B(d), loose); if (s) out.push([s + (d.it.preview || d.type === "recipe" ? 2 : 0), d]); }
    const phrase = !loose && out.length && MC_PHRASE(q), exact = phrase ? out.filter(([, d]) => phrase(T(d) + " . " + B(d))) : [];
    if (exact.length) return exact.sort((a, b) => b[0] - a[0]).map((x) => x[1]);
    if (out.length) return out.sort((a, b) => b[0] - a[0]).map((x) => x[1]);
  }
  return [];
}`, "palette search");
  must('const groups = [["prompt", t("grpPrompt")], ["skill", t("grpSkill")], ["collection", t("grpCol")], ["recipe", t("grpRecipe")]];', 'const groups = [["recipe", t("grpRecipe")], ["prompt", t("grpPrompt")], ["skill", t("grpSkill")], ["collection", t("grpCol")]];', "palette order");
  // Generated covers (web/cover.js): text-only prompt tiles get the motif under their text, and the
  // palette preview of an item without an image gets the motif instead of its initials.
  must('return `<div class="textonly" data-excerpt="${esc(it.id)}">', 'return `<div class="textonly mc-tx" data-excerpt="${esc(it.id)}" style="--cv-h:${MC_COVER.hue(it)}">${MC_COVER.svg(it.id)}', "text tile cover");
  must('`<div style="position:absolute;inset:0;display:grid;place-items:center;font:600 28px var(--mono);color:var(--ink-3)">${esc(initials(it))}</div>`', "MC_COVER.fill(it)", "palette cover");
  // Small square thumbnails (skills list, home rows, palette rows): the cover's motif instead of initials.
  must('probeThumb(el.dataset.thumb).then((ok) => { if (ok) el.innerHTML = `<img src="${skillThumb(el.dataset.thumb)}" alt="" loading="lazy">`; }); });',
    'probeThumb(el.dataset.thumb).then((ok) => { if (ok) el.innerHTML = `<img src="${skillThumb(el.dataset.thumb)}" alt="" loading="lazy">`; else if (window.MC_COVER) MC_COVER.mini(el); }); });', "mini cover");
  const out = `window.MC_ENGINE = ${json(ctx.coverEngines || {})};\nwindow.MC_MARKS = ${json(ctx.coverMarks || {})};\n` + SHARED_JS + "\n" + COVER_JS + "\n" + (KIT_PAGES.has(name) ? KIT_JS + "\n" : "") + js + (name === "index" ? `\n;window.MC_HERO = ${json(heroData(ctx.href))};\n${HERO_JS}` : "") + LINKFIX;
  try { new vm.Script(out, { filename: `${name}.js` }); } catch (e) { throw new Error(`web.mjs: ${name}.js does not parse: ${e.message}`); }
  return out;
}

/* ---------- template parsing ---------- */
function parseTemplate(root, name) {
  let html = readFileSync(`${root}/web/templates/${PARTIAL.has(name) ? "404" : name}.html`, "utf8");
  if (PARTIAL.has(name)) {
    const own = readFileSync(`${root}/web/pages/${name}.html`, "utf8"), cut = (s, a, b, from = s.indexOf(a)) => s.slice(from, s.indexOf(b, from) + b.length);
    for (const [a, b] of [["<style>", "</style>"], ["<main", "</main>"], ["<script>", "</script>"]]) html = html.replace(cut(html, a, b, html.lastIndexOf(a)), () => cut(own, a, b));
  }
  const css = [], js = [];
  let body = html.slice(html.indexOf("<body"), html.lastIndexOf("</body>") + 7);
  body = body.replace(/^<body[^>]*>/, "").replace(/<\/body>$/, "");
  for (const m of html.matchAll(/<style>([\s\S]*?)<\/style>/g)) css.push(m[1]);
  for (const m of body.matchAll(/<script>([\s\S]*?)<\/script>/g)) js.push(m[1]);
  body = body.replace(/<style>[\s\S]*?<\/style>/g, "").replace(/<script>[\s\S]*?<\/script>/g, "");
  return { css: css.join("\n"), js: js.join("\n;\n"), body };
}

/* ---------- static-markup localisation and link rewriting ---------- */
function localise(body, dict) {
  const tr = (k) => { const v = dict[k]; return typeof v === "string" ? v : null; };
  // leaf elements: <tag … data-i18n="k" …>text</tag>
  body = body.replace(/<([a-z][a-z0-9]*)((?:\s[^>]*?)?\sdata-i18n="([^"]+)"[^>]*)>([^<]*)<\/\1>/g, (all, tag, attrs, k) => {
    const v = tr(k); return v == null ? all : `<${tag}${attrs}>${esc(v)}</${tag}>`;
  });
  // attributes: data-i18n-attr="aria-label:k;placeholder:k2"
  body = body.replace(/<([a-z][a-z0-9]*)((?:\s[^>]*?)?\sdata-i18n-attr="([^"]+)"[^>]*)>/g, (all, tag, attrs, spec) => {
    let a = attrs;
    for (const pair of spec.split(";")) {
      const [attr, k] = pair.split(":"); const v = tr(k); if (v == null) continue;
      const re = new RegExp(`\\s${attr}="[^"]*"`);
      a = re.test(a) ? a.replace(re, ` ${attr}="${esc(v)}"`) : a + ` ${attr}="${esc(v)}"`;
    }
    return `<${tag}${a}>`;
  });
  return body;
}
function rewriteLinks(body, lang, href, defaults) {
  return body.replace(/\s(href|src|poster)="([^"]*)"/g, (all, attr, v) => {
    if (v.startsWith("../site/")) {
      const p = v.slice(7);
      const page = p === "/" || !/\.[a-z0-9]+$/i.test(p) && /^\/(p|e|skills|prompts|prompt-library|recipes|compare|elements|agents|about)\//.test(p);
      return ` ${attr}="${href(lang === "en" && page ? "/en" + p : p)}"`;
    }
    const m = /^([a-z0-9-]+)\.html(\?[^#"]*)?(#[^"]*)?$/.exec(v);
    if (!m || !ROUTES[m[1]]) return all;
    const sp = new URLSearchParams((m[2] || "").slice(1).replace(/&amp;/g, "&")); sp.delete("lang");
    const id = sp.get("id") || defaults[m[1]]; sp.delete("id");
    const qs = sp.toString();
    return ` ${attr}="${href(routeOf(m[1], lang, id))}${qs ? "?" + qs.replace(/&/g, "&amp;") : ""}${m[3] || ""}"`;
  });
}

/** Replace the children of the <div id="…"> (divs nested inside are counted). */
function replaceInner(body, id, inner) {
  const open = new RegExp(`<div[^>]*\\sid="${id}"[^>]*>`).exec(body);
  if (!open) throw new Error(`web.mjs: no <div id="${id}">`);
  const start = open.index + open[0].length;
  const tag = /<div\b[^>]*>|<\/div>/g; tag.lastIndex = start;
  let depth = 1, m;
  while (depth && (m = tag.exec(body))) depth += m[0] === "</div>" ? -1 : 1;
  if (depth) throw new Error(`web.mjs: unclosed <div id="${id}">`);
  return body.slice(0, start) + inner + body.slice(m.index);
}

/* ---------- build ---------- */
export function buildWeb(ctx) {
  const { root, write, href, abs, config, LANGS, build, fontCss, fontPreload } = ctx;
  const defaults = { prompt: ctx.defaultPromptId, recipe: ctx.defaultRecipeId };
  const T = {};
  for (const name of TEMPLATES) {
    const { css, js, body } = parseTemplate(root, name);
    const dict = strings(js);
    const outJs = patchJs(js, name, ctx);
    const allCss = css + "\n" + COVER_CSS + (KIT_PAGES.has(name) ? "\n" + KIT_CSS : "") + (name === "index" ? "\n" + HERO_CSS : "");
    const v = createHash("sha1").update(allCss + outJs).digest("hex").slice(0, 10);
    write(`assets/d/${name}.css`, fontCss + "\n" + allCss);
    write(`assets/d/${name}.js`, outJs);
    T[name] = { body, dict, v };
  }

  const routesJs = json(ROUTES), defaultsJs = json(defaults);
  return function page(name, lang, { id = null, title, description, image, jsonld, pre = null, extra = "", head = "", noindex = false }) {
    const t = T[name];
    const path = routeOf(name, lang, id);
    const alt = Object.fromEntries(LANGS.map((l) => [l, routeOf(name, l, id)]));
    let body = localise(t.body, { ...t.dict.vi, ...(lang === "en" ? t.dict.en : {}) });
    body = rewriteLinks(body, lang, href, defaults);
    if (pre) for (const [elId, inner] of Object.entries(pre)) body = replaceInner(body, elId, inner);
    const theme = `(()=>{let t;try{t=localStorage.getItem("mc-theme")}catch(e){}if(!t)t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t})()`;
    // One 404 page serves both languages: the address says which one was asked for.
    const lang404 = name === "404" ? `<script>if(location.pathname.startsWith(${json(href("/en/"))}))document.documentElement.lang="en"</script>\n` : "";
    return `<!doctype html>
<html lang="${lang}">
<head>
${lang404}<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="color-scheme" content="light dark">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${abs(path)}">
${LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${abs(alt[l])}">`).join("\n")}
<link rel="alternate" hreflang="x-default" href="${abs(alt.vi)}">`}
<meta property="og:site_name" content="${esc(config.name[lang])}"><meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${abs(path)}"><meta property="og:image" content="${esc(image || abs("/assets/brand/share.jpg"))}"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${href("/assets/brand/favicon.ico")}" sizes="32x32"><link rel="icon" href="${href("/assets/brand/favicon.svg")}" type="image/svg+xml">
<link rel="apple-touch-icon" href="${href("/assets/brand/apple-touch-icon.png")}"><link rel="manifest" href="${href("/assets/brand/site.webmanifest")}">
<link rel="alternate" type="text/plain" title="llms.txt" href="${href("/llms.txt")}">
<link rel="alternate" type="application/json" title="catalog" href="${href("/api/catalog.json")}">
${fontPreload}
<script>${theme}</script>
<link rel="stylesheet" href="${href(`/assets/d/${name}.css`)}?v=${t.v}">
${jsonld ? `<script type="application/ld+json">${json(jsonld)}</script>` : ""}${head}
</head>
<body>
${body}
${extra}
<script>window.MC_BASE=${json(href("").replace(/\/$/, ""))};window.MC_ROUTES=${routesJs};window.MC_DEFAULT_ID=${defaultsJs};window.MC_ID=${json(id)};window.MC_BUILD=${json(build)};</script>
<script src="${href(`/assets/d/${name}.js`)}?v=${t.v}" defer></script>
</body>
</html>
`;
  };
}
