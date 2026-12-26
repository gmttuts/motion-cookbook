# Event invitation (vertical) — remix prompt

Dán một trong hai bản dưới đây cho agent của bạn. Prompt làm ra một video *tương tự*; muốn đúng từng khung hình thì dùng thư mục `demo/`.
Paste one of the two versions into your agent. The prompt makes something *like* the demo; for the exact frames use `demo/`.

## Tiếng Việt

Dùng skill HyperFrames. Làm thiệp mời dạng video dọc 8,5 giây, 1080×1920, 30 fps, cho sự kiện {event}.

**Đầu vào:** lời mời "{greeting}", tên sự kiện "{event}" (hai dòng, khoảng 20 ký tự), thứ và tháng "{day}", số ngày {date}, giờ "{time}", địa điểm "{place}", màu nhấn {accent}, ngôn ngữ {language}.

**Hướng:** trang nhã, ấm, gần gũi; nền xanh lá đậm (#123a30), thiệp màu kem (#fbf3e1), chữ xanh đậm (#17362d), viền vàng (#b98a3a), một màu nhấn. Cành lá vẽ phẳng và vài chiếc lá rơi chậm. Font Be Vietnam Pro đi kèm file.

**Cấu trúc:**
- 0 s: phong bì 900×620 px đang nghiêng, thẳng lại trong 1 s (expo.out).
- 0,55 s: con dấu tròn màu nhấn nở nhẹ rồi thu mất. 0,8 s: nắp phong bì lật 180° trong 0,8 s.
- 1,5 s: thiệp 820×1040 px trượt lên khỏi túi; khoảng 2,2 s tiến ra trước, hơi phóng to, còn phong bì hạ xuống.
- 2,6 s: viền vàng tự vẽ. 2,7 s: {greeting} (34 px). 2,9 s: {event} (114 px, đậm 800) nhô lên từng từ.
- 3,55 s: số {date} 156 px màu nhấn; 3,75 s: {day} và {time} trượt vào hai bên. 4,05 s: {place} (44 px).
- Sau đó giữ yên đến 8,5 s để đọc.

**Dựng:**
- Phong bì, con dấu, lá vẽ bằng SVG; lá đặt bằng số ngẫu nhiên có hạt giống.
- Chuẩn hoá mọi chuỗi về NFC. Chữ hiện từng từ qua mặt nạ chừa 0,32em phía trên và 0,2em phía dưới để không cắt dấu chồng và dấu nặng.
- Địa điểm, ngôn ngữ, màu nhấn là biến của composition.

**Kiểm tra:**
- `npx hyperframes check`; xem lại từng cảnh báo.
- Xuất ảnh ở 0,4 s, 1,9 s và 6 s. Ngày, thứ, giờ, địa điểm đúng từng chữ; thứ khớp với ngày.

**Không làm:** không tự bịa ngày giờ hay địa chỉ, không dùng logo thật khi chưa được phép, không chớp nháy.

## English

Use the HyperFrames skill. Make an 8.5-second vertical video invitation, 1080×1920, 30 fps, for the event {event}.

**Inputs:** greeting "{greeting}", event name "{event}" (two lines, about 20 characters), weekday and month "{day}", day number {date}, time "{time}", venue "{place}", accent colour {accent}, language {language}.

**Direction:** graceful, warm, personal; a deep green ground (#123a30), a cream card (#fbf3e1), dark green type (#17362d), a gold border (#b98a3a) and one accent. Flat-drawn sprigs and a few slowly falling leaves. Ship Be Vietnam Pro as font files.

**Structure:**
- 0 s: a tilted 900×620 px envelope straightens over 1 s (expo.out).
- 0.55 s: a round accent seal swells slightly and shrinks away. 0.8 s: the flap turns 180° in 0.8 s.
- 1.5 s: an 820×1040 px card slides out of the pocket; at about 2.2 s it comes to the front, slightly larger, while the envelope sinks.
- 2.6 s: the gold border draws. 2.7 s: {greeting} (34 px). 2.9 s: {event} (114 px, weight 800) rises word by word.
- 3.55 s: {date} at 156 px in the accent; 3.75 s: {day} and {time} slide in beside it. 4.05 s: {place} (44 px).
- Then hold until 8.5 s for reading.

**Build:**
- Envelope, seal and leaves in SVG; place leaves with seeded random numbers.
- NFC-normalise every string. Word masks keep 0.32em above and 0.2em below so stacked marks and the dot below are not cut.
- Venue, language and accent are composition variables.

**Check:**
- `npx hyperframes check`; review every warning.
- Export stills at 0.4 s, 1.9 s and 6 s. Date, weekday, time and venue match the inputs exactly; the weekday matches the date.

**Don't:** no made-up dates or addresses, no real logos without permission, no flashing.
