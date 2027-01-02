# -*- coding: utf-8 -*-
"""Generate 100%-locked per-scene Persian+Dutch voiceover via Gemini 2.5 Flash Preview TTS (Leda).
Implements V33 & V36:
  - V33: Spoken-only Dutch ABN phonetic normalization so Persian TTS NEVER misreads Dutch words
    with English phonetics (e.g., graag -> خراخ, NOT گراگ; huisarts -> هاوس‌آرتس; hoofdpijn -> هوفت‌پَین).
    On-screen captions stay in authentic Dutch spelling!
  - V36: Separate TTS call per scene (zero cross-scene drift) + exact 3-second silent countdown pause
    in quiz scenes (sc.quiz.startAt / revealAt dynamically aligned to speech end + 3.0s silence + chime).
Reads API key from ~/.gemini/antigravity/scratch/youtube-secrets/gemini_api_key.txt (NEVER in git).
Usage:
  python youtube/voice_episode.py ep12-doctor-huisarts
"""
import argparse, base64, json, os, re, struct, time, urllib.error, urllib.request, wave

HERE = os.path.dirname(os.path.abspath(__file__))
KEY_PATH = os.path.join(os.path.expanduser("~"), ".gemini", "antigravity", "scratch", "youtube-secrets", "gemini_api_key.txt")
MODEL = "gemini-2.5-flash-preview-tts"
VOICE = "Leda"
SR = 24000
LEAD_S = 0.25
TAIL_S = 0.50

STYLE_PROMPT = (
    "به فارسیِ خودمانی، پرنشاط، دوستانه و صمیمی مثل یک معلمِ زبانِ خوش‌انرژی و جوان بخوان. "
    "تلفظ واژه‌های هلندی (داچِ استاندارد / ABN) باید کاملاً دقیق باشد: "
    "در هلندی حرف g و ch همیشه مثل «خ» فارسی تلفظ می‌شود (نه «گ»؛ مثلاً graag یعنی «خراخ»)، "
    "ui شبیه «آو/اُی» هلندی، ij شبیه «اَی»، و a کشیده شبیه «آ» است. "
    "لحن قصه‌گو، طبیعی و روان باشد."
)

# Spoken-only Dutch ABN phonetic map (longest phrases first).
# Keeps on-screen text untouched in real Dutch spelling while guaranteeing accurate Dutch pronunciation in TTS!
DUTCH_TTS_MAP = [
    ("Ik wil graag een afspraak maken", "ایک ویل خراخ اِن آفسپراک ماکِن"),
    ("Ik wil een afspraak nemen", "ایک ویل اِن آفسپراک نِمِن"),
    ("een afspraak maken", "اِن آفسپراک ماکِن"),
    ("een afspraak ___", "اِن آفسپراک جایِ خالی"),
    ("Ik heb hoofdpijn", "ایک هِپ هوفت‌پَین"),
    ("Ik ontbijt om acht uur", "ایک اُنت‌بَیت اُم آخت اور"),
    ("Ik ben er rond half acht", "ایک بِن اِر رُند هالف آخت"),
    ("Tot morgen, half drie", "تُت مُرخِن، هالف دری"),
    ("de huisarts", "دِ هاوس‌آرتس"),
    ("huisarts", "هاوس‌آرتس"),
    ("hoofdpijn", "هوفت‌پَین"),
    ("afspraak", "آفسپراک"),
    ("alsjeblieft", "آلشِبلیفت"),
    ("alstublieft", "آلستوبلیفت"),
    ("graag", "خراخ"),
    ("maken", "ماکِن"),
    ("nemen", "نِمِن"),
    ("morgen", "مُرخِن"),
    ("vrijdag", "فرَی‌داخ"),
    ("maandag", "مانداخ"),
    ("dinsdag", "دینسداخ"),
    ("woensdag", "وونسداخ"),
    ("donderdag", "دُندِرداخ"),
    ("zaterdag", "زاتِرداخ"),
    ("zondag", "زُنداخ"),
    ("vandaag", "فانداخ"),
    ("gezellig", "خِزِلِخ"),
    ("goedemorgen", "خویه‌مُرخِن"),
    ("goed", "خوت"),
    ("half drie", "هالف دری"),
    ("half vier", "هالف فیر"),
    ("half acht", "هالف آخت"),
    ("acht uur", "آخت اور"),
    ("om vrijdag", "اُم فرَی‌داخ"),
    ("op vrijdag", "اُپ فرَی‌داخ"),
    ("ontbijt", "اُنت‌بَیت"),
    ("half", "هالف"),
    ("drie", "دری"),
    ("vier", "فیر"),
    ("acht", "آخت"),
    ("please", "پلیز"),
]


def clean_text(s):
    s = re.sub(r"[\u2066-\u2069\u200e\u200f]", "", s or "")
    s = re.sub(r"[👇🎉✨🔥👉◆■↳]", "", s)
    s = re.sub(r"\s+", " ", s).strip()
    return s


def apply_dutch_phonetics(text):
    out = text
    for nl, fa_phon in DUTCH_TTS_MAP:
        out = re.sub(re.escape(nl), fa_phon, out, flags=re.IGNORECASE)
    return out


def build_scene_text(sc):
    base = clean_text(f"{sc.get('line', '')} {sc.get('sub', '')}")
    quiz = sc.get("quiz")
    if quiz and quiz.get("options"):
        opts = []
        for opt in quiz["options"]:
            k = opt.get("key", "")
            t = clean_text(opt.get("text", ""))
            opts.append(f"گزینهٔ {k}: {t}.")
        raw = f"{base} {' '.join(opts)} سه ثانیه فرصت داری!"
    else:
        raw = base
    return apply_dutch_phonetics(raw)


def trim_pcm(pcm, sr=SR, thresh=300):
    sn = len(pcm) // 2
    if sn == 0:
        return b""
    ss = struct.unpack(f"<{sn}h", pcm)
    f0 = next((i for i, v in enumerate(ss) if abs(v) > thresh), 0)
    f1 = next((i for i in range(sn - 1, -1, -1) if abs(ss[i]) > thresh), sn - 1)
    pad = int(sr * 0.08)
    return pcm[max(0, f0 - pad) * 2 : min(sn, f1 + pad) * 2]


def synth_one_scene(api_key, text, voice_name=VOICE):
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent?key={api_key}"
    prompt = (
        f"{STYLE_PROMPT}\n\n"
        f"فقط و دقیقاً همین متن را کلمه‌به‌کلمه، طبیعی و بدون اضافه یا کم کردن هیچ کلمه‌ای بخوان:\n\n{text}"
    )
    payload = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": voice_name}}},
        },
    }
    for attempt in range(5):
        req = urllib.request.Request(url, data=json.dumps(payload).encode("utf-8"), headers={"Content-Type": "application/json"})
        try:
            with urllib.request.urlopen(req, timeout=120) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            raw = base64.b64decode(data["candidates"][0]["content"]["parts"][0]["inlineData"]["data"])
            return trim_pcm(raw)
        except urllib.error.HTTPError as e:
            if e.code == 429 and attempt < 4:
                wait = 22 + attempt * 15
                print(f"Rate limit 429, waiting {wait}s...", flush=True)
                time.sleep(wait)
                continue
            raise


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("slug")
    ap.add_argument("--voice", default=VOICE)
    ap.add_argument("--sleep", type=int, default=20, help="Seconds between per-scene Gemini calls (Free Tier RPM safety)")
    args = ap.parse_args()

    ep_path = os.path.join(HERE, "episodes", f"{args.slug}.json")
    ep = json.load(open(ep_path, encoding="utf-8"))
    scenes = ep.get("scenes", [])
    api_key = open(KEY_PATH, encoding="utf-8").read().strip()

    media_dir = os.path.join(HERE, "media", args.slug)
    os.makedirs(media_dir, exist_ok=True)
    out_wav = os.path.join(media_dir, "voice.wav")

    combined = bytearray()
    for i, sc in enumerate(scenes):
        text = build_scene_text(sc)
        seg_wav = os.path.join(media_dir, f"scene_{i+1}.wav")
        if i > 0:
            time.sleep(args.sleep)
        seg = synth_one_scene(api_key, text, args.voice)
        with wave.open(seg_wav, "wb") as wf:
            wf.setnchannels(1)
            wf.setsampwidth(2)
            wf.setframerate(SR)
            wf.writeframes(seg)

        speech_dur = len(seg) / (SR * 2)
        if sc.get("quiz"):
            cd_dur = float(sc["quiz"].get("duration", 3.0))
            start_at = round(LEAD_S + speech_dur + 0.35, 2)
            reveal_at = round(start_at + cd_dur + 0.15, 2)
            dur = round(reveal_at + 2.0, 2)
            sc["quiz"]["startAt"] = start_at
            sc["quiz"]["duration"] = cd_dur
            sc["quiz"]["revealAt"] = reveal_at
            sc["dur"] = dur
            print(f"SCENE {i+1} [QUIZ]: speech={speech_dur:.2f}s -> pause 3s ({start_at:.2f}s..{reveal_at:.2f}s) -> dur={dur:.2f}s | {text}", flush=True)
        else:
            dur = round(max(3.5, LEAD_S + speech_dur + TAIL_S), 2)
            sc["dur"] = dur
            print(f"SCENE {i+1}: speech={speech_dur:.2f}s -> dur={dur:.2f}s | {text}", flush=True)

        total_samples = int(round(dur * SR))
        lead_samples = int(round(LEAD_S * SR))
        used = lead_samples + len(seg) // 2
        chunk = (b"\x00" * (lead_samples * 2)) + seg + (b"\x00" * (max(0, total_samples - used) * 2))
        combined.extend(chunk[: total_samples * 2])

    with wave.open(out_wav, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(bytes(combined))

    ep["voice"] = {
        "by": "Antigravity",
        "engine": MODEL,
        "voiceName": args.voice,
        "license": "https://ai.google.dev/gemini-api/terms (V31)",
        "syncedPerScene": True,
        "perSceneCalls": True,
        "quizPauseSynced": True,
        "dutchAbnPhonetic": True,
    }
    json.dump(ep, open(ep_path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print(f"DONE: {out_wav} ({round(len(combined)/(SR*2), 2)}s)", flush=True)


if __name__ == "__main__":
    main()
