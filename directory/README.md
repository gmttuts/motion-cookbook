# Thư mục · Directory

Skill, plugin, MCP và kho prompt Motion của bên thứ ba. Motion Cookbook chỉ liên kết tới chúng và tự viết mô tả; nội dung thuộc về tác giả.
Third-party motion skills, plugins, MCP servers and prompt collections. Motion Cookbook only links to them and writes its own descriptions; their content belongs to their authors.

- `skills.json`: skills, skill packs, plugins, toolkits, extensions, rules and MCP servers. Pages: `/skills/`, `/en/skills/`. JSON: `/api/skills.json`.
- `prompts.json`: galleries, prompt repos, awesome lists, template packs, marketplaces, newsletters, showcases. Pages: `/prompts/`, `/en/prompts/`. JSON: `/api/prompts.json`.

Check with `node tools/directory.mjs` (the workflow runs it). Field rules and allowed values are in `tools/directory.mjs`.

## Fields

`id`, `kind`, `name`, `url`, `repo` (owner/name or null), `author`, `official` (made by the engine or tool vendor), `agents`, `engines`, `focus`, `install` (from the README, or null), `install_by` (optional `{agent: command}`, commands the source gives for other agents; text with → is steps, a URL is an MCP address), `license` (SPDX id, `none`, `terms`, `unclear`, `proprietary`), `price`, `stars`, `installs` (skills.sh), `last_update`, `size`, `notability`, `summary.vi`, `summary.en` (own words, NFC), `evidence`, `checked`. Optional: `featured` (rank, 1 = first on the page and home page), `cautions` (codes shown as warnings: `account`, `cloud`, `credits`, `paid-app`, `writes-app`, `runs-code`, `telemetry`, `edits-config`, `curl-sh`, `name-clash`, `bundles-others`, `copyleft`), and for prompt collections `reuse_terms`, `can_adapt`, `language`.

## Ảnh xem trước · Preview images

`previews.json` và thư mục `previews/` do `node tools/directory-previews.mjs` tạo (chạy trên máy, CI không chạy). Thứ tự nguồn: ảnh chia sẻ (social preview) mà chủ repo tự tải lên; `og:image` của chính website; ảnh đầu tiên trong README nằm ngay trong repo, chỉ khi repo dùng giấy phép mở; hoặc một khung hình từ GIF/video demo nằm trong repo, chọn tay (`pick`), cũng chỉ với giấy phép mở. Cuối cùng, nếu repo thuộc một tổ chức (không phải cá nhân), dùng logo GitHub của tổ chức đó, đặt giữa khung 16:9. Ảnh được thu về WebP rộng 640 px, ghi nguồn khi rê chuột. Ảnh yếu (khung trắng, logo trơn, banner bị cắt) được tắt bằng `"skip": "<lý do>"`; mục không có ảnh dùng bìa tự tạo (`web/cover.js`: màu theo engine, đường chuyển động sinh từ id). Tác giả không muốn ảnh của mình hiện ở đây: mở issue, ảnh được gỡ ngay.

`previews.json` and `previews/` come from `node tools/directory-previews.mjs` (run locally, not in CI). Sources in order: the social preview image the repository owner uploaded; the website's own `og:image`; the first image in the README stored in the repository itself, only for permissively licensed repositories; or a frame from a demo GIF or video stored in the repository, picked by hand (`pick`), also permissive licences only. Last, when the repository belongs to an organisation (not a person), that organisation's GitHub logo, centred in a 16:9 frame. Images are cut down to 640 px WebP and credited on hover. Weak ones (blank frame, bare logo, cropped banner) are turned off with `"skip": "<reason>"`; items without an image get a generated cover (`web/cover.js`: a tint from the engine, a motion path drawn from the id). Authors who don't want their image shown: open an issue and it goes at once.

## What goes in · What stays out

Thêm: chính hãng của engine; hoặc từ khoảng 100 sao GitHub hay 100 lượt cài trở lên; hoặc được cộng đồng motion nhắc nhiều; hoặc lấp chỗ trống cho một engine chưa ai làm.
Không thêm: trang sao chép hay mượn tên thư viện khác, bản mirror trái phép, kho bán lại prompt của người khác, mục quảng bá proxy API trả phí, prompt cho model tạo video không liên quan motion bằng code.

In: vendor-made; or about 100+ GitHub stars or skills.sh installs; or widely cited; or the only option for an engine.
Out: scrapers and lookalikes of other libraries, unauthorised mirrors, resellers of others' prompts, items that push a paid API proxy, prompts for video-generation models unrelated to motion made with code.

## Thêm, sửa, gỡ · Add, fix, remove

Mở issue tại https://github.com/gmttuts/motion-cookbook/issues với đường dẫn và lý do. Tác giả muốn gỡ mục của mình: mục được gỡ ngay.
Open an issue at https://github.com/gmttuts/motion-cookbook/issues with the link and the reason. Authors who want their item removed get it removed at once.
