# Vertical karaoke captions (Remotion) — remix prompt

Dán một trong hai bản dưới đây cho agent của bạn. Prompt làm ra một video *tương tự*; muốn đúng từng khung hình thì dùng thư mục `demo/`.
Paste one of the two versions into your agent. The prompt makes something *like* the demo; for the exact frames use `demo/`.

## Tiếng Việt

Dùng Remotion (skill remotion-best-practices). Làm một component phụ đề karaoke dọc 1080×1920, 30 fps, chữ tiếng Việt khớp từng từ với giọng đọc {audio}. Độ dài composition bằng độ dài file âm thanh, làm tròn lên 0,5 giây.

**Đầu vào:** file giọng đọc {audio}, kịch bản đúng chính tả {script}, mốc thời gian từng từ {word_timings} (JSON của Whisper), màu nhấn {accent}, ngôn ngữ {language}; với bản tiếng Anh thêm câu dịch {translations} cho từng cụm.

**Hướng:** tối giản, dễ đọc khi tắt tiếng; nền gần đen (#0c0e13) có một quầng sáng màu nhấn, chữ trắng ngà, một màu nhấn duy nhất. Font Be Vietnam Pro nạp bằng `@remotion/google-fonts/BeVietnamPro` với `subsets: ["latin", "vietnamese"]`.

**Cấu trúc:**
- 0 s: giọng đọc bắt đầu; tên thương hiệu và dòng ghi chú "Giọng đọc tổng hợp · nội dung mẫu" ở trên, dạng sóng 52 vạch bên dưới, đã có sẵn ở khung đầu.
- Suốt video: vạch sóng đổi sang màu nhấn trong 0,12 s khi giọng đọc đi qua.
- Từ 0,1 s: phụ đề chia cụm theo câu (cụm mở 0,12 s trước từ đầu tiên). Mỗi cụm trồi lên 36 px trong 0,45 s (expo.out), rời đi 0,18 s (power2.in) và biến mất hẳn 0,02 s trước khi cụm sau mở.
- Trong cụm: từ chưa đọc trắng 40%, từ đang đọc màu nhấn, từ đã đọc trắng (0,2 s, power1.out).
- Cụm cuối giữ đến hết Sequence.
- Bản tiếng Anh: giữ giọng đọc và dòng tiếng Việt, thêm câu dịch 36 px màu xám nhạt dưới mỗi cụm.

**Dựng:**
- Chữ hiển thị lấy từ kịch bản, không lấy từ chữ Whisper nghe được: Whisper hay nghe sai dấu thanh ("ma, mà, má…" thành "ma ma ma"). Ghép từ kịch bản với từ Whisper bằng `difflib.SequenceMatcher` trên khoá đã bỏ dấu (đổi "đ" thành "d", tách NFD, bỏ dấu kết hợp), rồi ghi cứng thành hằng số có kiểu `WORDS: [từ, bắt đầu, kết thúc][]` trong file component; các cụm là `GROUPS` (từ đầu, từ cuối, lúc mở, độ dài).
- Đặt file âm thanh ở `public/<tên>/vo.wav` và phát bằng `<Html5Audio src={staticFile("<tên>/vo.wav")} />` từ khung 0; truyền cho `staticFile()` một chuỗi cố định.
- Mỗi cụm chỉ được vẽ trong khoảng thời gian của nó (trả `null` ngoài khoảng đó); màu từng từ tính bằng `interpolateColors()`.
- Mọi chữ, kể cả nội dung đưa vào bằng props, chuẩn hoá NFC.
- Chữ đọc được nằm trong vùng mà TikTok, Reels và Shorts cùng chừa trống: y từ 288 đến 1248; x từ 120 đến 888 khi ở trên y = 840, và từ 120 đến 780 khi ở dưới. Căn trái ở x = 120, phụ đề rộng 660 px, đáy cụm ở y = 1200.
- Không dùng `overflow: hidden` quanh phụ đề; giãn dòng 1,3 để dấu chồng (Ứ, Ễ) không đụng dòng trên.
- Mọi giá trị tính từ `useCurrentFrame()`; không dùng CSS transition hay animation.
- Một file, một component được export; ngôn ngữ và màu nhấn là props có giá trị mặc định.

**Kiểm tra:**
- `tsc --strict` không lỗi.
- Xuất ảnh bằng `npx remotion still` giữa mỗi cụm (khung 78, 138, 237, 327), soi dấu thanh và dấu chồng trên chữ hoa; xuất video và nghe lại để chắc từ sáng đúng lúc được đọc.

**Không làm:** không phóng to hay nhún từng từ, không viền chữ hay bóng nặng, không dùng chữ Whisper nghe sai, không để giọng tổng hợp trông như người thật (ghi rõ là giọng tổng hợp).

## English

Use Remotion (the remotion-best-practices skill). Make a 1080×1920, 30 fps vertical karaoke caption component, with Vietnamese captions synced word by word to the voice-over {audio}. The composition's length is the audio's length rounded up to the next 0.5 s.

**Inputs:** voice-over file {audio}, correctly spelled script {script}, per-word timings {word_timings} (Whisper JSON), accent colour {accent}, language {language}; for the English version, a translation {translations} per caption group.

**Direction:** minimal and readable with the sound off; near-black ground (#0c0e13) with one accent glow, off-white type, a single accent colour. Load Be Vietnam Pro with `@remotion/google-fonts/BeVietnamPro` and `subsets: ["latin", "vietnamese"]`.

**Structure:**
- 0 s: the voice starts; brand name and the note "Synthetic voice · sample content" at the top, a 52-bar waveform below, already on the first frame.
- Throughout: each waveform bar turns to the accent colour over 0.12 s as the voice passes it.
- From 0.1 s: captions in groups that follow the sentences (a group opens 0.12 s before its first word). Each group rises 36 px over 0.45 s (expo.out), leaves in 0.18 s (power2.in) and is gone 0.02 s before the next group opens.
- Within a group: upcoming words are 40% white, the spoken word is the accent colour, spoken words settle to white (0.2 s, power1.out).
- The last group holds until the end of the Sequence.
- English version: keep the Vietnamese voice and caption line, add a 36 px light-grey translation under each group.

**Build:**
- Shown text comes from the script, never from what Whisper heard: Whisper often loses tones ("ma, mà, má…" becomes "ma ma ma"). Match script words to Whisper words with `difflib.SequenceMatcher` on tone-stripped keys ("đ" to "d", NFD, drop combining marks), then bake a typed constant `WORDS: [word, start, end][]` into the component file; groups are `GROUPS` (first word, last word, open time, duration).
- Put the audio at `public/<name>/vo.wav` and play it with `<Html5Audio src={staticFile("<name>/vo.wav")} />` from frame 0; pass `staticFile()` a string literal.
- Draw each group only during its own time span (return `null` outside it); compute word colours with `interpolateColors()`.
- NFC-normalise every string, including prop values.
- Keep readable text inside the area TikTok, Reels and Shorts all leave clear: y 288 to 1248; x 120 to 888 above y = 840 and 120 to 780 below it. Left-align at x = 120, 660 px wide captions, group bottom at y = 1200.
- No `overflow: hidden` around captions; line height 1.3 so stacked marks (Ứ, Ễ) never touch the line above.
- Every value comes from `useCurrentFrame()`; no CSS transitions or animations.
- One file, one exported component; language and accent are props with defaults.

**Check:**
- `tsc --strict` passes.
- Export stills with `npx remotion still` in the middle of each group (frames 78, 138, 237, 327) and inspect tone marks and stacked marks on capitals; render the video and listen back to confirm each word lights as it is spoken.

**Don't:** no per-word zoom or bounce, no heavy outlines or shadows, no text from Whisper's mishearings, and never pass a synthetic voice off as a real person (label it as synthetic).
