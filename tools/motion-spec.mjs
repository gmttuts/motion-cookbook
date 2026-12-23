// Motion numbers of a template: easing curves, durations, delays, staggers. Only what its own prompt, code or
// timeline states; nothing is measured from the video or guessed. Used by tools/site.mjs.
//   specOfPrompt(item)      → spec of a prompt-library item (its code first, else the timing lines of its text)
//   specOfTimeline(tweens)  → spec of a recipe, from the tweens tools/motion-tweens.mjs read out of its GSAP timeline
// spec: { from: "code" | "prompt" | "timeline", rows?: [{ what, prop, at?, dur, delay?, stagger?, ease, n? }], lines?: { vi?, orig }, eases: [{ name, css?, approx?, ae? }], fps? }
const r = (x, d = 3) => +x.toFixed(d);

// GSAP names as cubic-bezier. power1/power2 (one direction) are exact, the rest is a least-squares fit (largest error 0.03 of the travel).
const T1 = 1 / 3, T2 = 2 / 3;
const NAMED = {
  "power1.in": [T1, 0, T2, T1], "power1.out": [T1, T2, T2, 1], "power1.inOut": [0.49, 0.05, 0.51, 0.95],
  "power2.in": [T1, 0, T2, 0], "power2.out": [T1, 1, T2, 1], "power2.inOut": [0.66, 0, 0.34, 1],
  "power3.in": [0.51, 0, 0.74, 0],
  "power3.out": [0.26, 1, 0.49, 1],
  "power3.inOut": [0.77, 0, 0.23, 1],
  "power4.in": [0.64, 0, 0.78, 0],
  "power4.out": [0.21, 1, 0.36, 1],
  "power4.inOut": [0.84, 0, 0.16, 1],
  "sine.in": [0.39, 0, 0.73, 0.58],
  "sine.out": [0.28, 0.43, 0.62, 1],
  "sine.inOut": [0.37, 0, 0.63, 1],
  "expo.in": [0.69, 0, 0.85, 0],
  "expo.out": [0.16, 1, 0.31, 1],
  "expo.inOut": [0.9, 0, 0.1, 1],
  "circ.in": [0.59, 0.01, 1, 0.47],
  "circ.out": [0.01, 0.61, 0.5, 1],
  "circ.inOut": [0.86, 0.12, 0.14, 0.88],
  "back.inOut": [0.7, -0.36, 0.3, 1.36],
  "back.in": [T1, 0, T2, -1.70158 / 3], "back.out": [T1, 1 + 1.70158 / 3, T2, 1],
};
const EXACT = new Set(["power1.in", "power1.out", "power2.in", "power2.out", "back.in", "back.out"]);
const CSS = { ease: [0.25, 0.1, 0.25, 1], "ease-in": [0.42, 0, 1, 1], "ease-out": [0, 0, 0.58, 1], "ease-in-out": [0.42, 0, 0.58, 1] };
// "easeOutCubic", "Easing.out(Easing.cubic)" and GSAP 2 names say the same as GSAP 3 names.
const FAMILY = { quad: "power1", cubic: "power2", quart: "power3", quint: "power4", strong: "power4", sine: "sine", expo: "expo", circ: "circ", back: "back", power1: "power1", power2: "power2", power3: "power3", power4: "power4" };

/** One curve: { name, css, approx, ae: { out: [influence %, speed × average], in: [...] } }. Springs, bounces and steps have no single curve. */
export function curve(raw) {
  const s = String(raw).trim().replace(/\s+/g, ""); let m;
  if (/^(none|linear|power0(\.\w+)?)$/i.test(s)) return { name: "linear", css: "linear", p: [0, 0, 1, 1] };
  if ((m = /^cubic-bezier\(([-\d.]+),([-\d.]+),([-\d.]+),([-\d.]+)\)$/i.exec(s))) { const p = m.slice(1).map(Number); if (p.some(Number.isNaN)) return null; return done(`cubic-bezier(${p.join(", ")})`, p); }
  if (CSS[s]) return done(s, CSS[s]);
  if ((m = /^(power[0-4]|sine|expo|circ|back|quad|cubic|quart|quint|strong)\.?(inout|in|out)?(\([-\d.,]+\))?$/i.exec(s)) || (m = /^ease(InOut|In|Out)(Quad|Cubic|Quart|Quint|Sine|Expo|Circ|Back)$/i.exec(s)) && (m = [m[0], m[2], m[1]])) {
    const fam = FAMILY[m[1].toLowerCase()], way = { in: "in", out: "out", inout: "inOut" }[(m[2] || "out").toLowerCase()], arg = m[3] ? parseFloat(m[3].slice(1)) : null;
    if (!fam) return null;
    let p = NAMED[`${fam}.${way}`]; const key = `${fam}.${way}`;
    if (fam === "back" && arg != null && arg !== 1.7) p = backBezier(way, arg);
    return done(key + (m[3] || ""), p, !EXACT.has(key));
  }
  if ((m = /^(elastic|bounce)\.?(inout|in|out)?(\([-\d.,]+\))?$/i.exec(s))) return { name: `${m[1].toLowerCase()}.${{ in: "in", out: "out", inout: "inOut" }[(m[2] || "out").toLowerCase()]}${m[3] || ""}` };
  if ((m = /^steps\((\d+)(,[\w-]+)?\)$/i.exec(s))) return { name: `steps(${m[1]})` };
  return null;
}
// back.out(s): y = 1 + (s+1)(t-1)³ + s(t-1)², a cubic in t, so x = t and the two handles are exact.
const backBezier = (way, s) => { const i = [T1, 0, T2, -s / 3]; return way === "in" ? i : way === "out" ? [T1, 1 + s / 3, T2, 1] : [0.7, r(-0.21 * s, 2), 0.3, r(1 + 0.21 * s, 2)]; };
function done(name, p, approx = false) {
  const q = p.map((x) => r(x)), [x1, y1, x2, y2] = p, sp = (dy, dx) => (dx < 0.005 ? (Math.abs(dy) < 0.005 ? 0 : null) : r(dy / dx, 2));
  // After Effects, Keyframe Velocity: influence = horizontal handle, speed = slope of the handle × the average speed of the move.
  const ae = { out: [Math.max(0.1, r(x1 * 100, 1)), sp(y1, x1)], in: [Math.max(0.1, r((1 - x2) * 100, 1)), sp(1 - y2, 1 - x2)] };
  return { name, css: `cubic-bezier(${q.join(", ")})`, p: q, ...(approx ? { approx: true } : {}), ...(ae.out[1] == null || ae.in[1] == null ? {} : { ae }) };
}
function curves(list) { const out = new Map(); for (const x of list) { const c = x && curve(x); if (c && !out.has(c.name)) out.set(c.name, { ...c, n: 0 }); if (c) out.get(c.name).n++; } return [...out.values()].sort((a, b) => b.n - a.n).map(({ n, ...c }) => c); }

/* ---------- CSS ---------- */
const split = (s) => { const out = []; let d = 0, a = 0; for (let i = 0; i < s.length; i++) { if (s[i] === "(") d++; else if (s[i] === ")") d--; else if (s[i] === "," && !d) { out.push(s.slice(a, i)); a = i + 1; } } out.push(s.slice(a)); return out.map((x) => x.trim()).filter(Boolean); };
const words = (s) => { const out = []; let d = 0, w = ""; for (const c of s) { if (c === "(") d++; if (c === ")") d--; if (/\s/.test(c) && !d) { if (w) out.push(w); w = ""; } else w += c; } if (w) out.push(w); return out; };
const secs = (w) => { const m = /^(-?[\d.]+)(ms|s)$/.exec(w); return m ? r(parseFloat(m[1]) / (m[2] === "ms" ? 1000 : 1)) : null; };
function cssRows(code) {
  const css = [...code.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join("\n").replace(/\/\*[\s\S]*?\*\//g, "");
  if (!css) return [];
  const vars = {}; for (const [, k, v] of css.matchAll(/(--[\w-]+)\s*:\s*([^;}]+)/g)) vars[k] ??= v.trim();
  const put = (s, n = 0) => (n > 4 ? s : s.replace(/var\((--[\w-]+)(?:,([^()]*(?:\([^()]*\))?[^()]*))?\)/g, (a, k, d) => (vars[k] ? put(vars[k], n + 1) : d ? d.trim() : a)));
  // Reduced-motion blocks switch movement off; keyframes hold positions, not timing.
  const flat = css.replace(/@media[^{]*reduced-motion[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, "").replace(/@keyframes[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, "");
  const rows = [];
  for (const [, sel, body] of flat.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const what = split(sel.trim().replace(/\s+/g, " "))[0].replace(/\.u\d{3}-?/g, "").replace(/^\s*[.#]?/, "").trim();
    for (const [, kind, v] of body.matchAll(/(?:^|;)\s*(transition|animation)\s*:\s*([^;]+)/g)) for (const part of split(put(v))) {
      const w = words(part), t = w.map(secs).filter((x) => x != null); if (!t.length || !t[0]) continue;
      const ease = w.find((x) => curve(x)) || "ease", name = w.find((x) => secs(x) == null && !curve(x) && !/^(infinite|alternate|both|forwards|backwards|normal|reverse|running|paused|none|[\d.]+)$/.test(x));
      if (!name && kind === "animation") continue;
      rows.push({ what: what || "·", prop: (name || "all").replace(/^u\d{3}-/, ""), dur: t[0], ...(t[1] ? { delay: t[1] } : {}), ease: curve(ease).name, ...(w.includes("infinite") ? { loop: 1 } : {}) });
    }
  }
  const seen = new Set(); return rows.filter((x) => { const k = JSON.stringify(x); if (seen.has(k)) return false; seen.add(k); return true; });
}

/* ---------- text ---------- */
const EASES = /cubic-bezier\([^)]*\)|\b(?:power[1-4]|expo|sine|circ|back|elastic|bounce)\.(?:inOut|in|out)(?:\([\d.,\s]+\))?|\bease(?:InOut|In|Out)(?:Quad|Cubic|Quart|Quint|Sine|Expo|Circ|Back)\b|\bease-(?:in-out|in|out)\b(?!-)/g;
const TIME = /(?<![\w.])\d+(?:[.,]\d+)?\s?(?:ms|s|sec|secs|seconds?|giây|frames?|f|khung(?: hình)?)(?![\w])/i;
const NUMBER = /cubic-bezier\(|(?:power[1-4]|expo|sine|circ|back|elastic|bounce)\.(?:inOut|in|out)|ease(?:InOut|In|Out)[A-Z]|ease-(?:in|out)|stagger|overshoot|spring|damping|stiffness|easing|\beases?\b|nảy|so le/i;
/** Lines of the prompt that state timing with a number, as they stand: [line number, text]. */
const tidy = (raw) => raw.replace(/^\s*(?:[-*•>]\s+|\d+[.)]\s+)+/, "").replace(/\*\*|`/g, "").replace(/^\s*\|\s*|\s*\|\s*$/g, "").replace(/\s*\|\s*/g, " · ").trim();
function timingLines(text) {
  const out = [];
  for (const [i, raw] of text.split("\n").entries()) {
    const s = tidy(raw);
    if (s.length < 18 || s.length > 320 || !NUMBER.test(s) || !(TIME.test(s) || /cubic-bezier\(|damping|stiffness/.test(s))) continue;
    out.push([i, s]); if (out.length === 8) break;
  }
  return out;
}

export function specOfPrompt(it) {
  const text = it.prompt?.orig || it.prompt?.en || "", rows = it.code ? cssRows(it.code) : [], script = it.code || "";
  const inText = [...text.matchAll(EASES)].map((m) => m[0]), lines = rows.length ? [] : timingLines(text), V = lines.length && it.prompt?.vi ? it.prompt.vi.split("\n") : [];
  // The translation keeps the original's line breaks; where it does not, the original lines are shown.
  const vi = V.length === text.split("\n").length ? lines.map(([i]) => tidy(V[i])) : [];
  const eases = curves(rows.length ? rows.map((x) => x.ease) : [...inText, ...[...script.matchAll(EASES)].map((m) => m[0])]).slice(0, 8);
  const fps = /(?<![\w.])(24|25|30|50|60)\s?fps\b/i.exec(text)?.[1];
  if (!rows.length && !lines.length && !eases.length) return null;
  return { from: rows.length ? "code" : "prompt", eases, ...(rows.length ? { rows: rows.slice(0, 24), more: Math.max(0, rows.length - 24) || undefined } : {}), ...(lines.length ? { lines: { orig: lines.map((x) => x[1]), ...(vi.length && vi.every(Boolean) ? { vi } : {}) } } : {}), ...(fps ? { fps: +fps } : {}) };
}
export function specOfTimeline(rows) {
  if (!rows?.length) return null;
  const out = [];
  for (const x of rows) {
    if (x.dur <= 0.034) continue; // a one-frame tween only sets a starting state
    const family = x.what.replace(/[-\d]+$/, "");
    // glow0, glow1, glow2 doing the same thing at the same moment are one row, "glow ×3"
    const same = family !== x.what && out.find((o) => o._f === family && !o.stagger && !x.stagger && o.at === x.at && o.dur === x.dur && o.prop === x.prop && o.ease === x.ease);
    if (same) { same.what = family; same.n = (same.n || 1) + (x.n || 1); same.stagger = 0; } else out.push({ ...x, _f: family });
  }
  return { from: "timeline", eases: curves(out.map((x) => x.ease)).slice(0, 8), rows: out.map(({ _f, ...x }) => ({ ...x, ease: curve(x.ease)?.name || x.ease })) };
}
