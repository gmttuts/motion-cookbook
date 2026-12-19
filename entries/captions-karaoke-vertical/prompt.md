# Vertical karaoke captions — remix prompt

Dán một trong hai bản dưới đây cho agent của bạn. Prompt làm ra một video *tương tự*; muốn đúng từng khung hình thì dùng thư mục `demo/`.
Paste one of the two versions into your agent. The prompt makes something *like* the demo; for the exact frames use `demo/`.

## Tiếng Việt

Dùng skill HyperFrames. Làm video dọc 1080×1920, 30 fps, có phụ đề karaoke tiếng Việt khớp từng từ với giọng đọc {audio}. Độ dài bằng độ dài file âm thanh, làm tròn lên 0,5 giây.

**Đầu vào:** file giọng đọc {audio}, kịch bản đúng chính tả {script}, mốc thời gian từng từ {word_timings} (JSON của Whisper), màu nhấn {accent}, ngôn ngữ {language}; với bản tiếng Anh thêm câu dịch {translations} cho từng cụm.

**Hướng:** tối giản, dễ đọc khi tắt tiếng; nền gần đen (#0c0e13) có một quầng sáng màu nhấn, chữ trắng ngà, một màu nhấn duy nhất. Font Be Vietnam Pro đi kèm file, có bộ chữ tiếng Việt.

**Cấu trúc:**
- 0 s: tên thương hiệu và dòng ghi chú "Giọng đọc tổng hợp · nội dung mẫu" ở trên, dạng sóng 52 vạch bên dưới, đã có sẵn ở khung đầu.
- Suốt video: vạch sóng đổi sang màu nhấn khi giọng đọc đi qua.
- Từ 0,1 s: phụ đề chia cụm theo câu (cụm mở 0,12 s trước từ đầu tiên). Mỗi cụm trồi lên 36 px trong 0,45 s (expo.out), rời đi 0,18 s (power2.in) rồi tắt cứng.
- Trong cụm: từ chưa đọc trắng 40%, từ đang đọc màu nhấn, từ đã đọc trắng.
- Cụm cuối giữ đến hết video.
- Bản tiếng Anh: giữ giọng đọc và dòng tiếng Việt, thêm câu dịch 36 px màu xám nhạt dưới mỗi cụm.

**Dựng:**
- Chữ hiển thị lấy từ kịch bản, không lấy từ chữ Whisper nghe được: Whisper hay nghe sai dấu thanh ("ma, mà, má…" thành "ma ma ma"). Ghép từ kịch bản với từ Whisper bằng `difflib.SequenceMatcher` trên khoá đã bỏ dấu (đổi "đ" thành "d", tách NFD, bỏ dấu kết hợp), rồi ghi cứng thành mảng tĩnh `[từ, bắt đầu, kết thúc]`.
- `<audio id="vo" class="clip" data-start="0" data-duration="…" src="assets/audio/…">`.
- Mỗi cụm là một clip có `data-start`, `data-duration`, `data-track-kind="captions"`; kết thúc bằng `tl.set(cap, { opacity: 0 }, end - 0.02)`. Đừng thêm `visibility: "hidden"`: khi render bằng Chrome không GPU (máy Linux của GitHub), HyperFrames 0.10.49 ẩn luôn cả cụm.
- Mọi chữ, kể cả nội dung đưa vào bằng biến, chuẩn hoá NFC.
- Chữ đọc được nằm trong vùng mà TikTok, Reels và Shorts cùng chừa trống: y từ 288 đến 1248; x từ 120 đến 888 khi ở trên y = 840, và từ 120 đến 780 khi ở dưới. Căn trái ở x = 120, phụ đề rộng 660 px, đáy cụm ở y = 1200.
- Không dùng `overflow: hidden` quanh phụ đề; giãn dòng 1,3 để dấu chồng (Ứ, Ễ) không đụng dòng trên.

**Kiểm tra:**
- `npx hyperframes check` không có `outside_safe_zone`, `contrast_aa_failure`, `caption_exit_missing_hard_kill`.
- Xuất ảnh giữa mỗi cụm, soi dấu thanh và dấu chồng trên chữ hoa; nghe lại để chắc từ sáng đúng lúc được đọc.

**Không làm:** không phóng to hay nhún từng từ, không viền chữ hay bóng nặng, không dùng chữ Whisper nghe sai, không để giọng tổng hợp trông như người thật (ghi rõ là giọng tổng hợp).

## English

Use the HyperFrames skill. Make a 1080×1920 vertical video at 30 fps with Vietnamese karaoke captions synced word by word to the voice-over {audio}. Its length is the audio's length rounded up to the next 0.5 s.

**Inputs:** voice-over file {audio}, correctly spelled script {script}, per-word timings {word_timings} (Whisper JSON), accent colour {accent}, language {language}; for the English version, a translation {translations} per caption group.

**Direction:** minimal and readable with the sound off; near-black ground (#0c0e13) with one accent glow, off-white type, a single accent colour. Ship Be Vietnam Pro as font files (it covers Vietnamese).

**Structure:**
- 0 s: brand name and the note "Synthetic voice · sample content" at the top, a 52-bar waveform below, already on the first frame.
- Throughout: waveform bars turn to the accent colour as the voice passes them.
- From 0.1 s: captions in groups that follow the sentences (a group opens 0.12 s before its first word). Each group rises 36 px over 0.45 s (expo.out), leaves in 0.18 s (power2.in), then gets a hard kill.
- Within a group: upcoming words are 40% white, the spoken word is the accent colour, spoken words are white.
- The last group holds until the end.
- English version: keep the Vietnamese voice and caption line, add a 36 px light-grey translation under each group.

**Build:**
- Shown text comes from the script, never from what Whisper heard: Whisper often loses tones ("ma, mà, má…" becomes "ma ma ma"). Match script words to Whisper words with `difflib.SequenceMatcher` on tone-stripped keys ("đ" to "d", NFD, drop combining marks), then bake a static `[word, start, end]` array.
- `<audio id="vo" class="clip" data-start="0" data-duration="…" src="assets/audio/…">`.
- Each group is a clip with `data-start`, `data-duration` and `data-track-kind="captions"`, ending with `tl.set(cap, { opacity: 0 }, end - 0.02)`. Leave out `visibility: "hidden"`: in software Chrome renders (GitHub Linux runners) HyperFrames 0.10.49 then hides the whole group.
- NFC-normalise every string, including variable values.
- Keep readable text inside the area TikTok, Reels and Shorts all leave clear: y 288 to 1248; x 120 to 888 above y = 840 and 120 to 780 below it. Left-align at x = 120, 660 px wide captions, group bottom at y = 1200.
- No `overflow: hidden` around captions; line height 1.3 so stacked marks (Ứ, Ễ) never touch the line above.

**Check:**
- `npx hyperframes check` with no `outside_safe_zone`, `contrast_aa_failure` or `caption_exit_missing_hard_kill`.
- Export a still in the middle of each group and inspect tone marks and stacked marks on capitals; listen back to confirm each word lights as it is spoken.

**Don't:** no per-word zoom or bounce, no heavy outlines or shadows, no text from Whisper's mishearings, and never pass a synthetic voice off as a real person (label it as synthetic).
