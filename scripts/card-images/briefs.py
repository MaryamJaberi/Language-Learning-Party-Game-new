"""«بریف تصویر»: قلب ایجنت تصویرسازی.

پیش از هر تصویر، یک بریف کوتاه نوشته می‌شود که می‌گوید تصویر چه معنایی را باید برساند.
بریف‌ها در data/card-images/briefs.json هستند و پرامپت Canva از روی آن‌ها ساخته می‌شود.
قاعده‌ها و دلیل‌هایشان در scripts/card-images/README.md («بریف و داوری») آمده است.

ساختار هر بریف:
  kind     یکی از KINDS (نوع کارت؛ هر نوع قاعدهٔ طراحی خودش را دارد)
  idea     معنایی که بیننده باید بی‌هیچ نوشته‌ای بفهمد (یک جمله)
  moment   لحظهٔ دیدنی: چه کسی، چه کاری، با چه چیزی، و دلیلِ دیدنیِ آن
  hook     یک جزئیات که همین معنا را می‌رساند و تصویر را از کارت‌های همسایه جدا می‌کند (نه تزئین)
  show     چیزهایی که حتماً باید دیده شوند
  avoid    چیزهایی که تصویر را با کارت دیگری اشتباه می‌کنند، یا معنای غلط می‌دهند
  cast     شخصیت‌های فامیل (کلیدهای CHAR در build_plan.py)
  format   single (یک صحنه) یا contrast (دو نیمه کنار هم: بله/نه، پیش/پس، بیشتر/کمتر)
  reply    (کارت جمله) پاسخ نفر دوم به جمله، به انگلیسی ساده؛ در تصویر با کار و چیزها نشان داده می‌شود، نه با نوشته
  reply_show  آنچه پاسخ را در تصویر دیدنی می‌کند (مثلاً «سام توپ فوتبال را بالا گرفته»)
  cat      دستهٔ موضوعیِ صحنه، یکی از دسته‌های بازی (CAT_FOOD، CAT_HEALTH، …؛ src/visual/topicCategories.ts)؛
           دیکشنری تصویری کارت را زیر همین دسته نشان می‌دهد
  reply_tr ترجمهٔ پاسخ به زبان‌های بازی {"nl": "...", "fa": "...", ...} تا اپ گفت‌وگو را به زبانِ کارت نشان دهد
  lines    (کارت گفت‌وگو، ۲ تا ۴ خط؛ خط بی‌id می‌تواند "tr" داشته باشد مثل reply_tr) [{"by": شخصیت, "text": جمله, "id": conceptId اختیاری}]
           خط‌هایی که id دارند کارت‌های دیگر دسته‌اند و همین یک تصویر را می‌گیرند (مریم، آذر ۱۴۰۵:
           «ببین کدوم جمله‌ها رو میشه باهم تو یه مکالمه برد»). بریف روی conceptId خط اول نوشته می‌شود.
"""
import json, os, re

KINDS = {
    # [قاعدهٔ طراحی برای Canva، نسبت تصویر]
    "relation": ("Family-relation picture. When the word names a child's relative, Timo (the 8-year-old boy in the green dinosaur t-shirt) is the reference child. "
                 "The relative named by the word is in full colour, in front and in the centre; the people who explain the link "
                 "are drawn smaller and softer in the background. The relation must be readable from who touches whom.", "square"),
    "feeling": ("Feeling picture: a head-and-shoulders close-up with the face filling most of the frame, plus the CAUSE of the "
                "feeling clearly visible beside the person, so this feeling cannot be confused with a similar one.", "square"),
    "action": ("Action picture: one person frozen in the middle of the action, the object of the action clearly visible, "
               "full body, simple background. Movement lines are allowed; sound marks are not.", "square"),
    "object": ("Picture-dictionary object: the object alone, large and centred, in its real colours, shown in the state that "
               "shows what it is for. No face on the object, no person unless the brief says so.", "square"),
    "place": ("Place picture: a wide, simple view of the place with the one or two features that make it unmistakable.", "landscape"),
    "scene": ("Everyday scene for a phrase: the exact moment someone would say it. Show the REASON for saying it and the "
              "listener's reaction. One focal point; everything else plain. Real everyday setting in the Netherlands.", "landscape"),
    "contrast": ("Two panels side by side with a thin divider, same people and setting in both, changed in one way only, "
                 "so the difference is the meaning.", "landscape"),
}

REQUIRED = ("kind", "idea", "moment", "show")


def load_briefs(root):
    p = os.path.join(root, "data/card-images/briefs.json")
    return json.load(open(p, encoding="utf-8")) if os.path.exists(p) else {}


def check_brief(key, b):
    """اشکال‌های یک بریف (فهرست خالی یعنی درست)."""
    errs = [f"{key}: missing {f}" for f in REQUIRED if not b.get(f)]
    if b.get("kind") and b["kind"] not in KINDS:
        errs.append(f"{key}: unknown kind {b['kind']}")
    text = " ".join(str(b.get(f, "")) for f in ("moment", "hook"))
    if re.search(r"\b(caption|labell?ed|sign saying|text reading|saying the word|written on)\b", text, re.I):
        errs.append(f"{key}: asks for writing in the picture")
    if re.search(r"\b(smiling|happy) (and|on a plain)|standing and smiling", b.get("moment", ""), re.I) and b.get("kind") != "feeling":
        errs.append(f"{key}: moment is a pose, not the meaning")
    return errs


def brief_prompt(row, b, char_desc, style, style_thing):
    """پرامپت Canva از روی بریف. ترتیب: معنا ← لحظه ← قاعدهٔ نوع ← باید/نباید ← شخصیت‌ها ← سبک."""
    names = {k: k.capitalize() for k in char_desc}
    names.update({"pepper": "Pepper the cat", "biscuit": "Biscuit the dog", "coco": "Coco the parrot"})
    rule, _ = KINDS[b["kind"]]
    word = row["conceptId"].startswith("d_") or row.get("type") in ("vocabulary", "word", "dictionary")
    what = f'the word "{row["en"]}"' if word else f'the phrase "{row["en"]}"'
    if b.get("lines"):
        what = "a short conversation (" + " / ".join(l["text"] for l in b["lines"]) + ")"
    cast = b.get("cast") or []
    who = " ".join(f"{names[c]} is {char_desc[c]}." for c in cast if c in char_desc)
    dot = lambda x: x if not x or x.rstrip().endswith((".", "!", "?")) else x.rstrip() + "."
    b = {**b, **{k: dot(b.get(k, "")) for k in ("idea", "moment", "hook")}}
    parts = [
        f"Illustration for a language-learning card for {what}.",
        f"What a learner must understand from the picture alone: {b['idea']}",
        f"The moment: {b['moment']}",
        rule,
        f"Must be visible: {', '.join(b['show'])}." if b.get("show") else "",
        f"The detail that makes it stick: {b['hook']}" if b.get("hook") else "",
        (f"A short conversation in {len(b['lines'])} lines, in this order: "
         + "; ".join(f'{names.get(l["by"], l["by"].capitalize())} says "{l["text"]}"' for l in b["lines"])
         + f". Show what every line means through action and objects, never as words: {dot(b.get('reply_show', ''))} "
         "All speakers are clearly visible and turned to each other, so the picture reads as one small conversation.") if b.get("lines") else
        (f"Two people talk: the first person says \"{row['en']}\" and the second person answers \"{b['reply']}\". "
         f"Show the answer through action and objects, never as words: {dot(b.get('reply_show', ''))} "
         "Both people are clearly visible and face each other, so the picture reads as a small dialogue.") if b.get("reply") else "",
        f"Do not show: {', '.join(b['avoid'])}." if b.get("avoid") else "",
        who,
        "If anything here contradicts the meaning, follow the meaning.",
        style_thing if b["kind"] in ("object", "place") and not cast else style,
    ]
    return " ".join(p for p in parts if p)


def group_members(briefs):
    """{conceptId of a later line: conceptId of the conversation card (first line)}"""
    out = {}
    for lead, b in briefs.items():
        for l in b.get("lines") or []:
            if l.get("id") and l["id"] != lead:
                out[l["id"]] = lead
    return out


def apply_groups(plan, briefs):
    """Cards inside a conversation share the conversation's picture: same file, done when it is done."""
    by = {r["conceptId"]: r for r in plan}
    for mid, lead in group_members(briefs).items():
        m, l = by.get(mid), by.get(lead)
        if not m or not l: continue
        m["groupOf"] = lead
        m["file"] = l["file"]
        m.pop("skipReason", None)
        if l["status"] == "done":
            m["status"] = "done"
            if l.get("size"): m["size"] = l["size"]
        else:
            m["status"] = "skip"; m["skipReason"] = f"in conversation card {lead}"


def dialogue_lines(lead, b, en_of):
    """Lines of a conversation card for the app: [{"by", "id"?, "en", "tr"?}] or None.
    en_of(conceptId) gives the English text of a deck card."""
    if b.get("lines"):
        return [{k: v for k, v in {"by": l["by"], "id": l.get("id"), "en": l["text"], "tr": l.get("tr")}.items() if v} for l in b["lines"]]
    if b.get("reply") and len(b.get("cast") or []) >= 2:
        return [{"by": b["cast"][0], "id": lead, "en": en_of(lead)},
                {k: v for k, v in {"by": b["cast"][1], "en": b["reply"], "tr": b.get("reply_tr")}.items() if v}]
    return None


def aspect_for(b):
    return KINDS[b["kind"]][1]
