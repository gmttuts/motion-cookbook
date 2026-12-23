// Runtime shared by every page (inlined by tools/web.mjs before the template's own script).
// MC_INSTALL picks the install command that belongs to an agent. A directory item has one default
// "install" and, where the source documents them, per-agent commands in "install_by".
(() => {
  const CLAUDE = /(^|\s|&)claude (plugin|mcp)\b|(^|\s|&)\/plugin\b|\.claude\//;
  const owner = (c) => (CLAUDE.test(c) ? "claude-code" : /^gemini /.test(c) ? "gemini-cli" : /^codex /.test(c) ? "codex" : /^copilot /.test(c) ? "copilot" : /^agy /.test(c) ? "antigravity" : "");
  // cmd: paste in a terminal (or in Claude Code for /plugin) · url: an MCP server address · json: a config · steps: done by hand
  const kind = (c) => (/^https:\/\/\S+$/.test(c) ? "url" : /^\s*\{/.test(c) ? "json" : /^(\/plugin|[a-z][\w.-]*)\s/.test(c) && !/→/.test(c) ? "cmd" : "steps");
  const make = (c, agent) => ({ cmd: c, kind: kind(c), agent });
  function get(it, agent) {
    if (!it) return null;
    const by = it.install_by || {};
    if (!agent) return it.install ? make(it.install, owner(it.install)) : null;
    if (by[agent]) return make(by[agent], agent);
    if (it.install && owner(it.install) === agent) return make(it.install, agent);
    if (by["any-agent-skills"] && agent !== "claude-ai" && agent !== "any-mcp-client") return make(by["any-agent-skills"], "");
    if (it.install && !owner(it.install)) return make(it.install, "");
    return null;
  }
  /** Every documented way to install, the selected agent's first. */
  function all(it, agent) {
    const out = [], seen = new Set();
    const add = (x) => { if (x && !seen.has(x.cmd)) { seen.add(x.cmd); out.push(x); } };
    if (agent) add(get(it, agent));
    add(get(it));
    for (const [a, c] of Object.entries(it.install_by || {})) add(make(c, a));
    return out;
  }
  const isCmd = (it, agent) => get(it, agent)?.kind === "cmd";
  window.MC_INSTALL = { get, all, isCmd };

  // The list a visitor came from ("p/<id>" or "e/<id>" keys, with titles), saved by the list pages.
  window.MC_RESULTS = (key) => {
    let r = null; try { r = JSON.parse(sessionStorage.getItem("mc-results") || "null"); } catch {}
    const i = Array.isArray(r?.all) && typeof r.url === "string" && /^\/(?!\/)/.test(r.url) ? r.all.indexOf(key) : -1; if (i < 0) return null;
    const at = (j) => { const k = r.all[j]; if (typeof k !== "string") return null; const id = k.slice(2), x = r.titles?.[j], title = x?.vi && x.en ? x : { vi: id, en: id }; return { id, title, page: (k[0] === "e" ? "recipe" : "prompt") + ".html?id=" + id }; };
    return { url: r.url, i, n: r.all.length, prev: at(i - 1), next: at(i + 1) };
  };

  // What the visitor ends up with. Recipes come from catalog.json (they have a format), prompts from prompt-library.json.
  //   video: a finished video file · web: an effect that runs in the browser · fx: one movement to add to a video or page
  const VIDEO = new Set(["mg-styles-15", "athemeroy", "snow-globe", "cab-9-chase", "millzach-agent-demos", "lumreels", "hyperframes-templates", "chatgpt-launch-video", "video-gen", "astra-ghost-corridor", "unbuilt-empires", "edinburgh-lens", "kowloon-1989", "openengineering", "cpp-3d-styles"]), STEP = new Set(["youtube-ai-motion-graphics", "film-director"]), WEB = new Set(["lucian-uxui-prompt", "ai-css-animations", "astra-studies"]);
  window.MC_KIND = (it) => (it.format || VIDEO.has(it.source) ? "video" : WEB.has(it.source) ? "web" : "fx");
  /** One step of making a video, not a finished thing. */
  window.MC_STEP = (it) => STEP.has(it.source);
  /** The AI model the source (or our own recipe) says it was made with: { id: "opus-5-6", name: "Claude Opus 5.6", short: "Opus 5.6" }, or null when it does not say. */
  window.MC_MODEL = (it) => {
    const m = it?.model || it?.meta?.model || it?.made_by?.model; if (!m) return null;
    const name = /^claude-[a-z]+-\d+(-\d+)?$/.test(m) ? m.replace(/^claude-([a-z])([a-z]+)-(\d+)(?:-(\d+))?$/, (_, a, b, x, y) => `Claude ${a.toUpperCase()}${b} ${x}${y ? "." + y : ""}`) : m, short = name.replace(/^Claude /, "");
    return { id: short.toLowerCase().replace(/[^a-z0-9]+/g, "-"), name, short };
  };
  const RES = {
    vi: { video: "Video MP4", web: "Hiệu ứng web", fx: "Chuyển động để ghép", step: "Một bước khi làm video", sec: (n) => `${String(n).replace(".", ",")} giây` },
    en: { video: "MP4 video", web: "Web effect", fx: "Movement to add", step: "One step of making a video", sec: (n) => `${n} seconds` },
  };
  /** One plain line under a title: "Video MP4 · 6 giây", "Hiệu ứng web". */
  window.MC_RESULT = (it, lang) => {
    const L = RES[lang === "en" ? "en" : "vi"], k = window.MC_KIND(it);
    if (window.MC_STEP(it)) return L.step;
    const d = it.format?.duration_s ?? it.preview?.duration_s;
    return k === "video" && d ? `${L.video} · ${L.sec(Math.round(d * 10) / 10)}` : L[k];
  };

  // Search that respects Vietnamese marks: "giá" finds "giá", not "giải"; "gia" finds both. Words match from their start.
  const words = (s) => String(s ?? "").toLowerCase().normalize("NFC").split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const bare = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
  const prep = (s) => { const w = words(s); return { w, b: w.map(bare) }; };
  const near = (a, b) => { // one slip: a wrong, missing or extra letter
    if (a.length < 3 || Math.abs(a.length - b.length) > 1 || a[0] !== b[0]) return false;
    let i = 0; while (i < a.length && a[i] === b[i]) i++;
    let j = 0; while (j < Math.min(a.length, b.length) - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
    return Math.max(a.length, b.length) - i - j <= 1;
  };
  const hit = (tok, f, loose) => {
    const plain = bare(tok) === tok, list = plain ? f.b : f.w;
    if (list.includes(tok)) return 3;
    if (tok.length > 1 && list.some((x) => x.startsWith(tok))) return 2;
    if (loose && (f.b.includes(bare(tok)) || f.b.some((x) => near(bare(tok), x)))) return 1;
    return 0;
  };
  // Words that say little next to another word: "nút bấm" is "nút", "video logo" is "logo". They help the score, they do not filter.
  const SOFT = new Set(["bấm", "bam", "video", "mẫu", "mau", "prompt", "motion", "hiệu", "hieu", "ứng", "ung", "cho", "và", "va", "có", "co", "for", "a", "the", "with", "effect", "animation", "template"]);
  /** 0 = no match. title and body are strings; results are cached on the object given as key. */
  const cache = new WeakMap();
  window.MC_MATCH = (q, key, title, body, loose = false) => {
    const all = words(q), firm = all.filter((x) => !SOFT.has(x)), toks = firm.length ? firm : all; if (!toks.length) return 0;
    let c = cache.get(key); if (!c) cache.set(key, (c = { t: prep(title()), b: prep(body()) }));
    let score = 0;
    for (const tok of toks) { const a = hit(tok, c.t, loose), b = a ? 0 : hit(tok, c.b, loose); if (!a && !b) return 0; score += a * 10 + b; }
    if (firm.length) for (const tok of all) if (SOFT.has(tok)) score += hit(tok, c.t, false) + hit(tok, c.b, false) / 3;
    const line = " " + (words(q).every((w) => bare(w) === w) ? c.t.b : c.t.w).join(" ") + " ";
    if (line.includes(" " + all.join(" "))) score += 25;
    if (line.startsWith(" " + all.join(" "))) score += 10;
    return score;
  };

  // The code that a prompt calls "the code below", as a fenced block after the prompt.
  window.MC_CODE = (c) => "\n\n```html\n" + c.trim() + "\n```\n";

  // Lists redraw themselves when a filter changes, which used to drop keyboard focus to the top of the page.
  // After such a redraw, focus goes to the same control in the new markup (or the menu button that held it).
  const vis = (e) => e && e.getClientRects().length > 0;
  document.addEventListener("click", (e) => {
    const el = e.target.closest?.("button,a[href],[role=option]");
    if (!el || el.closest("#cmdk")) return;
    const keys = [...el.attributes].filter((a) => a.name.startsWith("data-") && a.name !== "data-zero" && a.name !== "data-h");
    const sel = keys.length ? el.tagName.toLowerCase() + keys.map((a) => `[${a.name}="${CSS.escape(a.value)}"]`).join("") : "";
    const menu = el.closest(".menu[id]")?.id, box = el.parentElement?.closest("[id]")?.id;
    setTimeout(() => {
      const act = document.activeElement;
      if ((act && act !== document.body) || (el.isConnected && vis(el))) return;
      const same = sel ? [...document.querySelectorAll(sel)].filter(vis) : [];
      const to = same.find((x) => x.closest("[id]")?.id === box) || same[0]
        || (menu && document.getElementById(menu)?.previousElementSibling)
        || (box && [...(document.getElementById(box)?.querySelectorAll("button,a[href]") || [])].find(vis))
        || document.querySelector("#results a[href],#results button");
      to?.focus({ preventScroll: true });
    }, 0);
  });
})();
