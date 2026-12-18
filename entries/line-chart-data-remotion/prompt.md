# Line chart from data (Remotion) — remix prompt

Dán một trong hai bản dưới đây cho agent của bạn. Prompt làm ra một video *tương tự*; muốn đúng từng khung hình thì dùng thư mục `demo/`.
Paste one of the two versions into your agent. The prompt makes something *like* the demo; for the exact frames use `demo/`.

## Tiếng Việt

Dùng Remotion (skill remotion-best-practices). Làm một component biểu đồ đường 6,5 giây, 1920×1080, 30 fps, **tự dàn trang từ dữ liệu truyền qua props**: người dùng chỉ dán số và nhãn, không chỉnh toạ độ nào bằng tay.

**Đầu vào:** dãy số {values} (3 đến 12 giá trị), nhãn {labels}, tiêu đề "{title}", đơn vị "{unit}", điểm làm nổi {highlight} (max, last hoặc none), màu nhấn {accent}, ngôn ngữ {language}.

**Hướng:** gọn, tối, dễ đọc như một trang báo cáo; nền gần đen (#0d0f14), chữ trắng ngà, chữ phụ xám, một màu nhấn duy nhất cho đường, điểm và nhãn số. Font Be Vietnam Pro nạp bằng `@remotion/google-fonts/BeVietnamPro` với `subsets: ["latin", "vietnamese"]`. Đường là thứ nổi nhất; lưới mờ.

**Cấu trúc:**
- 0,15 s: tiêu đề (64 px, đậm 800) và dòng "Đơn vị: …" (30 px, xám) trồi lên ở góc trên trái.
- 0,35 s: đường lưới quét từ trái sang, từ dưới lên, cách nhau 0,05 s; số trên trục và nhãn dưới trục hiện ra.
- 1,1–3,0 s: đường vẽ dần bằng `evolvePath` (power2.inOut); vùng màu nhạt hiện dưới đường; mỗi điểm bật lên (back.out) đúng lúc đường chạm tới nó.
- 3,15 s: điểm làm nổi đổi sang màu nhấn đặc, một vòng sóng lan ra, đường đứt nét chạy xuống trục, nhãn giá trị trong khung viền màu nhấn đếm từ 0 lên trong 1 s.
- Giữ nguyên để đọc đến 0,6 s trước khi hết (`useVideoConfig().durationInFrames`), rồi cả biểu đồ trượt lên và mờ đi.

**Dựng:**
- Props chỉ là chuỗi, số, màu, boolean, enum, nên dữ liệu truyền dưới dạng chuỗi rồi đọc lại trong component. Quy tắc một câu: ngăn cách bằng dấu phẩy, thập phân dùng dấu chấm (`12.5, 18, 15`); nếu chuỗi có dấu chấm phẩy thì chấm phẩy là dấu ngăn cách và dấu phẩy là dấu thập phân (`12,5; 18; 15`). Không dùng dấu chấm để tách hàng nghìn. Bỏ khoảng trắng, nhận dấu trừ Unicode.
- Dữ liệu sai (chữ thay vì số, ít hơn 3 hoặc nhiều hơn 12 giá trị) hiện một thông báo rõ ràng trong video, nói giá trị nào sai và cách viết đúng. Không được ném lỗi.
- Thang trục: thuật toán "nice numbers" (bước 1, 2 hoặc 5 nhân luỹ thừa của 10), khoảng 5 vạch; giữ số 0 khi dữ liệu gần 0, có số âm thì vẽ đường 0 đậm hơn; chừa ít nhất 15% phía trên cho nhãn số. Lề trái nới theo nhãn trục dài nhất.
- Đường: spline đơn điệu (không vọt quá điểm cao nhất). Thời điểm bật của mỗi điểm tính từ độ dài cung (`getLength` của `@remotion/paths`) và nghịch đảo hàm easing.
- Số định dạng bằng `Intl.NumberFormat`: `vi-VN` viết 1.250.000 và 12,5; `en-US` viết 1,250,000 và 12.5. Đơn vị "%" dính liền số; đơn vị khác cách một khoảng ("42 nghìn người", "199.000 ₫").
- Nhãn trống thì dùng tháng theo ngôn ngữ (T1…T12, Jan…Dec). Chiều rộng nhãn theo khoảng cách giữa các điểm để 12 điểm vẫn vừa.
- Chuẩn hoá mọi chuỗi về NFC, kể cả props. Đếm độ dài tiêu đề theo grapheme bằng `Intl.Segmenter` để giảm cỡ chữ tiêu đề dài; dòng cao 1,25 để dấu chồng (ỗ, ế) và dấu nặng không chạm nhau.
- Mọi giá trị tính từ `useCurrentFrame()`; không CSS transition hay animation, không `Math.random()`. Một file, một component được export, mọi prop có giá trị mặc định. Số liệu mẫu ghi rõ "(số liệu mẫu)" trong tiêu đề.

**Kiểm tra:**
- `tsc --strict` không lỗi.
- Xuất ảnh bằng `npx remotion still` ở khung 138 với vài bộ props khác nhau: 3 điểm; 12 điểm với số cỡ 1.250.000; có số âm; dãy phẳng; tiêu đề tiếng Việt dài; một giá trị sai. Mỗi ảnh: nhãn không chồng nhau, nhãn số không ra ngoài khung, số đúng kiểu ngôn ngữ.
- Soi dấu tiếng Việt trong tiêu đề và nhãn.

**Không làm:** không nhiều đường trên một biểu đồ, không hiệu ứng 3D hay bóng đổ nặng, không đặt toạ độ cứng cho một bộ số cụ thể, không bịa số liệu mà không ghi là mẫu.

## English

Use Remotion (the remotion-best-practices skill). Make a 6.5-second line chart component, 1920×1080, 30 fps, that **lays itself out from data passed as props**: people paste numbers and labels and never touch a coordinate.

**Inputs:** the series {values} (3 to 12 values), labels {labels}, title "{title}", unit "{unit}", highlighted point {highlight} (max, last or none), accent colour {accent}, language {language}.

**Direction:** clean, dark and readable like a report page; near-black ground (#0d0f14), off-white type, grey secondary text, a single accent colour for the line, points and value label. Load Be Vietnam Pro with `@remotion/google-fonts/BeVietnamPro` and `subsets: ["latin", "vietnamese"]`. The line is the strongest thing on screen; the grid stays faint.

**Structure:**
- 0.15 s: the title (64 px, weight 800) and a "Unit: …" line (30 px, grey) rise in, top left.
- 0.35 s: gridlines sweep in from the left, bottom to top, 0.05 s apart; axis values and the labels under the axis appear.
- 1.1–3.0 s: the line draws with `evolvePath` (power2.inOut); a soft area fades in under it; each point pops (back.out) exactly when the line reaches it.
- 3.15 s: the highlighted point fills with the accent, a ring ripples out, a dashed guide drops to the axis, and a value label in an accent-bordered box counts up from 0 over 1 s.
- Hold for reading until 0.6 s before the end (`useVideoConfig().durationInFrames`), then the whole chart lifts and fades.

**Build:**
- Props can only be strings, numbers, colours, booleans and enums, so the data arrives as strings and the component parses it. One rule: comma-separated with a decimal point (`12.5, 18, 15`); if the string contains a semicolon, semicolons separate and the comma is the decimal mark (`12,5; 18; 15`). Never a point as a thousands separator. Drop spaces, accept the Unicode minus.
- Bad data (text instead of a number, fewer than 3 or more than 12 values) shows a clear message in the video saying which value is wrong and how to write it. Never throw.
- Axis: the "nice numbers" algorithm (steps of 1, 2 or 5 times a power of ten), about 5 ticks; keep zero when the data is near it, draw a stronger zero line when there are negatives; leave at least 15% headroom for the value label. The left gutter widens with the longest tick label.
- Line: a monotone spline (it never overshoots the peak). Each point's pop time comes from its arc length (`getLength` from `@remotion/paths`) and the inverse of the easing.
- Format numbers with `Intl.NumberFormat`: `vi-VN` writes 1.250.000 and 12,5; `en-US` writes 1,250,000 and 12.5. A "%" unit sticks to the number; other units get a space ("42 thousand", "199.000 ₫").
- Empty labels fall back to months per language (T1…T12, Jan…Dec). Label width follows the spacing between points, so 12 points still fit.
- NFC-normalise every string, props included. Count the title's length in graphemes with `Intl.Segmenter` to step long titles down; a 1.25 line height keeps stacked marks (ỗ, ế) clear of the dot below.
- Every value comes from `useCurrentFrame()`; no CSS transitions or animations, no `Math.random()`. One file, one exported component, every prop with a default. Sample numbers say "(sample data)" in the title.

**Check:**
- `tsc --strict` passes.
- Export stills with `npx remotion still` at frame 138 for several prop sets: 3 points; 12 points around 1,250,000; negative values; a flat series; a long Vietnamese title; one invalid value. In each: no overlapping labels, the value label inside the frame, numbers in the language's format.
- Inspect the Vietnamese marks in the title and labels.

**Don't:** no multiple lines on one chart, no 3D or heavy shadows, no coordinates hard-coded for one data set, no invented numbers without saying they're sample data.
