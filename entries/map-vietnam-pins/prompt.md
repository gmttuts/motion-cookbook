# Vietnam map with pins — remix prompt

Dán một trong hai bản dưới đây cho agent của bạn. Prompt làm ra một video *tương tự*; muốn đúng từng khung hình thì dùng thư mục `demo/`.
Paste one of the two versions into your agent. The prompt makes something *like* the demo; for the exact frames use `demo/`.

## Tiếng Việt

Dùng skill HyperFrames. Làm một cảnh bản đồ Việt Nam 8,5 giây, 1920×1080, 30 fps: đường viền vẽ dần, rồi ghim rơi xuống từng thành phố kèm nhãn trong khi một bộ đếm tăng lên.

**Đầu vào:** danh sách thành phố {cities} (tên tiếng Việt, tên tiếng Anh, kinh độ, vĩ độ), tiêu đề "{headline}" có chỗ {n} cho con số, câu phụ "{subline}", màu nhấn {accent}, ngôn ngữ {language}.

**Hướng:** tối giản, kiểu đồ hoạ thông tin; nền gần đen (#0d0f14), lưới kinh vĩ rất mờ, đất liền là một mảng sáng nhẹ với nét viền trắng ngà, một màu nhấn duy nhất cho ghim và con số. Cột chữ bên trái, bản đồ bên phải. Font Be Vietnam Pro đi kèm file (có bộ chữ tiếng Việt).

**Cấu trúc:**
- 0,15 s: dòng nhỏ viết hoa màu nhấn, rồi phần đầu tiêu đề (64 px) và con số 0 (300 px, đậm 800) trồi lên từ mặt nạ.
- 0,35–2,35 s: hai nét viền cùng xuất phát từ cực Bắc và chạy xuống mũi Cà Mau: một theo bờ biển, một theo biên giới.
- 1,9 s: đất liền và các đảo ven bờ sáng lên.
- 2,15 s: quần đảo Hoàng Sa và Trường Sa hiện từng chấm, rồi nhãn "QĐ. Hoàng Sa", "QĐ. Trường Sa", chữ "Biển Đông" và dòng nguồn bản đồ.
- 3,05 s trở đi, cách nhau 0,55 s: mỗi ghim rơi xuống một thành phố (rơi 0,3 s power2.in, nảy 9 px rồi đứng yên), toả một vòng sóng duy nhất, kéo đường dẫn ra nhãn tên đặt ngoài biển; con số tăng đúng lúc ghim chạm đất.
- Sau ghim cuối 0,3 s: câu phụ hiện theo từng từ. Giữ yên đến 8 s, rồi cột chữ trượt lên và bản đồ mờ đi.

**Dựng:**
- Dữ liệu bản đồ chỉ lấy từ nguồn phạm vi công cộng hoặc giấy phép mở, ví dụ Natural Earth 1:10m (phạm vi công cộng). Ghi URL, phiên bản, giấy phép và cách xử lý (phép chiếu, mức đơn giản hoá) vào một file SOURCE.md cạnh demo. Không chép đường viền từ bản đồ có bản quyền hay ảnh chụp bản đồ.
- **Bản đồ phải có quần đảo Hoàng Sa và Trường Sa là một phần của Việt Nam**, vẽ đúng vị trí ngoài Biển Đông, cùng kiểu với đất liền, có nhãn. Natural Earth gắn hai quần đảo cho nước khác hoặc ghi "chưa xác định": lấy hình học của từng đảo ở lớp vùng tranh chấp (hoặc lớp quan điểm Việt Nam `admin_0_countries_vnm`) và vẽ như lãnh thổ Việt Nam. Đảo nhỏ hơn một điểm ảnh thì vẽ thành chấm tại tâm của nó.
- Không vẽ nước láng giềng, hoặc chỉ là mảng mờ không có đường biên khiến người xem hiểu quần đảo thuộc nước khác. Gọi vùng biển là "Biển Đông".
- Chiếu Mercator (hoặc equirectangular, ghi rõ), đơn giản hoá Douglas–Peucker khoảng 0,5 px rồi nhúng thành path SVG trong trang. Đặt ghim bằng đúng hàm chiếu đó từ kinh độ, vĩ độ.
- Vẽ nét bằng tween thuộc tính `attr: { "stroke-dashoffset": 1.02 }` → `0` trên `pathLength="1"` với `stroke-dasharray="1 2"`; tween thuộc tính CSS thì nét nhảy một lần ra đủ.
- Con số là hàm của thời gian timeline (số ghim đã chạm đất), định dạng bằng `Intl.NumberFormat`; không dùng timer.
- Nhãn thành phố đặt ngoài biển với đường dẫn, không đè lên bờ biển, quần đảo hay nhãn khác: Việt Nam dài và hẹp, nhãn đặt sát ghim ở Hà Nội hay TP. Hồ Chí Minh sẽ cắt ngang bờ biển.
- Màu trong CSS (`fill: var(--accent)`), không ghi cứng trong thuộc tính SVG. Chuẩn hoá mọi chuỗi về NFC; mặt nạ chừa 0,32 em phía trên và 0,18 em phía dưới; chữ ẩn bắt đầu ở `yPercent: 155`.

**Kiểm tra:**
- `npx hyperframes check` không có lỗi và không có `line_unread`.
- Xuất ảnh mỗi 0,5 s cho cả hai ngôn ngữ; phóng to nhãn và hai quần đảo: chấm đảo thấy rõ, nhãn không chạm bờ biển hay chấm đảo, dấu tiếng Việt không bị cắt ("Đà Nẵng", "QĐ. Trường Sa", "Biển Đông" viết hoa).
- So vị trí ghim với toạ độ thật của thành phố.

**Không làm:** không bỏ Hoàng Sa hay Trường Sa, không vẽ chúng khác kiểu đất liền, không dùng tên biển khác "Biển Đông", không vẽ biên giới nước khác quanh hai quần đảo, không dùng dữ liệu bản đồ không rõ giấy phép, không để ghim nảy mãi hay vòng sóng lặp, không bịa số liệu mà không ghi là minh hoạ.

## English

Use the HyperFrames skill. Make an 8.5-second map of Vietnam, 1920×1080, 30 fps: the outline draws in, then pins drop on each city with a label while a counter steps up.

**Inputs:** the cities {cities} (Vietnamese name, English name, longitude, latitude), a headline "{headline}" with a {n} slot for the number, a subline "{subline}", accent colour {accent}, language {language}.

**Direction:** minimal, infographic; near-black ground (#0d0f14), a very faint latitude and longitude grid, the land as a light tint with an off-white outline, a single accent colour for the pins and the number. Text column on the left, map on the right. Ship Be Vietnam Pro as font files (it covers Vietnamese).

**Structure:**
- 0.15 s: a small uppercase accent line, then the start of the headline (64 px) and the number 0 (300 px, weight 800) rise out of masks.
- 0.35–2.35 s: two outline strokes both start at the northern tip and run down to the Cà Mau cape: one along the coast, one along the land border.
- 1.9 s: the mainland and coastal islands fill in.
- 2.15 s: the Hoang Sa and Truong Sa islands appear dot by dot, then the labels "Hoang Sa (Paracel) Islands", "Truong Sa (Spratly) Islands", "East Sea" and the map source line.
- From 3.05 s, 0.55 s apart: each pin drops on a city (0.3 s fall on power2.in, a 9 px rebound, then still), sends out one ring and draws a leader to its name, placed at sea; the number steps up as the pin lands.
- 0.3 s after the last pin: the subline appears word by word. Hold until 8 s, then the text column lifts and the map fades.

**Build:**
- Map data only from a public-domain or openly licensed source, e.g. Natural Earth 1:10m (public domain). Record the URL, version, licence and processing (projection, simplification) in a SOURCE.md next to the demo. Never trace an outline from a copyrighted map or a map screenshot.
- **The map must show the Hoang Sa (Paracel) and Truong Sa (Spratly) Islands as part of Vietnam**, at their real positions in the East Sea, in the mainland's style, labelled. Natural Earth attaches them to other countries or marks them indeterminate: take each island's geometry from the disputed-areas layer (or the Vietnam point-of-view layer `admin_0_countries_vnm`) and draw it as Vietnam's. Islands smaller than a pixel become dots at their centroids.
- Draw no neighbouring countries, or only as a faint tint with no borders that suggest the islands belong elsewhere. Call the sea "East Sea" (vi "Biển Đông"), never "South China Sea".
- Mercator projection (or equirectangular, stated), Douglas–Peucker simplification at about 0.5 px, embedded as SVG paths in the page. Place the pins with the same projection from longitude and latitude.
- Draw strokes by tweening the attribute, `attr: { "stroke-dashoffset": 1.02 }` → `0`, on `pathLength="1"` with `stroke-dasharray="1 2"`; tweening the CSS property makes the stroke jump to whole in one frame.
- The number is a function of timeline time (how many pins have landed), formatted with `Intl.NumberFormat`; English plurals with `Intl.PluralRules`. No timers.
- Put city labels at sea with a leader, clear of the coastline, the island groups and each other: Vietnam is long and narrow, and a label next to the Hanoi or Ho Chi Minh City pin crosses the coast.
- Colours in CSS (`fill: var(--accent)`), never baked into SVG attributes. NFC-normalise every string; masks leave 0.32 em above and 0.18 em below; hidden text starts at `yPercent: 155`.

**Check:**
- `npx hyperframes check` with no errors and no `line_unread`.
- Export a still every 0.5 s in both languages; zoom on the labels and both island groups: the island dots are visible, no label touches the coast or an island dot, Vietnamese marks are not cut ("Đà Nẵng", "QĐ. Trường Sa", uppercase "Biển Đông").
- Compare the pin positions with the cities' real coordinates.

**Don't:** never leave out Hoang Sa or Truong Sa, never draw them in a different style from the mainland, never call the sea anything but "East Sea" / "Biển Đông", never draw other countries' borders around the islands, never use map data without a clear licence, no pins that keep bouncing or rings that repeat, no invented figures unless marked as illustrative.
