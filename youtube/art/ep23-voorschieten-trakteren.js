/* هفت تصویر «voorschieten یا trakteren» به سبک چاپ ریزوگراف: سه رنگ، خط دور سرمه‌ای و سایهٔ نقطه‌ای.
   نیما موی فرفری و پلیور نارنجی دارد؛ لوته موی بور جمع‌شده و بلوز سبزآبی. بخش مهم هر تصویر بین y=520 و y=1100 است. */
(() => {
const { pth, el, rr, S, L, at, hand, person, phone, bubble, cup, steam } = kit;
const PA = "#FBF1DC", NV = "#22346B", OR = "#F2704A", GR = "#3FA79B", YE = "#F7C64B", WH = "#FFFDF6", PK = "#F7B9A4";
/* سایهٔ نقطه‌ای چاپ ریزو در نیمهٔ راست هر سطح */
const dots = (x, y, w, h, c = "rgba(34,52,107,.26)", st = 17, r = 4.4) => { g.fillStyle = c; g.beginPath(); for (let j = 0, v = y; v < y + h; v += st, j++) for (let u = x + (j % 2) * st / 2; u < x + w; u += st) { g.moveTo(u + r, v); g.arc(u, v, r, 0, 7); } g.fill(); };
Object.assign(K, { ink: NV, line: 6, skin: PK, shade: ([x, y, w, h]) => dots(x + w * .62, y, w * .5, Math.min(h, 1100)) });
const NIMA = { style: "curly", hair: NV, top: OR, skin: "#E9A57F" }, LOT = { style: "bun", hair: YE, top: GR, skin: "#FAD0BC" }, FR = { style: "short", hair: "#8A4B3A", top: YE, skin: "#C98A66", glasses: 1 };
const bg = (c, floor, fy) => { g.fillStyle = c; g.fillRect(0, 0, W, H); if (floor) { g.fillStyle = floor; g.fillRect(0, fy, W, H); dots(0, fy, W, 300, "rgba(34,52,107,.14)", 24, 5); } };
const counter = (y, c = NV) => { S(rr(-20, y, 1120, 900, 0), c, { flat: 1 }); S(rr(-20, y - 34, 1120, 56, 0), YE, { flat: 1 }); };
const lamp = (x, y, c) => { L(`M${x},0 V${y - 50}`, NV, 7); S(pth(`M${x - 90},${y} Q${x - 80},${y - 90} ${x},${y - 90} Q${x + 80},${y - 90} ${x + 90},${y} Z`), c, { flat: 1 }); };
/* دستگاه کارت؛ مبدأ وسط پایین */
const pin = (x, y, s, r = 0) => at(x, y, s, r, () => { S(rr(-62, -210, 124, 210, 20), WH, { sh: [-62, -210, 124, 210] }); S(rr(-44, -190, 88, 62, 8), GR, { flat: 1 }); g.fillStyle = NV; for (let i = 0; i < 9; i++) g.fill(rr(-42 + (i % 3) * 32, -110 + (i / 3 | 0) * 30, 22, 18, 5)); });
const card = (x, y, s, r, c = OR) => at(x, y, s, r, () => { S(rr(-75, -48, 150, 96, 14), c, { flat: 1 }); g.fillStyle = NV; g.fillRect(-72, -24, 144, 18); g.fillStyle = YE; g.fill(rr(-56, 8, 34, 24, 5)); });
const coin = (x, y, r, t = "€") => { S(el(x, y, r), YE, { sh: [x - r, y - r, 2 * r, 2 * r] }); L(el(x, y, r * .74), NV, 4); g.fillStyle = NV; g.font = `800 ${r * 1.05}px Arial, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(t, x, y + r * .06); };
const arrow = (x1, y1, cx, cy, x2, y2, c) => { L(`M${x1},${y1} Q${cx},${cy} ${x2},${y2}`, NV, 32); L(`M${x1},${y1} Q${cx},${cy} ${x2},${y2}`, c, 20); const a = Math.atan2(y2 - cy, x2 - cx); at(x2, y2, 1, a, () => S(pth("M52,0 L-14,-46 L-14,46 Z"), c, { flat: 1 })); };
const heart = (x, y, s, c = OR) => at(x, y, s, 0, () => S(pth("M0,40 C-70,-10 -50,-60 -18,-50 C-6,-46 0,-34 0,-28 C0,-34 6,-46 18,-50 C50,-60 70,-10 0,40 Z"), c, { flat: 1 }));
window.ART = [
  () => {                       // ۱. کافه: لوته کارت می‌زند، نیما کنارش
    bg(PA, PK, 1150); S(el(540, 760, 400), YE, { flat: 1, line: 0 }); lamp(300, 560, GR); lamp(800, 560, OR);
    person(265, 1130, .92, { ...NIMA, mood: "smile", look: [14, 0] });
    person(740, 1130, .92, { ...LOT, mood: "open", look: [-14, 0] });
    counter(1330); cup(110, 1300, .72, WH); cup(300, 1300, .72, WH); pin(505, 1300, .95);
    at(740, 1130, .92, 0, () => { kit.tube("M-160,100 Q-320,190 -232,0", 78, GR); card(-262, -72, .9, -.3); hand(-228, -24, -1.7, LOT.skin); });
  },
  () => {                       // ۲. نیما فکر می‌کند مهمان شده
    bg(GR, NV, 1420); S(el(660, 720, 260, 190), WH, { flat: 1 }); S(el(455, 945, 34), WH, { flat: 1 }); S(el(405, 1008, 20), WH, { flat: 1 });
    cup(620, 800, 1.35, OR); steam(620, 620, .75, NV); heart(800, 700, 1.15);
    person(300, 1290, 1.05, { ...NIMA, mood: "smile", look: [16, -10], tilt: .05, blush: 1, arms: [[1, 290, 290, 70, 190, -2.2]] });
  },
  () => {                       // ۳. شب در خانه: درخواست پول
    bg("#6E82C4", OR, 1330); S(rr(90, 540, 300, 330, 20), "#14214A", { flat: 1 }); S(el(300, 640, 44), YE, { flat: 1 }); L("M240,540 V870 M90,705 H390", WH, 9); L(rr(90, 540, 300, 330, 20), WH, 12);
    S(rr(-60, 1180, 700, 800, 90), GR, { flat: 1 });
    person(300, 1240, .95, { ...NIMA, mood: "open", look: [16, 0], tilt: -.05 });
    phone(760, 850, 1.42, .05, WH, () => { g.fillStyle = YE; g.fillRect(-104, -200, 208, 86); S(el(0, -114, 40), LOT.skin, { flat: 1, lw: 4 }); S(pth("M-40,-118 C-40,-170 40,-170 40,-118 C20,-138 -20,-138 -40,-118 Z"), YE, { flat: 1, lw: 4 }); S(el(0, -162, 16), YE, { flat: 1, lw: 4 }); cup(0, 30, .62, OR); g.fillStyle = NV; g.font = "800 50px Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("€ 3,50", 0, 82); S(rr(-80, 124, 160, 52, 26), GR, { flat: 1, lw: 4 }); });
    at(300, 1240, .95, 0, () => { kit.tube("M150,110 Q300,170 372,-130", 78, OR); hand(376, -160, -1.5, NIMA.skin); });
  },
  () => {                       // ۴. voorschieten: اول لوته به صندوق، بعد نیما به لوته
    bg(PA, GR, 1240); S(rr(0, 1240, 1080, 700, 0), GR, { flat: 1, line: 0 });
    person(180, 1040, .7, { ...NIMA, mood: "smile", look: [14, 0] }); person(515, 1040, .7, { ...LOT, mood: "smile", look: [10, 0] }); pin(840, 1120, 1.5);
    counter(1250);
    arrow(560, 690, 690, 560, 800, 712, OR); coin(688, 600, 54, "۱");
    arrow(200, 700, 330, 570, 432, 712, WH); coin(318, 604, 54, "۲");
  },
  () => {                       // ۵. trakteren: هدیه
    bg(YE, OR, 1300); for (let i = 0; i < 14; i++) at(540, 900, 1, i * Math.PI / 7, () => S(pth("M0,0 L-90,-1300 L90,-1300 Z"), "#FBD874", { flat: 1, line: 0 }));
    S(rr(-20, 1300, 1120, 700, 0), OR, { flat: 1 });
    person(540, 1050, 1, { ...LOT, mood: "open", blush: 1, arms: [[-1, -330, 210, -330, 20, -1.8], [1, 330, 210, 330, 20, -1.3]] });
    cup(200, 1030, 1.05, WH); cup(870, 1030, 1.05, WH); steam(200, 880, .6, NV); steam(870, 880, .6, NV); heart(330, 690, 1); heart(760, 690, 1);
  },
  () => {                       // ۶. هفتهٔ بعد: نیما کارت می‌زند و مهمان می‌کند
    bg(PA, PK, 1150); S(el(540, 760, 400), GR, { flat: 1, line: 0 }); lamp(300, 560, OR); lamp(800, 560, YE);
    person(300, 1130, .92, { ...NIMA, mood: "open", look: [14, 0] });
    person(820, 1130, .92, { ...LOT, mood: "smile", shut: -1, blush: 1, look: [-12, 0] });
    counter(1330); cup(760, 1300, .72, WH); cup(950, 1300, .72, WH); pin(505, 1300, .95);
    at(300, 1130, .92, 0, () => { kit.tube("M160,100 Q320,190 232,0", 78, OR); card(262, -72, .9, .3, YE); hand(228, -24, -1.4, NIMA.skin); }); heart(560, 720, 1);
  },
  () => {                       // ۷. چالش: دوستی با دو بستنی در صف از بیننده می‌پرسد
    bg(GR, YE, 1330); S(rr(640, 560, 520, 800, 30), WH, { flat: 1 }); for (let i = 0; i < 6; i++) S(pth(`M${620 + i * 90},540 h90 v90 q-45,50 -90,0 Z`), i % 2 ? WH : OR, { flat: 1 }); S(rr(690, 740, 420, 300, 16), PK, { flat: 1 });
    const ice = (x, y, c) => at(x, y, 1, 0, () => { S(pth("M-44,0 L44,0 L0,150 Z"), YE, { sh: [-44, 0, 88, 150] }); S(el(0, -30, 56), c, { sh: [-56, -86, 112, 112] }); });
    counter(1290, NV);
    at(0, 0, 1, 0, () => { person(390, 1060, 1.02, { ...FR, mood: "open", arms: [[-1, -310, 260, -250, 60, null], [1, 310, 260, 250, 60, null]] }); });
    ice(135, 1050, OR); ice(645, 1050, PK); hand(135, 1132, 0, FR.skin); hand(645, 1132, 0, FR.skin);
  }
];
})();
