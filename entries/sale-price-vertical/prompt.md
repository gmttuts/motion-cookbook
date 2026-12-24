# Sale: old price crossed out — remix prompt

Dán một trong hai bản dưới đây cho agent của bạn. Prompt làm ra một video *tương tự*; muốn đúng từng khung hình thì dùng thư mục `demo/`.
Paste one of the two versions into your agent. The prompt makes something *like* the demo; for the exact frames use `demo/`.

## Tiếng Việt

Dùng skill HyperFrames. Làm video dọc 1080×1920, 30 fps, 7–9 giây, báo giảm giá {item}.

**Đầu vào:** tên hàng {item}, giá đang bán {old_price}, giá giảm {new_price}, hạn {until}, dòng nhỏ phía trên {deal}, ảnh sản phẩm {photo} nếu có, màu nhấn {accent}, ngôn ngữ {language}.

**Hướng:** rõ, nhanh, giá là thứ lớn nhất trên màn hình. Nền hồng nhạt #fde3df, chữ đỏ nâu #45131b, màu nhấn cho giá mới và nhãn phần trăm. Font Be Vietnam Pro đi kèm file.

**Cấu trúc:**
- Suốt video: chữ ở trên (y 300–1000, căn trái x 120), sản phẩm lớn ở dưới (y 1000–1750).
- 0 s: {deal} và {item} cỡ 116 px đã có sẵn; sản phẩm rơi nhẹ xuống trong 0,5 s, chỉ nảy một lần.
- 1,4 s: {old_price} cỡ 62 px. 2,2 s: một vạch kéo ngang qua trong 0,35 s.
- 2,5 s: {new_price} cỡ 116 px màu nhấn, đếm từ giá cũ xuống trong 0,9 s (power2.out), làm tròn tới nghìn đồng.
- 3,5 s: số vừa dừng thì nhãn phần trăm bật lên cạnh sản phẩm (back.out(1.7)).
- 4,2 s: {until}. Giữ yên ít nhất 3 s.

**Dựng:** phần trăm tự tính = 1 − giá mới ÷ giá cũ, làm tròn, không gõ tay. Số chạy theo dòng thời gian, dùng Intl.NumberFormat theo {language}. Có {photo} thì dùng ảnh nền trong thay hình vẽ, không kéo méo.

**Kiểm tra:** khung cuối hiện đúng {new_price}; phần trăm khớp hai mức giá; `npx hyperframes check` không có `outside_safe_zone` và `contrast_aa_failure`.

**Không làm:** không tự đặt giá cũ, không đồng hồ đếm ngược giả, không nhấp nháy, không ghi "chỉ còn vài suất" nếu tôi không nói.

## English

Use the HyperFrames skill. Make a 1080×1920 vertical video at 30 fps, 7–9 seconds, announcing a sale on {item}.

**Inputs:** product name {item}, usual price {old_price}, sale price {new_price}, end date {until}, the small line on top {deal}, a product photo {photo} if there is one, accent colour {accent}, language {language}.

**Direction:** clear and quick; the price is the largest thing on screen. Pale pink ground #fde3df, dark red-brown text #45131b, the accent for the new price and the badge. Ship Be Vietnam Pro as font files.

**Structure:**
- Throughout: words on top (y 300–1000, left-aligned at x 120), the product large below (y 1000–1750).
- 0 s: {deal} and {item} at 116 px are already there; the product drops softly in 0.5 s, with one bounce only.
- 1.4 s: {old_price} at 62 px. 2.2 s: a line is drawn through it in 0.35 s.
- 2.5 s: {new_price} at 116 px in the accent colour, counting down from the old price in 0.9 s (power2.out), rounded to whole steps.
- 3.5 s: as the number stops, the percentage badge pops beside the product (back.out(1.7)).
- 4.2 s: {until}. Hold for at least 3 s.

**Build:** work the percentage out as 1 − new ÷ old, rounded; never type it. The number follows the timeline and is formatted with Intl.NumberFormat for {language}. With a {photo}, use a cut-out picture instead of the drawing and do not distort it.

**Check:** the last frame shows exactly {new_price}; the percentage matches the two prices; `npx hyperframes check` with no `outside_safe_zone` or `contrast_aa_failure`.

**Don't:** no invented old price, no fake countdown clock, no flashing, no "only a few left" unless I say so.
