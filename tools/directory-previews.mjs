#!/usr/bin/env node
// Fetch a small preview image for each directory item and record where it came from.
//
// Run locally (needs `gh`, `ffmpeg`, `cwebp`, `webpmux`, `dwebp`). CI does not run it: the images
// are committed in directory/previews/ and listed in directory/previews.json.
//
// Sources, in order of preference:
//   1. github-og   the repository's own social preview image (only when the owner uploaded one)
//   2. site-og     the website's own og:image (items without a repository)
//   3. readme      the first image in the README that is stored in the repository itself, and only
//                  when the repository is under a permissive licence. Images that show other people's
//                  videos (collections that store covers named after post ids) are skipped.
//   4. repo-demo   a demo GIF or video stored in the repository, picked by hand, permissive licence only.
//                  Set "pick": {"path": "<file in the repo>", "at": 0.4, "crop": [x, y, w, h]} on the
//                  item's entry (at = how far into the clip, crop = fractions of the frame), then run
//                  with --only <id>. The file is read at the repository's current commit, which is kept
//                  in "from". Portrait clips are centred on a blurred copy of themselves at 16:9.
//   5. org-logo    the GitHub avatar of the organisation that owns the repository (never a person's
//                  avatar), centred on a 16:9 field of its own edge colour. Items without a repository
//                  can name the organisation with "logo": "<github login>" on their entry.
// Items with none of these get the generated cover the site draws on its own.
//
//   node tools/directory-previews.mjs            fetch items that have no preview yet
//   node tools/directory-previews.mjs --refresh  fetch every item again
//   node tools/directory-previews.mjs --only id1,id2
//
// Look at the images afterwards. A weak one (blank frame, a bare logo, a cropped banner, an image that
// is not about the item) is turned off by setting {"file": null, "source": "cover", "skip": "<reason>"}.
import { readFileSync, writeFileSync, existsSync, mkdirSync, mkdtempSync, rmSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { licenseGroup } from "./directory.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DIR = join(ROOT, "directory");
const OUT = join(DIR, "previews");
const META = join(DIR, "previews.json");
const args = process.argv.slice(2);
const refresh = args.includes("--refresh");
const only = args.includes("--only") ? new Set(args[args.indexOf("--only") + 1].split(",")) : null;
const read = (f) => JSON.parse(readFileSync(f, "utf8"));
const items = ["skills.json", "prompts.json"].flatMap((f) => { const j = read(join(DIR, f)); return j.items || j; });
const meta = existsSync(META) ? read(META) : {};
mkdirSync(OUT, { recursive: true });

const run = (cmd, a, opts = {}) => execFileSync(cmd, a, { stdio: ["ignore", "pipe", "pipe"], maxBuffer: 64 << 20, ...opts });
const gh = (a) => JSON.parse(run("gh", a).toString());

async function get(url, max = 30 << 20) {
  const r = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(30000), headers: { "user-agent": "motion-cookbook-preview-fetcher" } });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  const len = Number(r.headers.get("content-length") || 0);
  if (len > max) throw new Error(`too large (${len}) ${url}`);
  const buf = Buffer.from(await r.arrayBuffer());
  if (buf.length > max) throw new Error(`too large ${url}`);
  return { buf, type: r.headers.get("content-type") || "", url: r.url };
}

// Social preview images for every repository in one GraphQL call.
async function repoOg(repos) {
  const out = {};
  for (let i = 0; i < repos.length; i += 60) {
    const part = repos.slice(i, i + 60);
    const q = `query{${part.map((r, k) => { const [o, n] = r.split("/"); return `r${k}:repository(owner:${JSON.stringify(o)},name:${JSON.stringify(n)}){openGraphImageUrl usesCustomOpenGraphImage}`; }).join("\n")}}`;
    let data = {};
    try { data = gh(["api", "graphql", "-f", `query=${q}`]).data || {}; } catch (e) { data = JSON.parse(e.stdout?.toString() || "{}").data || {}; }
    part.forEach((r, k) => { out[r] = data[`r${k}`] || null; });
  }
  return out;
}

const SKIP = /shields\.io|badge|badgen|star-history|contrib\.rocks|\.svg(\?|$)|visitor|hits\.|komarev|codecov|travis|\/actions\/|buymeacoffee|ko-fi|discord|twitter|sponsor|logo|wordmark|-mark\.|avatar|wechat|qrcode|qr-code|\/\d{15,}\.(jpe?g|png|webp|gif)/i;
function readmeImage(repo) {
  let j;
  try { j = gh(["api", `repos/${repo}/readme`]); } catch { return null; }
  if (!j.content) return null;
  const md = Buffer.from(j.content, "base64").toString("utf8");
  const base = j.download_url.replace(/[^/]+$/, "");
  const lower = repo.toLowerCase();
  // Only images stored in the repository itself.
  const own = (u) => {
    const l = u.toLowerCase();
    return l.startsWith(`https://raw.githubusercontent.com/${lower}/`) || l.startsWith(`https://github.com/${lower}/raw/`) || l.startsWith(`https://github.com/${lower}/blob/`) || l.startsWith(`https://cdn.jsdelivr.net/gh/${lower}@`) || l.startsWith(`https://${lower.split("/")[0]}.github.io/${lower.split("/")[1]}/`);
  };
  for (const m of md.matchAll(/!\[[^\]]*\]\(\s*<?([^)\s>]+)>?[^)]*\)|<img[^>]*?src=["']([^"']+)["']/gi)) {
    let u;
    try { u = new URL(m[1] || m[2], base).href; } catch { continue; }
    if (SKIP.test(u) || !own(u)) continue;
    return u.replace(/^https:\/\/github\.com\/([^/]+\/[^/]+)\/(blob|raw)\//, "https://raw.githubusercontent.com/$1/");
  }
  return null;
}

async function siteOg(url) {
  try {
    const { buf, url: final } = await get(url, 4 << 20);
    const html = buf.toString("utf8");
    const m = html.match(/<meta[^>]+(?:property|name)=["'](?:og:image|twitter:image)(?::src)?["'][^>]*>/i);
    if (!m) return null;
    const c = m[0].match(/content=["']([^"']+)["']/i);
    return c ? new URL(c[1].replace(/&amp;/g, "&"), final).href : null;
  } catch { return null; }
}

// Any input image -> 640px-wide WebP, first visible frame for animations.
function toWebp(buf, out, { at = 0.4, crop = null, wide = false } = {}) {
  const tmp = mkdtempSync(join(tmpdir(), "mc-prev-"));
  try {
    const src = join(tmp, "in");
    writeFileSync(src, buf);
    const png = join(tmp, "frame.png");
    const isWebp = buf.subarray(0, 4).toString() === "RIFF" && buf.subarray(8, 12).toString() === "WEBP";
    if (isWebp) {
      let still = src;
      if (buf.includes(Buffer.from("ANIM"))) {
        // A frame 40% of the way in: first frames of demos are often blank or a fade-in.
        const n = (run("webpmux", ["-info", src]).toString().match(/Number of frames:\s*(\d+)/) || [0, 1])[1];
        still = join(tmp, "f.webp");
        run("webpmux", ["-get", "frame", String(Math.max(1, Math.floor(n * 0.4))), src, "-o", still]);
      }
      run("dwebp", [still, "-o", png]);
    } else {
      // Animations: a frame 40% of the way in, since first frames of demos are often blank or a fade-in.
      const n = Number(run("ffprobe", ["-v", "error", "-select_streams", "v:0", "-count_packets", "-show_entries", "stream=nb_read_packets", "-of", "csv=p=0", src]).toString().trim()) || 1;
      const cut = crop ? `crop=iw*${crop[2]}:ih*${crop[3]}:iw*${crop[0]}:ih*${crop[1]},` : "";
      // wide: a portrait or square clip sits centred on a blurred, darkened copy of itself at 16:9.
      const vf = wide
        ? `select=gte(n\\,${Math.floor(n * at)}),${cut}split[a][b];[a]scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,boxblur=24:2,eq=brightness=-0.12[bg];[b]scale=-2:720[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2`
        : `select=gte(n\\,${Math.floor(n * at)}),${cut}scale='min(1280,iw)':-2`;
      run("ffmpeg", ["-v", "error", "-y", "-i", src, wide ? "-filter_complex" : "-vf", vf, "-frames:v", "1", png]);
    }
    run("cwebp", ["-quiet", "-q", "72", "-m", "6", "-resize", "640", "0", png, "-o", out]);
    return statSync(out).size;
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}

// An entry with "skip" (a reason) was looked at and rejected: keep the generated cover even on --refresh.
// The organisation that owns a login, or null for a person's account.
const ownerCache = {};
function orgOwner(login) {
  if (!(login in ownerCache)) {
    try { const o = gh(["api", `users/${login}`]); ownerCache[login] = o.type === "Organization" ? { login: o.login, avatarUrl: o.avatar_url } : null; } catch { ownerCache[login] = null; }
  }
  return ownerCache[login];
}

// A square logo -> 640x360 WebP: the logo at 60% of the height, centred on its own edge colour.
function logoWebp(buf, out) {
  const tmp = mkdtempSync(join(tmpdir(), "mc-logo-"));
  try {
    const src = join(tmp, "in"), flat = join(tmp, "flat.png"), png = join(tmp, "out.png");
    writeFileSync(src, buf);
    // Transparent logos sit on white.
    run("ffmpeg", ["-v", "error", "-y", "-i", src, "-filter_complex", "color=white:s=400x400[w];[0]scale=400:400,format=rgba[l];[w][l]overlay=format=auto,format=rgb24", "-frames:v", "1", flat]);
    const px = run("ffmpeg", ["-v", "error", "-i", flat, "-vf", "crop=8:8:4:4,scale=1:1:flags=area", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]);
    const hex = [...px.subarray(0, 3)].map((v) => v.toString(16).padStart(2, "0")).join("");
    run("ffmpeg", ["-v", "error", "-y", "-i", flat, "-filter_complex", `color=0x${hex}:s=1280x720[bg];[0]scale=432:432[l];[bg][l]overlay=(W-w)/2:(H-h)/2`, "-frames:v", "1", png]);
    run("cwebp", ["-quiet", "-q", "80", "-m", "6", "-resize", "640", "0", png, "-o", out]);
    return statSync(out).size;
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}

// An entry with "skip" only tries the hand-picked demo and the organisation logo.
const todo = items.filter((d) => (meta[d.id]?.pick || meta[d.id]?.logo || !meta[d.id]?.skip || only?.has(d.id)) && (only ? only.has(d.id) : refresh || !meta[d.id]));
const repos = [...new Set(todo.filter((d) => d.repo).map((d) => d.repo))];
const og = repos.length ? await repoOg(repos) : {};
let done = 0, none = 0;
for (const d of todo) {
  const cands = [];
  const pick = meta[d.id]?.pick;
  if (pick && d.repo && licenseGroup(d.license) === "permissive") {
    const sha = gh(["api", `repos/${d.repo}/commits/HEAD`]).sha;
    cands.push(["repo-demo", `https://raw.githubusercontent.com/${d.repo}/${sha}/${pick.path.split("/").map(encodeURIComponent).join("/")}`]);
  }
  const skipped = !!meta[d.id]?.skip;
  if (!skipped && d.repo && og[d.repo]?.usesCustomOpenGraphImage) cands.push(["github-og", og[d.repo].openGraphImageUrl]);
  if (!skipped && !d.url.startsWith("https://github.com/")) { const s = await siteOg(d.url); if (s) cands.push(["site-og", s]); }
  if (!skipped && d.repo && licenseGroup(d.license) === "permissive") { const r = readmeImage(d.repo); if (r) cands.push(["readme", r]); }
  const login = meta[d.id]?.logo || d.repo?.split("/")[0];
  const owner = login ? orgOwner(login) : null;
  if (owner) cands.push(["org-logo", owner.avatarUrl + (owner.avatarUrl.includes("?") ? "&" : "?") + "s=400"]);
  let ok = false;
  for (const [source, from] of cands) {
    try {
      const { buf } = await get(from);
      const file = `${d.id}.webp`;
      const wide = source === "repo-demo" && (() => { const t = mkdtempSync(join(tmpdir(), "mc-dim-")); try { writeFileSync(join(t, "in"), buf); const [w, h] = run("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", join(t, "in")]).toString().trim().split(",").map(Number); return w / h < 1.3; } finally { rmSync(t, { recursive: true, force: true }); } })();
      const size = source === "org-logo" ? logoWebp(buf, join(OUT, file)) : toWebp(buf, join(OUT, file), source === "repo-demo" ? { at: pick.at ?? 0.4, crop: pick.crop || null, wide } : {});
      meta[d.id] = { file, source, from, ...(source === "repo-demo" ? { pick } : {}), ...(meta[d.id]?.logo ? { logo: meta[d.id].logo } : {}), credit: source === "org-logo" ? `github.com/${owner.login}` : d.repo ? `github.com/${d.repo}` : new URL(d.url).host, fetched: new Date().toISOString().slice(0, 10) };
      console.log(`${d.id}: ${source} ${(size / 1024).toFixed(0)} KB`);
      ok = true; done++;
      break;
    } catch (e) { console.log(`${d.id}: ${source} failed: ${e.message.split("\n")[0]}`); }
  }
  if (!ok) { none++; meta[d.id] = { file: null, source: "cover", checked: new Date().toISOString().slice(0, 10) }; if (existsSync(join(OUT, `${d.id}.webp`))) rmSync(join(OUT, `${d.id}.webp`)); }
}
const sorted = Object.fromEntries(Object.keys(meta).filter((k) => items.some((d) => d.id === k)).sort().map((k) => [k, meta[k]]));
writeFileSync(META, JSON.stringify(sorted, null, 1) + "\n");
console.log(`previews: ${done} fetched, ${none} use the generated cover, ${Object.values(sorted).filter((m) => m.file).length} in total`);
