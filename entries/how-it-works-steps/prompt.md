# How it works: three steps — remix prompt

Dán một trong hai bản dưới đây cho agent của bạn. Prompt làm ra một video *tương tự*; muốn đúng từng khung hình thì dùng thư mục `demo/`.
Paste one of the two versions into your agent. The prompt makes something *like* the demo; for the exact frames use `demo/`.

## Tiếng Việt

Dùng skill HyperFrames. Làm một cảnh "cách hoạt động" gồm ba bước, 7 giây, 1920×1080, 30 fps, cho sản phẩm {product}.

**Đầu vào:** dòng nhỏ "{eyebrow}", tiêu đề "{headline}", ba bước {step_1}, {step_2}, {step_3} (mỗi bước một tên ngắn và một câu mô tả), màu nhấn {accent}, ngôn ngữ {language}.

**Hướng:** gọn, rõ ràng, kiểu video sản phẩm.
- Nền gần đen (#0d0f14), chữ trắng ngà, mô tả xám nhạt, một màu nhấn duy nhất.
- Nền phẳng, không quầng sáng: quầng màu cam trên nền xanh đen dễ lộ vệt dải màu (banding) khi nén video.
- Font Be Vietnam Pro đi kèm file (có bộ chữ tiếng Việt).

**Cấu trúc:**
- Bố cục: dòng nhỏ viết hoa 30 px màu nhấn, tiêu đề 84 px đậm 800; bên dưới là ba cột rộng 480 px, cách nhau 96 px. Đầu mỗi cột là một huy hiệu tròn 96 px; một đường 4 px nối tâm ba huy hiệu.
- Dưới huy hiệu: tên bước 48 px đậm 800, mô tả 30 px.
- 0 s: dòng nhỏ, rãnh mờ (trắng 12%) và ba vòng tròn trống đã có sẵn, để khung đầu không trống và người xem thấy trước có ba chặng; rãnh sáng dần từ 50% lên 100% trong 1 s.
- 0,12 s: tiêu đề trồi lên từ mặt nạ theo từng từ, tên sản phẩm mang màu nhấn.
- 0,9 s: huy hiệu 1 bật lên (scale 0 → 1, 0,55 s, back.out(1.7)); tên bước trồi lên từng chữ cái, cách nhau 0,025 s; mô tả hiện ra.
- 1,5 s: đoạn đường màu nhấn tự vẽ từ mép huy hiệu 1 tới mép vòng 2 (0,65 s, power2.inOut). Huy hiệu 2 bật lên khoảng 0,12 s trước khi đường chạm tới, rồi chữ của bước 2.
- 2,7 s: tương tự cho bước 3.
- Từ khoảng 4,3 s: cả ba bước đứng yên đến hết. Đây là khung ảnh bìa.

**Dựng:**
- Chuẩn hoá mọi chuỗi về NFC.
- Tách tên bước bằng `Intl.Segmenter(lang, { granularity: "grapheme" })`, không dùng `split('')`: "Ấ" và "ị" phải đi cùng dấu của chúng.
- Mặt nạ `overflow: hidden` của tên bước chừa `padding: 0.32em 0 0.18em` (bù bằng margin âm) để dấu chồng (Ấ, Ớ) và dấu nặng (ị, ẹ) không bị cắt.
- Vị trí ẩn ban đầu của chữ trong mặt nạ là `yPercent: 150`, không phải khoảng 115: dấu chồng của "Ấ" nằm cao hơn hộp dòng khoảng 0,3 em, đẩy ít quá thì dấu lộ ra trong mặt nạ ngay từ khung đầu.
- Mỗi đoạn nối là một khối riêng đặt giữa hai huy hiệu, chạy bằng `scaleX` với `transform-origin` bên trái, để đường luôn dừng đúng mép vòng tròn.
- Câu mô tả cuối phải ở trên màn hình ít nhất khoảng 3,3 giây (tiếng Việt nhiều tiếng hơn tiếng Anh, nên cần giữ lâu hơn).
- Ngôn ngữ và màu nhấn là biến của composition; chữ nằm trong một bảng `COPY = { vi, en }`.

**Kiểm tra:**
- `npx hyperframes check` không có lỗi và không có `line_unread`.
- Xuất ảnh ở 2 s, 4,6 s, 6,8 s: soi dấu trên "Ấn", dấu nặng ở "Nhịp", "nhẹ", và xem đường có dừng đúng mép huy hiệu không.

**Không làm:** không cho huy hiệu nhấp nháy hay phập phồng sau khi đã bật lên, không dùng vòng sóng lan ra, không mũi tên giữa các bước (đường kẻ đã đủ), không dùng hơn một màu nhấn.

## English

Use the HyperFrames skill. Make a 7-second "how it works" scene in three steps, 1920×1080, 30 fps, for the product {product}.

**Inputs:** small line "{eyebrow}", headline "{headline}", three steps {step_1}, {step_2}, {step_3} (each a short name plus one line of description), accent colour {accent}, language {language}.

**Direction:** clean and clear, product-video style.
- Near-black ground (#0d0f14), off-white type, light grey descriptions, a single accent colour.
- A flat ground, no glow: an orange glow over blue-black shows banding rings once the video is compressed.
- Ship Be Vietnam Pro as font files (it covers Vietnamese).

**Structure:**
- Layout: a 30 px uppercase small line in the accent colour and an 84 px weight-800 headline; below, three 480 px columns, 96 px apart. Each column starts with a 96 px round badge; a 4 px line joins the three badge centres.
- Under each badge: the step name at 48 px weight 800 and the description at 30 px.
- 0 s: the small line, a faint track (12% white) and three empty rings are already there, so the first frame is never empty and the viewer sees the three stops ahead; the track brightens from 50% to 100% over 1 s.
- 0.12 s: the headline rises out of a mask word by word, the product name in the accent colour.
- 0.9 s: badge 1 pops (scale 0 → 1, 0.55 s, back.out(1.7)); the step name rises letter by letter, 0.025 s apart; the description fades up.
- 1.5 s: an accent segment draws from badge 1's edge to ring 2's edge (0.65 s, power2.inOut). Badge 2 pops about 0.12 s before the line lands, then step 2's text.
- 2.7 s: the same for step 3.
- From about 4.3 s: all three steps hold still to the end. This is the poster frame.

**Build:**
- NFC-normalise every string.
- Split step names with `Intl.Segmenter(lang, { granularity: "grapheme" })`, never `split('')`: "Ấ" and "ị" must travel with their marks.
- Give the step names' `overflow: hidden` mask `padding: 0.32em 0 0.18em` (offset with negative margins) so stacked marks (Ấ, Ớ) and the dot below (ị, ẹ) are never clipped.
- Start hidden letters at `yPercent: 150`, not about 115: the stacked mark on "Ấ" sits about 0.3 em above the line box, and a shorter push leaves it peeking inside the mask from the first frame.
- Each connector is its own block between two badges, drawn with `scaleX` from a left `transform-origin`, so the line always stops at a ring's edge.
- The last description must stay on screen for at least about 3.3 seconds (Vietnamese has more syllable-words than English, so it needs the longer hold).
- Language and accent are composition variables; copy lives in a `COPY = { vi, en }` table.

**Check:**
- `npx hyperframes check` with no errors and no `line_unread`.
- Export stills at 2 s, 4.6 s and 6.8 s: inspect the marks on "Ấn", the dot below in "Nhịp" and "nhẹ", and whether the line stops exactly at each badge's edge.

**Don't:** no blinking or pulsing badges after they pop, no ripple rings, no arrows between steps (the line is enough), no more than one accent colour.
