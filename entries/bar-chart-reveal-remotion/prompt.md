# Bar chart reveal (Remotion) — remix prompt

Dán một trong hai bản dưới đây cho agent của bạn. Prompt làm ra một video *tương tự*; muốn đúng từng khung hình thì dùng thư mục `demo/`.
Paste one of the two versions into your agent. The prompt makes something *like* the demo; for the exact frames use `demo/`.

## Tiếng Việt

Dùng Remotion (skill remotion-best-practices). Làm một component biểu đồ cột 6 giây, 1920×1080, 30 fps.

**Đầu vào:** tiêu đề "{title}", câu phụ "{subtitle}", dữ liệu {data} (tên nhóm và giá trị), cột cần làm nổi {highlight}, đơn vị {unit}, nguồn số liệu {source}, màu nhấn {accent}, ngôn ngữ {language}.

**Hướng:** một thẻ số liệu sạch, như slide kết quả quý được làm kỹ.
- Thẻ trắng bo 28 px, bóng mềm, trên nền xám ấm (#e9e7e1).
- Tiêu đề 64 px đậm 800; tổng 128 px đậm 800 ở góc phải.
- Cột màu mực 72% trước, chỉ một cột về sau mang màu nhấn. Font Be Vietnam Pro nạp bằng `@remotion/google-fonts/BeVietnamPro` với `subsets: ["latin", "vietnamese"]`.

**Cấu trúc:**
- 0 s: thẻ đã có trên hình, trồi 36 px vào chỗ (expo.out).
- 0,2 s: dòng nhỏ, tiêu đề, câu phụ lần lượt hiện lên.
- 0,55 s: đường lưới quét từ trái sang, số trên trục hiện ra.
- 1 s: các cột mọc từ đáy trong 1,2 s (power3.out), cách nhau 0,08 s; mỗi con số chạy theo đỉnh cột và đếm lên trên cùng đường cong. Tổng đếm lên trong 1,5 s.
- 3 s: cột {highlight} chuyển màu nhấn, các cột còn lại lùi về xám nhạt; giữ đến hết Sequence.

**Dựng:**
- Chuẩn hoá mọi chuỗi về NFC.
- Dữ liệu là một mảng có kiểu (`{ vi, en, v }[]`); chữ theo từng ngôn ngữ nằm trong một đối tượng `COPY`.
- Định dạng số bằng `Intl.NumberFormat`: tiếng Việt dùng dấu phẩy thập phân (9,5), tiếng Anh dùng dấu chấm (9.5). Dùng `fontVariantNumeric: "tabular-nums"` để số đếm không rung.
- Cột mọc bằng `scaleY` với `transformOrigin` ở đáy, không đổi `height` theo khung.
- Nhãn nhóm có thể xuống hai dòng: `lineHeight` từ 1,3 để dấu nặng dòng trên không chạm dấu dòng dưới; thử với "Chăm sóc khách hàng", "Ấn phẩm", "Kỹ thuật".
- Đặt con số trong cột của nó (cột cao hơn thang một khoảng), không để nó tràn ra ngoài khung cha.
- Mọi giá trị tính từ `useCurrentFrame()` qua `interpolate()`; không dùng CSS transition hay animation.
- Một file, một component được export; ngôn ngữ và màu nhấn là props có giá trị mặc định.
- Ghi rõ nguồn, hoặc ghi "số liệu minh hoạ" nếu là số mẫu.

**Kiểm tra:**
- `tsc --strict` không lỗi.
- Xuất ảnh bằng `npx remotion still` ở khung 86, 135 và 174; kiểm tra dấu thập phân đúng theo ngôn ngữ và dấu trên chữ hoa "Ấ".

**Không làm:** không biểu đồ tròn, không chú giải rời, không thêm đường xu hướng trang trí, không bịa số mà không ghi là số mẫu.

## English

Use Remotion (the remotion-best-practices skill). Make a 6-second bar chart component, 1920×1080, 30 fps.

**Inputs:** title "{title}", subtitle "{subtitle}", data {data} (team names and values), the bar to highlight {highlight}, unit {unit}, data source {source}, accent colour {accent}, language {language}.

**Direction:** a clean data card, like a carefully made quarterly results slide.
- A white card with 28 px corners and a soft shadow on a warm grey ground (#e9e7e1).
- A 64 px title at weight 800; a 128 px total at weight 800 on the right.
- Bars start in 72% ink; later only one bar takes the accent. Load Be Vietnam Pro with `@remotion/google-fonts/BeVietnamPro` and `subsets: ["latin", "vietnamese"]`.

**Structure:**
- 0 s: the card is already on screen and settles 36 px into place (expo.out).
- 0.2 s: the small line, title and subtitle arrive in turn.
- 0.55 s: gridlines sweep in from the left, axis numbers appear.
- 1 s: bars grow from the baseline over 1.2 s (power3.out), 0.08 s apart; each value rides its bar top and counts up on the same curve. The total counts up over 1.5 s.
- 3 s: the {highlight} bar takes the accent, the rest step back to light grey; hold to the end of the Sequence.

**Build:**
- NFC-normalise every string.
- Keep the data in a typed array (`{ vi, en, v }[]`) and the per-language text in a `COPY` object.
- Format numbers with `Intl.NumberFormat`: Vietnamese uses a decimal comma (9,5), English a decimal point (9.5). Use `fontVariantNumeric: "tabular-nums"` so counts don't jitter.
- Grow bars with `scaleY` and a bottom `transformOrigin`, never by animating `height`.
- Team labels may take two lines: keep `lineHeight` at 1.3 or more so a dot below on one line never meets the marks of the next; test with "Chăm sóc khách hàng", "Ấn phẩm", "Kỹ thuật".
- Keep each value inside its own column (make columns taller than the scale), never overflowing its parent.
- Every value comes from `useCurrentFrame()` through `interpolate()`; no CSS transitions or animations.
- One file, one exported component; language and accent are props with defaults.
- State the source, or say "illustrative numbers" for sample data.

**Check:**
- `tsc --strict` passes.
- Export stills with `npx remotion still` at frames 86, 135 and 174; check the decimal separator per language and the mark on the capital "Ấ".

**Don't:** no pie charts, no separate legend, no decorative trend line, no invented numbers unless labelled as sample data.
