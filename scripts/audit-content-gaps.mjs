#!/usr/bin/env node
/**
 * Automated Content Gap & Story Illustration Queue Generator (Antigravity <-> Claude Sync)
 *
 * Usage:
 *   node scripts/audit-content-gaps.mjs          # Generates data/content-gaps.json & data/card-images/story-briefs.json
 *   node scripts/audit-content-gaps.mjs --check  # CI mode: validates integrity & fails on broken/missing data
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const CHECK_ONLY = process.argv.includes('--check');

function readJsonSafe(relPath, fallback) {
  const full = path.join(ROOT, relPath);
  if (!fs.existsSync(full)) return fallback;
  return JSON.parse(fs.readFileSync(full, 'utf8'));
}

// 1. Parse meta.json for CEFR & topic coverage
const meta = readJsonSafe('data/decks/meta.json', []);
const manifest = readJsonSafe('public/data/card-images/manifest.json', {});

const levelCounts = {};
const topicCounts = {};
const levelWithImages = {};
const TARGET_MIN_PER_LEVEL = {
  A0: 200,
  A1: 500,
  A2: 900,
  B1: 900,
  B2: 1200,
  C1: 1200,
  C2: 500,
};

for (const row of meta) {
  if (row?.excluded) continue;
  const raw = String(row.rawLevel || row.cefrLevel || row.level || 'unknown').trim();
  const base = raw.replace(/\+$/, '').replace(/^Pre-A1$/i, 'A0');
  levelCounts[base] = (levelCounts[base] || 0) + 1;

  const topic = String(row.topic || 'General').trim();
  topicCounts[topic] = (topicCounts[topic] || 0) + 1;

  if (manifest[row.conceptId]) {
    levelWithImages[base] = (levelWithImages[base] || 0) + 1;
  }
}

const levelGaps = Object.entries(TARGET_MIN_PER_LEVEL).map(([lvl, targetMin]) => {
  const count = levelCounts[lvl] || 0;
  const illustrated = levelWithImages[lvl] || 0;
  return {
    level: lvl,
    currentCards: count,
    targetMin,
    deficit: Math.max(0, targetMin - count),
    illustratedCards: illustrated,
    illustrationCoveragePct: count > 0 ? Math.round((illustrated / count) * 100) : 0,
    priority: count < targetMin ? 'HIGH' : illustrated < Math.min(80, count) ? 'MEDIUM' : 'OK',
  };
});

// 2. Parse shortStoriesData.ts to validate stories & build Canva art briefs
const storiesSrcPath = path.join(ROOT, 'src', 'data', 'shortStoriesData.ts');
const storiesSrc = fs.existsSync(storiesSrcPath) ? fs.readFileSync(storiesSrcPath, 'utf8') : '';

const storyRegex = /id:\s*'(story_[^']+)'[\s\S]*?level:\s*'([^']+)'[\s\S]*?emoji:\s*'([^']+)'[\s\S]*?topic:\s*\{\s*fa:\s*'([^']+)',\s*en:\s*'([^']+)'\s*\}[\s\S]*?title:\s*\{[\s\S]*?en:\s*(?:'([^']+)'|"([^"]+)")[\s\S]*?fa:\s*(?:'([^']+)'|"([^"]+)")/g;

const stories = [];
const seenStoryIds = new Set();
const errors = [];
let match;
while ((match = storyRegex.exec(storiesSrc)) !== null) {
  const id = match[1];
  const level = match[2];
  const emoji = match[3];
  const topicFa = match[4];
  const topicEn = match[5];
  const titleEn = match[6] || match[7] || '';
  const titleFa = match[8] || match[9] || '';

  if (seenStoryIds.has(id)) {
    errors.push(`Duplicate story id: ${id}`);
  }
  seenStoryIds.add(id);

  const imageFile = `${id}.webp`;
  const hasImage =
    Boolean(manifest[id]) ||
    fs.existsSync(path.join(ROOT, 'public', 'data', 'card-images', imageFile));

  stories.push({
    id,
    level,
    emoji,
    topicFa,
    topicEn,
    titleEn,
    titleFa,
    expectedImageFile: `public/data/card-images/${imageFile}`,
    hasImage,
  });
}

const requiredLevels = ['A0', 'A1', 'A2', 'B1', 'B2', 'C1'];
const storyCountByLevel = {};
for (const lvl of requiredLevels) storyCountByLevel[lvl] = 0;
for (const s of stories) {
  storyCountByLevel[s.level] = (storyCountByLevel[s.level] || 0) + 1;
}

for (const lvl of requiredLevels) {
  if ((storyCountByLevel[lvl] || 0) < 2) {
    errors.push(`CEFR level ${lvl} has fewer than 2 stories (found ${storyCountByLevel[lvl] || 0})`);
  }
}

const storyBriefs = {
  generatedAt: new Date().toISOString(),
  instructionsForClaude:
    'Generate warm, flat-editorial Dour-style 3:2 WebP illustrations (matching existing card-images style, no embedded text) and save each file to expectedImageFile, then add an entry to public/data/card-images/manifest.json keyed by story.id. ShortStoriesView.tsx will automatically display the illustration once present.',
  totalStories: stories.length,
  illustratedStories: stories.filter((s) => s.hasImage).length,
  pendingStories: stories.filter((s) => !s.hasImage).length,
  queue: stories.map((s) => ({
    id: s.id,
    level: s.level,
    titleEn: s.titleEn,
    titleFa: s.titleFa,
    topicEn: s.topicEn,
    status: s.hasImage ? 'done' : 'todo',
    expectedImageFile: s.expectedImageFile,
    canvaBrief: `Warm, friendly flat-vector illustration (3:2 ratio, no text/letters) depicting "${s.titleEn}" (${s.topicEn}) for CEFR ${s.level} language learners in the Dour character style.`,
  })),
};

const contentGapsReport = {
  generatedAt: new Date().toISOString(),
  summary: {
    totalMetaCards: meta.filter((r) => !r?.excluded).length,
    totalIllustratedConcepts: Object.keys(manifest).length,
    totalShortStories: stories.length,
    storiesNeedingArt: storyBriefs.pendingStories,
  },
  cefrLevelGaps: levelGaps,
  storyCountByLevel,
  recommendedNextBatches: [
    ...levelGaps
      .filter((g) => g.priority !== 'OK')
      .map((g) => ({
        area: `CEFR ${g.level}`,
        priority: g.priority,
        action:
          g.deficit > 0
            ? `Add ${g.deficit}+ situational cards/dialogues for ${g.level} (currently ${g.currentCards})`
            : `Create Canva illustrations for ${g.level} sentences (${g.illustrationCoveragePct}% covered)`,
      })),
    ...(storyBriefs.pendingStories > 0
      ? [
          {
            area: 'Short Stories Art (Canva)',
            priority: 'HIGH',
            action: `Illustrate ${storyBriefs.pendingStories} pending short stories listed in data/card-images/story-briefs.json`,
          },
        ]
      : []),
  ],
};

if (!CHECK_ONLY) {
  fs.mkdirSync(path.join(ROOT, 'data', 'card-images'), { recursive: true });
  fs.writeFileSync(
    path.join(ROOT, 'data', 'content-gaps.json'),
    JSON.stringify(contentGapsReport, null, 2) + '\n',
    'utf8'
  );
  fs.writeFileSync(
    path.join(ROOT, 'data', 'card-images', 'story-briefs.json'),
    JSON.stringify(storyBriefs, null, 2) + '\n',
    'utf8'
  );
  console.log(
    `[audit-content-gaps] Updated data/content-gaps.json & data/card-images/story-briefs.json (${stories.length} stories, ${storyBriefs.pendingStories} pending art).`
  );
} else {
  console.log(
    `[audit-content-gaps --check] Verified ${stories.length} stories across ${requiredLevels.length} CEFR levels and ${contentGapsReport.summary.totalMetaCards} meta cards.`
  );
}

if (errors.length > 0) {
  console.error('[audit-content-gaps] Validation errors:\n - ' + errors.join('\n - '));
  process.exit(1);
}
