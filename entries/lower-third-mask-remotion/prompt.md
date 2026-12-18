# Mask-sweep lower third (Remotion) — remix prompt

Dán một trong hai bản dưới đây cho agent của bạn. Prompt làm ra một video *tương tự*; muốn đúng từng khung hình thì dùng thư mục `demo/`.
Paste one of the two versions into your agent. The prompt makes something *like* the demo; for the exact frames use `demo/`.

## Tiếng Việt

Dùng Remotion (skill remotion-best-practices). Làm một component lower third 4,8 giây, 1920×1080, 30 fps, đè lên video {footage}.

**Đầu vào:** tên "{name}", chức danh "{role}", màu nhấn {accent}, ngôn ngữ {language}.

**Hướng:** gọn, không khung, không thẻ nền.
- Tên trắng 76 px, đậm 800; chức danh 30 px, đậm 600, màu xám nhạt.
- Bóng chữ mềm để đọc được trên mọi cảnh.
- Font Be Vietnam Pro nạp bằng `@remotion/google-fonts/BeVietnamPro` với `subsets: ["latin", "vietnamese"]`.

**Cấu trúc:**
- Đặt cách mép trái 130 px, cách đáy 122 px.
- 0,1 s: một vệt màu nhấn rộng 8 px hiện ở mép trái tên.
- 0,12 s: vệt quét sang phải hết chiều dài tên trong 0,55 s (power2.inOut).
- 0,16 s: tên lộ ra ngay sau vệt bằng `clip-path: inset()`.
- 0,55 s: chức danh trượt lên 14 px và hiện rõ.
- 0,55 s trước khi hết (`useVideoConfig().durationInFrames`): chức danh mờ đi; tên bị xoá về bên phải trong 0,4 s.

**Dựng:**
- Chuẩn hoá chuỗi về NFC.
- Khung chứa tên chừa 0,34 em phía trên và 0,26 em phía dưới để dấu chồng (Ằ, Ặ) và dấu nặng không bị cắt.
- Quãng quét theo độ rộng thật của tên (một rãnh rộng bằng tên, dịch `translateX(100%)`), không đặt số cố định.
- Mọi giá trị tính từ `useCurrentFrame()` qua `interpolate()`; không dùng CSS transition hay animation.
- Một file, một component được export; tên, ngôn ngữ và màu nhấn là props có giá trị mặc định, chức danh nằm trong đối tượng COPY.

**Kiểm tra:**
- `tsc --strict` không lỗi.
- Xuất ảnh bằng `npx remotion still` ở khung 12, 72 và 134, soi dấu tiếng Việt trên chữ hoa và dấu nặng.
- Thử với một tên dài nhiều dấu như "Nguyễn Thị Phượng Hằng".

**Không làm:** không thêm thẻ nền, không đổi cỡ tên theo thời gian, không bịa logo.

## English

Use Remotion (the remotion-best-practices skill). Make a 4.8-second lower third component, 1920×1080, 30 fps, over the footage {footage}.

**Inputs:** name "{name}", role "{role}", accent colour {accent}, language {language}.

**Direction:** clean, cardless, no background box.
- White 76 px name at weight 800; 30 px role at weight 600 in light grey.
- Soft text shadows so it reads on any shot.
- Load Be Vietnam Pro with `@remotion/google-fonts/BeVietnamPro` and `subsets: ["latin", "vietnamese"]`.

**Structure:**
- Place it 130 px from the left edge and 122 px from the bottom.
- 0.1 s: an 8 px accent bar appears at the name's left edge.
- 0.12 s: the bar sweeps right across the full name width over 0.55 s (power2.inOut).
- 0.16 s: the name is revealed right behind the bar with `clip-path: inset()`.
- 0.55 s: the role slides up 14 px and fades in.
- 0.55 s before the end (`useVideoConfig().durationInFrames`): the role fades; the name wipes out to the right over 0.4 s.

**Build:**
- NFC-normalise strings.
- The name box keeps 0.34 em above and 0.26 em below the text so stacked marks (Ằ, Ặ) and dots below are never clipped.
- The sweep travel follows the real name width (a track as wide as the name, moved by `translateX(100%)`), never a fixed number.
- Every value comes from `useCurrentFrame()` through `interpolate()`; no CSS transitions or animations.
- One file, one exported component; name, language and accent are props with defaults, the role lives in a COPY object.

**Check:**
- `tsc --strict` passes.
- Export stills with `npx remotion still` at frames 12, 72 and 134 and inspect stacked marks on capitals and dots below.
- Try a long accented name such as "Nguyễn Thị Phượng Hằng".

**Don't:** no background card, no scaling the name over time, no invented logos.
