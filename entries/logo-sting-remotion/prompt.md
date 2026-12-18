# Logo sting (Remotion) — remix prompt

Dán một trong hai bản dưới đây cho agent của bạn. Prompt làm ra một video *tương tự*; muốn đúng từng khung hình thì dùng thư mục `demo/`.
Paste one of the two versions into your agent. The prompt makes something *like* the demo; for the exact frames use `demo/`.

## Tiếng Việt

Dùng Remotion (skill remotion-best-practices). Làm một component logo xuất hiện dài 4 giây, 1920×1080, 30 fps, cho thương hiệu {brand}.

**Đầu vào:** biểu tượng {mark} (SVG đơn giản, khung vuông), tên thương hiệu "{brand}", câu khẩu hiệu "{tagline}", màu nhấn {accent}, ngôn ngữ {language}.

**Hướng:** gọn, tự tin, như đoạn nhận diện cuối một video sản phẩm. Nền gần đen (#0d0f14), chữ trắng ngà, đúng một màu nhấn. Font Be Vietnam Pro nạp bằng `@remotion/google-fonts/BeVietnamPro` với `subsets: ["latin", "vietnamese"]`. Khung hình cuối phải đẹp như một tấm ảnh bìa.

**Cấu trúc:**
- 0,1 s: đường viền của biểu tượng (hình vuông bo góc 200 px) tự vẽ theo chiều kim đồng hồ trong 0,72 s (power3.inOut), ở giữa khung.
- 0,66 s: lòng biểu tượng nở từ tâm (scale 0 → 1, expo.out) và đổ đầy màu nhấn.
- 0,84 s: hình bên trong biểu tượng hiện ra; trong demo là năm vạch sóng âm màu nền nảy lên từ đường giữa, cách nhau 0,06 s.
- 1,3 s: biểu tượng trượt sang trái về chỗ trong logo (0,95 s, expo.inOut). Từ 1,78 s, khi mép phải của biểu tượng vừa qua khỏi mép mặt nạ, tên thương hiệu cỡ 184 px, đậm 800, trượt ra qua mặt nạ (1 s, expo.out). Bắt đầu sớm hơn thì một mẩu chữ thò ra cạnh biểu tượng đang chạy, trông như lỗi.
- 1,88 s: câu khẩu hiệu 46 px, màu xám nhạt, hiện theo từng từ.
- 2,8 s đến hết Sequence: cả logo đứng yên. Không thoát, không lắc.

**Dựng:**
- Đường viền dùng `pathLength={1}` và `strokeDashoffset` tính từ khung hình, 1 → 0.
- Để biểu tượng bắt đầu ở giữa khung mà không phải đo chữ: đặt nó trong một lớp rộng đúng bằng khoảng cách cộng tên thương hiệu, rồi dịch lớp đó `translateX` từ 50% về 0.
- Mặt nạ `overflow: hidden` của tên thương hiệu chừa `0.32em` phía trên và `0.22em` phía dưới: dấu nặng dưới chữ "ị" và chân chữ "p" nằm ngay dưới đường chân chữ.
- Chuẩn hoá mọi chuỗi về NFC, kể cả props. Tách câu khẩu hiệu theo từ, không tách theo ký tự; mỗi từ là `inline-block` để transform có tác dụng.
- Mọi giá trị tính từ `useCurrentFrame()` qua `interpolate()`; không dùng CSS transition hay animation.
- Một file, một component được export; tên thương hiệu, ngôn ngữ và màu nhấn là props có giá trị mặc định.

**Kiểm tra:**
- `tsc --strict` không lỗi.
- Xuất ảnh bằng `npx remotion still` ở khung 90 và 114, phóng to chữ "ị" và chân chữ "p": không được mất nét nào.

**Không làm:** không vẽ lại logo của công ty có thật, không thêm tia sáng hay rung lắc, không cho logo tiếp tục phóng to sau khi đã đứng yên, không quá một màu nhấn.

## English

Use Remotion (the remotion-best-practices skill). Make a 4-second logo sting component, 1920×1080, 30 fps, for the brand {brand}.

**Inputs:** mark {mark} (a simple square SVG), brand name "{brand}", tagline "{tagline}", accent colour {accent}, language {language}.

**Direction:** compact and confident, like the ident at the end of a product video. Near-black ground (#0d0f14), off-white type, exactly one accent colour. Load Be Vietnam Pro with `@remotion/google-fonts/BeVietnamPro` and `subsets: ["latin", "vietnamese"]`. The last frame must work as a poster.

**Structure:**
- 0.1 s: the mark's outline (a 200 px rounded square) draws itself clockwise over 0.72 s (power3.inOut), centred in the frame.
- 0.66 s: the fill grows from the centre (scale 0 → 1, expo.out) in the accent colour.
- 0.84 s: the shape inside the mark appears; in the demo, five sound bars in the ground colour beat up from the centre line, 0.06 s apart.
- 1.3 s: the mark slides left into its place in the lockup (0.95 s, expo.inOut). At 1.78 s, once the mark's right edge has just cleared the mask edge, the 184 px, weight 800 wordmark slides out through the mask (1 s, expo.out). Start it earlier and a scrap of letter sticks out beside the moving mark, which reads as a glitch.
- 1.88 s: the 46 px light-grey tagline arrives word by word.
- 2.8 s to the end of the Sequence: the whole lockup holds still. No exit, no shake.

**Build:**
- Draw the outline with `pathLength={1}` and a `strokeDashoffset` computed from the frame, 1 to 0.
- To start the mark centred without measuring text: put it in a layer exactly as wide as the gap plus the wordmark, and move that layer with `translateX` from 50% to 0.
- Give the wordmark's `overflow: hidden` mask `0.32em` above and `0.22em` below: Vietnamese puts a dot under "ị", and the "p" descender sits just below it.
- NFC-normalise every string, props included. Split the tagline by word, never by character; make each word `inline-block` so its transform applies.
- Every value comes from `useCurrentFrame()` through `interpolate()`; no CSS transitions or animations.
- One file, one exported component; brand name, language and accent are props with defaults.

**Check:**
- `tsc --strict` passes.
- Export stills with `npx remotion still` at frames 90 and 114 and zoom on the "ị" and the "p": no part of any glyph may be missing.

**Don't:** no redrawn real-company logos, no lens flares or shake, no logo that keeps scaling after it lands, no more than one accent colour.
