// "Motion numbers" under the video of an item page: easing curves, times and delays, to copy into After Effects, CSS or a hand-over note.
// The numbers come from tools/motion-spec.mjs (what the prompt, the code or the recipe's own timeline states).
//   MC_SPEC.html(spec, { fps, dur }) → markup ("" without numbers) · MC_SPEC.curve(p) → a small drawn curve (also on /principles/)
(() => {
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const T = {
    vi: { h: "Thông số chuyển động", fps: (n) => `${n} fps`, fr: (n) => `${n} khung hình`, full: "Chi tiết từng chuyển động", fru: "khung", copy: "Chép thông số", done: "Đã chép", tip: "Chép", toast: (x) => `Đã chép ${x}`, all: "Đã chép thông số", what: "Phần tử", prop: "Thay đổi", at: "Bắt đầu", dur: "Dài", wait: "Trễ, so le", ease: "Đường cong", from: { code: "Đọc từ mã đi kèm.", prompt: "Trích từ prompt gốc.", timeline: "Đọc từ dòng thời gian của công thức." }, port: "Bản này theo cùng nhịp.", frAt: (n) => `Số khung tính ở ${n} fps.`, more: (n) => `Còn ${n} dòng nữa trong mã.`, ae: "Nhập vào After Effects", aeP: "Keyframe Velocity: Influence, và Speed bằng số lần tốc độ trung bình (quãng đường chia thời lượng).", aeOut: "Keyframe đầu, Outgoing", aeIn: "Keyframe cuối, Incoming", no: "không quy về một đường cong", loop: "lặp", each: (s) => `cách nhau ${s}`, delay: (s) => `trễ ${s}`, learn: "Easing là gì?", approx: "gần đúng" },
    en: { h: "Motion numbers", fps: (n) => `${n} fps`, fr: (n) => `${n} frames`, full: "Every movement in detail", fru: "frames", copy: "Copy the numbers", done: "Copied", tip: "Copy", toast: (x) => `Copied ${x}`, all: "Motion table copied", what: "Element", prop: "Changes", at: "Starts", dur: "Lasts", wait: "Delay, stagger", ease: "Curve", from: { code: "Read from the code that comes with it.", prompt: "Quoted from the original prompt.", timeline: "Read from the recipe's own timeline." }, port: "This version follows the same timing.", frAt: (n) => `Frames counted at ${n} fps.`, more: (n) => `${n} more lines in the code.`, ae: "Enter it in After Effects", aeP: "Keyframe Velocity: Influence, and Speed as a multiple of the average speed (distance divided by time).", aeOut: "First keyframe, Outgoing", aeIn: "Last keyframe, Incoming", no: "not a single curve", loop: "loops", each: (s) => `${s} apart`, delay: (s) => `${s} delay`, learn: "What is easing?", approx: "close fit" },
  };
  const ic = (d) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`, COPY = '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>', CHEV = '<path d="m9 6 6 6-6 6"/>';
  /** The curve in a 24-unit box; overshoot stays inside it. */
  function curve(p, size = 24, pad = 3) {
    if (!p) return `<svg class="sp-c" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true"><path d="M3 21C5 1 8 1 10 9s3 8 5 3 3-3 6-3"/></svg>`;
    const lo = Math.min(0, p[1], p[3]) * .55, hi = 1 + (Math.max(1, p[1], p[3]) - 1) * .55, w = 24 - pad * 2, x = (v) => +(pad + v * w).toFixed(2), y = (v) => +(24 - pad - ((v - lo) / (hi - lo)) * w).toFixed(2);
    return `<svg class="sp-c" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true"><path class="g" d="M${x(0)} ${y(0)}H${x(1)}M${x(0)} ${y(1)}H${x(1)}"/><path d="M${x(0)} ${y(0)}C${x(p[0])} ${y(p[1])} ${x(p[2])} ${y(p[3])} ${x(1)} ${y(1)}"/></svg>`;
  }
  const L = () => T[MC.lang === "en" ? "en" : "vi"], num = (x) => (MC.lang === "en" ? String(x) : String(x).replace(".", ","));
  const sec = (x) => `${num(+(+x).toFixed(2))} s`;
  function html(sp, { fps, dur } = {}) {
    if (!sp) return "";
    const l = L(), f = fps || sp.fps, F = f || 30, fr = (s) => Math.round(s * F), at = sp.rows?.some((r) => r.at != null), wait = sp.rows?.some((r) => r.delay || r.stagger || r.loop);
    const chip = (c) => `<button type="button" class="sp-e" data-spec-css="${esc(c.css || c.name)}" title="${l.tip} ${esc(c.css || c.name)}">${curve(c.p)}<span>${esc(c.name.replace(/^cubic-bezier\(|\)$/g, "").replace(/, /g, " "))}</span></button>`;
    const table = !sp.rows ? "" : `<div class="sp-w" tabindex="0" role="region" aria-label="${l.full}"><table><thead><tr>${at ? `<th>${l.at}</th>` : ""}<th>${l.what}</th><th>${l.prop}</th><th>${l.dur}</th>${wait ? `<th>${l.wait}</th>` : ""}<th>${l.ease}</th></tr></thead><tbody>${sp.rows.map((r) => `<tr>${at ? `<td class="n">${r.at == null ? "" : `<button type="button" data-seek="${r.at}">${sec(r.at)}</button>`}</td>` : ""}<td>${esc(r.what)}${r.n > 1 ? ` ×${r.n}` : ""}</td><td>${esc(r.prop)}</td><td class="n">${sec(r.dur)} <i>${fr(r.dur)} ${l.fru}</i></td>${wait ? `<td>${[r.delay && l.delay(sec(r.delay)), r.stagger && l.each(sec(r.stagger)), r.loop && l.loop].filter(Boolean).join(", ")}</td>` : ""}<td>${esc(r.ease)}</td></tr>`).join("")}</tbody></table></div>`;
    const vi = MC.lang !== "en" && sp.lines?.vi, lines = !sp.lines ? "" : `<ul class="sp-l"${vi ? "" : ' lang="en"'}>${(vi || sp.lines.orig).map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`;
    const ae = sp.eases.filter((c) => c.p && c.name !== "linear"), odd = sp.eases.filter((c) => !c.p);
    const aeT = !ae.length ? "" : `<h3>${l.ae}</h3><p>${l.aeP}</p><div class="sp-w" tabindex="0" role="region" aria-label="${l.ae}"><table><thead><tr><th>${l.ease}</th><th>${l.aeOut}</th><th>${l.aeIn}</th></tr></thead><tbody>${ae.map((c) => { const g = (x) => (x ? `${num(x[0])}% · ${num(x[1])}×` : "–"); return `<tr><td>${c.name.startsWith("cubic") ? "" : `${esc(c.name)} <i>${c.approx ? l.approx + " " : ""}</i>`}<span class="n">${c.p.join(", ")}</span></td><td class="n">${g(c.ae?.out)}</td><td class="n">${g(c.ae?.in)}</td></tr>`; }).join("")}${odd.map((c) => `<tr><td>${esc(c.name)}</td><td colspan="2">${l.no}</td></tr>`).join("")}</tbody></table></div>`;
    const notes = [l.from[sp.from], sp.port && l.port, sp.rows && l.frAt(F), sp.more && l.more(sp.more)].filter(Boolean).join(" ");
    return `<section class="k-spec" aria-labelledby="spec-h"><div class="sp-h"><h2 id="spec-h">${l.h}</h2>${f ? `<span>${l.fps(f)}${fps && dur ? ` · ${l.fr(Math.round(dur * f))}` : ""}</span>` : ""}</div>
      ${sp.eases.length ? `<div class="sp-es">${sp.eases.slice(0, 4).map(chip).join("")}</div>` : ""}
      <details id="spec"><summary>${ic(CHEV)}${l.full}</summary><div class="sp-b">${table}${lines}${aeT}<p class="sp-f">${notes} <a href="${esc(MC.withLang("principles.html"))}#easing">${l.learn}</a></p><button type="button" class="btn sm" data-spec-all>${ic(COPY)}<span class="lbl"><span class="idle">${l.copy}</span><span class="done" aria-hidden="true">${l.done}</span></span></button></div></details></section>`;
  }
  /** The table as text: tabs between the columns, so it also pastes into a spreadsheet. */
  function text(sp, { fps, title, url } = {}) {
    const l = L(), F = fps || sp.fps || 30, out = [title, url, ""].filter((x) => x != null);
    if (sp.rows) { out.push([l.at, l.what, l.prop, `${l.dur} (s)`, `${l.dur} (${F} fps)`, `${l.wait} (s)`, l.ease].join("\t")); for (const r of sp.rows) out.push([r.at ?? "", r.what + (r.n > 1 ? ` ×${r.n}` : ""), r.prop, r.dur, Math.round(r.dur * F), r.delay ?? r.stagger ?? "", r.ease].join("\t")); }
    if (sp.lines) out.push(...((MC.lang !== "en" && sp.lines.vi) || sp.lines.orig).map((x) => "- " + x));
    const c = sp.eases.filter((x) => x.p && x.name !== "linear");
    if (c.length) { out.push("", `${l.ae} (${l.aeP})`, [l.ease, "cubic-bezier", l.aeOut, l.aeIn].join("\t")); for (const x of c) out.push([x.name + (x.approx ? ` (${l.approx})` : ""), x.p.join(", "), x.ae ? `${x.ae.out[0]}% · ${x.ae.out[1]}×` : "", x.ae ? `${x.ae.in[0]}% · ${x.ae.in[1]}×` : ""].join("\t")); }
    return out.join("\n").trim() + "\n";
  }
  function bind(root, sp, o) {
    root.addEventListener("click", async (e) => {
      const a = e.target.closest("[data-spec-css]"), b = e.target.closest("[data-spec-all]");
      if (a && await MC.copyText(a.dataset.specCss)) MC.toast(L().toast(a.dataset.specCss));
      if (b && await MC.copyText(text(sp, o))) { MC.flashBtn(b); MC.toast(L().all); }
    });
  }
  window.MC_SPEC = { html, text, bind, curve };
})();
