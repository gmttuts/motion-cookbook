# Translation guide: motion prompts → Vietnamese

Audience: Vietnamese designers and developers who paste these prompts into Claude, Codex or Gemini to make motion graphics and UI animation. The Vietnamese prompt must work as a prompt: an agent reading it should build the same thing as from the original.

## Must keep exactly
- Every number, unit, ratio, colour (#E4ECFE), coordinate, formula (x = 255 + 112·sin(2πt/4.7)), time (0.25–1.05 s), size (511 × 170), percentage. Keep the original number format inside specs and formulas (dots as decimals) so the agent reads them the same; do not convert 4.7 s to 4,7 s inside technical specs.
- Code, CSS property names and values, function and variable names, file names, URLs, API names, CLI commands, anything in `backticks`, HTML tags, placeholders like {brand}, [PRODUCT], <your text>.
- Markdown structure: headings (#), list markers, numbering, indentation, line breaks, bold/italics. One output line per input line where possible.
- Proper names: product names, font names (Be Vietnam Pro, Inter), library names (GSAP, Three.js, Remotion, HyperFrames, Playwright, ffmpeg).

## Terms (use consistently)
- motion → chuyển động; animation (UI) → hoạt ảnh; motion graphics → motion graphics; kinetic type/typography → chữ chuyển động
- easing / ease-in-out / spring → easing / ease-in-out / spring (giữ tiếng Anh); keyframe → keyframe; timeline → timeline
- frame → khung hình; viewport → viewport; render → render; loop → vòng lặp (or "lặp" as a verb); cue sheet → bảng cue
- hero moment → khoảnh khắc chính; end frame → khung kết; hook → câu móc / đoạn mở đầu gây chú ý
- scroll → cuộn; hover → hover (rê chuột); cursor → con trỏ; card → thẻ; button → nút; glow → ánh sáng toả / glow
- sheen / glare → vệt sáng; blur → làm mờ (blur); mask → mặt nạ (mask); stagger → so le (stagger)
- prompt, skill, agent, component, template, repo → giữ nguyên
- "What it is:" → "Là gì:"; "What the sample shows:" → "Mẫu cho thấy:"; "Spec:" → "Thông số:" (keep the same label every time)

## Style
- Natural Vietnamese, imperative for instructions ("Dựng…", "Giữ…", "Đừng…"), not word-for-word. Avoid "một cách" + adverb, chains of "được", "thực hiện việc", "cung cấp khả năng".
- Full, correct diacritics, Unicode NFC.
- Chinese/Japanese/Portuguese source text: translate straight into Vietnamese with the same rules.
- Titles: short noun phrase, sentence case. Summaries: one sentence.
- Do not add explanations, notes or anything not in the source. Do not drop sentences.
