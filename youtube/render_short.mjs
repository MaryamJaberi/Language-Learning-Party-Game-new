// Render @dour_nl Dutch learning Shorts to 720x1280 H.264/AAC MP4 + poster JPG
// Usage: node youtube/render_short.mjs ep01-de-het-shortcut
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
  "C:\\Program Files\\BlueStacks_nxt\\ffmpeg.exe",
  "ffmpeg",
].find(p => p === "ffmpeg" || fs.existsSync(p));

/* libx264 where this ffmpeg has it, otherwise the libopenh264 build on Maryam's computer */
const VCODEC = /libx264\b/.test(String(spawnSync(FFMPEG, ["-v", "error", "-encoders"]).stdout))
  ? ["-c:v", "libx264", "-preset", "medium", "-crf", "19"]
  : ["-c:v", "libopenh264", "-b:v", "2500k"];

const CHROME = [
  process.env.CHROME_PATH,
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
].find(p => p && fs.existsSync(p));

function buildSynestheticWav(ep, durSec, outPath) {
  const SR = 44100;
  const N = Math.ceil(durSec * SR);
  const L = new Float32Array(N);
  const R = new Float32Array(N);

  // 1. Calm musical bed, composed from the slug: every episode gets its own tune (shared rule V35)
  let rs = 2166136261;
  for (const c of ep.slug) rs = Math.imul(rs ^ c.charCodeAt(0), 16777619) >>> 0;
  const rnd = () => {
    rs = (rs + 0x6d2b79f5) >>> 0;
    let z = Math.imul(rs ^ (rs >>> 15), 1 | rs);
    z = (z + Math.imul(z ^ (z >>> 7), 61 | z)) ^ z;
    return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
  };
  // [2nd harmonic, how fast it fades, octave below]: soft instruments only
  const TIMBRES = { "felt-piano": [0.18, 2.2, 0.22], "kalimba-warm": [0.10, 6, 0.10], "music-box": [0.26, 3.5, 0], "soft-rhodes": [0.14, 1.2, 0.16] };
  const [h2, h2Fade, sub] = TIMBRES[ep.audio] || TIMBRES["felt-piano"];
  const SCALES = [[0, 2, 4, 7, 9], [0, 3, 5, 7, 10], [0, 2, 5, 7, 9], [0, 2, 4, 7, 11]];
  const scale = SCALES[Math.floor(rnd() * SCALES.length)];
  const root = 196 * 2 ** (Math.floor(rnd() * 8) / 12);
  const beat = 0.8 + rnd() * 0.25;
  const decay = 2.4, gain = 0.14;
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
      const env = (dt < 0.05 ? dt / 0.05 : 1) * Math.exp(-dt * (2.6 / decay));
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
    t0 += beat * (rnd() < 0.3 ? 1 : 2);
  }

  // 2. Subtle paper-collage Foley burst + synesthetic de/het chimes on scene transitions
  let acc = 0;
  let seed = 4242;
  for (const sc of ep.scenes || []) {
    // Tactile paper rustle at scene start
    const pStart = Math.floor(acc * SR);
    const pLen = Math.min(N - pStart, Math.floor(0.18 * SR));
    let lp = 0;
    for (let k = 0; k < pLen; k++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const w = (seed / 0xffffffff) * 2 - 1;
      lp = lp * 0.82 + w * 0.18;
      const env = Math.sin((k / pLen) * Math.PI) * 0.09;
      L[pStart + k] += lp * env;
      R[pStart + k] += lp * env;
    }

    // Synesthetic badge cues: ◆ de = bright high bell (659.25 Hz), ■ het = warm lower bell (261.63 Hz)
    const badges = sc.dutchBadges || [];
    badges.forEach((b, bi) => {
      const cueT = acc + 0.35 + bi * 0.45;
      const cStart = Math.floor(cueT * SR);
      const cLen = Math.min(N - cStart, Math.floor(0.75 * SR));
      const f0 = b.kind === "het" ? 261.63 : 587.33;
      const f1 = b.kind === "het" ? 392.0 : 880.0;
      for (let k = 0; k < cLen; k++) {
        const dt = k / SR;
        const env = (dt < 0.015 ? dt / 0.015 : 1) * Math.exp(-dt * 4.5) * 0.12;
        const v = Math.sin(2 * Math.PI * f0 * dt) * 0.7 + Math.sin(2 * Math.PI * f1 * dt) * 0.3;
        L[cStart + k] += v * env * (bi === 0 ? 1.0 : 0.7);
        R[cStart + k] += v * env * (bi === 0 ? 0.7 : 1.0);
      }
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

async function renderSlug(slug, fps = 24) {
  const epPath = path.join(ROOT, "episodes", `${slug}.json`);
  const ep = JSON.parse(fs.readFileSync(epPath, "utf8"));
  const dur = (ep.scenes || []).reduce((s, x) => s + (x.dur || 9), 0) || 36;
  fs.mkdirSync(FILM_DIR, { recursive: true });
  const outMp4 = path.join(FILM_DIR, `${slug}.mp4`);
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), `dour-yt-${slug}-`));
  const wavPath = path.join(tmpDir, "audio.wav");
  const chromeProfile = path.join(tmpDir, "chrome-prof");
  fs.mkdirSync(chromeProfile, { recursive: true });

  buildSynestheticWav(ep, dur, wavPath);

  const ff = spawn(FFMPEG, [
    "-v", "error", "-y",
    "-f", "rawvideo", "-pix_fmt", "rgba", "-s", "720x1280", "-r", String(fps), "-i", "-",
    "-i", wavPath,
    "-map", "0:v", "-map", "1:a",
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
    new Promise((_, rej) => setTimeout(() => rej(new Error(`Timeout rendering ${slug} after ${frameCount} frames`)), 180000)),
  ]);

  ff.stdin.end();
  await new Promise((res, rej) => ff.on("close", code => code === 0 ? res() : rej(new Error(`ffmpeg exited ${code}`))));
  try { ch.kill(); } catch (_) {}
  try { srv.closeAllConnections(); } catch (_) {}
  srv.close();
  try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch (_) {}

  const kb = Math.round(fs.statSync(outMp4).size / 1024);
  console.log(`RENDERED: youtube/film/${slug}.mp4 (${dur}s, ${frameCount} frames, ${kb} KB)`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const slug = process.argv[2] || "ep01-de-het-shortcut";
  renderSlug(slug, 24).then(() => process.exit(0)).catch(err => { console.error(err); process.exit(1); });
}
