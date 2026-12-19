# Overwrite the repeated motion-prompt lines with one fixed Vietnamese template (written to out-9-templates.json, applied last).
import json, re
s = json.load(open('segs-gh.json'))
CATS = {"Camera moves & transitions": "Chuyển động máy quay & chuyển cảnh",
 "Camera moves & transitions, part 2": "Chuyển động máy quay & chuyển cảnh, phần 2",
 "Diagrams and charts for slides": "Sơ đồ và biểu đồ cho slide",
 "Landing page & web effects": "Hiệu ứng landing page & web",
 "Landing page & web effects, part 2": "Hiệu ứng landing page & web, phần 2",
 "Landing page & web effects, part 3": "Hiệu ứng landing page & web, phần 3",
 "Motion graphics moves": "Kỹ thuật motion graphics",
 "Motion graphics moves, part 2": "Kỹ thuật motion graphics, phần 2",
 "UI component names": "Tên component UI"}
out = {}; n = 0
for k, v in s.items():
    t = v["text"]
    m = re.fullmatch(r'Please use "(.+)" \((.+)\), one of the names in "(.+)"\.\nMotion Prompt #(\d+)', t)
    if m:
        name, jp, cat, num = m.groups()
        out[k] = f'Hãy dùng "{name}" ({jp}), một trong các tên thuộc nhóm "{CATS[cat]}".\nMotion Prompt #{num}'; n += 1; continue
    m = re.fullmatch(r'Reference implementation \(Canvas 2D, a function whose picture depends only on the time\): (\S+)\nShared helper code: (\S+)\nKeep the shapes, timing and easing values of the reference implementation as they are, and change only the text, colours and assets to fit what I am making\.', t)
    if m:
        a, b = m.groups()
        out[k] = f"Bản triển khai tham chiếu (Canvas 2D, một hàm mà hình ảnh chỉ phụ thuộc vào thời gian): {a}\nMã trợ giúp dùng chung: {b}\nGiữ nguyên hình khối, thời gian và giá trị easing của bản tham chiếu; chỉ thay chữ, màu sắc và tài nguyên cho hợp với thứ tôi đang làm."; n += 1
json.dump(out, open('out-9-templates.json', 'w'), ensure_ascii=False, indent=1)
print(n, "template lines")
