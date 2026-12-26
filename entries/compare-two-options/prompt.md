# Compare two options — remix prompt

Dán một trong hai bản dưới đây cho agent của bạn. Prompt làm ra một video *tương tự*; muốn đúng từng khung hình thì dùng thư mục `demo/`.
Paste one of the two versions into your agent. The prompt makes something *like* the demo; for the exact frames use `demo/`.

## Tiếng Việt

Dùng skill HyperFrames. Làm video so sánh {a} với {b}, 9 giây, 1920×1080, 30 fps.

**Đầu vào:** hai tên {a} và {b} (khoảng 13 ký tự), ba hàng {rows}, mỗi hàng gồm nhãn (khoảng 15 ký tự) và hai giá trị (khoảng 9 ký tự), hai màu {left} và {right}, ngôn ngữ {language}.

**Hướng:** vẽ phẳng, vui, công bằng cho cả hai bên; khung hình chia đôi bằng đường hơi nghiêng, chữ màu kem (#fff6e6), tia sáng mờ. Font Be Vietnam Pro đi kèm file.

**Cấu trúc:**
- 0 s: hai nền đã có; đường chia lướt vào trong 1 s, hai hình trượt vào từ hai bên.
- 0,25 s và 0,4 s: {a} và {b} (96 px) nhô lên từng từ ở hai góc trên.
- 1,5 s, 3 s, 4,5 s: mỗi lần một hàng: nhãn bật ra (back.out), giá trị trái vào sau 0,2 s, giá trị phải sau 0,45 s; giá trị 58 px.
- 5,5–9 s: giữ cả bảng để đọc; hai hình vẫn chuyển động nhẹ.

**Dựng:** hình bằng SVG, mỗi hình có một chuyển động nói lên khác biệt. Nửa trái là một ảnh nền SVG có sẵn mép nghiêng. Chữ chuẩn hoá NFC, mặt nạ từ chừa chỗ cho dấu. Màu hai bên và ngôn ngữ là biến.

**Kiểm tra:** `npx hyperframes check` không có chữ tràn. Xuất ảnh ở 1,3 s, 4,3 s và 7 s. Đối chiếu từng con số với nguồn.

**Không làm:** không quá ba hàng, không bịa hay bóp méo số liệu, không dùng logo hãng thật, không tự phán bên thắng.

## English

Use the HyperFrames skill. Make a 9-second video comparing {a} with {b}, 1920×1080, 30 fps.

**Inputs:** two names {a} and {b} (about 13 characters), three rows {rows}, each a tag (about 15 characters) and two values (about 9 characters), two colours {left} and {right}, language {language}.

**Direction:** flat, friendly, fair to both sides; a frame split by a slightly leaning seam, cream type (#fff6e6), faint rays. Ship Be Vietnam Pro as font files.

**Structure:**
- 0 s: both grounds are there; the seam swings in over 1 s and the drawings slide in from each side.
- 0.25 s and 0.4 s: {a} and {b} (96 px) rise word by word in the top corners.
- 1.5 s, 3 s, 4.5 s: one row each time: the tag pops (back.out), the left value enters 0.2 s later, the right 0.45 s later; values at 58 px.
- 5.5–9 s: hold the table for reading; the drawings keep moving gently.

**Build:** drawings in SVG, each with one motion that shows the difference. Make the left half one SVG background picture with the leaning edge drawn in. NFC-normalise text; word masks leave room for marks. Side colours and language are variables.

**Check:** `npx hyperframes check` with no overflowing text. Export stills at 1.3 s, 4.3 s and 7 s. Verify every figure against its source.

**Don't:** no more than three rows, no invented or bent figures, no real brand logos, no declaring a winner.
