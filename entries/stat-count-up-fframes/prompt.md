# Stat count-up (fframes) — remix prompt

Dán một trong hai bản dưới đây cho agent của bạn. Prompt làm ra một video *tương tự*; muốn đúng từng khung hình thì dùng thư mục `demo/`.
Paste one of the two versions into your agent. The prompt makes something *like* the demo; for the exact frames use `demo/`.

## Tiếng Việt

Dùng fframes 1.5.0 (Rust, skill fframes-video). Làm một thẻ số liệu 5,5 giây, 1920×1080, 30 fps: một con số lớn đếm từ 0 lên {value}.

**Đầu vào:** con số {value}, nhãn "{label}", câu bối cảnh "{context}" (có chỗ {n} cho con số rút gọn), màu nhấn {accent}, ngôn ngữ {language}.

**Hướng:** tối giản, tự tin; nền gần đen (#0d0f14), chữ trắng ngà (#f6f2ea), một màu nhấn duy nhất. Con số là thứ lớn nhất trên màn hình. Font Be Vietnam Pro 400/600/800, file TTF đầy đủ đặt trong `media/`.

**Cấu trúc:**
- 0,15 s: nhãn viết hoa màu nhấn, 36 px, giãn chữ 0,16 em, trồi lên từ mặt nạ trong 0,8 s (expo.out).
- 0,3 s: số 0 cỡ 248 px, đậm 800, trồi lên từ mặt nạ trong 0,9 s (expo.out).
- 0,45–2,0 s: đếm từ 0 đến {value} (power3.out); một thanh mảnh 6 px chạy đầy cùng nhịp.
- 2,0 s: con số chạm đích, phồng 3% trong 0,2 s cuối rồi lắng xuống bằng elastic.out(1, 0,55) trong 0,75 s.
- 1,9 s: câu bối cảnh 52 px màu xám hiện theo từng từ (mờ sang rõ, cách nhau 0,06 s), con số rút gọn đậm và trắng.
- 2,35 s: dòng nhỏ "Số liệu minh hoạ" ở góc dưới (bỏ đi nếu số liệu là thật và có nguồn; khi đó ghi nguồn).
- 5,05 s: cả khối trượt lên 50 px và mờ đi trong 0,4 s.

**Dựng:**
- Một crate tạo bằng `cargo fframes new <tên> --format landscape --fps 30 --yes`; ghim `fframes = "=1.5.0"`.
- Con số, nhãn, màu nhấn và ngôn ngữ là cờ dòng lệnh (`clap::Args` với `#[arg(long, global = true)]`): `--value`, `--label`, `--accent`, `--lang vi|en`. Chữ còn lại nằm trong bảng `VI` và `EN`.
- Rust không có `Intl.NumberFormat`: viết hàm định dạng số và test nó. Tiếng Việt "1.200.000" và dạng rút gọn "1,2 triệu" (nghìn, triệu, tỷ); tiếng Anh "1,200,000" và "1.2M". Làm tròn nửa lên (999.950 thành "1 triệu"), như Chrome.
- Phép đếm tính từ thời gian của khung hình (`frame.index` chia FPS), làm tròn như `Math.round`; không đồng hồ, không số ngẫu nhiên.
- Be Vietnam Pro không có chữ số đều độ rộng (không có tính năng `tnum`): căn trái con số để nó dài ra về bên phải.
- Chuẩn hoá mọi chuỗi về NFC (`unicode-normalization`), kể cả cờ. Tách chữ theo grapheme bằng `unicode-segmentation`, không dùng `chars()`. Đo chữ bằng rustybuzz trên file font trong `media/`.
- Mặt nạ là `<clipPath>` chừa 0,32 em phía trên chữ hoa (dấu chồng: Ư, Ờ, Ữ) và 0,18 em dưới đường chân chữ (Ị). Chữ ẩn bắt đầu đủ sâu: nhãn khoảng 1,9 em dưới chỗ đứng, con số 1,5 lần cỡ chữ.
- Easing viết lại đúng theo GSAP 3.15: `powerN.out = 1 - (1 - t)^(N + 1)`, `expo.out = 1 - expoIn(1 - t)` với `expoIn(p) = 2^(10(p - 1))·p + p^6·(1 - p)`, và elastic.out theo đúng công thức của GSAP.

**Kiểm tra:**
- `cargo test --release --lib` cho các hàm định dạng số; `cargo run --release -- inspect --lang vi` và `--lang en` không có "Fallback from" hay "No match for".
- `cargo run --release -- frame 0,1s,3.8s --lang vi` (và `--lang en`): khung 0 không lộ dấu nào trong mặt nạ; 1 s đang đếm; 3,8 s là "1.200.000" và "1,2 triệu" (tiếng Anh "1,200,000" và "1.2M").
- Thử `--label "Ữ Ẩ Ỗ Người"` và `--value 999950` để soi dấu chồng và cách làm tròn.

**Không làm:** không đếm nhiều con số cùng lúc, không lắc hay phóng to cả khung, không để con số tiếp tục nhún sau khi đã lắng, không bịa số liệu mà không ghi là minh hoạ, không dùng font hệ thống.

## English

Use fframes 1.5.0 (Rust, the fframes-video skill). Make a 5.5-second stat card, 1920×1080, 30 fps: one big number counting up from 0 to {value}.

**Inputs:** value {value}, label "{label}", context line "{context}" (with a {n} slot for the compact number), accent colour {accent}, language {language}.

**Direction:** minimal and confident; near-black ground (#0d0f14), off-white type (#f6f2ea), a single accent colour. The number is the biggest thing on screen. Be Vietnam Pro 400/600/800 as full TTF files in `media/`.

**Structure:**
- 0.15 s: a 36 px uppercase accent label, tracked 0.16 em, rises out of a mask over 0.8 s (expo.out).
- 0.3 s: a 248 px, weight 800 "0" rises out of its mask over 0.9 s (expo.out).
- 0.45–2.0 s: count from 0 to {value} (power3.out); a 6 px bar fills in step.
- 2.0 s: the number lands, swelling 3% over the last 0.2 s, then settles with elastic.out(1, 0.55) over 0.75 s.
- 1.9 s: the 52 px grey context line arrives word by word (blur to sharp, 0.06 s apart), with the compact number in bold white.
- 2.35 s: a small "Illustrative figure" line at the bottom (drop it for a real, sourced number and show the source instead).
- 5.05 s: the block lifts 50 px and fades out over 0.4 s.

**Build:**
- One crate made with `cargo fframes new <name> --format landscape --fps 30 --yes`; pin `fframes = "=1.5.0"`.
- Value, label, accent and language are command-line flags (`clap::Args` with `#[arg(long, global = true)]`): `--value`, `--label`, `--accent`, `--lang vi|en`. The remaining copy lives in `VI` and `EN` tables.
- Rust has no `Intl.NumberFormat`: write the number formats and test them. Vietnamese "1.200.000" and compact "1,2 triệu" (nghìn, triệu, tỷ); English "1,200,000" and "1.2M". Round half up (999,950 becomes "1M"), as Chrome does.
- The count follows the frame's time (`frame.index` over the FPS) and rounds like `Math.round`; no clocks, no randomness.
- Be Vietnam Pro has no tabular figures (no `tnum` feature): left-align the number so it grows to the right.
- NFC-normalise every string (`unicode-normalization`), flags included. Split letters into graphemes with `unicode-segmentation`, never `chars()`. Measure text with rustybuzz on the font file in `media/`.
- Masks are `<clipPath>`s with 0.32 em above the caps (stacked marks: Ư, Ờ, Ữ) and 0.18 em below the baseline (Ị). Hidden text starts deep enough: the label about 1.9 em below its place, the number 1.5 times its size.
- Port the eases exactly from GSAP 3.15: `powerN.out = 1 - (1 - t)^(N + 1)`, `expo.out = 1 - expoIn(1 - t)` with `expoIn(p) = 2^(10(p - 1))·p + p^6·(1 - p)`, and elastic.out as GSAP defines it.

**Check:**
- `cargo test --release --lib` for the number formats; `cargo run --release -- inspect --lang vi` and `--lang en` with no "Fallback from" or "No match for".
- `cargo run --release -- frame 0,1s,3.8s --lang vi` (and `--lang en`): frame 0 shows no mark inside the masks; 1 s is mid-count; 3.8 s reads "1.200.000" and "1,2 triệu" (English "1,200,000" and "1.2M").
- Try `--label "Ữ Ẩ Ỗ Người"` and `--value 999950` to check stacked marks and rounding.

**Don't:** no several numbers counting at once, no whole-frame shake or zoom, no bouncing after the number has settled, no invented figures unless marked as illustrative, no system fonts.
