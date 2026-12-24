# How to Add New Content & Images (Zero Code Changes)

This folder (`content-drop/`) is the drop-in staging pipeline for adding new cards, translations, and **Claude + Canva** illustrations **without touching code, pushing to GitHub, or rebuilding Android**.

---

## 1. Adding New Cards / Sentences
1. Drop any `.json` file into `content-drop/cards/` (create the folder if it is missing; see `content-drop/example-cards.json` for the exact schema).
2. Supported CEFR levels include sub-levels: `Pre-A1`, `A0`, `A0+`, `A1`, `A1+`, `A2`, `A2+`, `B1`, `B1+`, `B2`, `B2+`, `C1`, `C1+`, `C2`.

## 2. Adding New Images (Claude + Canva Pipeline)
1. Export your illustration from Canva as `.webp` (recommended, 480×480 for words or 720×480 for scenes) or `.png`.
2. Name the file after the card's `conceptId` — for example: `d_umbrella.webp` or `pat_nl_01.webp`.
3. Drop the image file into `content-drop/images/` (create the folder if it is missing).
4. Without metadata an image is recorded as 480×480. For a 720×480 scene, or to name the character, add an entry in `content-drop/images/images-meta.json`:
   ```json
   {
     "d_umbrella": { "w": 720, "h": 480, "character": "eva" }
   }
   ```

## 3. Publish Live to All Users (Web + Android)
1. First verify locally. Nothing is uploaded, but the command does rewrite `public/data/content-manifest.json` and copies dropped cards and images into `public/data/`, so check `git status` afterwards:
   ```bash
   npm run content:dry-run
   ```
2. Publish to Firebase Storage & bump `content_version` in Firestore (requires `GOOGLE_APPLICATION_CREDENTIALS` pointing to your Firebase service account JSON):
   ```bash
   npm run content:publish
   ```
3. On the very next app open, every Web and Android user automatically detects the new `content_version`, downloads the updated decks/images, and caches them for offline play.

## 4. Triggering a Forced or Optional App Update (Optional)
You can also update `min_version` / `latest_version` in Firestore `settings/app_config` with the same command. It publishes the content and bumps `content_version` too. `min_version` is compared with the web version in `package.json`, not with the Android version, so never set it higher than the version already live: every player would be locked out.
```bash
node scripts/publish-content.mjs --min-version 1.1.0 --latest-version 1.2.0
```

This pipeline is a second way to ship content. Card images normally go through pull requests ([`scripts/card-images/README.md`](../scripts/card-images/README.md)).
