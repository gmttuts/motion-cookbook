# Motion Cookbook

Thư viện motion song ngữ cho video sản phẩm · A bilingual motion library for product videos.

**Site:** https://gmtcity.com/motioncookbook/ · **Cho agent · For agents:** https://gmtcity.com/motioncookbook/llms.txt

Thư mục skill Motion (Claude, Codex, Gemini, Cursor, MCP) và kho prompt Motion, chỉ liên kết và tự viết mô tả: [skills](https://gmtcity.com/motioncookbook/skills/), [prompts](https://gmtcity.com/motioncookbook/prompts/). A directory of motion skills and prompt collections, links only with our own descriptions. Dữ liệu ở `directory/` · data in `directory/`.

Thư viện prompt Motion: hơn 1.650 prompt có giấy phép mở (CC0, MIT, Apache-2.0, CC BY) lấy từ AI CSS Animations, motion-prompt, mg-styles-15, Lucian UX/UI Prompt, LumReels, HyperFrames và các kho khác, tất cả đều có bản tiếng Việt: [prompt-library](https://gmtcity.com/motioncookbook/prompt-library/). Mỗi prompt ghi nguồn, tác giả và giấy phép; bản dịch dùng cùng giấy phép với bản gốc. A library of openly licensed motion prompts with Vietnamese translations, each credited to its source. Dữ liệu ở `prompt-library/` · data in `prompt-library/`; giấy phép gốc ở `prompt-library/licenses/`.

Cùng với đó là các công thức motion graphics cho video giới thiệu sản phẩm. Mỗi mục có demo tiếng Việt và tiếng Anh được render thật, mã nguồn tái tạo đúng từng khung hình, và một prompt để agent làm bản tương tự.

Motion-graphics templates for product videos. Every entry has a rendered Vietnamese and English demo, source that reproduces it frame for frame, and a prompt that lets an agent make something like it.

## Mỗi mục gồm gì · What an entry holds

| File | Nội dung · Contents |
|---|---|
| `entry.json` | Mô tả hai thứ tiếng, engine và lý do chọn, biến, nhịp, giấy phép, nguồn gốc · Bilingual description, engine and why, variables, beats, licence, provenance |
| `demo/` | Dự án HyperFrames, một file component Remotion, hoặc một crate Rust cho fframes, tái tạo demo · A HyperFrames project, one Remotion component file, or a Rust crate for fframes, that reproduces the demo |
| `prompt.md` | Prompt phối lại, bản Việt và Anh · Remix prompt in Vietnamese and English |
| `verification.json` | Kết quả lần build gần nhất · Result of the latest build |
| `baseline/` | Khung hình tham chiếu để phát hiện thay đổi · Reference frames that catch regressions |
| `NOTICE.md`, `upstream/` | Chỉ với mục phỏng theo: nguồn, commit, những gì đã đổi · Adapted entries only: source, commit, every change |

## Chạy · Run

Cần Node 22+ và ffmpeg. HyperFrames 0.10.49 được gọi qua `npx`; Remotion 4.0.550 được ghim trong `engines/remotion`.

Needs Node 22+ and ffmpeg. HyperFrames 0.10.49 runs through `npx`; Remotion 4.0.550 is pinned in `engines/remotion`.

Mục fframes (Rust, MIT) cần thêm Rust và `brew install pkg-config x264 x265 opus nasm ninja`; các crate build chung vào `engines/fframes/target`, lần đầu mất vài phút · fframes entries (Rust, MIT) also need Rust and `brew install pkg-config x264 x265 opus nasm ninja`; their crates build into one shared `engines/fframes/target`, and the first build takes a few minutes.

```bash
npm install
npm ci --prefix engines/remotion   # cho các mục Remotion · for the Remotion entries
npm run validate          # kiểm schema, không render · schema checks, no rendering
npm run build             # check, render vi/en, poster, contact sheet, baseline, clip probe, mount probe
npm run catalog           # dist/index.html + dist/catalog.json
SITE_URL=https://example.org npm run site   # site/: trang, registry, API, llms.txt, sitemap
```

Một mục · one entry: `node tools/build.mjs kinetic-title`. Cập nhật baseline sau khi cố ý đổi thiết kế · refresh baselines after an intended design change: `node tools/build.mjs <id> --update-baseline`.

## Dùng thư viện · Use the library

`<site>`: https://gmtcity.com/motioncookbook

- **Một mục vào dự án HyperFrames · One entry into a HyperFrames project:** đặt · set `"registry": "<site>/r"` trong · in `hyperframes.json`, rồi · then `npx --yes hyperframes@0.10.49 add <id> --no-clipboard`, rồi dán đoạn gắn block của mục · then paste the entry's mount snippet.
- **Mục Remotion vào dự án Remotion · A Remotion entry into a Remotion project** (Remotion ≥ 4.0.542): `npx remotion elements use <site>/en/e/<id>/ --composition <YourComposition>`. Remotion có giấy phép riêng: công ty từ 4 người cần Company License · Remotion has its own licence: companies of 4 or more need a Company License (https://www.remotion.dev/docs/license).
- **So sánh engine · Engine comparison:** `<site>/compare/` — cùng brief trên HyperFrames, Remotion và fframes · the same brief on HyperFrames, Remotion and fframes.
- **Chưa có dự án, hoặc ghép nhiều cảnh · No project yet, or several scenes:** `<site>/dl/starter.zip`.
- **Tải dự án chạy được · Download a runnable project:** `<site>/dl/<id>.zip`.
- **Cho agent · For agents:** `<site>/llms.txt`, `<site>/api/catalog.json`, `<site>/install/<id>.md`.
- **Plugin Claude Code** (skill và MCP chỉ đọc `search_entries`, `get_entry`, `search_directory`, `search_prompts`, `get_prompt` · skill plus a read-only MCP):

  ```
  /plugin install motion-cookbook --marketplace gmttuts/motioncookbook
  ```

- **Chỉ skill, cho mọi agent · Skill only, any agent:** `npx skills add gmttuts/motioncookbook`.
- **8 skill làm phim · Eight film skills:** `launch-video`, `saas-explainer`, `knowledge-explainer`, `showreel`, `logo-animation`, `brand-motion`, `advert-video`, `title-sequence`. Quy tắc rút từ 6.295 phim đã phân tích, kèm công cụ đo phim · rules from a study of 6,295 released films, with a script that measures your film. Cài một skill · install one: `npx skills add gmttuts/motioncookbook --skill launch-video`. Cách làm và giới hạn · method and limits: `tools/film-skills/shared/references/study.md`. Sửa phần chung ở `tools/film-skills/shared/` rồi chạy `node tools/film-skills.mjs` · edit shared parts there, then run the script.

## Kiểm tra những gì · What the build checks

1. **validate**:
   - `entry.json` đúng schema · `entry.json` matches the schema
   - biến khớp với demo · variables match the demo
   - mọi chuỗi ở dạng NFC · every string is NFC
   - mỗi font có tệp phủ tiếng Việt · every font family has a file covering Vietnamese
   - không tải tài nguyên mạng ngoài GSAP đã ghim phiên bản · no network resources except pinned GSAP
   - mục phỏng theo có NOTICE · adapted entries carry a NOTICE
2. **hyperframes check**: lint, runtime, bố cục (chữ tràn khung) và độ tương phản · lint, runtime, layout (text overflow) and contrast. Mục Remotion chạy `tsc --strict` thay thế; mục fframes chạy `cargo build --locked` rồi `inspect` trên mọi khung hình (thiếu font, font dự phòng, chữ bị cắt mép) · Remotion entries run `tsc --strict` instead; fframes entries run `cargo build --locked`, then `inspect` on every frame (missing fonts, font fallbacks, clipped text).
3. **render**: cả hai ngôn ngữ từ cùng một composition, chỉ đổi biến `lang` · both languages from one composition; only the `lang` variable changes.
4. **baseline**: so SSIM các khung giữ yên với bản trong git (ngưỡng 0,97) · SSIM of held frames against the copies in git (threshold 0.97).
5. **clip probe**: chụp lại khung poster khi tắt mọi `overflow`, `clip-path` và mask. Nét chữ nào đổi nghĩa là đang bị cắt.
   - Đây là lỗi `hyperframes check` không bắt được, vì nó đo hộp chứ không đo nét chữ: dấu tiếng Việt bị cắt bên trong khung clip.
   - Re-snapshots the poster frame with every `overflow`, `clip-path` and mask turned off; any glyph that changes was being cut.
   - This catches what `hyperframes check` misses, because it measures boxes, not glyphs: Vietnamese marks cut inside a clip box.
6. **mount probe**: so khung poster khi đứng riêng và khi gắn thành block trong một dự án khác, với biến đã đổi (tiếng Anh, màu nhấn khác); hai ảnh phải khớp · compares the poster frame standalone and mounted as a block in another project, with changed variables (English, another accent); the two must match. Với Remotion: gắn mã Element (lấy từ payload) vào một `<Sequence>` trên composition khác · For Remotion: the Element source from the payload, inside a `<Sequence>` on another composition. Hai probe này không áp dụng cho mục fframes (cây SVG vẽ bằng Skia, crate đứng riêng) và được ghi là "không áp dụng" · Neither probe applies to fframes entries (an SVG tree drawn by Skia, a standalone crate); they are recorded as not applicable.

## Đóng góp · Contributing

Xem `AUTHORING.md` · See `AUTHORING.md`.

## Giấy phép · Licence

- Mã: Apache-2.0, trừ khi `entry.json` ghi khác · Code: Apache-2.0 unless an entry's `entry.json` says otherwise.
- Font Be Vietnam Pro: OFL-1.1.
- Mục phỏng theo giữ giấy phép và ghi công của nguồn, xem `NOTICE.md` của từng mục · Adapted entries keep their source's licence and attribution; see each entry's `NOTICE.md`.
- Thương hiệu "Nhịp" trong demo là hư cấu · The "Nhịp" brand in the demos is fictional.

Gỡ nội dung: mở [issue](https://github.com/gmttuts/motioncookbook/issues) với đường dẫn tới mục và lý do; mục sẽ được gỡ trong khi xem xét.

Takedown: open an [issue](https://github.com/gmttuts/motioncookbook/issues) with the entry path and the reason; the entry is removed while it is reviewed.
