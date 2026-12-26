# Timeline along a road — remix prompt

Dán một trong hai bản dưới đây cho agent của bạn. Prompt làm ra một video *tương tự*; muốn đúng từng khung hình thì dùng thư mục `demo/`.
Paste one of the two versions into your agent. The prompt makes something *like* the demo; for the exact frames use `demo/`.

## Tiếng Việt

Dùng skill HyperFrames. Làm một video dòng thời gian 12 giây, 1920×1080, 30 fps, kể chặng đường của {brand}.

**Đầu vào:** tên thương hiệu "{brand}", bốn mốc {stops}, mỗi mốc gồm năm và một câu ngắn (tối đa hai dòng, khoảng 35 ký tự), mỗi mốc một vật để vẽ {objects}, màu nhấn {accent}, ngôn ngữ {language}.

**Hướng:** tươi, phẳng như giấy cắt; trời xanh nhạt chuyển sang màu kem, đồng cỏ (#9ccf6b), đường cát (#f6e3b8), năm màu tím đậm (#4b2c82), một màu nhấn. Hình vẽ bằng SVG, không dùng ảnh. Font Be Vietnam Pro đi kèm file.

**Cấu trúc:**
- Bốn mốc đặt nối tiếp theo chiều sâu, cách nhau 2600 px; cây và nhà nhỏ dày hai bên đường.
- 0 s: máy quay tiến đến mốc 1 trong 1,3 s (power3.out); vật thứ nhất mọc lên, năm bật lên ở 0,1 s.
- 2,75 s, 5,5 s và 8,25 s: máy quay chạy đến mốc kế tiếp trong 1,5 s (power2.inOut). Mốc cũ mờ đi, mốc mới hiện rõ, vật mọc từ đất, năm bật lên (back.out).
- Mỗi mốc: năm cỡ 270 px, câu mô tả 62 px đậm 800 trên nền kem, hình ở phía đối diện; đổi bên luân phiên.
- 9,78 s: máy quay nhích rất chậm đến hết.
- Tên thương hiệu trong nhãn màu nhấn ở góc trái trên; nhãn "Nội dung mẫu" ở góc phải khi số liệu là mẫu.

**Dựng:**
- CSS 3D với `perspective: 1100px`; mọi vật đứng là tấm phẳng quay mặt về máy quay. Mặt đường vẽ phẳng đứng yên, chỉ vạch giữa đường di chuyển.
- Chuẩn hoá mọi chuỗi về NFC; chữ tiếng Việt cần dòng cao khoảng 1,3 để dấu không chạm nhau.
- Rải cây bằng số ngẫu nhiên có hạt giống.
- Tên thương hiệu, ngôn ngữ và màu nhấn là biến của composition.

**Kiểm tra:**
- `npx hyperframes check`; đọc kỹ từng cảnh báo trước khi chấp nhận.
- Xuất ảnh ở 2 s, 4,9 s và 11 s; chữ phải trọn trong khung hình và không đè lên hình vẽ.

**Không làm:** không bịa năm tháng rồi trình bày như thật, không lắc hay xoay máy quay, không dừng ở một mốc quá ngắn để đọc.

## English

Use the HyperFrames skill. Make a 12-second timeline video, 1920×1080, 30 fps, telling the story of {brand}.

**Inputs:** brand name "{brand}", four stops {stops}, each a year with a short line (two rows at most, about 35 characters), one object to draw per stop {objects}, accent colour {accent}, language {language}.

**Direction:** bright, flat like cut paper; a pale blue sky fading to cream, grass (#9ccf6b), a sandy road (#f6e3b8), deep purple years (#4b2c82), one accent. SVG drawings, no photos. Ship Be Vietnam Pro as font files.

**Structure:**
- Four stops in depth, 2600 px apart; trees and little houses crowd both sides of the road.
- 0 s: the camera reaches stop 1 over 1.3 s (power3.out); the first object grows, its year pops at 0.1 s.
- 2.75 s, 5.5 s and 8.25 s: the camera drives to the next stop over 1.5 s (power2.inOut). The old stop fades, the new one appears, its object grows from the ground, its year pops (back.out).
- Each stop: a 270 px year, a 62 px weight 800 line on a cream strip, the drawing on the opposite side; sides alternate.
- 9.78 s: the camera creeps to the end.
- The brand name in an accent pill top left; a "Sample content" tag top right when the dates are samples.

**Build:**
- CSS 3D with `perspective: 1100px`; everything standing is a flat cut-out facing the camera. The road is a still flat drawing; only the centre dashes move.
- NFC-normalise every string; Vietnamese needs a line height of about 1.3 so marks do not touch.
- Scatter trees with a seeded random generator.
- Brand name, language and accent are composition variables.

**Check:**
- `npx hyperframes check`; read each warning before accepting it.
- Export stills at 2 s, 4.9 s and 11 s; text must be whole in frame and clear of the drawings.

**Don't:** no invented dates presented as real, no camera shake or roll, no stop too short to read.
