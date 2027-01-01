/* آدم‌ها و چیزهای مشترک برای stills/*.js: هر ویدیو رنگ، خط دور و سایهٔ خودش را در K می‌گذارد. */
window.K = { ink: "#1D3557", line: 0, shade: null, skin: "#E9B79A" };
window.kit = (() => {
  const pth = d => new Path2D(d), el = (x, y, a, b = a, r = 0) => { const p = new Path2D(); p.ellipse(x, y, a, b, r, 0, 7); return p; }, rr = (x, y, w, h, r = 20) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; };
  /* سطح: رنگ، سایهٔ سبک، خط دور */
  const S = (p, c, o = {}) => { g.save(); g.fillStyle = c; g.fill(p); if (K.shade && !o.flat) { g.save(); g.clip(p); K.shade(o.sh || [-200, -300, 400, 800], c); g.restore(); } if (K.line && o.line !== 0) { g.strokeStyle = K.ink; g.lineWidth = o.lw || K.line; g.lineJoin = g.lineCap = "round"; g.stroke(p); } g.restore(); };
  const L = (p, c = K.ink, w = 8) => { g.save(); g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = "round"; g.stroke(typeof p === "string" ? pth(p) : p); g.restore(); };
  const at = (x, y, s, r, f) => { g.save(); g.translate(x, y); g.rotate(r || 0); Array.isArray(s) ? g.scale(...s) : g.scale(s, s); f(); g.restore(); };
  const tube = (p, w, c) => { if (K.line) L(p, K.ink, w + K.line * 2); L(p, c, w); };
  const hand = (x, y, r = 0, sk = K.skin) => at(x, y, 1, r, () => { S(pth("M-34,-26 C-20,-40 26,-42 44,-26 C60,-12 60,16 44,30 C24,44 -20,42 -34,28 Z"), sk, { sh: [-40, -40, 90, 90] }); L("M18,-14 L46,-10 M20,4 L50,6 M18,20 L42,22", K.ink + "88", 3); });
  /* سر روبه‌رو. o: hair رنگ، style، look [dx,dy]، mood: smile/flat/open/sad، shut چشم بسته */
  function head(o = {}) {
    const h = o.hair || K.ink, sk = o.skin || K.skin, st = o.style || "short", [dx, dy] = o.look || [0, 0];
    if (st === "bob") S(pth("M-112,-150 C-130,-300 130,-300 112,-150 C124,-90 122,-40 104,-26 L-104,-26 C-122,-40 -124,-90 -112,-150 Z"), h, { sh: [-120, -290, 240, 270] });
    if (st === "long") S(pth("M-110,-160 C-126,-300 126,-300 110,-160 C130,-60 140,40 128,110 L-128,110 C-140,40 -130,-60 -110,-160 Z"), h, { sh: [-130, -290, 260, 400] });
    if (st === "bun") { S(el(0, -300, 58, 50), h, { sh: [-60, -350, 120, 100] }); }
    if (st === "curly") for (const [x, y, r] of [[-86, -196, 50], [-74, -252, 52], [-20, -282, 56], [40, -276, 54], [84, -238, 50], [94, -186, 44]]) S(el(x, y, r), h, { sh: [x - r, y - r, 2 * r, 2 * r] });
    S(rr(-36, -90, 72, 110, 26), sk, { sh: [-36, -90, 72, 110] });
    S(el(-92, -160, 17, 24), sk, { flat: 1 }); S(el(92, -160, 17, 24), sk, { flat: 1 });
    S(pth("M-90,-190 C-90,-280 90,-280 90,-190 C94,-110 56,-52 0,-52 C-56,-52 -94,-110 -90,-190 Z"), sk, { sh: [-90, -270, 180, 220] });
    if (o.beard) S(pth("M-88,-160 C-84,-84 -50,-44 0,-42 C50,-44 84,-84 88,-160 C70,-120 40,-124 0,-124 C-40,-124 -70,-120 -88,-160 Z"), h, { sh: [-90, -160, 180, 120] });
    if (st === "short") S(pth("M-98,-168 C-116,-300 110,-316 100,-168 C92,-196 84,-214 70,-222 C30,-206 -30,-212 -62,-228 C-80,-212 -90,-196 -98,-168 Z"), h, { sh: [-110, -300, 220, 140] });
    if (st === "bob" || st === "long") S(pth("M-96,-150 C-112,-290 112,-290 96,-150 C86,-186 70,-216 20,-232 C-20,-206 -76,-200 -96,-150 Z"), h, { sh: [-110, -290, 220, 140] });
    if (st === "bun") S(pth("M-96,-164 C-112,-292 112,-292 96,-164 C80,-206 40,-226 0,-236 C-40,-226 -80,-206 -96,-164 Z"), h, { sh: [-110, -290, 220, 130] });
    if (st === "curly") for (const [x, y, r] of [[-60, -226, 34], [-14, -240, 36], [36, -236, 34], [70, -214, 28]]) S(el(x, y, r), h, { line: 0, sh: [x - r, y - r, 2 * r, 2 * r] });
    const c = o.face || "#1b1b24"; g.save(); g.translate(dx, dy);
    for (const s of [-1, 1]) { if (o.shut) L(`M${s * 36 - 14},-156 q14,${o.shut < 0 ? -14 : 12} 28,0`, c, 6); else { g.fillStyle = c; g.fill(el(s * 36, -158, 8, 11)); } L(o.mood === "sad" ? `M${s * 24},-196 L${s * 54},-186` : `M${s * 22},-190 q${s * 16},-10 ${s * 32},0`, c, 6); }
    L("M2,-146 q12,20 -4,24", c + "99", 5);
    if (o.glasses) { L(el(-36, -156, 27), c, 5); L(el(36, -156, 27), c, 5); L("M-9,-158 q9,-6 18,0", c, 5); }
    const m = o.mood || "flat"; if (m === "smile") L("M-26,-100 q26,24 52,0", c, 6); else if (m === "open") { S(pth("M-28,-106 q28,-6 56,0 q-4,40 -28,40 q-24,0 -28,-40 Z"), "#7d2230", { flat: 1, line: 0 }); g.fillStyle = "#fff"; g.fill(rr(-20, -106, 40, 10, 4)); } else if (m === "sad") L("M-20,-88 q20,-16 40,0", c, 6); else L("M-18,-94 L18,-94", c, 6);
    if (o.blush) { g.fillStyle = "rgba(230,90,80,.28)"; g.fill(el(-58, -122, 17, 11)); g.fill(el(58, -122, 17, 11)); }
    g.restore();
  }
  /* بالاتنه: مبدأ پایهٔ گردن. arms: [[شانه -1/1, آرنج x,y, دست x,y, چرخش دست], …]؛ props پیش از دست‌ها کشیده می‌شود */
  function person(x, y, s, o = {}) {
    at(x, y, s, o.r, () => {
      const c = o.top || "#E84A5F", b = o.long || 1100;
      if (o.style === "long") at(0, 0, 1, o.tilt, () => S(pth("M-110,-160 C-126,-300 126,-300 110,-160 C130,-60 140,40 128,110 L-128,110 C-140,40 -130,-60 -110,-160 Z"), o.hair || K.ink, { sh: [-130, -290, 260, 400] }));
      S(pth(`M-62,-14 C-150,4 -192,40 -204,150 L-190,${b} L190,${b} L204,150 C192,40 150,4 62,-14 C40,24 -40,24 -62,-14 Z`), c, { sh: [-204, -14, 408, b] });
      if (o.stripe) { g.save(); g.clip(pth(`M-62,-14 C-150,4 -192,40 -204,150 L-190,${b} L190,${b} L204,150 C192,40 150,4 62,-14 C40,24 -40,24 -62,-14 Z`)); for (let i = 0; i < 9; i++) { g.fillStyle = o.stripe; g.fillRect(-220, 90 + i * 62, 440, 20); } g.restore(); }
      at(0, 0, 1, o.tilt, () => head(o.style === "long" ? { ...o, style: "bob" } : o));
      L("M-62,-14 C-40,26 40,26 62,-14", K.line ? K.ink : "rgba(0,0,0,.28)", K.line || 7);
      (o.arms || []).forEach(a => tube(`M${a[0] * 160},96 Q${a[1]},${a[2]} ${a[3]},${a[4]}`, 78, o.sleeve || c));
      o.props && o.props();
      (o.arms || []).forEach(a => a[5] !== null && hand(a[3], a[4], a[5] || 0, o.skin));
    });
  }
  /* گوشی: مبدأ وسط صفحه، ۲۲۰×۴۲۰ */
  const phone = (x, y, s, r, scr, d, body = K.ink) => at(x, y, s, r, () => { S(rr(-120, -225, 240, 450, 34), body, { flat: 1 }); S(rr(-104, -200, 208, 400, 18), scr, { flat: 1, line: 0 }); if (d) { g.save(); g.clip(rr(-104, -200, 208, 400, 18)); d(); g.restore(); } });
  const bubble = (x, y, w, h, c, tx, ty, o = {}) => { const p = new Path2D(); p.roundRect(x - w / 2, y - h / 2, w, h, Math.min(h / 2, 60)); if (tx != null) { const q = Math.atan2(ty - y, tx - x), bx = x + Math.max(-w / 2 + 70, Math.min(w / 2 - 70, tx - x)), by = y + (ty > y ? h / 2 - 6 : -h / 2 + 6); const t = new Path2D(); t.moveTo(bx - 34, by); t.lineTo(tx, ty); t.lineTo(bx + 34, by); t.closePath(); S(t, c, { flat: 1 }); } S(p, c, { flat: 1, ...o }); if (tx != null && K.line) { const bx = x + Math.max(-w / 2 + 70, Math.min(w / 2 - 70, tx - x)), by = y + (ty > y ? h / 2 : -h / 2); L(`M${bx - 28},${by} L${bx + 28},${by}`, c, K.line + 5); } };
  const cup = (x, y, s, c, tea = "#B5562B") => at(x, y, s, 0, () => { L(el(86, -58, 34, 36), c, 20); K.line && (L(el(86, -58, 45, 47), K.ink, 4), L(el(86, -58, 23, 25), K.ink, 4)); S(pth("M-84,-120 L84,-120 C82,-40 60,0 40,0 L-40,0 C-60,0 -82,-40 -84,-120 Z"), c, { sh: [-84, -120, 168, 120] }); S(el(0, -120, 84, 20), tea, { flat: 1 }); });
  const steam = (x, y, s, c) => at(x, y, s, 0, () => { for (const i of [-1, 0, 1]) L(`M${i * 36},0 c-26,-34 26,-60 0,-100 c-20,-30 14,-50 4,-76`, c, 9); });
  return { pth, el, rr, S, L, at, tube, hand, head, person, phone, bubble, cup, steam };
})();
