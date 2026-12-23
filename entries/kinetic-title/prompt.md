# Kinetic title — remix prompt

Dán một trong hai bản dưới đây cho agent của bạn. Prompt làm ra một video *tương tự*; muốn đúng từng khung hình thì dùng thư mục `demo/`.
Paste one of the two versions into your agent. The prompt makes something *like* the demo; for the exact frames use `demo/`.

## Tiếng Việt

Dùng skill HyperFrames. Làm một thẻ tiêu đề 6 giây, 1920×1080, 30 fps, cho sản phẩm {product}.

**Đầu vào:** tên sản phẩm "{product}", câu giới thiệu "{tagline}", màu nhấn {accent}, ngôn ngữ {language}.

**Hướng:** tối giản, tự tin; nền gần đen (#0d0f14), chữ trắng ngà, một màu nhấn duy nhất. Font Be Vietnam Pro đi kèm file (có bộ chữ tiếng Việt).

**Cấu trúc:**
- 0 s: dòng nhỏ viết hoa "Ra mắt", màu nhấn, đã có sẵn từ khung hình đầu, để video không mở bằng màn trống.
- 0,05 s: tên sản phẩm cỡ 220 px, đậm 800, trồi lên từ mặt nạ từng chữ, mỗi chữ 0,9 s (expo.out), cách nhau 0,045 s.
- 0,85 s: gạch màu nhấn 520×14 px quét từ trái sang (power4.out).
- 1,15 s: câu giới thiệu 54 px hiện theo từng từ.
- 3,3 s: gạch chạy ra bên phải (0,5 s, power2.in) rồi quét vào lại từ trái (0,8 s, power4.out), để đoạn giữ không đứng im.
- 5,3 s: cả khối trượt lên 60 px và mờ đi.
- Suốt video: một quầng sáng màu nhấn trôi chậm sau chữ.

**Dựng:**
- Chuẩn hoá mọi chuỗi về NFC.
- Tách chữ bằng `Intl.Segmenter` theo grapheme, không dùng `split('')`.
- Mặt nạ `overflow: hidden` chừa `padding-top: 0.32em` để dấu của chữ hoa không bị cắt.
- Tên sản phẩm, ngôn ngữ và màu nhấn là biến của composition.

**Kiểm tra:**
- Chạy `npx hyperframes check`, không được có `text_box_overflow`.
- Xuất ảnh ở 0,9 s, 3 s, 4,8 s và soi dấu tiếng Việt trên chữ hoa.

**Không làm:** không lắc hay phóng to cả khung, không nhiều hơn một màu nhấn, không thêm logo giả hay số liệu bịa.

## English

Use the HyperFrames skill. Make a 6-second title card, 1920×1080, 30 fps, for the product {product}.

**Inputs:** product name "{product}", tagline "{tagline}", accent colour {accent}, language {language}.

**Direction:** minimal and confident; near-black ground (#0d0f14), off-white type, a single accent colour. Ship Be Vietnam Pro as font files (it covers Vietnamese).

**Structure:**
- 0 s: a small uppercase "Introducing" line in the accent colour is already there in the first frame, so the video never opens on an empty screen.
- 0.05 s: the product name, 220 px, weight 800, rises out of a mask letter by letter, 0.9 s each (expo.out), 0.045 s apart.
- 0.85 s: a 520×14 px accent bar sweeps in from the left (power4.out).
- 1.15 s: the 54 px tagline appears word by word.
- 3.3 s: the bar leaves to the right (0.5 s, power2.in) and sweeps in from the left again (0.8 s, power4.out), so the hold does not freeze.
- 5.3 s: the whole block lifts 60 px and fades out.
- Throughout: a soft accent glow drifts slowly behind the type.

**Build:**
- NFC-normalise every string.
- Split letters into graphemes with `Intl.Segmenter`, never `split('')`.
- Give the `overflow: hidden` mask `padding-top: 0.32em` so accents on capitals are never clipped.
- Product name, language and accent are composition variables.

**Check:**
- Run `npx hyperframes check` with no `text_box_overflow`.
- Export stills at 0.9 s, 3 s and 4.8 s and inspect accents on capitals.

**Don't:** no whole-frame shake or zoom, no more than one accent colour, no fake logos or invented numbers.
