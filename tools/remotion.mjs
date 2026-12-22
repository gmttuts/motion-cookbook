// Remotion entries: one .tsx file in demo/ with one exported component. That file is the exact demo,
// the Remotion Element the site publishes (`npx remotion elements use <page>`), and the zip's component.
// The shared harness in engines/remotion (pinned versions, node_modules) bundles, renders and checks it.
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, dirname, resolve, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const HARNESS = join(ROOT, "engines", "remotion");
export const REMOTION_VERSION = JSON.parse(readFileSync(join(HARNESS, "package.json"), "utf8")).dependencies.remotion;
/** Imports an Element may use without declaring a version: Remotion's own packages and React. */
const BUILT_IN = new Set(["react", "react-dom", "remotion"]);

/** The demo file of a Remotion entry and its one exported component. */
export function readComponent(demoDir) {
  const files = existsSync(demoDir) ? readdirSync(demoDir).filter((f) => f.endsWith(".tsx")) : [];
  if (files.length !== 1) return { error: `demo/ must hold exactly one .tsx file (found ${files.length})` };
  const file = files[0];
  const source = readFileSync(join(demoDir, file), "utf8");
  const exportsFound = [...source.matchAll(/^export\s+(?:const|function)\s+([A-Za-z_]\w*)/gm)].map((m) => m[1]);
  const otherExports = /^export\s+(?:default|\{|\*|let|var|class|type|interface|enum)/m.test(source);
  if (exportsFound.length !== 1 || otherExports) return { file, source, error: "the component file must export exactly one named component and nothing else (Remotion Elements rule)" };
  const name = exportsFound[0];
  // Defaults of the destructured props: ({ lang = "vi", product = "Nhịp" }: Props)
  const sig = source.slice(source.search(new RegExp(`export\\s+(?:const|function)\\s+${name}\\b`)));
  const params = sig.match(/\(\s*\{([\s\S]*?)\}\s*:\s*\w+\s*\)/)?.[1] ?? "";
  const defaults = {};
  for (const m of params.matchAll(/(\w+)\s*=\s*("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|-?\d+(?:\.\d+)?|true|false)/g))
    defaults[m[1]] = JSON.parse(m[2].startsWith("'") ? `"${m[2].slice(1, -1).replace(/"/g, '\\"')}"` : m[2]);
  const imports = [...source.matchAll(/^import\s[^;]*?from\s+["']([^"']+)["']/gm)].map((m) => m[1]);
  return { file, source, name, defaults, imports };
}

/** Files an entry ships in demo/public/<id>/...: installed into the user's public/ and read with staticFile(). */
export function publicFiles(demoDir) {
  const base = join(demoDir, "public");
  if (!existsSync(base)) return [];
  const out = [];
  const walk = (d) => { for (const f of readdirSync(d).sort()) { if (f.startsWith(".")) continue; const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else out.push(relative(base, p).split("\\").join("/")); } };
  walk(base);
  return out;
}

/** npm packages the Element declares: @remotion/* without a version, React and remotion not at all. */
export function elementDependencies(imports) {
  const deps = new Map();
  const problems = [];
  for (const spec of imports) {
    if (spec.startsWith(".")) { problems.push(`relative import ${spec}: an Element is one file`); continue; }
    const pkg = spec.startsWith("@") ? spec.split("/").slice(0, 2).join("/") : spec.split("/")[0];
    if (BUILT_IN.has(pkg)) continue;
    if (pkg.startsWith("@remotion/")) deps.set(pkg, { name: pkg, version: null });
    else problems.push(`import ${pkg}: only remotion, react and @remotion/* packages are allowed so far`);
  }
  return { dependencies: [...deps.values()], problems };
}

/** The Remotion Element payload for an entry, built with Remotion's own createElementPayload. */
export function elementPayload(entry, demoDir, assetUrl = null, lang = null) {
  const require = createRequire(join(HARNESS, "package.json"));
  const { createElementPayload, serializeElementPayloadForHtml } = require("@remotion/studio-protocol");
  const c = readComponent(demoDir);
  if (c.error) throw new Error(c.error);
  const { dependencies, problems } = elementDependencies(c.imports);
  if (problems.length) throw new Error(problems.join("; "));
  const payload = createElementPayload({
    displayName: entry.title.en,
    slug: entry.id,
    sourceCode: c.source,
    dependencies,
    dimensions: { width: entry.format.width, height: entry.format.height },
    durationInFrames: Math.round(entry.format.duration_s * entry.format.fps),
    initialProps: Object.fromEntries(entry.variables.map((v) => [v.id, v.id === "lang" && lang ? lang : v.default])),
    // Assets need a public https URL, so the site passes assetUrl; build-time payloads omit them.
    assets: assetUrl ? publicFiles(demoDir).map((rel) => ({ path: rel, type: "url", url: assetUrl(rel) })) : [],
  });
  return { payload, html: serializeElementPayloadForHtml(payload), component: c.name, file: c.file };
}

function run(cmd, argv, opts = {}) {
  const t0 = performance.now();
  const r = spawnSync(cmd, argv, { encoding: "utf8", maxBuffer: 64 << 20, cwd: HARNESS, ...opts });
  return { ...r, seconds: +((performance.now() - t0) / 1000).toFixed(2) };
}
const bin = (name) => join(HARNESS, "node_modules", ".bin", name);

/**
 * Write the harness for one entry: the component, the Element source as it ships in the payload, and a
 * root with four compositions: main (the demo), probe-a / probe-b (clip probe) and element (the Element
 * mounted the way Studio inserts it, inside a <Sequence> on a host composition).
 */
export function prepare(entry, demoDir) {
  const work = join(HARNESS, ".work", entry.id);
  rmSync(work, { recursive: true, force: true });
  mkdirSync(work, { recursive: true });
  const c = readComponent(demoDir);
  if (c.error) throw new Error(c.error);
  const el = elementPayload(entry, demoDir);
  writeFileSync(join(work, c.file), c.source);
  if (existsSync(join(demoDir, "public"))) cpSync(join(demoDir, "public"), join(work, "public"), { recursive: true });
  writeFileSync(join(work, "Element.element.tsx"), el.payload.element.sourceCode);
  const f = entry.format;
  const frames = Math.round(f.duration_s * f.fps);
  const defaults = Object.fromEntries(entry.variables.map((v) => [v.id, v.default]));
  const NO_FX = "text-shadow:none!important;box-shadow:none!important;filter:none!important";
  const NO_CLIP = "overflow:visible!important;clip-path:none!important;mask:none!important;-webkit-mask:none!important";
  writeFileSync(join(work, "Root.tsx"), `import type React from "react";
import { AbsoluteFill, Composition, Sequence } from "remotion";
import { ${c.name} as Demo } from "./${c.file.replace(/\.tsx$/, "")}";
import { ${c.name} as Element } from "./Element.element";

type P = Record<string, unknown>;
const D = Demo as unknown as React.FC<P>;
const E = Element as unknown as React.FC<P>;
const defaults: P = ${JSON.stringify(defaults)};
const Probe = (css: string) => (p: P) => (<AbsoluteFill><style>{${JSON.stringify(`*,*::before,*::after{`)} + css + "}"}</style><D {...p} /></AbsoluteFill>);
const ProbeA = Probe(${JSON.stringify(NO_FX)});
const ProbeB = Probe(${JSON.stringify(`${NO_FX};${NO_CLIP}`)});
const Host = (p: P) => (<AbsoluteFill style={{ background: "#7f7f7f" }}><Sequence durationInFrames={${frames}}><E {...p} /></Sequence></AbsoluteFill>);
const common = { durationInFrames: ${frames}, fps: ${f.fps}, width: ${f.width}, height: ${f.height}, defaultProps: defaults };

export const Root = () => (
  <>
    <Composition id="main" component={D} {...common} />
    <Composition id="probe-a" component={ProbeA} {...common} />
    <Composition id="probe-b" component={ProbeB} {...common} />
    <Composition id="element" component={Host} {...common} />
  </>
);
`);
  writeFileSync(join(work, "index.ts"), `import { registerRoot } from "remotion";\nimport { Root } from "./Root";\nregisterRoot(Root);\n`);
  writeFileSync(join(work, "tsconfig.json"), JSON.stringify({
    compilerOptions: { target: "ES2022", module: "Preserve", moduleResolution: "Bundler", jsx: "react-jsx", strict: true, noEmit: true, noUnusedLocals: true, noUnusedParameters: true, lib: ["ES2022", "DOM"], skipLibCheck: true, types: [] },
    include: ["*.ts", "*.tsx"],
  }, null, 2));
  return { work, component: c.name, file: c.file, frames };
}

/** TypeScript strict check of the component, as `remotion elements use` projects compile it. */
export function typecheck(work) {
  const r = run(bin("tsc"), ["-p", join(work, "tsconfig.json")]);
  const errors = (r.stdout + r.stderr).split("\n").filter((l) => /error TS\d+/.test(l)).map((l) => l.replace(work + "/", ""));
  return { ok: r.status === 0, errors, seconds: r.seconds };
}

export function bundle(work) {
  const out = join(work, "bundle");
  const pub = existsSync(join(work, "public")) ? ["--public-dir", join(work, "public")] : [];
  const r = run(bin("remotion"), ["bundle", join(work, "index.ts"), "--out-dir", out, ...pub, "--log", "error"]);
  return r.status === 0 && existsSync(join(out, "index.html")) ? { ok: true, dir: out, seconds: r.seconds } : { ok: false, error: (r.stderr || r.stdout).slice(-800) };
}

/** One retry: the first render on a machine downloads Chrome Headless Shell and can time out. */
function runTwice(argv) {
  let r = run(bin("remotion"), argv);
  if (r.status !== 0) r = run(bin("remotion"), argv);
  return r;
}

export function renderVideo(bundleDir, props, out) {
  const r = runTwice(["render", bundleDir, "main", out, `--props=${JSON.stringify(props)}`, "--codec=h264", "--color-space=bt709", "--overwrite", "--timeout=60000", "--log=error"]);
  return r.status === 0 && existsSync(out) ? { ok: true, seconds: r.seconds } : { ok: false, error: (r.stderr || r.stdout).slice(-800) };
}

/** Lossless PNG of one frame of a composition. */
export function still(bundleDir, composition, frame, props, out) {
  const r = runTwice(["still", bundleDir, composition, out, `--frame=${frame}`, `--props=${JSON.stringify(props)}`, "--image-format=png", "--overwrite", "--timeout=60000", "--log=error"]);
  return r.status === 0 && existsSync(out) ? out : null;
}

/** A Remotion project to download: npm install, then studio or render. */
export function projectFiles(entry, demoDir) {
  const c = readComponent(demoDir);
  const { dependencies } = elementDependencies(c.imports);
  const h = JSON.parse(readFileSync(join(HARNESS, "package.json"), "utf8"));
  const f = entry.format;
  const defaults = Object.fromEntries(entry.variables.map((v) => [v.id, v.default]));
  const pkg = {
    name: entry.id, private: true, license: "Apache-2.0",
    scripts: { dev: "remotion studio", render: `remotion render ${entry.id} out/${entry.id}.mp4`, "render:en": `remotion render ${entry.id} out/${entry.id}-en.mp4 --props='{"lang":"en"}'` },
    dependencies: Object.fromEntries([["@remotion/cli", h.dependencies["@remotion/cli"]], ...dependencies.map((d) => [d.name, h.dependencies[d.name] ?? REMOTION_VERSION]), ["react", h.dependencies.react], ["react-dom", h.dependencies["react-dom"]], ["remotion", REMOTION_VERSION]].sort()),
    devDependencies: { "@types/react": h.devDependencies["@types/react"], typescript: h.devDependencies.typescript },
  };
  return {
    "package.json": JSON.stringify(pkg, null, 2) + "\n",
    "remotion.config.ts": `import { Config } from "@remotion/cli/config";\n\nConfig.setVideoImageFormat("jpeg");\nConfig.setOverwriteOutput(true);\n`,
    "tsconfig.json": JSON.stringify({ compilerOptions: { target: "ES2022", module: "Preserve", moduleResolution: "Bundler", jsx: "react-jsx", strict: true, noEmit: true, lib: ["ES2022", "DOM"], skipLibCheck: true }, exclude: ["remotion.config.ts"] }, null, 2) + "\n",
    "src/index.ts": `import { registerRoot } from "remotion";\nimport { Root } from "./Root";\n\nregisterRoot(Root);\n`,
    "src/Root.tsx": `import { Composition } from "remotion";\nimport { ${c.name} } from "./${c.file.replace(/\.tsx$/, "")}";\n\n// Props are the entry's variables. Change them here, in Studio's props panel, or with --props on render.\nexport const Root = () => (\n  <Composition\n    id="${entry.id}"\n    component={${c.name}}\n    durationInFrames={${Math.round(f.duration_s * f.fps)}}\n    fps={${f.fps}}\n    width={${f.width}}\n    height={${f.height}}\n    defaultProps={${JSON.stringify(defaults)}}\n  />\n);\n`,
    [`src/${c.file}`]: c.source,
  };
}
