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
  const VIDEO = new Set(["mg-styles-15", "athemeroy", "snow-globe", "cab-9-chase", "millzach-agent-demos", "lumreels", "hyperframes-templates", "chatgpt-launch-video", "video-gen", "astra-ghost-corridor", "unbuilt-empires", "edinburgh-lens", "kowloon-1989", "openengineering", "cpp-3d-styles", "animation-styles", "launch-video-skills", "astra-animation-styles", "claymation", "opus-motion-library", "code-animation-skill", "saas-motion-kit", "blender-film-making", "explainer-video", "bb-video", "reel-skills"]), STEP = new Set(["youtube-ai-motion-graphics", "film-director"]), WEB = new Set(["lucian-uxui-prompt", "ai-css-animations", "astra-studies", "dinggao-ui", "instalanding", "kokonutui", "html-ppt-skill"]);
  window.MC_KIND = (it) => (it.format || VIDEO.has(it.source) ? "video" : WEB.has(it.source) ? "web" : "fx");
  /** One step of making a video, not a finished thing. */
  window.MC_STEP = (it) => STEP.has(it.source);
  /** The AI model the source (or our own recipe) says it was made with: { id: "opus-5-6", name: "Claude Opus 5.6", short: "Opus 5.6" }, or null when it does not say. */
  window.MC_MODEL = (it) => {
    const m = it?.model || it?.meta?.model || it?.made_by?.model; if (!m) return null;
    const name = /^claude-[a-z]+-\d+(-\d+)?$/.test(m) ? m.replace(/^claude-([a-z])([a-z]+)-(\d+)(?:-(\d+))?$/, (_, a, b, x, y) => `Claude ${a.toUpperCase()}${b} ${x}${y ? "." + y : ""}`) : m, short = name.replace(/^Claude /, "");
    return { id: short.toLowerCase().replace(/[^a-z0-9]+/g, "-"), name, short };
  };
  // Can it be asked for on a transparent background, to lay over footage? Titles, name tags, logos, captions, figures and single
  // movements can; whole scenes, transitions and camera moves fill the frame.
  const OVER = new Set(["title", "lower-third", "logo", "captions", "stat", "chart", "price", "testimonial"]), OVER_TAG = new Set(["kinetic-type", "lower-third", "logo", "captions", "charts", "overlay", "callout", "social"]), FULL = new Set(["transition", "camera", "camera2", "hero-backgrounds", "background"]);
  window.MC_ALPHA = (it) => {
    if (it.engine === "fframes") return false; // no transparent export tried there
    if (it.video_type) return it.video_type.length === 1 && OVER.has(it.video_type[0]);
    if (window.MC_STEP(it)) return false; const w = [...(it.focus || []), ...(it.tags || [])];
    if (window.MC_KIND(it) === "fx") return !w.some((x) => FULL.has(x));
    return ["hyperframes-templates", "opus-motion-library"].includes(it.source) && w.some((x) => OVER_TAG.has(x)) && !w.some((x) => FULL.has(x));
  };
  const RES = {
    vi: { video: "Video MP4", web: "Hiệu ứng web", fx: "Chuyển động để ghép", step: "Một bước khi làm video", sec: (n) => `${String(n).replace(".", ",")} giây`, keys: (n) => `, xem trước ${n} khung chính` },
    en: { video: "MP4 video", web: "Web effect", fx: "Movement to add", step: "One step of making a video", sec: (n) => `${n} seconds`, keys: (n) => `, preview shows ${n} key frames` },
  };
  /** One plain line under a title: "Video MP4 · 6 giây", "Hiệu ứng web". */
  window.MC_RESULT = (it, lang) => {
    const L = RES[lang === "en" ? "en" : "vi"], k = window.MC_KIND(it);
    if (window.MC_STEP(it)) return L.step;
    const p = it.preview, d = it.format?.duration_s ?? p?.film_s ?? p?.duration_s;
    return k === "video" && d ? `${L.video} · ${L.sec(Math.round(d * 10) / 10)}${p?.key_frames ? L.keys(p.key_frames) : ""}` : L[k];
  };
  /* Marks of the AI products a template names. Paths: @lobehub/icons-static-svg (MIT); the marks belong to their owners. */
  const LOGO = {
    claude: { n: "Claude", p: `<path d="M4.709 15.955l4.72-2.647.08-.23-.08-.128H9.2l-.79-.048-2.698-.073-2.339-.097-2.266-.122-.571-.121L0 11.784l.055-.352.48-.321.686.06 1.52.103 2.278.158 1.652.097 2.449.255h.389l.055-.157-.134-.098-.103-.097-2.358-1.596-2.552-1.688-1.336-.972-.724-.491-.364-.462-.158-1.008.656-.722.881.06.225.061.893.686 1.908 1.476 2.491 1.833.365.304.145-.103.019-.073-.164-.274-1.355-2.446-1.446-2.49-.644-1.032-.17-.619a2.97 2.97 0 01-.104-.729L6.283.134 6.696 0l.996.134.42.364.62 1.414 1.002 2.229 1.555 3.03.456.898.243.832.091.255h.158V9.01l.128-1.706.237-2.095.23-2.695.08-.76.376-.91.747-.492.584.28.48.685-.067.444-.286 1.851-.559 2.903-.364 1.942h.212l.243-.242.985-1.306 1.652-2.064.73-.82.85-.904.547-.431h1.033l.76 1.129-.34 1.166-1.064 1.347-.881 1.142-1.264 1.7-.79 1.36.073.11.188-.02 2.856-.606 1.543-.28 1.841-.315.833.388.091.395-.328.807-1.969.486-2.309.462-3.439.813-.042.03.049.061 1.549.146.662.036h1.622l3.02.225.79.522.474.638-.079.485-1.215.62-1.64-.389-3.829-.91-1.312-.329h-.182v.11l1.093 1.068 2.006 1.81 2.509 2.33.127.578-.322.455-.34-.049-2.205-1.657-.851-.747-1.926-1.62h-.128v.17l.444.649 2.345 3.521.122 1.08-.17.353-.608.213-.668-.122-1.374-1.925-1.415-2.167-1.143-1.943-.14.08-.674 7.254-.316.37-.729.28-.607-.461-.322-.747.322-1.476.389-1.924.315-1.53.286-1.9.17-.632-.012-.042-.14.018-1.434 1.967-2.18 2.945-1.726 1.845-.414.164-.717-.37.067-.662.401-.589 2.388-3.036 1.44-1.882.93-1.086-.006-.158h-.055L4.132 18.56l-1.13.146-.487-.456.061-.746.231-.243 1.908-1.312-.006.006z" fill="#D97757" fill-rule="nonzero"></path>` },
    openai: { n: "ChatGPT", p: `<path d="M9.205 8.658v-2.26c0-.19.072-.333.238-.428l4.543-2.616c.619-.357 1.356-.523 2.117-.523 2.854 0 4.662 2.212 4.662 4.566 0 .167 0 .357-.024.547l-4.71-2.759a.797.797 0 00-.856 0l-5.97 3.473zm10.609 8.8V12.06c0-.333-.143-.57-.429-.737l-5.97-3.473 1.95-1.118a.433.433 0 01.476 0l4.543 2.617c1.309.76 2.189 2.378 2.189 3.948 0 1.808-1.07 3.473-2.76 4.163zM7.802 12.703l-1.95-1.142c-.167-.095-.239-.238-.239-.428V5.899c0-2.545 1.95-4.472 4.591-4.472 1 0 1.927.333 2.712.928L8.23 5.067c-.285.166-.428.404-.428.737v6.898zM12 15.128l-2.795-1.57v-3.33L12 8.658l2.795 1.57v3.33L12 15.128zm1.796 7.23c-1 0-1.927-.332-2.712-.927l4.686-2.712c.285-.166.428-.404.428-.737v-6.898l1.974 1.142c.167.095.238.238.238.428v5.233c0 2.545-1.974 4.472-4.614 4.472zm-5.637-5.303l-4.544-2.617c-1.308-.761-2.188-2.378-2.188-3.948A4.482 4.482 0 014.21 6.327v5.423c0 .333.143.571.428.738l5.947 3.449-1.95 1.118a.432.432 0 01-.476 0zm-.262 3.9c-2.688 0-4.662-2.021-4.662-4.519 0-.19.024-.38.047-.57l4.686 2.71c.286.167.571.167.856 0l5.97-3.448v2.26c0 .19-.07.333-.237.428l-4.543 2.616c-.619.357-1.356.523-2.117.523zm5.899 2.83a5.947 5.947 0 005.827-4.756C22.287 18.339 24 15.84 24 13.296c0-1.665-.713-3.282-1.998-4.448.119-.5.19-.999.19-1.498 0-3.401-2.759-5.947-5.946-5.947-.642 0-1.26.095-1.88.31A5.962 5.962 0 0010.205 0a5.947 5.947 0 00-5.827 4.757C1.713 5.447 0 7.945 0 10.49c0 1.666.713 3.283 1.998 4.448-.119.5-.19 1-.19 1.499 0 3.401 2.759 5.946 5.946 5.946.642 0 1.26-.095 1.88-.309a5.96 5.96 0 004.162 1.713z"></path>` },
    gemini: { n: "Gemini", p: `<path d="M20.616 10.835a14.147 14.147 0 01-4.45-3.001 14.111 14.111 0 01-3.678-6.452.503.503 0 00-.975 0 14.134 14.134 0 01-3.679 6.452 14.155 14.155 0 01-4.45 3.001c-.65.28-1.318.505-2.002.678a.502.502 0 000 .975c.684.172 1.35.397 2.002.677a14.147 14.147 0 014.45 3.001 14.112 14.112 0 013.679 6.453.502.502 0 00.975 0c.172-.685.397-1.351.677-2.003a14.145 14.145 0 013.001-4.45 14.113 14.113 0 016.453-3.678.503.503 0 000-.975 13.245 13.245 0 01-2.003-.678z" fill="#3186FF"></path><path d="M20.616 10.835a14.147 14.147 0 01-4.45-3.001 14.111 14.111 0 01-3.678-6.452.503.503 0 00-.975 0 14.134 14.134 0 01-3.679 6.452 14.155 14.155 0 01-4.45 3.001c-.65.28-1.318.505-2.002.678a.502.502 0 000 .975c.684.172 1.35.397 2.002.677a14.147 14.147 0 014.45 3.001 14.112 14.112 0 013.679 6.453.502.502 0 00.975 0c.172-.685.397-1.351.677-2.003a14.145 14.145 0 013.001-4.45 14.113 14.113 0 016.453-3.678.503.503 0 000-.975 13.245 13.245 0 01-2.003-.678z" fill="url(#mcg0)"></path><path d="M20.616 10.835a14.147 14.147 0 01-4.45-3.001 14.111 14.111 0 01-3.678-6.452.503.503 0 00-.975 0 14.134 14.134 0 01-3.679 6.452 14.155 14.155 0 01-4.45 3.001c-.65.28-1.318.505-2.002.678a.502.502 0 000 .975c.684.172 1.35.397 2.002.677a14.147 14.147 0 014.45 3.001 14.112 14.112 0 013.679 6.453.502.502 0 00.975 0c.172-.685.397-1.351.677-2.003a14.145 14.145 0 013.001-4.45 14.113 14.113 0 016.453-3.678.503.503 0 000-.975 13.245 13.245 0 01-2.003-.678z" fill="url(#mcg1)"></path><path d="M20.616 10.835a14.147 14.147 0 01-4.45-3.001 14.111 14.111 0 01-3.678-6.452.503.503 0 00-.975 0 14.134 14.134 0 01-3.679 6.452 14.155 14.155 0 01-4.45 3.001c-.65.28-1.318.505-2.002.678a.502.502 0 000 .975c.684.172 1.35.397 2.002.677a14.147 14.147 0 014.45 3.001 14.112 14.112 0 013.679 6.453.502.502 0 00.975 0c.172-.685.397-1.351.677-2.003a14.145 14.145 0 013.001-4.45 14.113 14.113 0 016.453-3.678.503.503 0 000-.975 13.245 13.245 0 01-2.003-.678z" fill="url(#mcg2)"></path><defs><linearGradient gradientUnits="userSpaceOnUse" id="mcg0" x1="7" x2="11" y1="15.5" y2="12"><stop stop-color="#08B962"></stop><stop offset="1" stop-color="#08B962" stop-opacity="0"></stop></linearGradient><linearGradient gradientUnits="userSpaceOnUse" id="mcg1" x1="8" x2="11.5" y1="5.5" y2="11"><stop stop-color="#F94543"></stop><stop offset="1" stop-color="#F94543" stop-opacity="0"></stop></linearGradient><linearGradient gradientUnits="userSpaceOnUse" id="mcg2" x1="3.5" x2="17.5" y1="13.5" y2="12"><stop stop-color="#FABC12"></stop><stop offset=".46" stop-color="#FABC12" stop-opacity="0"></stop></linearGradient></defs>` },
    grok: { n: "Grok", p: `<path d="M9.27 15.29l7.978-5.897c.391-.29.95-.177 1.137.272.98 2.369.542 5.215-1.41 7.169-1.951 1.954-4.667 2.382-7.149 1.406l-2.711 1.257c3.889 2.661 8.611 2.003 11.562-.953 2.341-2.344 3.066-5.539 2.388-8.42l.006.007c-.983-4.232.242-5.924 2.75-9.383.06-.082.12-.164.179-.248l-3.301 3.305v-.01L9.267 15.292M7.623 16.723c-2.792-2.67-2.31-6.801.071-9.184 1.761-1.763 4.647-2.483 7.166-1.425l2.705-1.25a7.808 7.808 0 00-1.829-1A8.975 8.975 0 005.984 5.83c-2.533 2.536-3.33 6.436-1.962 9.764 1.022 2.487-.653 4.246-2.34 6.022-.599.63-1.199 1.259-1.682 1.925l7.62-6.815"></path>` },
  };
  const brandOf = (s) => (/claude|opus|sonnet|haiku|fable/i.test(s) ? "claude" : /gpt|codex|openai/i.test(s) ? "openai" : /gemini/i.test(s) ? "gemini" : /grok|cursor/i.test(s) ? "grok" : "");
  /** Logo for a model, app or agent name; "" when there is none. Decorative: the name always stands next to it. */
  window.MC_LOGO = (s) => {
    const k = brandOf(String(s || "")); if (!k) return "";
    if (!document.getElementById("mc-logos")) { const d = document.createElement("div"); d.id = "mc-logos"; d.setAttribute("aria-hidden", "true"); d.style.cssText = "position:absolute;width:0;height:0;overflow:hidden"; d.innerHTML = `<svg width="0" height="0">${Object.entries(LOGO).map(([i, x]) => `<symbol id="lg-${i}" viewBox="0 0 24 24">${x.p}</symbol>`).join("")}</svg>`; document.body.prepend(d); }
    return `<svg class="mlogo" viewBox="0 0 24 24" aria-hidden="true"><use href="#lg-${k}"/></svg>`;
  };
  /* Marks of the tools (web/logos/, copied to assets/logos/). "mono": one dark colour, turned white in the dark theme. */
  const TOOL = { "after-effects": "svg", blender: "svg", capcut: "mono", cinema4d: "mono", davinci: "mono", ffmpeg: "svg", fframes: "svg", gsap: "webp", "html-css": "svg", hyperframes: "svg", lottie: "svg", manim: "webp", "motion-canvas": "svg", "motion-dev": "webp", premiere: "svg", remotion: "svg", rive: "mono", spine: "svg", svg: "svg", three: "mono", unity: "mono", antigravity: "mono", copilot: "mono", mcp: "mono", opencode: "mono", windsurf: "mono" };
  /** Logo for a tool id ("three", "blender"). pad: a neutral icon when the tool has none, so a list stays aligned. Decorative: the name always stands next to it. */
  window.MC_TOOL = (id, pad) => (TOOL[id] ? `<img class="mlogo${TOOL[id] === "mono" ? " mono" : ""}" src="${window.MC_BASE || ""}/assets/logos/${id}.${TOOL[id] === "webp" ? "webp" : "svg"}" alt="" width="16" height="16" decoding="async">` : pad ? `<svg class="ic mlogo" viewBox="0 0 24 24" aria-hidden="true">${KIC[id === "canvas" ? "web" : "fx"]}</svg>` : "");
  const AGENT = { "any-mcp-client": "mcp", copilot: "copilot", opencode: "opencode", windsurf: "windsurf", antigravity: "antigravity" };
  /** Logo for an agent id ("claude-code", "copilot"). */
  window.MC_AGENT = (id) => (AGENT[id] ? window.MC_TOOL(AGENT[id]) : /^any/.test(id) ? "" : window.MC_LOGO(id));
  /** A mark by key, for the generated covers: "claude", "openai" or a tool id. */
  window.MC_MARK = (k) => (LOGO[k] ? window.MC_LOGO(LOGO[k].n) : window.MC_TOOL(k));
  const KIC = { video: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m10 9.2 5 2.8-5 2.8z"/>', web: '<rect x="3" y="4.5" width="18" height="15" rx="2.5"/><path d="M3 9h18M6.5 6.8h.01"/>', fx: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>' };
  window.MC_KICON = (k) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${KIC[k] || KIC.video}</svg>`;
  /** The line under a card title: an icon for the kind, the length, the model with its logo. The kind's name is there for screen readers. */
  window.MC_META = (it, lang, o = {}) => {
    const k = window.MC_KIND(it), full = window.MC_RESULT(it, lang), m = o.model === false ? null : window.MC_MODEL(it), at = full.indexOf(" · "), short = at > 0 ? full.slice(at + 3) : full;
    return `<span class="mk" title="${full}">${window.MC_KICON(k)}<span>${at > 0 ? `<span class="mk-sr">${full.slice(0, at)}, </span>` : ""}${short}</span></span>${m ? `<span class="mk">${window.MC_LOGO(m.name)}<span>${m.short}</span></span>` : ""}`;
  };

  // What people call a template when its own text does not use the word. Used by the library and by the ⌘K box.
  const ALSO = [
    [/^(grand-opening|cafe-menu|sale-price)-vertical/, "quán ăn. tiệm bánh. cửa hàng. đồ ăn. ẩm thực. facebook. tiktok. zalo. quảng cáo. shop. food"],
    [/^grand-opening/, "khai trương mở cửa hàng tiệm mới. bánh mì. bánh kem. grand opening. bakery"],
    [/^cafe-menu/, "trà sữa. trà đào. cà phê. đồ uống. quán nước. thực đơn. món mới. menu. bubble tea. coffee"],
    [/^sale-price/, "giảm giá. khuyến mãi. sale. ưu đãi. giá gạch. bánh kem. son. mỹ phẩm. discount"],
    [/^lyric-video/, "lời bài hát. video lời bài hát. video nhạc. mv. karaoke. ca khúc. lyrics. lyric video. music video. song"],
    [/^om-(event-ticket|rsvp-invite|sale-countdown|coupon-scratch|flash-deal|price-tag)|^(price-card|kinetic-title)/, "khai trương mở cửa hàng tiệm mới. grand opening"],
    [/^om-appointment-booking/, "đặt lịch phòng khám. đặt lịch khám bệnh. nha khoa. bác sĩ. spa. salon tóc. đặt hẹn. clinic dentist"],
    [/^aicss-calendar-booking|^lux-431-/, "đặt lịch. đặt hẹn. phòng khám. nha khoa. spa. salon"],
    [/^om-(coffee-pour|menu-board)/, "trà sữa. trà đào. đồ uống. quán nước. quán cà phê. thực đơn. bubble tea drinks"],
    [/^lum-(155|156|161)-|^om-(countdown-new-year|holiday-greeting)/, "tết. hoa mai. hoa đào. năm mới. chúc tết. lunar new year"],
    [/^hf-lt-|lower-third/, "bảng tên. thanh tên người nói. tên khách mời. lowerthird. lower thirds. name tag"],
    [/^om-(budget-envelope|receipt-print|waterfall|sankey)|^aicss-invoice|^saas-012-|^lux-204-/, "kế toán. tài chính. thu chi. hoá đơn. accounting finance"],
  ];
  window.MC_ALSO = (it) => [...ALSO.filter(([rx]) => rx.test(it.id)).map((x) => x[1]), ...(it.title && window.MC_ALPHA(it) ? ["nền trong suốt. nền trong. alpha. prores 4444. transparent background. overlay"] : [])].join(" . ");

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
  // Names of tools that are also the start of an everyday word ("rive" is not "river"): the whole word or nothing.
  const WHOLE = new Set(["rive"]);
  const hit = (tok, f, loose) => {
    const plain = bare(tok) === tok, list = plain ? f.b : f.w;
    if (list.includes(tok)) return 3;
    if (WHOLE.has(tok)) return 0;
    if (tok.length > 1 && list.some((x) => x.startsWith(tok))) return 2;
    if (loose && (f.b.includes(bare(tok)) || f.b.some((x) => near(bare(tok), x)))) return 1;
    return 0;
  };
  // Words that say little next to another word: "nút bấm" is "nút", "video logo" is "logo". They help the score, they do not filter.
  const SOFT = new Set(["bấm", "bam", "video", "mẫu", "mau", "prompt", "motion", "hiệu", "hieu", "ứng", "ung", "cho", "và", "va", "có", "co", "for", "a", "the", "with", "effect", "animation", "template"]);
  /** The words exactly as typed, side by side, inside one sentence: "… bảng. Tên …" is not "bảng tên". null when the query does not call for it. */
  window.MC_PHRASE = (q) => {
    const toks = words(q), marked = toks.some((w) => bare(w) !== w); if (!marked && !(toks.length > 1 && toks.some((w) => w.length < 4))) return null;
    const want = " " + toks.join(" ") + " ";
    return (text) => (" " + String(text).split(/[.,;:!?()|\n]+/).map((x) => words(x).map(marked ? (y) => y : bare).join(" ")).join(" | ") + " ").includes(want);
  };
  /** 0 = no match. title and body are strings; results are cached on the object given as key. */
  const cache = new WeakMap();
  window.MC_MATCH = (q, key, title, body, loose = false) => {
    const all = words(q), firm = all.filter((x) => !SOFT.has(x)), toks = firm.length ? firm : all; if (!toks.length) return 0;
    let c = cache.get(key); if (!c) cache.set(key, (c = { t: prep(title()), b: prep(body()) }));
    // Forgiving marks one word at a time turns "khai trương" into "khai" here and "trường" there: the words must stand side by side.
    if (loose && all.length > 1 && all.some((w) => bare(w) !== w)) { const want = " " + all.map(bare).join(" ") + " "; if (![c.t, c.b].some((f) => (" " + f.b.join(" ") + " ").includes(want))) return 0; }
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
