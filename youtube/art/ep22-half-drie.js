/* هفت تصویر «half drie» به سبک پوستر باهاوس: شکل‌های تخت، دایره و نیم‌دایره. سارا موی بنفش تیره و پیراهن زرد دارد؛ آرایشگر ریش و پیش‌بند فیروزه‌ای.
   بخش مهم هر تصویر بین y=520 و y=1100 است، چون بالا کارت متن و پایین دکمه‌های یوتیوب می‌آید. */
(() => {
const { pth, el, rr, S, L, at, tube, hand, head, person, bubble } = kit;
const CR = "#F6E7C8", PU = "#5B4796", TE = "#4DB6AE", YE = "#F2B134", BR = "#C4532F", WH = "#FFFAEE", DK = "#2A2140", LT = "#BCE4E5", PK = "#EDB59A";
Object.assign(K, { ink: DK, line: 0, skin: PK, shade: ([x, y, w, h]) => { g.fillStyle = "rgba(42,33,64,.11)"; g.fillRect(x + w * .55, y - 60, w, h + 900); } });
const SARA = { style: "bob", hair: "#3A2A5E", top: YE }, BARBER = { long: 1400, style: "short", hair: "#6B3A22", beard: 1, top: TE, skin: "#D9A07E" }, MAN = { style: "curly", hair: "#2A2140", top: LT, skin: "#B97B58" };
const bg = (c, floor, fy = 1420) => { g.fillStyle = c; g.fillRect(0, 0, W, H); if (floor) { g.fillStyle = floor; g.fillRect(0, fy, W, H); } };
/* ساعت: h و m عقربه‌ها؛ h=null یعنی بی‌عقربه. half: نیم‌دایرهٔ رنگی از ۶ تا ۱۲ (نیم ساعتی که مانده) */
const clock = (x, y, r, h, m, o = {}) => at(x, y, r / 100, 0, () => {
  S(el(0, 0, 112), o.rim || PU, { flat: 1 }); S(el(0, 0, 97), WH, { flat: 1 });
  if (o.half) { g.fillStyle = o.half; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 97, Math.PI / 2, Math.PI * 1.5); g.closePath(); g.fill(); }
  g.fillStyle = DK; g.font = "800 23px Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  for (let i = 1; i <= 12; i++) { const a = i * Math.PI / 6 - Math.PI / 2, big = (o.mark || []).includes(i); if (big) { g.fillStyle = BR; g.beginPath(); g.arc(Math.cos(a) * 77, Math.sin(a) * 77, 17, 0, 7); g.fill(); } g.fillStyle = big ? WH : DK; g.fillText(i, Math.cos(a) * 77, Math.sin(a) * 77 + 1); }
  if (h != null) { const A = (h % 12 + m / 60) * Math.PI / 6 - Math.PI / 2, B = m * Math.PI / 30 - Math.PI / 2; L(`M0,0 L${Math.cos(A) * 44},${Math.sin(A) * 44}`, DK, 11); L(`M0,0 L${Math.cos(B) * 62},${Math.sin(B) * 62}`, BR, 7); }
  S(el(0, 0, 8), DK, { flat: 1 });
});
const scissors = (x, y, s, r) => at(x, y, s, r, () => { L("M-10,20 L70,-70 M10,20 L-70,-70", "#6E6886", 17); L(el(-32, 52, 26), DK, 12); L(el(32, 52, 26), DK, 12); });
const mirror = (x, y, w, h) => { S(rr(x - 22, y - 22, w + 44, h + 44, w / 2), PU, { flat: 1 }); S(rr(x, y, w, h, w / 2), LT, { flat: 1 }); g.save(); g.clip(rr(x, y, w, h, w / 2)); g.fillStyle = "rgba(255,255,255,.45)"; g.fill(pth(`M${x + w * .2},${y + h} L${x + w * .7},${y} L${x + w},${y} L${x + w * .5},${y + h} Z`)); g.restore(); };
const chair = (x, y) => { S(rr(x - 210, y - 120, 420, 620, 70), BR, { flat: 1 }); };
/* پیش‌بند اصلاح: روی تن مشتری */
const cape = (x, y, s, c) => at(x, y, s, 0, () => { S(pth("M-70,-6 C-190,20 -270,170 -300,1000 L300,1000 C270,170 190,20 70,-6 C40,28 -40,28 -70,-6 Z"), c, { sh: [-300, -10, 600, 1000] }); for (const i of [-1, 0, 1]) L(`M${i * 60},60 L${i * 150},990`, "rgba(42,33,64,.14)", 8); });
const pole = (x, y) => { S(rr(x - 34, y - 190, 68, 380, 34), WH, { flat: 1 }); g.save(); g.clip(rr(x - 34, y - 190, 68, 380, 34)); for (let i = -4; i < 9; i++) L(`M${x - 60},${y - 190 + i * 70 + 50} L${x + 60},${y - 190 + i * 70 - 10}`, i % 2 ? BR : PU, 22); g.restore(); S(el(x, y - 200, 46, 24), DK, { flat: 1 }); S(el(x, y + 200, 46, 24), DK, { flat: 1 }); };
window.ART = [
  () => {                       // ۱. آرایشگر وقت می‌دهد؛ ساعتِ بی‌عقربه در حباب
    bg(CR, TE, 1330); S(el(890, 600, 330), YE, { flat: 1 }); pole(540, 960);
    bubble(690, 590, 300, 250, WH, 800, 800); clock(690, 590, 92, null);
    person(260, 1160, .95, { ...SARA, mood: "smile", look: [12, 0] });
    person(830, 1160, .95, { ...BARBER, mood: "open", look: [-12, 0], arms: [[-1, -290, 250, -130, 120, -1]] });
    S(rr(-20, 1360, 1120, 600, 0), PU, { flat: 1 }); S(rr(-20, 1340, 1120, 44, 0), DK, { flat: 1 });
  },
  () => {                       // ۲. سارا ۳:۳۰ را تصور می‌کند
    bg(LT); S(pth("M0,1920 L0,1200 A540,540 0 0 1 1080,1200 L1080,1920 Z"), PU, { flat: 1 });
    clock(700, 730, 200, 3, 30, { rim: YE }); S(el(480, 960, 30), YE, { flat: 1 }); S(el(430, 1010, 19), YE, { flat: 1 });
    person(300, 1290, 1.05, { ...SARA, mood: "smile", look: [16, -10], tilt: .05, arms: [[1, 290, 260, 96, 20, -1.2]] });
  },
  () => {                       // ۳. ۳:۳۰ رسیده؛ صندلی پر است
    bg(PK, BR, 1380); mirror(90, 560, 360, 560); clock(590, 640, 88, 3, 30);
    person(455, 1060, .72, { ...BARBER, mood: "flat", look: [10, 4] });
    chair(230, 1190); person(230, 1200, .82, { ...MAN, mood: "smile", shut: -1 }); cape(230, 1200, .82, WH);
    at(455, 1060, .72, 0, () => { tube("M-150,100 Q-250,120 -200,-60", 78, TE); hand(-200, -70, -1.4, BARBER.skin); }); scissors(330, 940, .62, -1);
    person(835, 1230, .94, { ...SARA, mood: "sad", look: [-14, 0], tilt: -.05 }); L("M730,1260 C745,1340 770,1400 810,1450", DK, 16); S(rr(760, 1430, 170, 170, 24), PU, { flat: 1 });
  },
  () => {                       // ۴. ۲:۳۰ و نیم ساعتی که تا سه مانده
    bg(CR); S(pth("M0,1920 L0,1180 L1080,860 L1080,1920 Z"), TE, { flat: 1 }); S(rr(0, 1420, 1080, 500, 0), PU, { flat: 1 });
    clock(540, 850, 262, 2, 30, { half: "#F7D27C", mark: [3] });
    L("M414,1180 A352,352 0 0 1 414,520", BR, 22); S(pth("M396,468 L484,502 L412,566 Z"), BR, { flat: 1 });
  },
  () => {                       // ۵. راهِ دو تا سه؛ سارا درست وسط
    bg(LT, YE, 1130); S(rr(0, 1130, 1080, 800, 0), YE, { flat: 1 });
    L("M110,1180 H970", DK, 64); L("M110,1180 H540", BR, 64); L("M140,1180 H940", WH, 6);
    clock(190, 890, 96, 2, 0); clock(890, 890, 96, 3, 0, { rim: BR }); L("M190,1000 V1150", DK, 14); L("M890,1000 V1150", DK, 14);
    at(540, 1190, .86, 0, () => { L("M-40,-150 L-110,0", PU, 54); L("M40,-150 L120,-10", PU, 54); S(rr(-160, -22, 90, 36, 18), DK, { flat: 1 }); S(rr(90, -30, 90, 36, 18), DK, { flat: 1 }); });
    person(540, 850, .74, { ...SARA, long: 290, mood: "smile", look: [16, 0], arms: [[1, 290, 190, 262, 40, -.7]] });
  },
  () => {                       // ۶. half vier = ۳:۳۰؛ این بار سر وقت، روی صندلی
    bg(LT, TE, 1380); mirror(590, 560, 380, 560); clock(230, 690, 130, 3, 30, { rim: BR });
    person(470, 1070, .76, { ...BARBER, mood: "smile", look: [12, 4] });
    chair(760, 1190); person(760, 1200, .88, { ...SARA, mood: "smile", shut: -1, blush: 1 }); cape(760, 1200, .88, WH);
    at(470, 1070, .76, 0, () => { tube("M150,100 Q270,140 226,-40", 78, TE); hand(226, -50, -1.6, BARBER.skin); }); scissors(660, 930, .62, .9);
  },
  () => {                       // ۷. چالش: ساعتِ بی‌عقربه، جواب را بیننده می‌گوید
    bg(YE); S(pth("M0,1920 L0,1250 A540,420 0 0 1 1080,1250 L1080,1920 Z"), PU, { flat: 1 });
    clock(690, 840, 220, null, 0, { rim: BR });
    person(270, 1260, 1, { ...SARA, mood: "open", look: [14, -4], tilt: -.04, arms: [[1, 300, 250, 250, -40, -.9]] });
  }
];
})();
