# Feature trio (Remotion) — remix prompt

Dán một trong hai bản dưới đây cho agent của bạn. Prompt làm ra một video *tương tự*; muốn đúng từng khung hình thì dùng thư mục `demo/`.
Paste one of the two versions into your agent. The prompt makes something *like* the demo; for the exact frames use `demo/`.

## Tiếng Việt

Dùng Remotion (skill remotion-best-practices). Làm một component giới thiệu ba tính năng, 7 giây, 1920×1080, 30 fps, cho sản phẩm {product}.

**Đầu vào:** dòng nhỏ "{eyebrow}", tiêu đề "{headline}", ba tính năng {feature_1}, {feature_2}, {feature_3} (mỗi cái một tên ngắn và một câu mô tả), ba biểu tượng dạng nét {icons}, màu nhấn {accent}, ngôn ngữ {language}.

**Hướng:** gọn, tự tin, kiểu video sản phẩm.
- Nền gần đen (#0d0f14), chữ trắng ngà, mô tả xám nhạt, một màu nhấn duy nhất.
- Một quầng sáng màu nhấn mờ ở góc trên trái, trôi chậm suốt Sequence.
- Font Be Vietnam Pro nạp bằng `@remotion/google-fonts/BeVietnamPro` với `subsets: ["latin", "vietnamese"]`.

**Cấu trúc:**
- Bố cục: dòng nhỏ viết hoa 30 px màu nhấn, tiêu đề 76 px đậm 800 một dòng, rồi một hàng ba thẻ bằng nhau cách nhau 40 px, chiếm khoảng 1680 px chiều ngang.
- Mỗi thẻ: nền trắng 3,5%, viền trắng 8%, bo 28 px; ô biểu tượng 104 px nền màu nhấn 14%, biểu tượng nét 60 px; tên tính năng 40 px đậm 800; mô tả 30 px.
- 0 s: dòng nhỏ đã nằm sẵn, để khung đầu không trống.
- 0,12 s: tiêu đề trồi lên từ mặt nạ theo từng từ, cách nhau 0,05 s; tên sản phẩm trong tiêu đề mang màu nhấn.
- 0,9 s, 1,9 s, 2,9 s: từng thẻ đáp xuống (y 56 → 0, mờ → rõ, 0,9 s expo.out). Ngay sau đó các nét biểu tượng tự vẽ (0,9 s power2.inOut, mỗi nét cách 0,12 s), tên trồi lên từ mặt nạ, mô tả hiện ra.
- Từ khoảng 4 s: cả ba thẻ đứng yên đến hết Sequence. Đây là khung ảnh bìa.

**Dựng:**
- Chuẩn hoá mọi chuỗi về NFC.
- Vẽ nét: mỗi hình SVG mang độ dài nét của nó (đo một lần bằng `getTotalLength()`, làm tròn lên rồi cộng 1, ghi thẳng vào mảng biểu tượng); đặt `strokeDasharray` bằng độ dài đó và cho `strokeDashoffset` chạy từ độ dài về 0. Không đo trong lúc render: mỗi khung phải tính được chỉ từ `useCurrentFrame()`.
- Mặt nạ `overflow: hidden` của tên và tiêu đề chừa `padding: 0.32em 0 0.18em` (bù bằng margin âm) để dấu chồng (Ể, Ổ, Ậ) và dấu nặng (ị, ạ) không bị cắt.
- Chữ nằm chờ trong mặt nạ ở `translateY(150%)`: đẩy ít hơn (khoảng 115%) thì dấu chồng trên chữ hoa lộ ra trước khi chữ trồi lên. Từng từ của tiêu đề là `display: inline-block` để transform có tác dụng.
- Câu mô tả cuối cùng phải ở trên màn hình ít nhất khoảng 3,5 giây.
- Mọi giá trị tính từ `useCurrentFrame()` qua `interpolate()` và các hàm easing viết lại theo GSAP; không dùng CSS transition hay animation.
- Một file, một component được export; ngôn ngữ và màu nhấn là props có giá trị mặc định; chữ nằm trong một bảng `COPY = { vi, en }`.

**Kiểm tra:**
- `tsc --strict` không lỗi.
- Xuất ảnh bằng `npx remotion still` ở khung 56, 138 và 204: soi dấu trên chữ hoa ở dòng nhỏ, dấu nặng ở tên tính năng, và xem mô tả có tràn khỏi thẻ không.

**Không làm:** không lật hay xoay thẻ, không nảy, không cho thẻ lơ lửng hay phập phồng sau khi đã đứng, không dùng hơn một màu nhấn, không thêm logo của ứng dụng có thật.

## English

Use Remotion (the remotion-best-practices skill). Make a 7-second three-feature scene component, 1920×1080, 30 fps, for the product {product}.

**Inputs:** small line "{eyebrow}", headline "{headline}", three features {feature_1}, {feature_2}, {feature_3} (each a short name plus one line of description), three line icons {icons}, accent colour {accent}, language {language}.

**Direction:** clean and confident, product-video style.
- Near-black ground (#0d0f14), off-white type, light grey descriptions, a single accent colour.
- A soft accent glow at the top left that drifts slowly for the whole Sequence.
- Load Be Vietnam Pro with `@remotion/google-fonts/BeVietnamPro` and `subsets: ["latin", "vietnamese"]`.

**Structure:**
- Layout: a 30 px uppercase small line in the accent colour, a one-line 76 px weight-800 headline, then a row of three equal cards 40 px apart, about 1680 px wide in total.
- Each card: 3.5% white fill, 8% white border, 28 px radius; a 104 px icon tile in 14% accent with a 60 px line icon; the feature name at 40 px weight 800; the description at 30 px.
- 0 s: the small line is already in place, so the first frame is never empty.
- 0.12 s: the headline rises out of a mask word by word, 0.05 s apart; the product name in it takes the accent colour.
- 0.9 s, 1.9 s, 2.9 s: each card lands (y 56 → 0, fade in, 0.9 s expo.out). Right after, its icon strokes draw themselves (0.9 s power2.inOut, strokes 0.12 s apart), the name rises out of its mask and the description fades up.
- From about 4 s: all three cards hold still to the end of the Sequence. This is the poster frame.

**Build:**
- NFC-normalise every string.
- Stroke drawing: each SVG shape carries its stroke length (measured once with `getTotalLength()`, rounded up plus 1, written into the icon array); set `strokeDasharray` to that length and run `strokeDashoffset` from the length to 0. Don't measure while rendering: every frame must follow from `useCurrentFrame()` alone.
- Give the `overflow: hidden` masks of the names and headline `padding: 0.32em 0 0.18em` (offset with negative margins) so stacked marks (Ể, Ổ, Ậ) and the dot below (ị, ạ) are never clipped.
- Hidden text waits at `translateY(150%)`: a shorter push (about 115%) lets stacked marks on capitals peek out before the text rises. Each headline word is `display: inline-block` so its transform applies.
- The last description must stay on screen for at least about 3.5 seconds.
- Every value comes from `useCurrentFrame()` through `interpolate()` and GSAP-style easing functions; no CSS transitions or animations.
- One file, one exported component; language and accent are props with defaults; copy lives in a `COPY = { vi, en }` table.

**Check:**
- `tsc --strict` passes.
- Export stills with `npx remotion still` at frames 56, 138 and 204: inspect the marks on the uppercase small line, the dot below in the feature names, and whether any description spills out of its card.

**Don't:** no flipping or rotating cards, no bounce, no floating or pulsing once a card has landed, no more than one accent colour, no logos of real apps.
