// The words of /principles/ in both languages, as static HTML. The moving comparisons are drawn by web/pages/principles.html.
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
// id, name, what (one or two sentences), off/on (captions of the two drawings), start (numbers), ae (by hand), say (for the assistant), see (templates)
export const PRINCIPLES = [
  { id: "easing", name: ["Easing: nhanh dần, chậm dần", "Easing: speeding up, slowing down"],
    what: ["Vật thật không đổi tốc độ đột ngột. Chấm thưa là đang chạy nhanh, chấm dày là đang chậm lại.", "Real things do not change speed at once. Dots far apart mean fast, dots close together mean slowing down."],
    off: ["Chạy đều (linear)", "Constant speed (linear)"], on: ["Có easing", "Eased"],
    start: ["Đi vào: chậm dần khi tới nơi (ease-out). Đi ra: nhanh dần (ease-in). Từ điểm này sang điểm kia: cả hai (ease-in-out).", "Coming in: slow down on arrival (ease-out). Leaving: speed up (ease-in). From one point to another: both (ease-in-out)."],
    ae: ["Chọn keyframe, bấm F9. Muốn mạnh hơn: Keyframe Velocity (Cmd/Ctrl + Shift + K), tăng Influence.", "Select the keyframes and press F9. For a stronger curve: Keyframe Velocity (Cmd/Ctrl + Shift + K), raise Influence."],
    say: ["Mọi thứ đi vào thì chậm dần khi tới nơi (expo.out, 0,6 giây), đi ra thì nhanh dần (power2.in, 0,3 giây). Không dùng chuyển động chạy đều, trừ nền trôi.", "Everything that comes in slows down on arrival (expo.out, 0.6 seconds); everything that leaves speeds up (power2.in, 0.3 seconds). No constant-speed movement, except a drifting background."],
    see: ["p/mp-009-easing", "p/aml-10-ease-in-out", "e/kinetic-title"] },
  { id: "timing", name: ["Thời lượng: nặng hay nhẹ", "Timing: heavy or light"],
    what: ["Cùng một quãng đường, làm nhanh thì thấy nhẹ và gọn, làm chậm thì thấy nặng hoặc ì.", "Over the same distance, a quick move feels light and crisp, a slow one feels heavy or sluggish."],
    off: ["1,2 giây: người xem phải chờ", "1.2 seconds: the viewer waits"], on: ["0,4 giây: gọn", "0.4 seconds: crisp"],
    start: ["Nút, công tắc: 0,1–0,25 s. Thẻ, tiêu đề trong video: 0,4–0,8 s. Đi ra ngắn hơn đi vào, khoảng 70%.", "Buttons and switches: 0.1–0.25 s. Cards and titles in a video: 0.4–0.8 s. Exits are shorter than entrances, about 70%."],
    ae: ["Chọn các keyframe, giữ Option/Alt rồi kéo keyframe cuối: cả nhóm co giãn theo.", "Select the keyframes, hold Option/Alt and drag the last one: the whole group scales with it."],
    say: ["Rút ngắn các chuyển động vào còn 0,5 giây, chuyển động ra còn 0,35 giây. Vật nhỏ nhanh hơn vật lớn.", "Shorten the entrances to 0.5 seconds and the exits to 0.35 seconds. Small things move faster than big ones."],
    see: ["p/lux-006-ink-ripple-subscribe-button", "p/mp-256-flip-animation", "e/stat-count-up"] },
  { id: "anticipation", name: ["Lấy đà", "Anticipation"],
    what: ["Lùi lại một chút trước khi lao đi. Người xem kịp biết sắp có chuyện, và cú lao mạnh hơn.", "Pull back a little before shooting off. Viewers see it coming, and the move hits harder."],
    off: ["Lao đi ngay", "Goes at once"], on: ["Lùi, rồi mới lao", "Pulls back, then goes"],
    start: ["Lùi 10–15% quãng đường, trong 4–6 khung hình, rồi mới lao.", "Pull back 10–15% of the distance over 4–6 frames, then go."],
    ae: ["Thêm một keyframe ngược hướng trước cú chính, F9 cho keyframe đó.", "Add a keyframe in the opposite direction before the main move and press F9 on it."],
    say: ["Trước khi bay đi, vật lùi lại khoảng 12% quãng đường trong 0,2 giây (back.in), rồi mới lao tới đích.", "Before it flies off, the object pulls back about 12% of the distance for 0.2 seconds (back.in), then shoots to its mark."],
    see: ["p/mp-121-anticipation", "p/lux-022-heart-burst-like"] },
  { id: "overshoot", name: ["Vượt đà", "Overshoot"],
    what: ["Đi quá đích một chút rồi quay về. Hợp với thứ cần vui, nảy; dùng khắp nơi thì mất nghiêm túc.", "Go slightly past the mark, then come back. Good for playful, bouncy things; used everywhere, it stops feeling serious."],
    off: ["Dừng đúng đích", "Stops on the mark"], on: ["Quá đích, rồi về", "Past it, then back"],
    start: ["Quá 5–10% với giao diện, 10–20% với logo, nhãn dán. Chỉ quá một lần.", "5–10% past the mark for interfaces, 10–20% for logos and stickers. Only once."],
    ae: ["Ba keyframe: 0%, 110% ở khoảng 60% thời gian, rồi 100%. F9 cho cả ba.", "Three keyframes: 0%, 110% at about 60% of the time, then 100%. Press F9 on all three."],
    say: ["Nhãn giá bật lên từ 0, to quá khoảng 10% rồi về đúng cỡ (back.out(1.7), 0,5 giây). Chỉ nảy một lần, chữ và bảng thì không nảy.", "The price tag pops up from 0, grows about 10% too big and settles (back.out(1.7), 0.5 seconds). One bounce only; text and panels do not bounce."],
    see: ["p/mp-010-overshoot", "p/aml-07-overshoot", "p/aml-09-spring"] },
  { id: "squash", name: ["Co giãn", "Squash and stretch"],
    what: ["Dẹt khi chạm, dài ra khi lao nhanh. Vật mềm và có sức nặng, miễn là thể tích không đổi.", "Flat on impact, long at speed. The object feels soft and heavy, as long as its volume stays the same."],
    off: ["Cứng", "Rigid"], on: ["Co giãn", "Squash and stretch"],
    start: ["Ngang 120% thì dọc 83% (nhân lại vẫn bằng 1). Chỉ giữ 2–3 khung hình lúc chạm.", "120% wide means 83% tall (the product stays 1). Hold it for only 2–3 frames at impact."],
    ae: ["Bỏ khoá tỉ lệ của Scale, đặt Anchor Point ở đáy vật, rồi đặt keyframe 120, 83% lúc chạm đất.", "Unlink Scale, put the Anchor Point at the bottom of the object, and key 120, 83% at impact."],
    say: ["Quả bóng dẹt lại khi chạm đất (ngang 120%, dọc 83%, trong 3 khung hình) và dài ra khi rơi nhanh. Giữ thể tích không đổi, co giãn từ đáy.", "The ball flattens when it lands (120% wide, 83% tall, for 3 frames) and stretches when it falls fast. Keep the volume constant and scale from the bottom."],
    see: ["p/mp-011-squash-and-stretch", "p/aml-08-bounce", "p/mp-123-bounce"] },
  { id: "stagger", name: ["So le", "Stagger"],
    what: ["Nhiều thứ cùng vào thì mắt không biết nhìn đâu. Cho vào lần lượt, mắt đi theo thứ tự bạn muốn.", "When everything enters at once the eye does not know where to look. One after another, it follows your order."],
    off: ["Vào cùng lúc", "All at once"], on: ["Cách nhau 0,08 giây", "0.08 seconds apart"],
    start: ["Cách nhau 0,05–0,12 s, tổng cả nhóm dưới 0,8 s. Nhiều món thì khoảng cách nhỏ lại.", "0.05–0.12 s apart, under 0.8 s for the whole group. The more items, the smaller the gap."],
    ae: ["Chọn các layer theo thứ tự, Animation > Keyframe Assistant > Sequence Layers. Với chữ: Animator và Range Selector.", "Select the layers in order, Animation > Keyframe Assistant > Sequence Layers. For text: an Animator with a Range Selector."],
    say: ["Các dòng vào lần lượt từ trên xuống, cách nhau 0,08 giây, mỗi dòng 0,5 giây (power3.out). Dòng quan trọng nhất vào đầu tiên.", "The lines enter one by one from the top, 0.08 seconds apart, 0.5 seconds each (power3.out). The most important line comes first."],
    see: ["p/mp-002-stagger", "p/aml-06-stagger", "p/mp-130-wave-text"] },
  { id: "follow", name: ["Dư âm", "Follow-through"],
    what: ["Thân dừng nhưng tóc, dây, đuôi còn đi tiếp. Các phần không dừng cùng một lúc.", "The body stops, but hair, strings and tails keep going. Parts do not all stop at the same moment."],
    off: ["Dừng cùng lúc", "All stop together"], on: ["Đuôi tới sau", "The tail arrives later"],
    start: ["Mỗi phần phụ trễ 2–4 khung hình so với phần nó bám vào.", "Each attached part runs 2–4 frames behind the one it hangs from."],
    ae: ["Dời keyframe của phần phụ sau 2–4 khung, hoặc dùng expression: thisComp.layer(\"Than\").transform.position.valueAtTime(time - 0.1)", "Move the attached part's keyframes 2–4 frames later, or use an expression: thisComp.layer(\"Body\").transform.position.valueAtTime(time - 0.1)"],
    say: ["Khi thẻ dừng, dây treo và nhãn còn đung đưa thêm 0,4 giây rồi mới yên. Phần phụ luôn trễ 0,1 giây so với thẻ.", "When the card stops, its string and tag swing for another 0.4 seconds before they rest. Attached parts always run 0.1 seconds behind the card."],
    see: ["p/mp-122-follow-through", "p/mp-083-cursor-follower"] },
  { id: "arcs", name: ["Đường cong", "Arcs"],
    what: ["Tay ném, đầu gật, bóng bay đều đi theo đường cong. Đường thẳng thì giống máy.", "A throw, a nod, a ball in flight all follow an arc. Straight lines look mechanical."],
    off: ["Đường thẳng", "Straight line"], on: ["Đường cong", "Arc"],
    start: ["Vồng lên khoảng 15–30% quãng đường. Vật xoay nhẹ theo hướng bay.", "Bow the path by 15–30% of its length. Let the object turn slightly with it."],
    ae: ["Kéo tay cầm của Motion Path trong khung Composition. Xoay theo đường: Layer > Transform > Auto-Orient.", "Pull the handles of the motion path in the Composition panel. To turn along it: Layer > Transform > Auto-Orient."],
    say: ["Ảnh món hàng bay vào giỏ theo đường cong vồng lên, nhỏ dần còn 30% và xoay nhẹ theo hướng bay, trong 0,7 giây.", "The product picture flies into the basket along a raised arc, shrinks to 30% and turns slightly with the path, in 0.7 seconds."],
    see: ["p/om-add-to-cart-fly", "p/mp-126-motion-path", "p/mp-030-orbit-arc-shot"] },
  { id: "hold", name: ["Nhịp nghỉ", "Holds"],
    what: ["Chữ phải đứng yên thì mới đọc được. Vào nhanh, nghỉ lâu, ra nhanh.", "Text has to stand still to be read. In fast, rest long, out fast."],
    off: ["Trôi liên tục", "Never rests"], on: ["Vào, nghỉ, ra", "In, rest, out"],
    start: ["Nghỉ đủ để đọc thầm hai lần: khoảng 1 s cho 3 chữ, 2–3 s cho một câu ngắn.", "Rest long enough to read it twice in your head: about 1 s for three words, 2–3 s for a short sentence."],
    ae: ["Hai keyframe cùng giá trị là một nhịp nghỉ. Nhảy hẳn sang giá trị mới: Toggle Hold Keyframe (Cmd + Option + H, Ctrl + Alt + H).", "Two keyframes with the same value make a rest. To jump straight to a new value: Toggle Hold Keyframe (Cmd + Option + H, Ctrl + Alt + H)."],
    say: ["Mỗi câu chữ vào trong 0,5 giây, đứng yên ít nhất 2 giây để đọc, rồi mới đổi. Không cho hai thứ chuyển động cùng lúc khi người xem đang đọc.", "Each line enters in 0.5 seconds, stands still for at least 2 seconds, then changes. Nothing else moves while the viewer is reading."],
    see: ["e/kinetic-title", "e/testimonial-card", "e/how-it-works-steps"] },
];
const UI = {
  vi: { h: "Nguyên lý chuyển động", lead: "Chín nguyên lý, mỗi cái một cặp so sánh đang chạy. Bấm vào hình để dừng.", nav: "Các nguyên lý", start: "Bắt đầu với", ae: "Trong After Effects", say: "Nói với trợ lý AI", copy: "Chép câu này", copied: "Đã chép", see: "Mẫu có dùng", stop: "Dừng hoặc chạy", try: "Thử đường cong", dur: "Thời lượng", curve: "Đường cong", copyCss: "Chép cubic-bezier", note: "Các con số là điểm bắt đầu, không phải luật: nhìn, rồi chỉnh.", all: "Xem các chuyển động lẻ" },
  en: { h: "Motion principles", lead: "Nine principles, each with a running comparison. Press a picture to stop it.", nav: "Principles", start: "Start with", ae: "In After Effects", say: "Tell your AI assistant", copy: "Copy this", copied: "Copied", see: "Templates that use it", stop: "Stop or play", try: "Try a curve", dur: "Duration", curve: "Curve", copyCss: "Copy the cubic-bezier", note: "The numbers are a starting point, not a law: look, then adjust.", all: "Browse the single movements" },
};
/** items: key → { title, poster, href } */
export function principlesHTML(lang, item, libHref) {
  const i = lang === "en" ? 1 : 0, U = UI[lang], ic = (n) => `<svg class="ic"><use href="#i-${n}"/></svg>`;
  const pic = (p, k) => `<span class="pr-f${k === "on" ? " on" : ""}"><canvas data-demo="${p.id}" data-k="${k}" role="img" aria-label="${esc(p.name[i])}: ${esc(p[k][i])}"></canvas><span class="pr-cp">${esc(p[k][i])}</span></span>`;
  const see = (p) => p.see.map((k) => [k, item(k)]).filter(([, x]) => x).map(([, x]) => `<a href="${esc(x.href)}"><img src="${esc(x.poster)}" alt="" loading="lazy" decoding="async"><span>${esc(x.title)}</span></a>`).join("");
  return `<header class="pagehead"><h1>${U.h}</h1><p class="lead">${U.lead}</p></header>
<nav class="pr-nav" aria-label="${U.nav}">${PRINCIPLES.map((p) => `<a class="chip" href="#${p.id}">${esc(p.name[i].split(":")[0])}</a>`).join("")}</nav>
${PRINCIPLES.map((p) => `<section class="pr" id="${p.id}" aria-labelledby="${p.id}-h">
<div class="pr-h"><h2 id="${p.id}-h">${esc(p.name[i])}</h2><p>${esc(p.what[i])}</p></div>
<button type="button" class="pr-d" data-toggle="${p.id}" aria-label="${U.stop}: ${esc(p.name[i])}">${pic(p, "off")}${pic(p, "on")}</button>
${p.id === "easing" ? `<div class="pr-try" id="try"><h3>${U.try}</h3><div class="pr-tg"><canvas id="try-g" role="img" aria-label="${U.curve}"></canvas><canvas id="try-m" role="img" aria-label="${U.try}"></canvas></div><div class="pr-tc"><div class="pr-chips" id="try-c" role="group" aria-label="${U.curve}"></div><label>${U.dur} <input type="range" id="try-d" min="0.1" max="2" step="0.05" value="0.6"><output id="try-o"></output></label></div><div class="pr-out"><code id="try-css"></code><button type="button" class="btn sm" id="try-copy">${ic("copy")}${U.copyCss}</button><span id="try-ae"></span></div></div>` : ""}
<div class="pr-t"><div><h3>${U.start}</h3><p>${esc(p.start[i])}</p></div><div><h3>${U.ae}</h3><p>${esc(p.ae[i])}</p></div><div class="say"><h3>${U.say}</h3><p>${esc(p.say[i])}</p><button type="button" class="btn sm" data-copy-text="${esc(p.say[i])}" data-toast="${U.copied}">${ic("copy")}<span class="lbl"><span class="idle">${U.copy}</span><span class="done">${U.copied}</span></span></button></div></div>
<div class="pr-see"><h3>${U.see}</h3><div>${see(p)}</div></div>
</section>`).join("\n")}
<p class="pr-note">${U.note} <a href="${esc(libHref)}">${U.all}</a></p>`;
}
