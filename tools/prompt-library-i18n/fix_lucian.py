# Make Lucian element headers consistent: one label for "What it does", gallery category in its original English.
import json, glob, re
s = json.load(open('segs-gh.json')); T = {}
for f in sorted(glob.glob('out-[1-6].json')): T.update(json.load(open(f)))
out = {}; n = 0
for k, v in s.items():
    if 'lucian' not in v['ctx'] or k not in T: continue
    t = T[k]; new = re.sub(r'^\[Chức năng\]', '[Tác dụng]', t, flags=re.M)
    m = re.search(r'^\[Element\][^\n]*\((\d{3}), ([^)]+)\)', v['text'], re.M)
    if m:
        new = re.sub(r'^(\[Thành phần\][^\n]*)\(' + m.group(1) + r', [^)]+\)', lambda x: x.group(1) + f'({m.group(1)}, {m.group(2)})', new, count=1, flags=re.M)
    if new != t: out[k] = new; n += 1
json.dump(out, open('out-8-lucian.json', 'w'), ensure_ascii=False, indent=1)
print(n, 'segments normalised')
