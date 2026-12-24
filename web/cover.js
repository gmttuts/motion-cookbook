// Generated covers for items without an image or video of their own ("bìa A").
// A tint from the item's first engine and a motion path drawn from its id: the same item always
// gets the same cover, no file is fetched, nobody else's image is shown. tools/web.mjs puts this
// file at the top of every page's script; the templates call window.MC_COVER when it is there.
(() => {
  const HUE = { remotion: 215, hyperframes: 150, "html-css": 24, canvas: 278, three: 248, svg: 190, gsap: 88, lottie: 168, rive: 330, manim: 44, blender: 32, "after-effects": 262, "motion-canvas": 300, "motion-dev": 320, openmotion: 200, ffmpeg: 2, capcut: 180, davinci: 12, premiere: 268, unity: 225, cpp: 205, webgl: 340, fframes: 18 };
  const hash = (s) => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const rnd = (seed) => () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const hue = (it) => { const e = (it && it.engines && it.engines[0]) || (window.MC_ENGINE && it && window.MC_ENGINE[it.id]) || ""; return e in HUE ? HUE[e] : [24, 150, 215, 278, 330, 190][hash(it && it.id) % 6]; };
  // One smooth path across a 320x180 frame, three fading copies behind it (motion trail), dots on keyframes.
  function svg(id) {
    const r = rnd(hash(id)); const pts = []; let x = -20, y = 50 + r() * 70;
    const amp = 40 + r() * 50, step = 38 + r() * 22;
    while (x < 340) { x += step + r() * 20; y = Math.max(16, Math.min(122, y + (r() - 0.5) * amp * 1.6)); pts.push([Math.round(x), Math.round(y)]); }
    const y0 = Math.round(40 + r() * 60);
    const d = `M -20 ${y0} ` + pts.map(([px, py], i) => `S ${px - Math.round(step / 2)} ${py + (i % 2 ? -amp / 2 : amp / 2) | 0} ${px} ${py}`).join(" ");
    const trail = [1, 2, 3].map((g) => `<path class="cv-tr" d="${d}" transform="translate(${-g * 13} ${g * 6})" style="opacity:${(0.26 - g * 0.06).toFixed(2)}"/>`).join("");
    const keys = pts.filter((_, i) => i % 2 === 0 && pts[i][0] < 320).map(([px, py]) => `<circle class="cv-dt" cx="${px}" cy="${py}" r="3.4"/>`).join("");
    const end = pts.filter((p) => p[0] < 320).pop() || pts[0];
    return `<svg class="cv-svg" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${trail}<path class="cv-ln" d="${d}"/>${keys}<circle class="cv-dt cv-end" cx="${end[0]}" cy="${end[1]}" r="7"/></svg>`;
  }
  // Card cover: name and address over the motif. cls adds the page's own classes ("shot cover", …).
  // The real logos of what the item is about (window.MC_MARKS, made by tools/site.mjs): the tools of a skill, the model of a collection.
  const marks = (id) => { const m = (window.MC_MARKS || {})[id]; return m && window.MC_MARK ? `<span class="cv-marks" aria-hidden="true">${m.map((k) => `<span>${window.MC_MARK(k)}</span>`).join("")}</span>` : ""; };
  function card(it, { name, host, cls = "", attrs = "" } = {}) {
    const mk = marks(it.id);
    return `<div class="${cls} mc-cv${mk ? " mc-marked" : ""}${name ? "" : " mc-bare"}" style="--cv-h:${hue(it)}"${attrs}>${svg(it.id)}${mk}${name ? `<span class="cv-name">${esc(name)}</span>` : ""}${host ? `<span class="cv-host">${esc(host)}</span>` : ""}</div>`;
  }
  // Fill: the motif alone, for a box that already shows the name elsewhere.
  const fill = (it) => { const mk = marks(it.id); return `<div class="mc-cv mc-fill mc-bare${mk ? " mc-marked" : ""}" style="--cv-h:${hue(it)}">${svg(it.id)}${mk}</div>`; };
  // Mini: turn a small square thumbnail (initials) into the motif, tinted like the item's card cover.
  function mini(el) {
    const id = el.dataset.thumb; if (!id) return;
    el.classList.add("mc-cv", "mc-mini"); el.style.setProperty("--cv-h", hue({ id }));
    const mk = marks(id); el.classList.toggle("mc-marked", !!mk); el.innerHTML = mk || svg(id);
  }
  // Small: the same small square as a string, for lists that build their rows in one go.
  const small = (it, cls) => `<span class="${cls} mc-cv mc-mini${marks(it.id) ? " mc-marked" : ""}" style="--cv-h:${hue(it)}" aria-hidden="true">${marks(it.id) || svg(it.id)}</span>`;
  window.MC_COVER = { hue, svg, card, fill, mini, small };
})();
