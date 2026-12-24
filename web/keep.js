// Switching language opens the same page under the other address. This carries the reader's place across: the element at the
// top of the screen, the open <details> and how many cards were loaded. Texts differ in length, so a pixel position is not enough.
(() => {
  const KEY = "mc-lang-keep", root = () => document.querySelector("main"), route = () => location.pathname.replace(/\/en(\/|$)/, "/") + location.search;
  const line = () => (document.querySelector("header")?.getBoundingClientRect().bottom || 56) + 12;
  const flows = (el) => { const p = getComputedStyle(el).position; return p !== "fixed" && p !== "sticky" && el.getClientRects().length > 0; };
  function anchor() {
    const y = line(), path = []; let el = root(); if (!el) return null;
    for (;;) {
      const kids = [...el.children].filter((k) => k instanceof HTMLElement && flows(k)), next = kids.find((k) => { const b = k.getBoundingClientRect(); return b.height > 0 && b.bottom > y; });
      if (!next || next.getBoundingClientRect().top > innerHeight) break;
      path.push([...el.children].indexOf(next)); el = next; if (next.getBoundingClientRect().top > y) break;
    }
    const b = el.getBoundingClientRect(), into = y - b.top;
    return { path, part: into > 0 && b.height ? into / b.height : 0, gap: into > 0 ? 0 : -into };
  }
  let was = null, held = null;
  try { const k = JSON.parse(sessionStorage.getItem(KEY) || "null"); sessionStorage.removeItem(KEY); if (k && k.route === route() && Date.now() - k.at < 20000) was = k; } catch {}
  // Switched again without scrolling: hand on the same anchor. A new one can sit in a row that wraps differently, and the way back would drift.
  const still = () => (was?.path && held && Math.abs(scrollY - held[0]) < 2 && innerWidth === held[1] ? { path: was.path, part: was.part, gap: was.gap } : null);
  const K = (window.MC_KEEP = {
    was, shown: null,
    save() { try { sessionStorage.setItem(KEY, JSON.stringify({ route: route(), at: Date.now(), shown: K.shown?.(), open: [...document.querySelectorAll("main details")].flatMap((d, i) => (d.open ? [i] : [])), ...(scrollY > 4 ? still() || anchor() : {}) })); } catch {} },
  });
  if (!was?.path) return;
  history.scrollRestoration = "manual";
  const t0 = performance.now(), opened = new Set(); let done = 0, stop = false;
  const quit = () => { stop = true; history.scrollRestoration = "auto"; };
  for (const e of ["wheel", "touchstart", "pointerdown", "keydown"]) addEventListener(e, quit, { once: true, passive: true });
  (function tick() {
    if (stop) return;
    const all = document.querySelectorAll("main details"); for (const i of was.open) if (all[i] && !opened.has(i)) { all[i].open = true; opened.add(i); }
    let el = root(), n = 0; for (const i of was.path) { if (!el?.children[i]) break; el = el.children[i]; n++; }
    if (el && n) { const b = el.getBoundingClientRect(), d = b.top + was.part * b.height - was.gap - line(); if (Math.abs(d) > 1) scrollTo(0, scrollY + d); held = [scrollY, innerWidth]; }
    // The cards of a list arrive a little later: keep looking until the whole path exists, then hold it while the page settles.
    const now = performance.now(); if (n === was.path.length) done ||= now;
    if (done ? now - done > 1200 : now - t0 > 8000) return quit();
    requestAnimationFrame(tick);
  })();
})();
