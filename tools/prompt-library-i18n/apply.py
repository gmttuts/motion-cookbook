# Fill title.vi, summary.vi, prompt.vi from translated segments (out-*.json); code fences and blank lines stay as they are.
import json, sys, glob, hashlib, unicodedata, importlib.util
LIB, TR = sys.argv[1], sys.argv[2]
def key(t): return hashlib.sha1(t.encode()).hexdigest()[:12]
def parts(text):
    out, buf, fence = [], [], False
    for line in text.split("\n"):
        if line.strip().startswith("```"):
            if not fence:
                if buf: out.append(("para", "\n".join(buf))); buf = []
                fence = True; buf = [line]
            else:
                buf.append(line); out.append(("code", "\n".join(buf))); buf = []; fence = False
            continue
        if fence: buf.append(line); continue
        if line.strip() == "":
            if buf: out.append(("para", "\n".join(buf))); buf = []
            out.append(("blank", ""))
        else: buf.append(line)
    if buf: out.append(("code" if fence else "para", "\n".join(buf)))
    return out
T = {}
for f in sorted(glob.glob(f"{TR}/out-*.json")): T.update(json.load(open(f)))
nfc = lambda s: unicodedata.normalize("NFC", s)
miss = 0; done = 0
def tr(t):
    global miss
    t = t.strip("\n"); k = key(t)
    if k in T and T[k].strip(): return nfc(T[k].strip("\n"))
    import re
    if not re.search(r"[A-Za-zÀ-ɏ\u3040-\u30ff\u4e00-\u9fff]", t): return t
    miss += 1; return None
for f in sorted(glob.glob(f"{LIB}/*.json")):
    d = json.load(open(f)); sid = d["source"]["id"]; ch = False
    for it in d["items"]:
        if sid == "motion-prompt" and it.get("code"): it["code"] = None; ch = True
        tv, sv = tr(it["title"]["en"]), tr(it["summary"]["en"])
        orig = it["prompt"].get("en") or it["prompt"]["orig"]
        segs = []; ok = True
        for kind, t in parts(orig):
            if kind == "para":
                v = tr(t)
                if v is None: ok = False; break
                segs.append(v)
            elif kind == "blank": segs.append("")
            else: segs.append(t)
        if tv: it["title"]["vi"] = tv; ch = True
        if sv: it["summary"]["vi"] = sv; ch = True
        if ok:
            it["prompt"]["vi"] = "\n".join(segs).strip("\n"); ch = True; done += 1
    if ch:
        with open(f, "w") as fh: json.dump(d, fh, ensure_ascii=False, indent=1); fh.write("\n")
print("prompts with vi:", done, "missing segments:", miss)
