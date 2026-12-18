# Call-to-action end card (Remotion) — remix prompt

Dán một trong hai bản dưới đây cho agent của bạn. Prompt làm ra một video *tương tự*; muốn đúng từng khung hình thì dùng thư mục `demo/`.
Paste one of the two versions into your agent. The prompt makes something *like* the demo; for the exact frames use `demo/`.

## Tiếng Việt

Dùng Remotion (skill remotion-best-practices). Làm một component thẻ kết 6 giây, 1920×1080, 30 fps, cho video sản phẩm {product}.

**Đầu vào:** logo {logo} (SVG), lời kêu gọi "{headline}" với cụm từ cần nhấn đặt giữa hai dấu sao, địa chỉ web {url}, chữ trên hai nút "{button_1}" và "{button_2}", màu nhấn {accent}, ngôn ngữ {language}.

**Hướng:** một khung cuối chắc chắn, đọc được trong một cái liếc: logo nhỏ, lời kêu gọi to, địa chỉ web, hai nút. Nền gần đen (#0d0f14), chữ trắng ngà, một màu nhấn duy nhất dùng cho cụm từ nhấn, gạch chân và nút chính. Mọi thứ căn giữa. Font Be Vietnam Pro nạp bằng `@remotion/google-fonts/BeVietnamPro` với `subsets: ["latin", "vietnamese"]`.

**Cấu trúc:**
- 0 s: logo nhỏ (biểu tượng 76 px, tên 60 px) đã có mặt ngay khung đầu, mờ 35%, rồi trượt lên 26 px và rõ hẳn (0,8 s, expo.out). Khung đầu không bao giờ trống.
- 0,45 s: lời kêu gọi 112 px, đậm 800, trồi lên từng từ qua mặt nạ, xuất phát thấp hơn 1,6 lần chiều cao dòng để dấu chồng không ló ra trước (0,95 s, expo.out, cách nhau 0,08 s). Cụm từ nhấn mang màu nhấn.
- 1,15 s: địa chỉ web 48 px hiện lên; 1,35 s gạch chân 4 px màu nhấn quét từ trái sang.
- 1,5 s: hai nút bo tròn cao 104 px trồi lên, cách nhau 0,12 s: nút chính nền màu nhấn, nút phụ viền mảnh. Mỗi nút có một biểu tượng nét đơn (điện thoại, máy tính xách tay).
- 2,5 s đến hết Sequence: khung hình đứng yên. Không thoát.

**Dựng:**
- Chuẩn hoá mọi chuỗi về NFC, kể cả props. Tách lời kêu gọi theo từ, không theo ký tự.
- Mỗi từ có mặt nạ `overflow: hidden` riêng, chừa `0.32em` phía trên, `0.22em` phía dưới và `0.08em` hai bên (bù lại bằng margin âm): giãn chữ âm làm nét cuối của từ thò ra ngoài hộp.
- Vẽ nút bằng CSS và SVG nét đơn, logo là SVG viết thẳng trong component. Không dùng huy hiệu, logo hay tên riêng của cửa hàng ứng dụng nào.
- Mọi giá trị tính từ `useCurrentFrame()` qua `interpolate()`; không dùng CSS transition hay animation.
- Một file, một component được export; lời kêu gọi, địa chỉ web, tên thương hiệu, ngôn ngữ và màu nhấn là props có giá trị mặc định. Chữ theo ngôn ngữ nằm trong một đối tượng COPY.

**Kiểm tra:**
- `tsc --strict` không lỗi.
- Xuất ảnh bằng `npx remotion still` ở khung 84, 120 và 168 (2,8 s, 4 s, 5,6 s); phóng to lời kêu gọi và soi từng dấu (ả, ễ, í, ộ): không được mất nét nào, chữ nằm trong vùng an toàn 90%.

**Không làm:** không vẽ huy hiệu App Store hay Google Play, không cho nút nhấp nháy hay rung, không thêm con trỏ chuột giả, không quá một màu nhấn.

## English

Use Remotion (the remotion-best-practices skill). Make a 6-second end card component, 1920×1080, 30 fps, for a {product} video.

**Inputs:** logo {logo} (SVG), call to action "{headline}" with the phrase to highlight wrapped in stars, web address {url}, button labels "{button_1}" and "{button_2}", accent colour {accent}, language {language}.

**Direction:** a solid last frame that reads at a glance: small logo, big call to action, web address, two buttons. Near-black ground (#0d0f14), off-white type, one accent colour used for the highlighted phrase, the underline and the primary button. Everything centred. Load Be Vietnam Pro with `@remotion/google-fonts/BeVietnamPro` and `subsets: ["latin", "vietnamese"]`.

**Structure:**
- 0 s: the small lockup (76 px mark, 60 px name) is already on the first frame at 35% opacity, then rises 26 px to full strength (0.8 s, expo.out). The first frame is never empty.
- 0.45 s: the 112 px, weight 800 call to action rises word by word through masks, starting 1.6 line-heights down so no stacked mark peeks out early (0.95 s, expo.out, 0.08 s apart). The highlighted phrase is in the accent colour.
- 1.15 s: the 48 px web address fades up; at 1.35 s a 4 px accent underline sweeps in from the left.
- 1.5 s: two 104 px rounded pills rise 0.12 s apart: the primary filled with the accent, the secondary outlined. Each carries a simple line icon (phone, laptop).
- 2.5 s to the end of the Sequence: the frame holds still. No exit.

**Build:**
- NFC-normalise every string, props included. Split the headline by word, never by character.
- Give each word its own `overflow: hidden` mask with `0.32em` above, `0.22em` below and `0.08em` at the sides (paid back with negative margins): negative letter-spacing makes a word's last glyph overhang its box.
- Draw the pills in CSS with simple SVG line icons; the logo is SVG written inside the component. No app store badge, logo or store name.
- Every value comes from `useCurrentFrame()` through `interpolate()`; no CSS transitions or animations.
- One file, one exported component; headline, URL, brand name, language and accent are props with defaults. Per-language copy lives in a COPY object.

**Check:**
- `tsc --strict` passes.
- Export stills with `npx remotion still` at frames 84, 120 and 168 (2.8 s, 4 s, 5.6 s); zoom on the headline and inspect every mark (ả, ễ, í, ộ): no part of any glyph missing, all text inside the 90% safe area.

**Don't:** no App Store or Google Play badges, no blinking or shaking buttons, no fake mouse cursor, no more than one accent colour.
