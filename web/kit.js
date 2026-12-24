// Fill in, copy, paste where? The message builder and the panel of the item pages: window.MC_KIT.
//   compose(state)          → { text, html, empty, isVideo, … }  the message for the visitor's assistant
//   assistants(lang)        → where a message can be pasted, in the order they are offered
//   pasteHTML(id, lang)     → three illustrated steps for one of them
//   facts(state)            → what you get, what you need, business use
//   mount(options)          → the panel, the live message and the original prompt on /p/<id>/ and /e/<id>/
// Fields per template come from web/forms.js.
(() => {
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const ICON = {
    copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>', check: '<path d="M20 6 9 17l-5-5"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>',
    right: '<path d="M5 12h14M13 6l6 6-6 6"/>', ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>', chevr: '<path d="m9 6 6 6-6 6"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>', send: '<path d="M12 15V4M8 8l4-4 4 4"/><path d="M5 12v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>',
    video: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m10 9.2 5 2.8-5 2.8z"/>', web: '<rect x="3" y="4.5" width="18" height="15" rx="2.5"/><path d="M3 9h18M6.5 6.8h.01"/>', fx: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
    spark: '<path d="M12 4l1.8 5.2L19 11l-5.2 1.8L12 18l-1.8-5.2L5 11l5.2-1.8z"/>', term: '<path d="m5 7 5 5-5 5M13 17h6"/>', down: '<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/>', code: '<path d="m8 7-5 5 5 5M16 7l5 5-5 5"/>', chevd: '<path d="m6 9 6 6 6-6"/>', edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-3.6 2.6-6 6-6s6 2.4 6 6M16 5a3.2 3.2 0 0 1 0 6M17.5 14.3c2.2.8 3.5 2.900 3.5 5.700"/>',
    expand: '<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>',
  };
  const ic = (n) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;
  const RATIO = { "16:9": ["Ngang 16:9", "Wide 16:9", "1920×1080"], "9:16": ["Dọc 9:16", "Tall 9:16", "1080×1920"], "1:1": ["Vuông 1:1", "Square 1:1", "1080×1080"] };
  // TikTok, Reels and Shorts cover the edges of a 1080×1920 frame (numbers used by HyperFrames' own check)
  const SAFE = ["Mọi chữ và số nằm trong vùng: ngang từ 120 đến 888 px, dọc từ 288 đến 1248 px; từ 840 px trở xuống thì ngang không quá 780 px. Ngoài vùng đó là chỗ TikTok, Reels và Shorts đặt nút.", "Keep all text and figures inside this area: 120 to 888 px across and 288 to 1248 px down; below 840 px, no further right than 780 px. TikTok, Reels and Shorts put their buttons outside it."];
  const SHAPE = { "16:9": ["ngang", "landscape"], "9:16": ["dọc", "portrait"], "1:1": ["vuông", "square"] };
  const TOOL = { hyperframes: "HyperFrames", remotion: "Remotion", fframes: "fframes" };
  const REMOTION_LIC = "https://www.remotion.dev/docs/license";

  /* ---------- state ---------- */
  const kindOf = (it) => (window.MC_STEP(it) ? "step" : window.MC_KIND(it));
  const aspectOf = (it) => { const f = it.format || it.preview; if (!f) return "16:9"; const r = f.width / f.height; return r < 0.9 ? "9:16" : (it.format || it.source !== "saas-motion-kit") && r < 1.1 ? "1:1" : "16:9"; };
  // A template drawn for another frame (2.39:1, 4:5) keeps it unless the visitor picks one of the three: form.native = [vi, en, size, vi shape, en shape].
  const ratioOf = (form, k) => (k === "tpl" && form.native ? form.native : RATIO[k] || RATIO["16:9"]);
  const shapeOf = (form, k) => (k === "tpl" && form.native ? form.native.slice(3) : SHAPE[k] || SHAPE["16:9"]);
  const onLang = (st) => st.set.lang || st.lang;
  /** Asked for on a transparent background: chosen by the visitor, or the only way a name tag makes sense (form.alpha). */
  const alphaOf = (st, c) => isVideoState(st) && st.ai !== "web" && (st.form.alpha ? !!st.form.alpha(c) : st.set.out === "alpha" && window.MC_ALPHA(st.item));
  const isVideoState = (st) => st.kind === "video" || (st.kind === "fx" && st.set.use === "video");
  const placeOf = (st) => (st.kind === "fx" ? st.set.use : st.set.place);
  const val = (st, q) => (q.sel ? st.vals[q.k] || (q.pick ? "" : q.sel[0][0]) : (st.vals[q.k] || "").trim());
  const shown = (st, q) => !q.when || val(st, st.form.fields.find((x) => x.k === q.when[0])) === q.when[1];
  const isEx = (st, q) => { const v = val(st, q); return !!v && !!st.exs?.[q.k] && !q.sel && !q.file && !q.noex && (v === q.ex[0] || v === q.ex[1]); };
  const linesOf = (st, q) => val(st, q).split("\n").filter((x) => x.trim()).length;
  /** Lines of a figures field without a number (none) or, where the chart cannot draw them, with a negative one (neg). */
  function oddLines(q, v) {
    const lines = v.split("\n").map((s) => s.trim()).filter(Boolean), none = [], neg = [];
    for (const s of lines) { const x = /[:：=\t]/.test(s) ? s.replace(/^[^:：=\t]*[:：=\t]/, "") : s.replace(/^.*\p{L}\D*?(?=[-−–]?\d)/u, ""); if (!/\d/.test(x) || (!/[:：=\t]/.test(s) && /\p{L}[^\d]*\d+$/u.test(s) && /^\S+ \d{1,2}$/.test(s))) none.push(s); else if (q.num === "pos" && /(^|[\s,;])[-−–]\s*\d/.test(x)) neg.push(s); }
    return { none, neg };
  }
  const fieldsOf = (st) => st.form.fields.filter((q) => shown(st, q));
  /** What the visitor has filled in: nothing yet ("none"), at least one example ("trial"), or only their own ("own"). */
  function read(st) {
    const all = fieldsOf(st), asks = all.filter((q) => !q.sel || q.pick), filled = asks.filter((q) => val(st, q));
    const examples = all.filter((q) => isEx(st, q)), miss = asks.filter((q) => !val(st, q) && !q.opt), skip = asks.filter((q) => !val(st, q) && q.opt);
    const typed = asks.some((q) => !q.opt || !q.sel) && !asks.some((q) => !q.sel && val(st, q)) && !filled.length;
    return { all, asks, filled, examples, miss, skip, mode: typed && miss.length ? "none" : examples.length ? "trial" : "own", few: all.filter((q) => q.n && val(st, q) && linesOf(st, q) < q.n[0]), many: all.filter((q) => q.n && linesOf(st, q) > q.n[1]), odd: all.filter((q) => q.num && val(st, q)).map((q) => ({ q, ...oddLines(q, val(st, q)) })).filter((x) => x.none.length || x.neg.length) };
  }

  /* ---------- the message ---------- */
  const lc = (s) => (/^[A-ZĐ]{2}/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1));
  function rawBody(p, l) {
    const b = (l === "vi" ? p.vi : p.orig) || p.orig || p.vi || "";
    return (p.license === "CC-BY-4.0" && p.attribution ? `${b}\n\n— ${p.attribution}` : b) + (p.code && p.orig ? window.MC_CODE(p.code) : "");
  }
  function compose(st) {
    const vi = st.lang !== "en", _ = (a, b) => (vi ? a : b), P = (x) => (x ? x[vi ? 0 : 1] : ""), { form, set, item } = st, k = st.kind;
    const out = [], add = (...a) => out.push(...a), li = (...a) => out.push("- ", ...a, "\n"), H = (a, b) => out.push({ h: _(a, b) }, "\n");
    const R = read(st), video = isVideoState(st), web = st.ai === "web", osl = onLang(st), tongue = osl === "vi" ? _("tiếng Việt", "Vietnamese") : _("tiếng Anh", "English");
    const raw = rawBody(st.prompt, st.plang), title = item.title ? (vi ? item.title.vi : item.title.en) : "", code = !!st.prompt.code, aspect = form.native ? "tpl" : aspectOf(item);
    const lab = (q) => P(q.m) || P(q.label).replace(/[,:] .*$/, ""), askOf = (q) => P(q.ask) || lc(lab(q));
    const c = { _, set, osl, web, video, id: item.id, trial: R.mode === "trial", v: (key) => { const q = R.all.find((x) => x.k === key); return q ? val(st, q) : ""; }, s: (key) => { const q = R.all.find((x) => x.k === key); return q ? val(st, q) : ""; }, ex: (key) => { const q = R.all.find((x) => x.k === key); return !!q && isEx(st, q); }, real: (key) => c.v(key) && !c.ex(key) };
    const F = (fn, d) => { const x = typeof fn === "function" ? fn(c) : fn; return x === undefined ? d : x; };

    const alpha = alphaOf(st, c), fps = video && !web ? set.fps : "";
    const accent = item.variables?.find((x) => x.id === "accent")?.default;
    const content = () => {
      const item1 = (q) => {
        const v = q.sel ? null : val(st, q), tag = isEx(st, q) ? _(" (ví dụ)", " (example)") : "", l = lab(q);
        if (q.sel) { const o = q.sel.find((x) => x[0] === val(st, q)); return li(`${l}: `, { v: lc(o[vi ? 1 : 2]) }); }
        const lines = v.split("\n").map((s) => s.trim()).filter(Boolean);
        if (lines.length > 1) { add(`- ${l}${tag}:\n`); lines.forEach((x) => add("  - ", { v: x }, "\n")); } else li(`${l}: `, { v: lines[0] }, q.file ? (web ? _(" (tôi gửi kèm trong khung chat)", " (I attach it in this chat)") : _(" (trong thư mục đang mở)", " (in the open folder)")) : tag);
      };
      const colour = () => {
        if (form.noColor || k === "step") return;
        if (set.color) li(_("Màu chính: ", "Main colour: "), { v: set.color.toUpperCase() }, _(". Chữ đặt trên màu này thì tự chọn sáng hoặc tối cho dễ đọc", ". For text on this colour, pick light or dark, whichever reads better"));
        else li(accent ? _(`Màu chính: giữ màu của mẫu, ${accent}`, `Main colour: keep the template's, ${accent}`) : _("Màu: giữ như mẫu", "Colours: as in the template"));
      };
      if (R.mode === "none") {
        H("NỘI DUNG CỦA TÔI", "MY CONTENT");
        add(_("Tôi chưa điền gì. Trước khi làm, hãy hỏi tôi các mục sau trong một lần, rồi chờ tôi trả lời:\n", "I have not filled anything in. Before you start, ask me for all of the following in one go, then wait for my answer:\n"));
        R.miss.forEach((q) => li({ v: P(q.ask) ? askOf(q).charAt(0).toUpperCase() + askOf(q).slice(1) : lab(q) }));
        R.skip.forEach((q) => li({ v: lab(q) }, q.quiet || k === "step" ? _(" (không bắt buộc)", " (optional)") : _(" (không bắt buộc, không có thì bỏ phần đó)", " (optional: if I have none, leave that part out)")));
        if (k !== "step" && !(form.noColor && !R.all.some((q) => q.sel && !q.pick))) add(_("Đã chọn sẵn, tôi có thể đổi khi trả lời:\n", "Already chosen, and I may change it when I answer:\n"));
        R.all.filter((q) => q.sel && !q.pick).forEach(item1); colour(); return;
      }
      if (R.mode === "trial") { H("NỘI DUNG THỬ, CÒN VÍ DỤ", "TRIAL CONTENT, STILL WITH EXAMPLES"); add(_("Đây là bản làm thử. Mục ghi (ví dụ) không phải thông tin thật của tôi: cứ dùng để dựng thử, và nhắc tôi thay khi giao.\n", "This is a trial. Items marked (example) are not my real details: use them for the trial, and remind me to replace them when you deliver.\n")); }
      else H("NỘI DUNG CỦA TÔI", "MY CONTENT");
      R.all.filter((q) => val(st, q)).forEach(item1); colour();
      if (R.miss.length) li(video || k === "step" || k === "fx" ? _("Tôi chưa điền: ", "I have not filled in: ") : _("Tôi chưa đưa: ", "I have not given: "), { v: R.miss.map(askOf).join("; ") }, video || k === "step" || k === "fx" ? _(". Hỏi tôi trước khi làm", ". Ask me before you start") : _(". Ghi chữ tạm dễ nhận ra để tôi thay sau", ". Use placeholder text that is easy to spot so I can replace it"));
      const off = R.skip.filter((q) => !q.quiet); if (off.length && k !== "step") li(_("Tôi không dùng: ", "I am not using: "), { v: off.map((q) => lc(lab(q))).join("; ") }, _(". Bỏ những phần đó, đừng tự nghĩ ra", ". Leave those parts out and do not make anything up"));
    };
    // With an empty form nobody knows yet which optional parts stay, so lines that depend on them are left out.
    const fixes = () => { let r = F(form.rules, []); if (R.mode === "none") { const given = { ...c, v: (key) => c.v(key) || "…" }; const also = form.rules?.(given) || []; r = r.filter((x) => also.includes(x)); } r.filter(Boolean).forEach((x) => li(x)); };
    const blanks = () => {
      const holes = [...new Set(raw.match(/\{[a-z][a-z_0-9]*\}/g) || [])], by = new Map(), rest = [];
      if (!holes.length) return;
      for (const h of holes) {
        const name = h.slice(1, -1), q = R.all.find((x) => x.ph?.includes(name));
        if (q) { if (!by.has(q)) by.set(q, []); by.get(q).push(h); }
        else if (name === "accent") rest.push(_(`${h} = màu chính`, `${h} = main colour`));
        else if (name === "language") rest.push(`${h} = ${tongue}`);
        else if (form.auto?.[name]) rest.push(`${h} = ${P(form.auto[name])}`);
      }
      li(_("Chữ trong {ngoặc nhọn} là chỗ trống, lấy từ phần nội dung ở trên: ", "Words in {curly brackets} are blanks, filled from my content above: ") + [...[...by].map(([q, hs]) => `${hs.join(", ")} = ${lc(lab(q))}`), ...rest].join("; "));
    };
    const reshape = () => {
      if (set.ratio === aspect || k === "fx") { if (set.ratio === "9:16" && k === "fx") li(_(SAFE[0], SAFE[1])); return; }
      const px = ratioOf(form, set.ratio)[2], to = P(shapeOf(form, set.ratio)), from = P(shapeOf(form, aspect));
      li(_(`Mẫu viết cho khung ${from}: hãy xếp lại cho khung ${to} ${px}, chữ đủ to để đọc trên điện thoại.`, `The template is written for a ${from} frame: rearrange it for a ${to} frame of ${px}, with text big enough to read on a phone.`)
        + (set.ratio === "9:16" ? " " + _(SAFE[0], SAFE[1]) : aspect === "9:16" ? _(" Toạ độ và vùng an toàn của khung dọc trong mẫu không còn áp dụng.", " The template's portrait coordinates and safe area no longer apply.") : ""));
    };
    const counts = () => {
      R.odd.forEach(({ q, none, neg }) => {
        if (none.length) li(_(`${lab(q)}: dòng “${none.slice(0, 3).join("”, “")}” chưa có số. Hỏi tôi, đừng tự điền số.`, `${lab(q)}: “${none.slice(0, 3).join("”, “")}” has no number yet. Ask me; do not fill one in.`));
        if (neg.length) li(_(`${lab(q)}: có số âm (“${neg.slice(0, 3).join("”, “")}”), mẫu chưa vẽ được. Hỏi tôi có đúng là số âm không, rồi thêm trục 0 ở giữa.`, `${lab(q)}: there are negative figures (“${neg.slice(0, 3).join("”, “")}”), which the template cannot draw. Ask me whether they are right, then add a zero line in the middle.`));
      });
      R.few.forEach((q) => li(_(`${lab(q)}: tôi đưa ${linesOf(st, q)}, mẫu dựng cho ${q.n[0]}. Chỉ dùng đúng phần tôi đưa, xếp lại bố cục cho cân, đừng tự nghĩ thêm.`, `${lab(q)}: I gave ${linesOf(st, q)}, the template is built for ${q.n[0]}. Use only what I gave, rebalance the layout, and do not invent more.`)));
      R.many.forEach((q) => li(_(`${lab(q)}: tôi đưa ${linesOf(st, q)}, mẫu hợp nhất với tối đa ${q.n[1]}. Xếp lại cho đủ chỗ, đừng bỏ dòng nào.`, `${lab(q)}: I gave ${linesOf(st, q)}, the template works best with up to ${q.n[1]}. Make room for all of them; do not drop any.`)));
    };
    const translate = () => { counts(); if (osl !== st.lang) li(_(`Nội dung tôi viết bằng ngôn ngữ khác thì dịch sang ${tongue} cho tự nhiên, giữ nguyên tên riêng.`, `If my content is in another language, translate it into natural ${tongue} and keep the names as they are.`)); };
    const fontLine = () => { if (osl === "vi") li(_("Chọn font miễn phí có đủ dấu tiếng Việt.", "Pick a free font that has every Vietnamese accent mark.")); };
    const mine = _("Chữ, tên và số liệu trong mẫu chỉ là ví dụ: thay bằng nội dung của tôi.", "The text, names and figures in the template are only examples: replace them with my content.");
    const plain = _("Hãy nói với tôi bằng tiếng Việt, từ thường ngày.", "Talk to me in plain, everyday English.");
    const lenText = (() => { let own = F(form.len); if (own === undefined && R.all.some((q) => q.k === "dur")) own = null; /* the visitor sets the length: never the preview's own */ if (own !== undefined) return own ? P(own) : c.v("dur") ? _("dài ", "") + lc(c.v("dur")) + _("", " long") : ""; const d = item.format?.duration_s ?? item.preview?.film_s ?? item.preview?.duration_s; return d ? _(`khoảng ${String(Math.round(d * 10) / 10).replace(".", ",")} giây`, `about ${Math.round(d * 10) / 10} seconds`) : ""; })();
    const soundText = (() => { const own = F(form.sound); return own === null ? "" : own ? P(own) : _("không cần nhạc", "no music needed"); })();
    const frame = () => li({ v: `${ratioOf(form, set.ratio)[vi ? 0 : 1]} (${ratioOf(form, set.ratio)[2]})` }, ...[lenText, _(`chữ ${tongue}`, `on-screen text in ${tongue}`), soundText].filter(Boolean).map((x) => ", " + x), ...(alpha ? [", ", { v: _("nền trong suốt", "transparent background") }] : []), ...(fps ? [", ", { v: _(`${fps} khung hình/giây`, `${fps} frames per second`) }] : []));
    const rule = () => H("NẾU MẪU NÓI KHÁC PHẦN TRÊN, LÀM THEO PHẦN TRÊN", "IF THE TEMPLATE SAYS OTHERWISE, FOLLOW WHAT I WROTE ABOVE");

    if (k === "step") {
      add(_(`Giúp tôi một bước khi làm video: “${title}”. Yêu cầu của bước này nằm ở cuối tin nhắn. Tôi không biết code. ${plain}\n\n`, `Help me with one step of making a video: “${title}”. What the step asks for is at the end of this message. I do not write code. ${plain}\n\n`));
      content(); add("\n"); rule();
      li(_("Yêu cầu bên dưới là một bước trong một chuỗi việc. Nếu nó cần thứ tôi chưa có (bản chép lời, bảng minh hoạ, template, file checks.md), nói tôi biết cần làm gì trước, đừng tự bịa ra.", "The request below is one step in a chain. If it needs something I do not have yet (a transcript, boards, a template, a checks.md file), tell me what to do first. Do not make it up."));
      if (form.sq && /\[[^\]]+\]/.test(raw)) li(_("Chữ trong [ngoặc vuông] là chỗ trống, lấy từ nội dung ở trên; thiếu thì hỏi tôi.", "Words in [square brackets] are blanks, filled from my content above; ask me if something is missing."));
      li(_(`Chữ hiện trên hình bằng ${tongue}.`, `On-screen text is in ${tongue}.`)); translate();
      if (web) li(_("Đây là khung chat trên web: việc nào phải chạy trên máy tính thì nói rõ, đừng nói là đã làm.", "This is a web chat: if something has to run on a computer, say so. Do not claim it is done."));
      add("\n"); H("CÁCH GIAO", "HOW TO DELIVER");
      add(_("1. Nói ngắn gọn bạn sẽ làm gì, rồi mới làm. Cần cài thêm công cụ thì hỏi tôi một lần trước khi cài.\n2. Xong thì cho tôi biết file nằm ở đâu và bước tiếp theo là gì.\n", "1. Tell me briefly what you will do, then do it. If you need to install tools, ask me once first.\n2. When it is done, tell me where the files are and what comes next.\n"));
    } else if (video && !web) {
      add(k === "fx" ? _("Làm giúp tôi một đoạn video ngắn dùng chuyển động mô tả ở cuối tin nhắn này.\n\n", "Please make me a short video that uses the movement described at the end of this message.\n\n") : _("Làm giúp tôi một video theo mẫu ở cuối tin nhắn này.\n\n", "Please make me a video from the template at the end of this message.\n\n"));
      add(_("Tôi không biết code. Hãy tự lo phần kỹ thuật và nói với tôi bằng tiếng Việt, từ thường ngày. Làm trong thư mục đang mở. Kiểm tra máy trước. Nếu thiếu công cụ, gom vào một danh sách: tên, dùng để làm gì, nặng bao nhiêu, tôi phải tự bấm gì. Hỏi tôi một lần rồi mới cài.\n\n",
        "I do not write code. Please handle the technical side and talk to me in plain, everyday English. Work in the folder that is open. Check my computer first. If tools are missing, put them in one list: name, what it is for, how big it is, and what I have to click myself. Ask me once before you install anything.\n\n"));
      content(); add("\n"); H("VIDEO TÔI CẦN", "THE VIDEO I NEED"); frame();
      if (!form.noFirst && !alpha) li(_("Khung hình đầu tiên đã có tiêu đề hoặc hình chính, không để trống", "The very first frame already shows the title or the main picture, never an empty screen"));
      add("\n"); rule(); reshape(); blanks();
      if (form.sq) li(_("Chữ trong [ngoặc vuông] là chỗ trống, lấy từ nội dung ở trên. Chỗ nào tôi không nhắc tới thì chọn cách đơn giản, không tốn tiền, và nói cho tôi biết.", "Words in [square brackets] are blanks, filled from my content above. Where I say nothing, pick something simple and free, and tell me."));
      else if (k === "fx") li(_("Giữ kiểu chuyển động, nhịp và độ nảy của mẫu; thay hình và chữ mẫu bằng nội dung của tôi. Tự chọn công cụ miễn phí dựng được video bằng code.", "Keep the template's movement, rhythm and bounce; replace its sample shapes and text with my content. Pick any free tool that can build a video from code."));
      else li(mine);
      if (alpha) li(_("Nền trong suốt thật: bỏ nền, quầng sáng phủ khung và cảnh giả của mẫu, kể cả màu nền của trang và của khung hình. Chỉ còn chữ, hình và bóng đổ của chúng. Đầu và cuối video để trống hẳn để dễ ghép.", "A truly transparent background: remove the template's background, full-frame glow and stand-in scene, and the background colour of the page and the frame too. Only the text, the shapes and their shadows stay. The start and the end are fully empty, so it cuts in cleanly."));
      if (fps && item.format && +fps !== item.format.fps) li(_(`Mẫu chạy ${item.format.fps} khung hình/giây: giữ nguyên mốc giây, chỉ đổi số khung.`, `The template runs at ${item.format.fps} frames per second: keep the times in seconds, only the number of frames changes.`));
      fixes(); translate();
      if (item.format) {
        li(_(`Chỉ làm và kiểm tra bản ${tongue}. Bỏ qua phép kiểm nào so hai ngôn ngữ hay so hai bản font.`, `Make and check the ${tongue} version only. Skip any check that compares two languages or two font files.`));
        if (item.engine === "hyperframes") li(_("Nếu chưa có skill HyperFrames, dùng công cụ HyperFrames qua npx và đọc hướng dẫn đi kèm của nó.", "If you do not have the HyperFrames skill, use the HyperFrames tool through npx and read the guide that comes with it."));
        else if (item.engine === "remotion") li(_("Nếu chưa có skill Remotion, tạo dự án Remotion mới qua npx và đọc tài liệu trên remotion.dev.", "If you do not have the Remotion skill, create a new Remotion project through npx and read the documentation on remotion.dev."));
        else li(_("Mẫu này dùng Rust và fframes. Máy chưa có thì đưa vào danh sách cần cài ở trên.", "This template uses Rust and fframes. If my computer lacks them, put them in the list of things to install."));
      }
      if (/Be Vietnam Pro/.test(raw)) li(_("Font Be Vietnam Pro miễn phí, có trên Google Fonts. Tin nhắn này không kèm file font.", "The Be Vietnam Pro font is free on Google Fonts. No font file comes with this message.")); else fontLine();
      add("\n"); H("CÁCH GIAO", "HOW TO DELIVER");
      const dong = R.all.some((q) => /₫/.test(val(st, q))), outText = F(form.out);
      add(_("1. Tự kiểm tra, rồi gửi tôi 3 ảnh chụp: đầu, giữa, cuối video. Chờ tôi đồng ý.\n", "1. Check it yourself, then send me 3 screenshots: the start, the middle and the end. Wait for my OK.\n"));
      const how = { hyperframes: _(" Với HyperFrames: render --format mov.", " With HyperFrames: render --format mov."), remotion: _(" Với Remotion: --codec=prores --prores-profile=4444 --pixel-format=yuva444p10le --image-format=png.", " With Remotion: --codec=prores --prores-profile=4444 --pixel-format=yuva444p10le --image-format=png.") };
      if (alpha) add(_(`2. Xuất MOV ProRes 4444 có kênh alpha, ${ratioOf(form, set.ratio)[2]}${fps ? `, ${fps} khung hình/giây` : ""}.${how[item.engine] || how.hyperframes + how.remotion} Đặt thử file lên một nền màu để chắc là nền trong thật, không có viền đen quanh chữ. Công cụ không xuất được alpha thì nói cho tôi biết, đừng thay bằng nền xanh. Xem lại ${osl === "vi" ? "dấu tiếng Việt" : "chính tả"}, rồi cho tôi biết file nằm ở thư mục nào.`, `2. Export a ProRes 4444 MOV with an alpha channel, ${ratioOf(form, set.ratio)[2]}${fps ? `, ${fps} frames per second` : ""}.${how[item.engine] || how.hyperframes + how.remotion} Lay the file over a coloured background to make sure it is really transparent, with no dark edge around the text. If the tool cannot export alpha, tell me; do not swap in a green background. Check the ${osl === "vi" ? "Vietnamese accent marks" : "spelling"}, then tell me which folder it is in.`), "\n");
      else add("2. ", outText ? P(outText) : osl === "vi" ? _(`Xuất file MP4, xem lại dấu tiếng Việt${dong ? " và ký hiệu ₫" : ""}, rồi cho tôi biết file nằm ở thư mục nào.`, `Export an MP4, check the Vietnamese accent marks${dong ? " and the ₫ sign" : ""}, then tell me which folder it is in.`) : _("Xuất file MP4, xem lại chính tả, rồi cho tôi biết file nằm ở thư mục nào.", "Export an MP4, check the spelling, then tell me which folder it is in."), "\n");
      if (item.source === "mg-styles-15") add(_("3. Báo cáo và phần tự chấm điểm mà mẫu yêu cầu: tóm lại trong vài câu dễ hiểu.\n", "3. The report and self-scoring the template asks for: sum them up in a few plain sentences.\n"));
    } else if (video) {
      add(_(`Làm giúp tôi mẫu chuyển động ở cuối tin nhắn này. Tôi không biết code. ${plain}\n\nĐây là khung chat trên web, nên tôi không xin file video. Hãy viết thành một file HTML duy nhất.\n\n`, `Please make the animation described at the end of this message. I do not write code. ${plain}\n\nThis is a web chat, so I am not asking for a video file. Write it as one single HTML file.\n\n`));
      content(); add("\n"); H("THỨ TÔI CẦN", "WHAT I NEED");
      li({ v: _("Một file HTML duy nhất, đầy đủ", "One single, complete HTML file") }, _(". Mở bằng trình duyệt là hình tự chạy, có nút Xem lại", ". It plays by itself when I open it in a browser, and has a Replay button"));
      frame(); li(_("Cả khung hình tự co cho vừa cửa sổ, trên máy tính và điện thoại, không cắt chữ", "The whole frame scales to fit the window, on computers and phones, with no text cut off"));
      add("\n"); rule(); reshape(); blanks();
      li(_("Bỏ qua những phần nói về skill, npx, dự án, lệnh kiểm tra và xuất video. Dựng chuyển động bằng HTML, CSS và JavaScript ngay trong file, giữ bố cục và thời điểm của mẫu.", "Skip the parts about skills, npx, projects, check commands and exporting video. Build the movement with HTML, CSS and JavaScript inside the file, and keep the template's layout and timing."));
      if (form.sq) li(_("Chữ trong [ngoặc vuông] là chỗ trống, lấy từ nội dung ở trên. Chỗ nào tôi không nhắc tới thì chọn cách đơn giản và nói cho tôi biết.", "Words in [square brackets] are blanks, filled from my content above. Where I say nothing, pick something simple and tell me."));
      else li(k === "fx" ? _("Giữ kiểu chuyển động, nhịp và độ nảy của mẫu; thay hình và chữ mẫu bằng nội dung của tôi.", "Keep the template's movement, rhythm and bounce; replace its sample shapes and text with my content.") : mine);
      fixes(); translate();
      if (item.format) li(_(`Chỉ làm bản ${tongue}.`, `Make the ${tongue} version only.`));
      if (/Be Vietnam Pro/.test(raw)) li(_("Font Be Vietnam Pro lấy từ Google Fonts.", "Load the Be Vietnam Pro font from Google Fonts.")); else fontLine();
      add("\n"); H("CÁCH GIAO", "HOW TO DELIVER");
      add(_("1. Đưa tôi file HTML để tải về, chỉ tôi cách lưu và mở, và cho biết file có cần mạng không.\n2. Phần nào bạn chưa tự mở để xem được thì nói là chưa kiểm tra.\n", "1. Give me the HTML file to download, show me how to save and open it, and say whether it needs the internet.\n2. If you could not open it to look, say that it has not been checked.\n"));
    } else {
      const own = placeOf(st) !== "site", where = (set.where || "").trim(), lux = item.source === "lucian-uxui-prompt", css = item.source === "ai-css-animations";
      add(_(`Làm giúp tôi hiệu ứng web theo mẫu ở cuối tin nhắn này. Tôi không biết code${own ? ", chưa có trang web hay dự án nào" : ""}. ${plain}\n\n`, `Please make the web effect described at the end of this message. I do not write code${own ? " and have no website or project yet" : ""}. ${plain}\n\n`));
      content(); add("\n"); H("THỨ TÔI CẦN", "WHAT I NEED");
      if (own) li({ v: _("Một file HTML duy nhất, đầy đủ", "One single, complete HTML file") }, _(", mở được bằng trình duyệt trên máy tính và điện thoại. Đây không phải video", " that opens in a browser on a computer and on a phone. It is not a video"));
      else { li(_("Gắn vào ", "Add it to "), { v: _("trang web tôi đang có", "the website I already have") }, _(". Mã của trang nằm trong thư mục đang mở", ". Its code is in the open folder")); li(where ? _("Đặt ở: ", "Where: ") : _("Hỏi tôi đặt ở đâu trước khi sửa", "Ask me where to put it before you change anything"), ...(where ? [{ v: where }, _(". Không chắc thì hỏi tôi trước khi sửa", ". If you are not sure, ask me before you change anything")] : [])); li(_("Giữ lại một bản cũ của file trước khi sửa", "Keep a copy of the old file before you change it")); }
      li(_("Chữ hiển thị bằng ", "On-screen text in "), { v: tongue }, _(". Gom chữ, số và màu tôi có thể sửa vào một chỗ, có ghi chú", ". Put the text, numbers and colours I may want to change in one place, with a comment"));
      if (own) li(R.mode === "none" ? _("Ngoài các mục cần hỏi ở trên, chỗ nào thiếu thì tự chọn và nói cho tôi biết", "Apart from what you ask me above, choose for me where something is missing, and tell me") : _("Không cần hỏi lại: chỗ nào thiếu thì tự chọn và nói cho tôi biết", "No need to ask: where something is missing, choose for me and tell me"));
      add("\n"); rule();
      if (own && lux) li(_("Bỏ qua các bước nói về dự án có sẵn (kiểm tra dự án, vị trí chèn, thay thành phần cũ) và hai dòng [ ] để trống về vị trí chèn và thành phần cần thay.", "Skip the steps about an existing project (checking the project, where to insert it, replacing an old component) and the two empty [ ] lines about where to insert it and what it replaces."));
      if (!own && lux) li(_("Hai dòng để trống ở cuối mẫu: lấy từ mục “Thứ tôi cần” ở trên.", "The two empty lines at the end of the template are answered under “What I need” above."));
      if (css && R.mode === "none") li(_('Mẫu dặn "thiếu thì dùng mặc định, đừng hỏi": bỏ câu đó, hỏi tôi trước.', 'The template says to use its defaults and not ask: ignore that and ask me first.'));
      li(k === "fx" ? _("Giữ kiểu chuyển động, nhịp và độ nảy của mẫu; thay hình và chữ mẫu bằng nội dung của tôi.", "Keep the template's movement, rhythm and bounce; replace its sample shapes and text with my content.") : _("Thay chữ, tên và số liệu mẫu bằng nội dung của tôi. Không giữ tên hay con số nào của mẫu.", "Replace the sample text, names and figures with my content. Keep none of the template's names or numbers."));
      fixes(); translate();
      if (code) { li(own ? _("Giá trị màu (--ux-…) đã có ở đầu phần mã. Biến nào còn thiếu thì tự đặt.", "The colour values (--ux-…) are at the top of the code. Set any that are missing.") + (set.color ? _(" Đổi màu nhấn theo màu chính của tôi.", " Change the accent to my main colour.") : "") : _("Biến màu (--ux-…) thì lấy theo màu sẵn có của trang.", "Match the colour variables (--ux-…) to the colours my site already uses.")); li(_("Giữ dòng ghi công của tác giả trong mã.", "Keep the author's credit line in the code.")); }
      if (css) li(_("Trên điện thoại, cả khung hình phải nằm gọn trong màn hình, không cắt chữ. Nếu bạn không tự chụp hình để xem được thì bỏ qua phần tự kiểm tra của mẫu.", "On a phone the whole stage must fit the screen with no text cut off. If you cannot take screenshots yourself, skip the template's self-check."));
      if (own) fontLine(); else li(_("Dùng font sẵn có của trang.", "Use the font my site already uses."));
      add("\n"); H("CÁCH GIAO", "HOW TO DELIVER");
      add(own ? _("1. Chỉ tôi cách lưu và mở file, và cho biết file có cần mạng không.\n", "1. Show me how to save and open the file, and say whether it needs the internet.\n") : _("1. Nói tôi biết bạn đã sửa file nào và mở trang ở đâu để xem.\n", "1. Tell me which files you changed and where to open the page to see it.\n"));
      add(_("2. Nói rõ phần nào mới là hình thức, chưa hoạt động thật. Nếu bạn không tự mở để xem được thì nói là chưa kiểm tra.\n", "2. Say which parts only look real and do not work yet. If you could not open it to look, say that it has not been checked.\n"));
    }
    const sep = _("--- MẪU ---", "--- TEMPLATE ---"), head = out.map((x) => (typeof x === "string" ? x : x.h ?? x.v)).join("");
    return {
      text: `${head}\n${sep}\n\n${raw}`, head, raw, isVideo: video, alpha, empty: R.mode === "none", mode: R.mode,
      missing: R.miss.map((q) => P(q.label).replace(/[,:] .*$/, "")), skipped: R.skip.map((q) => P(q.label).replace(/[,:] .*$/, "")), examples: R.examples.map((q) => P(q.label).replace(/[,:] .*$/, "")), few: R.few.map((q) => [lab(q), linesOf(st, q), q.n[0]]), many: R.many.map((q) => [lab(q), linesOf(st, q), q.n[1], q.k]), odd: R.odd,
      html: out.map((x) => (typeof x === "string" ? esc(x) : x.h ? `<b>${esc(x.h)}</b>` : `<mark>${esc(x.v)}</mark>`)).join("").trimEnd(),
    };
  }

  /* ---------- where to paste ---------- */
  const MAX_CLAUDE = 14000;
  const A = {
    vi: [
      { id: "codex", name: "ChatGPT", sub: "App trên máy tính. Gói miễn phí dùng được, có giới hạn", tab: "Codex", folder: "Mở thư mục", steps: ["Mở app ChatGPT trên máy tính, chọn <b>Codex</b>.", "Mở một thư mục trống để trợ lý lưu file.", "Dán vào ô chat, đọc lại rồi bấm gửi."], note: "Gói miễn phí dùng được nhưng có giới hạn.", doc: "https://learn.chatgpt.com/docs/quickstart", link: (t) => "codex://new?prompt=" + encodeURIComponent(t) },
      { id: "claude", name: "Claude", sub: "App trên máy tính. Cần gói trả phí", tab: "Code", folder: "Open folder…", steps: ["Mở app Claude trên máy tính, chọn <b>Code</b>.", "Bấm <b>Open folder…</b>, chọn một thư mục trống để trợ lý lưu file.", "Dán vào ô chat, đọc lại rồi bấm gửi."], note: "Bạn không cần gõ lệnh.", doc: "https://code.claude.com/docs/en/desktop-quickstart", link: (t) => { const q = encodeURIComponent(t); return q.length <= MAX_CLAUDE ? "claude://code/new?q=" + q : ""; } },
      { id: "grok", name: "Grok Build (Cursor cũ)", sub: "App trên máy tính", tab: "Agent", folder: "Mở thư mục", swap: 1, steps: ["Mở app Grok Build (Cursor cũ), chọn một thư mục trống.", "Mở <b>Agent</b>: Cmd+I trên Mac, Ctrl+I trên Windows.", "Dán vào ô chat, đọc lại rồi bấm gửi."], note: "", doc: "https://docs.grok.com/build/agents-window/get-started/quickstart" },
      { id: "web", name: "Chat trên web", sub: "claude.ai, chatgpt.com. Không ra MP4", steps: ["Mở claude.ai hoặc chatgpt.com, dán vào ô chat rồi bấm gửi.", "Tải file HTML mà trợ lý làm ra về máy.", "Bấm đúp vào file để mở bằng trình duyệt."], note: "Trợ lý chỉ đưa ra một khối mã? Dán vào Notepad hoặc TextEdit (dạng văn bản thuần), lưu tên <b>mau.html</b> rồi bấm đúp.", doc: "" },
    ],
    en: [
      { id: "codex", name: "ChatGPT", sub: "An app on your computer. The free plan works, with limits", tab: "Codex", folder: "Open folder", steps: ["Open the ChatGPT app on your computer and choose <b>Codex</b>.", "Open an empty folder for the files.", "Paste into the chat box, read it through and send."], note: "It works on the free plan, with limits.", doc: "https://learn.chatgpt.com/docs/quickstart" },
      { id: "claude", name: "Claude", sub: "An app on your computer. Needs a paid plan", tab: "Code", folder: "Open folder…", steps: ["Open the Claude app on your computer and choose <b>Code</b>.", "Click <b>Open folder…</b> and pick an empty folder for the files.", "Paste into the chat box, read it through and send."], note: "You do not need to type any commands.", doc: "https://code.claude.com/docs/en/desktop-quickstart" },
      { id: "grok", name: "Grok Build (formerly Cursor)", sub: "An app on your computer", tab: "Agent", folder: "Open folder", swap: 1, steps: ["Open Grok Build (formerly Cursor) and pick an empty folder.", "Open <b>Agent</b>: Cmd+I on Mac, Ctrl+I on Windows.", "Paste into the chat box, read it through and send."], note: "", doc: "https://docs.grok.com/build/agents-window/get-started/quickstart" },
      { id: "web", name: "Web chat", sub: "claude.ai, chatgpt.com. No MP4", steps: ["Open claude.ai or chatgpt.com, paste into the chat box and send.", "Download the HTML file the assistant makes.", "Double-click the file to open it in your browser."], note: "Only got a block of code? Paste it into Notepad or TextEdit (plain text mode), save it as <b>template.html</b> and double-click it.", doc: "" },
    ],
  };
  A.en.forEach((a, i) => (a.link = A.vi[i].link));
  const assistants = (lang) => A[lang === "en" ? "en" : "vi"];
  const W = {
    vi: { cap: "Hình vẽ minh hoạ, app thật có thể khác một chút.", first: "Làm giúp tôi một video theo mẫu ở cuối tin nhắn này. Tôi không biết code…", dl: "Tải về: mau.html", open: "Bấm đúp để mở" },
    en: { cap: "A drawing. The real app may look a little different.", first: "Please make me a video from the template at the end of this message. I do not write code…", dl: "Download: template.html", open: "Double-click to open" },
  };
  function winHTML(a, lang, first) {
    const L = W[lang], pin = (n) => `<span class="k-pin">${n}</span>`, comp = (n) => `<div class="k-comp hot">${pin(n)}<p>${esc(first || L.first)}</p><span class="k-send">${ic("right")}</span></div>`, dots = "<i></i><i></i><i></i>";
    const body = a.id === "web" ? `<div class="k-win-t">${dots}<em>claude.ai</em></div><div class="k-win-m">${comp(1)}<span class="k-fold hot">${pin(2)}${L.dl}</span><span class="k-fold hot">${pin(3)}${L.open}</span></div>`
      : `<div class="k-win-t">${dots}<em class="hot">${pin(a.swap ? 2 : 1)}${a.tab}</em></div><div class="k-win-m"><span class="k-fold hot">${pin(a.swap ? 1 : 2)}${a.folder}</span>${comp(3)}</div>`;
    return `<figure class="k-win"><div class="k-win-w" aria-hidden="true">${body}</div><figcaption>${L.cap}</figcaption></figure>`;
  }
  /** Three steps and a small drawn window. first: the opening words of the message, shown in the drawing. */
  function pasteHTML(id, lang, first, open) {
    const l = lang === "en" ? "en" : "vi", a = assistants(l).find((x) => x.id === id); if (!a) return "";
    const to = !open ? "" : open === "site" ? { vi: "thư mục chứa mã trang web của bạn", en: "the folder with your website's code" }[l] : open === "repo" ? { vi: "thư mục mã của sản phẩm", en: "your product's code folder" }[l] : { vi: `thư mục đang chứa ${esc(open)}`, en: `the folder that holds ${esc(open)}` }[l];
    const steps = a.steps.map((s) => (to ? s.replace(l === "vi" ? /(một )?thư mục trống( để trợ lý lưu file)?/ : /an empty folder( for the files)?/, to) : s));
    return `<div class="k-paste3"><ol class="k-ol">${steps.map((s) => `<li>${s}</li>`).join("")}</ol>${winHTML(a, l, first)}</div>`;
  }

  /* ---------- facts ---------- */
  function facts(st) {
    const vi = st.lang !== "en", _ = (a, b) => (vi ? a : b), P = (x) => (x ? x[vi ? 0 : 1] : ""), { item, form, set, kind: k } = st, video = isVideoState(st), web = st.ai === "web";
    const R = read(st), c = { _, set, web, video, v: (key) => { const q = R.all.find((x) => x.k === key); return q ? val(st, q) : ""; } }; c.s = c.v; c.ex = () => false; c.real = (x) => !!c.v(x);
    const d = item.format?.duration_s ?? (k === "video" ? item.preview?.film_s ?? item.preview?.duration_s : null), len = form.len?.(c), shape = P(shapeOf(form, set.ratio));
    const mac = _("Máy tính Windows hoặc Mac có app ChatGPT hoặc Claude. Điện thoại chỉ để chọn mẫu và điền.", "A Windows or Mac computer with the ChatGPT or Claude app. A phone is only for choosing and filling in.");
    const html = _("Một trợ lý AI, chat trên web cũng được.", "An AI assistant; a web chat works too.");
    let get, need;
    if (k === "step") { get = _("Một bước trong quy trình làm video, chưa phải video hoàn chỉnh.", "One step of making a video, not a finished video."); need = mac; }
    else if (video && web) { get = _("Một file web, mở bằng trình duyệt. Chat trên web thường không làm ra file video.", "A web file that opens in a browser. Web chats usually cannot make a video file."); need = html; }
    else if (k === "video") { const r = form.result?.(c); get = r ? P(r) : alphaOf(st, c) ? _("Một file MOV ProRes 4444 nền trong suốt, để đặt lên video của bạn trong Premiere, After Effects, Final Cut.", "A ProRes 4444 MOV with a transparent background, to lay over your own video in Premiere, After Effects or Final Cut.") : ""; /* length, format and frame already show on this page */ need = mac; }
    else if (video) { get = alphaOf(st, c) ? _("Một file MOV ProRes 4444 nền trong suốt có chuyển động này, để đặt lên video của bạn.", "A ProRes 4444 MOV of this movement on a transparent background, to lay over your own video.") : _(`Một đoạn video MP4 ngắn có chuyển động này, khung ${shape}.`, `A short MP4 clip with this movement, ${shape}.`); need = mac; }
    else if (placeOf(st) === "site") { get = _("Hiệu ứng nằm trong trang web của bạn. Không phải video.", "The effect on your own website. Not a video."); need = _("Máy tính có thư mục mã của trang web, và một trợ lý AI chạy được lệnh.", "A computer with your website's code folder, and an AI assistant that can run commands."); }
    else { get = ""; need = html + (/three\.js|three@|import map|cdn\./i.test(st.prompt.orig || "") ? _(" Cần có mạng khi mở file.", " You need the internet when you open the file.") : ""); }
    if (item.engine === "fframes" && !web) need = _("Máy tính cài được Rust và FFmpeg, và một trợ lý AI chạy được lệnh. Bản này hợp với lập trình viên hơn.", "A computer that can install Rust and FFmpeg, and an AI assistant that can run commands. This version suits developers better.");
    if (form.needs && !(web && (k === "video" || video) && /Node|FFmpeg|Blender|C\+\+|card đồ hoạ|compiler/.test(form.needs.join()))) need += " " + P(form.needs);
    const L = item.license || st.prompt.license, credit = _("Được, giữ dòng ghi công nếu dùng lại prompt hoặc mã.", "Yes. Keep the credit line if you reuse the prompt or code.");
    let biz = L === "CC0-1.0" ? _("Được, không cần ghi công.", "Yes, no credit needed.") : /^CC-BY/.test(L) ? _("Được, có ghi công.", "Yes, with credit.") : credit;
    if (item.engine === "remotion" || (!item.format && item.engines?.[0] === "remotion")) biz += _(` Công ty từ 4 người trở lên có thể cần <a href="${REMOTION_LIC}" target="_blank" rel="noopener">giấy phép Remotion</a>.`, ` Companies of 4 or more people may need a <a href="${REMOTION_LIC}" target="_blank" rel="noopener">Remotion licence</a>.`);
    if (form.other) need += ` ${P(form.other)} <a href="${esc(MC.withLang(form.other[4]))}">${form.other[vi ? 2 : 3]}</a>.`;
    const cost = web ? _("Trang này miễn phí. Chat trên web có gói miễn phí, có giới hạn.", "This site is free. Web chats have free plans, with limits.") : _("Trang này miễn phí. ChatGPT có gói miễn phí, có giới hạn; Claude cần gói trả phí.", "This site is free. ChatGPT has a free plan, with limits; Claude needs a paid one.");
    return { get, need, cost, biz, note: P(form.note) };
  }

  window.MC_KIT = { compose, assistants, pasteHTML, facts, rawBody, kindOf, aspectOf, ic };

  /* ================= item pages ================= */
  const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
  /** A saved draft, with anything malformed or out of date left out. */
  function clean(d, form) {
    const obj = (x) => (x && typeof x === "object" && !Array.isArray(x) ? x : {}), v = obj(obj(d).vals), s = obj(obj(d).set), e = obj(obj(d).exs), vals = {}, exs = {}, set = {};
    for (const q of form.fields) { const x = v[q.k]; if (typeof x === "string" && (!q.sel || q.sel.some((y) => y[0] === x))) { vals[q.k] = x; if (e[q.k] === 1) exs[q.k] = 1; } }
    const one = { lang: ["vi", "en"], out: ["alpha"], fps: ["24", "25", "30", "50", "60"], ratio: [...(form.native ? ["tpl"] : []), ...Object.keys(RATIO)], place: ["own", "site"], use: ["video", "file", "site"] };
    for (const k of Object.keys(one)) if (one[k].includes(s[k])) set[k] = s[k];
    if (/^#[0-9a-f]{6}$/i.test(s.color)) set.color = s.color;
    if (typeof s.where === "string") set.where = s.where;
    return { vals, exs, set };
  }
  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch {}
    const back = document.activeElement, ta = document.createElement("textarea"); ta.value = text; ta.style.cssText = "position:fixed;top:0;left:0;opacity:0"; document.body.append(ta); ta.select();
    let ok = false; try { ok = document.execCommand("copy"); } catch {} ta.remove(); back?.focus?.({ preventScroll: true }); return ok;
  }
  const U = {
    vi: {
      fill: "Điền nội dung của bạn", ex: "Điền ví dụ", clear: "Xoá hết", opt: "không bắt buộc", eg: "Ví dụ: ", choose: "Chọn một mục", colour: "Màu chính", asT: "Như mẫu", colourX: "Dùng lại màu của mẫu", cut: "Đem vào Premiere, After Effects?", out: "File xuất ra", outs: ["MP4", "MOV nền trong suốt"], fps: "Khung hình/giây", afterA: "File MOV này đặt thẳng lên track phía trên trong Premiere, After Effects, DaVinci Resolve. File nặng, chỉ để dựng, không để đăng.", lang: "Chữ hiện ra", langs: { vi: "Tiếng Việt", en: "Tiếng Anh" }, ratio: "Khung hình", place: "Đặt ở đâu", places: { own: "File riêng", site: "Web của tôi" }, use: "Dùng làm gì", uses: { video: "Đoạn video", file: "File web riêng", site: "Web của tôi" }, where: "Đặt vào chỗ nào trên trang", whereEx: "đầu trang chủ, dưới tiêu đề",
      get: "Bạn nhận được", need: "Cần có", cost: "Chi phí", biz: "Dùng cho kinh doanh", note: "Lưu ý", go: "Chép lời nhắn", expert: "Biết code?", raw: "Chép prompt gốc", rawCode: "Chép prompt gốc (kèm mã)", inst: "Chép lệnh cài", zip: "Tải .zip", code: "Xem mã",
      zhVi: "Bản gốc tiếng Anh đòi chữ tiếng Trung trên hình; lời nhắn ở trên đã đổi yêu cầu đó.", zhEn: "", sNone: "Để trống cũng được, trợ lý sẽ hỏi bạn.", sTrial: (x) => `Còn là ví dụ: ${x}. Lời nhắn sẽ ghi rõ đây là bản làm thử.`, sMiss: (x, v) => (v ? `Còn trống: ${x}. Trợ lý sẽ hỏi bạn trước khi làm.` : `Còn trống: ${x}. Chỗ đó sẽ là chữ tạm để bạn thay sau.`), sMany: (x, n, m) => `${x}: bạn đưa ${n} dòng. Quá ${m} dòng vẫn làm được, nhưng chữ sẽ nhỏ và chật.`, sOdd: (o) => (o.none.length ? `Dòng “${o.none[0]}” chưa có số. Viết theo dạng “Tháng 1: 120”.` : `Dòng “${o.neg[0]}” có số âm. Mẫu này chưa vẽ được số âm.`), sFull: "Đủ rồi. Nội dung chỉ lưu trong trình duyệt của bạn.",
      webMode: "Lời nhắn đang viết cho chat trên web: xin một file HTML, không xin video.", webOff: "Đổi sang bản xin MP4",
      done: "Đã chép lời nhắn", doneRaw: "Đã chép prompt gốc", noOwn: "Chưa có nội dung của bạn", asks: "Trợ lý sẽ hỏi bạn nội dung", trial: "Bản làm thử, còn nội dung ví dụ", edit: "Sửa", fillIn: "Điền nội dung",
      phoneP: (v) => `Việc làm ${v ? "video" : "hiệu ứng"} dễ nhất là trên máy tính. Gửi lời nhắn này cho chính bạn, rồi mở trên máy tính.`, sendMsg: "Gửi lời nhắn sang máy tính", sendRaw: "Gửi prompt sang máy tính", sendLink: "Chỉ gửi link trang này", sentMsg: "Đã chép lời nhắn. Dán vào tin nhắn hoặc email gửi cho chính bạn.", sentLink: "Đã chép link. Nội dung bạn đã điền không đi theo link.", linkNote: "Lời nhắn dài, nên gửi qua email hoặc ghi chú để không bị cắt. Link chỉ mở lại mẫu, không kèm nội dung bạn đã điền.",
      whereQ: "Bạn dán vào đâu?", whereQPh: "Bạn sẽ dán vào đâu?", openIn: (n) => `Mở trong ${n}`, openSub: "Lời nhắn được điền sẵn vào ô chat. Bạn đọc lại rồi tự bấm gửi.", byHand: "Không thấy gì mở ra? Dán tay:", how: "Cách dán", long: (n) => `Lời nhắn này dài nên không điền sẵn vào ${n} được. Bạn dán tay nhé.`, noApp: "Chưa có app?", install: (n) => `Cách cài ${n}`, inEn: "(tiếng Anh)", openWeb: (n) => `Mở ${n}`,
      after: "Sau khi gửi.", afterP: "Lần đầu, trợ lý có thể xin phép tạo file hoặc cài công cụ. Đọc rồi bấm đồng ý nếu bạn thấy ổn. Kết quả mỗi lần có thể khác; chưa ưng thì nhắn tiếp, ví dụ “chữ to hơn”.", afterMp4: "Có file MP4 rồi thì đưa vào CapCut hay PowerPoint như video thường.", afterWebP: "Kết quả mỗi lần có thể khác. Chưa ưng thì nhắn tiếp như nói chuyện, ví dụ “chữ to hơn”, “chậm lại một chút”.", noneYet: "Chưa có app nào? Bắt đầu với ChatGPT trên máy tính: gói miễn phí dùng được, có giới hạn.", wantMp4: "Muốn có file MP4 thì chọn ChatGPT hoặc Claude trên máy tính.", siteWeb: "Chat trên web không mở được thư mục trang web của bạn. Hãy chọn một app trên máy tính.",
      again: "Chép lại", againFull: "Chép lời nhắn đầy đủ", copied: "Đã chép", guide: "Xem hướng dẫn 3 bước", nowWeb: "Đã chép lại bản cho chat trên web: xin một file HTML, không xin MP4.", nowApp: "Đã chép lại bản xin file MP4.", nowOther: "Đã chép lại lời nhắn cho lựa chọn này.", calling: (n, ok) => `Đang gọi app ${n}.${ok ? " Lời nhắn cũng đã được chép." : " Trình duyệt chặn chép, nên nếu app không mở thì bấm Chép lại."}`, noCopy: "Trình duyệt chặn chép. Phần dưới đây đã bôi đen sẵn: bạn tự chép giúp.", manualNext: "Tôi chép rồi, dán vào đâu?", notAgain: "Lời nhắn đã đổi, chưa chép được", sFew: (x, n, m) => `${x}: mới có ${n}, mẫu dựng cho ${m}. Trợ lý sẽ chỉ dùng đúng phần bạn viết.`, help: "Nhờ người làm giúp", helpP: "Gửi mẫu này cùng nội dung bạn đã điền cho người rành máy tính.", sentHelp: "Đã chép lời nhờ. Dán vào Zalo, Messenger hoặc email để gửi.", helpTop: (v, u, f) => `Nhờ bạn làm giúp mình ${v ? "video" : "hiệu ứng"} này nhé.\nXem mẫu: ${u}\n\nLàm trên máy tính, không cần biết code:\n1. Mở app ChatGPT rồi chọn Codex, hoặc app Claude rồi chọn Code. Mở một thư mục trống.\n2. Chép phần dưới vạch, dán vào ô chat rồi bấm gửi.\n3. Xong thì gửi lại mình file ${v ? "MP4" : "HTML"}.${f ? `\nMình gửi kèm file: ${f}.` : ""}`,
      toMp4: (u) => `Đã có file HTML mà cần video? <a class="k-lk" href="${u}">Quay thành video ngay trong trình duyệt</a>.`, shareTop: (u) => `Mở tin này trên máy tính, chép phần dưới vạch rồi dán vào trợ lý AI. Cách dán: ${u}`, fileToo: (x) => `Nhớ gửi kèm file ${x}.`,
      rawDone: "Đã chép prompt gốc. Bản này chưa có nội dung của bạn.", rawWhere: "Dán vào đâu?", instDone: "Đã chép lệnh cài. Chạy trong Terminal, ở thư mục dự án của bạn.",
      msg: "Lời nhắn của bạn", live: "Đổi theo khi bạn gõ", just: "Bản bạn vừa chép", justRaw: "Bạn vừa chép prompt gốc, không phải lời nhắn này", orig: "Prompt gốc đi kèm", all: "Xem cả lời nhắn", less: "Thu gọn lời nhắn", chars: (n) => `${n.toLocaleString("vi-VN")} ký tự`, tabs: { vi: "Tiếng Việt", code: "Mã đi kèm" }, tabL: "Bản của prompt", copyTab: "Chép", expand: "Mở rộng", collapse: "Thu gọn", onlyEn: "Prompt này viết bằng tiếng Anh, bạn cứ dán nguyên. Lời nhắn đã dặn trợ lý nói với bạn bằng tiếng Việt.", tr: "Bản dịch tiếng Việt do Motion Cookbook thực hiện, cùng giấy phép với bản gốc. Khi có chỗ khác nhau, bản gốc là chuẩn.", codeNote: "Mã của tác giả, giữ nguyên dòng ghi công ở đầu tệp.", withCode: "Khi chép, mã đi kèm được thêm vào cuối prompt.", ccby: "Giấy phép CC BY 4.0: khi chép, dòng ghi công được thêm vào cuối.", has: "Chữ đang có trong mẫu: ", side: "Lấy mẫu này", vid: "Video mẫu: ", loadErr: "Chưa tải được prompt. Tải lại trang để thử lần nữa.",
    },
    en: {
      fill: "Add your content", ex: "Use an example", clear: "Clear all", opt: "optional", eg: "For example: ", choose: "Choose one", colour: "Main colour", asT: "As shown", colourX: "Use the template's colour again", cut: "Taking it into Premiere or After Effects?", out: "File", outs: ["MP4", "Transparent MOV"], fps: "Frames per second", afterA: "Drop this MOV on a track above your footage in Premiere, After Effects or DaVinci Resolve. It is a large file for editing, not for posting.", lang: "On-screen text", langs: { en: "English", vi: "Vietnamese" }, ratio: "Frame", place: "Where it goes", places: { own: "A file", site: "My website" }, use: "Use it as", uses: { video: "A video clip", file: "Its own web file", site: "Part of my site" }, where: "Where on the page", whereEx: "top of the home page, under the headline",
      get: "You get", need: "You need", cost: "Cost", biz: "Business use", note: "Note", go: "Copy the message", expert: "Write code?", raw: "Copy the original prompt", rawCode: "Copy the original prompt (with code)", inst: "Copy install command", zip: "Download .zip", code: "See the code",
      zhVi: "", zhEn: "The original asks for Chinese text on screen. The message above changes that to your language.", sNone: "You can leave it empty: the assistant will ask you.", sTrial: (x) => `Still an example: ${x}. The message will say that this is a trial.`, sMiss: (x, v) => (v ? `Still empty: ${x}. The assistant will ask you before it starts.` : `Still empty: ${x}. You will get placeholder text there to replace later.`), sMany: (x, n, m) => `${x}: you gave ${n} lines. More than ${m} still works, but the text will be small and tight.`, sOdd: (o) => (o.none.length ? `“${o.none[0]}” has no number. Write it like “January: 120”.` : `“${o.neg[0]}” is negative. This template cannot draw negative figures.`), sFull: "All set. What you type stays in your browser.",
      webMode: "This message is written for a web chat: it asks for one HTML file, not a video.", webOff: "Switch to the MP4 version",
      done: "Message copied", doneRaw: "Original prompt copied", noOwn: "Without your content", asks: "The assistant will ask for your content", trial: "A trial, still with example content", edit: "Edit", fillIn: "Add my content",
      phoneP: (v) => `Making the ${v ? "video" : "effect"} is easiest on a computer. Send this message to yourself, then open it there.`, sendMsg: "Send the message to my computer", sendRaw: "Send the prompt to my computer", sendLink: "Send only the link to this page", sentMsg: "Message copied. Paste it into a chat or email to yourself.", sentLink: "Link copied. What you filled in does not travel with the link.", linkNote: "The message is long, so email or notes work best. The link only reopens this template, without what you filled in.",
      whereQ: "Where will you paste it?", whereQPh: "Where will you paste it?", openIn: (n) => `Open in ${n}`, openSub: "The message is filled into the chat box. Read it through, then press send yourself.", byHand: "Nothing opened? Paste it yourself:", how: "How to paste", long: (n) => `This message is too long to fill into ${n} for you. Please paste it yourself.`, noApp: "No app yet?", install: (n) => `How to install ${n}`, inEn: "", openWeb: (n) => `Open ${n}`,
      after: "After you send it.", afterP: "The first time, the assistant may ask before it creates files or installs tools. Read it, then approve if you are happy. Results vary; if you are not happy, just reply, for example “bigger text”.", afterMp4: "Once you have the MP4, use it in CapCut or PowerPoint like any other video.", afterWebP: "Results vary. If you are not happy, just reply as you would to a person: “bigger text”, “a little slower”.", noneYet: "No app yet? Start with ChatGPT on your computer: the free plan works, with limits.", wantMp4: "If you want an MP4 file, choose ChatGPT or Claude on your computer.", siteWeb: "A web chat cannot open your website's folder. Please choose an app on your computer.",
      again: "Copy again", againFull: "Copy the full message", copied: "Copied", guide: "See the 3-step guide", nowWeb: "Copied again for a web chat: it now asks for one HTML file, not an MP4.", nowApp: "Copied again, now asking for an MP4 file.", nowOther: "Copied again for this choice.", calling: (n, ok) => `Calling the ${n} app.${ok ? " The message is also on your clipboard." : " Your browser blocked copying, so if the app does not open, press Copy again."}`, noCopy: "Your browser blocked copying. The text below is already selected: please copy it by hand.", manualNext: "I copied it. Where do I paste it?", notAgain: "The message changed and is not copied yet", sFew: (x, n, m) => `${x}: ${n} so far, the template is built for ${m}. The assistant will use only what you wrote.`, help: "Ask someone to make it", helpP: "Send this template and what you filled in to someone good with computers.", sentHelp: "Request copied. Paste it into a chat or an email.", helpTop: (v, u, f) => `Could you make this ${v ? "video" : "effect"} for me?\nThe template: ${u}\n\nOn a computer, no coding needed:\n1. Open the ChatGPT app and choose Codex, or the Claude app and choose Code. Open an empty folder.\n2. Copy everything below the line, paste it into the chat box and send.\n3. When it is done, send me the ${v ? "MP4" : "HTML"} file.${f ? `\nI am also sending: ${f}.` : ""}`,
      toMp4: (u) => `Have the HTML file and need a video? <a class="k-lk" href="${u}">Record it right in your browser</a>.`, shareTop: (u) => `Open this on your computer, copy everything below the line and paste it into your AI assistant. How to paste: ${u}`, fileToo: (x) => `Remember to send the file ${x} too.`,
      rawDone: "Original prompt copied. It does not have your content in it.", rawWhere: "Where do I paste it?", instDone: "Install command copied. Run it in a terminal, in your project folder.",
      msg: "Your message", live: "Updates as you type", just: "The version you just copied", justRaw: "You just copied the original prompt, not this message", orig: "The original prompt it comes with", all: "Show the whole message", less: "Show less", chars: (n) => `${n.toLocaleString("en-US")} characters`, tabs: { vi: "Tiếng Việt", code: "Code that comes with it" }, tabL: "Prompt version", copyTab: "Copy", expand: "Expand", collapse: "Collapse", onlyEn: "", tr: "Vietnamese translation by Motion Cookbook, under the same licence as the original. Where they differ, the original wins.", codeNote: "The author's code. Keep the credit line at the top of the file.", withCode: "When you copy, the code is added at the end of the prompt.", ccby: "CC BY 4.0: the attribution line is added at the end when you copy.", has: "Text in the template now: ", side: "Use this template", vid: "Sample video: ", loadErr: "Couldn't load the prompt. Reload the page to try again.",
    },
  };

  /** opts: item, prompt {vi, orig, code, lang, license, attribution}, side, msg, bar, vid, install, zip, guide, codeLink, plang, origLabel */
  function mount(o) {
    const lang = MC.lang === "en" ? "en" : "vi", T = U[lang], i = lang === "vi" ? 0 : 1, P = (x) => x[i], $ = (s, r = document) => r.querySelector(s);
    const phone = matchMedia("(max-width:760px)"), still = matchMedia("(prefers-reduced-motion: reduce)"), form = MC_FORMS.get(o.item), kind = kindOf(o.item), key = "mc-draft:" + form.key, saved = clean(store.get(key, {}), form);
    const st = { item: o.item, lang, kind, form, prompt: o.prompt, plang: o.plang || (lang === "vi" && o.prompt.vi ? "vi" : "orig"), ai: store.get("mc-ai", null), vals: saved.vals, exs: saved.exs, set: { lang: "", ratio: form.native ? "tpl" : aspectOf(o.item), place: "own", use: "video", color: "", where: "", out: "", fps: "", ...saved.set } };
    if (!assistants(lang).some((a) => a.id === st.ai)) st.ai = null;
    let step = "fill", copied = false, rawMode = false, view = st.plang, samples = [];
    const save = () => store.set(key, { vals: st.vals, exs: st.exs, set: st.set });
    const cl = (a) => `<span class="lbl"><span class="idle">${a}</span><span class="done" aria-hidden="true">${T.copied}</span></span>`;
    const anyText = () => form.fields.some((q) => !q.sel && st.vals[q.k]) || form.fields.some((q) => q.pick && st.vals[q.k]);
    const exL = () => (anyText() ? ic("x") + T.clear : ic("spark") + T.ex);
    const cur = () => (rawMode ? rawBody(st.prompt, st.plang) : compose(st).text);

    /* text that is in the template now, so the visitor sees what will be replaced */
    if (form.samples) {
      const seen = new Set();
      if (o.prompt.code) { const d = new DOMParser().parseFromString(o.prompt.code, "text/html"); d.querySelectorAll("script,style,svg,.u-sr").forEach((x) => x.remove()); const w = d.createTreeWalker(d.body, 4); while (w.nextNode()) { const s = w.currentNode.data.replace(/\s+/g, " ").trim(); if (/\p{L}{2}/u.test(s) && s.length < 60) seen.add(s); } }
      else { const t = o.prompt.orig.match(/<inputs>([\s\S]*?)<\/inputs>/)?.[1] || ""; for (const [, a] of t.matchAll(/["“]([^"“”\n]{2,60})["”]/g)) if (/\p{L}{2}/u.test(a) && !/^#/.test(a)) seen.add(a.trim()); }
      samples = [...seen].slice(0, 5);
    }

    const ctl = (id, label, name, opts, v) => `<div class="k-f k-set"><label for="${id}">${label}</label><select class="k-in" id="${id}" data-set="${name}">${opts.map(([a, b]) => `<option value="${a}"${a === v ? " selected" : ""}>${b}</option>`).join("")}</select></div>`;
    function fieldHTML(q) {
      const id = "f-" + q.k, v = st.vals[q.k] || "", hints = [q.hint && P(q.hint)].filter(Boolean), sam = q.k === "words" && samples.length ? `<small id="${id}-s">${T.has}<span lang="en">${samples.map((s) => `“${esc(s)}”`).join(", ")}</span></small>` : "";
      const d = [hints.length && id + "-h", sam && id + "-s"].filter(Boolean).join(" "), a = `class="k-in" id="${id}" data-f="${q.k}"${d ? ` aria-describedby="${d}"` : ""}`;
      const c = q.sel ? `<select ${a}>${q.pick ? `<option value="">${T.choose}</option>` : ""}${q.sel.map((x) => `<option value="${x[0]}"${x[0] === val(st, q) ? " selected" : ""}>${x[i + 1]}</option>`).join("")}</select>`
        : q.area ? `<textarea ${a} rows="${q.area}" placeholder="${esc(T.eg + P(q.ex))}">${esc(v)}</textarea>` : `<input ${a} autocomplete="off" placeholder="${esc(T.eg + P(q.ex))}" value="${esc(v)}">`;
      return `<div class="k-f${q.half ? " half" : ""}"><label for="${id}">${P(q.label)}${q.opt ? ` <i>(${T.opt})</i>` : ""}</label>${c}${hints.length ? `<small id="${id}-h">${hints.join(" ")}</small>` : ""}${sam}${q.n || q.num ? `<small class="k-odd" data-w="${q.k}" role="status" hidden></small>` : ""}</div>`;
    }
    function fillSide() {
      const S = st.set, sets = [];
      if (kind === "video" || (kind === "fx" && S.use === "video")) sets.push(ctl("set-ratio", T.ratio, "ratio", [...(form.native ? [["tpl", form.native[i]]] : []), ...Object.entries(RATIO).map(([a, b]) => [a, b[i]])], S.ratio));
      if (kind === "web") sets.push(ctl("set-place", T.place, "place", Object.entries(T.places), S.place));
      if (kind === "fx") sets.unshift(ctl("set-use", T.use, "use", Object.entries(T.uses), S.use));
      sets.push(ctl("set-lang", form.langLabel ? P(form.langLabel) : T.lang, "lang", Object.entries(T.langs), onLang(st)));
      if (!form.noColor && kind !== "step") sets.push(`<div class="k-f k-set"><label for="set-color">${T.colour}</label><div class="k-color k-in"><input type="color" id="set-color" value="${S.color || "#c2410c"}"><i class="${S.color ? "" : "none"}"${S.color ? ` style="background:${S.color}"` : ""}></i><span>${S.color ? S.color.toUpperCase() : T.asT}</span><button type="button" data-color-x aria-label="${T.colourX}"${S.color ? "" : " hidden"}>${ic("x")}</button></div></div>`);
      const cut = st.ai !== "web" && isVideoState(st), canA = !form.alpha && window.MC_ALPHA(o.item);
      const edit = !cut ? "" : `<details class="k-cut"${S.fps || (canA && S.out) ? " open" : ""}><summary>${ic("chevr")}${T.cut}</summary><div class="k-sets n${canA ? 2 : 1}">${canA ? ctl("set-out", T.out, "out", [["", T.outs[0]], ["alpha", T.outs[1]]], S.out) : ""}${ctl("set-fps", T.fps, "fps", [["", T.asT], ...["24", "25", "30", "50", "60"].map((x) => [x, x])], S.fps)}</div></details>`;
      const zh = o.item.source === "mg-styles-15" ? T[lang === "vi" ? "zhVi" : "zhEn"] : "";
      return `<div class="k-panel"><div class="k-ph"><h2 id="side-h" tabindex="-1">${T.fill}</h2><button type="button" class="k-lk" data-ex>${exL()}</button></div>
        <form class="k-form" id="k-form" autocomplete="off">${fieldsOf(st).map(fieldHTML).join("")}<div class="k-sets n${sets.length}">${sets.join("")}</div>
        ${(kind === "web" || kind === "fx") && placeOf(st) === "site" ? `<div class="k-f"><label for="set-where">${T.where}</label><input class="k-in" id="set-where" data-set="where" autocomplete="off" placeholder="${esc(T.eg + T.whereEx)}" value="${esc(S.where)}"></div>` : ""}${edit}</form>
        <dl class="k-facts" id="k-facts"></dl>
        <div class="k-foot"><button class="btn primary k-go" type="button" data-go aria-keyshortcuts="Meta+Enter Control+Enter">${ic("copy")}<span>${T.go}</span></button><p class="k-state" id="k-state" role="status"></p>${helpHTML()}</div>
        <div class="k-exp"><span>${T.expert}</span><button type="button" class="k-lk" data-raw>${ic("copy")}${o.prompt.code ? T.rawCode : T.raw}</button>${o.install ? `<button type="button" class="k-lk" data-inst>${ic("term")}${T.inst}</button>` : ""}${o.zip ? `<a class="k-lk" href="${esc(o.zip)}" download>${ic("down")}${T.zip}</a>` : ""}${o.codeLink ? `<a class="k-lk" href="${esc(o.codeLink)}">${ic("code")}${T.code}</a>` : ""}${zh ? `<p>${zh}</p>` : ""}<p id="k-raw-s" role="status"></p></div></div>`;
    }
    const factsHTML = () => { const F = facts(st); return [...(F.get ? [[T.get, F.get]] : []), [T.need, F.need], [T.cost, F.cost], [T.biz, F.biz], ...(F.note ? [[T.note, F.note]] : [])].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join(""); };
    /* for a visitor with nobody but a phone, or who would rather hand it over */
    const helpHTML = () => (rawMode || kind === "step" ? "" : `<div class="k-help"><button type="button" class="btn k-go" data-share="help">${ic("users")}<span>${T.help}</span></button><p class="k-state" data-help role="status">${T.helpP}</p></div>`);
    function pasteSide() {
      const m = compose(st), a = assistants(lang).find((x) => x.id === st.ai), ph = phone.matches, web = st.ai === "web", text = cur(), url = a?.link ? a.link(text) : "", video = m.isVideo, files = rawMode ? [] : fieldsOf(st).filter((q) => q.file && val(st, q)).map((q) => val(st, q));
      const mine = rawMode ? T.noOwn : m.mode === "none" ? T.asks : m.mode === "trial" ? T.trial : fieldsOf(st).filter((q) => !q.sel && st.vals[q.k]).map((q) => st.vals[q.k].trim().split("\n")[0]).slice(0, 3).join(" · ");
      let act = "";
      if (web) act = `<div class="k-two">${["claude.ai", "chatgpt.com"].map((n) => `<a class="btn k-go" href="https://${n}/${n[0] === "c" && n.includes("claude") ? "new" : ""}" target="_blank" rel="noopener">${window.MC_LOGO(n.includes("chat") ? "openai" : n)}${T.openWeb(n)}${ic("ext")}</a>`).join("")}</div>`;
      else if (!ph && url) act = `<button class="btn primary k-go" type="button" data-launch>${window.MC_LOGO(a.name)}${T.openIn(a.name)}${ic("ext")}</button><p class="k-state">${T.openSub}</p>`;
      const warn = web && !rawMode ? [form.webNote && P(form.webNote), !video && kind !== "step" && placeOf(st) === "site" && T.siteWeb, video && !form.webNote && T.wantMp4].filter(Boolean) : [];
      return `<div class="k-panel k-paste"><div class="k-done"><span class="k-tick">${ic("check")}</span><div><h2 id="side-h" tabindex="-1">${rawMode ? T.doneRaw : T.done}</h2><p>${esc(mine)}</p></div><button type="button" class="k-lk" data-back>${ic("edit")}${rawMode ? T.fillIn : T.edit}</button></div>
        ${ph ? `<div class="k-phone"><p>${T.phoneP(video)}${files.length ? ` <b>${T.fileToo(files.map((x) => esc(x)).join(", "))}</b>` : ""}</p><button class="btn primary k-go" type="button" data-share="msg">${ic("send")}${rawMode ? T.sendRaw : T.sendMsg}</button><button class="btn k-go" type="button" data-share="link">${ic("link")}${T.sendLink}</button><p class="k-state" id="k-share" role="status">${T.linkNote}</p></div>` : ""}
        <fieldset class="k-ai"><legend>${ph ? T.whereQPh : T.whereQ}</legend>${assistants(lang).map((x) => `<label><input type="radio" name="k-ai" value="${x.id}"${x.id === st.ai ? " checked" : ""}><span><b>${window.MC_LOGO(x.name)}${x.name}</b><small>${x.sub}</small></span></label>`).join("")}</fieldset>
        <p class="k-again" id="k-again" role="status"></p>
        ${a ? `${warn.map((w) => `<p class="k-warn">${w}</p>`).join("")}${act}<div class="k-steps"><h3>${act && !web ? T.byHand : T.how}</h3>${a.link && !url && !ph ? `<p>${T.long(a.name)}</p>` : ""}${pasteHTML(a.id, lang, text.split("\n\n")[0].slice(0, 150).replace(/[.\s]*$/, "…"), (kind === "web" || kind === "fx") && placeOf(st) === "site" ? "site" : form.repo ? "repo" : files.join(", "))}<p>${[a.note, a.doc && `${T.noApp} <a class="k-lk" href="${a.doc}" target="_blank" rel="noopener">${T.install(a.name)}</a>${T.inEn ? " " + T.inEn : ""}.`].filter(Boolean).join(" ")}</p></div>
        <p class="k-after"><b>${T.after}</b> ${web ? T.afterWebP : T.afterP}${video && !web ? " " + (m.alpha ? T.afterA : T.afterMp4) : ""}</p>` : `<p class="k-after">${T.noneYet}</p>`}
        ${web ? `<p class="k-after">${T.toMp4(esc(MC.withLang("record.html")))}</p>` : ""}${helpHTML()}
        <div class="k-pfoot"><button type="button" class="btn sm" data-again>${ic("copy")}${cl(rawMode ? T.againFull : T.again)}</button><a class="k-lk" href="${esc(o.guide)}">${T.guide}</a></div></div>`;
    }
    function side() { o.side.innerHTML = step === "fill" ? fillSide() : pasteSide(); document.body.dataset.step = step; bar(); fit(); }
    function bar() { if (!o.bar) return; o.bar.hidden = step !== "fill"; o.bar.innerHTML = step === "fill" ? `<button class="btn primary k-go" type="button" data-go>${ic("copy")}<span>${T.go}</span></button>` : ""; watchGo(); }
    /* the bar at the bottom of a phone leaves once the panel's own button is on screen */
    let io; function watchGo() { io?.disconnect(); const g = $(".k-foot .k-go", o.side); if (!g || !("IntersectionObserver" in window)) return; io = new IntersectionObserver((es) => { o.bar.classList.toggle("off", es.at(-1).isIntersecting); }); io.observe(g); }
    /* a panel taller than the window scrolls with the page instead of hiding its end */
    function fit() { const p = $(".k-panel", o.side); if (p) p.classList.toggle("tall", p.offsetHeight > innerHeight - 90); }
    addEventListener("resize", fit);
    o.msg.addEventListener("click", (e) => { const b = e.target.closest("[data-all]"); if (!b) return; const f = $("#k-msg-t").classList.toggle("fold"); b.setAttribute("aria-expanded", String(!f)); $("span", b).textContent = f ? T.all : T.less; if (f) o.msg.scrollIntoView({ block: "nearest" }); });

    /* ---------- the message and the original prompt ---------- */
    const tabs = () => { const a = []; if (o.prompt.vi) a.push(["vi", T.tabs.vi]); if (o.prompt.orig) a.push(["orig", o.origLabel || "English"]); if (lang !== "vi") a.sort((x, y) => (x[0] === "orig" ? -1 : y[0] === "orig" ? 1 : 0)); if (o.prompt.code) a.push(["code", T.tabs.code]); return a; };
    const tabText = () => (view === "code" ? o.prompt.code : rawBody(o.prompt, view));
    o.msg.innerHTML = `<div class="k-msg-h"><h2 id="msg-h">${T.msg}</h2><span id="k-msg-n"></span></div><div class="k-msg-b"><div class="k-msg-t fold" id="k-msg-t"></div><button type="button" class="k-all" data-all aria-expanded="false" aria-controls="k-msg-t">${ic("chevd")}<span>${T.all}</span></button>
      <details class="k-raw" id="raw"><summary>${ic("chevr")}<span>${T.orig}</span><span class="k-n" id="k-raw-n"></span></summary>
      <div class="k-raw-h"><div class="k-tabs" role="tablist" aria-label="${T.tabL}">${tabs().map(([a, b]) => `<button role="tab" type="button" id="tab-${a}" data-tab="${a}" aria-controls="k-pp">${esc(b)}</button>`).join("")}</div><button class="btn sm ghost" type="button" data-expand aria-expanded="false">${ic("expand")}<span>${T.expand}</span></button><button class="btn sm" type="button" id="copy">${ic("copy")}${cl(T.copyTab)}</button></div>
      <div role="tabpanel" id="k-pp" tabindex="0"><pre id="pre"></pre></div><p class="k-raw-note" id="k-raw-note"></p></details></div>`;
    function showTab(v, focus) {
      view = v; if (v !== "code" && step === "fill") { st.plang = v; refresh(); }
      o.msg.querySelectorAll("[role=tab]").forEach((b) => { const on = b.dataset.tab === v; b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1; if (on && focus) b.focus(); });
      $("#k-pp").setAttribute("aria-labelledby", "tab-" + v); const pre = $("#pre"); pre.textContent = tabText().replace(/\n$/, ""); pre.lang = v === "vi" ? "vi" : v === "code" ? "en" : o.prompt.lang || "en";
      $("#k-raw-n").textContent = T.chars(tabText().length);
      $("#k-raw-note").textContent = [v === "code" ? T.codeNote : o.prompt.code ? T.withCode : "", v === "vi" && !o.item.format ? T.tr : "", v !== "code" && o.prompt.license === "CC-BY-4.0" ? T.ccby : "", !o.prompt.vi ? T.onlyEn : ""].filter(Boolean).join(" ");
    }
    function refresh() {
      const m = compose(st), s = $("#k-state"), f = $("#k-facts");
      $("#k-msg-t").innerHTML = m.html; $("#k-msg-n").textContent = step === "fill" ? T.live : rawMode ? T.justRaw : T.just;
      if (f) { const h = factsHTML(); if (f._h !== h) { f._h = h; f.innerHTML = h; } }
      if (s) { const list = (x) => x.map(lc).join(", "), h = (m.mode === "none" ? T.sNone : m.examples.length ? esc(T.sTrial(list(m.examples))) : m.missing.length ? esc(T.sMiss(list(m.missing), m.isVideo || kind === "fx" || kind === "step")) : m.few.length ? esc(T.sFew(...m.few[0])) : m.many.length || m.odd.length ? "" : T.sFull) + (st.ai === "web" && m.isVideo ? `<br>${T.webMode} <button type="button" class="k-lk" data-web-off>${T.webOff}</button>` : ""); if (s._h !== h) { s._h = h; s.innerHTML = h; } }
      // What is odd about the figures stands right under their field.
      o.side.querySelectorAll("[data-w]").forEach((w) => { const k = w.dataset.w, x = [...m.odd.filter((y) => y.q.k === k).map(T.sOdd), ...m.many.filter((y) => y[3] === k).map((y) => T.sMany(...y))].join(" "); if (w.textContent !== x) { w.textContent = x; w.hidden = !x; fit(); } });
      const e = $("[data-ex]", o.side); if (e) e.innerHTML = exL();
    }
    const all = () => { side(); refresh(); };
    const flash = (b) => { if (!b) return; b.classList.add("copied"); clearTimeout(b._t); b._t = setTimeout(() => b.classList.remove("copied"), 1800); };

    function manual(text, next) {
      $(".k-manual", o.side)?.remove();
      const d = document.createElement("div"), at = $(".k-foot", o.side) || $("#k-again"); d.className = "k-manual";
      d.innerHTML = `<p role="alert">${T.noCopy}</p><textarea class="k-in" readonly rows="6" aria-label="${T.msg}"></textarea>${next ? `<button type="button" class="btn k-go" data-manual>${T.manualNext}</button>` : ""}`;
      at.after(d); const ta = $("textarea", d); ta.value = text; ta.focus({ preventScroll: true }); ta.select(); d.scrollIntoView({ block: "center" }); fit();
    }
    async function copy(quiet) {
      const text = compose(st).text; if (!(await copyText(text))) { manual(text, step === "fill"); return false; }
      copied = true; rawMode = false; if (!quiet) toPaste(false); return true;
    }
    function toPaste(raw) {
      step = "paste"; rawMode = raw; spot(null); all(); $("#side-h").focus({ preventScroll: true });
      const top = o.side.getBoundingClientRect().top, head = 72;
      if (innerWidth <= 960 || top < head) scrollTo({ top: scrollY + top - head, behavior: still.matches ? "auto" : "smooth" });
    }
    function back() { step = "fill"; rawMode = false; if (view !== "code") st.plang = view; all(); if (phone.matches) $("#side-h").focus({ preventScroll: true }); else ($("#k-form .k-in") || $("#side-h")).focus({ preventScroll: true }); if (o.side.getBoundingClientRect().top < 0) o.side.scrollIntoView({ block: "start" }); }
    async function copyRaw(btn) { const raw = rawBody(o.prompt, st.plang); if (!(await copyText(raw))) return manual(raw); flash(btn); const s = $("#k-raw-s"); if (s) s.innerHTML = `${T.rawDone} <button type="button" class="k-lk" data-raw-where>${T.rawWhere}</button>`; else MC.toast(MC.t("toastPrompt")); }
    async function copyTab(btn) { if (await copyText(tabText())) { flash(btn); MC.toast(MC.t(view === "code" ? "toastCode" : "toastPrompt")); } else manual(tabText()); }
    async function share(what) {
      const help = what === "help", msg = what === "msg" || help, say = (x) => { const s = help ? $("[data-help]", o.side) : $("#k-share"); if (s) s.textContent = x; }, mine = fieldsOf(st).filter((q) => q.file && val(st, q)).map((q) => val(st, q)).join(", ");
      const data = help ? { text: `${T.helpTop(isVideoState(st), location.href.split(/[?#]/)[0], mine)}\n\n----------\n\n${cur()}` } : msg ? { text: `${T.shareTop(new URL(o.guide, location.href).href)}\n\n----------\n\n${cur()}` } : { title: document.title, url: location.href.split("#")[0] };
      if (navigator.share) { try { await navigator.share(data); if (!msg) say(T.linkNote); return; } catch (e) { if (e.name === "AbortError") return; } }
      if (await copyText(msg ? data.text : data.url)) say(help ? T.sentHelp : msg ? T.sentMsg : T.sentLink); else manual(msg ? data.text : data.url);
    }
    /* focus a field: the clip rests on its finished frame and shows where that text lives */
    function spot(q) {
      const v = o.vid, s = v && $(".k-spot", v), vd = v && $("video", v); if (!vd) return;
      const b = q?.box && !(o.item.format == null && kind === "video") ? q.box : null, tall = aspectOf(o.item) === "9:16", W1 = tall ? 3.6 : 6.4, H1 = tall ? 6.4 : 3.6;
      if (b) { s.style.cssText = `left:${b[0] / W1}%;top:${b[1] / H1}%;width:${b[2] / W1}%;height:${b[3] / H1}%`; s.hidden = false; v.classList.add("rest"); if (!vd.paused) { v._play = 1; vd.pause(); } }
      else if (q?.at != null) { s.hidden = true; v.classList.remove("rest"); if (!vd.paused) { v._play = 1; vd.pause(); } vd.currentTime = q.at; }
      else { s.hidden = true; v.classList.remove("rest"); if (v._play) { v._play = 0; vd.play().catch(() => {}); } }
    }

    document.addEventListener("click", async (e) => {
      const c = (s) => e.target.closest?.(s); let b;
      if (c("[data-go]")) return void copy();
      if ((b = c("[data-again]"))) { const was = rawMode; if (await copy(true)) { if (was) { all(); $("#side-h").focus({ preventScroll: true }); } else flash(b); } return; }
      if (c("[data-manual]")) { copied = true; rawMode = false; return toPaste(false); }
      if (c("[data-back]")) return back();
      if ((b = c("[data-raw]"))) return void copyRaw(b);
      if (c("[data-raw-where]")) return toPaste(true);
      if ((b = c("[data-inst]"))) { if (await copyText(o.install)) { flash(b); const s = $("#k-raw-s"); if (s) s.textContent = T.instDone; } else manual(o.install); return; }
      if (c("[data-ex]")) { const any = anyText(); form.fields.forEach((q) => { if (any) delete st.vals[q.k]; else if (!q.sel && !q.file && !q.noex) { st.vals[q.k] = P(q.ex); st.exs[q.k] = 1; } else if (q.pick && q.sel.some((x) => x[0] === "sample")) st.vals[q.k] = "sample"; }); if (any) { st.exs = {}; Object.assign(st.set, { color: "", where: "" }); } save(); all(); $("[data-ex]").focus({ preventScroll: true }); return; }
      if (c("[data-color-x]")) { st.set.color = ""; save(); all(); $("#set-color").focus({ preventScroll: true }); return; }
      if (c("[data-web-off]")) { st.ai = null; store.set("mc-ai", null); all(); $("[data-go]", o.side).focus({ preventScroll: true }); return; }
      if ((b = c("[data-share]"))) return void share(b.dataset.share);
      if ((b = c(".k-raw [data-tab]"))) return showTab(b.dataset.tab);
      if ((b = c("[data-expand]"))) { const on = $("#raw").classList.toggle("expanded"); b.setAttribute("aria-expanded", String(on)); $("span", b).textContent = on ? T.collapse : T.expand; return; }
      if ((b = c("#copy"))) return void copyTab(b);
      if (c("[data-launch]")) { const a = assistants(lang).find((x) => x.id === st.ai), text = cur(), url = a.link(text); const ok = await copyText(text), s = $("#k-again"); if (s) s.textContent = T.calling(a.name, ok); location.href = url; }
    });
    document.addEventListener("input", (e) => {
      const t = e.target;
      if (t.dataset?.f) { st.vals[t.dataset.f] = t.value; delete st.exs[t.dataset.f]; save(); refresh(); }
      else if (t.id === "set-color") { st.set.color = t.value; save(); const w = t.parentElement; $("i", w).className = ""; $("i", w).style.background = t.value; $("span", w).textContent = t.value.toUpperCase(); $("button", w).hidden = false; refresh(); }
      else if (t.dataset?.set) { st.set[t.dataset.set] = t.value; save(); refresh(); }
    });
    document.addEventListener("change", async (e) => {
      const t = e.target;
      if (t.dataset?.f && form.fields.some((q) => q.when?.[0] === t.dataset.f)) { all(); $("#" + t.id)?.focus({ preventScroll: true }); }
      if (["place", "use"].includes(t.dataset?.set)) { all(); $("#" + t.id)?.focus({ preventScroll: true }); }
      if (t.name === "k-ai") {
        const before = compose(st).text; st.ai = t.value; store.set("mc-ai", t.value); const m = compose(st); all(); $(`input[name=k-ai][value="${t.value}"]`).focus({ preventScroll: true });
        if (copied && !rawMode && m.text !== before) { if (await copyText(m.text)) $("#k-again").textContent = m.isVideo ? (t.value === "web" ? T.nowWeb : T.nowApp) : T.nowOther; else { $("#side-h").textContent = T.notAgain; manual(m.text); } }
      }
    });
    o.side.addEventListener("focusin", (e) => { if (e.target.dataset?.f) spot(form.fields.find((q) => q.k === e.target.dataset.f)); });
    o.side.addEventListener("focusout", (e) => { if (e.target.dataset?.f && !e.relatedTarget?.dataset?.f) spot(null); });
    document.addEventListener("submit", (e) => { if (e.target.id === "k-form") e.preventDefault(); });
    document.addEventListener("keydown", (e) => {
      if (e.defaultPrevented || MC.palette.isOpen || $(".sheet.open")) return;
      const tl = e.target.closest?.(".k-tabs"); if (tl && /^(Arrow(Left|Right)|Home|End)$/.test(e.key)) { const ks = tabs().map((x) => x[0]), n = ks.indexOf(view); e.preventDefault(); showTab(ks[e.key === "Home" ? 0 : e.key === "End" ? ks.length - 1 : (n + (e.key === "ArrowRight" ? 1 : ks.length - 1)) % ks.length], true); return; }
      if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); if (step === "fill") copy(); else $("[data-again]")?.click(); }
      else if (e.key === "Escape" && step === "paste") back();
    });
    phone.addEventListener("change", all);
    side(); showTab(view); refresh(); addEventListener("load", fit); o.side.addEventListener("toggle", fit, true);
    return { state: st, copyRaw, openRaw: () => { const d = $("#raw"); d.open = true; d.scrollIntoView({ block: "start" }); } };
  }

  /* ---------- shared markup of the two item pages ---------- */
  function videoHTML({ poster, video, w, h, title }) {
    const L = U[MC.lang === "en" ? "en" : "vi"], tall = h > w;
    return `<div class="k-vid${tall ? " tall" : ""}" id="k-vid"${tall ? "" : ` style="aspect-ratio:${w}/${h}"`}><div class="k-fr"${tall ? ` style="aspect-ratio:${w}/${h}"` : ""}><img src="${esc(poster)}" alt=""><video id="rvid" controls muted loop playsinline preload="metadata"${still() ? "" : " autoplay"} poster="${esc(poster)}" src="${esc(video)}" aria-label="${esc(L.vid + title)}"></video><i class="k-spot" hidden></i></div></div>`;
  }
  const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  /** "Made with Claude Opus 5.6", linked to everything made with that model. */
  const modelHTML = (it) => { const m = window.MC_MODEL(it); return m ? `<span class="k-model"><a title="${MC.lang === "en" ? "Everything made with" : "Mọi mẫu làm bằng"} ${esc(m.name)}" href="${esc(MC.withLang(`prompt-library.html?get=all&model=${m.id}&media=all`))}">${window.MC_LOGO(m.name)}${esc(m.name)}</a></span>` : ""; };
  const resHTML = (it) => { const k = window.MC_KIND(it), l = MC.lang; return `${ic(k)}<b>${esc(window.MC_RESULT(it, l))}${k === "web" ? (l === "en" ? ", not a video" : ", không phải video") : ""}</b>${modelHTML(it)}`; };
  /** One card for the "similar templates" rows: picture, title, what you get. */
  function card(it, href, media) {
    const title = esc(MC.pick(it.title));
    return `<article class="pcard k-card" data-hover-host>${media || (it.preview ? MC.mediaHTML(it) : `<div class="k-cov">${window.MC_COVER.fill(it)}</div>`)}<h3><a href="${esc(href)}">${title}</a></h3><div class="c-l"><p class="k-r mks">${window.MC_META(it, MC.lang)}</p>${window.MC_SAVED.btn((it.format ? "e/" : "p/") + it.id, title)}</div></article>`;
  }
  Object.assign(window.MC_KIT, { mount, videoHTML, resHTML, card, copyText });
})();
