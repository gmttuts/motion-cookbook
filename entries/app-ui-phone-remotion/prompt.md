# Phone app demo (Remotion) — remix prompt

Dán một trong hai bản dưới đây cho agent của bạn. Prompt làm ra một video *tương tự*; muốn đúng từng khung hình thì dùng thư mục `demo/`.
Paste one of the two versions into your agent. The prompt makes something *like* the demo; for the exact frames use `demo/`.

## Tiếng Việt

Dùng Remotion (skill remotion-best-practices). Làm một component cảnh 7,5 giây, 1920×1080, 30 fps: điện thoại chạy ứng dụng {app} cạnh một tiêu đề.

**Đầu vào:** tiêu đề "{headline}", câu phụ "{subline}", tên ứng dụng {app}, nội dung lời chép "{transcript}", màu nhấn {accent}, ngôn ngữ {language}.

**Hướng:** gọn, tự tin, như video giới thiệu tính năng.
- Nền gần đen (#0d0f14), một quầng sáng màu nhấn rất nhẹ sau điện thoại.
- Bên trái: dòng nhỏ viết hoa màu nhấn, tiêu đề 104 px đậm 800, câu phụ 36 px màu xám.
- Bên phải: điện thoại vẽ bằng HTML/CSS, bo góc lớn, viền tối, chỉ có một chấm camera. Không logo hãng, không nút hay chi tiết của máy thật.
- Màn hình sáng (#f6f4ef), thẻ trắng bo 26 px, một màu nhấn duy nhất. Font Be Vietnam Pro nạp bằng `@remotion/google-fonts/BeVietnamPro` với `subsets: ["latin", "vietnamese"]`.

**Cấu trúc:**
- 0 s: điện thoại đã ló ở mép phải, trượt vào trong 1,3 s (expo.out). Dòng nhỏ, tiêu đề (từng từ, cách nhau 0,07 s), câu phụ lần lượt hiện lên.
- 0,9 s: bấm nút ghi (nút lún nhẹ), nhãn đổi thành "Đang ghi âm", đồng hồ đếm, sóng âm màu nhấn cuộn sang trái.
- 2,8 s: bấm dừng; sóng âm chuyển xám (`interpolateColors`) và đứng yên; thẻ "Bản chép lời" trồi lên.
- 3,1 s: lời chép được gõ ra từng grapheme trong 1,7 s, có con trỏ màu nhấn.
- 4,9 s: nhãn đổi thành "Bản chép lời"; giữ hình đến hết Sequence.

**Dựng:**
- Chuẩn hoá mọi chuỗi về NFC, kể cả props.
- Gõ chữ: tách bằng `Intl.Segmenter(lang, { granularity: "grapheme" })`, không dùng `split('')`. Đặt sẵn mọi grapheme đúng chỗ (ẩn bằng opacity) rồi hiện dần, để dấu không bao giờ tách khỏi chữ và dòng không nhảy khi gõ.
- Mỗi từ nằm trong một khối `white-space: nowrap` để không ngắt dòng giữa từ.
- Sóng âm: độ cao từng thanh là hàm của thời gian qua một hàm băm có seed (hoặc `random(seed)` của remotion); không dùng `Math.random()`. Đổi `scaleY`, không đổi `height`.
- Không có gì cần `overflow: hidden` trong màn hình; nếu có, chừa 0,32 em phía trên chữ.
- Mọi giá trị tính từ `useCurrentFrame()` qua `interpolate()`; không dùng CSS transition hay animation.
- Một file, một component được export; tiêu đề, màu nhấn và ngôn ngữ là props có giá trị mặc định.

**Kiểm tra:**
- `tsc --strict` không lỗi.
- Xuất ảnh bằng `npx remotion still` ở khung 60, 120 và 198; phóng to lời chép và soi "Ý", "ẵ", "ở" (dấu trên chữ hoa, dấu ngã trên chữ có mũ, móc).

**Không làm:** không dùng hình điện thoại thật hay logo hãng, không hiệu ứng nhấp nháy hay vòng tròn khi bấm, không thêm màu nhấn thứ hai, không số liệu bịa.

## English

Use Remotion (the remotion-best-practices skill). Make a 7.5-second shot component, 1920×1080, 30 fps: a phone running the {app} app beside a headline.

**Inputs:** headline "{headline}", supporting line "{subline}", app name {app}, transcript "{transcript}", accent colour {accent}, language {language}.

**Direction:** clean and confident, like a feature video.
- Near-black ground (#0d0f14), a very soft accent glow behind the phone.
- Left: a small uppercase line in the accent colour, a 104 px headline at weight 800, a 36 px supporting line in grey.
- Right: a phone drawn in HTML/CSS with large rounded corners, a dark frame and a single camera dot. No maker's logo, no buttons or details from a real device.
- Light screen (#f6f4ef), white cards with 26 px corners, one accent colour. Load Be Vietnam Pro with `@remotion/google-fonts/BeVietnamPro` and `subsets: ["latin", "vietnamese"]`.

**Structure:**
- 0 s: the phone already peeks in at the right edge and slides into place over 1.3 s (expo.out). The small line, the headline (word by word, 0.07 s apart) and the supporting line arrive in turn.
- 0.9 s: record is tapped (the button dips slightly), the label becomes "Recording", the timer counts, an accent waveform scrolls left.
- 2.8 s: stop is tapped; the waveform greys out (`interpolateColors`) and freezes; the "Transcript" card rises.
- 3.1 s: the transcript types out grapheme by grapheme over 1.7 s, with an accent caret.
- 4.9 s: the label settles to "Transcript"; hold to the end of the Sequence.

**Build:**
- NFC-normalise every string, props included.
- Typing: split with `Intl.Segmenter(lang, { granularity: "grapheme" })`, never `split('')`. Lay every grapheme out in place first (hidden with opacity) and reveal them in turn, so a mark never leaves its letter and lines never reflow while typing.
- Wrap each word in a `white-space: nowrap` span so lines never break inside a word.
- Waveform: each bar's height is a function of time through a seeded hash (or remotion's `random(seed)`); no `Math.random()`. Animate `scaleY`, not `height`.
- Nothing on the screen needs `overflow: hidden`; if something does, keep 0.32 em above the text.
- Every value comes from `useCurrentFrame()` through `interpolate()`; no CSS transitions or animations.
- One file, one exported component; headline, accent and language are props with defaults.

**Check:**
- `tsc --strict` passes.
- Export stills with `npx remotion still` at frames 60, 120 and 198; zoom into the transcript and inspect "Ý", "ẵ", "ở" (a mark on a capital, a tilde on a breve, a horn).

**Don't:** no real phone photos or maker logos, no flashing or ripple effects on taps, no second accent colour, no invented figures.
