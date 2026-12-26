# Course introduction — remix prompt

Dán một trong hai bản dưới đây cho agent của bạn. Prompt làm ra một video *tương tự*; muốn đúng từng khung hình thì dùng thư mục `demo/`.
Paste one of the two versions into your agent. The prompt makes something *like* the demo; for the exact frames use `demo/`.

## Tiếng Việt

Dùng skill HyperFrames. Làm video 8 giây, 1920×1080, 30 fps, giới thiệu khoá học {course}.

**Đầu vào:** tên khoá "{course}" (tối đa ba dòng, khoảng 32 ký tự), số buổi "{length}", ngày khai giảng "{start}", tên ngắn của bốn buổi {lessons}, mỗi buổi một đồ vật {objects}, màu nhấn {accent}, ngôn ngữ {language}.

**Hướng:** vui, sáng, như đồ chơi; nền vàng (#ffd65c), chữ tím than (#2a1c5a), bốn bậc tím, xanh ngọc, hồng, cam. Vẽ phẳng đẳng cự bằng SVG, không dùng ảnh. Font Be Vietnam Pro đi kèm file.

**Cấu trúc:**
- 0 s: bậc 1 đã đứng sẵn, nhân vật là chiếc điện thoại có mặt, tay, chân đứng trên đó; đồ vật đầu bật ra ở 0,25 s.
- 0,2 s: tên khoá 120 px, đậm 800, ở góc trái trên, trồi lên từng từ.
- 0,77 s: bậc 2 đến 4 trồi từ dưới lên, cách nhau 0,32 s (back.out); đồ vật bật ra sau đó.
- 1,3 s và 1,5 s: hai nhãn tròn 42 px ghi số buổi và ngày khai giảng.
- 2,5 s, 3,45 s và 4,4 s: nhân vật nhún, nhảy lên bậc kế, chạm xuống thì đồ vật nảy nhẹ.
- 5,1 s: màn chiếu ở đỉnh sáng lên, 26 mảnh pháo giấy bung ra; giữ đến hết.

**Dựng:**
- Tính toạ độ bằng một hàm chiếu đẳng cự; chữ trên mặt bậc nghiêng theo mặt bằng ma trận SVG, ghi số thứ tự rồi tên buổi.
- Tách chuyển động nhân vật thành lớp đi ngang và lớp nhún nhảy.
- Chuẩn hoá mọi chuỗi về NFC; mỗi từ của tên khoá có mặt nạ chừa chỗ cho dấu.
- Ngày khai giảng, ngôn ngữ và màu nhấn là biến của composition.

**Kiểm tra:**
- `npx hyperframes check`; nhãn bậc nào bị che thì chỉ được che thoáng qua.
- Xuất ảnh ở 2,3 s, 4,2 s và 6,8 s; soi dấu trên chữ nghiêng theo mặt bậc.

**Không làm:** không hứa kết quả mà khoá học không bảo đảm, không dùng ảnh học viên, không để đồ vật che nhãn khi cảnh đã đứng yên.

## English

Use the HyperFrames skill. Make an 8-second video, 1920×1080, 30 fps, introducing the course {course}.

**Inputs:** course name "{course}" (three lines at most, about 32 characters), length "{length}", start date "{start}", short names for four lessons {lessons}, one object per lesson {objects}, accent colour {accent}, language {language}.

**Direction:** cheerful, bright, toy-like; a yellow ground (#ffd65c), deep indigo type (#2a1c5a), four steps in violet, teal, pink and orange. Flat isometric SVG, no photos. Ship Be Vietnam Pro as font files.

**Structure:**
- 0 s: step 1 is already standing, with a phone character (face, arms, legs) on it; the first object pops at 0.25 s.
- 0.2 s: the 120 px, weight 800 course name rises word by word at top left.
- 0.77 s: steps 2 to 4 rise from below, 0.32 s apart (back.out); their objects pop after.
- 1.3 s and 1.5 s: two 42 px pills with the length and start date.
- 2.5 s, 3.45 s and 4.4 s: the character squashes and hops to the next step; the object bounces as it lands.
- 5.1 s: the screen at the top lights up and 26 confetti pieces burst; hold to the end.

**Build:**
- Compute positions with one isometric projection function; skew each label onto its face with an SVG matrix, number first, then the lesson name.
- Split the character's motion into a travel layer and a jump-and-squash layer.
- NFC-normalise every string; mask each word of the course name with room for marks.
- Start date, language and accent are composition variables.

**Check:**
- `npx hyperframes check`; a step label may only be covered in passing.
- Export stills at 2.3 s, 4.2 s and 6.8 s; inspect marks on the skewed labels.

**Don't:** no promised outcomes the course cannot guarantee, no photos of students, no object covering a label once the scene is still.
