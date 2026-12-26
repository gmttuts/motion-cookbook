# Before and after — remix prompt

Dán một trong hai bản dưới đây cho agent của bạn. Prompt làm ra một video *tương tự*; muốn đúng từng khung hình thì dùng thư mục `demo/`.
Paste one of the two versions into your agent. The prompt makes something *like* the demo; for the exact frames use `demo/`.

## Tiếng Việt

Dùng skill HyperFrames. Làm video so sánh trước và sau bằng thanh trượt, 8 giây, 1920×1080, 30 fps, cho {subject}.

**Đầu vào:** cảnh trước {before}, cảnh sau {after} (cùng một thứ có thật, cùng góc nhìn), câu chú thích "{caption}" (một dòng, khoảng 45 ký tự), màu tường hoặc màu chính {wall}, màu nhấn {accent}, ngôn ngữ {language}.

**Hướng:** vẽ phẳng, rõ; cảnh trước xám và bừa, cảnh sau sáng và ấm. Font Be Vietnam Pro đi kèm file.

**Cấu trúc:**
- 0 s: thanh trắng rộng 10 px có núm tròn 112 px ở x 330; gần cả khung là cảnh trước, có nhãn "Trước". Thanh nhích về x 210.
- 0,8–2,7 s: thanh kéo đến x 1560 (power3.inOut); nhãn "Sau" hiện ở 1,55 s.
- 3–4,3 s: thanh về x 1010 để so hai bên.
- 5–6,2 s: thanh đi ra khỏi mép phải, chỉ còn cảnh sau.
- 5,7 s: {caption} (60 px, đậm 800, trên nền sáng) trượt lên, giữ đến hết.

**Dựng:** cảnh sau đè lên cảnh trước, là ảnh nền của một khung có chiều rộng thay đổi; một biến số điều khiển cả chiều rộng và thanh. Đồ đạc chính ở đúng cùng vị trí trong hai cảnh. Chữ chuẩn hoá NFC. Màu và ngôn ngữ là biến.

**Kiểm tra:** `npx hyperframes check`. Xuất ảnh ở 0,75 s, 2,85 s và 7,5 s: hai cảnh khớp nhau ở mép cắt, nhãn đứng đúng bên.

**Không làm:** không ghép hai nơi khác nhau làm trước và sau, không chỉnh cảnh sau cho đẹp hơn sự thật, không chớp nháy.

## English

Use the HyperFrames skill. Make an 8-second before-and-after slider video, 1920×1080, 30 fps, for {subject}.

**Inputs:** before view {before}, after view {after} (the same real thing from the same viewpoint), caption "{caption}" (one line, about 45 characters), wall or main colour {wall}, accent colour {accent}, language {language}.

**Direction:** flat and clear drawing; before is grey and cluttered, after is bright and warm. Ship Be Vietnam Pro as font files.

**Structure:**
- 0 s: a 10 px white bar with a 112 px round knob at x 330; before fills most of the frame, tagged "Before". The bar eases to x 210.
- 0.8–2.7 s: it pulls to x 1560 (power3.inOut); the "After" tag appears at 1.55 s.
- 3–4.3 s: back to x 1010 to compare.
- 5–6.2 s: it leaves past the right edge and only the after scene is left.
- 5.7 s: {caption} (60 px, weight 800, on a light panel) slides up and holds.

**Build:** lay after over before as the background picture of a box whose width changes; one number drives both the width and the bar. Main objects sit in exactly the same places. NFC-normalise text. Colours and language are variables.

**Check:** `npx hyperframes check`. Export stills at 0.75 s, 2.85 s and 7.5 s: the views line up at the cut and each tag is on its own side.

**Don't:** no two different places posing as before and after, no retouching the result beyond the truth, no flashing.
