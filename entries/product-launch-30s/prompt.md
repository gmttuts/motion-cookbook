# 30-second product launch film — remix prompt

Dán một trong hai bản dưới đây cho agent của bạn. Prompt làm ra một phim *tương tự* cho sản phẩm của bạn; muốn đúng từng khung hình thì dùng thư mục `demo/`.
Paste one of the two versions into your agent. The prompt makes a film *like* the demo for your product; for the exact frames use `demo/`.

## Tiếng Việt

Dùng skill HyperFrames. Làm một phim ra mắt khoảng 30 giây, 1920×1080, 30 fps, cho {product}: vấn đề → sản phẩm xuất hiện → ba tính năng trên giao diện → một con số → màn kết.

**Đầu vào:**
- Tên sản phẩm {product}, màu nhấn {accent}, địa chỉ web {url}, ngôn ngữ {language} (vi hoặc en, hoặc cả hai từ một composition).
- Câu vấn đề hai dòng "{problem_line_1}" / "{problem_line_2}" và 6–9 mẩu "lộn xộn" người xem nhận ra ngay ({scraps}).
- Câu giới thiệu ngắn "{tagline}".
- Ba tính năng nối thành một việc thật, mỗi cái một tiêu đề ≤ 6 từ: {feature_1}, {feature_2}, {feature_3}.
- Một dữ liệu mẫu đi xuyên suốt phim (ở demo: một câu nói trong cuộc họp) "{sample}".
- Một con số {number} có nguồn {source}, hoặc ghi rõ "Số liệu minh hoạ".
- Lời kêu gọi "{cta}".

**Hướng:**
- Một phim có cốt truyện, không phải danh sách tính năng. Mỗi cảnh vào qua một vật đang có trên màn hình; không mờ chồng giữa các cảnh.
- Hai thế giới: nền tối (#0d0f14) cho vấn đề, giới thiệu, con số và màn kết; sân khấu sáng (#f3f0e9, thẻ trắng bo 36 px) cho giao diện sản phẩm.
- Một màu nhấn, dùng tiết kiệm: biểu tượng, sóng âm, cụm được đánh dấu, con số, từ nhấn ở màn kết. Không đặt chữ màu nhấn trên nền sáng (thiếu tương phản).
- Font Be Vietnam Pro 400/600/800 đi kèm file. Tiêu đề 84–120 px; chữ nhỏ nhất 30 px, kể cả trong giao diện.
- Giao diện là của sản phẩm thật nếu có (ảnh chụp, Figma); nếu dựng bằng HTML thì phóng khoảng 1,7 lần cỡ thật để đọc được, không nghiêng 3D, không thêm nút không có thật.

**Cấu trúc** (thời gian cho bản tiếng Việt; câu tiếng Việt cần thời gian đọc gấp đôi tiếng Anh):
- 0–4,3 s · Vấn đề: khung 0 đã có ba mẩu ghi chú. Dòng 1 (72 px, xám) trồi khỏi mặt nạ từ 0,15 s, dòng 2 (92 px) từ 1,05 s. Sáu mẩu nữa rơi xuống chồng lên nhau từ 1,2 đến 3,2 s.
- 4,25–4,85 s · Chuyển 1 (hội tụ): chữ mờ đi từng từ; mọi mẩu bị hút vào tâm khung (power3.in, thu còn 8 %, blur 6 px).
- 4,7–8 s · Giới thiệu: biểu tượng bật ra từ tâm (back.out), đi lên; tên sản phẩm trồi lên theo grapheme; câu giới thiệu hiện rõ từng từ (blur 8 → 0).
- 8–8,6 s · Chuyển 2 (vật thành nút): tên và câu mờ đi, biểu tượng bay xuống chỗ nút ghi âm của cảnh sau và thu bằng nút; 8,6 s màn hình sáng mở ra từ nút bằng `clip-path: circle()` (0,42 s, power2.in).
- 8,95–13 s · Tính năng 1: tiêu đề bên trái; bên phải giao diện làm hành động (bấm ghi 9,7 s, sóng âm chạy, bấm dừng 12,9 s).
- 13–17,2 s · Chuyển 3 (gập) + tính năng 2: thẻ lớn gập thành một dòng, thẻ kết quả trồi lên dưới nó; kết quả gõ ra từng grapheme (13,75–16,35 s), chỗ sản phẩm "sửa" (dấu câu, chữ hoa) loé màu nhấn rồi tắt.
- 17,25–22,2 s · Tính năng 3: kết quả lên trên, một thẻ mới trồi lên dưới; hai cụm trong kết quả sáng lên và rơi xuống thành hai dòng (18,35 và 19 s). Giữ yên đến 22,2 s: đây là ảnh bìa.
- 22,25–26,1 s · Chuyển 4 (quất) + con số: thế giới sáng quất sang trái (0,4 s, power3.in, blur 18 px), cảnh tối lao vào từ phải (expo.out, blur 16 → 0); con số đếm lên trong 1,2 s; câu giải thích; nhãn minh hoạ.
- 26,15–30 s · Chuyển 5 (đổi mờ trên cùng sân khấu) + màn kết: con số mờ đi; biểu tượng được rót đầy màu từ dưới lên; tên; lời kêu gọi trồi lên theo từng từ; địa chỉ web. Giữ yên ít nhất 1,8 s.

**Dựng:**
- Một composition, một timeline GSAP dừng sẵn. Mỗi cảnh là một `<section class="clip">` có `data-start`, `data-duration`, `data-track-index` (Studio hiện mỗi cảnh một làn); tween các phần tử con, không tween chính section. Mọi mốc thời gian để trong một bảng `T`.
- Chuẩn hoá NFC mọi chuỗi, kể cả biến. Tách chữ bằng `Intl.Segmenter(lang, { granularity: "grapheme" })`, không dùng `split("")`.
- Mặt nạ chữ chừa 0,32 em phía trên và 0,22 em phía dưới, 0,08 em hai bên; chữ ẩn bắt đầu từ `yPercent: 155`. Thêm `word-spacing: 0.06em` cho tiêu đề đậm.
- Chữ gõ: đặt sẵn mọi grapheme (ẩn bằng opacity), mỗi từ trong một span `nowrap`, rồi hiện dần; dòng không bao giờ nhảy.
- Sóng âm và mọi chuyển động "ngẫu nhiên" là hàm của thời gian timeline qua hàm băm có seed.
- Con số qua `Intl.NumberFormat(lang)`: vi 3,5, en 3.5.
- Khối cài vào dự án khác: chỉ gọi root qua `[data-composition-id="main"]`, biến CSS đặt trên root và inner root, tween qua `gsap.utils.selector(ROOT)`.
- Không có âm thanh trong demo; phim thật nên có nhạc nền và tiếng động ở các cú bấm và chuyển cảnh.

**Kiểm tra:**
- `npx hyperframes check`: không lỗi; `line_unread` không được còn (kéo dài cảnh thay vì rút chữ). `film_silent` chỉ giữ nếu cố ý.
- Xuất khung mỗi 0,5 s cho cả vi và en, và mỗi 0,08 s quanh năm chỗ chuyển cảnh. Soi: khung 0 không trống, chữ không bị cắt lúc đang đọc, không có chữ ẩn ló ra khỏi mặt nạ ở khung đầu của mỗi lần hiện, bản tiếng Anh không tràn cột.
- Phóng to dấu trong "Chốt lịch", "mẩu", "Sáu", "Năm", "đủ dấu".

**Không làm:** không mở đầu bằng logo hay "Giới thiệu", không ba thẻ tính năng xếp hàng, không mờ chồng giữa các cảnh, không hạt bay làm nền (quầng sáng nếu có thì thật nhạt), không số liệu bịa mà không ghi "minh hoạ", không logo hay người thật, không chữ tiếp tục trôi sau khi đã đứng.

## English

Use the HyperFrames skill. Make a launch film of about 30 seconds, 1920×1080, 30 fps, for {product}: problem → product reveal → three features in the UI → one number → end card.

**Inputs:**
- Product name {product}, accent colour {accent}, URL {url}, language {language} (vi or en, or both from one composition).
- A two-line problem "{problem_line_1}" / "{problem_line_2}" and 6–9 "mess" scraps your viewers recognise at once ({scraps}).
- A short tagline "{tagline}".
- Three features that chain into one real task, each with a title of 6 words or fewer: {feature_1}, {feature_2}, {feature_3}.
- One piece of sample data that travels through the film (in the demo: one sentence said in a meeting) "{sample}".
- One number {number} with its source {source}, or clearly labelled "Illustrative figure".
- A call to action "{cta}".

**Direction:**
- A film with a story, not a feature list. Each scene enters through something already on screen; scenes never crossfade.
- Two worlds: a dark ground (#0d0f14) for the problem, reveal, number and end card; a light stage (#f3f0e9, white cards with 36 px corners) for the product UI.
- One accent colour, rationed: the mark, the waveform, highlighted phrases, the number, the accent word on the end card. No accent-coloured text on the light ground (not enough contrast).
- Be Vietnam Pro 400/600/800 shipped as files. Titles 84–120 px; the smallest text 30 px, inside the UI too.
- The UI is the real product's when you have it (screenshots, Figma); if you rebuild it in HTML, show it at about 1.7× real size so it reads, never tilted in 3D, with no buttons the product doesn't have.

**Structure** (times for the Vietnamese copy; Vietnamese lines need about twice the reading time of English):
- 0–4.3 s · Problem: frame 0 already holds three scraps. Line 1 (72 px, grey) rises out of its masks from 0.15 s, line 2 (92 px) from 1.05 s. Six more scraps drop and pile up from 1.2 to 3.2 s.
- 4.25–4.85 s · Transition 1 (converge): the type blurs away word by word; every scrap is pulled into the centre of the frame (power3.in, down to 8 %, 6 px blur).
- 4.7–8 s · Reveal: the mark springs out of the centre (back.out) and moves up; the product name rises grapheme by grapheme; the tagline sharpens in word by word (blur 8 → 0).
- 8–8.6 s · Transition 2 (object becomes the button): name and tagline blur out, the mark flies to where the next scene's record button sits and shrinks to its size; at 8.6 s the light screen opens out of the button with `clip-path: circle()` (0.42 s, power2.in).
- 8.95–13 s · Feature 1: title on the left; on the right the UI performs the action (record tapped at 9.7 s, waveform runs, stop at 12.9 s).
- 13–17.2 s · Transition 3 (fold) + feature 2: the big card folds into one row and the result card rises under it; the result types out grapheme by grapheme (13.75–16.35 s), and what the product "fixes" (punctuation, capitals) flashes the accent, then settles.
- 17.25–22.2 s · Feature 3: the result moves up and a new card rises under it; two phrases in the result light up and drop in as two rows (18.35 and 19 s). Hold until 22.2 s: this is the poster.
- 22.25–26.1 s · Transition 4 (whip) + number: the light world whips off to the left (0.4 s, power3.in, 18 px blur), the dark scene flies in from the right (expo.out, blur 16 → 0); the number counts up over 1.2 s; the line; the illustrative label.
- 26.15–30 s · Transition 5 (blur swap on one stage) + end card: the number blurs out; the mark fills with colour from the bottom; the name; the call to action rises word by word; the URL. Hold at least 1.8 s.

**Build:**
- One composition, one paused GSAP timeline. Each scene is a `<section class="clip">` with `data-start`, `data-duration` and `data-track-index` (Studio shows one lane per scene); tween its children, never the section itself. Keep every beat time in one `T` table.
- NFC-normalise every string, variables included. Split text with `Intl.Segmenter(lang, { granularity: "grapheme" })`, never `split("")`.
- Masks keep 0.32 em above, 0.22 em below and 0.08 em at the sides; hidden type starts at `yPercent: 155`. Add `word-spacing: 0.06em` to heavy titles.
- Typing: lay out every grapheme first (hidden with opacity), each word in a `nowrap` span, then reveal them in turn; lines never reflow.
- The waveform and anything "random" is a function of timeline time through a seeded hash.
- The number goes through `Intl.NumberFormat(lang)`: vi 3,5, en 3.5.
- Block-safe for other projects: refer to the root only as `[data-composition-id="main"]`, set CSS variables on the root and its inner root, resolve tween targets with `gsap.utils.selector(ROOT)`.
- The demo has no sound; a real film should get a music bed and sounds on the taps and transitions.

**Check:**
- `npx hyperframes check` with no errors and no `line_unread` left (lengthen the scene rather than cut the words). Keep `film_silent` only on purpose.
- Export a frame every 0.5 s for both vi and en, and every 0.08 s around the five transitions. Look for: a non-empty frame 0, no text cut while it is being read, no hidden type peeking out of its mask on the first frame of each reveal, English not overflowing its column.
- Zoom into the marks in "Chốt lịch", "mẩu", "Sáu", "Năm", "đủ dấu".

**Don't:** no logo or "Introducing" as the opener, no row of three feature cards, no crossfades between scenes, no particle backgrounds (any glow stays faint), no invented figures without an "illustrative" label, no real logos or people, no type that keeps drifting after it lands.
