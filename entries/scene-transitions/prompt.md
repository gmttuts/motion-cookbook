# Scene transitions — remix prompt

Dán một trong hai bản dưới đây cho agent của bạn. Prompt làm ra một video *tương tự*; muốn đúng từng khung hình thì dùng thư mục `demo/`.
Paste one of the two versions into your agent. The prompt makes something *like* the demo; for the exact frames use `demo/`.

## Tiếng Việt

Dùng skill HyperFrames. Làm video 10 giây, 1920×1080, 30 fps, trình diễn bốn kiểu chuyển cảnh giữa năm cảnh của {product}, mỗi kiểu có nhãn tên để người xem chọn.

**Đầu vào:** tên sản phẩm {product}, logo {logo} (SVG), ba câu ngắn cho ba cảnh giữa {line_2}, {line_3}, {line_4}, địa chỉ web {url}, màu nhấn {accent}, hệ số độ dài chuyển cảnh {pace} (0,5–1,5), ngôn ngữ {language}.

**Hướng:** mỗi cảnh là một thẻ toàn khung thật đơn giản, nền khác nhau để thấy rõ đâu là cảnh đi, đâu là cảnh đến: tối, kem, màu nhấn, xanh than, tối. Chữ căn trái ở x = 192, dòng nhỏ "Cảnh 1…5" viết hoa, câu chính 140 px đậm 800. Chuyển cảnh là nhân vật chính; cảnh đứng yên giữa các lần chuyển. Font Be Vietnam Pro đi kèm file (có bộ chữ tiếng Việt).

**Cấu trúc:**
- 0 s: cảnh 1 (logo và tên) đã có ở khung đầu, trượt lên 24 px và rõ dần (0,8 s, expo.out).
- 1,5 s, quét mặt nạ (0,8 s, power3.inOut): cảnh 2 hiện ra sau một mép xiên 10° (clip-path polygon), một vạch màu nhấn rộng 28 px chạy theo mép bằng cùng ease; nội dung cảnh cũ lùi 140 px, cảnh mới tới từ 160 px.
- 3,6 s, phóng xuyên (0,45 s power3.in rồi 0,55 s expo.out): cảnh 2 phóng to 1,35 lần quanh nút ghi âm, một đĩa màu nhấn mọc từ đúng nút đó phủ kín khung; cảnh 3 nền cùng màu nằm sẵn bên dưới, nội dung của nó thu từ 1,18 về 1 và rõ dần.
- 5,7 s, đẩy trượt (0,6 s, power4.inOut): cảnh 4 đẩy cảnh 3 sang trái đúng một bề ngang khung; giữa đường, chữ hai cảnh nghiêng skewX −9° và các vệt ngang ở đường nối loé lên rồi tắt.
- 7,7 s, cửa chớp: hai tấm màu nhấn đóng từ trên và dưới (0,35 s, power3.in), cảnh đổi sau lưng chúng, rồi mở ra (0,5 s, power3.out) trên thẻ kết; nội dung thẻ kết thu từ 1,06 về 1.
- Nhãn góc dưới trái cho từng kiểu, ví dụ "1/4 Quét mặt nạ 0,8 s": hiện cùng lúc chuyển cảnh, rời đi khi kiểu sau bắt đầu. Kiểu cuối giữ đến hết.

**Dựng:**
- Mỗi kiểu là một hàm riêng `(tl, at, from, to, layer, pace)`; cảnh là `.scene` toàn khung chứa `.inner`. Hàm chỉ đụng tới transform, opacity, clip-path của hai cảnh và lớp của nó, để chép sang dự án khác được.
- Không dùng CSS filter (blur) cho nhoè chuyển động: vệt tốc độ và skewX thay vào, chạy được trên video quay thật.
- Bật tắt cảnh bằng `fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0 })` tại đúng mốc, để tua lùi vẫn đúng; ẩn cảnh cũ khi chuyển xong để chữ không nằm chồng dưới cảnh mới.
- Chuẩn hoá mọi chuỗi về NFC; số giây trong nhãn định dạng bằng `Intl.NumberFormat(lang)` (0,8 s và 0.8 s).
- Dòng nhỏ viết hoa có dấu chồng (CẢNH): giãn dòng 1,5 để dấu không chạm dòng trên.

**Kiểm tra:**
- `npx hyperframes check` không có lỗi hay cảnh báo.
- Xuất ảnh giữa mỗi lần chuyển (1,9 s, 3,85 s, 5,95 s, 7,95 s) và lúc mỗi cảnh đứng yên: không khung nào trống, mép quét và vạch màu nhấn trùng nhau, đĩa màu nhấn bắt đầu đúng bằng nút ghi âm, nhãn đọc được trọn vẹn trước khi đổi.

**Không làm:** không dùng hiệu ứng shader hay filter, không quá năm kiểu chuyển cảnh trong một video, không để hai cảnh mờ chồng lên nhau (crossfade), không cho chữ trên cảnh tiếp tục trôi sau khi đã đứng yên.

## English

Use the HyperFrames skill. Make a 10-second video, 1920×1080, 30 fps, that shows four transitions between five {product} scenes, each labelled so a viewer can pick one.

**Inputs:** product name {product}, logo {logo} (SVG), three short lines for the middle scenes {line_2}, {line_3}, {line_4}, web address {url}, accent colour {accent}, transition length factor {pace} (0.5–1.5), language {language}.

**Direction:** each scene is a very simple full-frame card, each on a different ground so the outgoing and incoming scenes are easy to tell apart: dark, cream, accent, navy, dark. Type left-aligned at x = 192, a small uppercase "Scene 1…5" line, a 140 px weight 800 main line. The transitions are the subject; scenes hold still between them. Ship Be Vietnam Pro as font files (it covers Vietnamese).

**Structure:**
- 0 s: scene 1 (logo and name) is on the first frame and rises 24 px to full strength (0.8 s, expo.out).
- 1.5 s, mask wipe (0.8 s, power3.inOut): scene 2 appears behind a 10° slanted front (a clip-path polygon), and a 28 px accent bar rides that front on the same ease; the old content drifts 140 px back, the new arrives from 160 px.
- 3.6 s, zoom-through (0.45 s power3.in, then 0.55 s expo.out): scene 2 pushes in 1.35× around the record button while an accent disc grows from that very button to cover the frame; scene 3, on a ground of the same colour, waits underneath, its content settling from 1.18 to 1 and fading up.
- 5.7 s, slide push (0.6 s, power4.inOut): scene 4 pushes scene 3 left by exactly one frame width; mid-move both scenes' type leans to skewX −9° and horizontal streaks at the seam flare and die.
- 7.7 s, shutter: two accent panels close from top and bottom (0.35 s, power3.in), the scenes swap behind them, and they open (0.5 s, power3.out) on the end card, whose content settles from 1.06 to 1.
- A bottom-left tag per transition, for example "1/4 Mask wipe 0.8 s": it arrives with its transition and leaves when the next one starts. The last one holds to the end.

**Build:**
- Each transition is its own function `(tl, at, from, to, layer, pace)`; a scene is a full-frame `.scene` holding an `.inner`. A function only touches the transforms, opacity and clip-path of the two scenes and its own layer, so it can be copied into another project.
- No CSS filters (blur) for motion blur: speed streaks and skewX stand in, and they work on real footage.
- Switch scenes on and off with `fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0 })` at the exact time, so seeking backwards stays correct; hide the old scene when its transition ends so its text never sits under the new one.
- NFC-normalise every string; format the seconds in the tags with `Intl.NumberFormat(lang)` (0,8 s and 0.8 s).
- The small uppercase line carries stacked marks in Vietnamese (CẢNH): line height 1.5 so they never touch the line above.

**Check:**
- `npx hyperframes check` with no errors or warnings.
- Export stills in the middle of each transition (1.9 s, 3.85 s, 5.95 s, 7.95 s) and at each held scene: no empty frame, the wipe front and accent bar line up, the accent disc starts exactly as the record button, and every tag is fully readable before it changes.

**Don't:** no shader effects or filters, no more than five kinds of transition in one video, no two scenes fading through each other (crossfade), and no type that keeps drifting after its scene has landed.
