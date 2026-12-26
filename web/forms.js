// What each template asks the visitor for: window.MC_FORMS (the message itself is built in web/kit.js).
//
// f(key, [label vi, en], [example vi, en], options)
//   half   two fields on one row            area  rows of a text area (one item per line)
//   opt    may stay empty: that part is left out of the result. Every other empty field is asked for by the assistant.
//   quiet  optional, and an empty one is not listed under "I am not using"
//   m      label used in the message when it differs from the one on the page
//   ask    how the assistant should ask for it when it is empty
//   hint   one line under the field
//   sel    choices [id, vi, en]; the first one is the default, or with pick:1 nothing is chosen yet
//   file   the visitor must provide a file; the field holds its name. noex: something only the visitor has.
//          "Use an example" fills neither
//   when   shown only when another field has this value: ["voice", "file"]
//   ph     the {blanks} of the prompt this field fills
//   box    where the text sits in the finished frame (640×360, or 360×640 for vertical clips); at: second of the clip to show
// Form options: auto (blanks the assistant fills itself), rules(c) (lines for "if the template says otherwise"),
//   len / sound (replace the length and the music note), needs / note (facts on the page), result(c), out(c).
(() => {
  const f = (k, label, ex, o = {}) => ({ k, label, ex: ex || ["", ""], ...o });
  const eyebrow = (ex, box, o) => f("eyebrow", ["Dòng nhỏ phía trên", "Small line on top"], ex, { opt: 1, box, ph: ["eyebrow"], ...o });
  const noEyebrow = (c) => (c.v("eyebrow") ? [] : [c._("Không có dòng nhỏ viết hoa phía trên tiêu đề, dù mẫu có nhắc.", "No small uppercase line above the headline, even though the template mentions one.")]);
  const FILE_HINT = ["Bỏ file vào thư mục bạn mở trong trợ lý AI, rồi ghi tên file ở đây.", "Put the file in the folder you open in your AI assistant, then type its name here."];
  const LOGO = { file: 1, opt: 1, m: ["File logo", "Logo file"], hint: ["SVG hoặc PNG nền trong. Bỏ file vào thư mục bạn mở trong trợ lý.", "An SVG or a transparent PNG. Put it in the folder you open in your assistant."] };
  const noLogo = (c) => (c.v("logo") ? [] : [c._("Tôi không gửi logo: chỉ dùng tên, đừng vẽ logo giả.", "I am not sending a logo: use the name only, do not draw a made-up one.")]);
  const sourceRule = (c, vi, en) => (c.real("source") && !c.ex("data") && !c.ex("value") ? [c._(`Tôi có ghi nguồn: hiện nguồn đó, bỏ dòng "${vi}" của mẫu. Nếu chỗ khác tôi ghi là số thử thì giữ lời ghi đó.`, `I gave a source: show it and drop the template's "${en}" line. If I call the figures test data anywhere else, keep that wording.`)] : []);
  const source = (ex, box, o) => f("source", ["Nguồn số liệu", "Where the figures come from"], ex, { box, ph: ["source"], ask: ["nguồn số liệu, hoặc đây chỉ là số minh hoạ", "where the figures come from, or whether they are only illustrative"], ...o });
  const VOICE = [["me", "Giọng người thật", "A real person"], ["ai", "Giọng máy (AI)", "A synthetic voice"]];

  /* ---------- the 17 recipes (the -remotion and -fframes versions share these) ---------- */
  const R = {
    "price-card": { fields: [
      f("plan", ["Tên sản phẩm hoặc gói", "Product or plan name"], ["Gói Gia đình", "Family plan"], { ph: ["plan"], half: 1, box: [194, 58, 92, 25] }),
      f("cta", ["Chữ trên nút", "Button text"], ["Đăng ký hôm nay", "Sign up today"], { ph: ["cta"], half: 1, box: [195, 252, 250, 36] }),
      f("price", ["Giá", "Price"], ["149.000 ₫", "$12"], { ph: ["price", "currency"], half: 1, box: [194, 110, 234, 42] }),
      f("period", ["Cách trả", "How it is paid"], null, { ph: ["period"], half: 1, sel: [["once", "Trả một lần", "One-time price"], ["month", "Trả theo tháng", "Per month"], ["year", "Trả theo năm", "Per year"]], box: [194, 110, 234, 42] }),
      f("benefits", ["Ba điểm nổi bật, mỗi dòng một ý", "Three highlights, one per line"], ["Dùng cho 5 người\nHuỷ lúc nào cũng được\nHỗ trợ bằng tiếng Việt", "Up to 5 people\nCancel any time\nHelp from a real person"], { ph: ["benefits"], area: 3, n: [3, 3], box: [194, 174, 246, 68] }),
      f("desc", ["Câu mô tả dưới tên", "One line under the name"], ["Cho cả nhà cùng dùng", "For the whole household"], { opt: 1, box: [196, 84, 230, 16] })],
      rules: (c) => [
        c.s("period") === "once" ? c._('Giá trả một lần: không ghi "/tháng" hay kỳ hạn nào.', 'It is a one-time price: no "/month" or any other period.') : c._(`Sau giá ghi "${c.s("period") === "month" ? "/tháng" : "/năm"}".`, `After the price, show "${c.s("period") === "month" ? "/month" : "/year"}".`),
        c.real("price") ? c._('Giá là giá thật: viết đúng như tôi ghi và bỏ dòng "Giá minh hoạ".', 'The price is real: write it exactly as I did and drop the "Sample pricing" line.') : c.ex("price") ? c._('Giá là giá ví dụ: giữ dòng "Giá minh hoạ".', 'The price is an example: keep the "Sample pricing" line.') : c._('Khi tôi đưa giá thật thì bỏ dòng "Giá minh hoạ".', 'Once I give you the real price, drop the "Sample pricing" line.'),
        ...(c.v("desc") ? [] : [c._("Không có câu mô tả dưới tên.", "There is no description line under the name.")])] },

    "kinetic-title": { fields: [
      f("product", ["Chữ lớn: tên hoặc tiêu đề", "Big text: a name or a title"], ["Cà phê Sớm Mai", "Sunrise Coffee"], { ph: ["product"], m: ["Chữ lớn", "Big text"], box: [60, 132, 172, 84] }),
      f("tagline", ["Một câu bên dưới", "One line below it"], ["Rang mới mỗi sáng, giao trong ngày.", "Roasted every morning, delivered the same day."], { ph: ["tagline"], area: 2, box: [60, 240, 474, 28] }),
      eyebrow(["Mới có mặt", "Now open"], [62, 100, 110, 14])],
      rules: (c) => [c.v("eyebrow") ? c._('Thay chữ "Ra mắt" của mẫu bằng dòng nhỏ của tôi.', 'Replace the template\'s "Introducing" with my small line.') : c._('Không có dòng nhỏ phía trên: bỏ chữ "Ra mắt" của mẫu.', 'No small line on top: leave out the template\'s "Introducing".'),
        c._("Chữ lớn dài hơn mẫu thì xuống dòng hoặc giảm cỡ, không cắt chữ.", "If my big text is longer than the sample, wrap it or make it smaller. Never cut it off.")] },

    "app-ui-phone": { fields: [
      f("app", ["Tên ứng dụng", "App name"], ["Sổ Chi Tiêu", "Pocket Ledger"], { ph: ["app"], half: 1, box: [428, 62, 74, 26] }),
      f("headline", ["Tiêu đề", "Headline"], ["Ghi một câu, xong sổ.", "Say it. It's logged."], { ph: ["headline"], half: 1, box: [62, 130, 226, 78] }),
      f("subline", ["Câu giải thích", "Supporting line"], ["Nói khoản vừa chi, ứng dụng tự xếp vào đúng mục.", "Say what you spent and the app files it for you."], { ph: ["subline"], area: 2, box: [62, 218, 240, 38] }),
      f("transcript", ["Câu nói hiện thành chữ trong điện thoại", "Spoken line that turns into text on the phone"], ["Ăn trưa bốn mươi lăm nghìn, đổ xăng tám mươi nghìn.", "Lunch nine dollars, fuel thirty."], { ph: ["transcript"], area: 2, box: [434, 165, 108, 72] }),
      f("screen", ["Ứng dụng không phải ghi âm? Tả màn hình của bạn", "Not a voice app? Describe your screen"], ["Chụp hoá đơn, số tiền tự hiện ra", "Snap a receipt and the amount appears"], { opt: 1, quiet: 1, noex: 1, m: ["Trong điện thoại diễn ra", "What happens on the phone"], area: 2, box: [428, 92, 118, 150] }),
      eyebrow(["Quản lý chi tiêu", "Expense tracking"], [62, 104, 130, 16])],
      rules: (c) => [...(c.v("screen") ? [c._("Thay cảnh ghi âm trong điện thoại bằng việc tôi tả, giữ nhịp và bố cục của mẫu.", "Replace the recording scene on the phone with what I describe, keeping the template's rhythm and layout.")] : []), ...noEyebrow(c)] },

    "testimonial-card": { fields: [
      f("quote", ["Câu khách hàng nói", "What the customer said"], ["Đặt tối qua, sáng nay đã có bánh cho cả nhà.", "Ordered last night, fresh bread on the table this morning."], { ph: ["quote"], area: 3, box: [116, 126, 392, 84] }),
      f("name", ["Tên khách hàng", "Customer's name"], ["Khánh An", "Alex Tran"], { ph: ["name"], half: 1, box: [116, 228, 210, 52] }),
      f("role", ["Họ là ai", "Who they are"], ["Khách đặt bánh", "Regular customer"], { ph: ["role"], half: 1, box: [160, 248, 166, 30] }),
      f("product", ["Tên sản phẩm của bạn", "Your product's name"], ["Bánh Nhà Bơ", "Butter House Bakery"], { m: ["Tên sản phẩm", "Product name"], ph: ["product"], half: 1 }),
      f("stars", ["Số sao", "Stars"], null, { ph: ["stars"], half: 1, sel: [["5", "5 sao", "5 stars"], ["4", "4 sao", "4 stars"], ["3", "3 sao", "3 stars"], ["0", "Không hiện sao", "No stars"]], box: [422, 238, 102, 34] }),
      f("ok", ["Lời này là", "This quote is"], null, { pick: 1, m: ["Lời nhận xét", "The quote"], ask: ["lời này là thật và người nói đã đồng ý, hay chỉ là lời mẫu", "whether the quote is real and its speaker agreed, or only a sample"], sel: [["real", "Lời thật, người nói đã đồng ý", "Real, and the speaker agreed"], ["sample", "Lời mẫu để xem thử", "A sample, for a trial"]], hint: ["Lời mẫu thì góc thẻ có dòng “Nội dung mẫu”.", "A sample quote gets a “Sample content” label on the card."], box: [448, 72, 98, 30] })],
      rules: (c) => [c.s("ok") === "real" && !c.ex("quote") ? c._('Lời nhận xét là thật và người nói đã đồng ý: bỏ nhãn "Nội dung mẫu".', 'The quote is real and its speaker agreed: drop the "Sample content" label.') : c._('Giữ nhãn "Nội dung mẫu" trên thẻ cho tới khi tôi xác nhận lời này là thật và người nói đã đồng ý.', 'Keep the "Sample content" label on the card until I confirm that the quote is real and its speaker agreed.'),
        ...(c.s("stars") === "0" ? [c._("Bỏ hàng sao.", "Leave out the row of stars.")] : [])] },

    "bar-chart-reveal": { fields: [
      f("title", ["Tiêu đề", "Title"], ["Đơn hàng theo tháng", "Orders per month"], { ph: ["title"], box: [82, 70, 230, 32] }),
      f("data", ["Số liệu, mỗi dòng một cột", "Figures, one bar per line"], ["Tháng 1: 120\nTháng 2: 180\nTháng 3: 260", "January: 120\nFebruary: 180\nMarch: 260"], { ph: ["data"], num: "pos", n: [1, 8], area: 4, box: [92, 138, 468, 144] }),
      f("unit", ["Đơn vị", "Unit"], ["đơn hàng", "orders"], { ph: ["unit"], half: 1, box: [415, 100, 142, 16] }),
      f("highlight", ["Cột cần làm nổi", "Bar to highlight"], ["Tháng 3", "March"], { ph: ["highlight"], half: 1, box: [113, 144, 60, 140] }),
      source(["Báo cáo bán hàng quý 1", "Q1 sales report"], [82, 298, 216, 14]),
      f("subtitle", ["Câu phụ dưới tiêu đề", "Line under the title"], ["Ba tháng đầu năm", "First three months of the year"], { opt: 1, ph: ["subtitle"], box: [84, 100, 168, 14] })],
      rules: (c) => [c._("Vẽ đúng số cột và đúng số tôi đưa. Số tổng ở góc chỉ hiện khi cộng các cột lại có nghĩa; với phần trăm hay điểm số thì bỏ số tổng.", "Draw exactly the bars and figures I give. Show the total in the corner only when adding the bars makes sense; leave it out for percentages or scores."),
        ...sourceRule(c, "số liệu minh hoạ", "illustrative numbers"), c._("Không có dòng nhỏ viết hoa phía trên tiêu đề.", "No small uppercase line above the title.")] },

    "line-chart-data-remotion": { fields: [
      f("title", ["Tiêu đề", "Title"], ["Khách quay lại mỗi tháng", "Returning customers per month"], { ph: ["title"], box: [50, 24, 356, 32] }),
      f("data", ["Số liệu, mỗi dòng một điểm (3 đến 12 dòng)", "Figures, one point per line (3 to 12)"], ["Tháng 1: 12\nTháng 2: 18\nTháng 3: 15\nTháng 4: 24", "Jan: 12\nFeb: 18\nMar: 15\nApr: 24"], { ph: ["values", "labels"], m: ["Số liệu", "Figures"], num: 1, area: 5, n: [3, 12], box: [50, 98, 530, 216] }),
      f("unit", ["Đơn vị", "Unit"], ["khách", "customers"], { ph: ["unit"], half: 1, box: [50, 52, 84, 20] }),
      f("highlight", ["Điểm làm nổi", "Point to highlight"], null, { ph: ["highlight"], half: 1, sel: [["max", "Điểm cao nhất", "The highest point"], ["last", "Điểm cuối", "The last point"], ["none", "Không làm nổi", "None"]], box: [478, 96, 102, 52] }),
      source(["Sổ khách hàng năm 2026", "2026 customer records"])],
      rules: (c) => [c._("Nhãn là phần trước dấu hai chấm, giá trị là phần sau.", "The label is what comes before the colon, the value is what comes after."),
        c.real("source") && !c.ex("data") ? c._('Tôi có ghi nguồn: thêm một dòng nguồn nhỏ dưới biểu đồ, không ghi "(số liệu mẫu)" trong tiêu đề. Nếu chỗ khác tôi ghi là số thử thì giữ lời ghi đó.', 'I gave a source: add a small source line under the chart, with no "(sample data)" in the title. If I call the figures test data anywhere else, keep that wording.') : c._("Mẫu không có chỗ ghi nguồn: thêm một dòng nhỏ dưới biểu đồ.", "The template has no place for the source: add a small line under the chart.")] },

    "stat-count-up": { fields: [
      f("value", ["Con số", "The number"], ["25.000", "25,000"], { ph: ["value", "n"], half: 1, box: [62, 126, 428, 74] }),
      f("label", ["Con số này là gì", "What it counts"], ["Ly đã bán", "Cups sold"], { ph: ["label"], half: 1, box: [62, 94, 144, 16] }),
      f("context", ["Một câu nói thêm", "One more line"], ["Chỉ sau sáu tháng mở quán.", "In just six months."], { ph: ["context"], area: 2, box: [62, 236, 408, 24] }),
      source(["Phần mềm bán hàng, tháng 11/2026", "Till records, November 2026"], [62, 315, 80, 14])],
      rules: (c) => [c._("Câu nói thêm viết đúng như tôi ghi; chỉ chèn con số rút gọn nếu câu đó có con số.", "Write my extra line exactly as it is; use the short form of the number only if the line has a number in it."),
        ...sourceRule(c, "Số liệu minh hoạ", "Illustrative figure")] },

    "how-it-works-steps": { fields: [
      f("product", ["Tên sản phẩm", "Product name"], ["Giặt Nhanh", "QuickWash"], { ph: ["product"], half: 1, box: [120, 88, 80, 32] }),
      f("headline", ["Tiêu đề", "Headline"], ["Cách Giặt Nhanh hoạt động", "How QuickWash works"], { ph: ["headline"], half: 1, box: [50, 86, 304, 36] }),
      f("steps", ["Ba bước, mỗi dòng: tên bước, dấu hai chấm, một câu", "Three steps, one per line: name, colon, one sentence"], ["Đặt lịch: chọn giờ lấy đồ\nGiao đồ: có người tới tận nhà\nNhận lại: đồ sạch trong ngày", "Book: pick a time\nHand over: we come to your door\nGet it back: clean the same day"], { ph: ["step_1", "step_2", "step_3"], m: ["Ba bước", "Three steps"], area: 3, n: [3, 3], box: [50, 170, 526, 106] }),
      eyebrow(["Ba bước đơn giản", "Three simple steps"], [50, 66, 142, 14])],
      rules: noEyebrow },

    "feature-trio": { fields: [
      f("product", ["Tên sản phẩm", "Product name"], ["Bếp Nhà Mây", "Cloud Kitchen"], { ph: ["product"], half: 1, box: [38, 76, 468, 36] }),
      f("headline", ["Tiêu đề", "Headline"], ["Cơm nhà, Bếp Nhà Mây lo.", "Home cooking, handled by Cloud Kitchen."], { ph: ["headline"], half: 1, box: [38, 76, 468, 36] }),
      f("features", ["Ba điểm nổi bật, mỗi dòng: tên, dấu hai chấm, một câu", "Three features, one per line: name, colon, one sentence"], ["Nấu trong ngày: không dùng đồ đông lạnh\nGiao đúng bữa: tới trước 11 giờ 30\nĐổi món mỗi ngày: thực đơn 30 món", "Cooked today: nothing frozen\nOn time: at your door by 11:30\nNew every day: a menu of 30 dishes"], { ph: ["feature_1", "feature_2", "feature_3"], m: ["Ba điểm nổi bật", "Three features"], area: 3, n: [3, 3], box: [38, 136, 564, 148] }),
      eyebrow(["Điểm nổi bật", "Highlights"], [38, 58, 92, 14])],
      auto: { icons: ["bạn tự vẽ ba biểu tượng nét đơn, hợp với từng điểm nổi bật", "draw three simple line icons yourself, one that suits each feature"] },
      rules: noEyebrow },

    "end-card-cta": { fields: [
      f("headline", ["Lời kêu gọi", "Call to action"], ["Đặt bàn *miễn phí* hôm nay", "Book a table *free* today"], { ph: ["headline"], hint: ["Đặt cụm từ cần nhấn màu giữa hai dấu sao.", "Put the words to colour between two asterisks."], box: [86, 136, 470, 46] }),
      f("product", ["Tên sản phẩm hoặc quán", "Product or business name"], ["Quán Nhà Mây", "Cloud House"], { ph: ["product"], half: 1, box: [278, 82, 86, 32] }),
      f("url", ["Địa chỉ web", "Web address"], ["nhamay.example", "cloudhouse.example"], { ph: ["url"], half: 1, box: [262, 190, 116, 30] }),
      f("btns", ["Chữ trên hai nút, mỗi dòng một nút", "Text on the two buttons, one per line"], ["Đặt bàn\nXem thực đơn", "Book a table\nSee the menu"], { ph: ["button_1", "button_2"], area: 2, n: [2, 2], box: [144, 238, 352, 42] }),
      f("logo", ["File logo", "Logo file"], ["logo.svg", "logo.svg"], { ...LOGO, ph: ["logo"], box: [278, 82, 32, 32] })],
      rules: (c) => [c._("Dấu sao chỉ để đánh dấu cụm từ nhấn màu, không hiện trên hình.", "The asterisks only mark the coloured words. They never show on screen."), c._("Biểu tượng trên hai nút phải hợp với chữ của nút; không hợp thì bỏ biểu tượng.", "The icons on the two buttons must suit their text; if none fits, leave them out."), ...noLogo(c)] },

    "logo-sting": { fields: [
      f("brand", ["Tên thương hiệu", "Brand name"], ["Tiệm Mộc", "Oak & Co"], { ph: ["brand"], half: 1, box: [294, 126, 140, 66] }),
      f("tagline", ["Câu khẩu hiệu", "Tagline"], ["Đồ gỗ làm tay.", "Made by hand."], { opt: 1, ph: ["tagline"], half: 1, box: [222, 214, 196, 20] }),
      f("has", ["Biểu tượng logo", "Logo mark"], null, { m: ["Biểu tượng", "Mark"], pick: 1, ask: ["tôi có file logo không, hay muốn bạn vẽ một biểu tượng đơn giản", "whether I have a logo file or want you to draw a simple mark"], sel: [["file", "Tôi có file logo", "I have a logo file"], ["draw", "Vẽ giúp một biểu tượng đơn giản", "Draw a simple mark for me"]], box: [206, 124, 70, 70] }),
      f("logo", ["Tên file logo", "Name of the logo file"], ["logo.svg", "logo.svg"], { ...LOGO, opt: 0, when: ["has", "file"], ph: ["mark"], box: [206, 124, 70, 70] })],
      auto: { mark: ["theo mục “Biểu tượng” ở trên", "see “Mark” above"] },
      rules: (c) => [c.s("has") === "file" ? c._("Dùng đúng logo của tôi, không vẽ lại và không đổi màu trừ khi tôi bảo. Nếu logo không phải hình vuông thì giữ nguyên tỉ lệ.", "Use my logo as it is: do not redraw or recolour it unless I ask. If it is not square, keep its proportions.") : c.s("has") === "draw" ? c._("Vẽ một biểu tượng đơn giản từ chữ cái đầu của tên. Không dùng vạch sóng âm của mẫu, không giống logo công ty có thật.", "Draw a simple mark from the first letter of the name. Do not use the template's sound bars or anything like a real company's logo.") : c._("Vạch sóng âm trong mẫu chỉ là ví dụ, không dùng.", "The sound bars in the template are only an example. Do not use them."),
        ...(c.v("tagline") ? [] : [c._("Không có câu khẩu hiệu.", "There is no tagline.")])] },

    "lower-third-mask": { fields: [
      f("name", ["Tên người nói", "Speaker's name"], ["Nguyễn Khánh An", "Alex Tran"], { ph: ["name"], half: 1, box: [42, 272, 214, 30] }),
      f("role", ["Chức danh", "Role"], ["Chủ tiệm bánh", "Bakery owner"], { ph: ["role"], half: 1, box: [42, 304, 104, 16] }),
      f("base", ["Đặt lên video nào", "What it goes on"], null, { m: ["Đặt lên", "Goes on"], sel: [["alpha", "Nền trong suốt, tôi tự ghép sau", "Transparent background, I add it later"], ["clip", "Video tôi gửi", "A video I provide"]] }),
      f("clip", ["Tên file video", "Name of the video file"], ["phong-van.mp4", "interview.mp4"], { file: 1, when: ["base", "clip"], ph: ["footage"], m: ["File video nền", "Background video file"], hint: FILE_HINT }),
      f("start", ["Hiện ở giây thứ mấy của video", "Second of the video where it appears"], ["3", "3"], { opt: 1, quiet: 1, when: ["base", "clip"], m: ["Hiện ở giây thứ", "Appears at second"] })],
      auto: { footage: ["không có, chỉ làm dòng tên trên nền trong suốt", "none, make only the name on a transparent background"] },
      noFirst: 1,
      rules: (c) => (c.s("base") === "clip" ? [c._("Giữ nguyên hình, tiếng, độ dài và khung hình của video tôi gửi; chỉ đặt dòng tên lên trên.", "Keep the picture, sound, length and frame of my video; only put the name on top.")] : [c._("Không cần video nền, bỏ cảnh nền giả của mẫu.", "No background video needed; drop the template's stand-in scene.")]),
      len: (c) => (c.s("base") === "clip" ? ["dài bằng video tôi gửi, dòng tên hiện khoảng 5 giây", "as long as my video, with the name on screen for about 5 seconds"] : null),
      sound: (c) => (c.s("base") === "clip" ? ["giữ tiếng của video", "keep the video's own sound"] : ["không có tiếng", "no sound"]),
      result: (c) => (c.s("base") === "clip" ? null : ["Một file MOV ProRes 4444 nền trong suốt, khoảng 5 giây, để bạn đặt lên video của mình trong Premiere, After Effects, Final Cut.", "A ProRes 4444 MOV with a transparent background, about 5 seconds, to place over your own video in Premiere, After Effects or Final Cut."]),
      alpha: (c) => c.s("base") !== "clip" },

    "map-vietnam-pins": { fields: [
      f("cities", ["Các tỉnh, thành có ghim, mỗi dòng một nơi", "Places to pin, one per line"], ["Hà Nội\nHuế\nCần Thơ", "Hanoi\nHue\nCan Tho"], { ph: ["cities"], m: ["Các nơi có ghim", "Places to pin"], area: 4, box: [398, 54, 150, 268] }),
      f("headline", ["Câu đi với con số", "Line that goes with the number"], ["Nhà Mây có mặt ở … tỉnh, thành", "Cloud House is now in … cities"], { ph: ["headline"], hint: ["Viết dấu … ở chỗ con số. Con số tự đếm theo số ghim.", "Write … where the number goes. It counts the pins."], box: [48, 104, 182, 122] }),
      f("subline", ["Câu phụ", "Supporting line"], ["Có người hỗ trợ tại chỗ.", "With local support teams."], { opt: 1, ph: ["subline"], box: [48, 242, 254, 20] }),
      eyebrow(["Mạng lưới Nhà Mây", "The Cloud House network"], [48, 83, 130, 14]),
      f("real", ["Danh sách này là", "This list is"], null, { pick: 1, m: ["Danh sách này", "This list"], ask: ["danh sách này là thật hay chỉ để minh hoạ", "whether the list is real or only illustrative"], sel: [["real", "Danh sách thật", "Real"], ["sample", "Chỉ để minh hoạ", "Only illustrative"]], box: [48, 318, 186, 16] })],
      auto: { n: ["số ghim", "the number of pins"] },
      rules: (c) => [c._("Dấu … trong câu đi với con số là chỗ hiện con số.", "The … in my line marks where the number goes."),
        c._("Tự tra kinh độ, vĩ độ của từng nơi từ nguồn đáng tin và cho tôi xem lại danh sách trước khi dựng.", "Look up each place's coordinates from a reliable source and show me the list before you build."),
        c._("Con số cuối bằng số ghim trong danh sách của tôi.", "The final number equals the number of pins in my list."),
        c.s("real") === "real" && !c.ex("cities") ? c._('Bỏ chữ "Số liệu minh hoạ", giữ dòng ghi nguồn bản đồ.', 'Drop the "Sample data" label but keep the map credit.') : c._('Giữ chữ "Số liệu minh hoạ" cho tới khi tôi xác nhận danh sách là thật.', 'Keep the "Sample data" label until I confirm that the list is real.'), ...noEyebrow(c)] },

    "scene-transitions": { fields: [
      f("product", ["Tên sản phẩm", "Product name"], ["Tiệm Mộc", "Oak & Co"], { ph: ["product"], half: 1, at: 1.3 }),
      f("url", ["Địa chỉ web", "Web address"], ["tiemmoc.example", "oakandco.example"], { ph: ["url"], half: 1, at: 9.4 }),
      f("lines", ["Ba câu ngắn cho ba cảnh giữa, mỗi dòng một câu", "Three short lines for the three middle scenes"], ["Gỗ sồi nguyên tấm.\nMài bằng tay.\nDùng cả đời.", "Solid oak.\nSanded by hand.\nMade to last."], { ph: ["line_2", "line_3", "line_4"], m: ["Ba câu cho ba cảnh giữa", "Lines for the three middle scenes"], area: 3, n: [3, 3], at: 5.3 }),
      f("pace", ["Tốc độ chuyển cảnh", "Transition speed"], null, { ph: ["pace"], half: 1, sel: [["1", "Như mẫu", "As in the template"], ["0.7", "Nhanh hơn", "Faster"], ["1.4", "Chậm hơn", "Slower"]], at: 3.8 }),
      f("names", ["Tên từng kiểu chuyển cảnh", "Name of each transition"], null, { half: 1, sel: [["no", "Không hiện", "Hidden"], ["yes", "Hiện như mẫu", "Shown, as in the template"]], at: 2.6 }),
      f("logo", ["File logo", "Logo file"], ["logo.svg", "logo.svg"], { ...LOGO, ph: ["logo"], at: 1.3 })],
      rules: (c) => [c.s("names") === "no" ? c._('Bỏ nhãn tên kiểu chuyển cảnh ở góc và dòng nhỏ "Cảnh 1…5".', 'Leave out the transition names in the corner and the small "Scene 1…5" lines.') : c._("Giữ nhãn tên từng kiểu chuyển cảnh.", "Keep the label that names each transition."),
        ...(c.s("pace") !== "1" ? [c._(`{pace} bằng ${c.s("pace").replace(".", ",")}.`, `{pace} is ${c.s("pace")}.`)] : []),
        c._("Nút ghi âm và sóng âm của mẫu chỉ là ví dụ: thay bằng hình đơn giản hợp với sản phẩm của tôi, giữ điểm phóng to.", "The record button and sound wave are only samples: use simple shapes that suit my product, and keep the zoom point."), ...noLogo(c)] },

    "grand-opening-vertical": { fields: [
      f("shop", ["Tên tiệm", "Shop name"], ["Tiệm Bánh Cô Lan", "Lan's Bakery"], { ph: ["shop"], half: 1, box: [40, 122, 256, 100] }),
      f("goods", ["Tiệm bán gì", "What it sells"], ["Bánh mì, bánh kem, bánh quy", "Bread, cakes, cookies"], { ph: ["goods"], half: 1, box: [46, 363, 158, 154] }),
      f("offer", ["Ưu đãi ngày khai trương", "Opening offer"], ["Giảm 20%, ba ngày đầu", "20% off, first three days"], { opt: 1, ph: ["offer"], m: ["Ưu đãi", "Offer"], at: 4.4 }),
      f("when", ["Ngày, giờ mở cửa", "Opening day and time"], ["Thứ Bảy 9/1, 8 giờ sáng", "Saturday 9 January, 8 am"], { ph: ["when"], half: 1, at: 7 }),
      f("place", ["Địa chỉ", "Address"], ["12 phố Hàng Mẫu", "12 Sample Street"], { ph: ["place"], half: 1, at: 7 }),
      f("photo", ["Ảnh tiệm hoặc ảnh món", "A photo of the shop or its goods"], ["mat-tien.jpg", "shopfront.jpg"], { file: 1, opt: 1, ph: ["photo"], m: ["Ảnh của tiệm", "Photo of the shop"], hint: FILE_HINT })],
      rules: (c) => [c._("Thứ trong tuần và ngày phải khớp nhau. Thấy lệch thì hỏi tôi.", "The weekday and the date must match. If they do not, ask me."),
        ...(c.v("offer") ? [] : [c._("Không có ưu đãi: bỏ hẳn cảnh đó, cho tên tiệm ở lâu hơn.", "There is no offer: drop that scene and keep the shop name longer.")]),
        ...(c.v("photo") ? [] : [c._("Tôi không gửi ảnh: vẽ tiệm và món bằng hình đơn giản như mẫu.", "I am not sending a photo: draw the shop and its goods simply, as in the template.")])] },

    "cafe-menu-vertical": { fields: [
      f("item", ["Tên món mới", "The new item"], ["Trà đào cam sả", "Peach and lemongrass tea"], { ph: ["item"], half: 1, box: [40, 122, 256, 100] }),
      f("price", ["Giá", "Price"], ["39.000 ₫", "$4.80"], { ph: ["price"], half: 1, at: 4.6 }),
      f("layers", ["Trong ly hoặc trên đĩa có gì, từ dưới lên", "What is in it, from the bottom up"], ["Miếng đào, trà, đá, lát cam, sả", "Peach slices, tea, ice, orange, lemongrass"], { ph: ["layers"], m: ["Thành phần", "What is in it"], box: [112, 330, 136, 216] }),
      f("note", ["Một dòng ghi chú", "One short note"], ["ly lớn, ít ngọt tuỳ bạn", "large cup, as sweet as you like"], { opt: 1, ph: ["note"], at: 4.6 }),
      f("menu", ["Món khác, mỗi dòng một món kèm giá", "Other items, one per line with the price"], ["Cà phê sữa đá: 25.000 ₫\nBạc xỉu: 29.000 ₫\nTrà sữa trân châu: 35.000 ₫", "Iced milk coffee: $3.20\nWhite coffee: $3.60\nBoba tea: $4.50"], { opt: 1, ph: ["menu"], m: ["Món khác", "Other items"], area: 3, n: [1, 5], at: 7.6 }),
      f("order", ["Đặt món thế nào", "How to order"], ["Nhắn tin để đặt", "Message us to order"], { opt: 1, ph: ["order"], half: 1, at: 7.6 }),
      f("photo", ["Ảnh món thật", "A real photo"], ["tra-dao.png", "peach-tea.png"], { file: 1, opt: 1, half: 1, ph: ["photo"], m: ["Ảnh món", "Photo"], hint: FILE_HINT })],
      rules: (c) => [c._("Tên món và giá viết đúng như tôi ghi.", "Write names and prices exactly as I did."),
        ...(c.v("menu") ? [] : [c._("Không có món khác: bỏ cảnh thực đơn, giữ món mới và giá lâu hơn.", "No other items: drop the menu scene and hold the new item and its price longer.")]),
        ...(c.v("photo") ? [c._("Có ảnh món thật: dùng ảnh đó thay ly vẽ. Nếu ảnh còn nền thì tách nền, giữ nguyên màu món.", "There is a real photo: use it instead of the drawn cup. If it has a background, cut it out and keep the colours as they are.")] : [])] },

    "sale-price-vertical": { fields: [
      f("item", ["Món đang giảm giá", "What is on sale"], ["Son dưỡng Mộc Lan", "Magnolia lip balm"], { ph: ["item"], box: [40, 122, 256, 100] }),
      f("old_price", ["Giá đang bán", "Usual price"], ["290.000 ₫", "$29.00"], { ph: ["old_price"], half: 1, box: [38, 226, 100, 32] }),
      f("new_price", ["Giá giảm", "Sale price"], ["199.000 ₫", "$19.50"], { ph: ["new_price"], half: 1, box: [40, 258, 240, 58] }),
      f("until", ["Giảm đến khi nào", "Until when"], ["Đến hết Chủ nhật", "Until Sunday night"], { ph: ["until"], half: 1, box: [40, 316, 150, 26] }),
      f("deal", ["Dòng nhỏ phía trên", "Small line on top"], ["Cuối tuần này", "This weekend"], { opt: 1, ph: ["deal"], half: 1, box: [40, 100, 140, 22] }),
      f("photo", ["Ảnh sản phẩm", "Product photo"], ["son-duong.png", "lip-balm.png"], { file: 1, opt: 1, ph: ["photo"], hint: FILE_HINT, box: [66, 390, 228, 190] })],
      rules: (c) => [c._("Hai mức giá viết đúng như tôi ghi. Phần trăm giảm tự tính từ hai số đó.", "Write both prices exactly as I did. Work the percentage out from them."),
        c.v("photo") ? c._("Dùng ảnh sản phẩm của tôi thay chiếc bánh vẽ. Nếu ảnh còn nền thì tách nền, giữ đúng màu và nhãn sản phẩm.", "Use my product photo instead of the drawn cake. If it has a background, cut it out and keep the product's colours and label.") : c._("Tôi không gửi ảnh: vẽ món hàng đơn giản như chiếc bánh trong mẫu, không vẽ nhãn hiệu.", "I am not sending a photo: draw the product as simply as the cake in the template, with no brand label.")] },

    "event-invitation-vertical": { fields: [
      f("event", ["Tên sự kiện", "Event name"], ["Đêm nhạc Mùa Lá", "Night of Leaves"], { ph: ["event"], half: 1, at: 6 }),
      f("greeting", ["Lời mời", "Greeting"], ["Trân trọng kính mời", "You are invited to"], { opt: 1, ph: ["greeting"], half: 1, at: 6 }),
      f("date", ["Thứ, ngày, tháng", "Day and date"], ["Thứ Bảy 18 tháng 7", "Saturday 18 July"], { ph: ["day", "date"], m: ["Ngày diễn ra", "Day and date"], half: 1, at: 6 }),
      f("time", ["Giờ bắt đầu", "Start time"], ["19 giờ 30", "7.30 pm"], { ph: ["time"], half: 1, at: 6 }),
      f("place", ["Địa điểm", "Venue"], ["Nhà Kính Hồ Sen", "Lotus Glasshouse"], { ph: ["place"], at: 6 })],
      rules: (c) => [c._("Thứ trong tuần và ngày phải khớp nhau. Thấy lệch thì hỏi tôi.", "The weekday and the date must match. If they do not, ask me."),
        c._("Lá và phong bì là chủ đề của mẫu: vẽ lại hoạ tiết cho hợp với sự kiện của tôi, giữ nguyên cách mở thiệp.", "Leaves and the envelope are the sample's theme: redraw the motifs to suit my event and keep the way the card opens.")] },

    "event-countdown": { fields: [
      f("event", ["Tên sự kiện", "Event name"], ["Hội Chợ Đồ Chơi", "The Toy Fair"], { ph: ["event"], at: 7 }),
      f("date", ["Ngày diễn ra", "Date"], ["20 tháng 8", "20 August"], { ph: ["date"], half: 1, at: 7 }),
      f("time", ["Giờ mở cửa", "Opening time"], ["Khai mạc lúc 9 giờ", "Doors open at 9 am"], { ph: ["time"], half: 1, at: 7 })],
      rules: (c) => [c._("Tên sự kiện dài hơn một dòng thì thu nhỏ chữ, không cắt bớt tên.", "If the event name runs past one line, make the type smaller; do not shorten the name.")] },

    "before-after-slider": { fields: [
      f("before", ["Lúc trước trông thế nào", "What it looked like before"], ["Phòng khách cũ, tường nứt, đồ để bừa", "An old living room, cracked wall, clutter"], { ph: ["before"], m: ["Cảnh trước", "Before"], area: 2 }),
      f("after", ["Bây giờ trông thế nào", "What it looks like now"], ["Tường xanh, ghế bọc mới, kệ sách gọn", "A green wall, a fresh sofa, tidy shelves"], { ph: ["after"], m: ["Cảnh sau", "After"], area: 2 }),
      f("caption", ["Câu chú thích cuối video", "Closing caption"], ["Vẫn căn phòng ấy, sau một cuối tuần", "The same room, one weekend later"], { opt: 1, ph: ["caption"], at: 7 }),
      f("photo_a", ["Ảnh lúc trước", "Before photo"], ["truoc.jpg", "before.jpg"], { file: 1, opt: 1, half: 1, hint: FILE_HINT }),
      f("photo_b", ["Ảnh lúc sau", "After photo"], ["sau.jpg", "after.jpg"], { file: 1, opt: 1, half: 1, hint: FILE_HINT })],
      rules: (c) => [c.v("photo_a") && c.v("photo_b") ? c._("Dùng hai ảnh của tôi thay hai cảnh vẽ. Căn cho cùng góc nhìn, không chỉnh ảnh sau cho đẹp hơn thật.", "Use my two photos instead of the drawings. Line them up to the same viewpoint and do not make the after photo look better than it is.") : c._("Không đủ hai ảnh: vẽ cả hai cảnh bằng hình đơn giản như mẫu, đồ vật chính ở đúng cùng một chỗ.", "There are not two photos: draw both scenes simply, as in the template, with the main objects in exactly the same places.")] },

    "compare-two-options": { fields: [
      f("a", ["Bên trái là gì", "Left side"], ["Cà phê phin", "Phin filter"], { ph: ["a"], half: 1, at: 7 }),
      f("b", ["Bên phải là gì", "Right side"], ["Pha máy", "Espresso"], { ph: ["b"], half: 1, at: 7 }),
      f("rows", ["Ba điểm so sánh, mỗi dòng một điểm", "Three points to compare, one per line"], ["Chờ: 5 phút, 30 giây\nCần có: nước sôi, ổ điện\nHợp khi: ngồi lại, mang đi", "Wait: 5 min, 30 sec\nYou need: hot water, a socket\nBest for: staying in, to go"], { ph: ["rows"], m: ["Điểm so sánh", "Points"], area: 3, n: [3, 3], at: 7 })],
      auto: { left: ["màu bên trái, như mẫu nếu tôi không nói", "left colour, as in the template unless I say otherwise"], right: ["màu bên phải, như mẫu nếu tôi không nói", "right colour, as in the template unless I say otherwise"] },
      rules: (c) => [c._("Vẽ lại hai hình cho đúng hai thứ tôi so sánh, mỗi hình có một chuyển động riêng.", "Redraw the two pictures as the two things I compare, each with a motion of its own."), c._("So sánh công bằng: chỉ dùng số tôi đưa, không tự thêm lời chê bên nào.", "Keep it fair: use only the figures I gave and add nothing against either side.")] },

    "quote-moonlit-river": { fields: [
      f("quote", ["Câu trích dẫn", "The quote"], ["Chữ tâm kia mới bằng ba chữ tài", "One heart is worth three talents"], { ph: ["quote"], area: 2, at: 5 }),
      f("key", ["Từ cần làm nổi", "Word to highlight"], ["tâm", "heart"], { opt: 1, ph: ["key_word"], half: 1, at: 5 }),
      f("author", ["Ai nói hoặc viết", "Who said or wrote it"], ["Nguyễn Du", "Nguyễn Du"], { ph: ["author"], half: 1, at: 5 }),
      f("work", ["Trích từ đâu", "Where it is from"], ["Truyện Kiều", "The Tale of Kiều"], { opt: 1, ph: ["work"], half: 1, at: 5 })],
      rules: (c) => [c._("Chép câu trích đúng từng chữ như tôi ghi. Nếu thấy câu này thường bị gán nhầm người thì báo tôi trước khi làm.", "Copy the quote word for word. If it is often credited to the wrong person, tell me before you start.")] },

    "story-timeline-road": { fields: [
      f("brand", ["Tên thương hiệu hoặc người", "Brand or person"], ["Tiệm Bánh Mây", "Cloud Bakery"], { ph: ["brand"] }),
      f("stops", ["Bốn mốc, mỗi dòng gồm năm và một câu ngắn", "Four stops, one per line: a year and a short line"], ["2016: Một chiếc lò trong bếp nhà\n2019: Mở tiệm đầu tiên\n2022: Bánh lên đường giao tận nơi\n2026: Ba tiệm, một công thức", "2016: One oven in a home kitchen\n2019: The first shop opens\n2022: Cakes hit the road\n2026: Three shops, one recipe"], { ph: ["stops"], m: ["Các mốc", "Stops"], area: 4, n: [4, 4], at: 4.9 }),
      f("objects", ["Vật cần vẽ ở từng mốc", "What to draw at each stop"], ["Chiếc lò, tiệm bánh, xe giao hàng, ba tiệm", "An oven, a shop, a delivery bike, three shops"], { opt: 1, ph: ["objects"], m: ["Hình ở mỗi mốc", "Drawings"] })],
      rules: (c) => [c.v("stops") && !c.ex("stops") ? c._('Năm và sự việc là thật: bỏ nhãn "Nội dung mẫu".', 'The years and events are real: drop the "Sample content" label.') : c._('Giữ nhãn "Nội dung mẫu" cho tới khi tôi đưa năm và sự việc thật.', 'Keep the "Sample content" label until I give the real years and events.'),
        ...(c.v("objects") ? [] : [c._("Tôi không ghi vật cần vẽ: chọn vật hợp với câu ở mỗi mốc rồi cho tôi xem danh sách trước.", "I did not say what to draw: pick an object that suits each line and show me the list first.")])] },

    "channel-opener": { fields: [
      f("channel", ["Tên kênh", "Channel name"], ["Bếp Nhỏ", "Little Kitchen"], { ph: ["channel"], half: 1, at: 4 }),
      f("line", ["Lịch đăng hoặc câu giới thiệu", "Schedule or tagline"], ["Món mới mỗi thứ Sáu", "A new dish every Friday"], { opt: 1, ph: ["line"], half: 1, at: 4 }),
      f("objects", ["Kênh nói về gì, có đồ vật nào quen thuộc", "What the channel is about, and its familiar objects"], ["Nấu ăn: chanh, ớt, trứng, tôm, cà rốt", "Cooking: lime, chilli, egg, prawn, carrot"], { ph: ["objects"], m: ["Đề tài và đồ vật", "Subject and objects"], area: 2, at: 0.2 })],
      rules: (c) => [c._("Vẽ lại đồ vật theo đề tài của tôi. Kênh không nói về món ăn thì đổi chiếc đĩa thành vật tròn hợp hơn.", "Redraw the objects for my subject. If the channel is not about food, change the plate to a round object that fits better.")] },

    "course-intro-steps": { fields: [
      f("course", ["Tên khoá học", "Course name"], ["Làm phim ngắn bằng điện thoại", "Make a short film on your phone"], { ph: ["course"], at: 6.8 }),
      f("length", ["Học bao lâu", "How long it takes"], ["4 buổi tối", "4 evenings"], { ph: ["length"], half: 1, at: 6.8 }),
      f("start", ["Ngày khai giảng", "Start date"], ["5 tháng 8", "5 August"], { opt: 1, ph: ["start"], half: 1, at: 6.8 }),
      f("lessons", ["Bốn phần của khoá, mỗi dòng một từ ngắn", "Four parts of the course, one short word per line"], ["Viết\nQuay\nDựng\nChiếu", "Write\nShoot\nEdit\nScreen"], { ph: ["lessons"], m: ["Các phần", "Parts"], area: 4, n: [4, 4], at: 6.8 }),
      f("objects", ["Đồ vật cho từng phần", "An object for each part"], ["Bong bóng lời thoại, máy quay, kéo, màn chiếu", "A speech bubble, a camera, scissors, a screen"], { opt: 1, ph: ["objects"], m: ["Đồ vật", "Objects"] })],
      rules: (c) => [...(c.v("start") ? [] : [c._("Chưa có ngày khai giảng: bỏ nhãn ngày, không tự nghĩ ra ngày.", "There is no start date yet: drop the date label and do not invent one.")]),
        ...(c.v("objects") ? [] : [c._("Tôi không ghi đồ vật: chọn vật dễ nhận ra cho từng phần.", "I did not name objects: pick one that is easy to recognise for each part.")])] },

    "vertical-teaser": { fields: [
      f("product", ["Tên ứng dụng hoặc sản phẩm", "App or product name"], ["Sổ Chi Tiêu", "Pocket Ledger"], { ph: ["product"], half: 1, at: 8.6 }),
      f("url", ["Địa chỉ web", "Web address"], ["sochitieu.example", "pocketledger.example"], { ph: ["url"], half: 1, at: 8.6 }),
      f("hook", ["Câu mở đầu, nói đúng nỗi khó của người xem", "Opening line that names the viewer's problem"], ["Cuối tháng *tiền đi đâu* hết?", "Where did *all the money* go?"], { ph: ["hook"], m: ["Câu mở đầu", "Opening line"], hint: ["Đặt cụm từ cần nhấn giữa hai dấu sao.", "Put the words to stress between two asterisks."], at: 1.8 }),
      f("benefit", ["Một lợi ích chính", "One main benefit"], ["Sổ Chi Tiêu tự xếp từng khoản.", "Pocket Ledger sorts every expense."], { ph: ["benefit"], box: [36, 98, 220, 102] }),
      f("screen", ["Trong điện thoại diễn ra việc gì", "What happens on the phone"], ["Chụp hoá đơn, ba khoản chi hiện ra: ăn trưa, xăng xe, tiền điện", "Snap a receipt and three expenses appear: lunch, fuel, power bill"], { ph: ["app_screen"], area: 3, box: [44, 232, 192, 270] }),
      f("cta", ["Lời kêu gọi cuối", "Closing call to action"], ["Thử miễn phí hôm nay", "Try it free today"], { ph: ["cta"], at: 8.6 })],
      rules: (c) => [c._("Dấu sao chỉ để đánh dấu cụm từ nhấn, không hiện trên hình.", "The asterisks only mark the stressed words. They never show on screen."), c._("Cảnh ghi âm cuộc họp trong mẫu chỉ là ví dụ: dựng màn hình theo mô tả của tôi, giữ nhịp của mẫu.", "The meeting recording in the template is only an example: build the screen I describe and keep the template's rhythm.")] },

    "product-launch-30s": { fields: [
      f("product", ["Tên sản phẩm", "Product name"], ["Sổ Chi Tiêu", "Pocket Ledger"], { ph: ["product"], half: 1, at: 7.4 }),
      f("url", ["Địa chỉ web", "Web address"], ["sochitieu.example", "pocketledger.example"], { ph: ["url"], half: 1, at: 29 }),
      f("problem", ["Vấn đề của khách, hai dòng ngắn", "The customer's problem, in two short lines"], ["Tiền vừa có lương.\nGiữa tháng đã hết.", "Payday was last week.\nThe money is gone."], { ph: ["problem_line_1", "problem_line_2"], m: ["Vấn đề của khách", "The problem"], area: 2, n: [2, 2], at: 3.4 }),
      f("scraps", ["Sáu đến chín mẩu lộn xộn người xem thấy quen, mỗi dòng một mẩu", "Six to nine messy notes viewers will recognise, one per line"], ["Ăn trưa 45k\nXăng??\nTiền điện tháng 11\nMai trả Lan 200\nCà phê x3\nMua gì mà 1tr2?", "Lunch 9\nFuel??\nNovember power bill\nPay Sam back 20\nCoffee x3\nWhat was 120 for?"], { ph: ["scraps"], m: ["Các mẩu lộn xộn (6 đến 9 mẩu)", "Messy notes (6 to 9)"], area: 4, n: [6, 9], at: 4 }),
      f("tagline", ["Câu giới thiệu sản phẩm", "Line that introduces the product"], ["Nói một câu, xong sổ.", "Say it and it's logged."], { ph: ["tagline"], at: 7.4 }),
      f("features", ["Ba tính năng nối tiếp nhau, mỗi dòng một tính năng", "Three features that follow one another, one per line"], ["Nói khoản vừa chi\nTự xếp vào đúng mục\nCuối tháng có bảng tổng", "Say what you spent\nIt files itself\nSee the month at a glance"], { ph: ["feature_1", "feature_2", "feature_3"], m: ["Ba tính năng", "Three features"], area: 3, n: [3, 3], box: [48, 124, 182, 100] }),
      f("sample", ["Một ví dụ đi suốt phim", "One example that runs through the film"], ["Ăn trưa bốn mươi lăm nghìn, đổ xăng tám mươi nghìn.", "Lunch nine dollars, fuel thirty."], { ph: ["sample"], area: 2, box: [326, 66, 232, 86] }),
      f("number", ["Một con số đáng nhớ", "One number to remember"], ["10 giây để ghi một khoản", "10 seconds to log an expense"], { opt: 1, ph: ["number"], half: 1, at: 25.4 }),
      f("source", ["Nguồn của con số", "Where the number comes from"], ["Tự đo trên 50 lần nhập", "Our own timing of 50 entries"], { opt: 1, ph: ["source"], half: 1, at: 25.4 }),
      f("cta", ["Lời kêu gọi cuối", "Closing call to action"], ["Tải miễn phí hôm nay", "Download it free today"], { ph: ["cta"], at: 29 }),
      f("music", ["File nhạc nền", "Music file"], ["nhac.mp3", "music.mp3"], { opt: 1, file: 1, m: ["File nhạc nền", "Music file"], hint: ["Mẫu không kèm nhạc. Có file thì bỏ vào thư mục bạn mở trong trợ lý.", "No music comes with this template. If you have a file, put it in the folder you open in your assistant."] })],
      sound: (c) => (c.v("music") ? ["dùng file nhạc của tôi", "use my music file"] : ["chỉ có nhạc nếu tôi đưa file nhạc", "music only if I give you a file"]),
      rules: (c) => [c._("Ứng dụng ghi âm cuộc họp trong mẫu chỉ là ví dụ: dựng giao diện theo ba tính năng và ví dụ của tôi, giữ cốt truyện và nhịp phim.", "The meeting recorder in the template is only an example: build the interface from my three features and my example, and keep the story and the rhythm."),
        !c.v("number") ? c._("Không có con số: bỏ cảnh con số, chia thời gian đó cho các cảnh còn lại.", "There is no number: leave out the number scene and share its time among the others.") : c.real("source") && c.real("number") ? c._('Con số có nguồn: ghi nguồn, bỏ nhãn "Số liệu minh hoạ".', 'The number has a source: show it and drop the "Illustrative" label.') : c._('Con số chưa có nguồn: giữ nhãn "Số liệu minh hoạ".', 'The number has no source yet: keep the "Illustrative" label.'),
        ...(c.v("music") ? [] : [c._("Không cần tìm nhạc hay tiếng động.", "Do not look for music or sound effects.")])] },

    "lyric-video": { langLabel: ["Lời hát tiếng", "Sung in"], fields: [
      f("song", ["File bài hát", "Song file"], ["bai-hat.mp3", "song.mp3"], { file: 1, ph: ["song"], ask: ["file bài hát (chưa có file này thì chưa làm được)", "the song file (nothing can be made without it)"], hint: ["Bắt buộc. Bỏ file vào thư mục bạn mở trong trợ lý AI, rồi ghi tên file ở đây.", "Required. Put the file in the folder you open in your AI assistant, then type its name here."], box: [0, 200, 640, 160] }),
      f("rights", ["Bài hát là của ai", "Whose song is it"], null, { pick: 1, m: ["Quyền dùng bài hát", "Right to use the song"], ask: ["tôi có quyền dùng bài hát này không", "whether I have the right to use this song"], sel: [["own", "Của tôi, hoặc nhóm tôi", "Mine, or my group's"], ["ok", "Của người khác, tôi đã được phép", "Someone else's, I have permission"], ["home", "Chỉ xem riêng, không đăng", "For private viewing, not for posting"]] }),
      f("title", ["Tên bài", "Song title"], ["Mưa trên mái tôn", "Rain on a tin roof"], { ph: ["title"], half: 1, box: [46, 39, 330, 75] }),
      f("artist", ["Nghệ sĩ", "Artist"], ["Lê Mai", "Mai Le"], { ph: ["artist"], half: 1, box: [46, 118, 124, 22] }),
      f("lyrics", ["Lời bài hát, mỗi câu một dòng", "Lyrics, one line per sung line"], ["Mưa gõ trên mái tôn\nNhư ai đang kể chuyện\nMẹ thắp ngọn đèn con\nCả nhà ngồi bên hiên", "Rain taps on a tin roof\nLike someone telling tales\nMother lights a small lamp\nWe sit and watch the hail"], { ph: ["lyrics"], m: ["Lời bài hát", "Lyrics"], area: 5, hint: ["Có mốc thời gian kiểu [00:12.50] ở đầu dòng thì dán luôn, video sẽ khớp hơn.", "If your lines start with times like [00:12.50], paste them too. The match will be better."], box: [46, 39, 330, 160] }),
      f("part", ["Làm cả bài hay một đoạn", "Whole song or a part"], ["Điệp khúc, từ 0:45 đến 1:10", "The chorus, from 0:45 to 1:10"], { opt: 1, m: ["Đoạn cần làm", "Part to make"] }),
      f("scene", ["Cảnh nền", "Background"], ["Mái tôn dưới mưa, một ô cửa sáng đèn", "A tin roof in the rain, one lit window"], { opt: 1, m: ["Cảnh nền", "Background"], box: [0, 200, 640, 160] })],
      auto: { timing: ["lấy từ mốc [phút:giây] ở đầu mỗi dòng lời, nếu có; không có thì bạn tự lấy từ file nhạc bằng Whisper hoặc công cụ tương tự", "take it from the [minute:second] times at the start of the lyric lines, if any; otherwise get it from the song yourself with Whisper or a similar tool"] },
      len: (c) => (c.v("part") ? ["dài bằng đoạn tôi chọn", "as long as the part I chose"] : ["dài bằng bài hát", "as long as the song"]), sound: () => ["tiếng là bài hát của tôi, giữ nguyên", "the sound is my song, untouched"],
      needs: ["Thêm file bài hát và lời.", "Also the song file and its lyrics."],
      rules: (c) => [c._("File bài hát là bắt buộc. Chưa nhận được file thì dừng lại và hỏi tôi. Đừng tải nhạc trên mạng, đừng tự tạo bài khác thay.", "The song file is required. If you do not have it, stop and ask me. Do not download music or make another song instead."),
        ...(c.s("rights") ? [] : [c._("Hỏi tôi có quyền dùng bài này không trước khi làm bản để đăng.", "Ask me whether I may use this song before making a version for posting.")]),
        ...(c.v("scene") ? [] : [c._("Cảnh nền: đọc lời rồi đề xuất cho tôi hai cảnh hợp với bài, chờ tôi chọn. Không lấy lại con phố đêm của mẫu.", "Background: read the lyrics, suggest two scenes that suit the song and wait for my choice. Do not reuse the template's night street.")]),
        c._("Làm câu đầu và điệp khúc trước, gửi tôi nghe thử có tiếng. Tôi đồng ý rồi mới làm hết.", "Make the first line and the chorus first and send them to me with sound. Do the rest once I agree."),
        c._("Lời của tôi khác bài hát ở đâu thì hỏi tôi, đừng tự sửa.", "If my lyrics and the song differ, ask me. Do not change them yourself."),
        c._("Để mốc thời gian từng câu trong một file loi.lrc và chỉ tôi cách sửa khi một câu bị lệch.", "Keep the time of each line in a lyrics.lrc file and show me how to fix a line that is off.")],
      webNote: ["Mẫu này cần xử lý file nhạc. Chat trên web thường không làm được, nên chọn một app trên máy tính.", "This template has to process a music file. Web chats usually cannot, so pick an app on your computer."] },

    "captions-karaoke-vertical": { langLabel: ["Giọng đọc nói tiếng", "The voice speaks"], fields: [
      f("audio", ["File giọng đọc", "Voice recording file"], ["giong-doc.mp3", "voice.mp3"], { file: 1, ph: ["audio"], ask: ["file giọng đọc (chưa có file này thì chưa làm được)", "the voice recording (nothing can be made without it)"], hint: ["Bắt buộc. Thu bằng điện thoại cũng được. Bỏ file vào thư mục bạn mở trong trợ lý AI, rồi ghi tên file ở đây.", "Required. A phone recording is fine. Put the file in the folder you open in your AI assistant, then type its name here."], box: [38, 150, 284, 80] }),
      f("script", ["Lời đọc, viết đúng chính tả", "What the voice says, spelled correctly"], ["Ba lỗi khi pha cà phê phin.\nNước chưa đủ sôi.\nNén bột quá chặt.", "Three mistakes with pour-over coffee.\nThe water is not hot enough.\nThe grounds are packed too tight."], { ph: ["script"], m: ["Lời đọc", "The script"], area: 4, hint: ["Chép đúng từng chữ trong file giọng đọc.", "Word for word what the recording says."], box: [38, 272, 200, 130] }),
      f("voice", ["Giọng đọc là", "The voice is"], null, { pick: 1, half: 1, m: ["Giọng đọc", "The voice"], ask: ["giọng đọc là người thật hay giọng máy", "whether the voice is a real person or synthetic"], sel: VOICE, box: [38, 122, 162, 16] }),
      f("brand", ["Tên kênh ở trên cùng", "Channel name on top"], ["Bếp Nhà Mây", "Cloud Kitchen"], { opt: 1, half: 1, box: [38, 98, 80, 24] })],
      auto: { word_timings: ["bạn tự lấy từ file giọng đọc bằng Whisper hoặc công cụ tương tự, tôi không có sẵn", "get them from the recording yourself with Whisper or a similar tool; I do not have them"], translations: ["không cần", "not needed"] },
      len: () => ["dài bằng file giọng đọc", "as long as the recording"], sound: () => ["tiếng là giọng đọc của tôi, không thêm nhạc", "the sound is my recording, no music added"],
      needs: ["Thêm một file giọng đọc của bạn. Mẫu này dựng video mới từ giọng đọc, không gắn phụ đề vào video có sẵn.", "Also a recording of your voice. This template makes a new video from the recording; it does not caption an existing one."],
      other: ["Muốn thêm phụ đề cho video có sẵn?", "Captioning a video you already have?", "Xem skill ffmpeg-skill", "See ffmpeg-skill", "skills.html?id=ffmpeg-skill"],
      rules: (c) => [c._("File giọng đọc là bắt buộc. Chưa nhận được file thì dừng lại và hỏi tôi, đừng tự tạo giọng thay.", "The recording is required. If you do not have the file, stop and ask me. Do not generate a voice instead."),
        c.s("voice") === "me" ? c._('Giọng đọc là người thật: bỏ dòng "Giọng đọc tổng hợp · nội dung mẫu".', 'The voice is a real person: drop the "Synthetic voice · sample content" line.') : c.s("voice") === "ai" ? c._('Giọng đọc là giọng máy: ghi "Giọng đọc tổng hợp", bỏ chữ "nội dung mẫu".', 'The voice is synthetic: show "Synthetic voice" and drop "sample content".') : c._('Dòng "Giọng đọc tổng hợp" chỉ giữ khi tôi nói đó là giọng máy.', 'Keep the "Synthetic voice" line only if I say the voice is synthetic.'),
        c._("Lời đọc của tôi khác file âm thanh ở đâu thì hỏi tôi, đừng tự sửa.", "If my script and the recording differ, ask me. Do not change it yourself."),
        ...(c.v("brand") ? [] : [c._("Không ghi tên thương hiệu ở trên cùng.", "No brand name on top.")])],
      webNote: ["Mẫu này cần xử lý file giọng đọc. Chat trên web thường không làm được, nên chọn một app trên máy tính.", "This template has to process a voice recording. Web chats usually cannot, so pick an app on your computer."] },

    "voiceover-explainer-remotion": { langLabel: ["Giọng đọc và chữ", "Voice and text"], fields: [
      f("product", ["Tên sản phẩm", "Product name"], ["Sổ Chi Tiêu", "Pocket Ledger"], { ph: ["product"], half: 1, box: [64, 72, 124, 22] }),
      f("voice", ["Giọng đọc", "The voice"], null, { pick: 1, half: 1, m: ["Giọng đọc", "The voice"], ask: ["tôi có file giọng đọc không, hay dùng giọng máy", "whether I have a recording or want a synthetic voice"], sel: [["file", "Tôi có file giọng đọc", "I have a recording"], ["ai", "Dùng giọng máy", "Use a synthetic voice"]] }),
      f("audio", ["File giọng đọc", "Voice recording file"], ["giong-doc.mp3", "voice.mp3"], { file: 1, when: ["voice", "file"], ph: ["voice_vi", "voice_en"], hint: FILE_HINT }),
      f("script", ["Lời đọc, ba câu cho ba cảnh", "What the voice says, three sentences for three scenes"], ["Bạn nói khoản vừa chi.\nSổ Chi Tiêu tự xếp vào đúng mục.\nThử miễn phí hôm nay.", "Say what you just spent.\nPocket Ledger files it for you.\nTry it free today."], { ph: ["script_vi", "script_en"], m: ["Lời đọc", "The script"], area: 3, box: [144, 304, 350, 34] }),
      f("items", ["Ba dòng hiện ra ở cảnh giữa, mỗi dòng một ý", "Three items for the middle scene, one per line"], ["Ăn trưa: 45.000 ₫\nXăng xe: 80.000 ₫\nTiền điện: 320.000 ₫", "Lunch: $9\nFuel: $30\nPower bill: $64"], { ph: ["items"], m: ["Ba dòng ở cảnh giữa", "Three items in the middle scene"], area: 3, n: [3, 3], box: [344, 140, 216, 78] })],
      auto: { voice_vi: ["chỉ làm một giọng đọc, theo mục “Giọng đọc” ở trên", "make one voice only, see “The voice” above"], voice_en: ["bỏ qua, như trên", "skip, same as above"] },
      len: () => ["dài bằng giọng đọc cộng khoảng 1,5 giây", "as long as the voice plus about 1.5 seconds"], sound: () => ["có giọng đọc, không cần nhạc", "with the voice, no music needed"],
      needs: ["Nếu có file giọng đọc thì chuẩn bị sẵn; chưa có thì dùng giọng máy.", "If you have a voice recording, keep it ready. Otherwise a synthetic voice is used."],
      rules: (c) => [c._("Chỉ làm một ngôn ngữ, một giọng đọc. Bỏ mọi phần về ngôn ngữ còn lại.", "Make one language and one voice only. Skip everything about the other language."),
        c._("Cảnh cuộc họp trong mẫu chỉ là ví dụ: thay bằng hình hợp với lời đọc của tôi. Mốc xuất hiện theo từng từ trong lời đọc của tôi, không theo các từ trong mẫu.", "The meeting scene in the template is only an example: use visuals that suit my script. Time each item to the words of my script, not the template's."),
        c.s("voice") === "file" ? c._('Dùng file giọng đọc của tôi, bỏ dòng "Giọng đọc tổng hợp" và phần "Tự làm giọng đọc". Chưa thấy file thì hỏi tôi.', 'Use my recording. Drop the "Synthetic voice" line and the section on making a voice. If the file is missing, ask me.') : c._('Nếu dùng giọng máy thì ghi "Giọng đọc tổng hợp" trên hình, bỏ chữ "nội dung mẫu", và hỏi tôi trước khi cài công cụ tạo giọng.', 'If the voice is synthetic, show "Synthetic voice" on screen without "sample content", and ask me before installing a voice tool.')],
      webNote: ["Mẫu này cần giọng đọc khớp từng từ. Chat trên web thường không làm được, nên chọn một app trên máy tính.", "This template times the picture to a voice. Web chats usually cannot do that, so pick an app on your computer."] },
  };

  /* ---------- prompts with their own fields ---------- */
  const NOT_WIRED = ["Đây mới là hiệu ứng, chưa lưu hay gửi dữ liệu gì.", "This is the effect only. It does not save or send anything yet."];
  const wide = (c) => c._("Nút phải đủ rộng cho cả chữ trước và chữ sau khi bấm, không cắt chữ nào, kể cả trên điện thoại.", "The button must be wide enough for the text before and after a click, with nothing cut off, phones included.");
  const P = {
    "lux-002": { note: NOT_WIRED, fields: [
      f("off", ["Chữ trên nút", "Button text"], ["Đặt bàn ngay", "Book a table"], { half: 1 }),
      f("on", ["Chữ sau khi bấm", "Text after a click"], ["Đang mở trang đặt bàn", "Opening the booking page"], { half: 1, opt: 1, quiet: 1 }),
      f("link", ["Bấm vào thì mở trang nào", "Page it opens"], ["https://nhamay.example/dat-ban", "https://cloudhouse.example/book"], { opt: 1, quiet: 1 })],
      rules: (c) => [c.v("link") ? c._("Bấm nút: mũi tên bay xong thì mở trang tôi ghi ở trên.", "On click, open the page above once the arrow has flown.") : c._("Nút chưa cần mở trang nào.", "The button does not need to open a page yet."), c.v("on") ? wide(c) : c._("Sau khi bấm vẫn giữ chữ cũ trên nút.", "Keep the same text after a click.")] },
    "lux-006": { note: ["Đây mới là hiệu ứng. Bấm nút chưa lưu lượt đăng ký hay email của ai.", "This is the effect only. A click does not save a subscription or anyone's email."], fields: [
      f("name", ["Tên kênh hoặc thương hiệu", "Channel or brand name"], ["Bếp Nhà Mây", "Cloud Kitchen"], { half: 1, box: [214, 80, 188, 34] }),
      f("count", ["Số người theo dõi hiện có", "Current number of followers"], ["3.200", "3,200"], { half: 1, opt: 1, m: ["Số người theo dõi", "Followers"], box: [214, 118, 188, 30] }),
      f("off", ["Chữ trên nút", "Button text"], ["Theo dõi", "Follow"], { half: 1, box: [94, 198, 452, 100] }),
      f("on", ["Chữ sau khi bấm", "Text after a click"], ["Đang theo dõi", "Following"], { half: 1, box: [94, 198, 452, 100] })],
      rules: (c) => [c.v("count") ? c._("Con số bắt đầu từ số tôi đưa, bấm thì cộng một.", "The counter starts at my number and goes up by one on a click.") : c._("Bỏ dòng số người theo dõi, đừng đặt số giả.", "Leave out the follower count. Do not invent a number."), c._("Khi chữ trên nút đổi, ô chữ co giãn theo để chuông không đứng xa chữ.", "When the button text changes, let its box resize so the bell stays next to the text."), wide(c)] },
    "lux-022": { note: ["Đây mới là hiệu ứng, lượt thích chưa được lưu lại.", "This is the effect only. Likes are not saved yet."], fields: [
      f("count", ["Số lượt thích hiện có", "Current number of likes"], ["128", "128"], { half: 1, opt: 1, m: ["Số lượt thích ban đầu", "Likes to start from"] }),
      f("after", ["Chữ sau con số", "Text after the number"], ["người thích món này", "people love this dish"], { half: 1 }),
      f("aria", ["Thích cái gì", "What is being liked"], ["Bún bò Nhà Mây", "Cloud House noodle soup"], { opt: 1, quiet: 1 })],
      rules: (c) => [c.v("count") ? c._("Bắt đầu từ số lượt thích tôi đưa, đừng dùng số của mẫu.", "Start from my number of likes, not the template's.") : c._("Bắt đầu từ 0, đừng dùng số 842 của mẫu.", "Start from 0, not the template's 842.")] },
    "lux-246": { note: ["Số liệu nằm sẵn trong file. Muốn đổi thì nhờ trợ lý sửa.", "The figures live inside the file. To change them, ask your assistant."], fields: [
      f("title", ["Tiêu đề", "Title"], ["Món bán chạy theo năm", "Best sellers by year"], { half: 1 }),
      f("unit", ["Đơn vị", "Unit"], ["phần", "servings"], { half: 1 }),
      f("years", ["Các mốc thời gian", "Points in time"], ["2023, 2024, 2025, 2026", "2023, 2024, 2025, 2026"]),
      f("data", ["Số liệu, mỗi dòng: tên, dấu hai chấm, số của từng mốc", "Figures, one per line: name, colon, one number per point in time"], ["Bún bò: 900, 1200, 1500, 2100\nPhở gà: 1100, 1150, 1300, 1400\nCơm tấm: 400, 900, 1700, 2300", "Noodle soup: 900, 1200, 1500, 2100\nChicken pho: 1100, 1150, 1300, 1400\nBroken rice: 400, 900, 1700, 2300"], { m: ["Số liệu", "Figures"], num: "pos", n: [1, 12], area: 4 }),
      f("source", ["Nguồn số liệu", "Where the figures come from"], ["Sổ bán hàng của quán", "Our own sales records"], { opt: 1, quiet: 1 })],
      rules: (c) => [c._("Dùng đúng số hàng và số mốc thời gian của tôi, bỏ hết tên đồ uống và số của mẫu. Ít hơn 6 hàng thì hiện đủ các hàng tôi có.", "Use exactly my rows and points in time, and none of the template's drinks or figures. With fewer than 6 rows, show all of mine."), c.v("source") ? c._("Ghi nguồn bằng chữ nhỏ dưới biểu đồ.", "Show the source in small text under the chart.") : c._("Không có nguồn thì ghi nhỏ “số liệu minh hoạ”.", "With no source, add a small “illustrative figures” note.")] },
    "lux-447": { noColor: 1, note: ["Công tắc chỉ đổi giao diện của trang có gắn nó.", "The switch only changes the page it is placed on."], fields: [
      f("start", ["Lúc mới mở trang", "When the page opens"], null, { half: 1, sel: [["auto", "Theo máy của khách", "Follow the visitor's device"], ["light", "Giao diện sáng", "Light"], ["dark", "Giao diện tối", "Dark"]] }),
      f("keep", ["Nhớ lựa chọn cho lần sau", "Remember the choice"], null, { half: 1, sel: [["yes", "Có", "Yes"], ["no", "Không", "No"]] }),
      f("page", ["Tên trang để xem thử", "Name for the test page"], ["Quán Nhà Mây", "Cloud House"], { opt: 1, quiet: 1, m: ["Tên trang", "Page name"] })],
      rules: (c) => [c.set.place === "site" ? c._("Bấm công tắc thì cả trang đổi sáng, tối bằng cơ chế sẵn có của trang.", "The switch changes the whole page between light and dark, using the site's own mechanism.") : c._("Đặt công tắc trên một trang mẫu đơn giản: bấm vào thì nền và chữ của cả trang đổi sáng, tối.", "Put the switch on a simple page: a click turns the page's background and text light or dark."), c._("Giữ màu bầu trời, mặt trời và mặt trăng trong công tắc.", "Keep the sky, sun and moon colours inside the switch.")] },
  };

  /* ---------- mg-styles-15: ten-second films, one visual style each ---------- */
  const MG = [
    f("topic", ["Phim nói về điều gì", "What the film is about"], ["Tiệm hoa Mây Hồng khai trương", "A flower shop called Pink Cloud opens"], {}),
    f("title", ["Chữ lớn ở cuối phim: tên hoặc câu chốt", "Big text at the end: a name or a closing line"], ["Mây Hồng", "Pink Cloud"], { m: ["Chữ lớn ở cuối phim", "Big text at the end"] }),
    f("words", ["Chữ hiện ra trước đó, mỗi dòng một câu", "Text before that, one line each"], ["Hoa tươi mỗi sáng\nMở cửa 1/3", "Fresh flowers every morning\nOpen from 1 March"], { opt: 1, quiet: 1, m: ["Chữ hiện ra trong phim", "Text in the film"], area: 2 }),
  ];
  const mgRules = (c) => [
    c.osl === "vi" ? c._("Mẫu có thể đòi chữ tiếng Trung hoặc đưa chữ tiếng Trung làm ví dụ. Bỏ yêu cầu đó: mọi chữ trên hình bằng tiếng Việt, đủ dấu.", "The template may ask for Chinese text or show Chinese samples. Ignore that: all on-screen text is in Vietnamese, with every accent mark.") : c._("Mẫu có thể đòi chữ tiếng Trung hoặc đưa chữ tiếng Trung làm ví dụ. Bỏ yêu cầu đó: mọi chữ trên hình bằng tiếng Anh.", "The template may ask for Chinese text or show Chinese samples. Ignore that: all on-screen text is in English."),
    c._("Mẫu cho phép bạn đổi chữ và tên thương hiệu. Với phim này thì không: dùng đúng nội dung của tôi. Tên, câu chữ và câu chuyện trong mẫu chỉ là ví dụ, giữ lại phong cách, nhịp và kỹ thuật.", "The template lets you change the wording and brand names. Not for this film: use my content as it is. The names, lines and story in the template are only examples; keep its style, rhythm and techniques."),
    ...(c.v("words") ? [] : [c._("Ngoài chữ lớn ở cuối phim, chỉ thêm chữ khi thật cần, và lấy từ nội dung tôi đưa.", "Apart from the big text at the end, add words only when really needed, and take them from my content.")])];
  const mgSound = () => ["có nhạc và tiếng động như mẫu yêu cầu, chỉ dùng loại miễn phí hoặc tự tạo", "with music and sound effects as the template asks, free or self-made only"];
  const mg = (more = [], o = {}) => ({ fields: [...MG, ...more], rules: mgRules, sound: mgSound, len: () => ["đúng 10 giây", "exactly 10 seconds"], ...o });
  const pics = (vi, en) => f("files", [vi, en], ["anh-1.jpg, anh-2.jpg", "photo-1.jpg, photo-2.jpg"], { file: 1, opt: 1, hint: FILE_HINT, m: ["Ảnh của tôi", "My pictures"] });
  Object.assign(P, {
    "mg15-": mg(),
    "mg15-collage": mg([pics("Ảnh của bạn để cắt dán", "Your pictures to cut out")]),
    "mg15-hanazi": mg([pics("Ảnh hoặc video của bạn làm nền", "Your photos or clips for the background")]),
    "mg15-paperclip": mg([pics("Ảnh của bạn làm sticker", "Your pictures to use as stickers"), f("facts", ["Số liệu thật, mỗi dòng một ý kèm nguồn", "Real figures, one per line with the source"], ["Hoa hồng giữ tươi 7 ngày (tiệm tự theo dõi)", "Roses stay fresh for 7 days (our own records)"], { opt: 1, m: ["Số liệu", "Figures"], area: 2 })], { rules: (c) => [...mgRules(c), c.v("facts") ? c._("Chỉ dùng số liệu tôi đưa.", "Use only the figures I give.") : c._("Tôi không có số liệu: đừng bịa số, giải thích bằng hình.", "I have no figures: do not make any up, explain with pictures.")] }),
  });

  /* ---------- athemeroy: film briefs with [square brackets] ---------- */
  const len = (vi, en) => f("dur", ["Dài bao lâu", "Length"], [vi, en], { half: 1, m: ["Độ dài", "Length"] });
  const aud = f("audience", ["Làm cho ai xem", "Who will watch it"], ["Khách quanh quận 3", "Customers in our neighbourhood"], { half: 1, m: ["Người xem", "Audience"] });
  const mats = (opt = 1) => f("files", ["Tên file hoặc thư mục bạn đưa cho trợ lý", "Files or folder you give the assistant"], ["thu-muc-anh/, logo.svg", "photos/, logo.svg"], { file: 1, opt, m: ["File tôi đưa", "Files I provide"], hint: ["Ảnh, logo, âm thanh bạn có quyền dùng. Bỏ vào thư mục bạn mở trong trợ lý.", "Pictures, logos and audio you have the right to use. Put them in the folder you open in your assistant."] });
  const topic = (vi, en) => f("topic", ["Phim nói về điều gì", "What the film is about"], [vi, en], { area: 2 });
  const brief = (fields, o = {}) => ({ fields, sq: 1, len: () => null, sound: () => null, ...o });
  Object.assign(P, {
    "acv-3d-scene": brief([topic("Một tách cà phê bốc khói trên bàn gỗ lúc sáng sớm", "A steaming cup of coffee on a wooden table at dawn"), len("15 giây", "15 seconds"), mats()]),
    "acv-director-plus-video-model": brief([topic("Một ngày của tiệm hoa, từ lúc mở cửa đến lúc giao hoa", "A day at a flower shop, from opening to the last delivery"), f("model", ["Dịch vụ tạo video bạn có tài khoản", "Video service you have an account with"], ["Veo", "Veo"], { noex: 1, half: 1, m: ["Dịch vụ tạo video", "Video service"], ask: ["tôi có tài khoản dịch vụ tạo video nào", "which video service I have an account with"] }), len("30 giây", "30 seconds"), mats(0)], { needs: ["Thêm tài khoản một dịch vụ tạo video bằng AI, có thể mất phí.", "Also an account with an AI video service, which may cost money."] }),
    "acv-education-explainer": brief([topic("Vì sao bánh mì nở", "Why bread rises"), aud, len("3 phút", "3 minutes"), f("goals", ["Xem xong, người xem hiểu được gì? Mỗi dòng một ý", "What should viewers understand afterwards? One per line"], ["Men làm gì trong bột\nVì sao phải ủ\nVì sao nướng lửa lớn", "What yeast does\nWhy dough rests\nWhy the oven is so hot"], { m: ["Mục tiêu", "Goals"], area: 3 }), f("refs", ["Tài liệu đáng tin để dựa vào", "Reliable material to rely on"], ["link bài viết hoặc sach-lam-banh.pdf", "a link or baking-book.pdf"], { noex: 1, m: ["Tài liệu", "Material"], ask: ["tài liệu nào để dựa vào", "which material to rely on"] })]),
    "acv-product-promo-from-repo": brief([f("repo", ["Thư mục mã của sản phẩm", "Your product's code folder"], ["ung-dung-dat-lich", "booking-app"], { noex: 1, m: ["Thư mục sản phẩm", "Product folder"], hint: ["Mở đúng thư mục này trong trợ lý AI.", "Open this folder in your AI assistant."] }), aud, len("20 giây", "20 seconds"), mats()], { repo: 1, needs: ["Thêm thư mục mã nguồn của sản phẩm.", "Also your product's code folder."] }),
    "acv-production-brief": brief([topic("Giới thiệu tiệm hoa trước ngày khai trương", "Introduce a flower shop before it opens"), aud, len("30 giây", "30 seconds"), f("where", ["Đăng ở đâu", "Where you will post it"], ["Facebook và màn hình trong tiệm", "Facebook and a screen in the shop"], { half: 1 }), f("must", ["Điều phải giữ đúng: tên, giá, câu chữ", "What must stay exact: names, prices, wording"], ["Tên: Mây Hồng. Khai trương 1/3.", "Name: Pink Cloud. Opens 1 March."], { half: 1, m: ["Phải giữ đúng", "Must stay exact"] }), mats()], { rules: (c) => [c._("Điền bản kế hoạch này trước bằng nội dung của tôi, gửi tôi xem, rồi mới làm video.", "Fill in this plan with my content first, show it to me, then make the video.")] }),
    "acv-restyle-existing-video": brief([f("clip", ["Tên file video gốc", "Name of the original video file"], ["video-goc.mp4", "original.mp4"], { file: 1, m: ["Video gốc", "Original video"], hint: FILE_HINT }), f("style", ["Muốn đổi sang phong cách nào", "Style you want"], ["Tranh cắt giấy, màu ấm", "Paper cut-outs in warm colours"], { m: ["Phong cách", "Style"] }), f("keep", ["Phải giữ nguyên những gì", "What must stay the same"], ["Tiếng gốc, độ dài, thứ tự các cảnh", "Original sound, length, order of scenes"])], { needs: ["Thêm file video gốc mà bạn có quyền dùng.", "Also the original video, which you have the right to use."], len: () => ["dài bằng video gốc", "as long as the original"] }),
    "acv-trigger-existing-skill": brief([f("skill", ["Tên skill làm video bạn đã cài", "Name of the video skill you have installed"], ["hyperframes", "hyperframes"], { noex: 1, half: 1, m: ["Skill đã cài", "Installed skill"], ask: ["tôi đã cài skill làm video nào", "which video skill I have installed"] }), len("20 giây", "20 seconds"), topic("Tiệm hoa Mây Hồng khai trương 1/3", "Pink Cloud, a flower shop, opens on 1 March"), mats()], { needs: ["Thêm một skill làm video đã cài sẵn.", "Also a video skill that is already installed."] }),
    "acv-zero-asset-canvas": brief([topic("Một hạt cà phê đi từ vườn tới ly", "A coffee bean's trip from farm to cup"), aud, len("45 giây", "45 seconds")]),
  });

  /* ---------- short 3D films made with Claude Opus 5.6 ---------- */
  const HEAVY = (vi, en) => [`Thêm ${vi}. Dựng và xuất phim có thể mất nhiều giờ.`, `Also ${en}. Building and rendering the film can take many hours.`];
  const TALL916 = ["Dọc 9:16", "Tall 9:16", "1080×1920", "dọc 9:16", "9:16 portrait"];
  const TALL45 = ["Dọc 4:5", "Tall 4:5", "1080×1350", "dọc 4:5", "4:5 portrait"];
  const SOUND = ["có nhạc và tiếng động như mẫu gợi ý, chỉ dùng loại miễn phí hoặc tự tạo", "with the music and sound effects the template suggests, free or self-made only"];
  const film = (fields, o = {}) => ({ fields, noColor: 1, sound: () => ["có nhạc và tiếng động như mẫu yêu cầu, chỉ dùng loại miễn phí hoặc tự tạo", "with music and sound effects as the template asks, free or self-made only"],
    rules: (c) => [c._("Câu chuyện, nhân vật và bối cảnh trong mẫu chỉ là ví dụ: thay bằng của tôi, giữ lại cách kể, ánh sáng, máy quay và các phép kiểm.", "The story, character and setting in the template are only examples: use mine, and keep the storytelling, light, camera and checks."), c._("Làm một bản nháp ngắn, độ phân giải thấp và cho tôi xem trước. Chỉ xuất bản đầy đủ khi tôi đồng ý.", "Make a short, low-resolution draft and show it to me first. Render the full film only after my OK."), ...(o.extra ? [o.extra(c)] : [])], ...o });
  const story = (vi, en) => f("topic", ["Câu chuyện của phim", "The story"], [vi, en], { area: 3, m: ["Câu chuyện", "Story"] });
  const hero = (vi, en) => f("hero", ["Nhân vật hoặc vật chính", "Main character or object"], [vi, en], { half: 1, m: ["Nhân vật chính", "Main character"] });
  Object.assign(P, {
    "snow-globe": film([story("Chú mèo nhỏ của tiệm hoa đi tìm bông hoa nở giữa mùa đông", "A flower shop's little cat looks for a flower that blooms in winter"), hero("Chú mèo cam đeo khăn xanh", "An orange cat with a blue scarf"), len("30 giây", "30 seconds")], { needs: HEAVY("Blender (miễn phí) và một card đồ hoạ mạnh, tác giả gợi ý từ RTX 3060 Ti", "Blender (free) and a strong graphics card; the author suggests an RTX 3060 Ti or better") }),
    "cab-9-chase": film([story("Chiếc xe giao hoa bay qua thành phố mưa đêm để kịp giờ", "A flower delivery car flies through a rainy night city to arrive on time"), hero("Chiếc xe giao hoa màu hồng, hơi cũ", "A slightly worn pink delivery car"), len("30 giây", "30 seconds")], { needs: HEAVY("một card đồ hoạ mạnh có ray tracing; tác giả chạy trên Windows", "a strong graphics card with ray tracing; the author ran it on Windows"), extra: (c) => c._("Mẫu là các tin nhắn tác giả gửi qua ba vòng. Gộp lại, làm ngay theo ý của vòng cuối.", "The template is what the author wrote over three rounds. Combine them and aim straight for the last round.") }),
    "floating-japanese-city": film([story("Hòn đảo nổi có ruộng bậc thang, nhà sàn và chợ phiên lúc hoàng hôn", "A floating island with rice terraces, stilt houses and a market at sunset"), f("must", ["Những thứ phải có trong cảnh, mỗi dòng một thứ", "Things that must be in the scene, one per line"], ["Ruộng bậc thang mùa lúa chín\nNgười đi chợ\nThác nước", "Ripe rice terraces\nPeople at the market\nA waterfall"], { area: 3, m: ["Phải có trong cảnh", "Must be in the scene"] }), len("20 giây", "20 seconds")], { needs: HEAVY("Blender (miễn phí) và một card đồ hoạ mạnh", "Blender (free) and a strong graphics card"), extra: (c) => c._("Mẫu có nhắc chọn model và số agent: bỏ qua, dùng model tôi đang mở.", "The template mentions which model and agents to use: ignore that and use the model I have open.") }),
    "down-the-rabbit-hole": film([story("Rơi chậm qua một tiệm sách cũ nhiều tầng, càng xuống sâu càng xưa", "A slow fall through an old bookshop with many floors, older the deeper it goes"), len("40 giây", "40 seconds")], { needs: HEAVY("Blender (miễn phí) và card đồ hoạ rất mạnh; tác giả thuê máy có tám card", "Blender (free) and very strong graphics; the author rented a machine with eight cards"), extra: (c) => c._("Trong mẫu có người tên Zach: đó là tác giả. Chỗ nào cần Zach đồng ý thì hỏi tôi.", "The template mentions Zach, its author. Where it needs Zach's yes, ask me.") }),
  });

  /* ---------- made with GPT-6 and GPT-6.3 Astra ---------- */
  const PC = "Blender (miễn phí) và một card đồ hoạ mạnh", PCE = "Blender (free) and a strong graphics card";
  const site = { fields: [f("site", ["Đường link trang web của bạn", "Your website link"], ["https://tiemnhala.vn", "https://leafhouse.com"], { m: ["Trang web", "Website"] }), f("point", ["Điều muốn người xem nhớ nhất", "The one thing viewers should remember"], ["Giao cây tới nhà trong ngày", "Plants delivered the same day"], { opt: 1, m: ["Điều cần nhớ", "Key message"] }), len("20 giây", "20 seconds")],
    needs: ["Thêm mạng Internet để trợ lý mở trang web của bạn.", "Also an Internet connection so the assistant can open your website."],
    rules: (c) => [c._("Thay your-site.com trong mẫu bằng trang web của tôi. Chỉ nói những điều có trên trang đó.", "Replace your-site.com in the template with my website. Only say what that site says."), c._("Mẫu viết cho Codex. Trợ lý khác vẫn làm theo các file hướng dẫn trong kho đó được.", "The template was written for Codex. Other assistants can follow the same files in that repository.")] };
  const machine = (vi, en) => ({ fields: [f("q", ["Bạn muốn giải thích điều gì", "What you want to explain"], [vi, en], { area: 2, m: ["Câu hỏi cần trả lời", "The question to answer"] }), f("who", ["Cho ai xem", "Who it is for"], ["Học sinh cấp hai", "Middle school students"], { half: 1, opt: 1, m: ["Người xem", "Viewers"] }), len("20 giây", "20 seconds")],
    rules: (c) => [c._("Nếu câu hỏi của tôi khác với mẫu, giữ bố cục và nhịp bốn chương, viết lại nội dung các chương rồi cho tôi duyệt.", "If my question differs from the template's, keep the layout and the four-chapter rhythm, rewrite the chapters and let me approve them.")] });
  Object.assign(P, {
    "astra-launch-studio": site, "astra-launch-paper": site,
    "astra-three-words": { fields: [f("steps", ["Ba bước, mỗi dòng một từ và một hình", "Three steps, one word and one picture per line"], ["Chọn: bàn tay cầm chậu cây\nTrồng: chậu cây lớn dần\nTặng: hộp quà bật nắp", "Pick: a hand holding a plant\nGrow: the plant gets bigger\nGive: a gift box pops open"], { area: 3, m: ["Ba bước", "Three steps"] }), f("label", ["Nhãn nhỏ ở góc", "Small label in the corner"], ["Tiệm Nhà Lá", "Leaf House"], { half: 1, opt: 1, m: ["Nhãn ở góc", "Corner label"] }), len("10 giây", "10 seconds")] },
    "astra-ghost-corridor": film([story("Một bóng áo mưa đỏ đứng cuối nhà xe, đèn tắt dần từng cái", "A figure in a red raincoat at the end of a garage as the lights go out one by one"), len("10 giây", "10 seconds")], { needs: HEAVY("một công cụ dựng 3D miễn phí như Blender; mẫu viết cho phần mềm Vork", "a free 3D tool such as Blender; the template was written for Vork"), sound: ["không có tiếng, như mẫu; thêm sau nếu cần", "silent, as in the template; add sound later if needed"], extra: (c) => c._("Nếu máy tôi không có Vork, làm bằng Blender và bỏ các bước chỉ dành cho Vork.", "If I do not have Vork, use Blender and skip the steps that only concern Vork.") }),
    "astra-unbuilt-empires": film([f("topic", ["Ba công trình của bạn, mỗi dòng một cái", "Your three monuments, one per line"], ["Cây cầu bằng rễ đa khổng lồ\nNgọn hải đăng giữa ruộng lúa\nChiếc trống đồng to bằng quả đồi", "A bridge made of giant banyan roots\nA lighthouse in the rice fields\nA bronze drum as big as a hill"], { area: 3, m: ["Ba công trình", "Three monuments"] }), len("30 giây", "30 seconds")], { needs: HEAVY(PC, PCE) }),
    "astra-edinburgh": film([f("place", ["Khu phố muốn dựng lại", "The place to rebuild"], ["Phố cổ Hội An, đoạn gần chùa Cầu", "Hoi An old town, near the Japanese Bridge"], { m: ["Nơi cần dựng", "The place"] }), f("mood", ["Thời tiết và giờ trong ngày", "Weather and time of day"], ["Sáng sớm sau mưa", "Early morning after rain"], { half: 1, m: ["Thời tiết, giờ", "Weather, time"] }), len("40 giây", "40 seconds")], { needs: HEAVY(PC, PCE), extra: (c) => c._("Dùng bản đồ mở và ảnh được phép dùng. Ghi lại mọi nguồn dữ liệu và chất liệu.", "Use open maps and pictures you may use. Write down every source of data and materials.") }),
    "astra-city-through-time": film([f("place", ["Khu phố hoặc nơi muốn kể", "The place to tell about"], ["Bến Bạch Đằng, TP. Hồ Chí Minh", "The harbour front of my town"], { m: ["Nơi cần kể", "The place"] }), f("years", ["Các mốc thời gian, mỗi dòng một mốc", "Dates, one per line"], ["1900: bến thuyền\n1970: phố chợ\n2020: công viên ven sông", "1900: boats\n1970: a market street\n2020: a riverside park"], { area: 3, m: ["Mốc thời gian", "Dates"] }), len("2 phút", "2 minutes")], { needs: ["Thêm một máy tính có card đồ hoạ khá. Dựng phim có thể mất nhiều giờ.", "Also a computer with decent graphics. Building the film can take many hours."] }),
    "astra-how-sewing-machine": machine("Phin cà phê nhỏ giọt thế nào?", "How does a drip coffee filter work?"), "astra-how-jet-engine": machine("Máy lạnh làm mát phòng bằng cách nào?", "How does an air conditioner cool a room?"), "astra-how-mechanical-watch": machine("Ổ khoá mở ra bằng cách nào?", "How does a lock open?"),
    "astra-how-engine": machine("Xe đạp điện chạy bằng cách nào?", "How does an electric bike move?"), "astra-how-gears": machine("Vì sao đổi líp xe đạp thì leo dốc nhẹ hơn?", "Why do bike gears make hills easier?"), "astra-how-differential": machine("Vì sao thang máy không rơi khi mất điện?", "Why does a lift not fall in a power cut?"),
  });
  const page = (vi, en, wvi, wen) => ({ fields: [f("scene", ["Bạn muốn cảnh gì", "What the scene should be"], [vi, en], { area: 2, m: ["Cảnh", "Scene"] }), f("words", ["Chữ đi kèm", "Text to show"], [wvi, wen], { opt: 1, m: ["Chữ hiện ra", "Text to show"] })], rules: (c) => [c._("Giữ cách chuyển động và cách người xem điều khiển của mẫu, đổi hình ảnh theo cảnh của tôi.", "Keep how the template moves and how visitors control it; change the pictures to my scene.")] });
  Object.assign(P, {
    "astra-scroll": page("Vịnh Hạ Long với cánh buồm nâu, sáng sớm", "Ha Long Bay with a brown sail at dawn", "Mùa thu trên vịnh", "Autumn on the bay"), "astra-sand": page("Hạt cà phê rơi trong phễu thuỷ tinh", "Coffee beans falling in a glass funnel", "Rang mới mỗi sáng", "Roasted every morning"),
    "astra-phase": page("Mười hai chiếc đèn lồng nhỏ đung đưa", "Twelve small lanterns swinging", "Đêm hội", "Festival night"), "astra-drift": page("Con rồng ẩn trong biển chấm vàng", "A dragon hidden in a sea of golden dots", "Bạn có thấy không?", "Can you see it?"),
  });

  /* ---------- shared fields for the rest, by source ---------- */
  const S = {
    "lucian-uxui-prompt": { note: NOT_WIRED, samples: 1, fields: [
      f("words", ["Chữ hiện trong hiệu ứng, mỗi dòng một câu", "Text in the effect, one per line"], ["Đặt bàn ngay\nXem thực đơn", "Book a table\nSee the menu"], { m: ["Chữ hiện ra", "Text to show"], area: 3 }),
      f("brand", ["Tên thương hiệu", "Brand name"], ["Bếp Nhà Mây", "Cloud Kitchen"], { half: 1, opt: 1 }),
      f("nums", ["Số liệu, nếu hiệu ứng có số", "Figures, if the effect shows any"], ["Giá 89.000 ₫, giảm 10%", "Price $9, 10% off"], { half: 1, opt: 1, m: ["Số liệu", "Figures"] })],
      rules: (c) => (c.v("nums") ? [] : [c._("Hiệu ứng có con số mà tôi chưa đưa thì để số 0 hoặc chữ tạm, đừng giữ số của mẫu.", "If the effect shows figures I did not give, use 0 or a placeholder, not the template's figures.")]) },
    "ai-css-animations": { note: ["Hoạt ảnh chạy trong trình duyệt. Muốn có file video thì nhờ trợ lý làm thêm sau.", "The animation plays in a browser. If you want a video file, ask your assistant for one afterwards."], samples: 1, fields: [
      f("brand", ["Tên thương hiệu hoặc sản phẩm", "Brand or product name"], ["Son dưỡng Mây Hồng", "Pink Cloud lip balm"], { half: 1 }),
      f("what", ["Đó là gì", "What it is"], ["Thỏi son dưỡng có màu", "A tinted lip balm"], { half: 1 }),
      f("words", ["Chữ cần hiện ra, mỗi dòng một câu", "Text to show, one per line"], ["Nhẹ như mây.\nDưỡng ẩm cả ngày.", "Light as a cloud.\nSoft all day."], { m: ["Chữ hiện ra", "Text to show"], area: 3 })],
      rules: (c) => [c._("Nếu sản phẩm của tôi khác loại với mẫu, vẽ đúng sản phẩm của tôi và giữ nhịp chuyển động.", "If my product is a different kind of thing from the template's, draw mine and keep the motion."),
        c._("Tên, câu chữ và số liệu mặc định trong mẫu đều là hư cấu: đừng dùng.", "The default names, lines and figures in the template are made up: do not use them.")] },
    "motion-prompt": { sound: (c) => (/-[jl]-cut$/.test(c.id) ? ["có tiếng, vì mẫu nói về cách nối tiếng; tự tạo hoặc dùng loại miễn phí", "with sound, because the template is about joining sound; self-made or free only"] : undefined), fields: [
      f("words", ["Thứ cần chuyển động", "What should move"], ["Con số 1.200 khách hàng, bên dưới là tên quán", "The number 1,200 customers with our name below"], { area: 3 })] },
    "ai-motion-library": { fields: [
      f("words", ["Thứ cần chuyển động", "What should move"], ["Dòng chữ “Khai trương 1/3”, bên dưới là tên quán", "The words “Open from 1 March” with our name below"], { area: 3 })] },
    "cpp-3d-styles": { fields: [
      f("scene", ["Cảnh của bạn: ai, làm gì, ở đâu", "Your scene: who, does what, where"], ["Chú mèo cam mở cửa tiệm hoa lúc trời vừa sáng", "An orange cat opens a flower shop at sunrise"], { area: 2, m: ["Cảnh", "Scene"] }),
      f("brand", ["Tên hoặc sản phẩm cần xuất hiện", "Name or product to include"], ["Tiệm Nhà Lá", "Leaf House"], { half: 1, opt: 1, m: ["Tên hoặc sản phẩm", "Name or product"] }), len("6 giây", "6 seconds")],
      needs: ["Thêm bộ biên dịch C++, Python và FFmpeg, đều miễn phí; trợ lý sẽ chỉ cách cài. Không cần card đồ hoạ.", "Also a C++ compiler, Python and FFmpeg, all free; the assistant will show you how to install them. No graphics card needed."],
      rules: (c) => [c._("Cảnh trong mẫu chỉ là ví dụ: giữ chất liệu, ánh sáng và nhịp, thay bằng cảnh của tôi.", "The scene in the template is only an example: keep the material, light and timing, and use my scene."), c._("Gửi tôi ba ảnh tĩnh trước, tôi đồng ý rồi mới xuất cả đoạn.", "Send me three stills first and render the whole shot only after my OK.")] },
    "animation-styles": { native: TALL45, fields: [
      f("scene", ["Cảnh của bạn: ai, làm gì, ở đâu", "Your scene: who, does what, where"], ["Cô chủ tiệm tưới chậu trầu bà bên cửa sổ", "A shop owner waters a plant by the window"], { area: 2, m: ["Cảnh", "Scene"] }),
      f("brand", ["Tên hoặc sản phẩm cần xuất hiện", "Name or product to include"], ["Tiệm Nhà Lá", "Leaf House"], { half: 1, opt: 1, m: ["Tên hoặc sản phẩm", "Name or product"] }), len("5 giây", "5 seconds")],
      needs: ["Thêm Node.js, miễn phí; trợ lý sẽ chỉ cách cài.", "Also Node.js, which is free; the assistant will show you how to install it."],
      rules: (c) => [c._("Ấm trà và chiếc cốc trong mẫu chỉ là ví dụ: giữ nét vẽ, màu và nhịp, thay bằng cảnh của tôi.", "The kettle and cup in the template are only an example: keep the drawing, colours and timing, and use my scene.")] },
    "explainer-video": { fields: [
      f("scene", ["Chủ đề video, nói bằng lời của bạn", "What your video is about, in your own words"], ["Vì sao cà phê pha phin nhỏ giọt chậm", "Why drip coffee takes its time"], { area: 2, m: ["Chủ đề của tôi", "My topic"] }),
      f("words", ["Các ý hoặc số liệu cần có, mỗi dòng một ý", "Points or figures to include, one per line"], ["Hạt xay vừa\nNước 92 độ\nChờ 5 phút", "Medium grind\nWater at 92 °C\nWait 5 minutes"], { area: 3, opt: 1, m: ["Ý và số liệu", "Points and figures"] }), len("24 giây", "24 seconds")],
      needs: ["Thêm Node.js, Python và FFmpeg, đều miễn phí; trợ lý sẽ chỉ cách cài.", "Also Node.js, Python and FFmpeg, all free; the assistant will show you how to install them."],
      rules: (c) => [c._("Đặt chủ đề trên vào ô “CHỦ ĐỀ CỦA BẠN” trong mẫu. Câu chuyện của phim mẫu chỉ là ví dụ: giữ phong cách và nhịp.", "Put the topic above in the template's “YOUR TOPIC” slot. The story in the sample film is only an example: keep the look and timing."), c._("Số liệu nào tôi chưa đưa thì hỏi tôi hoặc ghi rõ nguồn, đừng tự bịa.", "If a figure is missing, ask me or name its source. Do not make it up.")] },
    "bb-video": { fields: [
      f("scene", ["Chủ đề video, nói bằng lời của bạn", "What your video is about, in your own words"], ["Vì sao cà phê pha phin nhỏ giọt chậm", "Why drip coffee takes its time"], { area: 2, m: ["Chủ đề của tôi", "My topic"] }),
      f("words", ["Các ý hoặc số liệu cần có, mỗi dòng một ý", "Points or figures to include, one per line"], ["Hạt xay vừa\nNước 92 độ\nChờ 5 phút", "Medium grind\nWater at 92 °C\nWait 5 minutes"], { area: 3, opt: 1, m: ["Ý và số liệu", "Points and figures"] }), len("30 giây", "30 seconds")],
      needs: ["Thêm Node.js, Python và FFmpeg, đều miễn phí; trợ lý sẽ chỉ cách cài.", "Also Node.js, Python and FFmpeg, all free; the assistant will show you how to install them."],
      rules: (c) => [c._("Đặt chủ đề trên vào ô “CHỦ ĐỀ CỦA BẠN” trong mẫu. Câu chuyện của phim mẫu chỉ là ví dụ: giữ phong cách và nhịp.", "Put the topic above in the template's “YOUR TOPIC” slot. The story in the sample film is only an example: keep the look and timing."), c._("Số liệu nào tôi chưa đưa thì hỏi tôi hoặc ghi rõ nguồn, đừng tự bịa.", "If a figure is missing, ask me or name its source. Do not make it up.")] },
    "reel-skills": { native: TALL916, fields: [
      f("scene", ["Chủ đề video, nói bằng lời của bạn", "What your video is about, in your own words"], ["Vì sao cà phê pha phin nhỏ giọt chậm", "Why drip coffee takes its time"], { area: 2, m: ["Chủ đề của tôi", "My topic"] }),
      f("words", ["Các ý hoặc số liệu cần có, mỗi dòng một ý", "Points or figures to include, one per line"], ["Hạt xay vừa\nNước 92 độ\nChờ 5 phút", "Medium grind\nWater at 92 °C\nWait 5 minutes"], { area: 3, opt: 1, m: ["Ý và số liệu", "Points and figures"] }), len("24 giây", "24 seconds")],
      needs: ["Thêm Node.js và FFmpeg, đều miễn phí; trợ lý sẽ chỉ cách cài.", "Also Node.js and FFmpeg, all free; the assistant will show you how to install them."],
      rules: (c) => [c._("Đặt chủ đề trên vào ô “CHỦ ĐỀ CỦA BẠN” trong mẫu. Chuyện tên lửa trong phim mẫu chỉ là ví dụ: giữ phong cách và nhịp.", "Put the topic above in the template's “YOUR TOPIC” slot. The rocket story in the sample film is only an example: keep the look and timing."), c._("Số liệu nào tôi chưa đưa thì hỏi tôi hoặc ghi rõ nguồn, đừng tự bịa.", "If a figure is missing, ask me or name its source. Do not make it up.")] },
    "astra-animation-styles": { native: TALL45, fields: [
      f("scene", ["Ý tưởng của bạn: ai, làm gì, ở đâu", "Your idea: who, does what, where"], ["Chú mèo cam đạp xe giao hoa qua cầu", "An orange cat delivers flowers by bike over a bridge"], { area: 2, m: ["Ý tưởng của tôi", "My idea"] }), len("6 giây, lặp lại", "6 seconds, looping")],
      rules: (c) => [c._("Đặt ý tưởng trên vào ô “Ý TƯỞNG CỦA TÔI” trong mẫu, thay cho phi hành gia.", "Put the idea above in the template's “MY IDEA” slot, instead of the astronaut.")] },
    "claymation": { fields: [
      f("scene", ["Cảnh đất nặn của bạn", "Your clay scene"], ["Bát phở bốc khói, đôi đũa gắp bánh phở lên", "A steaming bowl of pho, chopsticks lifting the noodles"], { area: 2, m: ["Cảnh", "Scene"] }),
      f("brand", ["Chữ hoặc tên nặn bằng đất", "Words or a name made of clay"], ["Phở Nhà Mây", "Cloud Kitchen"], { half: 1, opt: 1, m: ["Chữ đất nặn", "Clay words"] }), len("4 giây, lặp lại", "4 seconds, looping")],
      rules: (c) => [c._("Cảnh trong mẫu chỉ là ví dụ: giữ chất đất nặn, ánh sáng và nhịp, thay bằng cảnh của tôi.", "The scene in the template is only an example: keep the clay, light and timing, and use my scene.")] },
    "launch-video-skills": { fields: [
      f("brand", ["Tên sản phẩm hoặc thương hiệu", "Product or brand name"], ["Tiệm Nhà Lá", "Leaf House"], { half: 1, m: ["Tên", "Name"] }), len("2 giây", "2 seconds"),
      f("words", ["Chữ và số cần hiện ra, mỗi dòng một ý", "Words and numbers to show, one per line"], ["Cây xanh giao trong ngày\nHơn 1.200 khách đã mua\ntiemnhala.vn", "Plants delivered the same day\nOver 1,200 customers\nleafhouse.com"], { area: 3, m: ["Chữ hiện ra", "Text to show"] })],
      needs: ["Thêm Node.js, miễn phí; trợ lý sẽ chỉ cách cài.", "Also Node.js, which is free; the assistant will show you how to install it."],
      rules: (c) => [c._("Chỗ nào mẫu cần chữ hoặc số mà tôi chưa đưa thì hỏi tôi, đừng tự bịa.", "If the template needs words or numbers I did not give, ask me. Do not make them up.")] },
    "dinggao-ui": { samples: 1, fields: [
      f("words", ["Chữ hiện trong hiệu ứng, mỗi dòng một câu", "Text in the effect, one per line"], ["Trang chủ\nThực đơn\nĐặt bàn", "Home\nMenu\nBook"], { area: 3, opt: 1, m: ["Chữ hiện ra", "Text to show"] }),
      f("brand", ["Tên thương hiệu", "Brand name"], ["Bếp Nhà Mây", "Cloud Kitchen"], { half: 1, opt: 1 })],
      note: NOT_WIRED, rules: (c) => [c._("Không tìm được mã nguồn theo đường link trong mẫu thì nói cho tôi biết, rồi dựng theo mô tả.", "If you cannot open the source link in the template, tell me, then build it from the description.")] },
    "instalanding": { samples: 1, fields: [
      f("words", ["Chữ hiện ra, mỗi dòng một câu", "Text to show, one per line"], ["XIN CHÀO\nMÙA HÈ", "HELLO\nSUMMER"], { area: 2, opt: 1, m: ["Chữ hiện ra", "Text to show"] }),
      f("scene", ["Muốn đổi hình ảnh gì", "What to change in the picture"], ["Đổi lá vàng thành hoa giấy hồng", "Pink petals instead of autumn leaves"], { area: 2, opt: 1, m: ["Đổi hình ảnh", "Change the picture"] })],
      rules: (c) => [c._("Giữ cách chuyển động và cách người xem điều khiển của mẫu, chỉ đổi những gì tôi ghi ở trên.", "Keep how the template moves and how visitors control it; change only what I wrote above.")] },
    "saas-motion-kit": { sound: ["có nhạc 120 nhịp mỗi phút để cảnh chuyển đúng nhịp, chỉ dùng loại miễn phí hoặc tự tạo", "with music at 120 beats per minute so the cuts land on the beat, free or self-made only"], fields: [
      f("brand", ["Tên sản phẩm", "Product name"], ["Nhịp", "Beat"], { half: 1, m: ["Sản phẩm", "Product"] }), len("45 giây", "45 seconds"),
      f("what", ["Sản phẩm làm gì, cho ai", "What it does and for whom"], ["App ghi chú bằng giọng nói cho người bán hàng online", "A voice notes app for online sellers"], { area: 2, m: ["Sản phẩm làm gì, cho ai", "What it does and for whom"] }),
      f("pain", ["Vấn đề khách đang gặp", "The problem customers have"], ["Khách nhắn đơn liên tục, ghi tay nên sót đơn", "Orders arrive all day and notes on paper get lost"], { area: 2, m: ["Vấn đề của khách", "The customer's problem"] }),
      f("feature", ["Một tính năng muốn khoe", "The one feature to show"], ["Nói xong là có đơn hàng gọn gàng, kèm tên và số lượng", "Speak once and get a tidy order with name and quantity"], { area: 2, m: ["Tính năng cần khoe", "The feature to show"] }),
      f("sample", ["Vài ví dụ để hiện trong video, mỗi dòng một cái", "A few examples to show in the video, one per line"], ["Chị Lan, 2 áo thun\nAnh Nam, 1 nón", "Lan, 2 T-shirts\nNam, 1 hat"], { area: 2, opt: 1, m: ["Ví dụ để hiện", "Examples to show"] }),
      f("cta", ["Câu kết và đường link", "Closing line and link"], ["Dùng thử miễn phí tại nhip.vn", "Try it free at beat.app"], { opt: 1, m: ["Câu kết", "Closing line"] })],
      needs: ["Thêm Node.js và FFmpeg, miễn phí; trợ lý sẽ chỉ cách cài.", "Also Node.js and FFmpeg, both free; the assistant will show you how to install them."],
      note: ["Có logo, mã màu hoặc ảnh chụp màn hình app thì gửi kèm cho trợ lý, video sẽ giống sản phẩm thật hơn.", "Attach your logo, colours or app screenshots if you have them; the video will look more like the real product."],
      rules: (c) => [c._("Acme Pulse và mọi con số trong mẫu đều hư cấu: thay hết bằng sản phẩm của tôi.", "Acme Pulse and every number in the template are made up: replace them all with my product."), c._("Chỗ nào thiếu thông tin thì hỏi tôi, đừng tự bịa khách hàng, kết quả hay tính năng.", "If something is missing, ask me. Do not make up customers, results or features."),
        !c.v("sample") && c._("Cần ví dụ để minh hoạ thì dùng tên và nội dung chung chung, rồi liệt kê cho tôi biết.", "If you need examples to show, use plain generic names and content, then list them for me."),
        c._("Cảnh nào trong mẫu cần một tính năng tôi không nêu, như chuyển việc cho người duyệt, thì bỏ và dành thời gian đó cho tính năng của tôi.", "If a scene in the template needs a feature I did not mention, such as handing work to a person, leave it out and give that time to my feature."),
        c._("Các mốc theo nhạc trong mẫu tính ra giây: một nhịp là 0,5 giây, một ô nhịp là 2 giây, nhạc bung ở giây thứ 8. Đoạn 0:32–0:36 để chuyển sang câu kết. Video dài khác 45 giây thì co giãn các mốc theo tỉ lệ.", "Musical cues in the template, in seconds: one beat is 0.5 seconds, one bar is 2 seconds, the drop is at second 8. Use 0:32–0:36 to move to the closing line. If the video is not 45 seconds long, scale the cues."),
        c._("Gửi bốn dòng câu chuyện và bốn khung hình tĩnh cùng một lần. Tôi đồng ý rồi mới dựng chuyển động.", "Send me the four story lines and the four stills together. Animate only after my OK.")] },
    "blender-film-making": { sound: null, native: ["Rộng 2,39:1", "Wide 2.39:1", "1920×804", "siêu rộng 2,39:1", "wide 2.39:1"], fields: [
      f("scene", ["Câu chuyện nhỏ của bạn: ai, muốn gì, kết thế nào", "Your tiny story: who, wants what, how it ends"], ["Chú trâu con lạc trong sương, nghe tiếng sáo diều rồi tìm được đường về", "A lost calf hears a kite's whistle in the fog and finds its way home"], { area: 3, m: ["Câu chuyện", "Story"] }), len("10 giây", "10 seconds")],
      needs: ["Thêm Blender và FFmpeg, đều miễn phí; trợ lý sẽ chỉ cách cài. Máy có card đồ hoạ tốt sẽ nhanh hơn nhiều.", "Also Blender and FFmpeg, both free; the assistant will show you how to install them. A good graphics card makes it much faster."],
      rules: (c) => [c._("Câu chuyện trong mẫu chỉ là ví dụ: giữ cách kể, ánh sáng và nhịp, thay bằng câu chuyện của tôi.", "The story in the template is only an example: keep the way it is told, the light and the timing, and use my story."), c._("Gửi tôi mỗi cảnh một ảnh tĩnh, tôi đồng ý rồi mới xuất cả phim.", "Send me one still per shot and render the whole film only after my OK.")] },
    "opus-motion-library": { fields: [
      f("words", ["Chữ, tên và con số cần hiện ra, mỗi dòng một ý", "Words, names and numbers to show, one per line"], ["Quán Phở Nhà Mây\nKhai trương 20/10\nGiảm 20% tuần đầu", "Cloud Kitchen\nOpening October 20\n20% off the first week"], { area: 3, m: ["Chữ và số hiện ra", "Text and numbers to show"] }),
      f("brand", ["Tên hoặc thương hiệu", "Name or brand"], ["Phở Nhà Mây", "Cloud Kitchen"], { half: 1, opt: 1 }), len("6 giây", "6 seconds")],
      needs: ["Thêm Node.js, miễn phí; trợ lý sẽ chỉ cách cài.", "Also Node.js, which is free; the assistant will show you how to install it."],
      rules: (c) => [c._("Chỗ nào mẫu cần chữ hoặc số mà tôi chưa đưa thì hỏi tôi, đừng tự bịa.", "If the template needs words or numbers I did not give, ask me. Do not make them up.")] },
    "code-animation-skill": { fields: [
      f("scene", ["Nhân vật và câu chuyện ngắn của bạn", "Your subject and short story"], ["Con trâu lội qua đồng lúa, đàn cò bay lên", "A water buffalo wades through rice fields and egrets take off"], { area: 2, m: ["Cảnh", "Scene"] }), len("5 giây", "5 seconds")],
      needs: ["Thêm Node.js, miễn phí; trợ lý sẽ chỉ cách cài.", "Also Node.js, which is free; the assistant will show you how to install it."],
      rules: (c) => [c._("Nhân vật trong mẫu chỉ là ví dụ: giữ chất liệu, màu và ánh sáng, thay bằng cảnh của tôi.", "The subject in the template is only an example: keep the material, colours and light, and use my scene.")] },
    "kokonutui": { samples: 1, fields: [
      f("words", ["Chữ hiện ra, mỗi dòng một câu", "Text to show, one per line"], ["Đặt bàn\nĐã nhận, hẹn gặp bạn!", "Book a table\nGot it, see you soon!"], { area: 3, opt: 1, m: ["Chữ hiện ra", "Text to show"] }),
      f("brand", ["Tên thương hiệu", "Brand name"], ["Bếp Nhà Mây", "Cloud Kitchen"], { half: 1, opt: 1 })],
      note: NOT_WIRED, rules: (c) => [c._("Không mở được mã nguồn theo đường link trong mẫu thì nói cho tôi biết, rồi dựng theo mô tả.", "If you cannot open the source link in the template, tell me, then build it from the description.")] },
    "html-ppt-skill": { samples: 1, fields: [
      f("words", ["Tiêu đề hoặc chữ trên slide", "Title or words on the slide"], ["Kết quả năm 2026\nCảm ơn cả đội", "Results for 2026\nThank you, team"], { area: 2, opt: 1, m: ["Chữ trên slide", "Text on the slide"] })],
      rules: (c) => [c._("Hiệu ứng nằm phía sau, chữ của tôi luôn đọc rõ.", "Keep the effect behind my text, and the text easy to read.")] },
    "lumreels": { sound: SOUND, fields: [
      f("topic", ["Video nói về gì", "What the video is about"], ["3 mẹo để dành tiền cho người mới đi làm: chuyển 10% ngay ngày lương, ghi chi tiêu mỗi tối, chờ 24 giờ trước khi mua", "3 saving tips for a first job: move 10% on payday, note what you spend each evening, wait 24 hours before buying"], { area: 3, m: ["Video nói về", "What the video is about"] }),
      f("brand", ["Tên kênh hoặc thương hiệu", "Channel or brand"], ["Tiệm Nhà Lá", "Leaf House"], { half: 1, opt: 1, m: ["Kênh hoặc thương hiệu", "Channel or brand"] }),
      f("cta", ["Câu kết", "Closing line"], ["Lưu lại để dùng", "Save this for later"], { half: 1, opt: 1, m: ["Câu kết", "Closing line"] }), len("8 giây", "8 seconds")],
      rules: (c) => [c._("Bảng “Ô nội dung” trong mẫu cho biết cần những chữ, số và hình nào. Tự viết từ nội dung của tôi cho vừa giới hạn, rồi cho tôi duyệt trước khi dựng.", "The “Content slots” table in the template lists the words, numbers and pictures it needs. Write them from my content within the limits, and let me approve them before you build."),
        c._("Chỗ nào mẫu nhắc tới AUTHORING hay phần mềm LumReels thì bỏ qua. Dựng bằng công cụ miễn phí xuất được video từ code.", "Ignore what the template says about AUTHORING or the LumReels app. Build it with any free tool that makes video from code.")] },
    "film-director": { sq: 1, fields: [
      f("about", ["Phim của bạn nói về gì", "What your film is about"], ["Chú robot nhỏ canh ngọn hải đăng trong đêm bão", "A small robot keeps a lighthouse on through a storm"], { m: ["Phim nói về", "What the film is about"], area: 2 }),
      f("have", ["Bạn đang có gì trong thư mục", "What you already have in the folder"], ["kịch bản và 12 hình phân cảnh", "a script and 12 storyboard pictures"], { noex: 1, opt: 1, m: ["Những gì tôi đang có", "What I already have"], hint: ["Ví dụ kịch bản, file giọng đọc, các hình phân cảnh.", "Such as a script, a recording or storyboard pictures."] })] },
    "youtube-ai-motion-graphics": { fields: [
      f("about", ["Video của bạn nói về gì", "What your video is about"], ["Cách ủ cà phê tại nhà", "How to brew coffee at home"], { m: ["Video nói về", "What the video is about"] }),
      f("have", ["Bạn đang có gì trong thư mục", "What you already have in the folder"], ["voice.mp3 và 6 bảng HTML", "voice.mp3 and 6 HTML boards"], { noex: 1, opt: 1, m: ["Những gì tôi đang có", "What I already have"], hint: ["Ví dụ file giọng đọc, bản chép lời, các bảng đã làm.", "Such as a recording, a transcript or the boards made so far."] })] },
  };

  const base = (id) => (R[id] ? id : R[id.replace(/-(remotion|fframes)$/, "")] ? id.replace(/-(remotion|fframes)$/, "") : R[id + "-remotion"] ? id + "-remotion" : id);
  /** The form of an item: a recipe (catalog.json / entries) or a prompt (prompt-library). key: where the draft is kept. */
  // HyperFrames templates: one form, with an example that fits the kind of template.
  const HF = {
    chart: ["Doanh thu 6 tháng đầu năm\nTháng 1: 120 triệu\nTháng 2: 150 triệu\nTháng 3: 210 triệu", "Revenue, first half\nJanuary: 120\nFebruary: 150\nMarch: 210"],
    map: ["Số cửa hàng theo tỉnh thành\nHà Nội: 12\nĐà Nẵng: 5\nTP. Hồ Chí Minh: 18", "Shops by country\nVietnam: 35\nThailand: 12\nJapan: 8"],
    name: ["Nguyễn Minh Anh\nBác sĩ dinh dưỡng", "Maya Chen\nNutritionist"], title: ["Làm ít lại. Sống nhiều hơn.", "Do less. Live more."],
    logo: ["Tiệm Nhà Lá\nCây xanh cho căn hộ nhỏ\ntiemnhala.vn", "Leaf House\nPlants for small homes\nleafhouse.com"],
    product: ["App ghi chú Nhịp\nNói xong là có chữ\n1.200 người dùng mỗi ngày", "Beat, a notes app\nSpeak and it types\n1,200 daily users"],
    flow: ["1. Khách đặt hàng\n2. Xác nhận trong 5 phút\n3. Giao trong ngày", "1. The customer orders\n2. We confirm in 5 minutes\n3. Same-day delivery"],
    chat: ["Hỏi: Quán cà phê yên tĩnh ở quận 3?\nĐáp: Tiệm Nhà Lá, mở tới 22 giờ, có góc làm việc", "Question: A quiet café nearby?\nAnswer: Leaf House, open until 10 pm, with desks"],
    code: ["function tong(a, b) { return a + b }", "function sum(a, b) { return a + b }"], other: ["Tín hiệu ổn định", "Signal is stable"],
  };
  const hf = (it) => { const g = Object.keys(HF).find((k) => it.tags?.includes(k)) || "title", code = g === "code", r = it.preview ? it.preview.width / it.preview.height : 0; return { noFirst: 1, ...(r > 0.75 && r < 0.9 ? { native: TALL45 } : {}),
    fields: [f("content", code ? ["Đoạn mã muốn hiện", "The code to show"] : ["Chữ và số muốn hiện", "Words and numbers to show"], HF[g], { area: 4, m: code ? ["Đoạn mã", "The code"] : ["Chữ và số", "Words and numbers"], hint: ["Mỗi dòng một ý.", "One item per line."] }), len(...(it.preview ? [`${String(Math.round(it.preview.duration_s)).replace(".", ",")} giây`, `${Math.round(it.preview.duration_s)} seconds`] : ["6 giây", "6 seconds"]))],
    rules: (c) => [c._("Mẫu có sẵn trong kho HyperFrames: cài về rồi thay nội dung, đừng dựng lại từ đầu.", "The template already exists in the HyperFrames catalog: install it and replace the content, do not rebuild it."), it.id === "hf-bar-chart-race" && c._("Mẫu gắn sẵn ký hiệu $ và chữ M vào mọi con số: đổi theo đơn vị của tôi, hoặc bỏ đi.", "The template puts a $ and an M on every figure: change them to my unit, or remove them."), g === "map" && c._("Nếu nội dung của tôi thuộc nước khác với bản đồ mẫu, thay bằng bản đồ của nước đó và ghi nguồn dữ liệu bản đồ.", "If my content is about another country than the sample map, use a map of that country and name the map data source.")].filter(Boolean),
    ...(g === "name" ? { note: ["Bảng tên thường đặt chồng lên cảnh quay. Có sẵn video thì đưa vào thư mục và nói với trợ lý.", "Name tags usually sit on top of footage. If you have a video, put it in the folder and tell the assistant."] } : {}) }; };
  // Opus Motion Library: an example that fits each template, so a birthday cake is not offered a shop opening. [ids, vi, en, brand]
  const OMB = {"1": ["Phở Nhà Mây", "Cloud Kitchen"], "2": ["Tiệm Nhà Lá", "Leaf House"], "3": ["Tiệm Trà Mây", "Cloud Tea"], "4": ["Nha khoa Nụ Cười", "Smile Dental"]};
  const OM = [
    ["bar-race", "Số khách theo năm\n2024: Phở 900, Bún bò 700, Cơm tấm 500\n2025: Phở 1.100, Bún bò 1.300, Cơm tấm 900\n2026: Phở 1.200, Bún bò 1.500, Cơm tấm 1.800", "Guests per year\n2024: Pho 900, Noodle soup 700, Rice 500\n2025: Pho 1,100, Noodle soup 1,300, Rice 900\n2026: Pho 1,200, Noodle soup 1,500, Rice 1,800", "1"],
    ["bubble-scatter-grow", "Giá và lượt mua của 3 món\nTrà đào: 35 nghìn, 420 ly\nCà phê sữa: 29 nghìn, 610 ly\nNước ép: 45 nghìn, 180 ly", "Price and sales of 3 drinks\nPeach tea: $4, 420 cups\nMilk coffee: $3, 610 cups\nJuice: $5, 180 cups", "1"],
    ["donut-breakdown treemap-split stacked-area-flow funnel-conversion poll-results-bars", "Khách biết tới quán từ đâu\nFacebook: 45\nBạn bè giới thiệu: 30\nĐi ngang qua: 25", "How guests found us\nFacebook: 45\nFriends: 30\nWalking past: 25", "1"],
    ["budget-envelope-split sankey-flow waterfall-bridge", "Lương tháng 12: 15 triệu\nTiền nhà: 4 triệu\nĂn uống: 5 triệu\nĐi lại: 1 triệu\nĐể dành: 5 triệu", "December pay: $3,000\nRent: $900\nFood: $700\nTravel: $200\nSavings: $1,200"],
    ["clock-time-teach", "Tập xem giờ\n7 giờ: ăn sáng\n11 giờ 30: ăn trưa\n21 giờ: đi ngủ", "Learn to tell the time\n7:00: breakfast\n11:30: lunch\n21:00: bedtime"],
    ["dna-helix-unzip", "ADN tách đôi thế nào\nA luôn đi với T\nG luôn đi với C", "How DNA unzips\nA always pairs with T\nG always pairs with C"],
    ["floorplan-draw", "Căn hộ 62 m²\nPhòng khách: 5 × 4 m\nPhòng ngủ: 4 × 3,5 m\nBếp: 3 × 3 m", "A 62 m² flat\nLiving room: 5 × 4 m\nBedroom: 4 × 3.5 m\nKitchen: 3 × 3 m"],
    ["gantt-timeline roadmap-swimlanes", "Kế hoạch mở tiệm\nSửa mặt bằng: 1/3 đến 20/3\nTuyển người: 10/3 đến 31/3\nBán thử: 1/4 đến 7/4", "Plan for the new shop\nRefit: March 1 to 20\nHiring: March 10 to 31\nTrial week: April 1 to 7"],
    ["gauge-kpi-dial savings-goal-jar progress-rings-stats big-stat-slide", "Quỹ mua xe đạp cho lớp\nĐã có: 6,5 triệu\nMục tiêu: 10 triệu", "Class bike fund\nSaved so far: $650\nGoal: $1,000"],
    ["heart-rate-monitor", "Nhịp tim khi chạy bộ\nBắt đầu: 72\nCao nhất: 158\nKết thúc: 95", "Heart rate on a run\nStart: 72\nPeak: 158\nEnd: 95"],
    ["heatmap-calendar star-chart-reward", "Số ngày bé tự đọc sách trong tuần\nThứ hai, thứ ba, thứ năm, chủ nhật\nĐủ 4 ngôi sao: đi công viên", "Reading days this week\nMonday, Tuesday, Thursday, Sunday\n4 stars: a trip to the park"],
    ["math-equation-solve", "2x + 6 = 14\n2x = 8 (bớt 6 ở hai vế)\nx = 4 (chia hai vế cho 2)", "2x + 6 = 14\n2x = 8 (take 6 from both sides)\nx = 4 (divide both sides by 2)"],
    ["pythagoras-rearrange", "Định lý Pythagoras\nHai cạnh góc vuông: 3 và 4\nCạnh huyền: 5", "Pythagoras' theorem\nShort sides: 3 and 4\nLong side: 5"],
    ["network-graph org-chart-tree team-grid-photos", "Đội của chúng tôi\nNguyễn Minh Anh: chủ tiệm\nTrần Quốc Bảo: bếp trưởng\nLê Thu Hà: chăm sóc khách", "Meet the team\nMaya Chen: owner\nBen Carter: head chef\nLucy Tran: customer care", "1"],
    ["pros-cons-columns spec-compare-table radar-compare", "Thuê hay mua máy pha cà phê?\nThuê: vốn ít, được bảo trì, trả tiền hằng tháng\nMua: vốn lớn, tự sửa, dùng lâu rẻ hơn", "Rent or buy a coffee machine?\nRent: low cost, serviced, monthly fee\nBuy: high cost, own repairs, cheaper over time"],
    ["venn-diagram-overlap", "Việc nên làm\nĐiều bạn thích\nĐiều bạn giỏi\nPhần chung: nghề hợp với bạn", "Work worth doing\nWhat you love\nWhat you are good at\nOverlap: the job that suits you"],
    ["step-process-numbered agenda-list-slide", "Đặt hàng trong 3 bước\n1. Chọn món\n2. Xác nhận trong 5 phút\n3. Giao trong 30 phút", "Order in 3 steps\n1. Pick a dish\n2. We confirm in 5 minutes\n3. Delivered in 30 minutes", "1"],
    ["weather-forecast-strip", "Thời tiết Đà Lạt\nThứ sáu: nắng, 15 đến 24 độ\nThứ bảy: mưa nhẹ, 14 đến 21 độ\nChủ nhật: có mây, 14 đến 22 độ", "Weekend weather\nFriday: sunny, 15 to 24°\nSaturday: light rain, 14 to 21°\nSunday: cloudy, 14 to 22°"],
    ["certificate-seal", "Giấy khen\nTrao cho: Trần Gia Hân\nHoàn thành khoá vẽ mùa hè\nNgày 20/8/2026", "Certificate of completion\nAwarded to: Lucy Tran\nSummer drawing course\nAugust 20, 2026"],
    ["passport-stamps itinerary-route-stops flight-arcs pin-drop-cluster", "Chuyến đi miền Trung\nNgày 1: Huế\nNgày 2: Đà Nẵng\nNgày 3: Hội An", "A trip through central Vietnam\nDay 1: Hue\nDay 2: Da Nang\nDay 3: Hoi An"],
    ["elevation-profile", "Đường chạy Bà Nà\nDài 12 km\nĐiểm cao nhất: 1.480 m", "Hill trail\n12 km long\nHighest point: 1,480 m"],
    ["choropleth-fill", "Số cửa hàng theo tỉnh thành\nHà Nội: 12\nĐà Nẵng: 5\nTP. Hồ Chí Minh: 18", "Shops by region\nNorth: 12\nCentre: 5\nSouth: 18", "1"],
    ["receipt-print order-confirmation checkout-steps", "2 phở bò: 110.000 ₫\n1 trà đá: 5.000 ₫\nTổng: 115.000 ₫\nCảm ơn, hẹn gặp lại!", "2 beef pho: $18\n1 iced tea: $2\nTotal: $20\nThank you, see you again!", "1"],
    ["city-rooftops-rain-window forest-parallax-mist lava-lamp-blobs ocean-waves-layers starfield-warp hero-gradient-orbs", "Một buổi tối thật chậm\nNhạc nhẹ để đọc sách", "A slow evening\nSoft music for reading"],
    ["level-up-burst", "Lên cấp!\nCấp 12\n+250 điểm", "Level up!\nLevel 12\n+250 points"],
    ["medal-podium race-leaderboard-live", "Giải chạy phường 5 km\n1. Quốc Bảo: 19 phút 42\n2. Thu Hà: 20 phút 15\n3. Minh Anh: 21 phút 03", "Town 5K\n1. Ben: 19:42\n2. Lucy: 20:15\n3. Maya: 21:03"],
    ["match-scoreboard countdown-to-kickoff bracket-advance", "Chung kết giải bóng đá khối 11\nLớp 11A2 gặp 11A5\nTỉ số: 3 : 2", "School football final\nYear 11A against 11B\nScore: 3 : 2"],
    ["team-lineup-pitch", "Đội hình lớp 11A2, sơ đồ 2-3-1\nThủ môn: Bảo, số 1\nTiền đạo: Khánh, số 9", "Class 11A line-up, 2-3-1\nGoalkeeper: Ben, 1\nStriker: Kai, 9"],
    ["stopwatch-split-times", "Bơi 100 m\nVòng 1: 38 giây\nVòng 2: 41 giây", "100 m swim\nLap 1: 38 seconds\nLap 2: 41 seconds"],
    ["stream-starting-soon end-screen-cards subscribe-like-bell channel-intro-sting", "Kênh Bếp Của Mây\nMỗi thứ bảy một món mới\nBấm theo dõi để không bỏ lỡ", "Cloud Kitchen channel\nA new dish every Saturday\nFollow so you do not miss one"],
    ["mascot-thinking mascot-thumbs-up mascot-wave-hello", "Chào bạn!\nMình là Bông", "Hello!\nI'm Pip"],
    ["equalizer-bars-loop now-playing-card vinyl-spin-label mixer-faders", "Mưa trên mái hiên\nThu Hà\nRa mắt 20/10", "Rain on the porch\nLucy Tran\nOut October 20"],
    ["podcast-audiogram", "Chuyện Làm Nghề, tập 12\nKhách mời: Trần Quốc Bảo\n“Tôi học nghề từ những lần làm hỏng.”", "Shop Talk, episode 12\nGuest: Ben Carter\n“I learned the most from the ones I ruined.”"],
    ["add-to-cart-fly colorway-swap size-color-picker product-grid-filter", "Áo thun cotton\n189.000 ₫\nMàu: trắng, đen, xanh rêu\nCỡ: S, M, L", "Cotton T-shirt\n$19\nColours: white, black, moss\nSizes: S, M, L", "2"],
    ["coffee-pour-cup menu-board-items", "Trà sữa trân châu: 35.000 ₫\nTrà đào cam sả: 39.000 ₫\nCà phê sữa đá: 29.000 ₫", "Bubble milk tea: $5\nPeach tea: $5\nIced milk coffee: $4", "3"],
    ["delivery-tracker", "Đơn số 1024\nĐã nhận đơn: 10:05\nĐang giao: 10:20\nĐã tới: 10:35", "Order 1024\nReceived: 10:05\nOn its way: 10:20\nDelivered: 10:35", "1"],
    ["feature-callout-orbit unbox-lid-lift logo-reveal-liquid", "Bình giữ nhiệt Lá\nGiữ nóng 12 giờ\nNặng 280 g\nRửa được bằng máy", "Leaf flask\nHot for 12 hours\nWeighs 280 g\nDishwasher safe", "2"],
    ["anniversary-years-badge", "5 năm\nTừ 2021 đến 2026\nCảm ơn khách quen của tiệm", "5 years\n2021 to 2026\nThank you to our regulars", "1"],
    ["alphabet-letter-trace", "Chữ B\nB trong từ “bò”", "The letter B\nB is for bear"],
    ["counting-objects", "Đếm cùng bé\n5 quả táo", "Count with me\n5 apples"],
    ["birthday-cake-candles", "Chúc mừng sinh nhật Bảo An\nTròn 6 tuổi\nChúc con luôn vui và khoẻ", "Happy birthday, Lucy\nSix today\nHave a wonderful year"],
    ["cinematic-title-card rolling-credits chapter-countdown", "Con Đường Về Làng\nMột phim ngắn của Lê Thu Hà\nQuay phim: Trần Quốc Bảo", "The Road Home\nA short film by Lucy Tran\nCamera: Ben Carter"],
    ["countdown-new-year", "Chào năm mới 2027\nChúc cả nhà bình an", "Happy New Year 2027\nPeace and good health to all"],
    ["event-ticket-reveal", "Đêm nhạc Mưa Đầu Mùa\n19 giờ 30, thứ bảy 24/10\nNhà văn hoá Thanh Niên\nGhế B12", "First Rain, live\n7:30 pm, Saturday October 24\nTown Hall\nSeat B12"],
    ["fill-in-the-blank quiz-question-reveal", "Thủ đô của Việt Nam là ___\nA. Hà Nội (đúng)\nB. Huế\nC. Đà Nẵng", "The capital of Vietnam is ___\nA. Hanoi (right)\nB. Hue\nC. Da Nang"],
    ["flashcard-flip-deck word-translation-pair", "apple: quả táo\nbook: quyển sách\nrain: mưa", "xin chào: hello\ncảm ơn: thank you\nmưa: rain"],
    ["follower-milestone", "10.000 người theo dõi\nCảm ơn cả nhà!", "10,000 followers\nThank you all!"],
    ["graduation-cap-toss", "Chúc mừng tốt nghiệp\nLê Thu Hà\nKhoá 2022–2026", "Congratulations, graduate\nLucy Tran\nClass of 2026"],
    ["holiday-greeting-card", "Chúc mừng năm mới\nAn khang, thịnh vượng\nGia đình Minh Anh", "Season's greetings\nWarm wishes to you all\nThe Chen family"],
    ["key-takeaway-highlight", "Ngủ đủ 7 tiếng giúp nhớ lâu hơn học thêm một giờ\nÝ chính: ngủ đủ trước ngày thi", "Seven hours of sleep helps memory more than an extra hour of study\nTakeaway: sleep well before the exam"],
    ["myth-vs-fact", "Lầm tưởng: để điện thoại sạc qua đêm sẽ nổ pin\nSự thật: máy tự ngắt khi pin đầy", "Myth: charging overnight blows up the battery\nFact: the phone stops when it is full"],
    ["per-letter-wave stacked-repeat-echo text-on-circle-spin text-scramble-decode word-carousel-rotator outline-to-fill-text split-flap-board", "Làm ít lại. Sống nhiều hơn.", "Do less. Live more."],
    ["rsvp-invite-card", "Tiệc tân gia\nChủ nhà: Minh Anh\n18 giờ, chủ nhật 25/10\nTrả lời trước 20/10", "Housewarming party\nHosted by Maya\n6 pm, Sunday October 25\nReply by October 20"],
    ["wedding-save-the-date", "Thu Hà và Quốc Bảo\n11 giờ, 12/12/2026\nNhà hàng Hoa Sen, Huế", "Lucy and Ben\n11 am, December 12, 2026\nThe Lotus House"],
    ["sale-countdown-banner coupon-scratch-reveal flash-deal-timer-card price-tag-drop", "Khai trương 20/10\nGiảm 20% tuần đầu\nMã: KHAITRUONG", "Opening October 20\n20% off the first week\nCode: OPENING", "1"],
    ["appointment-booking-calendar", "Đặt lịch khám răng\nThứ tư 21/10\nGiờ trống: 9:00, 10:30, 14:00\nĐã giữ chỗ cho bạn", "Book a dental check-up\nWednesday October 21\nFree: 9:00, 10:30, 14:00\nYour place is saved", "4"],
    ["boarding-pass-print", "SGN đi DAD\n8:15, ngày 24/10\nCửa 12, ghế 14A\nHành khách: Lê Thu Hà", "SGN to DAD\n8:15, October 24\nGate 12, seat 14A\nPassenger: Lucy Tran"],
    ["comment-bubble-stream testimonial-card-carousel review-stars-rating", "Chị Lan: Phở ngon, nước trong\nAnh Nam: Giao nhanh, còn nóng\nBé Na: Sẽ quay lại!", "Lan: Great pho, clear broth\nNam: Fast and still hot\nMia: We will be back!", "1"],
    ["hotel-rating-card", "Nhà nghỉ Đồi Thông, Đà Lạt\n650.000 ₫ một đêm\nCó bữa sáng, nhìn ra đồi", "Pine Hill Lodge\n$45 a night\nBreakfast included, hill view"],
    ["property-listing-card", "Căn hộ 2 phòng ngủ, quận 7\n68 m²\n3,2 tỷ\nGần công viên", "Two-bedroom flat\n68 m²\n$240,000\nNext to the park"],
    ["recipe-ingredients-steps", "Trứng hấp cho 2 người\n3 quả trứng, 150 ml nước, hành lá\n1. Đánh trứng với nước\n2. Hấp lửa nhỏ 10 phút", "Steamed eggs for 2\n3 eggs, 150 ml water, spring onion\n1. Beat the eggs with the water\n2. Steam gently for 10 minutes"],
    ["success-check-burst", "Đã nhận đơn\nTiệm sẽ gọi bạn trong 5 phút", "Order received\nWe will call you within 5 minutes", "1"],
    ["story-progress-frames", "Sáng ở chợ hoa\nTrưa bên bờ sông\nTối trên cầu", "Morning at the flower market\nNoon by the river\nNight on the bridge"],
    ["upload-progress", "album-dam-cuoi.zip\n1,2 GB\nĐã tải lên xong", "wedding-album.zip\n1.2 GB\nUpload complete"],
    ["typing-indicator-chat ai-chat-streaming", "Hỏi: Quán mở cửa tới mấy giờ?\nĐáp: Tới 22 giờ, kể cả chủ nhật", "Question: How late are you open?\nAnswer: Until 10 pm, Sundays too", "1"],
    ["toast-stack-loop", "Có đơn mới: bàn số 4\nKhách vừa thanh toán\nSắp hết trà đào", "New order: table 4\nPayment received\nPeach tea is running low", "1"],
    ["code-diff-highlight", "tinh-tien.js\nBỏ: tong = gia * 2\nThêm: tong = gia * soLuong", "total.js\nRemoved: total = price * 2\nAdded: total = price * quantity"],
    ["terminal-install-progress", "npm install lich-hen\nĐang tải 24 gói\nXong sau 8 giây", "npm install booking-kit\nFetching 24 packages\nDone in 8 seconds"],
  ];
  const om = (it) => { const s = S["opus-motion-library"], x = OM.find((r) => (" " + r[0] + " ").includes(" " + it.id.slice(3) + " ")); if (!x) return s;
    return { ...s, fields: s.fields.flatMap((q) => (q.k === "words" ? [{ ...q, ex: [x[1], x[2]], area: Math.max(3, x[1].split("\n").length) }] : q.k === "brand" ? (x[3] ? [{ ...q, ex: OMB[x[3]] }] : []) : it.preview && q.k === "dur" ? [{ ...q, ex: [`${String(Math.round(it.preview.duration_s))} giây`, `${Math.round(it.preview.duration_s)} seconds`] }] : [q])) }; };
  function get(it) {
    if (it.source === "opus-motion-library") return { key: it.id, own: false, ...om(it) };
    if (it.source === "hyperframes-templates") return { key: it.id, own: true, ...hf(it) };
    if (it.format) { const b = base(it.id); return { key: b, own: !!R[b], ...(R[b] || S["motion-prompt"]) }; }
    const own = P[it.id] || P[it.id.replace(/^(lux-\d+).*/, "$1")] || (it.id.startsWith("mg15-") ? P["mg15-"] : null);
    return { key: it.id, own: !!own, ...(own || S[it.source] || S["motion-prompt"]) };
  }
  window.MC_FORMS = { get, recipes: R, prompts: P, shared: S };
})();
