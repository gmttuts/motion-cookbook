// Reads every tween of the HyperFrames recipes out of their real GSAP timelines and writes entries/<id>/motion.json.
//   CHROME=/path/to/chrome-headless-shell PUPPETEER=/path/to/puppeteer-core.js node tools/motion-tweens.mjs [id…]
// The Remotion and fframes versions of a recipe follow the same timing, so tools/site.mjs shows them the same numbers.
import { readFileSync, readdirSync, writeFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const puppeteer = (await import(pathToFileURL(process.env.PUPPETEER || "puppeteer-core").href.replace(/^file:.*\/puppeteer-core$/, "puppeteer-core"))).default;
const ids = process.argv.slice(2).length ? process.argv.slice(2) : readdirSync(join(ROOT, "entries")).filter((d) => existsSync(join(ROOT, "entries", d, "demo", "index.html")));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME, args: ["--allow-file-access-from-files"] });
await Promise.all(ids.map(async (id) => {
  const file = join(ROOT, "entries", id, "demo", "index.html"), page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });
  await page.goto(pathToFileURL(file).href, { waitUntil: "load" });
  await page.waitForFunction(() => window.__timelines && Object.keys(window.__timelines).length, { timeout: 30000 });
  const rows = await page.evaluate(() => {
    const tl = Object.values(window.__timelines)[0], out = [], r = (x) => +x.toFixed(3);
    const SKIP = new Set(["ease", "duration", "delay", "stagger", "overwrite", "immediateRender", "id", "data", "onUpdate", "onComplete", "onStart", "parent", "startAt", "lazy", "paused", "repeat", "yoyo", "transformOrigin", "svgOrigin", "modifiers", "keyframes", "snap", "runBackwards", "stringFilter", "force3D", "onUpdateParams", "callbackScope", "transformPerspective"]);
    const name = (t) => (t.id ? t.id : t.classList?.length ? t.classList[0] : t.closest?.("[id]") ? t.closest("[id]").id + " " + t.tagName.toLowerCase() : t.tagName ? t.tagName.toLowerCase() : "value");
    for (const tw of tl.getChildren(true, true, false)) {
      if (!tw.duration() || !tw.targets) continue;
      let at = tw.startTime(), p = tw.parent; while (p && p !== tl) { at += p.startTime(); p = p.parent; }
      const v = tw.vars, props = Object.keys(v).filter((k) => !SKIP.has(k)), ease = typeof v.ease === "string" ? v.ease : v.ease ? "custom" : window.gsap.defaults().ease || "power1.out";
      out.push({ what: tw.targets().map(name)[0], n: tw.targets().length, prop: props.slice(0, 3).join(", "), at: r(at), dur: r(tw.duration()), ease });
    }
    out.sort((a, b) => a.at - b.at);
    // Tweens made in a loop or by a stagger are one line: "3 ×, 0.12 s apart".
    const by = new Map();
    for (const x of out) { const k = [x.what.replace(/[-_]?\d+$/, ""), x.prop, x.dur, x.ease].join("|"); (by.get(k) || by.set(k, []).get(k)).push(x); }
    const rows = []; for (const g of by.values()) {
      const gap = g.length > 1 ? g.slice(1).map((x, i) => r(x.at - g[i].at)) : [], even = gap.length && gap.every((d) => Math.abs(d - gap[0]) < 0.002);
      if (g.length > 1 && even && gap[0] < 1.2) rows.push({ ...g[0], what: g[0].what.replace(/[-_]?\d+$/, ""), n: g.reduce((s, x) => s + x.n, 0), stagger: gap[0] }); else rows.push(...g);
    }
    return rows.sort((a, b) => a.at - b.at).map(({ n, ...x }) => ({ ...x, ...(n > 1 ? { n } : {}) }));
  });
  writeFileSync(join(ROOT, "entries", id, "motion.json"), JSON.stringify({ source: "demo/index.html", sha1: createHash("sha1").update(readFileSync(file)).digest("hex"), rows }, null, 1) + "\n");
  console.log(id, rows.length, "rows;", [...new Set(rows.map((x) => x.ease))].join(" "));
  await page.close();
}));
await browser.close();
