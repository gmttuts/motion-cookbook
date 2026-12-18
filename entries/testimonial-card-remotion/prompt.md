# Testimonial card (Remotion) — remix prompt

Dán một trong hai bản dưới đây cho agent của bạn. Prompt làm ra một video *tương tự*; muốn đúng từng khung hình thì dùng thư mục `demo/`.
Paste one of the two versions into your agent. The prompt makes something *like* the demo; for the exact frames use `demo/`.

## Tiếng Việt

Dùng Remotion (skill remotion-best-practices). Làm một component thẻ cảm nhận khách hàng 6 giây, 1920×1080, 30 fps, cho sản phẩm {product}.

**Đầu vào:** câu trích dẫn "{quote}" (tối đa ba dòng, khoảng 120 ký tự), tên "{name}", vai trò "{role}", số sao {stars}, màu nhấn {accent}, ngôn ngữ {language}.

**Hướng:** sáng, ấm, tin cậy; nền màu giấy (#ece6dc), thẻ trắng bo góc 36 px có bóng mềm, chữ gần đen, một màu nhấn duy nhất. Font Be Vietnam Pro nạp bằng `@remotion/google-fonts/BeVietnamPro` với `subsets: ["latin", "vietnamese"]`. Không dùng ảnh người.

**Cấu trúc:**
- 0 s: thẻ rộng 1440 px, cao theo câu trích dẫn, đã nằm giữa khung (khung đầu là ảnh thu nhỏ).
- 0,15 s: dấu ngoặc kép lớn (260 px, màu nhấn) phóng từ 0,6 lên 1 trong 0,8 s (expo.out).
- 0,4 s: câu trích dẫn 60 px, đậm 600, hiện từng từ: mờ 8 px và trong suốt sang rõ, mỗi từ 0,45 s (power3.out), cách nhau 0,075 s. Dấu đóng ngoặc màu nhấn dính vào từ cuối.
- 2,15 s: ảnh đại diện tròn 104 px, nền màu nhấn, chữ viết tắt trắng; tên (38 px, đậm 800) và vai trò (28 px) trượt vào từ trái.
- 2,55 s: năm sao SVG đổi từ xám nhạt sang màu nhấn (`interpolateColors`), cách nhau 0,12 s.
- 0,55 s trước khi hết (`useVideoConfig().durationInFrames`): cả thẻ trượt lên 30 px và mờ đi (power2.in).

**Dựng:**
- Chuẩn hoá mọi chuỗi về NFC, kể cả tên đưa vào bằng prop.
- Chữ viết tắt: grapheme đầu của họ và của tên (dùng `Intl.Segmenter`), rồi bỏ dấu thanh (huyền, sắc, hỏi, ngã, nặng) nhưng giữ Đ, Ơ, Ư, Ă, Â. "Đỗ Ngọc Ánh" thành "ĐA"; để nguyên "ĐÁ" thì đọc thành chữ "đá".
- Tách từ chỉ để tạo hiệu ứng; mỗi từ là một `inline-block` (transform và filter không áp lên phần tử inline); khoảng trắng không tính vào nhịp xuất hiện.
- Góc thẻ có nhãn "Nội dung mẫu" cỡ 28 px khi lời nhận xét là mẫu. Chỉ bỏ nhãn khi có lời nhận xét thật và người nói đã đồng ý.
- Mọi giá trị tính từ `useCurrentFrame()` qua `interpolate()`; không dùng CSS transition hay animation.
- Một file, một component được export; tên, ngôn ngữ và màu nhấn là props có giá trị mặc định.

**Kiểm tra:**
- `tsc --strict` không lỗi.
- Xuất ảnh bằng `npx remotion still` ở khung 36, 108 và 150; soi dấu chồng trên chữ hoa (Ỗ, Ấ) và dấu nặng dưới dòng.

**Không làm:** không dùng ảnh người thật hay ảnh stock, không logo hay huy hiệu cửa hàng thật, không bịa lời khen rồi trình bày như thật, không cho sao nảy hay xoay.

## English

Use Remotion (the remotion-best-practices skill). Make a 6-second customer testimonial card component, 1920×1080, 30 fps, for the product {product}.

**Inputs:** quote "{quote}" (three lines at most, about 120 characters), name "{name}", role "{role}", star count {stars}, accent colour {accent}, language {language}.

**Direction:** light, warm, trustworthy; a paper-coloured ground (#ece6dc), a white card with 36 px corners and a soft shadow, near-black type, a single accent colour. Load Be Vietnam Pro with `@remotion/google-fonts/BeVietnamPro` and `subsets: ["latin", "vietnamese"]`. No photos of people.

**Structure:**
- 0 s: the 1440 px wide card, as tall as its quote needs, is already centred (the first frame is the thumbnail).
- 0.15 s: a large quotation mark (260 px, accent) scales from 0.6 to 1 over 0.8 s (expo.out).
- 0.4 s: the 60 px, weight 600 quote resolves word by word from an 8 px blur and zero opacity, 0.45 s per word (power3.out), 0.075 s apart. An accent closing mark rides on the last word.
- 2.15 s: a 104 px round avatar in the accent colour with white initials; the name (38 px, weight 800) and role (28 px) slide in from the left.
- 2.55 s: five SVG stars turn from light grey to the accent colour (`interpolateColors`), 0.12 s apart.
- 0.55 s before the end (`useVideoConfig().durationInFrames`): the card lifts 30 px and fades out (power2.in).

**Build:**
- NFC-normalise every string, including the name prop.
- Initials: the first grapheme of the family and given name (with `Intl.Segmenter`), then drop tone marks (grave, acute, hook, tilde, dot below) but keep Đ, Ơ, Ư, Ă, Â. "Đỗ Ngọc Ánh" becomes "ĐA"; left as "ĐÁ" it reads as the word "đá" (stone).
- Split words only for the animation; make each word an `inline-block` (transforms and filters do not apply to inline elements); whitespace does not count in the stagger.
- Put a 28 px "Sample content" tag in the card's corner when the quote is a sample. Remove it only for a real quote whose speaker agreed.
- Every value comes from `useCurrentFrame()` through `interpolate()`; no CSS transitions or animations.
- One file, one exported component; name, language and accent are props with defaults.

**Check:**
- `tsc --strict` passes.
- Export stills with `npx remotion still` at frames 36, 108 and 150; inspect stacked marks on capitals (Ỗ, Ấ) and the dot below.

**Don't:** no photos of real people or stock photos, no real logos or store badges, no invented praise presented as real, no bouncing or spinning stars.
