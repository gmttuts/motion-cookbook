# Kinetic title (Remotion) — remix prompt

Dán một trong hai bản dưới đây cho agent của bạn. Prompt làm ra một video *tương tự*; muốn đúng từng khung hình thì dùng thư mục `demo/`.
Paste one of the two versions into your agent. The prompt makes something *like* the demo; for the exact frames use `demo/`.

## Tiếng Việt

Dùng Remotion (skill remotion-best-practices). Làm một component thẻ tiêu đề 6 giây, 1920×1080, 30 fps, cho sản phẩm {product}.

**Đầu vào:** tên sản phẩm "{product}", câu giới thiệu "{tagline}", màu nhấn {accent}, ngôn ngữ {language}.

**Hướng:** tối giản, tự tin; nền gần đen (#0d0f14), chữ trắng ngà, một màu nhấn duy nhất. Font Be Vietnam Pro nạp bằng `@remotion/google-fonts/BeVietnamPro` với `subsets: ["latin", "vietnamese"]`.

**Cấu trúc:**
- 0 s: dòng nhỏ viết hoa "Ra mắt", màu nhấn, đã có sẵn từ khung hình đầu, để video không mở bằng màn trống.
- 0,05 s: tên sản phẩm cỡ 220 px, đậm 800, trồi lên từ mặt nạ từng chữ, mỗi chữ 0,9 s (expo.out), cách nhau 0,045 s.
- 0,85 s: gạch màu nhấn 520×14 px quét từ trái sang (power4.out).
- 1,15 s: câu giới thiệu 54 px hiện theo từng từ.
- 3,3 s: gạch chạy ra bên phải (0,5 s, power2.in) rồi quét vào lại từ trái (0,8 s, power4.out), để đoạn giữ không đứng im.
- 0,7 s trước khi hết (`useVideoConfig().durationInFrames`): cả khối trượt lên 60 px và mờ đi.
- Suốt video: một quầng sáng màu nhấn trôi chậm sau chữ.

**Dựng:**
- Chuẩn hoá mọi chuỗi về NFC.
- Tách chữ bằng `Intl.Segmenter` theo grapheme, không dùng `split('')`.
- Mặt nạ `overflow: hidden` chừa `padding-top: 0.32em` để dấu của chữ hoa không bị cắt.
- Mọi giá trị tính từ `useCurrentFrame()` qua `interpolate()`; không dùng CSS transition hay animation.
- Một file, một component được export; tên sản phẩm, ngôn ngữ và màu nhấn là props có giá trị mặc định.

**Kiểm tra:**
- `tsc --strict` không lỗi.
- Xuất ảnh bằng `npx remotion still` ở khung 27, 90, 144 và soi dấu tiếng Việt trên chữ hoa.

**Không làm:** không lắc hay phóng to cả khung, không nhiều hơn một màu nhấn, không thêm logo giả hay số liệu bịa.

## English

Use Remotion (the remotion-best-practices skill). Make a 6-second title card component, 1920×1080, 30 fps, for the product {product}.

**Inputs:** product name "{product}", tagline "{tagline}", accent colour {accent}, language {language}.

**Direction:** minimal and confident; near-black ground (#0d0f14), off-white type, a single accent colour. Load Be Vietnam Pro with `@remotion/google-fonts/BeVietnamPro` and `subsets: ["latin", "vietnamese"]`.

**Structure:**
- 0 s: a small uppercase "Introducing" line in the accent colour is already there in the first frame, so the video never opens on an empty screen.
- 0.05 s: the product name, 220 px, weight 800, rises out of a mask letter by letter, 0.9 s each (expo.out), 0.045 s apart.
- 0.85 s: a 520×14 px accent bar sweeps in from the left (power4.out).
- 1.15 s: the 54 px tagline appears word by word.
- 3.3 s: the bar leaves to the right (0.5 s, power2.in) and sweeps in from the left again (0.8 s, power4.out), so the hold does not freeze.
- 0.7 s before the end (`useVideoConfig().durationInFrames`): the whole block lifts 60 px and fades out.
- Throughout: a soft accent glow drifts slowly behind the type.

**Build:**
- NFC-normalise every string.
- Split letters into graphemes with `Intl.Segmenter`, never `split('')`.
- Give the `overflow: hidden` mask `padding-top: 0.32em` so accents on capitals are never clipped.
- Every value comes from `useCurrentFrame()` through `interpolate()`; no CSS transitions or animations.
- One file, one exported component; product name, language and accent are props with defaults.

**Check:**
- `tsc --strict` passes.
- Export stills with `npx remotion still` at frames 27, 90 and 144 and inspect accents on capitals.

**Don't:** no whole-frame shake or zoom, no more than one accent colour, no fake logos or invented numbers.
