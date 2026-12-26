# Opening countdown — remix prompt

Dán một trong hai bản dưới đây cho agent của bạn. Prompt làm ra một video *tương tự*; muốn đúng từng khung hình thì dùng thư mục `demo/`.
Paste one of the two versions into your agent. The prompt makes something *like* the demo; for the exact frames use `demo/`.

## Tiếng Việt

Dùng skill HyperFrames. Làm video đếm ngược khai mạc 9 giây, 1920×1080, 30 fps, cho {event}.

**Đầu vào:** tên sự kiện "{event}" (một dòng, khoảng 17 ký tự), ngày {date}, giờ mở cửa "{time}", màu nhấn {accent}, ngôn ngữ {language}.

**Hướng:** vui, rực, nhiều chiều sâu; nền tím đậm (#160f2e), khung bo tròn dày màu nhấn, vàng #ffc53d, xanh ngọc #19b8a6, chàm #5b6cff, hồng #f56aa8. Chữ trắng, Be Vietnam Pro đi kèm file.

**Cấu trúc:**
- 0 s: số 5 cỡ 760 px đã có ở khung đầu; máy quay bay qua đường hầm 22 khung (CSS 3D, cách nhau 500 px), khoảng 1000 px mỗi giây, cả đường hầm xoay chậm.
- 1–4 s: các số 4, 3, 2, 1, mỗi giây một số: hiện từ nhỏ trong 0,42 s (expo.out), đứng yên, phóng qua máy quay trong 0,34 s.
- 5 s: đường hầm mờ còn 34%, 48 hình tròn, vuông, tam giác bung ra.
- 5,1 s: {event} 176 px nhô lên từng từ. 5,75 s: {date} trong viên trắng. 5,95 s: {time} trượt vào. Giữ đến 9 s.

**Dựng:** chuẩn hoá NFC mọi chuỗi; mặt nạ từ chừa 0,32em trên và 0,2em dưới. Vị trí mảnh giấy tính bằng công thức cố định. Ngày, ngôn ngữ, màu nhấn là biến.

**Kiểm tra:** `npx hyperframes check`, xem lại từng cảnh báo. Xuất ảnh ở 0,55 s, 2,55 s và 7 s; ngày và giờ đúng với đầu vào.

**Không làm:** không chớp nháy hay đổi màu cả khung liên tục, không tự bịa ngày giờ, không nhét thêm chữ trong lúc đang đếm.

## English

Use the HyperFrames skill. Make a 9-second opening countdown, 1920×1080, 30 fps, for {event}.

**Inputs:** event name "{event}" (one line, about 17 characters), date {date}, opening time "{time}", accent colour {accent}, language {language}.

**Direction:** cheerful, bright, deep; a dark purple ground (#160f2e), thick rounded frames in the accent, yellow #ffc53d, teal #19b8a6, indigo #5b6cff and pink #f56aa8. White type, Be Vietnam Pro shipped as font files.

**Structure:**
- 0 s: a 760 px 5 is on the first frame; the camera flies through a tunnel of 22 frames (CSS 3D, 500 px apart) at about 1000 px a second while the tunnel turns slowly.
- 1–4 s: 4, 3, 2, 1, one a second: each grows in over 0.42 s (expo.out), stands, then flies past in 0.34 s.
- 5 s: the tunnel dims to 34% and 48 circles, squares and triangles burst out.
- 5.1 s: {event} at 176 px rises word by word. 5.75 s: {date} in a white pill. 5.95 s: {time} slides in. Hold to 9 s.

**Build:** NFC-normalise every string; word masks keep 0.32em above and 0.2em below. Place the shapes with a fixed formula. Date, language and accent are variables.

**Check:** `npx hyperframes check`, review every warning. Export stills at 0.55 s, 2.55 s and 7 s; date and time match the inputs.

**Don't:** no strobing or repeated full-frame colour changes, no made-up dates, no extra text while counting.
