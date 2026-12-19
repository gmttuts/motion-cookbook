#!/usr/bin/env node
// Writes one Markdown file with every reader-facing sentence of every entry, Vietnamese beside English,
// so a person can review the copy in one place. Usage: node tools/review-doc.mjs <out.md> [--unreviewed]
// --unreviewed leaves out entries already listed in reviews.json.
import { readFileSync, readdirSync, existsSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = process.argv[2];
const onlyNew = process.argv.includes("--unreviewed");
const REVIEWS = existsSync(join(ROOT, "reviews.json")) ? JSON.parse(readFileSync(join(ROOT, "reviews.json"), "utf8")) : {};
if (!out) throw new Error("usage: node tools/review-doc.mjs <out.md>");

const LABELS = {
  title: "Tên", summary: "Tóm tắt", "about.what_you_see": "Bạn thấy gì", "about.what_to_change": "Đổi gì",
  "about.how_built": "Cách làm", good_fit: "Hợp với", not_for: "Không hợp với", you_bring: "Bạn cần chuẩn bị",
  engine_reason: "Vì sao chọn engine", swaps: "Có thể thay", known_issues: "Lưu ý",
};
const cell = (s) => String(s).replace(/\|/g, "\\|").replace(/\n+/g, " ");

const ids = readdirSync(join(ROOT, "entries")).filter((d) => existsSync(join(ROOT, "entries", d, "entry.json")) && !(onlyNew && REVIEWS[d])).sort();
const parts = [];
for (const id of ids) {
  const e = JSON.parse(readFileSync(join(ROOT, "entries", id, "entry.json"), "utf8"));
  const rows = [];
  const add = (key, v) => {
    if (!v || !("vi" in v)) return;
    const vi = [].concat(v.vi), en = [].concat(v.en ?? []);
    vi.forEach((s, i) => rows.push(`| ${LABELS[key] ?? key}${vi.length > 1 ? ` ${i + 1}` : ""} | ${cell(s)} | ${cell(en[i] ?? "")} |`));
  };
  for (const k of ["title", "summary"]) add(k, e[k]);
  for (const k of ["what_you_see", "what_to_change", "how_built"]) add(`about.${k}`, e.about?.[k]);
  for (const k of ["good_fit", "not_for", "you_bring", "swaps", "known_issues", "engine_reason"]) add(k, e[k]);
  for (const v of e.variables ?? []) add(`Biến ${v.id}`, v.label);
  for (const b of e.beats ?? []) add(`Nhịp ${b.at}s`, b);
  parts.push(`## ${e.title.vi}

\`${id}\` · ${e.engine} · [trang](https://gmtcity.com/motion-cookbook/e/${id}/) · [prompt](https://github.com/gmttuts/motion-cookbook/blob/main/entries/${id}/prompt.md)

- [ ] Đã duyệt, không cần sửa
- Cần sửa:

| Phần | Tiếng Việt | English |
| --- | --- | --- |
${rows.join("\n")}
`);
}
writeFileSync(out, `# Duyệt lời văn Motion Cookbook

${ids.length} mục. Mỗi mục có ô đánh dấu và một dòng "Cần sửa". Đánh dấu [x] mục đã ổn, ghi chỗ cần sửa vào dòng dưới (hoặc sửa thẳng trong bảng), rồi gửi lại file này. Mục nào được đánh dấu sẽ thôi hiện dòng "Chưa có người duyệt lời văn" trên site.

Bảng chỉ gồm chữ trong entry.json (phần hiện trên trang). Chữ trong video nằm ở bảng \`COPY\` của mỗi demo, và có thể xem trực tiếp trên video ở trang của mục.

${parts.join("\n")}`);
console.log(`review doc: ${ids.length} entries -> ${out}`);
