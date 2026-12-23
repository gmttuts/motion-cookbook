# Kinetic title (fframes) — remix prompt

Dán một trong hai bản dưới đây cho agent của bạn. Prompt làm ra một video *tương tự*; muốn đúng từng khung hình thì dùng thư mục `demo/`.
Paste one of the two versions into your agent. The prompt makes something *like* the demo; for the exact frames use `demo/`.

## Tiếng Việt

Dùng fframes 1.5.0 (Rust, skill fframes-video). Làm một thẻ tiêu đề 6 giây, 1920×1080, 30 fps, cho sản phẩm {product}.

**Đầu vào:** tên sản phẩm "{product}", câu giới thiệu "{tagline}", màu nhấn {accent}, ngôn ngữ {language}.

**Hướng:** tối giản, tự tin; nền gần đen (#0d0f14), chữ trắng ngà (#f6f2ea), một màu nhấn duy nhất. Font Be Vietnam Pro 400/600/800, file TTF đầy đủ đặt trong `media/`.

**Cấu trúc:**
- 0 s: dòng nhỏ viết hoa "Ra mắt", 34 px, giãn chữ 0,18 em, màu nhấn, đã có sẵn từ khung hình đầu, để video không mở bằng màn trống.
- 0,05 s: tên sản phẩm cỡ 220 px, đậm 800, trồi lên từ mặt nạ từng chữ, mỗi chữ 0,9 s (expo.out), cách nhau 0,045 s.
- 0,85 s: gạch màu nhấn 520×14 px, bo góc 7 px, quét từ trái sang trong 0,8 s (power4.out).
- 1,15 s: câu giới thiệu 54 px hiện theo từng từ, mỗi từ trồi 28 px trong 0,6 s, cách nhau 0,035 s.
- 3,3 s: gạch chạy ra bên phải (0,5 s, power2.in) rồi quét vào lại từ trái (0,8 s, power4.out), để đoạn giữ không đứng im.
- 5,3 s: cả khối trượt lên 60 px và mờ đi trong 0,6 s (power2.in).
- Suốt video: một quầng sáng màu nhấn (radialGradient) trôi chậm sau chữ.

**Dựng:**
- Một crate tạo bằng `cargo fframes new <tên> --format landscape --fps 30 --yes`; ghim `fframes = "=1.5.0"`.
- Tên sản phẩm, màu nhấn và ngôn ngữ là cờ dòng lệnh (`clap::Args` với `#[arg(long, global = true)]`): `--product`, `--accent`, `--lang vi|en`. Chữ còn lại nằm trong bảng `VI` và `EN`.
- Chuẩn hoá mọi chuỗi về NFC (`unicode-normalization`).
- Tách chữ theo grapheme bằng `unicode-segmentation` (`graphemes(true)`), không dùng `chars()`: "ị" phải là một khối.
- Mỗi chữ là một `<text>` riêng; đo bề rộng bằng font thật (`frame.text_width` hoặc rustybuzz trên file trong `media/`), không đoán.
- Mặt nạ là `<clipPath>` chừa 0,32 em phía trên chữ hoa (dấu chồng: Ẩ, Ỗ, Ữ) và 0,18 em dưới đường chân chữ (ị, ạ).
- Easing viết lại đúng theo GSAP 3.15: `powerN.out = 1 - (1 - t)^(N + 1)`, `expoIn(p) = 2^(10(p - 1))·p + p^6·(1 - p)`, `expo.out = 1 - expoIn(1 - t)`.
- Mọi giá trị chỉ phụ thuộc `frame.seconds()`; không đọc đồng hồ, không số ngẫu nhiên, không tải gì qua mạng.

**Kiểm tra:**
- `cargo run --release -- inspect --lang vi` và `--lang en`: không có "Fallback from" hay "No match for" (đó là dấu hiệu thiếu glyph tiếng Việt).
- `cargo run --release -- frame 0.6s,0.9s,3s --lang vi` và soi dấu trên chữ hoa, dấu nặng dưới chân chữ, và khung đầu của mỗi lần hiện.
- `cargo run --release -- preview` để xem thời gian thực; nhấp chuột phải để ghi nhận xét.

**Không làm:** không lắc hay phóng to cả khung, không nhiều hơn một màu nhấn, không thêm logo giả hay số liệu bịa, không dùng font hệ thống.

## English

Use fframes 1.5.0 (Rust, the fframes-video skill). Make a 6-second title card, 1920×1080, 30 fps, for the product {product}.

**Inputs:** product name "{product}", tagline "{tagline}", accent colour {accent}, language {language}.

**Direction:** minimal and confident; near-black ground (#0d0f14), off-white type (#f6f2ea), a single accent colour. Be Vietnam Pro 400/600/800 as full TTF files in `media/`.

**Structure:**
- 0 s: a small uppercase "Introducing" line, 34 px, tracked 0.18 em, in the accent colour is already there in the first frame, so the video never opens on an empty screen.
- 0.05 s: the product name, 220 px, weight 800, rises out of a mask letter by letter, 0.9 s each (expo.out), 0.045 s apart.
- 0.85 s: a 520×14 px accent bar with 7 px corners sweeps in from the left over 0.8 s (power4.out).
- 1.15 s: the 54 px tagline appears word by word, each word rising 28 px over 0.6 s, 0.035 s apart.
- 3.3 s: the bar leaves to the right (0.5 s, power2.in) and sweeps in from the left again (0.8 s, power4.out), so the hold does not freeze.
- 5.3 s: the whole block lifts 60 px and fades out over 0.6 s (power2.in).
- Throughout: a soft accent glow (radialGradient) drifts slowly behind the type.

**Build:**
- One crate made with `cargo fframes new <name> --format landscape --fps 30 --yes`; pin `fframes = "=1.5.0"`.
- Product name, accent and language are command-line flags (`clap::Args` with `#[arg(long, global = true)]`): `--product`, `--accent`, `--lang vi|en`. The remaining copy lives in `VI` and `EN` tables.
- NFC-normalise every string (`unicode-normalization`).
- Split letters into graphemes with `unicode-segmentation` (`graphemes(true)`), never `chars()`: "ị" must stay one unit.
- Each letter is its own `<text>`; measure widths with the real font (`frame.text_width`, or rustybuzz on the file in `media/`), never guess.
- The mask is a `<clipPath>` with 0.32 em above the caps (stacked marks: Ẩ, Ỗ, Ữ) and 0.18 em below the baseline (ị, ạ).
- Port the eases exactly from GSAP 3.15: `powerN.out = 1 - (1 - t)^(N + 1)`, `expoIn(p) = 2^(10(p - 1))·p + p^6·(1 - p)`, `expo.out = 1 - expoIn(1 - t)`.
- Every value depends only on `frame.seconds()`: no clocks, no randomness, no network.

**Check:**
- `cargo run --release -- inspect --lang vi` and `--lang en`: no "Fallback from" or "No match for" (that is how a missing Vietnamese glyph shows up).
- `cargo run --release -- frame 0.6s,0.9s,3s --lang vi` and look at the marks on capitals, the dot below, and the first frame of each reveal.
- `cargo run --release -- preview` to watch it in real time; right-click to leave a review comment.

**Don't:** no whole-frame shake or zoom, no more than one accent colour, no fake logos or invented numbers, no system fonts.
