# Quote on a moonlit river — remix prompt

Dán một trong hai bản dưới đây cho agent của bạn. Prompt làm ra một video *tương tự*; muốn đúng từng khung hình thì dùng thư mục `demo/`.
Paste one of the two versions into your agent. The prompt makes something *like* the demo; for the exact frames use `demo/`.

## Tiếng Việt

Dùng skill HyperFrames. Làm một video trích dẫn 8 giây, 1920×1080, 30 fps, trên nền sông đêm có trăng.

**Đầu vào:** câu trích dẫn "{quote}" (tối đa ba dòng, khoảng 50 ký tự), từ cần nhấn "{key_word}", tác giả "{author}", tác phẩm "{work}", màu trăng {accent}, ngôn ngữ {language}.

**Hướng:** tĩnh, thơ, ấm; trời chuyển từ xanh đêm (#0d1b3e) qua tím sang cam (#d9775a), chữ màu kem (#fff7e8), một màu nhấn là màu trăng (#ffd27a). Mọi hình vẽ phẳng bằng SVG, không dùng ảnh. Font Be Vietnam Pro đi kèm file.

**Cấu trúc:**
- 0 s: trời sao, ba lớp núi đá vôi, hai dải sương, mặt sông. Trăng đường kính 440 px ở bên phải nhô lên 130 px trong 2,6 s (power3.out). Con đò có mui sáng đèn và đèn lồng trôi từ trái vào suốt 8 s, chòng chành nhẹ.
- 0 đến 8 s: núi xa trôi 40 px, núi giữa 90 px, núi gần 160 px; sương trôi ngược chiều nhau.
- 0,2 s: các vạch bóng trăng trên nước loang rộng ra.
- 0,8 s: câu trích dẫn 128 px, đậm 800, khung rộng 1180 px bên trái, trồi lên từng từ, mỗi từ 1 s (expo.out), cách nhau 0,13 s. Từ nhấn mang màu trăng.
- 2,6 s: gạch ngắn 90 px màu trăng kẻ ra; 2,75 s: "tác giả, tác phẩm" (44 px) trượt vào.
- 2,8 s: từ nhấn phóng lên 1,05 rồi về; giữ đến hết.

**Dựng:**
- Chuẩn hoá mọi chuỗi về NFC, kể cả tên đưa vào bằng biến.
- Tách theo từ. Mỗi từ một mặt nạ chừa 0,32em phía trên và 0,2em phía dưới; chữ trồi từ đủ thấp để dấu không lộ sớm.
- Sao, núi, sóng dùng số ngẫu nhiên có hạt giống, không dùng `Math.random`.
- Tác giả, ngôn ngữ và màu trăng là biến của composition.
- Đối chiếu câu trích dẫn với nguồn tin cậy. Câu của tác giả còn sống thì phải xem quyền sử dụng.

**Kiểm tra:**
- `npx hyperframes check` không có chữ tràn khung hay quá nhỏ.
- Xuất ảnh ở 0,4 s, 2,6 s và 5 s; soi dấu chồng, dấu nặng và xem chữ có đè lên trăng không.

**Không làm:** không rung máy quay, không đổ bóng chữ dày, không gán câu nói cho người không nói câu đó.

## English

Use the HyperFrames skill. Make an 8-second quote video, 1920×1080, 30 fps, on a moonlit river.

**Inputs:** quote "{quote}" (three lines at most, about 50 characters), word to highlight "{key_word}", author "{author}", work "{work}", moon colour {accent}, language {language}.

**Direction:** still, poetic, warm; a sky going from night blue (#0d1b3e) through plum to orange (#d9775a), cream type (#fff7e8), and one accent, the moon's colour (#ffd27a). Everything is flat SVG, no photos. Ship Be Vietnam Pro as font files.

**Structure:**
- 0 s: starry sky, three layers of limestone hills, two bands of mist, the river. A 440 px moon on the right rises 130 px over 2.6 s (power3.out). A boat with a lit canopy and a lantern drifts in from the left over the full 8 s, rocking gently.
- 0 to 8 s: far hills drift 40 px, middle 90 px, near 160 px; the two mists move against each other.
- 0.2 s: the moon's reflection strokes spread on the water.
- 0.8 s: the 128 px, weight 800 quote, in an 1180 px box on the left, rises word by word, 1 s per word (expo.out), 0.13 s apart. The key word takes the moon's colour.
- 2.6 s: a 90 px accent rule draws in; 2.75 s: "author, work" (44 px) slides in.
- 2.8 s: the key word swells to 1.05 and back; hold to the end.

**Build:**
- NFC-normalise every string, including the name variable.
- Split by word. Mask each word with 0.32em of room above and 0.2em below; start low enough that no mark shows early.
- Stars, hills and ripples come from a seeded random generator, not `Math.random`.
- Author, language and moon colour are composition variables.
- Check the quote against a reliable source. A living author's words need permission.

**Check:**
- `npx hyperframes check` with no overflowing or undersized text.
- Export stills at 0.4 s, 2.6 s and 5 s; inspect stacked marks, the dot below, and that the text stays clear of the moon.

**Don't:** no camera shake, no heavy text shadows, no words attributed to someone who did not say them.
