# -*- coding: utf-8 -*-
"""Generate synced Persian+Dutch voiceover via Gemini 2.5 Flash Preview TTS (Leda) in ONE API call per episode.
Reads API key from ~/.gemini/antigravity/scratch/youtube-secrets/gemini_api_key.txt (NEVER in git).
Usage:
  python youtube/voice_episode.py ep22-half-drie
  python youtube/voice_episode.py ep10-alsjeblieft-2meanings --out-slug ep10-alsjeblieft-2meanings-voice
"""
import argparse, base64, json, os, re, struct, time, urllib.error, urllib.request, wave

HERE = os.path.dirname(os.path.abspath(__file__))
KEY_PATH = os.path.join(os.path.expanduser("~"), ".gemini", "antigravity", "scratch", "youtube-secrets", "gemini_api_key.txt")
MODEL = "gemini-2.5-flash-preview-tts"
VOICE = "Leda"
SR = 24000
LEAD_S = 0.25
TAIL_S = 0.45

STYLE_PROMPT = (
    "به فارسیِ خودمانی، پرنشاط، دوستانه و صمیمی مثل یک معلمِ زبانِ خوش‌انرژی و جوان بخوان. "
    "کلمه‌های هلندی را با تلفظ طبیعیِ هلندی ادا کن، و لحن قصه‌گو و روان باشد. "
    "بین هر خطِ جداگانه یک مکثِ کاملِ حدود یک ثانیه بگذار تا هر پرده کاملاً جدا باشد."
)


def clean_text(s):
    s = re.sub(r"[\u2066-\u2069\u200e\u200f]", "", s or "")
    s = re.sub(r"[👇🎉✨🔥👉◆■↳]", "", s)
    s = re.sub(r"\s+", " ", s).strip()
    return s


def synth_pcm(api_key, lines, voice_name=VOICE):
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent?key={api_key}"
    joined = "\n\n".join(lines)
    prompt = (
        f"{STYLE_PROMPT}\n\n"
        f"فقط و دقیقاً همین {len(lines)} خط را کلمه‌به‌کلمه بخوان (بدون شماره و بدون اضافه یا کم کردن هیچ کلمه‌ای) "
        f"و بعد از هر خط یک مکث کامل یک‌ثانیه‌ای بگذار:\n\n{joined}"
    )
    payload = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": voice_name}}},
        },
    }
    for attempt in range(4):
        req = urllib.request.Request(url, data=json.dumps(payload).encode("utf-8"), headers={"Content-Type": "application/json"})
        try:
            with urllib.request.urlopen(req, timeout=120) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            return base64.b64decode(data["candidates"][0]["content"]["parts"][0]["inlineData"]["data"])
        except urllib.error.HTTPError as e:
            if e.code == 429 and attempt < 3:
                wait = 25 + attempt * 15
                print(f"Rate limit 429, waiting {wait}s...", flush=True)
                time.sleep(wait)
                continue
            raise


def split_into_n_segments(pcm, lines, sr=SR, thresh=320):
    """Split narrated PCM into len(lines) segments using character-proportional expected cuts
    snapped to the strongest nearby silence gap (never lumping multiple scenes into one)."""
    n_scenes = len(lines)
    total = len(pcm) // 2
    samples = struct.unpack(f"<{total}h", pcm)
    win = int(sr * 0.02)
    silences = []
    in_sil = False
    start = 0
    for i in range(0, total, win):
        peak = max((abs(x) for x in samples[i : i + win]), default=0)
        if peak < thresh:
            if not in_sil:
                in_sil = True
                start = i
        else:
            if in_sil:
                in_sil = False
                dur_s = (i - start) / sr
                if dur_s >= 0.14 and start > int(sr * 0.3) and i < total - int(sr * 0.3):
                    silences.append((dur_s, (start + i) // 2))

    # Character-proportional target positions
    weights = [max(10, len(ln)) for ln in lines]
    cum = []
    s = 0
    for w in weights[:-1]:
        s += w
        cum.append(s / sum(weights))

    cuts = []
    prev = 0
    for idx, frac in enumerate(cum):
        target = int(total * frac)
        min_pos = prev + int(sr * 1.2)
        max_pos = total - int(sr * 1.2 * (len(cum) - idx))
        radius = int(sr * 4.5)
        lo = max(min_pos, target - radius)
        hi = min(max_pos, target + radius)
        cands = [(dur_s / (1.0 + abs(mid - target) / (sr * 1.5)), mid) for dur_s, mid in silences if lo <= mid <= hi]
        cut = max(cands)[1] if cands else max(min_pos, min(max_pos, target))
        cuts.append(cut)
        prev = cut

    bounds = [0] + cuts + [total]
    segs = []
    for a, b in zip(bounds[:-1], bounds[1:]):
        seg = pcm[a * 2 : b * 2]
        sn = len(seg) // 2
        if sn == 0:
            segs.append(b"")
            continue
        ss = struct.unpack(f"<{sn}h", seg)
        f0 = next((i for i, v in enumerate(ss) if abs(v) > thresh), 0)
        f1 = next((i for i in range(sn - 1, -1, -1) if abs(ss[i]) > thresh), sn - 1)
        pad = int(sr * 0.10)
        segs.append(seg[max(0, f0 - pad) * 2 : min(sn, f1 + pad) * 2])
    return segs


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("slug")
    ap.add_argument("--out-slug", default="")
    ap.add_argument("--voice", default=VOICE)
    ap.add_argument("--resplit", action="store_true", help="Re-split existing voice.wav without calling API")
    args = ap.parse_args()

    ep_path = os.path.join(HERE, "episodes", f"{args.slug}.json")
    ep = json.load(open(ep_path, encoding="utf-8"))
    scenes = ep.get("scenes", [])
    lines = [clean_text(f"{sc.get('line', '')} {sc.get('sub', '')}") for sc in scenes]

    media_dir = os.path.join(HERE, "media", args.slug)
    os.makedirs(media_dir, exist_ok=True)
    out_wav = os.path.join(media_dir, "voice.wav")

    if args.resplit and os.path.exists(out_wav):
        with wave.open(out_wav, "rb") as wf:
            raw_pcm = wf.readframes(wf.getnframes())
    else:
        api_key = open(KEY_PATH, encoding="utf-8").read().strip()
        raw_pcm = synth_pcm(api_key, lines, args.voice)
    segs = split_into_n_segments(raw_pcm, lines)

    combined = bytearray()
    for i, (sc, seg) in enumerate(zip(scenes, segs)):
        speech_dur = len(seg) / (SR * 2)
        min_dur = 6.5 if sc.get("quiz") else 3.5
        dur = round(max(min_dur, LEAD_S + speech_dur + TAIL_S), 2)
        sc["dur"] = dur
        total_samples = int(round(dur * SR))
        lead_samples = int(round(LEAD_S * SR))
        used = lead_samples + len(seg) // 2
        chunk = (b"\x00" * (lead_samples * 2)) + seg + (b"\x00" * (max(0, total_samples - used) * 2))
        combined.extend(chunk[: total_samples * 2])
        print(f"SCENE {i+1}: speech={speech_dur:.2f}s -> dur={dur:.2f}s | {lines[i]}", flush=True)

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
        "singleCall": True,
    }
    json.dump(ep, open(ep_path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print(f"DONE: {out_wav} ({round(len(combined)/(SR*2), 2)}s)", flush=True)


if __name__ == "__main__":
    main()
