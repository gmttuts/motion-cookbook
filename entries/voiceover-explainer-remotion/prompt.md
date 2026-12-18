# Narrated explainer (Remotion) — remix prompt

Dán một trong hai bản dưới đây cho agent của bạn. Prompt làm ra một video *tương tự*; muốn đúng từng khung hình thì dùng thư mục `demo/`.
Paste one of the two versions into your agent. The prompt makes something *like* the demo; for the exact frames use `demo/`.

## Tiếng Việt

Dùng Remotion (skill remotion-best-practices) với `@remotion/transitions`, `@remotion/captions` và `@remotion/media-utils`. Làm một video giải thích 3 cảnh, 1920×1080, 30 fps, có giọng đọc riêng cho mỗi ngôn ngữ, cho sản phẩm {product}. Độ dài: giọng đọc dài hơn cộng 0,6 giây đầu và khoảng 1 giây cuối, làm tròn lên (bản mẫu 9 giây); hai ngôn ngữ cùng độ dài.

**Đầu vào:** kịch bản ba câu cho mỗi ngôn ngữ {script_vi} và {script_en}, mỗi câu ứng với một cảnh; file giọng đọc {voice_vi} và {voice_en} (nếu chưa có, làm theo phần "Tự làm giọng đọc" bên dưới); ba việc cần làm mẫu {items}; màu nhấn {accent}; ngôn ngữ {language}.

**Hướng:** gọn, dễ hiểu kể cả khi tắt tiếng; nền gần đen (#0d0f14), thẻ tối và một tờ ghi chú sáng, chữ trắng ngà, một màu nhấn duy nhất. Font Be Vietnam Pro nạp bằng `@remotion/google-fonts/BeVietnamPro` với `subsets: ["latin", "vietnamese"]`. Góc trên ghi rõ "Giọng đọc tổng hợp · nội dung mẫu" nếu giọng là giọng máy.

**Cấu trúc** (mốc theo bản tiếng Việt; giọng đọc bắt đầu ở 0,6 s):
- Cảnh 1, câu 1 (0–2 s): thẻ cuộc họp với ba người (chữ cái đầu trong vòng tròn). Đúng từ "xong", nút kết thúc lún xuống rồi thẻ chuyển sang "Cuộc họp đã kết thúc". Đúng từ "có", tờ biên bản trống trồi lên bên phải (expo.out, 0,7 s). Nội dung thẻ rời đi ngay trước chuyển cảnh.
- Chuyển cảnh `fade()` 14 khung, căn giữa khoảng lặng sau câu 1.
- Cảnh 2, câu 2 (2–6,1 s): thẻ "{product} đang nghe" với dạng sóng tính từ chính giọng đọc; đúng từ "ghi", ba việc được gõ ra từng chữ (0,5 s mỗi việc, cách nhau 0,45 s, có con trỏ màu nhấn); đúng từ "việc", tên người phụ trách hiện cạnh từng việc.
- Chuyển cảnh `wipe({ direction: "from-left" })` 14 khung, căn giữa khoảng lặng sau câu 2.
- Cảnh 3, câu 3 (6,1 s đến hết): tên thương hiệu, lời kêu gọi 132 px trồi lên từ mặt nạ từng từ đúng lúc từ đó được đọc, rồi câu phụ và nút màu nhấn; giữ đến hết Sequence.
- Suốt video: phụ đề một dòng ở đáy (đáy khung chữ ở y = 1008), từ đã đọc trắng ngà, từ đang đọc màu nhấn, từ chưa đọc mờ 42%.

**Dựng:**
- Ba cảnh trong `<TransitionSeries>`. Tính mốc đầu cảnh `s2`, `s3` từ mốc đổi cảnh trừ nửa chuyển cảnh; cảnh 1 dài `s2 + T`, cảnh 2 dài `s3 - s2 + T`, cảnh cuối dài `durationInFrames - s3` để kéo dài Sequence thì cảnh cuối giữ lâu hơn. Mỗi cảnh có nền riêng không trong suốt, nếu không phép quét sẽ để lộ cảnh cũ.
- Trong một `TransitionSeries.Sequence`, `useCurrentFrame()` đếm từ đầu cảnh: truyền mốc đầu cảnh vào để tính thời gian của cả video, và tính lối ra từ `useVideoConfig().durationInFrames` của cảnh.
- Phụ đề là mảng `Caption[]` tĩnh (`text`, `startMs`, `endMs`, `timestampMs`, `confidence`), từ thứ hai trở đi có dấu cách ở đầu `text`; đặt `pageBreakAfter: true` ở cuối mỗi cụm và gọi `createTikTokStyleCaptions({ captions, combineTokensWithinMilliseconds: 10000 })`. Hiện trang có `startMs ≤ t < startMs + durationMs`, mỗi token `whiteSpace: "pre"`.
- Dạng sóng: `useAudioData(src)` ở component gốc (nó giữ render đến khi giải mã xong), rồi mỗi vạch là `visualizeAudio({ fps, frame, audioData, numberOfSamples: 32 })` ở một khung trước đó, lấy trung bình 12 dải thấp, căn bậc hai, nhân hệ số rồi kẹp về 1. Khung âm hoặc quá độ dài file thì trả 0.
- Giọng đọc chọn theo ngôn ngữ bằng một bảng các lời gọi `staticFile("<tên>/vo-vi.wav")` viết cố định, phát bằng `<Html5Audio>` trong `<Sequence from={18} layout="none">`. Mốc của mọi nhịp tính từ mảng phụ đề (số thứ tự từ trong `COPY.cue`), không gõ tay giây.
- Mọi chuỗi chuẩn hoá NFC; gõ chữ và tách tên theo grapheme bằng `Intl.Segmenter`, không dùng `split('')`. Mặt nạ của lời kêu gọi chừa 0,32em phía trên, 0,18em phía dưới, chữ ẩn bắt đầu ở 155%.
- Mọi giá trị tính từ `useCurrentFrame()`; không dùng CSS transition hay animation. Một file, một component được export; ngôn ngữ, màu nhấn và bật/tắt phụ đề là props có giá trị mặc định.

**Tự làm giọng đọc và mốc từng từ:**
1. Viết kịch bản đúng chính tả. Tạo giọng bằng TTS (ví dụ VieNeu-TTS cho tiếng Việt, Kokoro-82M cho tiếng Anh) hoặc thu âm. Nếu TTS đọc sai tên thương hiệu, đưa cho nó cách viết theo âm ("Nyip" cho "Nhịp") nhưng giữ chữ đúng trong kịch bản.
2. Lấy mốc từng từ bằng whisper.cpp: `ffmpeg -i vo-vi.wav -ar 16000 -ac 1 vi-16k.wav`, rồi `whisper-cli -m ggml-large-v3-turbo.bin -l vi -f vi-16k.wav -ml 1 -sow -ojf -of vi-words`. Mỗi đoạn trong JSON gần như là một từ, `offsets` tính bằng mili giây; bỏ các đoạn rỗng.
3. Chữ lấy từ kịch bản, chỉ mốc lấy từ Whisper. Ghép từ kịch bản với từ Whisper bằng `difflib.SequenceMatcher` trên khoá đã bỏ dấu (chữ thường, "đ" thành "d", tách NFD, bỏ dấu kết hợp và dấu câu); các cặp `replace` cùng độ dài ghép một đối một. Whisper sẽ nghe sai ("Họp" thành "Học", "Nhịp" thành "Njip").
4. Mép từ của Whisper có thể lệch vài trăm mili giây và từ cuối câu kéo vào khoảng lặng. Tìm khoảng lặng bằng `ffmpeg -af silencedetect=noise=-35dB:d=0.12`: từ trước khoảng lặng kết thúc ở đầu khoảng lặng, từ sau bắt đầu ở cuối. Trong câu, dời mép về chỗ năng lượng tụt gần nhất (chỗ ngắt của phụ âm t, c, p, ch). Trong một câu, cho từ sau bắt đầu đúng lúc từ trước kết thúc.
5. Ghi cứng kết quả thành mảng `Caption[]` trong file component.

**Kiểm tra:**
- `tsc --strict` không lỗi.
- Với mỗi mép từ, cắt âm thanh từ mép đó đến cuối câu và cho Whisper nghe lại: từ đầu tiên nghe được phải là từ đó; cắt từ đầu câu đến mép thì từ đó chưa xuất hiện.
- `ffprobe` file MP4 phải có luồng âm thanh; giọng đọc kết thúc trước khi hết video khoảng 1 giây.
- Xuất ảnh bằng `npx remotion still` giữa từng cảnh (khung 48, 168, 252) cho cả hai ngôn ngữ; soi dấu chồng ("Đức", "Dùng thử miễn phí"), phụ đề nằm trong vùng an toàn, không có chữ đè chữ khi chuyển cảnh.

**Không làm:** không dùng chữ Whisper nghe sai, không để giọng máy trông như người thật, không thêm logo thật, cửa hàng ứng dụng hay số liệu bịa, không đổi tên thương hiệu trên màn hình mà không thu lại giọng, không nhiều hơn một màu nhấn.

## English

Use Remotion (the remotion-best-practices skill) with `@remotion/transitions`, `@remotion/captions` and `@remotion/media-utils`. Make a 3-scene narrated explainer, 1920×1080, 30 fps, with its own voice-over per language, for the product {product}. Length: the longer voice plus 0.6 s at the start and about 1 s at the end, rounded up (9 s in the demo); both languages the same length.

**Inputs:** a three-sentence script per language, {script_vi} and {script_en}, one sentence per scene; voice files {voice_vi} and {voice_en} (if you have none, follow "Make your own voice-over" below); three sample action items {items}; accent colour {accent}; language {language}.

**Direction:** clear, and readable with the sound off; near-black ground (#0d0f14), dark cards and one light notes sheet, off-white type, a single accent colour. Load Be Vietnam Pro with `@remotion/google-fonts/BeVietnamPro` and `subsets: ["latin", "vietnamese"]`. Label a synthetic voice in the top corner: "Synthetic voice · sample content".

**Structure** (Vietnamese timings; the voice starts at 0.6 s):
- Scene 1, sentence 1 (0–2 s): a meeting card with three people (initials in circles). On "ends", the end-call button presses and the card turns to "Meeting ended". On the next beat ("with"), an empty notes sheet rises on the right (expo.out, 0.7 s). The card's content leaves just before the transition.
- A 14-frame `fade()`, centred on the pause after sentence 1.
- Scene 2, sentence 2 (2–6.1 s): a "{product} is listening" card with a waveform computed from the voice itself; on "writes", three items are typed out letter by letter (0.5 s each, 0.45 s apart, accent caret); on "sums", an owner chip appears next to each item.
- A 14-frame `wipe({ direction: "from-left" })`, centred on the pause after sentence 2.
- Scene 3, sentence 3 (6.1 s to the end): the brand, a 132 px call to action whose words rise out of masks as each is spoken, then a subline and an accent button; holds to the end of the Sequence.
- Throughout: a one-line caption at the bottom (box bottom at y = 1008): spoken words off-white, the current word in the accent colour, upcoming words at 42%.

**Build:**
- The three scenes go in a `<TransitionSeries>`. Get scene starts `s2`, `s3` from the cut times minus half a transition; scene 1 lasts `s2 + T`, scene 2 `s3 - s2 + T`, the last scene `durationInFrames - s3`, so a longer Sequence holds the last scene longer. Give each scene its own opaque ground, or the wipe shows the old scene underneath.
- Inside a `TransitionSeries.Sequence`, `useCurrentFrame()` counts from the scene's start: pass the scene's start in to get video time, and count exits back from the scene's `useVideoConfig().durationInFrames`.
- Captions are a static `Caption[]` (`text`, `startMs`, `endMs`, `timestampMs`, `confidence`), every word after the first with a leading space in `text`; set `pageBreakAfter: true` at the end of each phrase and call `createTikTokStyleCaptions({ captions, combineTokensWithinMilliseconds: 10000 })`. Show the page with `startMs ≤ t < startMs + durationMs`, each token with `whiteSpace: "pre"`.
- Waveform: `useAudioData(src)` in the root component (it holds the render until the file is decoded), then each bar is `visualizeAudio({ fps, frame, audioData, numberOfSamples: 32 })` at an earlier frame: mean of the 12 lowest bands, square root, times a gain, clamped to 1. Return 0 for negative frames or frames past the end of the file.
- Pick the voice by language from a table of literal `staticFile("<name>/vo-en.wav")` calls; play it with `<Html5Audio>` inside `<Sequence from={18} layout="none">`. Derive every beat from the caption array (word indices in `COPY.cue`), never from hand-typed seconds.
- NFC-normalise every string; type letters and take initials by grapheme with `Intl.Segmenter`, never `split('')`. The call-to-action masks leave 0.32em above and 0.18em below; hidden words start at 155%.
- Every value comes from `useCurrentFrame()`; no CSS transitions or animations. One file, one exported component; language, accent and captions on/off are props with defaults.

**Make your own voice-over and timings:**
1. Write the correctly spelled script. Generate the voice with a TTS (for example VieNeu-TTS for Vietnamese, Kokoro-82M for English) or record it. If the TTS mispronounces the brand, feed it a phonetic spelling ("Nyip" for "Nhịp") but keep the real spelling in the script.
2. Get word timings with whisper.cpp: `ffmpeg -i vo-en.wav -ar 16000 -ac 1 en-16k.wav`, then `whisper-cli -m ggml-large-v3-turbo.bin -l en -f en-16k.wav -ml 1 -sow -ojf -of en-words`. Each JSON segment is roughly one word, `offsets` in ms; drop the empty segments.
3. The text comes from the script; only the timings come from Whisper. Match script words to Whisper words with `difflib.SequenceMatcher` on tone-stripped keys (lowercase, "đ" to "d", NFD, drop combining marks and punctuation); `replace` runs of equal length pair up one to one. Whisper will mishear ("Họp" as "Học", "Nhịp" as "Njip").
4. Whisper's word edges can be a few hundred ms off, and a sentence's last word stretches into the pause. Find pauses with `ffmpeg -af silencedetect=noise=-35dB:d=0.12`: the word before a pause ends where it starts, the word after starts where it ends. Mid-sentence, move each edge to the nearest energy dip (the closure of t, k, p, ch). Within a sentence, start each word where the previous one ends.
5. Bake the result into the component as a `Caption[]` array.

**Check:**
- `tsc --strict` passes.
- For each word edge, cut the audio from that edge to the end of the sentence and transcribe it again: the first word heard must be that word; cut from the sentence start to the edge and the word must not appear yet.
- `ffprobe` the MP4: it has an audio stream; the voice ends about 1 s before the video does.
- Export stills with `npx remotion still` in the middle of each scene (frames 48, 168, 252) for both languages; inspect stacked marks ("Đức", "Dùng thử miễn phí"), captions inside the safe area, and no text over text during transitions.

**Don't:** no text from Whisper's mishearings, never pass a synthetic voice off as a real person, no real logos, app-store badges or invented figures, don't change the on-screen brand without re-recording the voice, no more than one accent colour.
