// The six film skills (tools/film-skills.mjs), shown on the skills page and on the home page in every [data-films] element.
// The page script defines MC after this file, so the section is filled once the document is ready.
addEventListener("DOMContentLoaded", () => {
  const host = document.querySelector("[data-films]"); if (!host || !window.MC) return;
  const REPO = "gmttuts/motioncookbook", SRC = `https://github.com/${REPO}`, esc = MC.esc;
  const L = {
    vi: {
      h: "6 skill làm phim của Motion Cookbook", p: "Quy tắc rút ra từ 6.295 phim đã phân tích, viết cho trợ lý AI làm theo. Có sẵn công cụ đo phim của bạn.", how: "Cách nghiên cứu và giới hạn", ask: "Chép câu nhờ cài", zip: "Tải .zip", play: "Phát phim", pause: "Tạm dừng", done: "Đã chép. Dán vào trợ lý AI của bạn.",
      s: { "launch-video": ["Phim ra mắt", "Giới thiệu sản phẩm hoặc tính năng mới."], "saas-explainer": ["Giải thích phần mềm", "Cho người xem hiểu phần mềm hoạt động thế nào."], "knowledge-explainer": ["Giải thích kiến thức", "Trả lời một câu hỏi về khoa học, lịch sử, đời sống."], showreel: ["Showreel", "Dựng reel từ chính tác phẩm của bạn."], "logo-animation": ["Logo động", "Cho logo chuyển động bằng chính hình dạng của nó."], "brand-motion": ["Phim thương hiệu", "Giới thiệu nhận diện mới, viết quy tắc chuyển động."] },
      msg: (n, id) => `Cài giúp tôi skill "${n}" của Motion Cookbook (${SRC}) bằng lệnh ở cuối tin nhắn này.\nHỏi tôi trước khi cài: nói ngắn gọn lệnh này cài gì và máy còn thiếu công cụ nào (ví dụ Node.js, FFmpeg). Tôi đồng ý thì mới chạy.\nCài xong, hỏi tôi muốn làm phim về gì rồi làm theo skill đó.\n\nnpx skills add ${REPO} --skill ${id}`,
    },
    en: {
      h: "Motion Cookbook's 6 film skills", p: "Rules drawn from 6,295 analysed films, written for an AI assistant to follow. A tool that measures your film comes with them.", how: "How it was studied, and its limits", ask: "Copy install request", zip: "Get .zip", play: "Play film", pause: "Pause", done: "Copied. Paste it into your AI assistant.",
      s: { "launch-video": ["Launch film", "Introduce a new product or feature."], "saas-explainer": ["Software explainer", "Show people how your software works."], "knowledge-explainer": ["Knowledge explainer", "Answer a question about science, history or daily life."], showreel: ["Showreel", "Cut a reel from your own work."], "logo-animation": ["Logo animation", "Move a logo by its own shape."], "brand-motion": ["Brand film", "Present an identity, write its motion rules."] },
      msg: (n, id) => `Please install the "${n}" skill from Motion Cookbook (${SRC}) for me, using the command at the end of this message.\nAsk me before you install anything: say briefly what the command installs and which tools my computer is missing (for example Node.js or FFmpeg). Run it only after I agree.\nWhen it is installed, ask me what the film is about, then follow the skill.\n\nnpx skills add ${REPO} --skill ${id}`,
    },
  }[MC.lang === "en" ? "en" : "vi"], lang = MC.lang === "en" ? "en" : "vi", file = (id, x) => `${MC.SITE}/assets/films/${id}-${lang}.${x}`;
  const icon = (n) => `<svg class="ic" aria-hidden="true"><use href="#${n}"/></svg>`;
  host.innerHTML = `<div class="fs-h"><h2 id="films-h">${L.h}</h2><p>${L.p} <a href="${SRC}/blob/main/tools/film-skills/shared/references/study.md" rel="noopener">${L.how}</a></p></div><ul class="fs">${Object.entries(L.s).map(([id, [n, w]]) => `<li id="film-${id}"><div class="fs-v"><video muted loop playsinline preload="none" width="1280" height="720" poster="${file(id, "jpg")}" src="${file(id, "mp4")}" aria-label="${esc(n)}"></video><button type="button" data-fs aria-label="${L.play}: ${esc(n)}">${icon("i-play")}</button></div><h3>${n}</h3><p>${w}</p><div class="fs-a"><button class="btn" type="button" data-copy-text="${esc(L.msg(n, id))}" data-toast="${esc(L.done)}" aria-label="${L.ask}: ${esc(n)}">${MC.copyLabel(L.ask)}</button><a class="btn ghost" href="${MC.SITE}/dl/skills/${id}.zip" download aria-label="${L.zip}: ${esc(n)}">${icon("i-down")}<span>.zip</span></a></div></li>`).join("")}</ul>`;
  const set = (v) => { const b = v.nextElementSibling, on = !v.paused; b.setAttribute("aria-label", `${on ? L.pause : L.play}: ${v.getAttribute("aria-label")}`); b.querySelector("use").setAttribute("href", on ? "#i-pause" : "#i-play"); v.parentNode.classList.toggle("on", on); };
  const vids = [...host.querySelectorAll("video")];
  vids.forEach((v) => { v.addEventListener("play", () => { vids.forEach((o) => o !== v && o.pause()); set(v); }); v.addEventListener("pause", () => set(v)); });
  host.addEventListener("click", (e) => { const b = e.target.closest(".fs-v"); if (!b) return; const v = b.querySelector("video"); if (v.paused) v.play().catch(() => {}); else v.pause(); });
  new IntersectionObserver((es) => es.forEach((x) => { if (!x.isIntersecting) x.target.pause(); })).observe(vids[0]);
});
