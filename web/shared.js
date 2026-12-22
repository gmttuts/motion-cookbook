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
