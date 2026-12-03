"""Builds data/card-images/plan.json: which image each card concept gets, who is in it, and the prompt.
Run: python3 scripts/card-images/build_plan.py
Images are keyed by conceptId, so one image serves every language of that card."""
import json, hashlib, re, os, glob, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from briefs import load_briefs, brief_prompt, aspect_for, check_brief, apply_groups

# سبک ثابت همهٔ تصویرهای «دور»: چهره‌ها باید در همهٔ کارت‌ها یکی باشند (درخواست مریم، آذر ۱۴۰۵)
FACE = ("Faces in the house style of the reference images: round head, small solid dark oval eyes with one tiny white "
        "highlight, no eyelashes, simple thin curved eyebrows, small rounded nose, soft pink circle cheeks, simple "
        "curved mouth, no shading or realistic detail on the face, no big cartoon eyes.")
STYLE = ("Simple flat vector illustration for a language-learning party game card, clean rounded shapes, "
         "soft friendly faces, limited palette of lapis blue, saffron yellow and turquoise on a warm cream "
         "background, minimal background. " + FACE + " No text, no letters, no numbers written anywhere, no signs with "
         "writing, no speech bubbles.")

# The multinational family (see the persona doc «فامیل بزرگ دور»)
CHAR = {
 "rosa":  "a 72-year-old Brazilian grandmother with silver hair in a bun, round glasses, floral scarf and knitted cardigan",
 "yusuf": "a 75-year-old Iranian grandfather with a short white beard, flat cap and tweed vest",
 "marta": "a 68-year-old adventurous Brazilian woman with a short grey bob, sun hat and colorful long scarf",
 "zara":  "a 52-year-old Iranian-Brazilian cafe owner with curly dark hair tied up and a saffron apron",
 "omid":  "a 55-year-old cheerful Afghan man with a thick mustache and a blue polo shirt",
 "sam":   "a 48-year-old Iranian-Brazilian engineer with dark hair greying at the temples, rectangular glasses, shirt with rolled sleeves",
 "leila": "a 45-year-old Moroccan woman with dark hair in a ponytail, kind eyes, turquoise top",
 "dani":  "a 42-year-old Iranian-Brazilian chef with messy dark hair and a white chef jacket",
 "eva":   "a 40-year-old tall Dutch woman with straight blonde hair and a rain jacket",
 "nora":  "a 38-year-old Iranian-Brazilian woman lawyer with sleek black shoulder-length hair and a lapis blue blazer",
 "adam":  "a 27-year-old Afghan-Iranian young man with a short beard, tired happy eyes and a grey hoodie",
 "sara":  "a 28-year-old Nigerian-Dutch woman with a short pixie haircut and a camera around her neck",
 "ryan":  "a 14-year-old Afghan-Iranian boy with messy hair and a gaming headset around his neck",
 "rona":  "a 14-year-old Afghan-Iranian girl with a high ponytail and a football jersey",
 "nika":  "a 19-year-old mixed Iranian-Moroccan student girl with wavy hair and a colorful oversized sweater",
 "timo":  "an 8-year-old mixed Iranian-Moroccan boy with messy hair and a green dinosaur t-shirt",
 "luca":  "a 23-year-old Dutch-Iranian young man in a neat shirt slightly too big for him",
 "sofia": "a 26-year-old Ukrainian woman architect with wavy brown hair",
 "mia":   "a 5-year-old Dutch-Iranian girl with two pigtails and a yellow dress",
 "tony":  "a 35-year-old Brazilian man with a full beard and headphones around his neck",
 "kim":   "a 60-year-old polite Korean man with neat grey hair and a beige cardigan",
 "pepper":"a grumpy orange tabby cat with half-closed judging eyes",
 "biscuit":"a happy fluffy golden dog with a turquoise collar",
 "coco":  "a cheeky green parrot with a red tail",
}

# topic keyword -> characters who naturally appear in that situation
RULES = [
 (r"food|restaurant|drink|ordering", ["dani","zara","rosa","nika","mia"]),
 (r"shop|money|bank", ["rosa","luca","eva","sam"]),
 (r"health|emergenc|body", ["leila","yusuf","rosa","ryan"]),
 (r"work|job|occupation|negotiation|decision|plans", ["sam","luca","nora","adam","zara"]),
 (r"travel|transport|vehicle|direction|city|places", ["marta","omid","sofia","tony","eva"]),
 (r"educat|school|language|library", ["nika","timo","eva","ryan","rona"]),
 (r"hous|home|services|appointment", ["kim","sam","leila","sofia"]),
 (r"legal|bureaucra|admin|register", ["nora","sam"]),
 (r"techno|media|news", ["adam","yusuf","tony","nika"]),
 (r"family|relationship|people|introduction|personal|self|personality|celebrat|invitation", ["rosa","zara","sofia","nora","luca","yusuf"]),
 (r"sport|hobb|entertain", ["rona","omid","ryan","sara"]),
 (r"weather|nature|environment", ["marta","sara","eva","biscuit"]),
 (r"animal", ["pepper","biscuit","coco","timo"]),
 (r"feeling|emotion|complain|reassur|encourag", ["pepper","nika","leila","adam","mia"]),
 (r"idiom|wish|opinion|discourse|culture|society|speculat|doubt|reflection", ["yusuf","rosa","pepper","sofia","nora"]),
 (r"slang|informal|small ?talk|social|greeting|closing|politeness|agreement|disagree", ["nika","omid","kim","coco","tony"]),
 (r"color|number|month|day|time|basic|adjective|verb|object|everyday|clothes", ["timo","mia","eva","rosa","dani"]),
]
DEFAULT = ["sam","leila","nika","yusuf","zara","adam","eva"]
ANIMALS = {"pepper","biscuit","coco"}

def pick(topic, cid):
    t = (topic or "").lower()
    pool = DEFAULT
    for pat, chars in RULES:
        if re.search(pat, t):
            pool = chars; break
    h = int(hashlib.md5(cid.encode()).hexdigest(), 16)
    return pool[h % len(pool)]

def prompt_for(c, en, char):
    kind = c.get("type") or "phrase"
    who = CHAR[char]
    if kind == "vocabulary" and len(en.split()) <= 3:
        t = (c.get("topic") or "").lower()
        if re.search(r"job|occupation", t):
            scene = f"{who}, dressed as and working as a {en}, with the typical tools of that job"
        else:
            scene = f"a large, clear, centered {en} as the main subject, with {who} beside it reacting to it"
        return f'Card illustration for the word "{en}": {scene}. The meaning must be obvious at a glance. {STYLE}'
    extra = " Leave empty space above its head for a thought bubble that the game adds." if char in ANIMALS else ""
    return (f'Card illustration for the {kind} "{en}": {who}, in an everyday situation where someone would say '
            f'this, with a facial expression and body language that make the meaning clear.{extra} {STYLE}')

# Objects, food, animals and places keep their real colours (a blue apple teaches the wrong thing) and get no cartoon face.
STYLE_THING = ("Simple flat vector illustration for a picture dictionary, clean rounded shapes, natural true-to-life colours "
               "for the subject, warm cream background, minimal background. Objects, food and plants have no faces. "
               "No text, no letters, no numbers written anywhere, no signs with writing, no speech bubbles.")

def situation_prompt(row, sit):
    """Prompt built from the written situation (scripts/card-images/buildSituations.ts)."""
    names = {k: k.capitalize() for k in CHAR}
    names.update({"pepper": "Pepper the cat", "biscuit": "Biscuit the dog", "coco": "Coco the parrot"})
    who = " ".join(f"{names[c]} is {CHAR[c]}." for c in sit.get("cast", []) if c in CHAR)
    if sit["kind"] == "dictionary" or sit["kind"] == "word":
        head = f'Picture-dictionary illustration for the word "{row["en"]}".'
        tail = "The meaning of the word must be obvious at a glance, even to a child."
    else:
        head = f'Card illustration for the phrase "{row["en"]}".'
        tail = ("The situation must make the meaning of the phrase obvious from faces and body language alone. "
                "If any detail above contradicts the meaning of the phrase, follow the phrase.")
    thing = sit["situation"].startswith(("A single ", "A wide view")) and not sit.get("cast")
    style = STYLE_THING if thing else STYLE
    return " ".join(x for x in [head, sit["situation"], who, tail, style] if x)

def sketch_prompt(row, shape):
    """Prompt for Canva image-to-image: the code-drawn sketch (renderSketch.tsx) is the reference,
    Canva redraws it beautifully and keeps who-stands-where, poses and expressions."""
    names = {k: k.capitalize() for k in CHAR}
    names.update({"pepper": "Pepper the cat", "biscuit": "Biscuit the dog", "coco": "Coco the parrot"})
    cast = row.get("cast") or ([row["character"]] if row.get("character") else [])
    who = " ".join(f"{names[c]} is {CHAR[c]}." for c in cast if c in CHAR)
    word = row["conceptId"].startswith("d_") or row.get("type") in ("vocabulary", "word", "dictionary")
    what = f'the word "{row["en"]}"' if word else f'the phrase "{row["en"]}"'
    sit = row.get("situation") or ""
    thing = sit.startswith(("A single ", "A wide view")) and not cast
    keep = ("Keep the sketch's composition: the same people in the same places, the same poses, facial expressions and objects. "
            "Make faces, hands and body language clearer and more expressive."
            if not thing else "Keep the sketch's subject and layout, but draw it properly and beautifully.")
    if row["conceptId"].startswith("d_") and row.get("topic") == "family":
        keep = "Use the sketch for how the main character looks, but draw the scene described here, which shows the family relation."
    goal = ("The meaning must be obvious at a glance, even to a child." if word else
            "The meaning of the phrase must be obvious from faces and body language alone. "
            "If the sketch contradicts the meaning of the phrase, follow the phrase.")
    style = STYLE_THING if thing else STYLE
    style = style.replace("no speech bubbles.", "no speech bubbles, no sound marks.")
    return " ".join(x for x in [
        f"Redraw this rough sketch as a polished, beautiful illustration for a language-learning card for {what}.",
        keep, sit, who, goal, style] if x)

LEVEL_ORDER = {"easy":0,"medium":1,"hard":2,"A1":3,"A2":4,"B1":5,"B2":6,"C1":7,"C2":8}

def main():
    root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    db = [x for x in json.load(open(os.path.join(root, "data/curatedDeckDatabase.json"), encoding="utf-8")) if not x.get("excluded")]
    db.sort(key=lambda x: (LEVEL_ORDER.get(x.get("level"), 9), x["id"]))
    old = {}  # keeps status / media ids of rows already made
    plan_path = os.path.join(root, "data/card-images/plan.json")
    if os.path.exists(plan_path):
        old = {p["conceptId"]: p for p in json.load(open(plan_path, encoding="utf-8"))}
    seen, plan = {}, []
    for c in db:
        cid = c["conceptId"]
        if cid.startswith("d_") or cid.startswith("pat_"): continue
        if cid in seen:
            seen[cid]["cardIds"].append(c["id"]); continue
        en = (c["translations"].get("en") or c["translations"].get("en-US") or {}).get("text", "").strip()
        if not en: continue
        prev = old.get(cid, {})
        char = prev.get("character") or pick(c.get("topic"), cid)
        row = {
            "order": len(plan) + 1,
            "conceptId": cid,
            "cardIds": [c["id"]],
            "level": c.get("level"),
            "topic": c.get("topic"),
            "type": c.get("type"),
            "en": en,
            "character": char,
            "file": f"{cid}.webp",
            "prompt": prev.get("prompt") or prompt_for(c, en, char),
            "status": prev.get("status", "todo"),
            "canvaMediaId": prev.get("canvaMediaId"),
        }
        seen[cid] = row; plan.append(row)
    # Rows that do not come from the card database: picture dictionary (d_…) first, pattern cards (pat_…) last.
    sit_path = os.path.join(root, "data/card-images/situations.json")
    sits = json.load(open(sit_path, encoding="utf-8")) if os.path.exists(sit_path) else {}
    extra_d, extra_p = [], []
    for key, st in sits.items():
        if not (key.startswith("d_") or key.startswith("pat_")): continue
        prev = old.get(key, {})
        row = {"conceptId": key, "cardIds": [] if key.startswith("d_") else [key],
               "level": "dictionary" if key.startswith("d_") else "pattern",
               "topic": st.get("category") or "pattern", "type": st["kind"], "en": st["en"],
               "character": (st.get("cast") or [None])[0], "file": f"{key}.webp",
               "status": prev.get("status", "todo"), "canvaMediaId": prev.get("canvaMediaId")}
        (extra_d if key.startswith("d_") else extra_p).append(row)
    plan = extra_d + plan + extra_p
    # داوری و ساختِ دوباره (ایجنت تصویرسازی) هم از نقشهٔ قبلی می‌ماند
    KEEP = ("review", "redoMediaId", "redoReview", "redoDone", "size")
    for row in plan:
        prev = old.get(row["conceptId"], {})
        for k in KEEP:
            if k in prev: row[k] = prev[k]
    for i, row in enumerate(plan):
        row["order"] = i + 1
        st = sits.get(row["conceptId"])
        if st:
            row["situation"] = st["situation"]
            row["cast"] = st.get("cast", [])
            row["genericSituation"] = st.get("generic", False)
            # Generic situations (no rule matched) keep the old open prompt: Canva invents a better scene than an empty living room.
            if row["status"] != "done" and not st.get("generic"):
                row["prompt"] = situation_prompt(row, st)
        if not row.get("prompt"):
            row["prompt"] = prompt_for({"type": row["type"], "topic": row["topic"]}, row["en"], row["character"] or "sam")
    # بریف (ایجنت تصویرسازی) بر هر پرامپت خودکار مقدم است.
    # کارتی که منطق صحنه عمداً بی‌تصویر گذاشته (اصطلاح، جملهٔ بی‌لنگر) و بریف ندارد، ساخته نمی‌شود: تصویر بی‌ربط بدتر از بی‌تصویری است.
    briefs = load_briefs(root)
    scenes = {}
    for f in glob.glob(os.path.join(root, "public/data/scenes/*.json")):
        scenes.update(json.load(open(f, encoding="utf-8")))
    errors = []
    for row in plan:
        b = briefs.get(row["conceptId"])
        row.pop("brief", None); row.pop("aspect", None); row.pop("skipReason", None)
        if b and b.get("composed"):
            # از تکه‌های Canva موجود در کد ساخته می‌شود (رایگان و فوری)؛ تصویر تازه لازم نیست
            row["status"] = "skip"; row["skipReason"] = "composed from existing art"
            continue
        if b:
            errors += check_brief(row["conceptId"], b)
            row["brief"] = True
            row["aspect"] = aspect_for(b)
            if b.get("cast"): row["cast"] = b["cast"]
            # تصویری که با بریف تازه باید دوباره ساخته شود (مثلاً «پدر» و «عمو» که شبیه هم بودند)
            # تصویری که با بریف تازه دوباره ساخته می‌شود (مثلاً «پدر» و «عمو» که شبیه هم بودند).
            # وضعیتش done می‌ماند تا تصویر قبلی تا رسیدن تصویر تازه در اپ دیده شود.
            if b.get("redoOf") and row["status"] == "done" and not row.get("redoDone"):
                row["redo"] = True
            if row["status"] != "done" or row.get("redo"):
                row["prompt"] = brief_prompt(row, b, CHAR, STYLE, STYLE_THING)
                if row["status"] == "skip": row["status"] = "todo"
        elif row["status"] != "done":
            sc = scenes.get(row["conceptId"], {})
            if "none" in sc and not row["conceptId"].startswith("d_"):
                row["status"] = "skip"; row["skipReason"] = sc["none"]
            elif row["status"] == "skip":
                row["status"] = "todo"
    apply_groups(plan, briefs)
    if errors:
        print("brief problems:\n  " + "\n  ".join(errors))
    os.makedirs(os.path.dirname(plan_path), exist_ok=True)
    json.dump(plan, open(plan_path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    from collections import Counter
    st = Counter(r["status"] for r in plan)
    print(len(plan), "concepts planned:", dict(st), "| with brief:", sum(1 for r in plan if r.get("brief")))

if __name__ == "__main__":
    main()
