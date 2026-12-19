# Vertical product teaser — remix prompt

Dán một trong hai bản dưới đây cho agent của bạn. Prompt làm ra một video *tương tự*; muốn đúng từng khung hình thì dùng thư mục `demo/`.
Paste one of the two versions into your agent. The prompt makes something *like* the demo; for the exact frames use `demo/`.

## Tiếng Việt

Dùng skill HyperFrames. Làm teaser dọc 9,5 giây, 1080×1920, 30 fps, cho ứng dụng {product}, đăng TikTok, Reels và Shorts, xem được khi tắt tiếng.

**Đầu vào:** câu mở đầu {hook} (cụm cần nhấn đặt giữa hai dấu sao), một lợi ích {benefit}, màn hình ứng dụng {app_screen} (mô tả hoặc thiết kế, sẽ dựng lại bằng HTML/CSS), lời kêu gọi {cta}, địa chỉ web {url}, màu nhấn {accent}, ngôn ngữ {language}.

**Hướng:** một chủ thể, xếp dọc, căn trái ở x = 120. Nền gần đen (#0d0f14) với một quầng sáng màu nhấn sau điện thoại, chữ trắng ngà, một màu nhấn duy nhất. Nửa trên là vùng chữ (câu mở đầu, rồi lợi ích, rồi lời kêu gọi thay nhau); nửa dưới là điện thoại vẽ bằng CSS, chạy quá mép dưới khung. Font Be Vietnam Pro đi kèm file (có bộ chữ tiếng Việt).

**Cấu trúc:**
- 0 s: câu mở đầu 92 px, đậm 800, đã có trọn ở khung đầu (khung này là ảnh bìa), thu từ 1,04 về 1 trong 0,7 s; từ 0,3 s cụm nhấn được gạch chân màu nhấn.
- 0,55 s: điện thoại trồi lên từ dưới khung (1,1 s, expo.out). Ứng dụng đang ghi âm một cuộc họp: chấm màu nhấn "Đang ghi âm", đồng hồ đếm, sóng âm cuộn sang trái.
- 2,45 s: bấm dừng; trạng thái đổi sang "Đang tóm tắt…" (để trên màn hình ít nhất 1,1 s), sóng âm chuyển xám.
- 2,8 s: câu mở đầu bay lên từng từ (0,25 s), hết hẳn trước khi câu lợi ích tới. 3,25 s: câu lợi ích 84 px trồi lên từng từ qua mặt nạ.
- 3,6 s: thẻ ghi âm rút lên; nhãn danh sách hiện khi nó đã đi, rồi ba việc cần làm, mỗi dòng cách nhau 0,18 s.
- 5,95 s: câu lợi ích rút lên, xong trước khi lời kêu gọi tới. 6,4 s: dòng nhỏ viết hoa "Tải {product}", lời kêu gọi 96 px và nút địa chỉ web màu nhấn hiện lên; giữ đến hết (hơn 3 giây).

**Dựng:**
- Mọi chữ, kể cả chữ trong màn hình điện thoại, nằm trong vùng TikTok, Reels và Shorts cùng chừa trống: y từ 288 đến 1248; x từ 120 đến 888 khi ở trên y = 840, từ 120 đến 780 khi ở dưới. Vùng chữ rộng 760 px từ y = 300; điện thoại rộng 600 px ở x = 120, dòng chữ cuối của giao diện dừng trên y = 1248, phần dưới chỉ có vạch trang trí và nút ghi âm.
- Chữ nhỏ nhất 28 px, kể cả thanh trạng thái và nhãn giao diện.
- Chuẩn hoá mọi chuỗi về NFC, kể cả biến. Tách theo từ, không theo ký tự. Mỗi từ của câu lợi ích có mặt nạ `overflow: hidden` riêng, chừa `0.32em` phía trên, `0.22em` phía dưới, `0.08em` hai bên, chữ chờ ở `yPercent: 160` để dấu chồng không ló ra trước.
- Sóng âm lấy độ cao từ một hàm băm theo thời gian timeline, không dùng `Math.random()`.
- Câu mở đầu, màu nhấn và ngôn ngữ là biến của composition; câu mở đầu để trống thì dùng câu mặc định.

**Kiểm tra:**
- `npx hyperframes check` không có `outside_safe_zone`, `text_below_floor`, `line_unread` hay lỗi tương phản.
- Xuất ảnh mỗi 0,3 giây cho cả hai ngôn ngữ: khung đầu có câu mở đầu đọc được, không khung nào trống, chữ không bị cắt khi đang đọc, dấu (ọ, ồ, ắ, ệ, ễ) không ló khỏi mặt nạ ở khung đầu của mỗi lần hiện.

**Không làm:** không dùng ảnh chụp màn hình hay logo cửa hàng ứng dụng, không để khung đầu trống hoặc chỉ có logo, không đặt chữ dưới thanh nút bên phải hay dưới y = 1248, không cho chữ nhún nhảy hay nhấp nháy lặp lại.

## English

Use the HyperFrames skill. Make a 9.5-second vertical teaser, 1080×1920, 30 fps, for the {product} app, for TikTok, Reels and Shorts, readable with the sound off.

**Inputs:** hook line {hook} (the phrase to highlight wrapped in stars), one benefit {benefit}, the app screen {app_screen} (a description or design, rebuilt in HTML/CSS), call to action {cta}, web address {url}, accent colour {accent}, language {language}.

**Direction:** one subject, stacked vertically, left-aligned at x = 120. Near-black ground (#0d0f14) with one accent glow behind the phone, off-white type, a single accent colour. The upper half is the text zone (the hook, then the benefit, then the call to action, one after another); the lower half is a CSS-drawn phone that runs past the bottom of the frame. Ship Be Vietnam Pro as font files (it covers Vietnamese).

**Structure:**
- 0 s: the 92 px, weight 800 hook is fully on the first frame (that frame is the thumbnail), settling from 1.04 to 1 over 0.7 s; from 0.3 s the highlighted phrase gets an accent underline.
- 0.55 s: the phone rises from below the frame (1.1 s, expo.out). The app is recording a meeting: an accent "Recording" dot, a running timer, a waveform scrolling left.
- 2.45 s: stop is tapped; the state reads "Summarising…" (on screen for at least 1.1 s), and the waveform turns grey.
- 2.8 s: the hook flies up word by word (0.25 s), gone before the benefit arrives. 3.25 s: the 84 px benefit rises word by word through masks.
- 3.6 s: the recording card lifts away; the list label arrives once it has gone, then three to-dos, 0.18 s apart.
- 5.95 s: the benefit lifts away, gone before the call to action. 6.4 s: a small uppercase "Get {product}" line, the 96 px call to action and an accent web-address pill arrive and hold to the end (over 3 seconds).

**Build:**
- Every word, including the text on the phone screen, stays inside the area TikTok, Reels and Shorts all leave clear: y 288 to 1248; x 120 to 888 above y = 840 and 120 to 780 below it. A 760 px text zone from y = 300; a 600 px phone at x = 120, the UI's last line of text ending above y = 1248, with only decorative bars and the record button below.
- Nothing smaller than 28 px, status bar and UI labels included.
- NFC-normalise every string, variables included. Split by word, never by character. Give each benefit word its own `overflow: hidden` mask with `0.32em` above, `0.22em` below and `0.08em` at the sides, and start the words at `yPercent: 160` so stacked marks never peek out early.
- Waveform heights come from a seeded hash of timeline time, never `Math.random()`.
- Hook, accent and language are composition variables; an empty hook uses the default line.

**Check:**
- `npx hyperframes check` with no `outside_safe_zone`, `text_below_floor`, `line_unread` or contrast findings.
- Export a still every 0.3 s in both languages: the first frame shows a readable hook, no frame is empty, no text is cut while it is being read, and no mark (ọ, ồ, ắ, ệ, ễ) shows above a mask on the first frame of each reveal.

**Don't:** no screenshots or app store logos, no empty or logo-only first frame, no text under the right-hand button rail or below y = 1248, and no bouncing or looping blinking type.
