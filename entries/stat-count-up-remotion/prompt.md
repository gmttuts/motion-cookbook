# Stat count-up (Remotion) — remix prompt

Dán một trong hai bản dưới đây cho agent của bạn. Prompt làm ra một video *tương tự*; muốn đúng từng khung hình thì dùng thư mục `demo/`.
Paste one of the two versions into your agent. The prompt makes something *like* the demo; for the exact frames use `demo/`.

## Tiếng Việt

Dùng Remotion (skill remotion-best-practices). Làm một component thẻ số liệu 5,5 giây, 1920×1080, 30 fps: một con số lớn đếm từ 0 lên {value}.

**Đầu vào:** con số {value}, nhãn "{label}", câu bối cảnh "{context}" (có chỗ {n} cho con số rút gọn), màu nhấn {accent}, ngôn ngữ {language}.

**Hướng:** tối giản, tự tin; nền gần đen (#0d0f14), chữ trắng ngà, một màu nhấn duy nhất. Con số là thứ lớn nhất trên màn hình. Font Be Vietnam Pro nạp bằng `@remotion/google-fonts/BeVietnamPro` với `subsets: ["latin", "vietnamese"]`.

**Cấu trúc:**
- 0,15 s: nhãn viết hoa màu nhấn, 36 px, trồi lên từ mặt nạ (expo.out).
- 0,3 s: số 0 cỡ 248 px, đậm 800, trồi lên.
- 0,45–2,0 s: đếm từ 0 đến {value} (power3.out); một thanh mảnh 6 px chạy đầy cùng nhịp.
- 2,0 s: con số chạm đích, phồng 3% trong 0,2 s cuối rồi lắng xuống bằng elastic nhẹ.
- 1,9 s: câu bối cảnh 52 px màu xám hiện theo từng từ (mờ sang rõ), con số rút gọn đậm và trắng.
- 2,35 s: dòng nhỏ "Số liệu minh hoạ" ở góc dưới (bỏ đi nếu số liệu là thật và có nguồn; khi đó ghi nguồn).
- 0,45 s trước khi hết (`useVideoConfig().durationInFrames`): cả khối trượt lên và mờ đi.

**Dựng:**
- Định dạng số bằng `Intl.NumberFormat`: `vi-VN` cho "1.200.000" và dạng rút gọn `{ notation: "compact", compactDisplay: "long" }` cho "1,2 triệu"; `en-US` cho "1,200,000" và "1.2M". Không tự chèn dấu chấm hay phẩy.
- Phép đếm tính từ `useCurrentFrame()`: giá trị = hàm easing của thời gian, làm tròn rồi định dạng ở mỗi khung hình. Không `setInterval`, không state, không CSS transition hay animation.
- Be Vietnam Pro không có chữ số đều rộng (`tnum`), nên `tabular-nums` không có tác dụng. Căn trái con số để nó dài ra về bên phải; nếu cần chữ số đều rộng, chọn font có `tnum`.
- Chuẩn hoá mọi chuỗi về NFC, kể cả props. Thay khoảng trắng trong "1,2 triệu" bằng khoảng trắng không ngắt dòng.
- Mặt nạ `overflow: hidden` chừa 0,32 em phía trên (dấu chồng như Ư, Ờ trong nhãn viết hoa) và 0,18 em phía dưới (dấu nặng).
- Một file, một component được export; con số, nhãn, màu nhấn và ngôn ngữ là props có giá trị mặc định; câu chữ theo ngôn ngữ nằm trong một đối tượng COPY.

**Kiểm tra:**
- `tsc --strict` không lỗi.
- Xuất ảnh bằng `npx remotion still` ở khung 30 (giữa phép đếm) và 114 cho cả hai ngôn ngữ: tiếng Việt phải là "1.200.000" và "1,2 triệu", tiếng Anh là "1,200,000" và "1.2M".
- Soi dấu của nhãn viết hoa tiếng Việt ("NGƯỜI DÙNG NHỊP").

**Không làm:** không đếm nhiều con số cùng lúc, không lắc hay phóng to cả khung, không để con số tiếp tục nhún sau khi đã lắng, không bịa số liệu mà không ghi là minh hoạ.

## English

Use Remotion (the remotion-best-practices skill). Make a 5.5-second stat card component, 1920×1080, 30 fps: one big number counting up from 0 to {value}.

**Inputs:** value {value}, label "{label}", context line "{context}" (with a {n} slot for the compact number), accent colour {accent}, language {language}.

**Direction:** minimal and confident; near-black ground (#0d0f14), off-white type, a single accent colour. The number is the biggest thing on screen. Load Be Vietnam Pro with `@remotion/google-fonts/BeVietnamPro` and `subsets: ["latin", "vietnamese"]`.

**Structure:**
- 0.15 s: a 36 px uppercase accent label rises out of a mask (expo.out).
- 0.3 s: a 248 px, weight 800 "0" rises into place.
- 0.45–2.0 s: count from 0 to {value} (power3.out); a 6 px bar fills in step.
- 2.0 s: the number lands, swelling 3% over the last 0.2 s, then settles with a light elastic.
- 1.9 s: the 52 px grey context line arrives word by word (blur to sharp), with the compact number in bold white.
- 2.35 s: a small "Illustrative figure" line at the bottom (drop it for a real, sourced number and show the source instead).
- 0.45 s before the end (`useVideoConfig().durationInFrames`): the block lifts and fades out.

**Build:**
- Format numbers with `Intl.NumberFormat`: `vi-VN` for "1.200.000" and `{ notation: "compact", compactDisplay: "long" }` for "1,2 triệu"; `en-US` for "1,200,000" and "1.2M". Never insert separators by hand.
- The count comes from `useCurrentFrame()`: an eased function of time, rounded and formatted on every frame. No `setInterval`, no state, no CSS transitions or animations.
- Be Vietnam Pro has no tabular figures (`tnum`), so `tabular-nums` does nothing. Left-align the number so it grows to the right; pick a font with `tnum` if you need fixed-width digits.
- NFC-normalise every string, props included. Join "1,2 triệu" with a no-break space.
- Give `overflow: hidden` masks 0.32 em above (stacked marks such as Ư, Ờ in the uppercase Vietnamese label) and 0.18 em below (the dot below).
- One file, one exported component; value, label, accent and language are props with defaults; per-language copy lives in a COPY object.

**Check:**
- `tsc --strict` passes.
- Export stills with `npx remotion still` at frames 30 (mid-count) and 114 in both languages: Vietnamese must read "1.200.000" and "1,2 triệu", English "1,200,000" and "1.2M".
- Inspect the marks on the uppercase Vietnamese label ("NGƯỜI DÙNG NHỊP").

**Don't:** no several numbers counting at once, no whole-frame shake or zoom, no bouncing after the number has settled, no invented figures unless marked as illustrative.
