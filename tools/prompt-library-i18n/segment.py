# Split prompts into translatable segments (paragraphs outside code fences), dedupe, write a segment table.
import json, sys, hashlib, glob, os, re
LIB = sys.argv[1]; OUT = sys.argv[2]; only = sys.argv[3:]  # optional source ids
def key(t): return hashlib.sha1(t.encode()).hexdigest()[:12]
def parts(text):
    """Yield (kind, text) with kind 'code' for fenced blocks and 'para' for paragraphs."""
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
segs = {}
def add(t, ctx):
    t = t.strip("\n")
    if not re.search(r"[A-Za-zÀ-ɏ\u3040-\u30ff\u4e00-\u9fff]", t): return
    k = key(t); segs.setdefault(k, {"text": t, "ctx": ctx, "n": 0}); segs[k]["n"] += 1
for f in sorted(glob.glob(f"{LIB}/*.json")):
    d = json.load(open(f)); sid = d["source"]["id"]
    if only and sid not in only: continue
    for it in d["items"]:
        add(it["title"]["en"], f"title of a motion prompt ({sid})")
        add(it["summary"]["en"], f"one-line summary ({sid})")
        orig = it["prompt"].get("en") or it["prompt"]["orig"]
        for kind, t in parts(orig):
            if kind == "para": add(t, f"paragraph of a prompt ({sid}, lang {it['prompt']['lang']})")
json.dump(segs, open(OUT, "w"), ensure_ascii=False, indent=0)
words = sum(len(v["text"].split()) for v in segs.values())
print(len(segs), "unique segments,", words, "words")
