// node youtube/draw_scenes.mjs <slug>  — تصویرهای art/<slug>.js را با کد می‌کشد و در media/<slug>/s1.jpg … می‌گذارد (1080x1920، بدون ابزار پولی)
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const slug = process.argv[2];
const out = path.join(ROOT, "media", slug);
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch();
const p = await b.newPage();
p.on("pageerror", e => { console.error("ERR", e.message); process.exitCode = 1; });
await p.setContent('<canvas id="c" width="1080" height="1920"></canvas>');
await p.evaluate(() => { window.cv = document.getElementById("c"); window.g = cv.getContext("2d"); window.W = 1080; window.H = 1920; });
await p.addScriptTag({ path: path.join(ROOT, "art/_people.js") });
await p.addScriptTag({ path: path.join(ROOT, "art", `${slug}.js`) });
const n = await p.evaluate(() => ART.length);
for (let i = 0; i < n; i++) {
  const d = await p.evaluate(i => { g.save(); ART[i](); g.restore(); return cv.toDataURL("image/jpeg", 0.9); }, i);
  fs.writeFileSync(path.join(out, `s${i + 1}.jpg`), Buffer.from(d.slice(23), "base64"));
}
await b.close();
console.log("ok", slug, n);
