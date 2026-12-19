# Bar chart reveal (fframes) — remix prompt

Dán một trong hai bản dưới đây cho agent của bạn. Prompt làm ra một video *tương tự*; muốn đúng từng khung hình thì dùng thư mục `demo/`.
Paste one of the two versions into your agent. The prompt makes something *like* the demo; for the exact frames use `demo/`.

## Tiếng Việt

Dùng fframes 1.5.0 (Rust, skill fframes-video). Làm một biểu đồ cột 6 giây, 1920×1080, 30 fps.

**Đầu vào:** tiêu đề "{title}", câu phụ "{subtitle}", dữ liệu {data} (tên nhóm và giá trị), cột cần làm nổi {highlight}, đơn vị {unit}, nguồn số liệu {source}, màu nhấn {accent}, ngôn ngữ {language}.

**Hướng:** một thẻ số liệu sạch, như slide kết quả quý được làm kỹ.
- Thẻ trắng 1560×872 bo 28 px, bóng mềm (`feGaussianBlur`), trên nền xám ấm (#e9e7e1).
- Tiêu đề 64 px đậm 800; tổng 128 px đậm 800 ở góc phải.
- Cột màu mực 72% trước, chỉ một cột về sau mang màu nhấn. Font Be Vietnam Pro 400/600/800, file TTF đầy đủ trong `media/`.

**Cấu trúc:**
- 0 s: thẻ đã có trên hình, trồi 36 px vào chỗ trong 1,1 s (expo.out).
- 0,2 s: dòng nhỏ, tiêu đề, câu phụ lần lượt hiện lên, cách nhau 0,08 s.
- 0,55 s: đường lưới quét từ trái sang, số trên trục hiện ra.
- 1 s: các cột mọc từ đáy trong 1,2 s (power3.out), cách nhau 0,08 s; mỗi con số chạy theo đỉnh cột và đếm lên trên cùng đường cong. Tổng đếm lên trong 1,5 s.
- 3 s: cột {highlight} chuyển màu nhấn trong 0,6 s (power2.inOut), các cột còn lại và nhãn của chúng lùi về xám; giữ đến hết video.

**Dựng:**
- Một crate tạo bằng `cargo fframes new <tên> --format landscape --fps 30 --yes`; ghim `fframes = "=1.5.0"`.
- Ngôn ngữ và màu nhấn là cờ dòng lệnh (`--lang vi|en`, `--accent`). Dữ liệu là một mảng `DATA` (`{ vi, en, v }`), chữ theo ngôn ngữ nằm trong bảng `VI` và `EN`.
- Chuẩn hoá mọi chuỗi về NFC; tách chữ theo grapheme bằng `unicode-segmentation`, không dùng `chars()`.
- Rust không có `Intl.NumberFormat`: viết hàm cho một chữ số thập phân và test nó (tiếng Việt 9,5 và 1.234,6; tiếng Anh 9.5 và 1,234.6).
- Bố cục là toạ độ tuyệt đối. Đo bề rộng chữ bằng rustybuzz trên file font để căn giữa số và nhãn, căn phải tổng.
- Cột mọc bằng `scaleY` quanh cạnh đáy, không đổi chiều cao theo khung. Số đếm lên dùng cùng hàm easing với cột.
- Nhãn nhóm có thể xuống hai dòng, chia cho cân nhau; dòng cao 1,3 để dấu nặng dòng trên không chạm dấu dòng dưới. Thử với "Chăm sóc khách hàng", "Ấn phẩm", "Kỹ thuật".
- Easing viết lại đúng theo GSAP 3.15: `power3.out = 1 - (1 - t)^4`, `power2.inOut`, `expo.out = 1 - expoIn(1 - t)` với `expoIn(p) = 2^(10(p - 1))·p + p^6·(1 - p)`. Mọi giá trị chỉ phụ thuộc thời gian của khung hình.
- Ghi rõ nguồn, hoặc ghi "số liệu minh hoạ" nếu là số mẫu.

**Kiểm tra:**
- `cargo test --release --lib`; `cargo run --release -- inspect --lang vi` và `--lang en` không có "Fallback from" hay "No match for".
- `cargo run --release -- frame 2.85s,4.5s,5.8s --lang vi` (và `--lang en`): dấu thập phân đúng theo ngôn ngữ, dấu trên chữ hoa "Ấ", nhãn hai dòng không chạm nhau.

**Không làm:** không biểu đồ tròn, không chú giải rời, không thêm đường xu hướng trang trí, không bịa số mà không ghi là số mẫu, không dùng font hệ thống.

## English

Use fframes 1.5.0 (Rust, the fframes-video skill). Make a 6-second bar chart, 1920×1080, 30 fps.

**Inputs:** title "{title}", subtitle "{subtitle}", data {data} (team names and values), the bar to highlight {highlight}, unit {unit}, data source {source}, accent colour {accent}, language {language}.

**Direction:** a clean data card, like a carefully made quarterly results slide.
- A white 1560×872 card with 28 px corners and a soft shadow (`feGaussianBlur`) on a warm grey ground (#e9e7e1).
- A 64 px title at weight 800; a 128 px total at weight 800 on the right.
- Bars start in 72% ink; later only one bar takes the accent. Be Vietnam Pro 400/600/800 as full TTF files in `media/`.

**Structure:**
- 0 s: the card is already on screen and settles 36 px into place over 1.1 s (expo.out).
- 0.2 s: the small line, title and subtitle arrive in turn, 0.08 s apart.
- 0.55 s: gridlines sweep in from the left, axis numbers appear.
- 1 s: bars grow from the baseline over 1.2 s (power3.out), 0.08 s apart; each value rides its bar top and counts up on the same curve. The total counts up over 1.5 s.
- 3 s: the {highlight} bar takes the accent over 0.6 s (power2.inOut), the other bars and their labels step back to grey; hold to the end.

**Build:**
- One crate made with `cargo fframes new <name> --format landscape --fps 30 --yes`; pin `fframes = "=1.5.0"`.
- Language and accent are command-line flags (`--lang vi|en`, `--accent`). The data is a `DATA` array (`{ vi, en, v }`), the per-language text lives in `VI` and `EN` tables.
- NFC-normalise every string; split letters into graphemes with `unicode-segmentation`, never `chars()`.
- Rust has no `Intl.NumberFormat`: write a one-decimal format and test it (Vietnamese 9,5 and 1.234,6; English 9.5 and 1,234.6).
- The layout is absolute coordinates. Measure text with rustybuzz on the font file to centre values and labels and right-align the total.
- Grow bars with `scaleY` around their bottom edge, never by changing their height per frame. Values count up with the same ease as their bar.
- Team labels may take two balanced lines; keep a 1.3 line height so a dot below on one line never meets the marks of the next. Test with "Chăm sóc khách hàng", "Ấn phẩm", "Kỹ thuật".
- Port the eases exactly from GSAP 3.15: `power3.out = 1 - (1 - t)^4`, `power2.inOut`, `expo.out = 1 - expoIn(1 - t)` with `expoIn(p) = 2^(10(p - 1))·p + p^6·(1 - p)`. Every value depends only on the frame's time.
- State the source, or say "illustrative numbers" for sample data.

**Check:**
- `cargo test --release --lib`; `cargo run --release -- inspect --lang vi` and `--lang en` with no "Fallback from" or "No match for".
- `cargo run --release -- frame 2.85s,4.5s,5.8s --lang vi` (and `--lang en`): the decimal separator per language, the mark on the capital "Ấ", two-line labels that never touch.

**Don't:** no pie charts, no separate legend, no decorative trend line, no invented numbers unless labelled as sample data, no system fonts.
