"""Pick the next N rows to make, draw their code sketches, and print what Canva needs.
Usage: python3 scripts/card-images/next_batch.py N [--types sentence,phrase,question]
Prints one JSON line per row: {conceptId, sketch (png path or null), aspectRatio, page: [w, h], prompt}
- With a sketch: upload the png (create-upload-url + POST), then generate-image with imageReferences = that media,
  the given aspectRatio and prompt.
- Without a sketch: generate-image with the prompt only.
Export page sizes keep the image ratio: scenes 1200x800, squares 900x900."""
import json, os, subprocess, sys
here = os.path.dirname(os.path.abspath(__file__))
root = os.path.dirname(os.path.dirname(here))
sys.path.insert(0, here)
from build_plan import sketch_prompt

args = [a for a in sys.argv[1:]]
types = None
if "--types" in args:
    i = args.index("--types"); types = set(args[i + 1].split(",")); del args[i:i + 2]
n = int(args[0]) if args else 10
plan = json.load(open(os.path.join(root, "data/card-images/plan.json"), encoding="utf-8"))
todo = [r for r in plan if r["status"] == "todo" or (r.get("redo") and not r.get("redoMediaId"))]
# مریم (آذر ۱۴۰۵): «وسایل همونایی که هست خوبن؛ جمله‌ها و کارت‌هایی که آدم دارند را درست کن»
if types:
    todo = [r for r in todo if r.get("type") in types]
# ایجنت فقط ردیفی را می‌سازد که بریف دارد. ردیف‌های بی‌بریف اول باید بریف بگیرند (README، «بریف و داوری»).
need = [r for r in todo[:n] if not r.get("brief")]
if need:
    print(json.dumps({"needBriefs": [{"conceptId": r["conceptId"], "en": r["en"], "type": r.get("type"), "topic": r.get("topic")} for r in need]}, ensure_ascii=False))
rows = [r for r in todo if r.get("brief")][:n]
out = "/tmp/dour-sketches"
# بریف خودش چیدمان را می‌گوید؛ اسکچ قدیمی (مثلاً «تیمو ایستاده» برای «خوردن») با آن تناقض دارد
sketched = [r["conceptId"] for r in rows if not r.get("brief")]
res = subprocess.run(["npx", "tsx", os.path.join(here, "renderSketch.tsx"), out] + sketched,
                     cwd=root, capture_output=True, text=True, check=True) if sketched else subprocess.CompletedProcess([], 0, "", "")
refs_path = os.path.join(root, "data/card-images/references.json")
REFS = json.load(open(refs_path, encoding="utf-8")) if os.path.exists(refs_path) else {}
sk = {}
for line in res.stdout.splitlines():
    if line.startswith("{"):
        d = json.loads(line); sk[d["key"]] = d
for r in rows:
    d = sk.get(r["conceptId"], {})
    shape = ("square" if r.get("aspect") == "square" else "scene") if r.get("brief") else d.get("shape", "scene")
    print(json.dumps({
        "conceptId": r["conceptId"], "en": r["en"],
        "sketch": d.get("file"),
        "aspectRatio": "SQUARE_1_1" if shape == "square" else "LANDSCAPE_3_2",
        "page": [900, 900] if shape == "square" else [1200, 800],
        "prompt": (("Use the reference images only for how the characters look (faces, hair, clothes), not for the composition. "
                    if r.get("brief") and any(REFS.get(c) for c in (r.get("cast") or [])) else "")
                   + (sketch_prompt(r, shape) if d.get("file") and not r.get("brief") else r["prompt"])),
        # مرجع ظاهر شخصیت‌ها (حداکثر سه): imageReferences = [{type: MEDIA, id}]
        "references": (list(dict.fromkeys(([REFS["_style"]] if REFS.get("_style") and r.get("cast") else []) + [REFS[c] for c in (r.get("cast") or []) if REFS.get(c)]))[:3]) if r.get("brief") else [],
    }, ensure_ascii=False))
