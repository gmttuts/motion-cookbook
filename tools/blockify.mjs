// Turn an entry's standalone demo into a HyperFrames registry block, and mount it in a scratch project.
// The demo stays the single source; the block is derived on every build.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, cpSync, existsSync } from "node:fs";
import { join, relative, dirname } from "node:path";

const TIMELINE_MAIN = /__timelines\s*\[\s*(["'])main\1\s*\]|__timelines\.main\b/g;

/** Block HTML: the root composition id and timeline key become the entry id. */
export function blockHtml(id, demoDir) {
  const html = readFileSync(join(demoDir, "index.html"), "utf8");
  // Every reference to "main" (the root attribute, CSS and JS selectors) means this composition.
  const roots = html.match(/<[a-z]+\b[^>]*\bdata-composition-id\s*=\s*["']main["']/gi) ?? [];
  if (roots.length !== 1) throw new Error(`${id}: expected one element with data-composition-id="main", found ${roots.length}`);
  if (!TIMELINE_MAIN.test(html)) throw new Error(`${id}: no window.__timelines["main"] registration`);
  TIMELINE_MAIN.lastIndex = 0;
  return html
    .replace(/data-composition-id\s*=\s*(["'])main\1/g, `data-composition-id=$1${id}$1`)
    .replace(TIMELINE_MAIN, `__timelines["${id}"]`);
}

/** Every file under demo/assets, as paths relative to the demo folder. */
export function assetFiles(demoDir) {
  const out = [];
  const walk = (d) => {
    if (!existsSync(d)) return;
    for (const f of readdirSync(d).sort()) {
      if (f.startsWith(".")) continue;
      const p = join(d, f);
      if (statSync(p).isDirectory()) walk(p);
      else out.push(relative(demoDir, p));
    }
  };
  walk(join(demoDir, "assets"));
  return out;
}

/** Variables in HyperFrames' declared form, read from the demo. */
export function declaredVariables(demoDir) {
  const html = readFileSync(join(demoDir, "index.html"), "utf8");
  const m = html.match(/data-composition-variables\s*=\s*'([^']*)'/);
  return m ? JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&#39;/g, "'")) : [];
}

/** Install the block into a project folder exactly as `hyperframes add` would. */
export function installBlock(id, demoDir, projectDir) {
  mkdirSync(join(projectDir, "compositions"), { recursive: true });
  writeFileSync(join(projectDir, "compositions", `${id}.html`), blockHtml(id, demoDir));
  for (const rel of assetFiles(demoDir)) {
    mkdirSync(dirname(join(projectDir, rel)), { recursive: true });
    cpSync(join(demoDir, rel), join(projectDir, rel));
  }
}

/** The snippet a user pastes into their index.html. */
export function mountSnippet(entry, values) {
  const f = entry.format;
  const vv = values && Object.keys(values).length ? ` data-variable-values='${JSON.stringify(values).replace(/'/g, "&#39;")}'` : "";
  return `<div id="${entry.id}-host" data-composition-id="${entry.id}" data-composition-src="compositions/${entry.id}.html"${vv} data-start="0" data-duration="${f.duration_s}" data-track-index="1" data-track-kind="graphics" data-width="${f.width}" data-height="${f.height}"></div>`;
}

/** A minimal host project that mounts the block once. */
export function hostProject(entry, demoDir, projectDir, values) {
  installBlock(entry.id, demoDir, projectDir);
  const f = entry.format;
  writeFileSync(join(projectDir, "hyperframes.json"), JSON.stringify({
    $schema: "https://hyperframes.heygen.com/schema/hyperframes.json",
    paths: { blocks: "compositions", components: "compositions/components", assets: "assets" },
  }, null, 2));
  writeFileSync(join(projectDir, "index.html"), `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8">
<script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
<style>html,body{margin:0;width:${f.width}px;height:${f.height}px;overflow:hidden;background:#000}</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="${f.duration_s}" data-width="${f.width}" data-height="${f.height}">
${mountSnippet(entry, values)}
</div>
<script>window.__timelines = window.__timelines || {}; window.__timelines["main"] = gsap.timeline({ paused: true });</script>
</body>
</html>
`);
}
