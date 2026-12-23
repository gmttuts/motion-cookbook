# Lyric video — remix prompt

Dán một trong hai bản dưới đây cho agent của bạn. Prompt làm ra một video *tương tự*; muốn đúng từng khung hình thì dùng thư mục `demo/`.
Paste one of the two versions into your agent. The prompt makes something *like* the demo; for the exact frames use `demo/`.

## Tiếng Việt

Dùng skill HyperFrames. Làm video lời bài hát (lyric video) 1920×1080, 30 fps, cho file nhạc {song}: từng từ hiện lên đúng lúc được hát. Độ dài bằng file nhạc, hoặc bằng đoạn được chọn.

**Đầu vào:** file nhạc {song}, lời đúng chính tả {lyrics} (mỗi câu hát một dòng), mốc thời gian {timing} (file LRC nếu có), tên bài {title}, nghệ sĩ {artist}, màu nhấn {accent}, ngôn ngữ {language}.

**Hướng:** chữ là nhân vật chính, nền kể cùng một chuyện với lời. Bản mẫu là phố đêm vẽ bằng SVG (#0d1a20), đèn đường màu nhấn, chữ trắng ngà cỡ 178 px, đậm 800. Đọc lời trước, rồi chọn một cảnh nền duy nhất hợp với bài; không cần giống phố đêm. Font Be Vietnam Pro đi kèm file, có bộ chữ tiếng Việt.

**Cấu trúc:**
- Đoạn dạo đầu: tên bài lớn, dưới là nghệ sĩ. Biến mất 0,3 s trước câu hát đầu.
- Mỗi câu hát chiếm màn hình một mình, tối đa hai hàng, căn trái, luôn cùng một chỗ.
- Mỗi từ trồi lên 52 px trong 0,42 s (expo.out), bắt đầu sớm 0,06 s để tới nơi đúng nốt. Từ đang hát màu nhấn, từ đã hát trắng ngà.
- Câu cũ rời đi 0,18 s (power2.in) ngay trước câu mới. Khoảng nghỉ dài hơn 2 s thì để nền chạy, không giữ câu cũ.
- Nền trôi đều suốt bài, hai lớp khác tốc độ. Ánh sáng thở theo nhịp mạnh của mỗi ô nhịp.
- Hai hoặc ba lần trong bài, nền làm đúng điều lời đang nói (mẫu: cửa sổ tắt dần ở "phố ngủ rồi", đèn bừng lên ở "ánh đèn vàng").
- Câu cuối giữ tới khi nhạc tắt.

**Dựng:**
- Tìm nhịp (BPM) và phách đầu của bài trước. Mọi chuyển động của nền bám theo phách.
- Mốc từng từ: có {timing} thì dùng. Chưa có thì dùng Whisper lấy mốc từng từ, ghép với lời đã cho bằng `difflib.SequenceMatcher` trên khoá đã bỏ dấu. Chữ hiển thị luôn là {lyrics}, không lấy chữ máy nghe được. Máy hay nghe sai khi có nhạc đệm: tách giọng trước nếu làm được, và chia đều các từ trong câu khi không chắc.
- Để toàn bộ lời và mốc trong một bảng ở đầu file, mỗi từ một mốc giây, dấu "/" để xuống hàng. Ghi thêm một file `loi.lrc` (mỗi câu một mốc) để sửa tay; nói rõ cách nạp lại.
- `<audio id="song" class="clip" data-start="0" data-duration="…" src="assets/audio/…">`. Giữ nguyên file nhạc, không cắt, không đổi tốc độ, không thêm tiếng.
- Mỗi câu là một clip `data-track-kind="captions"`, kết thúc bằng `tl.set(el, { opacity: 0 }, end - 0.02)`.
- Mọi chữ chuẩn hoá NFC. Không cắt (overflow, clip-path) quanh chữ; giãn dòng 1,24 để dấu chồng (Ỗ, Ế) không đụng hàng trên.

**Kiểm tra:**
- Xuất thử câu đầu và điệp khúc kèm tiếng trước khi làm cả bài.
- Nghe lại từng câu: từ sáng lên đúng lúc được hát, lệch không quá 0,1 s. Ghi ra các câu chưa chắc.
- `npx hyperframes check` không có lỗi. Soi dấu thanh và dấu chồng trên từng câu.

**Không làm:** không tự viết thêm hay sửa lời, không tải nhạc trên mạng về thay, không mỗi câu một kiểu chữ, không rung lắc theo từng tiếng trống, không để hai câu cùng lúc trên màn hình.

## English

Use the HyperFrames skill. Make a lyric video at 1920×1080, 30 fps, for the music file {song}: each word appears as it is sung. Its length is the song's, or the chosen part's.

**Inputs:** music file {song}, correctly spelled lyrics {lyrics} (one line per sung line), timings {timing} (an LRC file if there is one), song title {title}, artist {artist}, accent colour {accent}, language {language}.

**Direction:** the words lead, and the background tells the same story as the lyrics. The sample is a night street drawn in SVG (#0d1a20) with street lamps in the accent colour and off-white type at 178 px, weight 800. Read the lyrics first, then choose one background scene that suits the song; it need not be a night street. Ship Be Vietnam Pro as font files (it covers Vietnamese).

**Structure:**
- Intro: the title large, the artist below. Gone 0.3 s before the first sung line.
- Each sung line has the screen to itself, two rows at most, left-aligned, always in the same place.
- Each word rises 52 px over 0.42 s (expo.out), starting 0.06 s early so it lands on the note. The word being sung is in the accent colour, sung words are off-white.
- The old line leaves in 0.18 s (power2.in) just before the next. In a gap longer than 2 s, let the background play instead of holding the old line.
- The background drifts at a constant speed through the whole song, two layers at different speeds. The light breathes with the first beat of each bar.
- Two or three times in the song, the background does what the words say (in the sample, windows go dark on "the street fell asleep" and the lamps swell on "one lamp is still on").
- The last line holds until the music fades.

**Build:**
- Find the tempo (BPM) and the first beat before anything else. All background movement follows the beat.
- Word times: use {timing} if given. Otherwise get per-word times with Whisper and match them to the given lyrics with `difflib.SequenceMatcher` on accent-stripped keys. The text on screen is always {lyrics}, never what the recogniser heard. Backing music causes mishearing: separate the voice first if you can, and spread the words evenly inside a line when unsure.
- Keep all words and times in one table at the top of the file, one time in seconds per word, "/" for a new row. Also write a `lyrics.lrc` file (one time per line) for editing by hand, and say how to load it again.
- `<audio id="song" class="clip" data-start="0" data-duration="…" src="assets/audio/…">`. Leave the music file as it is: no cuts, no speed change, no added sound.
- Each line is a clip with `data-track-kind="captions"`, ending with `tl.set(el, { opacity: 0 }, end - 0.02)`.
- NFC-normalise every string. No clipping (overflow, clip-path) around the text; line height 1.24 so stacked marks (Ỗ, Ế) never touch the row above.

**Check:**
- Export the first line and the chorus with sound before doing the whole song.
- Listen to every line: a word lights up as it is sung, within 0.1 s. List the lines you are not sure about.
- `npx hyperframes check` with no errors. Inspect the accent marks on every line.

**Don't:** no added or changed lyrics, no music downloaded as a replacement, no new type style per line, no shaking on every drum hit, never two lines on screen at once.
