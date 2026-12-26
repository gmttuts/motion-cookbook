# YouTube channel opener — remix prompt

Dán một trong hai bản dưới đây cho agent của bạn. Prompt làm ra một video *tương tự*; muốn đúng từng khung hình thì dùng thư mục `demo/`.
Paste one of the two versions into your agent. The prompt makes something *like* the demo; for the exact frames use `demo/`.

## Tiếng Việt

Dùng skill HyperFrames. Làm đoạn mở đầu 6 giây, 1920×1080, 30 fps, cho kênh {channel} về {topic}.

**Đầu vào:** tên kênh "{channel}" (khoảng 18 ký tự trở xuống), dòng lịch đăng "{line}" (khoảng 25 ký tự), các đồ vật của đề tài {objects}, màu nền {accent}, ngôn ngữ {language}.

**Hướng:** vui, no mắt, nhìn thẳng từ trên xuống; nền đỏ (#e63f2b) có ô ca rô mờ, đĩa kem (#fff6e3) đường kính 860 px, chữ nâu đậm (#2b140b). Đồ vật vẽ phẳng bằng SVG, có bóng đổ. Font Be Vietnam Pro đi kèm file.

**Cấu trúc:**
- 0 s: khoảng 17 món nằm rải quanh khung hình; khăn trải thu dần từ 1,12 về 1 suốt 6 s.
- 0,25 s: các món xoay và dồn vào giữa trong 0,95 s (power3.in), lệch nhau 0,012 s.
- 1,32 s: đĩa phóng từ 0 lên 1 (back.out), viền vàng và vòng nét đứt xanh xoay vào theo.
- 1,36 s: các món bung về chỗ cũ trong 1,05 s (expo.out).
- 1,75 s: tên kênh 140 px, đậm 800, trồi lên từng từ; 2,25 s: dòng lịch đăng 46 px.
- 2,45 s đến hết: đồ vật và viền đĩa xoay rất nhẹ.

**Dựng:**
- Chuẩn hoá mọi chuỗi về NFC, kể cả tên đưa vào bằng biến.
- Tên dài quá 8 ký tự thì giảm cỡ chữ theo tỉ lệ, không xuống dưới 72 px.
- Mỗi từ một mặt nạ chừa 0,32em phía trên và 0,2em phía dưới cho dấu.
- Đặt vị trí từng món bằng bảng số cố định để khung cuối cân đối và lần xuất nào cũng giống nhau.
- Tên kênh, ngôn ngữ và màu nền là biến của composition.

**Kiểm tra:**
- `npx hyperframes check`; không món nào che chữ khi đã yên vị.
- Xuất ảnh ở 0,2 s, 2,9 s và 4 s; thử cả một tên kênh dài.

**Không làm:** không dùng ảnh chụp món ăn, không logo YouTube hay nút đăng ký giả, không để chữ hiện khi đồ vật còn bay qua.

## English

Use the HyperFrames skill. Make a 6-second opener, 1920×1080, 30 fps, for the {topic} channel {channel}.

**Inputs:** channel name "{channel}" (about 18 characters or fewer), schedule line "{line}" (about 25 characters), objects for the subject {objects}, background colour {accent}, language {language}.

**Direction:** cheerful, full, seen straight from above; a red ground (#e63f2b) with a faint check, an 860 px cream plate (#fff6e3), dark brown type (#2b140b). Flat SVG objects with drop shadows. Ship Be Vietnam Pro as font files.

**Structure:**
- 0 s: about 17 items scattered around the frame; the cloth eases from 1.12 to 1 over the 6 s.
- 0.25 s: the items spin and gather in the middle over 0.95 s (power3.in), 0.012 s apart.
- 1.32 s: the plate scales from 0 to 1 (back.out); a gold rim and dashed blue ring spin in after it.
- 1.36 s: the items burst back to their places over 1.05 s (expo.out).
- 1.75 s: the 140 px, weight 800 channel name rises word by word; 2.25 s: the 46 px schedule line.
- 2.45 s to the end: objects and rim turn very slightly.

**Build:**
- NFC-normalise every string, including the name variable.
- Scale the name down when longer than 8 characters, never below 72 px.
- Mask each word with 0.32em of room above and 0.2em below for marks.
- Place items from a fixed table so the final frame is balanced and renders match.
- Channel name, language and background colour are composition variables.

**Check:**
- `npx hyperframes check`; no item covers the type once settled.
- Export stills at 0.2 s, 2.9 s and 4 s; also try a long channel name.

**Don't:** no food photos, no YouTube logo or fake subscribe button, no text appearing while objects are still flying across it.
