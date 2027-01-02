// Render @dour_nl Dutch learning Shorts to 720x1280 H.264/AAC MP4
// Obeys shared video-standards/STANDARDS.fa.md: V20 safe zone (player.html), V34 calm mood, V35 unique music per episode.
// Usage: node youtube/render_short.mjs <slug1> [slug2 ...]
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = __dirname;
const FILM_DIR = path.join(ROOT, "film");

const FFMPEG = [
  process.env.FFMPEG_PATH,
  "C:\\Program Files\\BlueStacks_nxt\\ffmpeg.exe",
  "ffmpeg",
].find(p => p && (p === "ffmpeg" || fs.existsSync(p)));

const VCODEC = /libx264\b/.test(String(spawnSync(FFMPEG, ["-v", "error", "-encoders"]).stdout))
  ? ["-c:v", "libx264", "-preset", "medium", "-crf", "19"]
  : ["-c:v", "libopenh264", "-b:v", "2500k"];

const CHROME = [
  process.env.CHROME_PATH,
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
].find(p => p && fs.existsSync(p));

function addTone(L, R, SR, t0, freq, dur, amp, pan = 0, harmonic = 0.2) {
  const N = L.length;
  const gL = Math.cos(((pan + 1) * Math.PI) / 4) * amp;
  const gR = Math.sin(((pan + 1) * Math.PI) / 4) * amp;
  const start = Math.floor(t0 * SR);
  const len = Math.min(N - start, Math.floor(dur * SR));
  if (start < 0 || start >= N) return;
  for (let k = 0; k < len; k++) {
    const dt = k / SR;
    const env = (dt < 0.015 ? dt / 0.015 : 1) * Math.exp(-dt * (3.2 / dur));
    const v =
      Math.sin(2 * Math.PI * freq * dt) * 0.72 +
      Math.sin(2 * Math.PI * freq * 2 * dt) * harmonic * Math.exp(-dt * 4);
    L[start + k] += v * env * gL;
    R[start + k] += v * env * gR;
  }
}

function addNoiseBurst(L, R, SR, t0, dur, amp, lpMix, seedObj) {
  const N = L.length;
  const start = Math.floor(t0 * SR);
  const len = Math.min(N - start, Math.floor(dur * SR));
  if (start < 0 || start >= N) return;
  let lp = 0;
  for (let k = 0; k < len; k++) {
    seedObj.v = (seedObj.v * 1664525 + 1013904223) >>> 0;
    const w = (seedObj.v / 0xffffffff) * 2 - 1;
    lp = lp * lpMix + w * (1 - lpMix);
    const env = Math.sin((k / len) * Math.PI) * amp;
    L[start + k] += lp * env;
    R[start + k] += lp * env;
  }
}

function buildSynestheticWav(ep, durSec, outPath) {
  const SR = 44100;
  const N = Math.ceil(durSec * SR);
  const L = new Float32Array(N);
  const R = new Float32Array(N);

  // 1. Calm musical bed, uniquely composed from the slug so EVERY episode gets its own distinct tune (V34 & V35)
  let rs = 2166136261;
  for (const c of String(ep.slug || "ep")) rs = Math.imul(rs ^ c.charCodeAt(0), 16777619) >>> 0;
  const rnd = () => {
    rs = (rs + 0x6d2b79f5) >>> 0;
    let z = Math.imul(rs ^ (rs >>> 15), 1 | rs);
    z = (z + Math.imul(z ^ (z >>> 7), 61 | z)) ^ z;
    return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
  };
  const TIMBRES = {
    "felt-piano": [0.18, 2.2, 0.22],
    "kalimba-warm": [0.10, 6.0, 0.10],
    "musicbox-rain": [0.26, 3.5, 0.04],
    "music-box": [0.26, 3.5, 0.0],
    "soft-rhodes": [0.14, 1.2, 0.16],
    "electric-piano": [0.15, 1.5, 0.18],
    "marimba-warm": [0.08, 7.5, 0.12],
    "glass-blueprint": [0.24, 2.8, 0.08],
    "santur-night": [0.28, 3.2, 0.06],
    "dramatic-pulse": [0.16, 2.6, 0.24],
    "bauhaus-percussion": [0.12, 4.5, 0.16],
    "tick-focus": [0.14, 2.0, 0.14],
  };
  const [h2, h2Fade, sub] = TIMBRES[ep.audio] || TIMBRES["felt-piano"];
  const SCALES = [
    [0, 2, 4, 7, 9],
    [0, 3, 5, 7, 10],
    [0, 2, 5, 7, 9],
    [0, 2, 4, 7, 11],
    [0, 2, 3, 7, 8],
    [0, 4, 5, 7, 11],
  ];
  const scale = SCALES[Math.floor(rnd() * SCALES.length)];
  const root = 174.61 * 2 ** (Math.floor(rnd() * 12) / 12);
  const beat = 0.72 + rnd() * 0.34;
  const decay = 2.1 + rnd() * 0.7;
  const gain = 0.14;
  let deg = Math.floor(rnd() * 5), idx = 0;
  for (let t0 = 0; t0 < durSec; ) {
    const freq = root * 2 ** ((scale[deg % 5] + 12 * Math.floor(deg / 5)) / 12);
    const pan = ((idx % 4) - 1.5) * 0.22;
    const gL = Math.cos(((pan + 1) * Math.PI) / 4) * gain;
    const gR = Math.sin(((pan + 1) * Math.PI) / 4) * gain;
    const start = Math.floor(t0 * SR);
    const len = Math.min(N - start, Math.floor((decay + 0.2) * SR));
    for (let k = 0; k < len; k++) {
      const dt = k / SR;
      const env = (dt < 0.045 ? dt / 0.045 : 1) * Math.exp(-dt * (2.6 / decay));
      const v =
        Math.sin(2 * Math.PI * freq * dt) * 0.72 +
        Math.sin(2 * Math.PI * freq * 2 * dt) * h2 * Math.exp(-dt * h2Fade) +
        Math.sin(2 * Math.PI * (freq * 0.5) * dt) * sub;
      L[start + k] += v * env * gL;
      R[start + k] += v * env * gR;
    }
    idx++;
    const move = Math.floor(rnd() * 5) - 2;
    deg = Math.max(0, Math.min(7, deg + (move || 1)));
    t0 += beat * (rnd() < 0.35 ? 1 : 2);
  }

  // 2. Gentle scene transitions + Format B hourglass ticks + synesthetic de/het/verb cues
  const seedObj = { v: (rs ^ 0x9e3779b9) >>> 0 };
  let acc = 0;
  for (const sc of ep.scenes || []) {
    addNoiseBurst(L, R, SR, acc, 0.16, 0.075, 0.80, seedObj);

    if (sc.quiz) {
      const startAt = sc.quiz.startAt ?? 1.4;
      const cdDur = sc.quiz.duration ?? 3.0;
      const revealAt = sc.quiz.revealAt ?? (startAt + cdDur + 0.15);
      for (let sec = 0; sec < 3; sec++) {
        const tickT = acc + startAt + sec * (cdDur / 3);
        addTone(L, R, SR, tickT, 780 + sec * 95, 0.11, 0.09, 0, 0.25);
      }
      addTone(L, R, SR, acc + revealAt, 523.25, 0.60, 0.09, -0.2, 0.2);
      addTone(L, R, SR, acc + revealAt + 0.07, 659.25, 0.60, 0.09, 0.0, 0.2);
      addTone(L, R, SR, acc + revealAt + 0.14, 783.99, 0.70, 0.09, 0.2, 0.2);
    }

    if (sc.slots && sc.slots.length > 0) {
      sc.slots.forEach((sl, bi) => {
        const f = sl.kind === "verb" ? 440.0 : sl.kind === "time" ? 587.33 : 329.63;
        addTone(L, R, SR, acc + 0.32 + bi * 0.28, f, 0.50, sl.kind === "verb" ? 0.09 : 0.06, (bi - 1) * 0.28, 0.2);
      });
    }

    (sc.dutchBadges || []).forEach((b, bi) => {
      const cueT = acc + 0.35 + bi * 0.42;
      const pan = bi === 0 ? -0.22 : 0.22;
      const f0 = b.kind === "het" ? 261.63 : b.kind === "verb" ? 440.0 : 587.33;
      addTone(L, R, SR, cueT, f0, 0.65, 0.085, pan, 0.22);
    });

    acc += sc.dur || 9;
  }

  // Smooth fade-in (0.3s) & fade-out (1.2s)
  const fi = Math.min(N, Math.floor(0.3 * SR));
  const fo = Math.min(N, Math.floor(1.2 * SR));
  for (let i = 0; i < fi; i++) { const a = i / fi; L[i] *= a; R[i] *= a; }
  for (let i = 0; i < fo; i++) { const a = i / fo; L[N - 1 - i] *= a; R[N - 1 - i] *= a; }

  const dataBytes = N * 4;
  const buf = Buffer.alloc(44 + dataBytes);
  buf.write("RIFF", 0); buf.writeUInt32LE(36 + dataBytes, 4); buf.write("WAVE", 8);
  buf.write("fmt ", 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34);
  buf.write("data", 36); buf.writeUInt32LE(dataBytes, 40);
  let off = 44;
  for (let i = 0; i < N; i++) {
    const sl = Math.max(-0.98, Math.min(0.98, Math.tanh(L[i])));
    const sr = Math.max(-0.98, Math.min(0.98, Math.tanh(R[i])));
    buf.writeInt16LE(Math.round(sl * 32767), off); off += 2;
    buf.writeInt16LE(Math.round(sr * 32767), off); off += 2;
  }
  fs.writeFileSync(outPath, buf);
}

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png",
  ".woff2": "font/woff2", ".svg": "image/svg+xml",
};

export { buildSynestheticWav };

async function renderSlug(slug, fps = 24, outSlug = "") {
  const epPath = path.join(ROOT, "episodes", `${slug}.json`);
  const ep = JSON.parse(fs.readFileSync(epPath, "utf8"));
  const dur = (ep.scenes || []).reduce((s, x) => s + (x.dur || 9), 0) || 36;
  fs.mkdirSync(FILM_DIR, { recursive: true });
  const targetSlug = outSlug || slug;
  const outMp4 = path.join(FILM_DIR, `${targetSlug}.mp4`);
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), `dour-yt-${targetSlug}-`));
  const wavPath = path.join(tmpDir, "audio.wav");
  const chromeProfile = path.join(tmpDir, "chrome-prof");
  fs.mkdirSync(chromeProfile, { recursive: true });

  buildSynestheticWav(ep, dur, wavPath);

  const voicePath = path.join(ROOT, "media", slug, "voice.wav");
  const hasVoice = fs.existsSync(voicePath);
  const audioArgs = hasVoice
    ? [
        "-i", wavPath,
        "-i", voicePath,
        "-filter_complex", "[1:a]volume=0.22[bg];[2:a]aresample=44100,pan=stereo|c0=c0|c1=c0,volume=1.18[vo];[bg][vo]amix=inputs=2:duration=first:dropout_transition=2:normalize=0[aout]",
        "-map", "0:v", "-map", "[aout]",
      ]
    : ["-i", wavPath, "-map", "0:v", "-map", "1:a"];

  const ff = spawn(FFMPEG, [
    "-v", "error", "-y",
    "-f", "rawvideo", "-pix_fmt", "rgba", "-s", "720x1280", "-r", String(fps), "-i", "-",
    ...audioArgs,
    ...VCODEC, "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "128k",
    "-movflags", "+faststart", "-t", String(dur),
    outMp4,
  ], { stdio: ["pipe", "inherit", "inherit"] });

  let resolveDone;
  const donePromise = new Promise(res => { resolveDone = res; });
  let frameCount = 0;

  const srv = http.createServer((req, res) => {
    const u = new URL(req.url, "http://127.0.0.1");
    if (req.method === "POST" && u.pathname === "/__render_frame") {
      const chunks = [];
      req.on("data", c => chunks.push(c));
      req.on("end", () => {
        const buf = Buffer.concat(chunks);
        frameCount++;
        const ok = ff.stdin.write(buf);
        const reply = () => { res.writeHead(200); res.end("ok"); };
        if (ok) reply(); else ff.stdin.once("drain", reply);
      });
      return;
    }
    if (req.method === "POST" && u.pathname === "/__render_done") {
      res.writeHead(200); res.end("done");
      resolveDone();
      return;
    }
    const rel = decodeURIComponent(u.pathname).replace(/^\/+/, "");
    const fp = path.normalize(path.join(ROOT, rel));
    if (!fp.startsWith(ROOT) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) {
      res.writeHead(404); res.end("not found"); return;
    }
    res.writeHead(200, { "Content-Type": MIME[path.extname(fp).toLowerCase()] || "application/octet-stream" });
    fs.createReadStream(fp).pipe(res);
  });

  await new Promise(res => srv.listen(0, "127.0.0.1", res));
  const port = srv.address().port;
  const url = `http://127.0.0.1:${port}/player.html?slug=${encodeURIComponent(slug)}&fps=${fps}`;

  const ch = spawn(CHROME, [
    "--headless=new", "--disable-gpu", "--no-sandbox", "--disable-dev-shm-usage",
    "--mute-audio", "--hide-scrollbars", "--window-size=900,1400",
    `--user-data-dir=${chromeProfile}`,
    url,
  ], { stdio: "ignore" });

  await Promise.race([
    donePromise,
    new Promise((_, rej) => setTimeout(() => rej(new Error(`Timeout rendering ${slug} after ${frameCount} frames`)), 240000)),
  ]);

  ff.stdin.end();
  await new Promise((res, rej) => ff.on("close", code => code === 0 ? res() : rej(new Error(`ffmpeg exited ${code}`))));
  try { ch.kill(); } catch (_) {}
  try { srv.closeAllConnections(); } catch (_) {}
  srv.close();
  try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch (_) {}

  const kb = Math.round(fs.statSync(outMp4).size / 1024);
  console.log(`RENDERED: youtube/film/${targetSlug}.mp4 (${dur}s, ${frameCount} frames, ${kb} KB)`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  let outSlug = "";
  const slugs = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--out-slug" && args[i + 1]) { outSlug = args[++i]; }
    else slugs.push(args[i]);
  }
  const targets = slugs.length ? slugs : ["ep01-de-het-shortcut"];
  (async () => {
    for (const slug of targets) {
      await renderSlug(slug, 24, targets.length === 1 ? outSlug : "");
    }
    process.exit(0);
  })().catch(err => { console.error(err); process.exit(1); });
}
