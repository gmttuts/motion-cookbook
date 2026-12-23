// Saved templates: kept in this browser only (localStorage "mc-saved"), no account, nothing is sent anywhere.
//   { items: ["p/<id>", "e/<id>"], sets: [{ id, name, items }] }   newest first; a set is a named part of items
// A shared set travels in the part of the link after "#", which browsers do not send to the server.
(() => {
  const KEY = "mc-saved", MAX = 60, OK = /^[pe]\/[a-z0-9][a-z0-9-]*$/;
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const en = () => document.documentElement.lang === "en", _ = (vi, e) => (en() ? e : vi);
  const url = () => `${window.MC_BASE || ""}${en() ? "/en" : ""}/saved/`;
  const list = (x) => [...new Set((Array.isArray(x) ? x : []).filter((k) => typeof k === "string" && OK.test(k)))];
  const nameOf = (s) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, MAX);
  function read() {
    let d = null; try { d = JSON.parse(localStorage.getItem(KEY)); } catch {}
    const items = list(d?.items), sets = (Array.isArray(d?.sets) ? d.sets : []).filter((s) => s && nameOf(s.name) && /^[a-z0-9]{1,20}$/.test(s.id)).map((s) => ({ id: s.id, name: nameOf(s.name), items: list(s.items).filter((k) => items.includes(k)) }));
    return { items, sets };
  }
  function write(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { window.MC?.toast(_("Trình duyệt này đang chặn lưu.", "This browser is blocking storage.")); return false; } paint(); return true; }
  const change = (fn) => { const d = read(), r = fn(d); return write(d) ? r ?? true : false; };
  const has = (k) => read().items.includes(k);
  function toggle(k) { if (!OK.test(k)) return; const on = has(k); if (change((d) => { d.items = on ? d.items.filter((x) => x !== k) : [k, ...d.items]; if (on) d.sets.forEach((s) => (s.items = s.items.filter((x) => x !== k))); })) return !on; }
  const newSet = (name, keys = []) => { const n = nameOf(name); return n && change((d) => { const s = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name: n, items: list(keys) }; d.items = list([...s.items.filter((k) => !d.items.includes(k)), ...d.items]); d.sets.push(s); return s.id; }); };
  const rename = (id, name) => nameOf(name) && change((d) => { const s = d.sets.find((x) => x.id === id); if (s) s.name = nameOf(name); });
  const removeSet = (id) => change((d) => { d.sets = d.sets.filter((x) => x.id !== id); });
  const put = (id, k, on) => change((d) => { const s = d.sets.find((x) => x.id === id); if (s) s.items = on ? list([k, ...s.items]) : s.items.filter((x) => x !== k); });
  const link = (name, keys) => `${location.origin}${url()}#${new URLSearchParams({ ...(name ? { name } : {}), ids: keys.map((k) => k.replace("/", ".")).join(",") })}`;
  function shared() { const p = new URLSearchParams(location.hash.slice(1)); if (!p.has("ids")) return null; return { name: nameOf(p.get("name")), items: list(p.get("ids").split(",").map((k) => k.replace(".", "/"))).slice(0, 200) }; }

  const MARK = '<path d="M6 4h12a1 1 0 0 1 1 1v15.5l-7-4.6-7 4.6V5a1 1 0 0 1 1-1z"/>', icon = `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${MARK}</svg>`;
  const label = (on) => (on ? _("Bỏ lưu", "Remove from saved") : _("Lưu mẫu", "Save this template"));
  /** key "p/<id>" or "e/<id>"; text: also the word, for the item pages */
  function btn(key, title, text) {
    const on = has(key);
    return `<button class="${text ? "btn sm sv-t" : "sv"}" type="button" data-save="${esc(key)}" data-t="${esc(title)}" aria-pressed="${on}" aria-label="${_("Lưu mẫu", "Save")}: ${esc(title)}" title="${label(on)}">${icon}${text ? `<span>${on ? _("Đã lưu", "Saved") : _("Lưu", "Save")}</span>` : ""}</button>`;
  }
  function paint() {
    const { items } = read(), n = items.length;
    document.querySelectorAll("[data-save]").forEach((b) => { const on = items.includes(b.dataset.save); b.setAttribute("aria-pressed", String(on)); b.title = label(on); const s = b.querySelector("span"); if (s) s.textContent = on ? _("Đã lưu", "Saved") : _("Lưu", "Save"); });
    document.querySelectorAll("[data-saved-n]").forEach((x) => (x.textContent = n || ""));
    document.querySelectorAll(".sv-link").forEach((a) => a.setAttribute("aria-label", _("Mẫu đã lưu", "Saved templates") + (n ? ` (${n})` : "")));
    document.dispatchEvent(new CustomEvent("mc-saved"));
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest?.("[data-save]"); if (!b) return; e.preventDefault(); e.stopPropagation();
    const on = toggle(b.dataset.save); if (on === undefined) return;
    document.querySelectorAll('.toast a[href$="/saved/"]').forEach((a) => a.closest(".toast").remove());
    if (on) window.MC?.toast(_("Đã lưu trên trình duyệt này.", "Saved in this browser."), { href: url(), text: _("Xem mẫu đã lưu", "See saved templates") }); else window.MC?.toast(_("Đã bỏ lưu.", "Removed from saved."));
  });
  addEventListener("storage", (e) => { if (e.key === KEY) paint(); });

  // The way there: a mark in the header, a line in the phone menu.
  const n = '<span class="sv-n" data-saved-n></span>', cur = document.body.dataset.page === "saved" || /\/saved\/$/.test(location.pathname) ? ' aria-current="page"' : "";
  document.querySelector(".top .theme-t")?.insertAdjacentHTML("beforebegin", `<a class="iconbtn sv-link" href="${url()}"${cur} title="${_("Mẫu đã lưu", "Saved templates")}">${icon}${n}</a>`);
  document.querySelector("#menu-sheet nav a[data-nav=prompts]")?.insertAdjacentHTML("afterend", `<a href="${url()}"${cur}><span>${_("Mẫu đã lưu", "Saved templates")} ${n}</span><svg class="ic"><use href="#i-chevr"/></svg></a>`);
  window.MC_SAVED = { read, has, toggle, newSet, rename, removeSet, put, link, shared, btn, url, icon, nameOf };
  paint();
})();
