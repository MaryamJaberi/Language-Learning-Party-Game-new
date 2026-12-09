import React from 'react';
import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, fireEvent, act } from '@testing-library/react';
import fs from 'node:fs';
import path from 'node:path';
import ArtThumb, { artHasVisual } from '../src/visual/ArtThumb';
import ArtScene, { artCovers, type ArtIndex } from '../src/visual/ArtScene';
import LexThumb from '../src/visual/LexThumb';
import { LEXICON, allEntries, type Visual } from '../src/visual/lexicon';
import { ResilientImg } from '../src/visual/ArtImage';

const mockArt: ArtIndex = {
  char: {
    yusuf: {
      neutral: { w: 150, h: 420 },
      sick: { w: 183, h: 420 },
    },
  },
  jobs: {
    doctor: { w: 130, h: 420 },
  },
  props: {
    cake: { w: 300, h: 287 },
  },
  animals: {},
  places: {
    doctor: { w: 960, h: 640 },
    home: { w: 960, h: 640 },
  },
};

function isValidWebp(filePath: string): boolean {
  if (!fs.existsSync(filePath)) return false;
  const buf = fs.readFileSync(filePath);
  return buf.length >= 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP';
}

describe('Image resilience, retry & broken-image fallback', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test('1. ArtThumb retries once on image error and falls back to LexThumb if still failing', () => {
    const visual: Visual = {
      kind: 'scene',
      spec: {
        place: 'doctor',
        actors: [
          { who: 'job:doctor', x: 270, expression: 'happy', pose: 'point', facing: 'left' },
          { who: 'yusuf', x: 140, expression: 'sick', pose: 'cough' },
        ],
      },
    };

    const { container } = render(<ArtThumb visual={visual} art={mockArt} title="at the doctor" />);
    const imagesBefore = container.querySelectorAll('image');
    expect(imagesBefore.length).toBeGreaterThan(0);

    fireEvent.error(imagesBefore[0]);
    act(() => {
      vi.advanceTimersByTime(500);
    });
    const retriedHref = container.querySelectorAll('image')[0]?.getAttribute('href') || '';
    expect(retriedHref).toContain('r=1');

    fireEvent.error(container.querySelectorAll('image')[0]);
    expect(container.querySelectorAll('image').length).toBe(0);
    expect(container.querySelector('svg')).toBeTruthy();
  });

  test('2. ArtScene falls back to code-drawn Scene when a piece fails after retry', () => {
    const spec = {
      place: 'doctor' as const,
      actors: [{ who: 'yusuf', x: 140, expression: 'sick' as const, pose: 'cough' as const }],
    };

    const { container } = render(<ArtScene spec={spec} art={mockArt} title="doctor scene" />);
    expect(container.querySelectorAll('image').length).toBeGreaterThan(0);

    fireEvent.error(container.querySelectorAll('image')[0]);
    act(() => {
      vi.advanceTimersByTime(500);
    });
    fireEvent.error(container.querySelectorAll('image')[0]);

    expect(container.querySelectorAll('image').length).toBe(0);
    expect(container.querySelector('svg')).toBeTruthy();
  });

  test('3. ResilientImg retries once with ?r=1 and invokes onFail when retry fails', () => {
    const onFail = vi.fn();
    const { container } = render(
      <ResilientImg src="./data/card-images/d_happy.webp" alt="blij" onFail={onFail} />
    );
    const img1 = container.querySelector('img');
    expect(img1).toBeTruthy();
    expect(img1?.getAttribute('src')).toBe('./data/card-images/d_happy.webp');

    fireEvent.error(img1!);
    expect(onFail).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(500);
    });
    const img2 = container.querySelector('img');
    expect(img2?.getAttribute('src')).toContain('r=1');

    fireEvent.error(img2!);
    expect(onFail).toHaveBeenCalledTimes(1);
    expect(container.querySelector('img')).toBeNull();
  });

  test('4. All art.json entries exist on disk as valid WebP files', () => {
    const artJson = JSON.parse(fs.readFileSync(path.resolve('public/data/art/art.json'), 'utf8'));
    const bad: string[] = [];

    for (const [char, poses] of Object.entries(artJson.char as Record<string, Record<string, unknown>>)) {
      for (const pose of Object.keys(poses)) {
        const f = path.resolve(`public/data/art/char/${char}_${pose}.webp`);
        if (!isValidWebp(f)) bad.push(`char/${char}_${pose}.webp`);
      }
    }
    for (const cat of ['jobs', 'props', 'animals', 'places']) {
      for (const id of Object.keys(artJson[cat] as Record<string, unknown>)) {
        const f = path.resolve(`public/data/art/${cat}/${id}.webp`);
        if (!isValidWebp(f)) bad.push(`${cat}/${id}.webp`);
      }
    }

    expect(bad).toEqual([]);
  });

  test('5. All card-images/manifest.json entries and text/*.json indexes are valid', () => {
    const manifest = JSON.parse(
      fs.readFileSync(path.resolve('public/data/card-images/manifest.json'), 'utf8')
    ) as Record<string, { file: string }>;

    const badFiles: string[] = [];
    for (const [key, entry] of Object.entries(manifest)) {
      const f = path.resolve('public/data/card-images', entry.file);
      if (!isValidWebp(f)) badFiles.push(`${key} -> ${entry.file}`);
    }
    expect(badFiles).toEqual([]);

    const textDir = path.resolve('public/data/card-images/text');
    const dangling: string[] = [];
    for (const fn of fs.readdirSync(textDir).filter((x) => x.endsWith('.json'))) {
      const idx = JSON.parse(fs.readFileSync(path.join(textDir, fn), 'utf8')) as Record<string, string>;
      for (const [phrase, cid] of Object.entries(idx)) {
        if (!manifest[cid]) dangling.push(`${fn}:${phrase}->${cid}`);
      }
    }
    expect(dangling).toEqual([]);
  });

  test('6. All 13 Picture Dictionary categories have valid art coverage and working LexThumb fallback', () => {
    const artJson = JSON.parse(fs.readFileSync(path.resolve('public/data/art/art.json'), 'utf8')) as ArtIndex;
    expect(LEXICON.length).toBeGreaterThanOrEqual(13);

    const issues: string[] = [];
    for (const cat of LEXICON) {
      for (const entry of cat.entries) {
        const { unmount } = render(<LexThumb visual={entry.visual} title={entry.en} />);
        unmount();

        if (entry.visual.kind === 'scene' && artHasVisual(artJson, entry.visual)) {
          const s = entry.visual.spec;
          const placeId = s.place === 'hospital' ? 'doctor' : s.place === 'outside' ? 'park' : s.place;
          if (placeId && !artJson.places[placeId]) issues.push(`${cat.id}/${entry.id}:missing-place:${placeId}`);
          for (const p of s.props || []) {
            if (!artJson.props[p.id]) issues.push(`${cat.id}/${entry.id}:missing-prop:${p.id}`);
          }
          for (const a of s.actors) {
            if (a.holds && a.holds !== 'phone' && !artJson.props[a.holds]) {
              issues.push(`${cat.id}/${entry.id}:missing-holds:${a.holds}`);
            }
          }
        }
      }
    }
    expect(issues).toEqual([]);
  });

  test('7. All game scenes (public/data/scenes/*.json) reference valid lex entries and art pieces', () => {
    const artJson = JSON.parse(fs.readFileSync(path.resolve('public/data/art/art.json'), 'utf8')) as ArtIndex;
    const lexIds = new Set(allEntries().map((e) => e.id));
    const scenesDir = path.resolve('public/data/scenes');
    const issues: string[] = [];

    for (const fn of fs.readdirSync(scenesDir).filter((x) => x.endsWith('.json'))) {
      const bucket = JSON.parse(fs.readFileSync(path.join(scenesDir, fn), 'utf8')) as Record<string, any>;
      for (const [cid, scene] of Object.entries(bucket)) {
        if (scene.none) continue;
        if (scene.lex) {
          if (!lexIds.has(scene.lex)) issues.push(`${fn}:${cid}:unknown-lex:${scene.lex}`);
          continue;
        }
        if (artCovers(artJson, scene)) {
          for (const p of scene.props || []) {
            if (!artJson.props[p.id]) issues.push(`${fn}:${cid}:missing-prop:${p.id}`);
          }
          for (const a of scene.actors || []) {
            if (a.holds && a.holds !== 'phone' && !artJson.props[a.holds]) {
              issues.push(`${fn}:${cid}:missing-holds:${a.holds}`);
            }
          }
        }
      }
    }
    expect(issues).toEqual([]);
  });
});
