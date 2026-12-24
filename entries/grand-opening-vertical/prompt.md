# Grand opening — remix prompt

Dán một trong hai bản dưới đây cho agent của bạn. Prompt làm ra một video *tương tự*; muốn đúng từng khung hình thì dùng thư mục `demo/`.
Paste one of the two versions into your agent. The prompt makes something *like* the demo; for the exact frames use `demo/`.

## Tiếng Việt

Dùng skill HyperFrames. Làm video dọc 1080×1920, 30 fps, 8–10 giây, báo khai trương {shop}.

**Đầu vào:** tên tiệm {shop}, ưu đãi {offer}, ngày giờ {when}, địa chỉ {place}, hàng bán {goods}, ảnh {photo} nếu có, màu nhấn {accent}, ngôn ngữ {language}.

**Hướng:** vui, ấm, vẽ phẳng, ít chi tiết. Nền kem #fbdfb6, chữ nâu đậm #3a2013, một màu nhấn cho mái hiên và con số. Font Be Vietnam Pro đi kèm file.

**Cấu trúc:**
- Suốt video: mặt tiền tiệm nằm từ y 760 xuống, chữ nằm phía trên (y 300–700), căn trái x 120, mỗi lúc một ý.
- 0 s: "Khai trương" và {shop} cỡ 128 px đã có sẵn ở khung đầu. Mái hiên sọc bung xuống, chín vạt so le 0,05 s (back.out(1.7)).
- 1 s: chín món {goods} lần lượt lên ba kệ, cách nhau 0,13 s, mỗi món 0,4 s.
- 2,8 s: chữ đổi thành {offer}, con số 150 px màu nhấn, kèm một dòng điều kiện ngắn.
- 5 s: cửa mở trong 0,8 s (power2.inOut), ánh đèn đổ ra vỉa hè. Cùng lúc hiện {when} và {place}. Giữ yên ít nhất 2,5 s.

**Dựng:** hình vẽ SVG. Có {photo} thì đặt ảnh vào ô cửa kính, không kéo méo. Đổi cảnh chữ: cũ ra 0,22 s (power2.in), mới vào 0,5 s (expo.out). Mọi chữ chuẩn hoá NFC, không cắt quanh chữ.

**Kiểm tra:** `npx hyperframes check` không có `outside_safe_zone` và `contrast_aa_failure`. Ngày, giờ, địa chỉ đúng từng chữ so với đầu vào; thứ trong tuần khớp với ngày.

**Không làm:** không tự bịa ưu đãi, địa chỉ hay số điện thoại; không pháo giấy; không dùng tên thật của tiệm khác.

## English

Use the HyperFrames skill. Make a 1080×1920 vertical video at 30 fps, 8–10 seconds, announcing the opening of {shop}.

**Inputs:** shop name {shop}, offer {offer}, date and time {when}, address {place}, goods {goods}, a picture {photo} if there is one, accent colour {accent}, language {language}.

**Direction:** warm and cheerful, flat drawing, few details. Cream ground #fbdfb6, dark brown text #3a2013, one accent for the awning and the figure. Ship Be Vietnam Pro as font files.

**Structure:**
- Throughout: the shopfront sits from y 760 down; the words sit above it (y 300–700), left-aligned at x 120, one idea at a time.
- 0 s: "Grand opening" and {shop} at 128 px are already on the first frame. A striped awning unrolls, nine strips 0.05 s apart (back.out(1.7)).
- 1 s: nine {goods} fill three shelves, 0.13 s apart, 0.4 s each.
- 2.8 s: the words change to {offer}, its figure at 150 px in the accent colour, with one short line of conditions.
- 5 s: the door opens in 0.8 s (power2.inOut) and light falls on the pavement, as {when} and {place} appear. Hold for at least 2.5 s.

**Build:** drawings in SVG. If there is a {photo}, set it in the shop window without distorting it. To change words: old ones leave in 0.22 s (power2.in), new ones enter in 0.5 s (expo.out). NFC-normalise every string; no clipping around text.

**Check:** `npx hyperframes check` with no `outside_safe_zone` or `contrast_aa_failure`. Date, time and address match the inputs letter for letter; the weekday matches the date.

**Don't:** no made-up offers, addresses or phone numbers; no confetti; never another shop's real name.
