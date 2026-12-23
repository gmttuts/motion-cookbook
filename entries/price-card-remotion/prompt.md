# Price card (Remotion) — remix prompt

Dán một trong hai bản dưới đây cho agent của bạn. Prompt làm ra một video *tương tự*; muốn đúng từng khung hình thì dùng thư mục `demo/`.
Paste one of the two versions into your agent. The prompt makes something *like* the demo; for the exact frames use `demo/`.

## Tiếng Việt

Dùng Remotion (skill remotion-best-practices). Làm một component thẻ bảng giá 6 giây, 1920×1080, 30 fps, cho gói {plan}.

**Đầu vào:** tên gói "{plan}", giá {price} theo tiền tệ {currency}, kỳ hạn "{period}", ba quyền lợi {benefits}, nút "{cta}", màu nhấn {accent}, ngôn ngữ {language}.

**Hướng:** gọn gàng, đáng tin; nền gần đen (#0d0f14), một thẻ tối (#151922) bo góc 40 px ở giữa khung, chữ trắng ngà, một màu nhấn duy nhất cho dấu tích và nút. Giá là thứ lớn nhất trong thẻ. Font Be Vietnam Pro nạp bằng `@remotion/google-fonts/BeVietnamPro` với `subsets: ["latin", "vietnamese"]`.

**Cấu trúc:**
- 0 s: thẻ, tên gói (60 px, đậm 800) và mô tả (32 px, màu xám) đã có sẵn từ khung hình đầu; cả thẻ trượt lên 46 px (expo.out, 0,9 s).
- 0,2 s: giá 120 px trồi lên từ mặt nạ; 0,55 s: "/tháng" hiện sau.
- 0,7 s: đường kẻ mảnh quét từ trái sang.
- 0,9 s: ba quyền lợi 36 px, cách nhau 0,22 s; vòng tròn bật ra, dấu tích tự vẽ bằng nét SVG, chữ trượt vào 16 px.
- 1,8 s: nút bo tròn màu nhấn, chữ tối, trượt lên.
- 2,05 s: dòng "Giá minh hoạ" dưới thẻ (bỏ đi nếu là giá thật).
- 3,3 s: ba dấu tích lần lượt nhún nhẹ (scale 1 → 1,16 → 1); 4,1 s: nút nhún theo (1 → 1,035 → 1), để đoạn giữ không đứng im.
- 0,55 s trước khi hết (`useVideoConfig().durationInFrames`): thẻ trượt lên và mờ đi.

**Dựng:**
- Định dạng giá bằng `Intl.NumberFormat` với `style: "currency"`: `vi-VN` + `VND` cho "199.000 ₫", `en-US` + `USD` cho "$7.99". Không tự ghép chuỗi tiền tệ.
- Dùng `formatToParts` để đặt ký hiệu tiền nhỏ hơn mà vẫn giữ đúng chữ Intl trả về: "₫" đứng sau, trên đường chân chữ, ngay trước "/tháng"; "$" đứng trước và nâng lên.
- Ký hiệu ₫ (U+20AB) chỉ có trong bộ con "vietnamese" của Be Vietnam Pro: thiếu bộ con đó thì ₫ hiện bằng font hệ thống mà không báo lỗi.
- Dấu tích: `<path pathLength={1}>` với `strokeDasharray={1}`, `strokeDashoffset` tính từ khung hình, 1 về 0.
- Chuẩn hoá mọi chuỗi về NFC. Mặt nạ chừa 0,32 em phía trên và 0,18 em phía dưới.
- Mỗi quyền lợi giữ trong một dòng; viết ngắn thay vì thu nhỏ chữ.
- Mọi giá trị tính từ `useCurrentFrame()` qua `interpolate()`; không dùng CSS transition hay animation.
- Một file, một component được export; tên gói, hai mức giá, ngôn ngữ và màu nhấn là props có giá trị mặc định.

**Kiểm tra:**
- `tsc --strict` không lỗi.
- Xuất ảnh bằng `npx remotion still` ở khung 102, 126 và 144 cho cả hai ngôn ngữ và cắt cận phần giá ở độ phân giải gốc: ₫ phải cùng nét với chữ số. So với một bản tạm chỉ nạp bộ con "latin": hai ảnh phải khác nhau.
- Bản tiếng Anh: không quyền lợi nào vượt khỏi mép trong của thẻ.

**Không làm:** không so sánh nhiều gói, không gạch giá cũ, không hiệu ứng nảy trên nút, không logo cửa hàng ứng dụng hay phương thức thanh toán thật.

## English

Use Remotion (the remotion-best-practices skill). Make a 6-second pricing card component, 1920×1080, 30 fps, for the plan {plan}.

**Inputs:** plan name "{plan}", price {price} in {currency}, billing period "{period}", three benefits {benefits}, button "{cta}", accent colour {accent}, language {language}.

**Direction:** clean and trustworthy; near-black ground (#0d0f14), one dark card (#151922) with 40 px corners in the middle of the frame, off-white type, a single accent colour for the check marks and the button. The price is the biggest thing on the card. Load Be Vietnam Pro with `@remotion/google-fonts/BeVietnamPro` and `subsets: ["latin", "vietnamese"]`.

**Structure:**
- 0 s: the card, the plan name (60 px, weight 800) and the description (32 px, grey) are already there in the first frame; the whole card slides up 46 px (expo.out, 0.9 s).
- 0.2 s: the 120 px price rises out of a mask; 0.55 s: "/month" fades in after it.
- 0.7 s: a thin rule sweeps in from the left.
- 0.9 s: three 36 px benefits, 0.22 s apart; the circle pops in, the check mark draws itself as an SVG stroke, the text slides in 16 px.
- 1.8 s: a rounded accent button with dark text slides up.
- 2.05 s: a "Sample pricing" line under the card (drop it for real prices).
- 3.3 s: the three check marks nod in turn (scale 1 → 1.16 → 1); 4.1 s: the button follows (1 → 1.035 → 1), so the hold does not freeze.
- 0.55 s before the end (`useVideoConfig().durationInFrames`): the card lifts and fades out.

**Build:**
- Format the price with `Intl.NumberFormat` in `style: "currency"`: `vi-VN` + `VND` for "199.000 ₫", `en-US` + `USD` for "$7.99". Never concatenate currency strings by hand.
- Use `formatToParts` to set the currency sign smaller while keeping exactly the text Intl returns: "₫" after the amount, on the baseline, right before "/tháng"; "$" before it and raised.
- The ₫ sign (U+20AB) exists only in Be Vietnam Pro's "vietnamese" subset: without that subset, ₫ silently renders in a system font.
- Check marks: `<path pathLength={1}>` with `strokeDasharray={1}` and a `strokeDashoffset` computed from the frame, 1 to 0.
- NFC-normalise every string. Masks keep 0.32 em above and 0.18 em below.
- Keep each benefit on one line; shorten the copy rather than shrinking the type.
- Every value comes from `useCurrentFrame()` through `interpolate()`; no CSS transitions or animations.
- One file, one exported component; plan name, both prices, language and accent are props with defaults.

**Check:**
- `tsc --strict` passes.
- Export stills with `npx remotion still` at frames 102, 126 and 144 in both languages and crop the price at full resolution: ₫ must share the digits' stroke. Compare with a temporary copy that loads only the "latin" subset: the two crops must differ.
- English version: no benefit runs past the card's inner edge.

**Don't:** no multi-plan comparison, no struck-through old price, no bounce on the button, no real app-store or payment logos.
