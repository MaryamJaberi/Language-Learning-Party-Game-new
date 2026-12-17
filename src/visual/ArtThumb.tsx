/** تصویر مربعی واژهٔ دیکشنری از تکه‌های Canva (همتای LexThumb). */
import React, { useEffect, useState } from 'react';
import type { Visual } from './lexicon';
import { ArtSceneContent, placeActor, artShowsActor, artCovers, ART_FOOT, type ArtIndex } from './ArtScene';
import { FAMILY_PETS } from './animals';
import { W, H } from './places';
import { ArtSvgImage, artAssetUrl } from './ArtImage';
import LexThumb from './LexThumb';

const url = (p: string) => artAssetUrl(p);
const S = 120;

function fit(w: number, h: number, box: number) {
  const k = Math.min(box / w, box / h);
  return { w: w * k, h: h * k };
}

/** آیا این واژه تکهٔ Canva دارد؟ */
export function artHasVisual(art: ArtIndex, v: Visual): boolean {
  switch (v.kind) {
    case 'person': return artShowsActor(art, { who: v.who, x: 0, expression: v.expression, pose: v.pose, holds: v.holds });
    case 'prop': return !!art.props[v.id] && (v.with || []).every((id) => !!art.props[id]);
    case 'animal': return !!art.animals[FAMILY_PETS[v.id] || v.id];
    case 'place': return !!art.places[v.id === 'hospital' ? 'doctor' : v.id === 'outside' ? 'park' : v.id];
    case 'scene': return artCovers(art, v.spec);
  }
}

export default function ArtThumb({ visual, art, className = '', title }: { visual: Visual; art: ArtIndex; className?: string; title?: string }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
  }, [visual]);

  if (failed) {
    return <LexThumb visual={visual} className={className} title={title} />;
  }

  const handleFail = () => setFailed(true);
  let body: React.ReactNode = null;
  let viewBox = `0 0 ${S} ${S}`;
  const disc = <circle cx={60} cy={62} r={50} fill="#FFFFFF" opacity={0.75} />;
  switch (visual.kind) {
    case 'person': {
      const pl = placeActor(art, { who: visual.who, x: 0, expression: visual.expression, pose: visual.pose });
      if (!pl) break;
      // نمای نزدیک برای احساس‌ها: فقط سر و شانه
      const h = visual.portrait ? 300 : 112;
      const w = (pl.w / pl.h) * h;
      const x = 60 - w / 2;
      const y = visual.portrait ? 4 : 4;
      body = (
        <>
          {disc}
          <ArtSvgImage href={pl.src} x={pl.mirror ? -(x + w) : x} y={y} width={w} height={h} transform={pl.mirror ? 'scale(-1,1)' : undefined} onFail={handleFail} />
        </>
      );
      break;
    }
    case 'prop': {
      const p = art.props[visual.id];
      if (!p) break;
      const ground = visual.sky ? <circle cx={60} cy={62} r={50} fill="#8EC5F0" /> : disc;
      if (visual.with?.length) {
        // چند شیء کنار هم، هم‌قد
        const ids = [visual.id, ...visual.with];
        const step = 84 / ids.length;
        body = <>{ground}{ids.map((id, i) => {
          const q = art.props[id];
          // هر شیء در قاب هم‌اندازه، کمی هم‌پوشان تا هیچ‌کدام ریز نشود
          const { w, h } = fit(q.w, q.h, 64);
          const cx = 18 + step / 2 + i * step;
          return <ArtSvgImage key={id} href={url('props/' + id)} x={cx - w / 2} y={62 - h / 2} width={w} height={h} onFail={handleFail} />;
        })}</>;
        break;
      }
      const { w, h } = fit(p.w, p.h, 88);
      body = <>{ground}<ArtSvgImage href={url('props/' + visual.id)} x={60 - w / 2} y={62 - h / 2} width={w} height={h} onFail={handleFail} /></>;
      break;
    }
    case 'animal': {
      const id = FAMILY_PETS[visual.id] || visual.id;
      const p = art.animals[id];
      if (!p) break;
      const { w, h } = fit(p.w, p.h, 94);
      body = <>{disc}<ArtSvgImage href={url('animals/' + id)} x={60 - w / 2} y={62 - h / 2} width={w} height={h} onFail={handleFail} /></>;
      break;
    }
    case 'place': {
      const id = visual.id === 'hospital' ? 'doctor' : visual.id === 'outside' ? 'park' : visual.id;
      if (!art.places[id]) break;
      body = <ArtSvgImage href={url('places/' + id)} x={-60} y={0} width={240} height={160} preserveAspectRatio="xMidYMid slice" onFail={handleFail} />;
      if (visual.night) {
        // شب: آسمان تیره، ماه و چند ستاره؛ با تیرگیِ کم صحنه شبیه غروب می‌شد
        const stars = [[18, 14], [44, 24], [70, 10], [92, 30], [30, 38], [104, 12]];
        body = <>{body}<rect width={S} height={S} fill="#0E1638" opacity={0.6} />
          {stars.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={1.6} fill="#FFF6C8" />)}
          {art.props.moon && <ArtSvgImage href={url('props/moon')} x={78} y={6} width={30} height={30} onFail={handleFail} />}</>;
      }
      break;
    }
    case 'scene': {
      // روی آدم‌ها زوم کن: مربعی دور بازیگران، تا کف صحنه
      const xs = visual.spec.actors.map((a) => a.x);
      const cx = xs.reduce((s, x) => s + x, 0) / Math.max(xs.length, 1);
      const spread = xs.length ? Math.max(...xs) - Math.min(...xs) : 0;
      const size = Math.min(H, Math.max(205, spread + 150));
      const x0 = Math.max(0, Math.min(W - size, cx - size / 2));
      const y0 = Math.max(0, ART_FOOT + 6 - size);
      viewBox = `${x0} ${y0} ${size} ${size}`;
      body = <ArtSceneContent spec={visual.spec} art={art} onFail={handleFail} />;
      break;
    }
  }
  if (!body) return null;
  return (
    <svg
      viewBox={viewBox}
      width={S}
      height={S}
      style={{ aspectRatio: '1 / 1' }}
      className={className}
      role="img"
      aria-label={title || ''}
      xmlns="http://www.w3.org/2000/svg"
    >
      {visual.kind !== 'scene' && <rect width={S} height={S} rx={14} fill="#FBF0DC" />}
      {body}
    </svg>
  );
}
