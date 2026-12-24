# New drink at the café — remix prompt

Dán một trong hai bản dưới đây cho agent của bạn. Prompt làm ra một video *tương tự*; muốn đúng từng khung hình thì dùng thư mục `demo/`.
Paste one of the two versions into your agent. The prompt makes something *like* the demo; for the exact frames use `demo/`.

## Tiếng Việt

Dùng skill HyperFrames. Làm video dọc 1080×1920, 30 fps, 8–10 giây, giới thiệu món mới {item} của quán.

**Đầu vào:** tên món {item}, giá {price}, ghi chú ngắn {note}, các lớp trong ly {layers}, ba món khác kèm giá {menu}, lời mời đặt {order}, ảnh món {photo} nếu có, màu nhấn {accent}, ngôn ngữ {language}.

**Hướng:** sạch, mát, đồ uống là nhân vật chính. Nền xanh đậm #133f31, chữ kem #fff8ea, màu nhấn cho giá và ống hút. Font Be Vietnam Pro đi kèm file.

**Cấu trúc:**
- Suốt video: ly nằm giữa, từ y 990 đến 1640, trên một vòng tròn sáng hơn nền. Chữ ở trên, y 300–840, căn trái x 120.
- 0 s: "Món mới" và {item} cỡ 122 px đã có sẵn. Topping rơi vào ly trống, cách nhau 0,05 s.
- 1–3 s: pha theo đúng thứ tự {layers}: mỗi lớp dâng lên 0,7–1,4 s trong lòng ly, đá thả vào sau cùng.
- 3 s: ống hút cắm xuống 0,5 s; đúng lúc đó {price} hiện lên cỡ 152 px, dưới là {note}.
- 5,3 s: {menu}, mỗi món một hàng: tên bên trái, giá bên phải, vào so le 0,09 s; cuối cùng là {order}. Giữ yên ít nhất 3 s.

**Dựng:** ly là khuôn cắt SVG, các lớp nước lớn dần bằng scaleY từ đáy. Có {photo} nền trong thì thay ly vẽ bằng ảnh, cho ảnh trồi lên nhẹ, bỏ phần pha. Giá không xuống hàng, ký hiệu ₫ cùng font.

**Kiểm tra:** `npx hyperframes check` không có `outside_safe_zone` và `contrast_aa_failure`. Tên món dài nhất không đè lên giá. Giá đúng từng số.

**Không làm:** không quá 5 món, không tự thêm món hay giá, không chữ chạy ngang, không logo hãng đồ uống.

## English

Use the HyperFrames skill. Make a 1080×1920 vertical video at 30 fps, 8–10 seconds, introducing the café's new drink {item}.

**Inputs:** drink name {item}, price {price}, a short note {note}, the layers in the cup {layers}, three more items with prices {menu}, how to order {order}, a photo {photo} if there is one, accent colour {accent}, language {language}.

**Direction:** clean and cool, with the drink as the hero. Deep green ground #133f31, cream text #fff8ea, the accent for the price and the straw. Ship Be Vietnam Pro as font files.

**Structure:**
- Throughout: the cup stands in the middle, y 990 to 1640, on a circle lighter than the ground. The words sit above, y 300–840, left-aligned at x 120.
- 0 s: "New" and {item} at 122 px are already there. The topping falls into the empty cup, 0.05 s apart.
- 1–3 s: the drink is made in the order of {layers}: each layer rises over 0.7–1.4 s inside the cup, and the ice drops in last.
- 3 s: the straw goes in over 0.5 s; at that moment {price} appears at 152 px with {note} below it.
- 5.3 s: {menu}, one row per item: name on the left, price on the right, 0.09 s apart; {order} comes last. Hold for at least 3 s.

**Build:** the cup is an SVG clip shape and the liquids grow with scaleY from the bottom. With a cut-out {photo}, use it instead of the drawn cup, let it rise gently and skip the making. Prices never wrap, and the currency sign uses the same font.

**Check:** `npx hyperframes check` with no `outside_safe_zone` or `contrast_aa_failure`. The longest name never touches its price. Every price is right to the digit.

**Don't:** no more than 5 items, no invented items or prices, no scrolling text, no drink brand logos.
