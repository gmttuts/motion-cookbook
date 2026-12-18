# Price card — remix prompt

Dán một trong hai bản dưới đây cho agent của bạn. Prompt làm ra một video *tương tự*; muốn đúng từng khung hình thì dùng thư mục `demo/`.
Paste one of the two versions into your agent. The prompt makes something *like* the demo; for the exact frames use `demo/`.

## Tiếng Việt

Dùng skill HyperFrames. Làm một thẻ bảng giá 6 giây, 1920×1080, 30 fps, cho gói {plan}.

**Đầu vào:** tên gói "{plan}", giá {price} theo tiền tệ {currency}, kỳ hạn "{period}", ba quyền lợi {benefits}, nút "{cta}", màu nhấn {accent}, ngôn ngữ {language}.

**Hướng:** gọn gàng, đáng tin; nền gần đen (#0d0f14), một thẻ tối (#151922) bo góc 40 px ở giữa khung, chữ trắng ngà, một màu nhấn duy nhất cho dấu tích và nút. Giá là thứ lớn nhất trong thẻ. Font Be Vietnam Pro đi kèm file (có bộ chữ tiếng Việt).

**Cấu trúc:**
- 0,1 s: thẻ trượt lên 70 px và rõ dần (expo.out, 1 s).
- 0,35 s: tên gói 60 px, đậm 800, trồi lên từ mặt nạ; mô tả 32 px màu xám hiện theo.
- 0,7 s: giá 120 px trồi lên từ mặt nạ; 1,05 s: "/tháng" hiện sau.
- 1,25 s: đường kẻ mảnh quét từ trái sang.
- 1,45 s: ba quyền lợi 36 px, cách nhau 0,22 s; vòng tròn bật ra, dấu tích tự vẽ bằng nét SVG, chữ trượt vào 16 px.
- 2,35 s: nút bo tròn màu nhấn, chữ tối, trượt lên.
- 2,6 s: dòng "Giá minh hoạ" dưới thẻ (bỏ đi nếu là giá thật).
- 5,45 s: thẻ trượt lên và mờ đi.

**Dựng:**
- Định dạng giá bằng `Intl.NumberFormat` với `style: "currency"`: `vi-VN` + `VND` cho "199.000 ₫", `en-US` + `USD` cho "$7.99". Không tự ghép chuỗi tiền tệ.
- Dùng `formatToParts` để đặt ký hiệu tiền nhỏ hơn mà vẫn giữ đúng chữ Intl trả về: "₫" đứng sau, trên đường chân chữ, ngay trước "/tháng"; "$" đứng trước và nâng lên.
- Ký hiệu ₫ (U+20AB) chỉ có trong bộ chữ tiếng Việt của Be Vietnam Pro: `unicode-range` của file đó phải có U+20AB, nếu không ₫ sẽ hiện bằng font hệ thống mà không báo lỗi.
- Dấu tích: `<path pathLength="1">` với `stroke-dasharray: 1`, tween `strokeDashoffset` từ 1 về 0.
- Chuẩn hoá mọi chuỗi về NFC. Mặt nạ chừa 0,32 em phía trên và 0,18 em phía dưới.
- Mỗi quyền lợi giữ trong một dòng; viết ngắn thay vì thu nhỏ chữ.

**Kiểm tra:**
- `npx hyperframes check` không có lỗi, không có `first_frame_empty`.
- Xuất ảnh ở 4,2 s cho cả hai ngôn ngữ và cắt cận phần giá ở độ phân giải gốc: ₫ phải cùng nét với chữ số. So với một bản tạm đã bỏ U+20AB khỏi `unicode-range`: hai ảnh phải khác nhau.
- Bản tiếng Anh: không quyền lợi nào vượt khỏi mép trong của thẻ.

**Không làm:** không so sánh nhiều gói, không gạch giá cũ, không hiệu ứng nảy trên nút, không logo cửa hàng ứng dụng hay phương thức thanh toán thật.

## English

Use the HyperFrames skill. Make a 6-second pricing card, 1920×1080, 30 fps, for the plan {plan}.

**Inputs:** plan name "{plan}", price {price} in {currency}, billing period "{period}", three benefits {benefits}, button "{cta}", accent colour {accent}, language {language}.

**Direction:** clean and trustworthy; near-black ground (#0d0f14), one dark card (#151922) with 40 px corners in the middle of the frame, off-white type, a single accent colour for the check marks and the button. The price is the biggest thing on the card. Ship Be Vietnam Pro as font files (it covers Vietnamese).

**Structure:**
- 0.1 s: the card slides up 70 px and fades in (expo.out, 1 s).
- 0.35 s: the 60 px, weight 800 plan name rises out of a mask; a 32 px grey description follows.
- 0.7 s: the 120 px price rises out of a mask; 1.05 s: "/month" fades in after it.
- 1.25 s: a thin rule sweeps in from the left.
- 1.45 s: three 36 px benefits, 0.22 s apart; the circle pops in, the check mark draws itself as an SVG stroke, the text slides in 16 px.
- 2.35 s: a rounded accent button with dark text slides up.
- 2.6 s: a "Sample pricing" line under the card (drop it for real prices).
- 5.45 s: the card lifts and fades out.

**Build:**
- Format the price with `Intl.NumberFormat` in `style: "currency"`: `vi-VN` + `VND` for "199.000 ₫", `en-US` + `USD` for "$7.99". Never concatenate currency strings by hand.
- Use `formatToParts` to set the currency sign smaller while keeping exactly the text Intl returns: "₫" after the amount, on the baseline, right before "/tháng"; "$" before it and raised.
- The ₫ sign (U+20AB) exists only in Be Vietnam Pro's Vietnamese subset: that file's `unicode-range` must include U+20AB, or ₫ silently renders in a system font.
- Check marks: `<path pathLength="1">` with `stroke-dasharray: 1`, tween `strokeDashoffset` from 1 to 0.
- NFC-normalise every string. Masks keep 0.32 em above and 0.18 em below.
- Keep each benefit on one line; shorten the copy rather than shrinking the type.

**Check:**
- `npx hyperframes check` with no errors and no `first_frame_empty`.
- Export stills at 4.2 s in both languages and crop the price at full resolution: ₫ must share the digits' stroke. Compare with a temporary copy that drops U+20AB from `unicode-range`: the two crops must differ.
- English version: no benefit runs past the card's inner edge.

**Don't:** no multi-plan comparison, no struck-through old price, no bounce on the button, no real app-store or payment logos.
