#!/usr/bin/env node
// Build the public site into site/ from entries/ and the renders in dist/.
//   SITE_URL=https://example.org node tools/site.mjs
// Output (all static):
//   index.html, en/index.html                 gallery (vi, en): search + filters
//   e/<id>/index.html, en/e/<id>/index.html   entry pages
//   media/<id>/...                            videos, posters, contact sheets
//   src/<id>/...                              the exact demo files, browsable
//   dl/<id>.zip                               the demo as a runnable HyperFrames or Remotion project, or fframes crate
//   r/registry.json, r/blocks/<id>/...        HyperFrames registry: `hyperframes add <id>`
//   r/elements/<id>.json                      Remotion Element payloads (also embedded in the entry pages)
//   compare/, en/compare/                     the same brief on two engines, side by side
//   skills/, prompts/ (+ en/)                 directory of third-party motion skills and prompt collections (links only)
//   prompt-library/, p/<id>/ (+ en/)          openly licensed motion prompts with Vietnamese translations, credited to their source
//   api/catalog.json, api/entries/<id>.json   public JSON
//   install/<id>.md, llms.txt, llms-full.txt, sitemap.xml, robots.txt
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync, cpSync, readdirSync, statSync } from "node:fs";
import { join, dirname, resolve, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { listEntries } from "./validate.mjs";
import { blockHtml, assetFiles, declaredVariables, mountSnippet } from "./blockify.mjs";
import * as remotion from "./remotion.mjs";
import * as fframes from "./fframes.mjs";
import { loadDirectory, licenseGroup } from "./directory.mjs";
import { loadPromptLibrary } from "./prompt-library.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DIST = join(ROOT, "dist");
const OUT = join(ROOT, "site");
const config = JSON.parse(readFileSync(join(ROOT, "site.config.json"), "utf8"));
const SITE = (process.env.SITE_URL || config.siteUrl).replace(/\/$/, "");
const BASE = new URL(SITE).pathname.replace(/\/$/, ""); // "" at a domain root, "/repo" on a project site
const HF = "hyperframes@0.10.49";
const abs = (p) => SITE + p;
const href = (p) => BASE + p;
const LANGS = ["vi", "en"];
const STARTER_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>html, body { margin: 0; width: 1920px; height: 1080px; overflow: hidden; background: #000; }</style>
  </head>
  <body>
    <!-- data-duration = total length in seconds (the sum of the scenes). -->
    <div id="root" data-composition-id="root" data-start="0" data-duration="18" data-width="1920" data-height="1080">
      <!--
        One scene per line: run "npx --yes ${HF} add <id> --no-clipboard", then paste the entry's
        mount snippet (install.mount_snippet in ${SITE}/api/entries/<id>.json) here.
        - data-start: when the scene begins (the sum of the durations before it).
        - data-variable-values: your copy, colours and "lang".
        - id: unique per scene; data-track-index: 1, 2, 3... per scene.
        Other text lives in the COPY table inside compositions/<id>.html.
      -->
    </div>
    <script>
      window.__timelines = window.__timelines || {};
      window.__timelines["root"] = gsap.timeline({ paused: true });
    </script>
  </body>
</html>
`;
const STARTER_README = `# Starter for a video made of library entries

1. Pick entries at ${SITE}/ (or ${SITE}/api/catalog.json).
2. For each: npx --yes ${HF} add <id> --no-clipboard, then paste its mount snippet into index.html (see the comment there).
3. Set each scene's data-start and the root's data-duration, then:

    npx --yes ${HF} check
    npx --yes ${HF} preview
    npx --yes ${HF} render -o renders/video.mp4

hyperframes.json points "registry" at this library. Set it back to
https://raw.githubusercontent.com/heygen-com/hyperframes/main/registry for HeyGen's own blocks.
`;

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const write = (p, s) => { mkdirSync(dirname(join(OUT, p)), { recursive: true }); writeFileSync(join(OUT, p), s); };
const read = (p) => JSON.parse(readFileSync(p, "utf8"));
const REVIEWS = existsSync(join(ROOT, "reviews.json")) ? read(join(ROOT, "reviews.json")) : {};
const SPDX_URL = (id) => `https://spdx.org/licenses/${id}.html`;

// ---------- text ----------
const T = {
  vi: {
    search: "Tìm theo tên, mô tả, thẻ…", all: "Tất cả", engine: "Engine", type: "Loại video", aspect: "Khung hình", duration: "Thời lượng",
    license: "Giấy phép", language: "Ngôn ngữ", results: "mục", none: "Không có mục nào khớp.", short: "≤ 5 s", medium: "5–8 s", long: "> 8 s",
    other: "English", otherHref: "/en/", home: "Thư viện", demo: "Demo", goodFit: "Hợp với", notFor: "Không hợp với", youBring: "Bạn cần mang",
    about: "Về mục này", whatYouSee: "Bạn thấy gì", whatToChange: "Đổi những gì", howBuilt: "Dựng thế nào", beats: "Nhịp theo thời gian",
    getIt: "Lấy mục này", exact: "Mã chính xác", exactNote: "Tái tạo đúng từng khung hình của demo.", remix: "Prompt remix",
    remixNote: "Dán cho agent của bạn để làm một bản tương tự với nội dung của bạn.", copy: "Chép", copied: "Đã chép",
    addTitle: "Cài vào dự án HyperFrames có sẵn", addNote: "Trỏ registry của dự án tới thư viện này, rồi cài. Trường registry chỉ nhận một địa chỉ: đổi lại về registry chính thức khi cần block của HeyGen. Dùng được cả với OpenMotion, vốn chạy HyperFrames 0.9.7: các mục đều qua check của bản đó.",
    mountNote: "Rồi gắn vào index.html của bạn (đổi giá trị biến tuỳ ý):",
    zipTitle: "Tải về dự án chạy được", zipNote: "Giải nén, xem trước và render:",
    files: "File", variables: "Biến", varId: "Biến", varType: "Kiểu", varDefault: "Mặc định", engineWhy: "Vì sao chọn engine này",
    provenance: "Nguồn gốc và giấy phép", relationship: { original: "Tự viết", adapted: "Phỏng theo", "vendored-unmodified": "Chép nguyên", linked: "Chỉ liên kết" },
    code: "Mã", fonts: "Font", images: "Ảnh", audio: "Âm thanh", footage: "Video nguồn", data: "Dữ liệu", upstream: "Nguồn gốc", madeBy: "Làm bởi",
    verified: "Đã kiểm tra", checks: { check: "hyperframes check (vi + en)", baseline: "So baseline (SSIM thấp nhất)", clip: "Clip probe (dấu bị cắt)", mount: "Mount probe (khi gắn thành block)", render: "Thời gian render" },
    knownIssues: "Lưu ý", machine: "Cho agent", entryJson: "JSON của mục", installMd: "install.md", humanReview: "Chưa có người duyệt lời văn",
    prompt: { original: "prompt tự viết", "creator-as-posted": "prompt nguyên văn của tác giả", reconstructed: "prompt dựng lại" },
    agentsTitle: "Cho agent", agentsBody: "Mọi mục có JSON công khai, install.md, registry HyperFrames và MCP chỉ đọc.",
    copyNote: "Chữ còn lại nằm trong bảng COPY = { vi, en } ở script của composition: sửa cả hai ngôn ngữ ở đó. Render với --strict-variables để biến sai tên báo lỗi thay vì bị bỏ qua.",
    sample: "Thương hiệu \"Nhịp\" trong demo là hư cấu; số liệu và trích dẫn là nội dung mẫu.",
    useTitle: "Cài vào dự án Remotion có sẵn (Element)", useNote: "Chép component vào dự án, cài gói còn thiếu và chèn vào composition ở khung 0. Cần Remotion 4.0.542 trở lên; thêm --dry-run để xem trước file sẽ ghi.",
    propsNote: "Rồi đổi props ngay trên component (hoặc trong bảng props của Studio):",
    rzipNote: "Giải nén, cài gói, mở Studio và render:",
    rcopyNote: "Biến là props của component. Chữ còn lại nằm trong bảng COPY = { vi, en } đầu file .tsx: sửa cả hai ngôn ngữ ở đó. Kéo dài Sequence để giữ cảnh lâu hơn.",
    rchecks: { check: "tsc --strict", mount: "Mount probe (Element trong Sequence)" },
    licTitle: "Giấy phép Remotion",
    licBody: "Mã của mục này là Apache-2.0, nhưng chạy nó cần Remotion: phần mềm có giấy phép riêng (công khai mã nguồn, không phải mã nguồn mở). Miễn phí cho cá nhân, tổ chức tối đa 3 người và tổ chức phi lợi nhuận; công ty từ 4 người trở lên cần Company License. Người cài và render chịu trách nhiệm tuân theo giấy phép đó.",
    ftitle: "Tải crate Rust (fframes)", fnote: "Một crate Rust trên fframes, render bằng Skia trên GPU (Metal trên macOS, Vulkan trên Linux). Cần Rust và vài thư viện hệ thống; lần build đầu tải Skia và FFmpeg dựng sẵn, mất vài phút, các lần sau vài giây.",
    fprereq: "Cài trước (một lần):", fzipNote: "Giải nén, render hai ngôn ngữ, mở bản xem trước (nhấp chuột phải vào hình để ghi nhận xét):",
    fflagsNote: "Biến là cờ dòng lệnh, dùng được với render, preview, frame:",
    fcopyNote: "Biến là cờ dòng lệnh của video (--lang, --product...). Chữ còn lại nằm trong bảng VI và EN ở src/lib.rs: sửa cả hai ngôn ngữ ở đó. Font là các file trong media/.",
    fchecks: { check: "fframes inspect (vi + en, mọi khung hình)", na: "không áp dụng",
      clip_probe: "fframes vẽ cây SVG bằng Skia, không có overflow, clip-path hay mask CSS để tắt từ bên ngoài crate. Soi khoảng chừa của mặt nạ (0,32 em trên, 0,18 em dưới) trong contact sheet và ở khung đầu của mỗi lần hiện.",
      mount_probe: "Mục fframes là một crate Rust đứng riêng, không phải block hay component gắn vào dự án khác." },
    flicense: "fframes dùng giấy phép MIT; mã của mục này là",
    compare: "So sánh engine", compareLead: "Cùng một brief (chữ, bố cục, nhịp) dựng trên nhiều engine. Video render từ mã trong thư viện, kiểm tra trên cùng một máy.",
    similarityTo: "Độ giống khung poster so với HyperFrames (SSIM)",
    sameBrief: "Cùng brief trên engine khác", similarity: "Độ giống khung poster (SSIM)", renderTime: "Render (vi)", fileSize: "MP4 (vi)", codeSize: "Mã nguồn", installVia: "Cài bằng", open: "Mở mục",
    lines: "dòng", engineCount: "engine",
    elements: "Remotion Elements", elementsLead: "Các mục Remotion của thư viện, mỗi mục là một Remotion Element. Thêm thư viện vào Remotion Studio để xem trước và kéo thả, hoặc cài từng mục bằng lệnh của nó.", addLibrary: "Thêm thư viện vào Remotion Studio (Remotion ≥ 4.0.547):",
  },
  en: {
    search: "Search names, descriptions, tags…", all: "All", engine: "Engine", type: "Video type", aspect: "Aspect", duration: "Duration",
    license: "Licence", language: "Language", results: "entries", none: "No entries match.", short: "≤ 5 s", medium: "5–8 s", long: "> 8 s",
    other: "Tiếng Việt", otherHref: "/", home: "Library", demo: "Demo", goodFit: "Good for", notFor: "Not for", youBring: "You bring",
    about: "About", whatYouSee: "What you see", whatToChange: "What to change", howBuilt: "How it is built", beats: "Beats",
    getIt: "Get this entry", exact: "Exact code", exactNote: "Reproduces the demo frame for frame.", remix: "Remix prompt",
    remixNote: "Paste into your agent to make something like it with your own content.", copy: "Copy", copied: "Copied",
    addTitle: "Install into an existing HyperFrames project", addNote: "Point the project's registry at this library, then install. The registry field takes one address: switch it back to the official registry when you need HeyGen's blocks. Works with OpenMotion too, which runs HyperFrames 0.9.7: every entry passes that version's check.",
    mountNote: "Then mount it in your index.html (change the variable values as you like):",
    zipTitle: "Download a runnable project", zipNote: "Unzip, preview and render:",
    files: "Files", variables: "Variables", varId: "Variable", varType: "Type", varDefault: "Default", engineWhy: "Why this engine",
    provenance: "Provenance and licence", relationship: { original: "Original", adapted: "Adapted", "vendored-unmodified": "Vendored", linked: "Linked only" },
    code: "Code", fonts: "Fonts", images: "Images", audio: "Audio", footage: "Footage", data: "Data", upstream: "Upstream", madeBy: "Made by",
    verified: "Verified", checks: { check: "hyperframes check (vi + en)", baseline: "Baseline (lowest SSIM)", clip: "Clip probe (cut marks)", mount: "Mount probe (as a block)", render: "Render time" },
    knownIssues: "Notes", machine: "For agents", entryJson: "Entry JSON", installMd: "install.md", humanReview: "Copy not yet reviewed by a person",
    prompt: { original: "original prompt", "creator-as-posted": "creator's prompt, verbatim", reconstructed: "reconstructed prompt" },
    agentsTitle: "For agents", agentsBody: "Every entry has public JSON, an install.md, a HyperFrames registry item and a read-only MCP.",
    copyNote: "Other text lives in the COPY = { vi, en } table in the composition's script: edit both languages there. Render with --strict-variables so a misspelt variable fails instead of being ignored.",
    sample: "The \"Nhịp\" brand in the demos is fictional; figures and quotes are sample content.",
    useTitle: "Install into an existing Remotion project (Element)", useNote: "Copies the component into the project, installs missing packages and inserts it in the composition at frame 0. Needs Remotion 4.0.542 or later; add --dry-run to preview the files it writes.",
    propsNote: "Then change the props on the component (or in Studio's props panel):",
    rzipNote: "Unzip, install, open Studio and render:",
    rcopyNote: "Variables are the component's props. Other text lives in the COPY = { vi, en } table at the top of the .tsx file: edit both languages there. Stretch the Sequence to hold the scene longer.",
    rchecks: { check: "tsc --strict", mount: "Mount probe (Element in a Sequence)" },
    licTitle: "Remotion licence",
    licBody: "This entry's code is Apache-2.0, but running it needs Remotion, which has its own licence (source-available, not open source). It is free for individuals, organisations of up to 3 people and non-profits; companies of 4 or more need a Company License. Whoever installs and renders it is responsible for meeting that licence.",
    ftitle: "Download the Rust crate (fframes)", fnote: "A Rust crate on fframes, rendered with Skia on the GPU (Metal on macOS, Vulkan on Linux). Needs Rust and a few system libraries; the first build downloads prebuilt Skia and FFmpeg and takes a few minutes, later builds take seconds.",
    fprereq: "Install once:", fzipNote: "Unzip, render both languages, open the preview (right-click the picture to leave a review comment):",
    fflagsNote: "Variables are command-line flags, for render, preview and frame alike:",
    fcopyNote: "Variables are the video's command-line flags (--lang, --product...). Other text lives in the VI and EN tables in src/lib.rs: edit both languages there. Fonts are the files in media/.",
    fchecks: { check: "fframes inspect (vi + en, every frame)", na: "not applicable",
      clip_probe: "fframes draws an SVG tree with Skia; there is no CSS overflow, clip-path or mask to switch off from outside the crate. Check the mask padding (0.32 em above, 0.18 em below) in the contact sheet and at the first frame of each reveal.",
      mount_probe: "An fframes entry ships as a standalone Rust crate, not as a block or component mounted in another project." },
    flicense: "fframes is MIT licensed; this entry's code is",
    compare: "Engine comparison", compareLead: "The same brief (copy, layout, timing) built on several engines. Videos are rendered from the code in this library and checked on the same machine.",
    similarityTo: "Poster frame similarity to HyperFrames (SSIM)",
    sameBrief: "Same brief on another engine", similarity: "Poster frame similarity (SSIM)", renderTime: "Render (vi)", fileSize: "MP4 (vi)", codeSize: "Source", installVia: "Install with",
    open: "Open entry", lines: "lines", engineCount: "engines",
    elements: "Remotion Elements", elementsLead: "The library's Remotion entries, each one a Remotion Element. Add the library to Remotion Studio to preview and drag them in, or install one with its command.", addLibrary: "Add the library to Remotion Studio (Remotion ≥ 4.0.547):",
  },
};

// Directory strings (third-party skills and prompt collections).
const DT = {
  vi: {
    skills: "Skill Motion", prompts: "Kho prompt Motion", recipes: "Công thức có demo", navSkills: "Skill", navPrompts: "Kho prompt", navCompare: "So sánh",
    skillsLead: "Skill, plugin và MCP về motion, hoạt hình và video bằng code cho Claude, Codex, Gemini, Cursor. Sắp theo mức đáng chú ý: của chính hãng engine trước, rồi theo số sao GitHub và lượt cài.",
    promptsLead: "Thư viện, kho GitHub và bộ sưu tập prompt để AI làm motion graphics, video ra mắt sản phẩm, chữ động và hoạt hình giao diện.",
    recipesLead: "Công thức do Motion Cookbook tự viết: mỗi mục có demo tiếng Việt và tiếng Anh render từ mã, kiểm tra ở mỗi lần build, cài bằng một lệnh.",
    linksOnly: "Motion Cookbook chỉ liên kết tới các mục này và tự viết phần mô tả; nội dung thuộc về tác giả của chúng. Số sao và ngày cập nhật lấy từ GitHub vào ngày kiểm tra.",
    kind: "Loại", agent: "Agent", engine: "Engine", focus: "Dùng cho", license: "Giấy phép", price: "Giá",
    official: "chính hãng", stars: "sao", installs: "lượt cài", updated: "cập nhật", checked: "kiểm tra", open: "Mở", repo: "Mã nguồn", install: "Cài",
    seeAll: (n, what) => `Xem tất cả ${n} ${what}`, items: "mục", none: "Không có mục nào khớp.",
    licenseGroups: { permissive: "Mở (MIT, Apache, CC0…)", copyleft: "Copyleft (GPL, AGPL…)", none: "Không ghi giấy phép", other: "Khác / điều khoản riêng" },
    prices: { free: "Miễn phí", freemium: "Có bản trả phí", paid: "Trả phí" },
    kinds: { skill: "skill", "skill-pack": "bộ skill", plugin: "plugin", toolkit: "bộ công cụ", extension: "extension", rules: "rules", mcp: "MCP", gallery: "thư viện video", "prompt-repo": "kho GitHub", "awesome-list": "danh sách awesome", "template-pack": "bộ template", marketplace: "chợ prompt", newsletter: "bản tin", showcase: "trưng bày" },
    noLicense: "Repo không ghi giấy phép: chỉ xem và học, đừng chép mã khi chưa hỏi tác giả.",
    pl: "Thư viện prompt Motion", navPl: "Prompt", plDoor: "prompt Motion giấy phép mở",
    plLead: "Prompt motion có giấy phép mở (CC0, MIT, Apache, CC BY) gom từ các kho khác. Mỗi prompt ghi rõ nguồn, tác giả và giấy phép; bản dịch dùng cùng giấy phép với bản gốc.",
    plViCount: (n, all) => `${n}/${all} prompt đã có bản dịch tiếng Việt đầy đủ; các prompt còn lại có tiêu đề và mô tả tiếng Việt, nội dung giữ bản gốc.`,
    plVi: "Prompt tiếng Việt", plOrig: "Bản gốc", plCode: "Mã đi kèm", plSource: "Nguồn và giấy phép", plTranslated: "Bản dịch tiếng Việt do Motion Cookbook thực hiện, dùng cùng giấy phép với bản gốc. Khi có chỗ khác nhau, bản gốc là chuẩn.",
    plNoVi: "Chưa có bản tiếng Việt.", plFrom: "Từ", plAuthor: "Tác giả", plLicense: "Giấy phép", plOriginal: "Xem bản gốc và video", plLicenseText: "Toàn văn giấy phép", plSourceF: "Nguồn",
    langNames: { en: "tiếng Anh", pt: "tiếng Bồ Đào Nha", ja: "tiếng Nhật", ko: "tiếng Hàn", zh: "tiếng Trung", vi: "tiếng Việt" },
    cautions: { account: "cần tài khoản", cloud: "chạy trên máy chủ của hãng", credits: "tốn credit", "paid-app": "cần phần mềm trả phí", "writes-app": "sửa trực tiếp dự án trong app", "runs-code": "chạy được mã tuỳ ý", telemetry: "gửi telemetry, tắt được", "edits-config": "tự sửa cấu hình MCP của agent", "curl-sh": "cài bằng curl | sh", "name-clash": "trùng tên với server khác", "bundles-others": "chứa bản chép skill của người khác", copyleft: "giấy phép copyleft" },
  },
  en: {
    skills: "Motion skills", prompts: "Motion prompt collections", recipes: "Recipes with demos", navSkills: "Skills", navPrompts: "Collections", navCompare: "Compare",
    skillsLead: "Skills, plugins and MCP servers for motion, animation and video made with code, for Claude, Codex, Gemini and Cursor. Strongest first: engine vendors' own, then by GitHub stars and installs.",
    promptsLead: "Galleries, GitHub repos and collections of prompts for AI-made motion graphics, product launch videos, kinetic type and UI animation.",
    recipesLead: "Recipes written by Motion Cookbook: each has Vietnamese and English demos rendered from code, checked on every build, installable with one command.",
    linksOnly: "Motion Cookbook only links to these items and writes its own descriptions; their content belongs to their authors. Stars and update dates come from GitHub on the check date.",
    kind: "Kind", agent: "Agent", engine: "Engine", focus: "Good for", license: "Licence", price: "Price",
    official: "official", stars: "stars", installs: "installs", updated: "updated", checked: "checked", open: "Open", repo: "Source", install: "Install",
    seeAll: (n, what) => `See all ${n} ${what}`, items: "items", none: "No items match.",
    licenseGroups: { permissive: "Open (MIT, Apache, CC0…)", copyleft: "Copyleft (GPL, AGPL…)", none: "No licence stated", other: "Other / own terms" },
    prices: { free: "Free", freemium: "Has paid tier", paid: "Paid" },
    kinds: { skill: "skill", "skill-pack": "skill pack", plugin: "plugin", toolkit: "toolkit", extension: "extension", rules: "rules", mcp: "MCP", gallery: "video gallery", "prompt-repo": "GitHub repo", "awesome-list": "awesome list", "template-pack": "template pack", marketplace: "marketplace", newsletter: "newsletter", showcase: "showcase" },
    noLicense: "No licence in the repo: read and learn, but don't copy code without asking the author.",
    pl: "Motion prompt library", navPl: "Prompts", plDoor: "openly licensed prompts",
    plLead: "Openly licensed motion prompts (CC0, MIT, Apache, CC BY) gathered from other collections. Each prompt names its source, author and licence; Vietnamese translations carry the original's licence.",
    plViCount: (n, all) => `${n} of ${all} prompts have a full Vietnamese translation; the rest have Vietnamese titles and summaries.`,
    plVi: "Vietnamese prompt", plOrig: "Original", plCode: "Code that comes with it", plSource: "Source and licence", plTranslated: "Vietnamese translation by Motion Cookbook, under the same licence as the original. Where they differ, the original wins.",
    plNoVi: "No Vietnamese translation yet.", plFrom: "From", plAuthor: "Author", plLicense: "Licence", plOriginal: "See the original and its video", plLicenseText: "Full licence text", plSourceF: "Source",
    langNames: { en: "English", pt: "Portuguese", ja: "Japanese", ko: "Korean", zh: "Chinese", vi: "Vietnamese" },
    cautions: { account: "needs an account", cloud: "runs on the vendor's servers", credits: "uses credits", "paid-app": "needs paid software", "writes-app": "edits live projects in the app", "runs-code": "can run arbitrary code", telemetry: "sends telemetry, can opt out", "edits-config": "edits the agent's MCP config", "curl-sh": "installs with curl | sh", "name-clash": "name clashes with another server", "bundles-others": "bundles copies of others' skills", copyleft: "copyleft licence" },
  },
};
// Search ignores case and Vietnamese marks ("so" finds "số"); the page script folds the query the same way.
const fold = (x) => String(x).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
const pageUrl = (lang, id) => (lang === "vi" ? (id ? `/e/${id}/` : "/") : id ? `/en/e/${id}/` : "/en/");

// ---------- load ----------
function promptSections(md) {
  const vi = md.split(/^## Tiếng Việt\s*$/m)[1]?.split(/^## English\s*$/m)[0]?.trim() ?? "";
  const en = md.split(/^## English\s*$/m)[1]?.trim() ?? "";
  return { vi, en };
}
function walk(dir, base = dir) {
  const out = [];
  for (const f of readdirSync(dir).sort()) {
    if (f.startsWith(".") || f === "node_modules" || f === "renders") continue;
    const p = join(dir, f);
    if (statSync(p).isDirectory()) out.push(...walk(p, base));
    else out.push(relative(base, p));
  }
  return out;
}

const entries = [];
for (const id of listEntries()) {
  const dir = join(ROOT, "entries", id);
  if (!existsSync(join(dir, "entry.json"))) { console.warn(`skip ${id}: no entry.json`); continue; }
  const e = read(join(dir, "entry.json"));
  const v = existsSync(join(dir, "verification.json")) ? read(join(dir, "verification.json")) : null;
  // reviews.json (repo root) records which entries a person has reviewed the copy of: { "<id>": { "date": "YYYY-MM-DD" } }.
  if (v) v.human_review = Boolean(REVIEWS[id]);
  const rendered = LANGS.every((l) => existsSync(join(DIST, id, `${id}-${l}.mp4`)));
  if (!v || v.status !== "ok" || !rendered) { console.warn(`skip ${id}: not built ok (status ${v?.status ?? "none"})`); continue; }
  entries.push({ e, v, dir, prompt: promptSections(readFileSync(join(dir, "prompt.md"), "utf8")), demoFiles: e.engine === "fframes" ? fframes.crateFiles(join(dir, "demo")) : walk(join(dir, "demo")), report: existsSync(join(DIST, id, "report.json")) ? read(join(DIST, id, "report.json")) : null });
}
entries.sort((a, b) => a.e.id.localeCompare(b.e.id));

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

const REMOTION_LICENSE_URL = "https://www.remotion.dev/docs/license";
const FFRAMES_URL = "https://github.com/dmtrKovalenko/fframes";
const FFRAMES_LICENSE_URL = `${FFRAMES_URL}/blob/main/LICENSE.txt`;
/** System libraries FFmpeg links against, per OS (fframes README). Rust itself: https://rustup.rs */
const FFRAMES_PREREQS = {
  rust: "https://rustup.rs",
  macos: "brew install pkg-config ffmpeg x264 x265 opus nasm ninja",
  debian: "sudo apt-get install -y yasm nasm ffmpeg libx264-dev libx265-dev libopus-dev libclang-dev clang ninja-build libvpx-dev libasound2-dev libfreetype-dev libfontconfig1-dev mesa-vulkan-drivers libvulkan1",
  arch: "sudo pacman -S ninja yasm nasm ffmpeg x264 x265 opus clang",
};
function remotionReadme(e, file) {
  return `# ${e.title.en}

${e.summary.en}

    npm install
    npx remotion studio                                   # preview, edit props
    npx remotion render ${e.id} out/${e.id}.mp4           # Vietnamese (default props)
    npx remotion render ${e.id} out/${e.id}-en.mp4 --props='{"lang":"en"}'

The component is src/${file}: its props are the variables, other text is in its COPY table.
To use it in another Remotion project instead: npx remotion elements use ${abs(pageUrl("en", e.id))} --composition <YourComposition>

Licence: this code is ${e.license}. Remotion itself has its own licence (free for individuals, organisations of up to 3 people and non-profits; companies of 4 or more need a Company License): ${REMOTION_LICENSE_URL}
Page: ${abs(pageUrl("en", e.id))}
`;
}

// ---------- per-entry artifacts ----------
const iso = (s) => `PT${Math.round(s * 10) / 10}S`;
const durationBucket = (s) => (s <= 5 ? "short" : s <= 8 ? "medium" : "long");
for (const x of entries) {
  const { e } = x;
  const id = e.id;
  const demo = join(x.dir, "demo");
  // media
  for (const l of LANGS) {
    for (const f of [`${id}-${l}.mp4`, `poster-${l}.jpg`, `contact-${l}.jpg`]) cpSync(join(DIST, id, f), join(OUT, "media", id, f));
  }
  // exact source, browsable
  for (const f of x.demoFiles) cpSync(join(demo, f), join(OUT, "src", id, "demo", f));
  for (const f of ["entry.json", "prompt.md", "NOTICE.md", "verification.json"]) if (existsSync(join(x.dir, f))) cpSync(join(x.dir, f), join(OUT, "src", id, f));
  if (existsSync(join(x.dir, "upstream"))) cpSync(join(x.dir, "upstream"), join(OUT, "src", id, "upstream"), { recursive: true });
  // zip: the demo as a runnable project, plus licence notes
  const stage = join(DIST, ".zip", id);
  rmSync(stage, { recursive: true, force: true });
  if (e.engine === "remotion") {
    for (const [rel, text] of Object.entries(remotion.projectFiles(e, demo))) { mkdirSync(dirname(join(stage, rel)), { recursive: true }); writeFileSync(join(stage, rel), text); }
    if (existsSync(join(demo, "public"))) cpSync(join(demo, "public"), join(stage, "public"), { recursive: true });
    writeFileSync(join(stage, "README.md"), remotionReadme(e, remotion.readComponent(demo).file));
  } else if (e.engine === "fframes") {
    // The crate as it is in git (no build output), its .gitignore, and a README with prerequisites.
    for (const f of [...x.demoFiles, ".gitignore"]) if (existsSync(join(demo, f))) { mkdirSync(dirname(join(stage, f)), { recursive: true }); cpSync(join(demo, f), join(stage, f)); }
    writeFileSync(join(stage, "README.md"), fframes.readme(e, fframes.readCrate(demo), abs(pageUrl("en", e.id))));
  } else cpSync(demo, stage,{ recursive: true, filter: (p) => !/[/\\](\.hyperframes|renders|node_modules)$/.test(p) });
  for (const f of ["prompt.md", "NOTICE.md"]) if (existsSync(join(x.dir, f))) cpSync(join(x.dir, f), join(stage, f));
  if (existsSync(join(x.dir, "upstream"))) cpSync(join(x.dir, "upstream"), join(stage, "upstream"), { recursive: true });
  mkdirSync(join(OUT, "dl"), { recursive: true });
  const z = spawnSync("zip", ["-qrX", join(OUT, "dl", `${id}.zip`), "."], { cwd: stage });
  if (z.status !== 0) throw new Error(`zip ${id}: ${z.stderr}`);
  rmSync(join(DIST, ".zip"), { recursive: true, force: true });
  if (e.engine === "remotion") {
    // Remotion Element: the payload is embedded in the entry pages and served as JSON for `elements use`.
    // Files in demo/public are served next to the payload; `elements use` downloads them into public/.
    for (const rel of remotion.publicFiles(demo)) cpSync(join(demo, "public", rel), join(OUT, "r", "elements", "assets", rel));
    x.element = remotion.elementPayload(e, demo, (rel) => abs(`/r/elements/assets/${rel}`));
    write(`r/elements/${id}.json`, JSON.stringify(x.element.payload) + "\n");
    x.sourceLines = readFileSync(join(demo, x.element.file), "utf8").split("\n").length;
    continue;
  }
  if (e.engine === "fframes") {
    // No registry item: an fframes entry is a standalone crate. The video's code is src/lib.rs.
    x.sourceLines = readFileSync(join(demo, "src", "lib.rs"), "utf8").split("\n").length;
    continue;
  }
  x.sourceLines = readFileSync(join(demo, "index.html"), "utf8").split("\n").length;
  // registry block
  const rdir = join(OUT, "r", "blocks", id);
  mkdirSync(rdir, { recursive: true });
  writeFileSync(join(rdir, `${id}.html`), blockHtml(id, demo));
  const assets = assetFiles(demo);
  for (const rel of assets) cpSync(join(demo, rel), join(rdir, rel));
  const item = {
    $schema: "https://hyperframes.heygen.com/schema/registry-item.json",
    name: id,
    type: "hyperframes:block",
    title: e.title.en,
    description: e.summary.en,
    tags: [...new Set([...e.video_type, ...e.tags])],
    dimensions: { width: e.format.width, height: e.format.height },
    duration: e.format.duration_s,
    files: [
      { path: `${id}.html`, target: `compositions/${id}.html`, type: "hyperframes:composition" },
      ...assets.map((rel) => ({ path: rel, target: rel, type: "hyperframes:asset" })),
    ],
    variables: declaredVariables(demo),
    preview: { video: abs(`/media/${id}/${id}-en.mp4`), poster: abs(`/media/${id}/poster-en.jpg`) },
    author: "motion-cookbook",
    license: e.license,
  };
  writeFileSync(join(rdir, "registry-item.json"), JSON.stringify(item, null, 2) + "\n");
  x.item = item;
}
// Starter: an empty host project for composing several entries into one video.
{
  const st = join(DIST, ".starter");
  rmSync(st, { recursive: true, force: true });
  mkdirSync(st, { recursive: true });
  writeFileSync(join(st, "hyperframes.json"), JSON.stringify({ $schema: "https://hyperframes.heygen.com/schema/hyperframes.json", registry: abs("/r"), paths: { blocks: "compositions", components: "compositions/components", assets: "assets" } }, null, 2) + "\n");
  writeFileSync(join(st, "package.json"), JSON.stringify({ name: "my-video", private: true, type: "module", scripts: { dev: `npx --yes ${HF} preview`, check: `npx --yes ${HF} check`, render: `npx --yes ${HF} render -o renders/video.mp4` } }, null, 2) + "\n");
  writeFileSync(join(st, "index.html"), STARTER_HTML);
  writeFileSync(join(st, "README.md"), STARTER_README);
  const z = spawnSync("zip", ["-qrX", join(OUT, "dl", "starter.zip"), "."], { cwd: st });
  if (z.status !== 0) throw new Error(`zip starter: ${z.stderr}`);
  rmSync(st, { recursive: true, force: true });
}
write("r/registry.json", JSON.stringify({
  $schema: "https://hyperframes.heygen.com/schema/registry.json",
  name: "motion-cookbook",
  homepage: abs("/"),
  items: entries.filter((x) => x.e.engine === "hyperframes").map((x) => ({ name: x.e.id, type: "hyperframes:block" })),
}, null, 2) + "\n");

// ---------- public JSON ----------
function install(x) {
  const id = x.e.id;
  const defaults = Object.fromEntries(x.e.variables.map((v) => [v.id, v.default]));
  if (x.e.engine === "remotion") {
    const page = abs(pageUrl("en", id));
    const attrs = Object.entries({ ...defaults, lang: "en" }).map(([k, val]) => `${k}=${typeof val === "string" ? JSON.stringify(val) : `{${JSON.stringify(val)}}`}`).join(" ");
    return {
      element_page: page,
      element_json: abs(`/r/elements/${id}.json`),
      use: `npx remotion elements use ${page} --composition <YourComposition> --yes`,
      dry_run: `npx remotion elements use ${page} --composition <YourComposition> --dry-run`,
      component: x.element.component,
      jsx: `<${x.element.component} ${attrs} />`,
      zip: abs(`/dl/${id}.zip`),
      zip_steps: [`curl -fLO ${abs(`/dl/${id}.zip`)}`, `unzip ${id}.zip -d ${id}`, `cd ${id}`, "npm install", "npx remotion studio", `npx remotion render ${id} out/${id}-en.mp4 --props='{"lang":"en"}'`],
      engine_license: { name: "Remotion License", url: REMOTION_LICENSE_URL, note: "Free for individuals, organisations of up to 3 people and non-profits; companies of 4 or more need a Company License." },
      files: x.demoFiles.map((f) => ({ path: `demo/${f}`, url: abs(`/src/${id}/demo/${f}`) })),
    };
  }
  if (x.e.engine === "fframes") {
    const flags = (values) => Object.entries(values).map(([k, val]) => `--${k} ${/^[\w.-]+$/.test(String(val)) ? val : JSON.stringify(String(val))}`).join(" ");
    return {
      crate: id,
      zip: abs(`/dl/${id}.zip`),
      prerequisites: FFRAMES_PREREQS,
      zip_steps: [`curl -fLO ${abs(`/dl/${id}.zip`)}`, `unzip ${id}.zip -d ${id}`, `cd ${id}`, `cargo run --release -- render --lang vi -o ${id}-vi.mp4`, `cargo run --release -- render --lang en -o ${id}-en.mp4`, "cargo run --release -- preview"],
      render: `cargo run --release -- render ${flags({ ...defaults, lang: "en" })} -o ${id}-en.mp4`,
      flags: x.e.variables.map((v) => `--${v.id}`),
      engine_license: { name: "MIT", url: FFRAMES_LICENSE_URL, note: "fframes is MIT licensed." },
      files: x.demoFiles.map((f) => ({ path: `demo/${f}`, url: abs(`/src/${id}/demo/${f}`) })),
    };
  }
  return {
    registry: abs("/r"),
    hyperframes_json: { registry: abs("/r") },
    add: `npx --yes ${HF} add ${id} --no-clipboard`,
    mount_snippet: mountSnippet(x.e, { ...defaults, lang: "en" }),
    zip: abs(`/dl/${id}.zip`),
    zip_steps: [`curl -fLO ${abs(`/dl/${id}.zip`)}`, `unzip ${id}.zip -d ${id}`, `cd ${id}`, `npx --yes ${HF} preview`, `npx --yes ${HF} render --strict-variables --variables '{"lang":"en"}' -o ${id}-en.mp4`],
    files: x.demoFiles.map((f) => ({ path: `demo/${f}`, url: abs(`/src/${id}/demo/${f}`) })),
  };
}
function apiEntry(x) {
  const { e, v } = x;
  return {
    id: e.id,
    url: { vi: abs(pageUrl("vi", e.id)), en: abs(pageUrl("en", e.id)) },
    kind: e.kind, status: e.status, title: e.title, summary: e.summary, about: e.about,
    good_fit: e.good_fit, not_for: e.not_for, you_bring: e.you_bring, tags: e.tags, video_type: e.video_type,
    engine: e.engine, engine_version: e.engine_version, engine_reason: e.engine_reason, libraries: e.libraries,
    same_brief: sameBrief(e.id),
    format: e.format, languages: e.languages, variables: e.variables, beats: e.beats, swaps: e.swaps,
    preview: Object.fromEntries(LANGS.map((l) => [l, { video: abs(`/media/${e.id}/${e.id}-${l}.mp4`), poster: abs(`/media/${e.id}/poster-${l}.jpg`), contact_sheet: abs(`/media/${e.id}/contact-${l}.jpg`) }])),
    prompt: { kind: e.prompt.kind, vi: x.prompt.vi, en: x.prompt.en, url: abs(`/src/${e.id}/prompt.md`) },
    install: install(x),
    relationship: e.relationship, license: e.license, asset_licenses: e.asset_licenses, upstream: e.upstream ?? null, attribution: e.attribution ?? null,
    made_by: e.made_by, known_issues: e.known_issues ?? null,
    verification: v,
  };
}
/** Ids of entries that render the same brief on another engine (same_brief_as, either direction). */
function sameBrief(id) {
  const me = entries.find((x) => x.e.id === id)?.e;
  const root = me?.same_brief_as ?? id;
  return entries.filter((x) => x.e.id !== id && (x.e.id === root || x.e.same_brief_as === root)).map((x) => x.e.id);
}
const api = entries.map(apiEntry);
for (const a of api) write(`api/entries/${a.id}.json`, JSON.stringify(a, null, 2) + "\n");
const byId = Object.fromEntries(entries.map((x) => [x.e.id, x]));
const compareUrl = (lang) => (lang === "vi" ? "/compare/" : "/en/compare/");
/** Groups of entries with the same brief, the HyperFrames original first. */
const pairs = api.filter((a) => a.same_brief.length && !byId[a.id].e.same_brief_as).map((a) => [a.id, ...a.same_brief]);
const elementsUrl = (lang) => (lang === "vi" ? "/elements/" : "/en/elements/");
const relements = api.filter((a) => a.engine === "remotion");
const DIR = loadDirectory(ROOT);
if (DIR.errors.length) { console.error(DIR.errors.join("\n")); process.exit(1); }
const dirUrl = (lang, kind) => (lang === "vi" ? `/${kind}/` : `/en/${kind}/`);
const KINDS = ["skills", "prompts"];
// Strongest first: vendor-made, then featured, then GitHub stars / skills.sh installs.
// Skills: vendor-made first. Prompt collections: the hand-picked featured ones first (vendor registries are not prompt collections first and foremost).
const score = (d) => (d.featured ? 4e9 - d.featured * 1e7 : (d.official ? 1e9 : 0) + (d.stars || 0) + (d.installs || 0) / 5);
for (const k of KINDS) DIR[k].sort((a, b) => score(b) - score(a) || a.name.localeCompare(b.name));
const PL = loadPromptLibrary(ROOT);
if (PL.errors.length) { console.error(PL.errors.join("\n")); process.exit(1); }
{
  const rank = (id) => PL.sources.find((x) => x.id === id)?.rank ?? 99;
  PL.sources.sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99));
  PL.items.sort((a, b) => rank(a.source) - rank(b.source));
}
const plUrl = (lang) => (lang === "vi" ? "/prompt-library/" : "/en/prompt-library/");
const pUrl = (lang, id) => (lang === "vi" ? `/p/${id}/` : `/en/p/${id}/`);
const plSource = Object.fromEntries(PL.sources.map((x) => [x.id, x]));
const plIndex = (it) => ({ id: it.id, title: it.title, summary: it.summary, source: it.source, license: it.license || plSource[it.source].license, lang: it.prompt.lang, has_vi: Boolean(it.prompt.vi), engines: it.engines, focus: it.focus, tags: it.tags || [], url: abs(pUrl("en", it.id)), json: abs(`/api/prompt-library/${it.id}.json`), source_url: it.source_url });
if (PL.items.length) {
  write("api/prompt-library.json", JSON.stringify({ name: `${config.name.en}: motion prompt library`, url: abs(plUrl("en")), note: "Openly licensed prompts imported from other collections, each with its source link and licence; Vietnamese translations by Motion Cookbook under the same licence as the original.", sources: PL.sources.map(({ notes, ...x }) => x), count: PL.items.length, items: PL.items.map(plIndex) }, null, 2) + "\n");
  for (const it of PL.items) write(`api/prompt-library/${it.id}.json`, JSON.stringify({ ...it, license: it.license || plSource[it.source].license, attribution: plSource[it.source].attribution, source_info: { name: plSource[it.source].name, url: plSource[it.source].url, license_url: plSource[it.source].license_url } }, null, 2) + "\n");
  if (existsSync(join(ROOT, "prompt-library", "licenses"))) cpSync(join(ROOT, "prompt-library", "licenses"), join(OUT, "prompt-library", "licenses"), { recursive: true });
}
const dirApi = (d) => ({ ...d, license_group: licenseGroup(d.license) });
for (const k of KINDS) write(`api/${k}.json`, JSON.stringify({ name: `${config.name.en}: ${k === "skills" ? "motion skills" : "motion prompt collections"}`, url: abs(dirUrl("en", k)), note: "Third-party items. Motion Cookbook links to them and describes them in its own words; their content belongs to their authors.", count: DIR[k].length, items: DIR[k].map(dirApi) }, null, 2) + "\n");
// Remotion Element library: a gallery page without payloads (per Remotion's docs) and a Markdown index for agents.
if (relements.length) write("elements/llms.txt", `# ${config.name.en}: Remotion Elements

> ${relements.length} Remotion Elements for product videos. Every one renders in Vietnamese and English (the \`lang\` prop), is checked on every build, and has a HyperFrames twin. Code ${[...new Set(relements.map((a) => a.license))].join(", ")}; Remotion itself needs a Company License for companies of 4 or more people (${REMOTION_LICENSE_URL}).

Add the library to Remotion Studio: \`npx remotion elements add-library ${abs("/en/elements/")}\`
Install one Element: \`npx remotion elements use <Element page> --composition <YourComposition>\`

${relements.map((a) => `- [${a.title.en}](${abs(`/install/${a.id}.md`)}): ${a.summary.en}\n  Element page: ${abs(pageUrl("en", a.id))}`).join("\n")}
`);
write("api/catalog.json", JSON.stringify({
  name: "motion-cookbook", url: abs("/"), generated_at: new Date().toISOString(), count: api.length,
  endpoints: { entry: abs("/api/entries/{id}.json"), registry: abs("/r/registry.json"), remotion_element: abs("/r/elements/{id}.json"), install: abs("/install/{id}.md"), llms: abs("/llms.txt") },
  items: api.map((a) => ({ id: a.id, url: a.url, kind: a.kind, title: a.title, summary: a.summary, video_type: a.video_type, tags: a.tags, engine: a.engine, engine_version: a.engine_version, same_brief: a.same_brief, format: a.format, languages: a.languages, license: a.license, relationship: a.relationship, poster: a.preview.en.poster, entry_json: abs(`/api/entries/${a.id}.json`), install_md: abs(`/install/${a.id}.md`), checked_at: a.verification?.checked_at, status: a.verification?.status })),
}, null, 2) + "\n");

// ---------- install.md + llms ----------
function installMd(a) {
  return `# ${a.title.en} (\`${a.id}\`)

${a.summary.en}

- Page: ${a.url.en} (Tiếng Việt: ${a.url.vi})
- Engine: ${a.engine} ${a.engine_version}${a.libraries.length ? ` · ${a.libraries.join(", ")}` : ""}
- Format: ${a.format.width}×${a.format.height}, ${a.format.fps} fps, ${a.format.duration_s} s
- Languages: ${a.languages.join(", ")} (switch with the \`lang\` variable)
- Licence: ${a.license}${a.relationship !== "original" ? ` · ${a.relationship} from ${a.upstream?.url ?? ""}` : ""}
- Preview: ${a.preview.en.video}
- Verified ${a.verification?.checked_at}: ${a.verification?.check_tool ?? "hyperframes check"} ${a.verification?.check?.ok ? "ok" : "failed"}, render vi/en ok, clip probe ${probeText(a.verification, "clip_probe")}, mount probe ${probeText(a.verification, "mount_probe")}${a.same_brief.length ? `\n- Same brief on another engine: ${a.same_brief.map((o) => abs(`/install/${o}.md`)).join(", ")}` : ""}
${a.engine === "remotion" ? remotionInstallMd(a) : a.engine === "fframes" ? fframesInstallMd(a) : hyperframesInstallMd(a)}
## Beats

${a.beats.map((b) => `- ${b.at} s: ${b.en}`).join("\n")}

## Remix prompt (makes something like it; the files above are the exact version)

${a.prompt.en}

## Files

${a.install.files.map((f) => `- ${f.url}`).join("\n")}
`;
}
function remotionInstallMd(a) {
  const vars = a.variables.map((v) => `| \`${v.id}\` | ${v.type}${v.options ? ` (${v.options.join(", ")})` : ""} | \`${JSON.stringify(v.default)}\` | ${v.label.en} |`).join("\n");
  return `
Licence note: the code is ${a.license}, but it runs on Remotion, which has its own licence: free for individuals, organisations of up to 3 people and non-profits; companies of 4 or more need a Company License (${a.install.engine_license.url}).

## Option A: add it to a Remotion project as an Element

Needs Remotion 4.0.542 or later. Preview first, then install:

\`\`\`bash
${a.install.dry_run}
${a.install.use}
\`\`\`

It writes \`${a.id}.element.tsx\` next to the composition's component, installs missing packages (${a.libraries.join(", ") || "none"}) and inserts the Element at frame 0 in a \`<Sequence>\`. The payload is embedded in ${a.install.element_page} and also served at ${a.install.element_json}. Then set the props:

\`\`\`tsx
${a.install.jsx}
\`\`\`

## Option B: download the standalone project

\`\`\`bash
${a.install.zip_steps.join("\n")}
\`\`\`

## Props

| Prop | Type | Default | Meaning |
|---|---|---|---|
${vars}

Other text lives in the \`const COPY = { vi: {...}, en: {...} }\` table at the top of the component file: edit both languages there. The exit is timed from the end of the Sequence, so a longer Sequence holds the scene longer.
`;
}
/** A probe result for text: "12 px", or "not applicable (reason)" for engines it does not apply to. */
function probeText(v, key) {
  const na = v?.probes_not_applicable?.[key];
  return na ? `not applicable (${na.replace(/\.$/, "")})` : `${v?.[`${key}_strong_pixels`]} px`;
}
function fframesInstallMd(a) {
  const vars = a.variables.map((v) => `| \`--${v.id}\` | ${v.type}${v.options ? ` (${v.options.join(", ")})` : ""} | \`${JSON.stringify(v.default)}\` | ${v.label.en} |`).join("\n");
  const p = a.install.prerequisites;
  return `
A Rust crate for fframes ${a.engine_version} (${FFRAMES_URL}, MIT). It renders with Skia on the GPU (Metal on macOS, Vulkan on Linux) and encodes H.264 with FFmpeg; there is no block or component to mount in another project.

## Prerequisites

Rust (${p.rust}), then the system libraries FFmpeg links against:

\`\`\`bash
# macOS
${p.macos}
# Debian / Ubuntu (24.04: run cargo with FFMPEG_FORCE_BUILD=1)
${p.debian}
# Arch
${p.arch}
\`\`\`

The first build downloads prebuilt Skia and FFmpeg libraries (macOS and Linux, arm64 and x86_64) and takes a few minutes; later builds take seconds.

## Download, render, preview

\`\`\`bash
${a.install.zip_steps.join("\n")}
\`\`\`

\`preview\` opens a real-time window; right-click the picture to leave a review comment (\`preview --json\` prints each one as a JSON line for an agent). \`cargo run --release -- inspect\` reports missing fonts, font fallbacks and clipped text without rendering.

With your own values:

\`\`\`bash
${a.install.render}
\`\`\`

## Flags

| Flag | Type | Default | Meaning |
|---|---|---|---|
${vars}

Other text lives in the \`VI\` and \`EN\` copy tables in \`src/lib.rs\`: edit both languages there. Fonts are the TTF files in \`media/\`.
`;
}
function hyperframesInstallMd(a) {
  const vars = a.variables.map((v) => `| \`${v.id}\` | ${v.type}${v.options ? ` (${v.options.join(", ")})` : ""} | \`${JSON.stringify(v.default)}\` | ${v.label.en} |`).join("\n");
  return `
## Option A: add it to a HyperFrames project

No project yet, or putting several entries in one video: start from ${abs("/dl/starter.zip")}. It has the registry set and an empty root composition that explains where scenes go.

1. In the project's \`hyperframes.json\`, set \`"registry": "${a.install.registry}"\`. The field takes one registry; set it back to \`https://raw.githubusercontent.com/heygen-com/hyperframes/main/registry\` for HeyGen's own blocks.
2. Run \`${a.install.add}\`. It writes \`compositions/${a.id}.html\` and the files under \`assets/\`.
3. Mount it inside your root composition and set the variables you need:

\`\`\`html
${a.install.mount_snippet}
\`\`\`

## Option B: download the standalone project

\`\`\`bash
${a.install.zip_steps.join("\n")}
\`\`\`

## Variables

| Variable | Type | Default | Meaning |
|---|---|---|---|
${vars}

Other text lives in the \`const COPY = { vi: {...}, en: {...} }\` table in the composition's script: edit both languages there. Render with \`--strict-variables\` so an unknown variable fails instead of being ignored.
`;
}
for (const a of api) write(`install/${a.id}.md`, installMd(a));

write("llms.txt", `# ${config.name.en}

> ${config.tagline.en} Every entry renders in Vietnamese and English from one composition (HyperFrames, or Remotion or fframes for entries marked so), and is checked on every build (layout or strict types or fframes inspect, baseline frames, cut-diacritic probe, mounted-block probe; the two probes do not apply to fframes and say so). Some briefs exist on several engines: see "same_brief" in the JSON and ${abs("/en/compare/")}.

How to use it as an agent:
- List entries: ${abs("/api/catalog.json")}
- One entry, with install steps, variables, beats and the remix prompt: ${abs("/api/entries/{id}.json")} or ${abs("/install/{id}.md")}
- Install into a HyperFrames project: set \`"registry": "${abs("/r")}"\` in hyperframes.json, then \`npx --yes ${HF} add <id> --no-clipboard\`
- No project yet, or several scenes in one video: start from ${abs("/dl/starter.zip")} (registry preset, root composition with instructions), add each entry, and paste its mount snippet with its own data-start
- Remotion Element library: ${abs("/en/elements/")} (Markdown index ${abs("/elements/llms.txt")}); add it to Remotion Studio with \`npx remotion elements add-library ${abs("/en/elements/")}\`
- Remotion entries (engine "remotion"): \`npx remotion elements use ${abs("/en/e/{id}/")} --composition <YourComposition>\` installs the component as a Remotion Element (Remotion ≥ 4.0.542). Remotion has its own licence: companies of 4 or more people need a Company License (${REMOTION_LICENSE_URL}).
- fframes entries (engine "fframes", Rust, MIT): ${abs("/dl/{id}.zip")} is a Rust crate. Install Rust and the FFmpeg system libraries (\`${FFRAMES_PREREQS.macos}\` on macOS; Linux lines in install/{id}.md), then \`cargo run --release -- render --lang vi -o out.mp4\` or \`cargo run --release -- preview\`. The entry's variables are command-line flags (\`--lang\`, \`--product\`, ...).
- One entry as a standalone video: ${abs("/dl/{id}.zip")} (HyperFrames project, a Remotion project: npm install, then npx remotion render, or an fframes crate: cargo run --release -- render)
- Everything in one file: ${abs("/llms-full.txt")}

## Prompt library (openly licensed, with Vietnamese translations)

- ${PL.items.length} motion prompts from ${PL.sources.length} openly licensed collections (${PL.sources.map((x) => `${x.name}, ${x.license}`).join("; ")}), each with its original text, a Vietnamese translation and its source link: ${abs(plUrl("en"))}; index JSON ${abs("/api/prompt-library.json")}; one prompt ${abs("/api/prompt-library/{id}.json")}

## Directory (third-party, links only)

- Motion skills, plugins and MCP servers for coding agents (${DIR.skills.length}): ${abs(dirUrl("en", "skills"))}, JSON ${abs("/api/skills.json")}
- Motion prompt collections and galleries (${DIR.prompts.length}): ${abs(dirUrl("en", "prompts"))}, JSON ${abs("/api/prompts.json")}

${DIR.skills.map((d) => `- [${d.name}](${d.url}) (skill; ${d.agents.join(", ")}; ${d.engines.join(", ")}; ${d.license})${d.install ? `: \`${d.install}\`` : ""}. ${d.summary.en}`).join("\n")}
${DIR.prompts.map((d) => `- [${d.name}](${d.url}) (prompt collection; ${d.size || ""}; ${d.license}). ${d.summary.en}`).join("\n")}

## Entries

${api.map((a) => `- [${a.title.en}](${abs(`/install/${a.id}.md`)}): ${a.summary.en} (${a.engine}; ${a.video_type.join(", ")}; ${a.format.width}×${a.format.height}, ${a.format.duration_s} s; ${a.license})`).join("\n")}

## Optional

- [Vietnamese typography and block-safe rules](${config.repoUrl ? `${config.repoUrl}/blob/main/AUTHORING.md` : abs("/AUTHORING.md")})
- [HyperFrames registry index](${abs("/r/registry.json")})
`);
cpSync(join(ROOT, "AUTHORING.md"), join(OUT, "AUTHORING.md"));
cpSync(join(ROOT, "schema"), join(OUT, "schema"), { recursive: true });
write("llms-full.txt", `# ${config.name.en}: full text\n\n${config.tagline.en}\n\n` + api.map(installMd).join("\n---\n\n"));
write("robots.txt", `User-agent: *\nAllow: /\nSitemap: ${abs("/sitemap.xml")}\n`);
write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${LANGS.map((l) => `  <url><loc>${abs(pageUrl(l))}</loc>${LANGS.map((o) => `<xhtml:link rel="alternate" hreflang="${o}" href="${abs(pageUrl(o))}"/>`).join("")}</url>`).join("\n")}
${PL.items.length ? [plUrl, ...PL.items.map((it) => (l) => pUrl(l, it.id))].flatMap((u) => LANGS.map((l) => `  <url><loc>${abs(u(l))}</loc>${LANGS.map((o) => `<xhtml:link rel="alternate" hreflang="${o}" href="${abs(u(o))}"/>`).join("")}</url>`)).join("\n") : ""}
${KINDS.filter((k) => DIR[k].length).flatMap((k) => LANGS.map((l) => `  <url><loc>${abs(dirUrl(l, k))}</loc>${LANGS.map((o) => `<xhtml:link rel="alternate" hreflang="${o}" href="${abs(dirUrl(o, k))}"/>`).join("")}</url>`)).join("\n")}
${relements.length ? LANGS.map((l) => `  <url><loc>${abs(elementsUrl(l))}</loc>${LANGS.map((o) => `<xhtml:link rel="alternate" hreflang="${o}" href="${abs(elementsUrl(o))}"/>`).join("")}</url>`).join("\n") : ""}
${pairs.length ? LANGS.map((l) => `  <url><loc>${abs(compareUrl(l))}</loc>${LANGS.map((o) => `<xhtml:link rel="alternate" hreflang="${o}" href="${abs(compareUrl(o))}"/>`).join("")}</url>`).join("\n") : ""}
${api.flatMap((a) => LANGS.map((l) => `  <url><loc>${abs(pageUrl(l, a.id))}</loc>${LANGS.map((o) => `<xhtml:link rel="alternate" hreflang="${o}" href="${abs(pageUrl(o, a.id))}"/>`).join("")}
    <video:video><video:thumbnail_loc>${a.preview[l].poster}</video:thumbnail_loc><video:title>${esc(a.title[l])}</video:title><video:description>${esc(a.summary[l])}</video:description><video:content_loc>${a.preview[l].video}</video:content_loc><video:duration>${Math.round(a.format.duration_s)}</video:duration></video:video>
  </url>`)).join("\n")}
</urlset>
`);

// ---------- HTML ----------
const CSS = `
:root{--bg:#0d0f13;--panel:#15181e;--panel2:#1b1f27;--line:#272c36;--ink:#eef0f4;--muted:#9aa2b2;--soft:#c9cfda;--ok:#4cc38a;--accent:#ff8a3d;--radius:14px}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--ink);font:15.5px/1.55 "Be Vietnam Pro",system-ui,-apple-system,"Segoe UI",sans-serif}
a{color:var(--accent);text-decoration:none}a:hover{text-decoration:underline}
code,pre{font:13px/1.5 ui-monospace,SFMono-Regular,Menlo,monospace}
.wrap{max-width:1240px;margin:0 auto;padding:0 28px}
header.top{border-bottom:1px solid var(--line);background:rgba(13,15,19,.9);position:sticky;top:0;z-index:5;backdrop-filter:blur(8px)}
header.top .wrap{display:flex;align-items:center;gap:18px;height:60px}
.brand{font-weight:800;color:var(--ink);letter-spacing:-.01em;display:flex;align-items:center;gap:10px}
.brand i{width:22px;height:22px;border-radius:6px;background:var(--accent);display:inline-block}
.spacer{flex:1}.navlink{color:var(--muted);font-size:14px;white-space:nowrap}
.hero{padding:44px 0 18px}.hero h1{font-size:40px;line-height:1.15;margin:0 0 10px;letter-spacing:-.02em}.hero p{color:var(--soft);max-width:760px;margin:0;font-size:17px}
.toolbar{display:grid;grid-template-columns:minmax(220px,1.6fr) repeat(6,minmax(110px,1fr));gap:10px;padding:18px 0 8px}
.toolbar input,.toolbar select{width:100%;background:var(--panel);color:var(--ink);border:1px solid var(--line);border-radius:10px;padding:9px 12px;font:inherit;font-size:14px}
.toolbar label{display:flex;flex-direction:column;gap:4px;font-size:12px;color:var(--muted)}
.count{color:var(--muted);font-size:14px;padding:6px 0 14px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:18px;padding-bottom:60px}
.card{background:var(--panel);border:1px solid var(--line);border-radius:var(--radius);overflow:hidden;display:flex;flex-direction:column;color:inherit}
.card:hover{border-color:#3a4150;text-decoration:none}
[hidden]{display:none!important}
.thumb{position:relative;aspect-ratio:16/9;background:#000;overflow:hidden}
.thumb img,.thumb video{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
.thumb video{opacity:0;transition:opacity .2s}.card:hover .thumb video{opacity:1}
.card .body{padding:14px 16px 16px;display:flex;flex-direction:column;gap:6px}
.card h2{font-size:18px;margin:0}.card p{margin:0;color:var(--soft);font-size:14px}
.chips{display:flex;flex-wrap:wrap;gap:6px}.chip{font-size:12px;color:var(--muted);border:1px solid var(--line);border-radius:999px;padding:1px 9px;white-space:nowrap}
.chip.ok{color:var(--ok);border-color:rgba(76,195,138,.35)}
.empty{color:var(--muted);padding:40px 0;display:none}
footer{border-top:1px solid var(--line);color:var(--muted);font-size:13px;padding:22px 0 40px}
footer p{margin:4px 0}
/* entry page */
.crumbs{padding:22px 0 0;font-size:14px;color:var(--muted)}
.ehead{padding:10px 0 18px}.ehead h1{font-size:36px;margin:6px 0 8px;letter-spacing:-.02em}.ehead p{color:var(--soft);font-size:17px;margin:0 0 12px;max-width:820px}
.demos{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.demos.tall{grid-template-columns:repeat(2,minmax(0,330px));justify-content:center}
.demos figure{margin:0;background:#000;border-radius:12px;overflow:hidden;position:relative}
.demos video{width:100%;display:block}
.demos figcaption{position:absolute;top:10px;left:10px;font-size:11px;font-weight:700;letter-spacing:.08em;background:rgba(0,0,0,.65);padding:2px 7px;border-radius:5px}
.cols{display:grid;grid-template-columns:1fr 1fr 1fr;gap:14px;margin:22px 0}
.box{background:var(--panel);border:1px solid var(--line);border-radius:var(--radius);padding:16px 18px}
.box h3{margin:0 0 8px;font-size:13px;text-transform:uppercase;letter-spacing:.08em;color:var(--muted)}
.box ul{margin:0;padding-left:18px}.box li{margin:3px 0}
section.s{margin:30px 0}section.s>h2{font-size:22px;margin:0 0 12px;letter-spacing:-.01em}
.about{display:grid;grid-template-columns:1fr 1fr 1fr;gap:14px}.about p{margin:0;color:var(--soft)}
.beats{list-style:none;margin:0;padding:0;border-left:2px solid var(--line)}
.beats li{position:relative;padding:6px 0 6px 18px}.beats li::before{content:"";position:absolute;left:-6px;top:13px;width:10px;height:10px;border-radius:50%;background:var(--accent)}
.beats b{display:inline-block;min-width:54px;color:var(--ink);font-variant-numeric:tabular-nums}
.art{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.art .box{display:flex;flex-direction:column;gap:10px}
.art h3{font-size:16px;text-transform:none;letter-spacing:0;color:var(--ink);margin:0}
.muted{color:var(--muted);font-size:14px;margin:0}
pre{background:#0a0c10;border:1px solid var(--line);border-radius:10px;padding:12px 14px;overflow:auto;margin:0;white-space:pre-wrap;word-break:break-word;color:#dfe4ec}
.prompt pre{max-height:420px}
.copyrow{position:relative}.copybtn{position:absolute;top:8px;right:8px;background:var(--panel2);color:var(--ink);border:1px solid var(--line);border-radius:8px;padding:3px 10px;font:inherit;font-size:12px;cursor:pointer}
.files{columns:2;margin:0;padding-left:18px;font-size:13px}
table{border-collapse:collapse;width:100%;font-size:14px}th,td{text-align:left;padding:7px 10px;border-bottom:1px solid var(--line);vertical-align:top}th{color:var(--muted);font-weight:600}
dl.kv{display:grid;grid-template-columns:200px 1fr;gap:8px 14px;margin:0}dl.kv dt{color:var(--muted)}dl.kv dd{margin:0}
.btn{display:inline-block;background:var(--accent);color:#111;font-weight:700;border-radius:10px;padding:8px 14px}
.btn.ghost{background:transparent;color:var(--ink);border:1px solid var(--line)}
.brand{white-space:nowrap}
.chip.eng{color:var(--soft)}.chip.pair{color:var(--accent);border-color:rgba(255,138,61,.35)}
.lic{border-color:rgba(255,138,61,.45)}
.pair{display:grid;grid-template-columns:1fr 1fr;gap:12px}.pair figure{margin:0;background:#000;border-radius:12px;overflow:hidden;position:relative}.pair video{width:100%;display:block}
.pair figcaption{position:absolute;top:10px;left:10px;font-size:11px;font-weight:700;letter-spacing:.06em;background:rgba(0,0,0,.65);padding:2px 7px;border-radius:5px}
.pair.tall{grid-template-columns:repeat(2,minmax(0,330px));justify-content:center}
.pair.n3{grid-template-columns:repeat(3,minmax(0,1fr))}.pair.n3.tall{grid-template-columns:repeat(3,minmax(0,300px))}
.na{color:var(--muted)}
.cmp{margin:26px 0 40px}.cmp h2{font-size:22px;margin:0 0 10px}.cmp table{margin-top:10px}
.doors{display:flex;flex-wrap:wrap;gap:12px;margin:20px 0 4px}.door{display:flex;flex-direction:column;background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:12px 18px;color:var(--soft);min-width:190px}
.door b{font-size:28px;color:var(--ink);line-height:1.1}.door:hover{border-color:var(--accent);text-decoration:none}
.shead{display:flex;align-items:baseline;justify-content:space-between;gap:12px}.shead h2 a{color:var(--ink)}
.home-dir{margin:26px 0 10px}.home-dir .grid{padding-bottom:0;margin-top:12px}
.dgrid{grid-template-columns:repeat(auto-fill,minmax(360px,1fr))}
.dcard{background:var(--panel);border:1px solid var(--line);border-radius:var(--radius);display:flex;flex-direction:column}.dcard .body{padding:14px 16px 16px;display:flex;flex-direction:column;gap:7px}.dcard h2{font-size:18px;margin:0}.dcard p{margin:0;color:var(--soft);font-size:14px}
.dcard h2 a{color:var(--ink)}.dcard .by{color:var(--muted);font-size:13px}.dcard pre{font-size:12px;padding:9px 60px 9px 11px}
.pcard{color:inherit}.pcard:hover{border-color:#3a4150;text-decoration:none}.pcard h2{color:var(--ink)}
.tags{display:flex;flex-wrap:wrap;gap:4px}.tag{font-size:11.5px;color:var(--muted);background:var(--panel2);border-radius:6px;padding:0 7px}
.chip.warn{color:#e8b04a;border-color:rgba(232,176,74,.35)}.small{font-size:12.5px}.links{font-size:14px;margin-top:2px!important}
@media (max-width:600px){.navlink.machine{display:none}}
@media (max-width:900px){.toolbar{grid-template-columns:1fr 1fr}.cols,.about,.art,.pair,.pair.n3,.pair.n3.tall{grid-template-columns:1fr}.demos{grid-template-columns:1fr}.files{columns:1}dl.kv{grid-template-columns:1fr}.hero h1{font-size:30px}}
`;
write("assets/site.css", CSS);
write("assets/site.js", `
document.querySelectorAll("[data-copy]").forEach((b) => b.addEventListener("click", async () => {
  const t = document.getElementById(b.dataset.copy).innerText;
  try { await navigator.clipboard.writeText(t); const o = b.textContent; b.textContent = b.dataset.done; setTimeout(() => (b.textContent = o), 1400); } catch {}
}));
document.querySelectorAll(".card").forEach((c) => {
  const v = c.querySelector("video"); if (!v) return;
  c.addEventListener("mouseenter", () => { v.preload = "auto"; v.play().catch(() => {}); });
  c.addEventListener("mouseleave", () => { v.pause(); v.currentTime = 0; });
});
const q = document.getElementById("q");
if (q) {
  const sel = [...document.querySelectorAll("select[data-f]")];
  const cards = [...document.querySelectorAll(".card")];
  const count = document.getElementById("count"), empty = document.getElementById("empty");
  const apply = () => {
    const words = q.value.toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").replace(/đ/g, "d").split(/\\s+/).filter(Boolean);
    let n = 0;
    for (const c of cards) {
      let ok = words.every((w) => c.dataset.text.includes(w));
      for (const s of sel) if (s.value && !c.dataset[s.dataset.f].split(" ").includes(s.value)) ok = false;
      c.hidden = !ok; if (ok) n++;
    }
    count.textContent = n + " " + count.dataset.unit; empty.style.display = n ? "none" : "block";
    const p = new URLSearchParams(); if (q.value) p.set("q", q.value); for (const s of sel) if (s.value) p.set(s.dataset.f, s.value);
    history.replaceState(null, "", p.toString() ? "?" + p : location.pathname);
  };
  const init = new URLSearchParams(location.search); q.value = init.get("q") || ""; for (const s of sel) s.value = init.get(s.dataset.f) || "";
  q.addEventListener("input", apply); sel.forEach((s) => s.addEventListener("change", apply)); apply();
}
`);

const fontFace = `<link rel="preload" href="${href("/assets/fonts/be-vietnam-pro-vietnamese-400-normal.woff2")}" as="font" type="font/woff2" crossorigin>`;
mkdirSync(join(OUT, "assets/fonts"), { recursive: true });
// The site uses the woff2 subsets; the TTFs in shared/fonts are for fframes entries (media/).
for (const f of readdirSync(join(ROOT, "shared/fonts")).filter((f) => /\.(woff2|txt)$/.test(f))) cpSync(join(ROOT, "shared/fonts", f), join(OUT, "assets/fonts", f));
const faces = ["400", "600", "800"].flatMap((w) => [
  `@font-face{font-family:"Be Vietnam Pro";font-weight:${w};font-display:swap;src:url(${href(`/assets/fonts/be-vietnam-pro-latin-${w}-normal.woff2`)}) format("woff2");unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}`,
  `@font-face{font-family:"Be Vietnam Pro";font-weight:${w};font-display:swap;src:url(${href(`/assets/fonts/be-vietnam-pro-vietnamese-${w}-normal.woff2`)}) format("woff2");unicode-range:U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB}`,
]).join("");

function layout(lang, { title, description, path, alt, body, jsonld, image, head = "" }) {
  const t = T[lang];
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${abs(path)}">
${LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${abs(alt[l])}">`).join("\n")}
<meta property="og:site_name" content="${esc(config.name[lang])}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${abs(path)}">${image ? `<meta property="og:image" content="${image}">` : ""}
<link rel="alternate" type="text/plain" title="llms.txt" href="${href("/llms.txt")}">
${fontFace}
<style>${faces}</style>
<link rel="stylesheet" href="${href("/assets/site.css")}">
${jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, "\\u003c")}</script>` : ""}
${head}
</head>
<body>
<header class="top"><div class="wrap">
  <a class="brand" href="${href(pageUrl(lang))}"><i></i>${esc(config.name[lang])}</a>
  <span class="spacer"></span>
  ${PL.items.length ? `<a class="navlink" href="${href(plUrl(lang))}">${DT[lang].navPl}</a>` : ""}
  ${DIR.skills.length ? `<a class="navlink" href="${href(dirUrl(lang, "skills"))}">${DT[lang].navSkills}</a>` : ""}
  ${DIR.prompts.length ? `<a class="navlink" href="${href(dirUrl(lang, "prompts"))}">${DT[lang].navPrompts}</a>` : ""}
  ${pairs.length ? `<a class="navlink" href="${href(compareUrl(lang))}">${DT[lang].navCompare}</a>` : ""}
  ${relements.length ? `<a class="navlink" href="${href(elementsUrl(lang))}">Elements</a>` : ""}
  <a class="navlink machine" href="${href("/llms.txt")}">llms.txt</a>
  <a class="navlink machine" href="${href("/api/catalog.json")}">JSON</a>
  <a class="navlink" href="${href(alt[lang === "vi" ? "en" : "vi"])}" hreflang="${lang === "vi" ? "en" : "vi"}">${t.other}</a>
</div></header>
${body}
<footer><div class="wrap">
  <p>${esc(t.sample)}</p>
  <p>${esc(config.takedown[lang])}</p>
  <p>${t.agentsTitle}: <a href="${href("/llms.txt")}">llms.txt</a> · <a href="${href("/llms-full.txt")}">llms-full.txt</a> · <a href="${href("/api/catalog.json")}">catalog.json</a> · <a href="${href("/r/registry.json")}">registry.json</a> · <a href="${href("/sitemap.xml")}">sitemap.xml</a></p>
</div></footer>
<script src="${href("/assets/site.js")}" defer></script>
</body>
</html>
`;
}

function gallery(lang) {
  const t = T[lang];
  const uniq = (f) => [...new Set(api.flatMap(f))].sort();
  const select = (key, label, values, fmt = (v) => v) => `<label>${label}<select data-f="${key}"><option value="">${t.all}</option>${values.map((v) => `<option value="${esc(v)}">${esc(fmt(v))}</option>`).join("")}</select></label>`;
  const cards = api.map((a) => {
    const text = fold([a.id, a.title.vi, a.title.en, a.summary.vi, a.summary.en, ...a.tags, ...a.video_type].join(" "));
    const tall = a.format.height > a.format.width;
    return `<a class="card" href="${href(pageUrl(lang, a.id))}" data-text="${esc(text)}" data-engine="${a.engine}" data-type="${a.video_type.join(" ")}" data-aspect="${a.format.aspect}" data-duration="${durationBucket(a.format.duration_s)}" data-license="${a.license}" data-language="${a.languages.join(" ")}">
  <div class="thumb"><img loading="lazy" src="${href(`/media/${a.id}/poster-${lang}.jpg`)}" alt="${esc(a.title[lang])}"><video muted loop playsinline preload="none" src="${href(`/media/${a.id}/${a.id}-${lang}.mp4`)}"></video></div>
  <div class="body">
    <h2>${esc(a.title[lang])}</h2>
    <p>${esc(a.summary[lang])}</p>
    <div class="chips"><span class="chip ok">✓ ${a.engine} ${a.engine_version}</span>${a.same_brief.length ? `<span class="chip pair">⇄ ${a.same_brief.length + 1} ${t.engineCount}</span>` : ""}${a.video_type.map((v) => `<span class="chip">${v}</span>`).join("")}<span class="chip">${a.format.aspect} · ${a.format.duration_s} s</span><span class="chip">${a.license}</span></div>
  </div>
</a>`;
  }).join("\n");
  const body = `<main class="wrap">
<div class="hero"><h1>${esc(config.name[lang])}</h1><p>${esc(config.tagline[lang])}</p>
<div class="doors">${PL.items.length ? `<a class="door" href="${href(plUrl(lang))}"><b>${PL.items.length}</b>${DT[lang].plDoor}</a>` : ""}${DIR.skills.length ? `<a class="door" href="${href(dirUrl(lang, "skills"))}"><b>${DIR.skills.length}</b>${DT[lang].skills}</a>` : ""}${DIR.prompts.length ? `<a class="door" href="${href(dirUrl(lang, "prompts"))}"><b>${DIR.prompts.length}</b>${DT[lang].prompts}</a>` : ""}<a class="door" href="#recipes"><b>${api.length}</b>${DT[lang].recipes}</a></div></div>
${plTeaser(lang)}
${dirTeaser(lang, "skills")}
${dirTeaser(lang, "prompts")}
<section class="s" id="recipes"><div class="shead"><h2>${DT[lang].recipes}</h2></div><p class="muted">${esc(DT[lang].recipesLead)}</p></section>
<div class="toolbar">
  <label>${lang === "vi" ? "Tìm" : "Search"}<input id="q" type="search" placeholder="${esc(t.search)}" autocomplete="off"></label>
  ${select("engine", t.engine, uniq((a) => [a.engine]))}
  ${select("type", t.type, uniq((a) => a.video_type))}
  ${select("aspect", t.aspect, uniq((a) => [a.format.aspect]))}
  ${select("duration", t.duration, ["short", "medium", "long"], (v) => t[v])}
  ${select("license", t.license, uniq((a) => [a.license]))}
  ${select("language", t.language, ["vi", "en"])}
</div>
<div class="count" id="count" data-unit="${t.results}">${api.length} ${t.results}</div>
<div class="grid">${cards}</div>
<p class="empty" id="empty">${t.none}</p>
</main>`;
  return layout(lang, { title: `${config.name[lang]}: ${config.tagline[lang]}`, description: config.tagline[lang], path: pageUrl(lang), alt: { vi: pageUrl("vi"), en: pageUrl("en") }, body });
}

function entryPage(lang, a) {
  const t = T[lang];
  const id = a.id;
  const v = a.verification;
  const tall = a.format.height > a.format.width;
  const list = (xs) => `<ul>${xs.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>`;
  const varRows = a.variables.map((x) => `<tr><td><code>${x.id}</code></td><td>${x.type}${x.options ? ` <span class="muted">(${x.options.join(", ")})</span>` : ""}</td><td><code>${esc(JSON.stringify(x.default))}</code></td><td>${esc(x.label[lang])}</td></tr>`).join("");
  const al = a.asset_licenses;
  const prov = [
    [t.provenance.split(" ")[0], `${t.relationship[a.relationship]} · <a href="${SPDX_URL(a.license)}">${a.license}</a>`],
    [`${t.code} / ${t.fonts} / ${t.images} / ${t.audio}`, `${al.code} / ${al.fonts} / ${al.images} / ${al.audio}${al.footage ? ` / ${t.footage}: ${al.footage}` : ""}${al.data ? ` / ${t.data}: ${al.data}` : ""}`],
    ...(a.upstream ? [[t.upstream, `<a href="${esc(a.upstream.url)}">${esc(a.upstream.repo)}/${esc(a.upstream.path)}</a> @ <code>${a.upstream.commit.slice(0, 10)}</code> (${a.upstream.license}) · <a href="${href(`/src/${id}/NOTICE.md`)}">NOTICE.md</a>`]] : []),
    [t.madeBy, `${esc(a.made_by.agent)} · ${esc(a.made_by.model)}${a.made_by.effort ? ` · effort ${esc(a.made_by.effort)}` : ""}${a.made_by.iterations ? ` · ${a.made_by.iterations} ${lang === "vi" ? "vòng" : "iterations"}` : ""} · ${t.prompt[a.prompt.kind]}`],
  ];
  const isR = a.engine === "remotion";
  const isF = a.engine === "fframes";
  // A probe that does not apply to the engine shows "not applicable" and why, never a pixel count or a tick.
  const probe = (key) => v.probes_not_applicable?.[key] ? [t.fchecks.na, (isF && t.fchecks[key]) || v.probes_not_applicable[key]] : [`${v[`${key}_strong_pixels`] ?? "—"} px`, ""];
  const checks = [
    [isR ? t.rchecks.check : isF ? t.fchecks.check : t.checks.check, v.check?.ok ? "✓" : "✗", (v.check?.warning_codes ?? []).join(", ")],
    [t.checks.baseline, v.baseline_min_ssim ?? "—", ""],
    [t.checks.clip, ...probe("clip_probe")],
    [isR ? t.rchecks.mount : t.checks.mount, ...probe("mount_probe")],
    [t.checks.render, `vi ${v.render?.vi?.seconds ?? "—"} s · en ${v.render?.en?.seconds ?? "—"} s`, ""],
  ];
  const jsonld = {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name: a.title[lang],
    description: a.summary[lang],
    thumbnailUrl: [a.preview[lang].poster],
    contentUrl: a.preview[lang].video,
    uploadDate: v.checked_at,
    duration: iso(a.format.duration_s),
    inLanguage: lang,
    width: a.format.width,
    height: a.format.height,
    license: SPDX_URL(a.license),
    isAccessibleForFree: true,
    url: abs(pageUrl(lang, id)),
  };
  const body = `<main class="wrap">
<div class="crumbs"><a href="${href(pageUrl(lang))}">${t.home}</a> / <code>${id}</code></div>
<div class="ehead">
  <div class="chips"><span class="chip ok">✓ ${t.verified} ${v.checked_at} · ${a.engine} ${a.engine_version}</span><span class="chip">${a.kind}</span>${a.video_type.map((x) => `<span class="chip">${x}</span>`).join("")}<span class="chip">${a.format.width}×${a.format.height} · ${a.format.fps} fps · ${a.format.duration_s} s</span><span class="chip">${a.license}</span></div>
  <h1>${esc(a.title[lang])}</h1>
  <p>${esc(a.summary[lang])}</p>
  <a class="btn" href="#get">${t.getIt}</a> <a class="btn ghost" href="${href(`/dl/${id}.zip`)}">${id}.zip</a>
</div>
<div class="demos${tall ? " tall" : ""}">
  ${(lang === "vi" ? ["vi", "en"] : ["en", "vi"]).map((l) => `<figure><video controls muted loop playsinline preload="metadata" poster="${href(`/media/${id}/poster-${l}.jpg`)}" src="${href(`/media/${id}/${id}-${l}.mp4`)}"></video><figcaption>${l.toUpperCase()}</figcaption></figure>`).join("")}
</div>
<div class="cols">
  <div class="box"><h3>${t.goodFit}</h3>${list(a.good_fit[lang])}</div>
  <div class="box"><h3>${t.notFor}</h3>${list(a.not_for[lang])}</div>
  <div class="box"><h3>${t.youBring}</h3>${list(a.you_bring[lang])}</div>
</div>
<section class="s"><h2>${t.about}</h2><div class="about">
  <div class="box"><h3>${t.whatYouSee}</h3><p>${esc(a.about.what_you_see[lang])}</p></div>
  <div class="box"><h3>${t.whatToChange}</h3><p>${esc(a.about.what_to_change[lang])}</p></div>
  <div class="box"><h3>${t.howBuilt}</h3><p>${esc(a.about.how_built[lang])}</p></div>
</div></section>
<section class="s"><h2>${t.beats}</h2><ol class="beats">${a.beats.map((b) => `<li><b>${b.at} s</b> ${esc(b[lang])}</li>`).join("")}</ol>
<p class="muted" style="margin-top:10px"><a href="${href(`/media/${id}/contact-${lang}.jpg`)}">contact sheet</a></p></section>
<section class="s" id="get"><h2>${t.getIt}</h2><div class="art">
  <div class="box">
    <h3>${t.exact}</h3><p class="muted">${t.exactNote}</p>
    ${isF ? fframesGetIt(lang, a) : `${isR ? `<p class="muted"><b>${t.useTitle}.</b> ${t.useNote}</p>
    <div class="copyrow"><pre id="add-${id}">${esc(a.install.use)}</pre><button class="copybtn" data-copy="add-${id}" data-done="${t.copied}">${t.copy}</button></div>
    <p class="muted">${t.propsNote}</p>
    <div class="copyrow"><pre id="mount-${id}">${esc(a.install.jsx)}</pre><button class="copybtn" data-copy="mount-${id}" data-done="${t.copied}">${t.copy}</button></div>` : `<p class="muted"><b>${t.addTitle}.</b> ${t.addNote}</p>
    <div class="copyrow"><pre id="add-${id}">// hyperframes.json
"registry": "${a.install.registry}"

${a.install.add}</pre><button class="copybtn" data-copy="add-${id}" data-done="${t.copied}">${t.copy}</button></div>
    <p class="muted">${t.mountNote}</p>
    <div class="copyrow"><pre id="mount-${id}">${esc(a.install.mount_snippet)}</pre><button class="copybtn" data-copy="mount-${id}" data-done="${t.copied}">${t.copy}</button></div>`}
    <p class="muted"><b>${t.zipTitle}.</b> ${isR ? t.rzipNote : t.zipNote}</p>
    <div class="copyrow"><pre id="zip-${id}">${esc(a.install.zip_steps.join("\n"))}</pre><button class="copybtn" data-copy="zip-${id}" data-done="${t.copied}">${t.copy}</button></div>`}
    <p class="muted">${t.files}:</p>
    <ul class="files">${a.install.files.map((f) => `<li><a href="${href(new URL(f.url).pathname.slice(BASE.length))}">${esc(f.path)}</a></li>`).join("")}</ul>
  </div>
  <div class="box prompt">
    <h3>${t.remix}</h3><p class="muted">${t.remixNote}</p>
    <div class="copyrow"><pre id="prompt-${id}">${esc(a.prompt[lang])}</pre><button class="copybtn" data-copy="prompt-${id}" data-done="${t.copied}">${t.copy}</button></div>
    <p class="muted"><a href="${href(`/src/${id}/prompt.md`)}">prompt.md</a> (vi + en)</p>
  </div>
</div></section>
<section class="s"><h2>${t.variables}</h2><div class="box"><table><thead><tr><th>${t.varId}</th><th>${t.varType}</th><th>${t.varDefault}</th><th></th></tr></thead><tbody>${varRows}</tbody></table><p class="muted" style="margin-top:10px">${isR ? t.rcopyNote : isF ? t.fcopyNote : t.copyNote}</p></div></section>
<section class="s"><h2>${t.engineWhy}</h2><div class="box"><p style="margin:0">${esc(a.engine_reason[lang])}</p><p class="muted" style="margin-top:8px">${a.engine} ${a.engine_version}${a.libraries.length ? ` · ${a.libraries.join(", ")}` : ""}</p>${isF ? `<p class="muted" style="margin-top:4px">${t.flicense} ${a.license}. <a href="${FFRAMES_LICENSE_URL}">fframes LICENSE</a> · <a href="${FFRAMES_URL}">github.com/dmtrKovalenko/fframes</a></p>` : ""}</div>
${isR ? `<div class="box lic" style="margin-top:12px"><h3>${t.licTitle}</h3><p style="margin:0">${esc(t.licBody)} <a href="${REMOTION_LICENSE_URL}">remotion.dev/docs/license</a></p></div>` : ""}</section>
${a.same_brief.length ? `<section class="s"><h2>${t.sameBrief}</h2>${pairBlock(lang, [a.id, ...a.same_brief])}<p class="muted" style="margin-top:10px"><a href="${href(compareUrl(lang))}">${t.compare} →</a></p></section>` : ""}
<section class="s"><h2>${t.provenance}</h2><div class="box"><dl class="kv">${prov.map(([k, val]) => `<dt>${esc(k)}</dt><dd>${val}</dd>`).join("")}${a.attribution ? `<dt></dt><dd class="muted">${esc(a.attribution)}</dd>` : ""}</dl></div></section>
<section class="s"><h2>${t.verified} · ${v.checked_at}</h2><div class="box"><table><tbody>${checks.map(([k, val, note]) => `<tr><td>${esc(k)}</td><td>${esc(String(val))}</td><td class="muted">${esc(note)}</td></tr>`).join("")}</tbody></table>
${!v.human_review ? `<p class="muted" style="margin-top:10px">${t.humanReview}.</p>` : ""}
${a.known_issues ? `<p style="margin:10px 0 0"><b>${t.knownIssues}:</b> ${a.known_issues[lang].map(esc).join(" ")}</p>` : ""}</div></section>
<section class="s"><h2>${t.machine}</h2><div class="box"><p style="margin:0"><a href="${href(`/api/entries/${id}.json`)}">${t.entryJson}</a> · <a href="${href(`/install/${id}.md`)}">${t.installMd}</a> · ${isR ? `<a href="${href(`/r/elements/${id}.json`)}">Remotion Element JSON</a>` : isF ? `<a href="${href(`/src/${id}/demo/Cargo.toml`)}">Cargo.toml</a>` : `<a href="${href(`/r/blocks/${id}/registry-item.json`)}">registry-item.json</a>`} ·<a href="${href(`/src/${id}/entry.json`)}">entry.json</a></p></div></section>
</main>`;
  return layout(lang, { title: `${a.title[lang]} · ${config.name[lang]}`, description: a.summary[lang], path: pageUrl(lang, id), alt: { vi: pageUrl("vi", id), en: pageUrl("en", id) }, body, jsonld, image: a.preview[lang].poster, head: isR ? `<script type="application/vnd.remotion.element+json">${byId[id].element.html}</script>` : "" });
}

/** "Get it" for an fframes entry: prerequisites, the crate zip, render and preview, the flags. */
function fframesGetIt(lang, a) {
  const t = T[lang];
  const id = a.id;
  const p = a.install.prerequisites;
  const block = (key, text) => `<div class="copyrow"><pre id="${key}-${id}">${esc(text)}</pre><button class="copybtn" data-copy="${key}-${id}" data-done="${t.copied}">${t.copy}</button></div>`;
  return `<p class="muted"><b>${t.ftitle}.</b> ${t.fnote}</p>
    <p class="muted">${t.fprereq} Rust (<a href="${p.rust}">rustup.rs</a>), ${lang === "vi" ? "rồi" : "then"}:</p>
    ${block("prereq", `# macOS\n${p.macos}\n# Debian / Ubuntu (24.04: run cargo with FFMPEG_FORCE_BUILD=1)\n${p.debian}\n# Arch\n${p.arch}`)}
    <p class="muted">${t.fzipNote}</p>
    ${block("zip", a.install.zip_steps.join("\n"))}
    <p class="muted">${t.fflagsNote}</p>
    ${block("mount", a.install.render)}`;
}

// ---------- engine comparison ----------
function ssimOf(a, b) {
  const r = spawnSync("ffmpeg", ["-i", a, "-i", b, "-lavfi", "ssim", "-f", "null", "-"], { encoding: "utf8" });
  return Number((r.stderr || "").match(/All:([0-9.]+)/)?.[1] ?? NaN);
}
const mb = (bytes) => `${(bytes / 1048576).toFixed(2)} MB`;
/** Videos of one brief on each engine, side by side, and what each costs. */
function pairBlock(lang, ids) {
  const t = T[lang];
  // HyperFrames (the original brief) first, then Remotion, then fframes; any other engine after them.
  const ORDER = ["hyperframes", "remotion", "fframes"];
  const rank = (x) => (ORDER.includes(x.e.engine) ? ORDER.indexOf(x.e.engine) : ORDER.length);
  const xs = ids.map((i) => byId[i]).sort((p, q) => rank(p) - rank(q) || p.e.engine.localeCompare(q.e.engine));
  const tall = xs[0].e.format.height > xs[0].e.format.width;
  const sim = xs.length === 2 ? ssimOf(join(DIST, xs[0].e.id, `poster-${lang}.jpg`), join(DIST, xs[1].e.id, `poster-${lang}.jpg`)) : NaN;
  // Three or more: each poster against the HyperFrames one (the brief's original), one column each.
  const ref = xs.length > 2 ? xs.find((x) => x.e.engine === "hyperframes") : null;
  const simTo = (x) => (x === ref ? "—" : ssimOf(join(DIST, x.e.id, `poster-${lang}.jpg`), join(DIST, ref.e.id, `poster-${lang}.jpg`)).toFixed(3));
  const source = (x) => x.demoFiles.find((f) => /\.(tsx|html)$/.test(f) || f === "src/lib.rs");
  const install = (x) => (x.e.engine === "remotion" ? "<code>remotion elements use</code>" : x.e.engine === "fframes" ? `<code>cargo run --release</code> (<a href="${href(`/dl/${x.e.id}.zip`)}">crate</a>)` : "<code>hyperframes add</code>");
  const row = (label, f) => `<tr><td>${label}</td>${xs.map((x) => `<td>${f(x)}</td>`).join("")}</tr>`;
  return `<div class="pair${xs.length > 2 ? " n3" : ""}${tall ? " tall" : ""}">${xs.map((x) => `<figure><video controls muted loop playsinline preload="metadata" poster="${href(`/media/${x.e.id}/poster-${lang}.jpg`)}" src="${href(`/media/${x.e.id}/${x.e.id}-${lang}.mp4`)}"></video><figcaption>${x.e.engine} ${x.e.engine_version}</figcaption></figure>`).join("")}</div>
<div class="box" style="margin-top:12px"><table><thead><tr><th></th>${xs.map((x) => `<th><a href="${href(pageUrl(lang, x.e.id))}">${x.e.engine}</a></th>`).join("")}</tr></thead><tbody>
${row(t.renderTime, (x) => `${x.v.render?.vi?.seconds ?? "—"} s`)}
${row(t.fileSize, (x) => mb(statSync(join(DIST, x.e.id, `${x.e.id}-vi.mp4`)).size))}
${row(t.codeSize, (x) => `${x.sourceLines} ${t.lines} · <a href="${href(`/src/${x.e.id}/demo/${source(x)}`)}">${esc(source(x))}</a>`)}
${row(t.installVia, install)}
${isNaN(sim) ? "" : `<tr><td>${t.similarity}</td><td colspan="${xs.length}">${sim.toFixed(3)}</td></tr>`}${ref ? `\n${row(t.similarityTo, simTo)}` : ""}
</tbody></table></div>`;
}
const kfmt = (n) => (n >= 950000 ? `${(n / 1e6).toFixed(1).replace(/\.0$/, "")}M` : n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, "")}k` : String(n));
const dfmt = (lang, d) => (d ? (lang === "vi" ? d.split("-").reverse().join("/") : d) : "");
/** One directory item as a card. `filter` adds the data attributes the page script filters on. */
function dirCard(lang, d, filter) {
  const t = DT[lang];
  const lg = licenseGroup(d.license);
  const text = fold([d.name, d.author, d.repo, d.summary.vi, d.summary.en, ...d.agents, ...d.engines, ...d.focus].join(" "));
  const attrs = filter ? ` data-text="${esc(text)}" data-kind="${d.kind}" data-agent="${d.agents.join(" ")}" data-engine="${d.engines.join(" ")}" data-focus="${d.focus.join(" ")}" data-license="${lg}" data-price="${d.price}"` : "";
  const chips = [
    d.official ? `<span class="chip ok">✓ ${t.official}</span>` : "",
    `<span class="chip">${esc(t.kinds[d.kind] || d.kind)}</span>`,
    d.stars != null ? `<span class="chip">★ ${kfmt(d.stars)}</span>` : "",
    d.installs ? `<span class="chip">↓ ${kfmt(d.installs)} ${t.installs}</span>` : "",
    d.size && d.size.length <= 32 ? `<span class="chip">${esc(d.size)}</span>` : "",
    `<span class="chip${lg === "permissive" ? "" : " warn"}">${esc(d.license === "none" ? t.licenseGroups.none : d.license === "terms" ? t.licenseGroups.other : d.license)}</span>`,
    d.price !== "free" ? `<span class="chip warn">${t.prices[d.price]}</span>` : "",
    ...(d.cautions || []).map((c) => `<span class="chip warn">⚠ ${esc(t.cautions[c])}</span>`),
  ].join("");
  const tags = [...d.agents, ...d.engines].map((v) => `<span class="tag">${esc(v)}</span>`).join("");
  const iid = `inst-${d.id}`;
  return `<article class="${filter ? "card " : ""}dcard"${attrs}>
  <div class="body">
    <h2><a href="${esc(d.url)}" rel="noopener">${esc(d.name)}</a></h2>
    <p class="by">${esc(d.author)}${d.last_update ? ` · ${t.updated} ${dfmt(lang, d.last_update)}` : ""}</p>
    <div class="chips">${chips}</div>
    <p>${esc(d.summary[lang])}</p>
    <div class="tags">${tags}</div>
    ${d.install ? `<div class="copyrow"><pre id="${iid}">${esc(d.install)}</pre><button class="copybtn" data-copy="${iid}" data-done="${T[lang].copied}">${T[lang].copy}</button></div>` : ""}
    ${lg === "none" && d.repo ? `<p class="muted small">${esc(t.noLicense)}</p>` : ""}
    <p class="links"><a href="${esc(d.url)}" rel="noopener">${t.open} ↗</a>${d.repo && !d.url.includes(d.repo) ? ` · <a href="https://github.com/${esc(d.repo)}" rel="noopener">${t.repo} ↗</a>` : ""}</p>
  </div>
</article>`;
}
function directoryPage(lang, kind) {
  const t = DT[lang];
  const items = DIR[kind];
  const uniq = (f) => [...new Set(items.flatMap(f))].sort();
  const select = (key, label, values, fmt = (v) => v) => `<label>${label}<select data-f="${key}"><option value="">${T[lang].all}</option>${values.map((v) => `<option value="${esc(v)}">${esc(fmt(v))}</option>`).join("")}</select></label>`;
  const checked = items.map((d) => d.checked).sort().pop();
  const body = `<main class="wrap">
<div class="hero"><h1>${t[kind]}</h1><p>${esc(t[kind + "Lead"])}</p></div>
<div class="toolbar">
  <label>${lang === "vi" ? "Tìm" : "Search"}<input id="q" type="search" placeholder="${esc(T[lang].search)}" autocomplete="off"></label>
  ${select("kind", t.kind, uniq((d) => [d.kind]), (v) => t.kinds[v] || v)}
  ${select("agent", t.agent, uniq((d) => d.agents))}
  ${select("engine", t.engine, uniq((d) => d.engines))}
  ${select("focus", t.focus, uniq((d) => d.focus))}
  ${select("license", t.license, uniq((d) => [licenseGroup(d.license)]), (v) => t.licenseGroups[v])}
  ${select("price", t.price, uniq((d) => [d.price]), (v) => t.prices[v])}
</div>
<div class="count" id="count" data-unit="${t.items}">${items.length} ${t.items}</div>
<div class="grid dgrid">${items.map((d) => dirCard(lang, d, true)).join("\n")}</div>
<p class="empty" id="empty">${t.none}</p>
<p class="muted small" style="padding-bottom:40px">${esc(t.linksOnly)} ${t.checked}: ${dfmt(lang, checked)}. JSON: <a href="${href(`/api/${kind}.json`)}">api/${kind}.json</a></p>
</main>`;
  return layout(lang, { title: `${t[kind]} · ${config.name[lang]}`, description: t[kind + "Lead"], path: dirUrl(lang, kind), alt: { vi: dirUrl("vi", kind), en: dirUrl("en", kind) }, body });
}
/** Home page block: the top few items of one directory list and a link to the rest. */
function dirTeaser(lang, kind, n = 6) {
  const t = DT[lang];
  const items = DIR[kind];
  if (!items.length) return "";
  return `<section class="s home-dir"><div class="shead"><h2><a href="${href(dirUrl(lang, kind))}">${t[kind]}</a></h2><a href="${href(dirUrl(lang, kind))}">${t.seeAll(items.length, t.items)} →</a></div>
<p class="muted">${esc(t[kind + "Lead"])}</p>
<div class="grid dgrid">${items.slice(0, n).map((d) => dirCard(lang, d, false)).join("\n")}</div></section>`;
}
const pick = (o, lang) => (o && (o[lang] || o.en)) || "";
function plCard(lang, it, filter) {
  const t = DT[lang];
  const src = plSource[it.source];
  const lic = it.license || src.license;
  const text = fold([it.id, it.title.en, it.title.vi, it.summary.en, it.summary.vi, src.name, ...(it.tags || []), ...it.engines, ...it.focus].join(" "));
  const attrs = filter ? ` data-text="${esc(text)}" data-source="${it.source}" data-engine="${it.engines.join(" ")}" data-focus="${it.focus.join(" ")}" data-license="${lic}" data-vi="${it.prompt.vi ? "yes" : "no"}"` : "";
  return `<a class="${filter ? "card " : ""}dcard pcard" href="${href(pUrl(lang, it.id))}"${attrs}>
  <div class="body">
    <h2>${esc(pick(it.title, lang))}</h2>
    <p class="by">${esc(src.name)}</p>
    <p>${esc(pick(it.summary, lang))}</p>
    <div class="chips"><span class="chip">${esc(lic)}</span>${it.prompt.vi ? `<span class="chip ok">VI</span>` : ""}${it.prompt.lang !== "en" ? `<span class="chip">${esc(it.prompt.lang)}</span>` : ""}${[...it.engines, ...it.focus].slice(0, 4).map((v) => `<span class="tag">${esc(v)}</span>`).join("")}</div>
  </div>
</a>`;
}
function plIndexPage(lang) {
  const t = DT[lang];
  const uniq = (f) => [...new Set(PL.items.flatMap(f))].sort();
  const select = (key, label, values, fmt = (v) => v) => `<label>${label}<select data-f="${key}"><option value="">${T[lang].all}</option>${values.map((v) => `<option value="${esc(v)}">${esc(fmt(v))}</option>`).join("")}</select></label>`;
  const body = `<main class="wrap">
<div class="hero"><h1>${t.pl}</h1><p>${esc(t.plLead)}</p><p class="muted">${esc(t.plViCount(PL.items.filter((i) => i.prompt.vi).length, PL.items.length))}</p></div>
<div class="toolbar">
  <label>${lang === "vi" ? "Tìm" : "Search"}<input id="q" type="search" placeholder="${esc(T[lang].search)}" autocomplete="off"></label>
  ${select("source", t.plSourceF, PL.sources.map((x) => x.id), (v) => plSource[v].name)}
  ${select("engine", t.engine, uniq((i) => i.engines))}
  ${select("focus", t.focus, uniq((i) => i.focus))}
  ${select("license", t.license, uniq((i) => [i.license || plSource[i.source].license]))}
  ${select("vi", "VI", ["yes", "no"], (v) => (lang === "vi" ? (v === "yes" ? "Có bản tiếng Việt" : "Chưa dịch") : v === "yes" ? "Translated" : "Not yet"))}
</div>
<div class="count" id="count" data-unit="${t.items}">${PL.items.length} ${t.items}</div>
<div class="grid dgrid">${PL.items.map((it) => plCard(lang, it, true)).join("\n")}</div>
<p class="empty" id="empty">${t.none}</p>
<section class="s"><h2>${t.plSource}</h2><table><thead><tr><th>${t.plSourceF}</th><th>${t.plAuthor}</th><th>${t.plLicense}</th><th>${t.items}</th></tr></thead><tbody>
${PL.sources.map((x) => `<tr><td><a href="${esc(x.url)}" rel="noopener">${esc(x.name)}</a></td><td>${esc(x.author)}</td><td><a href="${esc(x.license_url)}" rel="noopener">${esc(x.license)}</a>${existsSync(join(ROOT, "prompt-library", "licenses", `${x.id}.txt`)) ? ` · <a href="${href(`/prompt-library/licenses/${x.id}.txt`)}">${t.plLicenseText}</a>` : ""}</td><td>${x.count}</td></tr>`).join("\n")}
</tbody></table><p class="muted small" style="margin-top:10px">${esc(t.plTranslated)} JSON: <a href="${href("/api/prompt-library.json")}">api/prompt-library.json</a></p></section>
</main>`;
  return layout(lang, { title: `${t.pl} · ${config.name[lang]}`, description: t.plLead, path: plUrl(lang), alt: { vi: plUrl("vi"), en: plUrl("en") }, body });
}
function promptPage(lang, it) {
  const t = DT[lang];
  const src = plSource[it.source];
  const lic = it.license || src.license;
  const block = (id, title, text, note = "") => `<section class="s"><h2>${title}</h2>${note}<div class="copyrow prompt"><pre id="${id}">${esc(text)}</pre><button class="copybtn" data-copy="${id}" data-done="${T[lang].copied}">${T[lang].copy}</button></div></section>`;
  const origName = t.langNames[it.prompt.lang] || it.prompt.lang;
  const blocks = [];
  if (lang === "vi") {
    blocks.push(it.prompt.vi ? block("pvi", t.plVi, it.prompt.vi) : `<p class="muted">${t.plNoVi}</p>`);
    blocks.push(block("porig", `${t.plOrig} (${origName})`, it.prompt.orig));
  } else {
    if (it.prompt.lang !== "en" && it.prompt.en) blocks.push(block("pen", "Prompt (English)", it.prompt.en));
    blocks.push(block("porig", it.prompt.lang === "en" ? "Prompt" : `${t.plOrig} (${origName})`, it.prompt.orig));
    if (it.prompt.vi) blocks.push(block("pvi", t.plVi, it.prompt.vi));
  }
  if (it.code) blocks.push(block("pcode", t.plCode, it.code, src.code_note ? `<p class="muted">${esc(pick(src.code_note, lang))}</p>` : ""));
  const licText = existsSync(join(ROOT, "prompt-library", "licenses", `${src.id}.txt`)) ? ` · <a href="${href(`/prompt-library/licenses/${src.id}.txt`)}">${t.plLicenseText}</a>` : "";
  const body = `<main class="wrap">
<div class="crumbs"><a href="${href(plUrl(lang))}">${t.pl}</a> / ${esc(src.name)}</div>
<div class="ehead"><h1>${esc(pick(it.title, lang))}</h1><p>${esc(pick(it.summary, lang))}</p>
<div class="chips"><span class="chip">${esc(lic)}</span>${[...it.engines, ...it.focus, ...(it.tags || [])].map((v) => `<span class="chip">${esc(v)}</span>`).join("")}</div></div>
${blocks.join("\n")}
<section class="s"><h2>${t.plSource}</h2><div class="box"><dl class="kv">
<dt>${t.plFrom}</dt><dd><a href="${esc(src.url)}" rel="noopener">${esc(src.name)}</a></dd>
<dt>${t.plAuthor}</dt><dd>${esc(src.author)}</dd>
<dt>${t.plLicense}</dt><dd><a href="${esc(src.license_url)}" rel="noopener">${esc(lic)}</a>${licText}</dd>
<dt>${t.plOriginal}</dt><dd><a href="${esc(it.source_url)}" rel="noopener">${esc(it.source_url)}</a></dd>
</dl><p class="muted small" style="margin-top:10px">${esc(src.attribution)}. ${esc(t.plTranslated)}</p></div></section>
</main>`;
  return layout(lang, { title: `${pick(it.title, lang)} · ${t.pl}`, description: pick(it.summary, lang), path: pUrl(lang, it.id), alt: { vi: pUrl("vi", it.id), en: pUrl("en", it.id) }, body });
}
function plTeaser(lang, n = 6) {
  if (!PL.items.length) return "";
  const t = DT[lang];
  const firsts = PL.sources.map((x) => PL.items.find((i) => i.source === x.id && i.prompt.vi) || PL.items.find((i) => i.source === x.id)).filter(Boolean);
  const pickList = [...firsts, ...PL.items.filter((i) => i.prompt.vi && !firsts.includes(i))].slice(0, n);
  return `<section class="s home-dir"><div class="shead"><h2><a href="${href(plUrl(lang))}">${t.pl}</a></h2><a href="${href(plUrl(lang))}">${t.seeAll(PL.items.length, t.items)} →</a></div>
<p class="muted">${esc(t.plLead)}</p>
<div class="grid dgrid">${pickList.map((it) => plCard(lang, it, false)).join("\n")}</div></section>`;
}
function elementsPage(lang) {
  const t = T[lang];
  const cmd = `npx remotion elements add-library ${abs(elementsUrl("en"))}`;
  const cards = relements.map((a) => `<a class="card" href="${href(pageUrl(lang, a.id))}" data-text="">
  <div class="thumb"><img loading="lazy" src="${href(`/media/${a.id}/poster-${lang}.jpg`)}" alt="${esc(a.title[lang])}"><video muted loop playsinline preload="none" src="${href(`/media/${a.id}/${a.id}-${lang}.mp4`)}"></video></div>
  <div class="body"><h2>${esc(a.title[lang])}</h2><p>${esc(a.summary[lang])}</p><div class="chips"><span class="chip ok">✓ remotion ${a.engine_version}</span><span class="chip">${a.format.aspect} · ${a.format.duration_s} s</span></div></div>
</a>`).join("\n");
  const body = `<main class="wrap">
<div class="hero"><h1>${t.elements}</h1><p>${esc(t.elementsLead)}</p></div>
<p class="muted">${t.addLibrary}</p>
<div class="copyrow" style="margin:8px 0 14px"><pre id="addlib">${esc(cmd)}</pre><button class="copybtn" data-copy="addlib" data-done="${t.copied}">${t.copy}</button></div>
<div class="box lic" style="margin-bottom:18px"><p style="margin:0">${esc(t.licBody)} <a href="${REMOTION_LICENSE_URL}">remotion.dev/docs/license</a></p></div>
<div class="grid">${cards}</div>
<p class="muted">Markdown index: <a href="${href("/elements/llms.txt")}">elements/llms.txt</a></p>
</main>`;
  return layout(lang, { title: `${t.elements} · ${config.name[lang]}`, description: t.elementsLead, path: elementsUrl(lang), alt: { vi: elementsUrl("vi"), en: elementsUrl("en") }, body });
}
function comparePage(lang) {
  const t = T[lang];
  const body = `<main class="wrap">
<div class="hero"><h1>${t.compare}</h1><p>${esc(t.compareLead)}</p></div>
${pairs.map((ids) => `<section class="cmp"><h2>${esc(byId[ids[0]].e.title[lang])}</h2>${pairBlock(lang, ids)}</section>`).join("\n")}
</main>`;
  return layout(lang, { title: `${t.compare} · ${config.name[lang]}`, description: t.compareLead, path: compareUrl(lang), alt: { vi: compareUrl("vi"), en: compareUrl("en") }, body });
}

for (const lang of LANGS) {
  if (pairs.length) write(`${compareUrl(lang).slice(1)}index.html`, comparePage(lang));
  if (relements.length) write(`${elementsUrl(lang).slice(1)}index.html`, elementsPage(lang));
  write(`${pageUrl(lang).slice(1)}index.html`, gallery(lang));
  for (const k of KINDS) if (DIR[k].length) write(`${dirUrl(lang, k).slice(1)}index.html`, directoryPage(lang, k));
  if (PL.items.length) {
    write(`${plUrl(lang).slice(1)}index.html`, plIndexPage(lang));
    for (const it of PL.items) write(`${pUrl(lang, it.id).slice(1)}index.html`, promptPage(lang, it));
  }
  for (const a of api) write(`${pageUrl(lang, a.id).slice(1)}index.html`, entryPage(lang, a));
}
write("404.html", layout("vi", { title: "404", description: "", path: "/404.html", alt: { vi: "/", en: "/en/" }, body: `<main class="wrap"><div class="hero"><h1>404</h1><p><a href="${href("/")}">${config.name.vi}</a> · <a href="${href("/en/")}">${config.name.en}</a></p></div></main>` }));

// The plugin points at this site: its MCP config and the skill's fallback URL follow SITE_URL.
const PLUGIN = join(ROOT, "plugins", "motion-cookbook");
writeFileSync(join(PLUGIN, ".mcp.json"), JSON.stringify({ mcpServers: { "motion-cookbook": { command: "node", args: ["${CLAUDE_PLUGIN_ROOT}/mcp/server.mjs"], env: { MOTION_COOKBOOK_URL: SITE } } } }, null, 2) + "\n");
const skillPath = join(PLUGIN, "skills", "motion-cookbook", "SKILL.md");
writeFileSync(skillPath, readFileSync(skillPath, "utf8").replace(/(<!-- library-url -->)[^<]*(<!-- \/library-url -->)/, `$1${SITE}$2`));

const size = spawnSync("du", ["-sh", OUT], { encoding: "utf8" }).stdout.split("\t")[0];
console.log(`site: ${api.length} entries (${api.filter((a) => a.engine === "remotion").length} Remotion, ${api.filter((a) => a.engine === "fframes").length} fframes), ${pairs.length} comparisons, directory ${DIR.skills.length} skills + ${DIR.prompts.length} prompt collections, prompt library ${PL.items.length} prompts, ${api.length * 2 + 2 + (pairs.length ? 2 : 0)} pages, ${size} -> site/ (SITE_URL ${SITE})`);
