#!/usr/bin/env node
/**
 * Dour: Language — Zero-Code Content & Image Publisher
 *
 * Usage:
 *   npm run content:dry-run                      # Validate & merge content-drop/ locally only
 *   npm run content:publish                      # Validate, merge, upload to Firebase Storage, bump Firestore content_version
 *   node scripts/publish-content.mjs --min-version 1.1.0 --latest-version 1.2.0
 *
 * Auth for Firebase upload:
 *   Set GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account.json
 *   (Download once from Firebase Console -> Project Settings -> Service Accounts)
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const DROP_CARDS_DIR = path.join(ROOT, 'content-drop', 'cards');
const DROP_IMAGES_DIR = path.join(ROOT, 'content-drop', 'images');
const PUBLIC_DECKS_DIR = path.join(ROOT, 'public', 'data', 'decks');
const PUBLIC_IMAGES_DIR = path.join(ROOT, 'public', 'data', 'card-images');
const PUBLIC_MANIFEST_PATH = path.join(ROOT, 'public', 'data', 'content-manifest.json');
const FIREBASE_CONFIG_PATH = path.join(ROOT, 'firebase-applet-config.json');

const VALID_CEFR = new Set([
  'Pre-A1', 'A0', 'A0+', 'A1', 'A1+', 'A2', 'A2+', 'B1', 'B1+', 'B2', 'B2+', 'C1', 'C1+', 'C2',
]);
const VALID_IMAGE_EXT = new Set(['.webp', '.png', '.jpg', '.jpeg']);

const args = process.argv.slice(2);
const isDryRun = args.includes('--dry-run');
const getArg = (flag) => {
  const idx = args.indexOf(flag);
  return idx >= 0 && args[idx + 1] ? args[idx + 1] : null;
};

function makeVersionString() {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  const hh = String(now.getUTCHours()).padStart(2, '0');
  const mm = String(now.getUTCMinutes()).padStart(2, '0');
  return `${y}.${m}.${d}.${hh}${mm}`;
}

function readJsonSafe(filePath, fallback) {
  if (!fs.existsSync(filePath)) return fallback;
  return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
}

function ingestDroppedCards() {
  if (!fs.existsSync(DROP_CARDS_DIR)) return { added: 0, updated: 0 };
  const files = fs.readdirSync(DROP_CARDS_DIR).filter((f) => f.endsWith('.json') && !f.startsWith('example'));
  if (files.length === 0) return { added: 0, updated: 0 };

  const metaPath = path.join(PUBLIC_DECKS_DIR, 'meta.json');
  const meta = readJsonSafe(metaPath, []);
  const metaById = new Map(meta.map((item) => [item.id, item]));
  const loadedDecks = new Map();

  const getDeck = (lang) => {
    if (!loadedDecks.has(lang)) {
      loadedDecks.set(lang, readJsonSafe(path.join(PUBLIC_DECKS_DIR, `${lang}.json`), {}));
    }
    return loadedDecks.get(lang);
  };

  let added = 0;
  let updated = 0;

  for (const file of files) {
    const raw = readJsonSafe(path.join(DROP_CARDS_DIR, file), []);
    const items = Array.isArray(raw) ? raw : raw.cards || [];
    for (const card of items) {
      if (!card.id || !card.level || !card.translations || typeof card.translations !== 'object') {
        throw new Error(`Invalid card in ${file}: missing id, level, or translations`);
      }
      if (!VALID_CEFR.has(card.level)) {
        throw new Error(`Invalid CEFR level "${card.level}" on card "${card.id}" in ${file}`);
      }
      const metaEntry = {
        id: card.id,
        conceptId: card.conceptId || card.id,
        level: card.level,
        topic: card.topic || 'CAT_EVERYDAY',
        type: card.type || 'phrase',
      };
      if (metaById.has(card.id)) {
        Object.assign(metaById.get(card.id), metaEntry);
        updated++;
      } else {
        meta.push(metaEntry);
        metaById.set(card.id, metaEntry);
        added++;
      }

      for (const [lang, entry] of Object.entries(card.translations)) {
        const deck = getDeck(lang);
        deck[card.id] = typeof entry === 'string' ? { text: entry } : entry;
      }
    }
  }

  fs.mkdirSync(PUBLIC_DECKS_DIR, { recursive: true });
  fs.writeFileSync(metaPath, JSON.stringify(meta), 'utf-8');
  for (const [lang, deck] of loadedDecks.entries()) {
    fs.writeFileSync(path.join(PUBLIC_DECKS_DIR, `${lang}.json`), JSON.stringify(deck), 'utf-8');
  }

  return { added, updated };
}

function ingestDroppedImages() {
  if (!fs.existsSync(DROP_IMAGES_DIR)) return { added: 0 };
  const files = fs.readdirSync(DROP_IMAGES_DIR).filter((f) => VALID_IMAGE_EXT.has(path.extname(f).toLowerCase()));
  if (files.length === 0) return { added: 0 };

  fs.mkdirSync(PUBLIC_IMAGES_DIR, { recursive: true });
  const manifestPath = path.join(PUBLIC_IMAGES_DIR, 'manifest.json');
  const manifest = readJsonSafe(manifestPath, {});
  const metaOverrides = readJsonSafe(path.join(DROP_IMAGES_DIR, 'images-meta.json'), {});

  let added = 0;
  for (const file of files) {
    const ext = path.extname(file);
    const conceptId = path.basename(file, ext); // File name IS the conceptId (e.g. d_coffee.webp -> conceptId "d_coffee")
    const dest = path.join(PUBLIC_IMAGES_DIR, file);
    fs.copyFileSync(path.join(DROP_IMAGES_DIR, file), dest);
    const override = metaOverrides[conceptId] || {};
    manifest[conceptId] = {
      file,
      w: override.w || 480,
      h: override.h || 480,
      ...(override.character ? { character: override.character } : {}),
    };
    added++;
  }

  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf-8');
  return { added };
}

async function publishToFirebase(version, minVersion, latestVersion) {
  const fbConfig = readJsonSafe(FIREBASE_CONFIG_PATH, {});
  const { initializeApp, applicationDefault, getApps } = await import('firebase-admin/app');
  const { getFirestore } = await import('firebase-admin/firestore');
  const { getStorage } = await import('firebase-admin/storage');

  const app = !getApps().length
    ? initializeApp({
        credential: applicationDefault(),
        projectId: fbConfig.projectId,
        storageBucket: fbConfig.storageBucket,
      })
    : getApps()[0];

  const bucket = getStorage(app).bucket();
  const db = getFirestore(app, fbConfig.firestoreDatabaseId || '(default)');

  const uploadDir = async (localDir, remotePrefix) => {
    if (!fs.existsSync(localDir)) return 0;
    let count = 0;
    const entries = fs.readdirSync(localDir, { withFileTypes: true });
    for (const entry of entries) {
      const full = path.join(localDir, entry.name);
      if (entry.isDirectory()) {
        count += await uploadDir(full, `${remotePrefix}/${entry.name}`);
      } else {
        const dest = `${remotePrefix}/${entry.name}`;
        await bucket.upload(full, {
          destination: dest,
          metadata: {
            cacheControl: entry.name.endsWith('.json')
              ? 'public, max-age=300'
              : 'public, max-age=31536000, immutable',
          },
        });
        count++;
      }
    }
    return count;
  };

  console.log('Uploading decks to Firebase Storage...');
  const decksUploaded = await uploadDir(PUBLIC_DECKS_DIR, 'content/data/decks');
  console.log(`Uploaded ${decksUploaded} deck files.`);

  console.log('Uploading card images to Firebase Storage...');
  const imagesUploaded = await uploadDir(PUBLIC_IMAGES_DIR, 'content/data/card-images');
  console.log(`Uploaded ${imagesUploaded} image files.`);

  const storageBaseUrl = `https://firebasestorage.googleapis.com/v0/b/${fbConfig.storageBucket}/o/content%2F`;
  const manifestDoc = {
    content_version: version,
    updated_at: new Date().toISOString(),
    content_base_url: storageBaseUrl,
    images_base_url: storageBaseUrl,
    decks_version: version,
    images_version: version,
    extra_cards_enabled: true,
  };

  await db.collection('settings').doc('content_manifest').set(manifestDoc, { merge: true });
  console.log(`Updated Firestore settings/content_manifest -> version ${version}`);

  if (minVersion || latestVersion) {
    const appConfigUpdate = {
      updated_at: new Date().toISOString(),
      ...(minVersion ? { min_version: minVersion } : {}),
      ...(latestVersion ? { latest_version: latestVersion } : {}),
    };
    await db.collection('settings').doc('app_config').set(appConfigUpdate, { merge: true });
    console.log('Updated Firestore settings/app_config:', appConfigUpdate);
  }
}

async function main() {
  const version = getArg('--version') || makeVersionString();
  const minVersion = getArg('--min-version');
  const latestVersion = getArg('--latest-version');

  console.log(`=== Dour Content Publisher (version: ${version}, dryRun: ${isDryRun}) ===`);
  const cardStats = ingestDroppedCards();
  const imageStats = ingestDroppedImages();
  console.log(`Cards ingested: +${cardStats.added} new, ${cardStats.updated} updated`);
  console.log(`Images ingested: +${imageStats.added} images`);

  // Update local baseline manifest
  const manifest = {
    content_version: version,
    updated_at: new Date().toISOString(),
    decks_version: version,
    images_version: version,
    extra_cards_enabled: true,
  };
  fs.writeFileSync(PUBLIC_MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n', 'utf-8');
  console.log(`Wrote local manifest: ${PUBLIC_MANIFEST_PATH}`);

  if (!isDryRun) {
    await publishToFirebase(version, minVersion, latestVersion);
  } else {
    console.log('Dry run complete. No remote Firebase writes performed.');
  }
}

main().catch((err) => {
  console.error('Publish failed:', err);
  process.exit(1);
});
