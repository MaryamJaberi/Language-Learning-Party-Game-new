# Architecture Notes — Dour: Language (دور: زبان)

> **Audit Date:** 2026-12-04 · **Reviewed:** 2026-12-24  
> **Status:** sections 1 and 4 describe the state *before* the change. The code for section 5 is now in place (`src/engine/antiRepetition.ts`, `src/services/remoteContentService.ts`, `src/services/versionCheckService.ts`, `components/UpdateGate.tsx`, `scripts/publish-content.mjs`). Not checked: whether the live Firestore documents and Storage files exist; the repo has no `storage.rules`.  
> **Scope:** Content storage, image pipeline, Android build architecture, repetition root-cause analysis, and server-driven content + forced update architecture.

---

## 1. Where Content Currently Lives (Pre-Migration Audit)

At the time of the audit, game content was split across **two layers**, both of which require a GitHub commit and rebuild to update:

### A. Hardcoded TypeScript Bundles (compiled into the JS app bundle)
- `cardsData.ts` — `CURATED_LANGUAGE_CARDS`, `CURATED_EN_TRANSLATIONS`, and `generateSyntheticCardsForLanguage()`.
- `c1SentencesData.ts` — C1 sentence bank.
- `multiLangDictionary.ts` — `UNIVERSAL_CONCEPTS` fallback dictionary.
- `patterns/` — pattern-workshop decks (`applyPatternDeck`).

### B. Static JSON Decks (committed to Git & served via GitHub Pages)
- Raw/master databases in `data/`:
  - `data/curatedDatabase.json` (~40 MB)
  - `data/curatedDeckDatabase.json` (~17.5 MB)
- Slimmed per-language runtime decks in `public/data/decks/` (6,910 cards, slimmed by `scripts/slimDecks.ts` from the full 8,918 in `data/decks/`):
  - `meta.json` (card IDs, `conceptId`, CEFR level including sub-levels like `A1+`, topic, type)
  - `{lang}.json` (19 language files with text, article, note, alternatives)
- Loaded lazily at runtime by `phraseBank.ts` → `contentStore.ts` (`fetchContentJSON`), which fetches from `getContentBaseUrl()` (relative `./` on web, or `https://maryamjaberi.github.io/Language-Learning-Party-Game/` when running from `file://`).
- Cached in browser Cache Storage (`dour-content-v1`) with simple stale-while-revalidate, **but without any content version manifest** — so clients cannot detect new releases deterministically on app open.

---

## 2. Where Images Are Stored

- Card illustrations live as static `.webp` files in `public/data/card-images/` (plus `public/data/art/` and `public/data/scenes/` for programmatic fallback scenes).
- Mapping files:
  - `public/data/card-images/manifest.json` (`conceptId → { file, character, w, h }`)
  - `public/data/card-images/text/{lang}.json` (normalized text → `conceptId`)
- `components/CardImage.tsx` loads `manifest.json` via `fetchContentJSON`, resolves the card's `conceptId`, and renders `<img src={getContentBaseUrl() + 'data/card-images/' + entry.file} />` with fallback to `<CardScene>`.
- Claude + Canva image planning files live in `data/card-images/plan.json` and `data/card-images/briefs.json`.

---

## 3. How the Android Version Is Built

- The Android app (`android-studio-project/`) is a **lightweight native Android WebView wrapper** (not Capacitor and not a classic TWA).
- `android-studio-project/app/src/main/java/com/solonovate/dour/MainActivity.java`:
  - Loads `BuildConfig.APP_URL` (default `https://maryamjaberi.github.io/Language-Learning-Party-Game/`) inside a native `WebView`.
  - Exposes a native `AndroidTTSBridge` (`@JavascriptInterface`) for Android `TextToSpeech` and an `AndroidNotificationBridge` for local reminders.
  - Has **zero** external AndroidX/Capacitor dependencies (`app/build.gradle`, `compileSdk 36`, `targetSdk 36`, `minSdk 24`, `versionCode 10014` and `versionName "1.1.4"` as local defaults; CI sets `10100 + run` and `1.2.<run>`).
- **Implication:** Because Android loads the live web app inside WebView, **server-driven content updates work immediately on Android without a Play Store rebuild**. A new Android AAB build is only required when native Java/Gradle/manifest code changes. `min_version` is compared with the web version in `package.json`, not with the Android `versionName`, so a new web build clears the update gate, not a new AAB.

---

## 4. Root Cause of Card Repetition (Audit Findings)

_State before `antiRepetition.ts`. Party and single-player modes are now covered; on 2026-12-24 no call that marks cards as seen was found in `screens/DuelScreen.tsx`, so the Duel part of point 6 may still be open._

1. **Multiplayer ignored seen-history completely:** `buildSessionCardPool()` in `cardsData.ts` (used by Team Party mode) never consulted `dor_seen_cards` and shuffled with biased `.sort(() => Math.random() - 0.5)`.
2. **Flat Set with no recency or frequency:** `contentEngine.ts` stored `dor_seen_cards` as a flat `string[]` with no timestamps and no view counts.
3. **Creative/Hard injections bypassed seen-filtering:** Steps 4.5 and 4.6 of `getUniqueCardsForSession()` picked from the full `pool` (including recently seen cards) before unseen cards.
4. **Random recycle on exhaustion:** When a pool was exhausted, cards were recycled in random order instead of starting a new cycle with the **least-recently-seen** cards.
5. **No guest `deviceId` or cloud merge:** Guests had no stable device ID for seen-history, and logging in did not merge local device seen-history into the user's Firestore account (`users/{uid}`).
6. **Mid-game exits lost history:** Cards were only marked seen on `EndGameScreen` / `SinglePlayerScreen` completion, not as they were played, and Duel mode never marked cards seen.

---

## 5. Target Architecture & Service Selection

### Chosen Backend: **Firebase (Firestore + Firebase Storage)**
**Reasoning:**
- Already provisioned and integrated with Google AI Studio (`projectId: vast-xerocopy-z3bk6`, `firestoreDatabaseId: ai-studio-languagelearning-8e9edc5e-f81c-4f7b-b5a5-7514d76890c8`, `storageBucket: vast-xerocopy-z3bk6.firebasestorage.app`).
- **Generous free tier:** Firestore (50K reads / 20K writes / 1 GiB storage per day) + Firebase Storage (5 GB storage, 1 GB/day download). Because content is versioned and cached on-device, each user consumes only **1–2 small Firestore reads per app open**.
- **Security rules already aligned:** `firestore.rules` already enforces `allow read: if true; allow write: if isAdmin();` on `/settings/{settingId}` and `/cards/{cardId}`, and owner-only read/write on `/users/{userId}/...`.

### Data Model & Flow
1. **Anti-Repetition (`src/engine/antiRepetition.ts`):**
   - Stores per-card history `{ count: number, lastSeenAt: number, cycle: number }` keyed by `deviceId` (generated UUID stored in `localStorage`) and synced/merged into Firestore `users/{uid}/seen_history/summary` on login (conflict-free union: `max(count)`, `max(lastSeenAt)`).
   - **Within a single game:** strict `Set<string>` guarantees zero duplicates.
   - **Across games:** weighted random sampling (Fisher-Yates + inverse-frequency & recency decay weights) strongly favors unseen and least-seen cards while preserving a natural random feel.
   - **On pool exhaustion:** automatically starts a new cycle ordered from **least-recently-seen** cards first, strictly respecting CEFR levels (including sub-levels like `A1+`, `A2+`, `B1+`, `B2+`, `C1+`) and all game filters.
2. **Server-Driven Versioned Content (`src/services/remoteContentService.ts` + `contentStore.ts`):**
   - Firestore `settings/content_manifest` stores `{ content_version, updated_at, content_base_url, images_base_url, decks_version, images_version, extra_cards_enabled }`.
   - Optional Firestore `cards/` collection allows instant hotfix/new cards without re-uploading whole decks.
   - On every app open, the client checks `content_version` against the locally cached version (`dour_content_version`). If newer, it invalidates stale cached decks/manifests and downloads the updated content into Cache Storage / IndexedDB-backed cache so offline play continues uninterrupted.
   - **Claude + Canva Pipeline (`scripts/publish-content.mjs` + `content-drop/`):** Drop new card JSONs into `content-drop/cards/` and Canva `.webp`/`.png` images into `content-drop/images/`, then run `npm run content:publish` to validate, update manifests, upload to Firebase Storage, and bump `content_version` in Firestore — zero code changes, zero GitHub deploy, zero Android build.
3. **Forced & Optional Updates (`src/services/versionCheckService.ts` + `components/UpdateGate.tsx`):**
   - Firestore `settings/app_config` stores `{ min_version, latest_version, android_store_url, message_fa, message_en }`.
   - Compared against `APP_VERSION` (from `package.json`, injected at build time via Vite `define`).
   - `current < min_version` → full-screen blocking update modal (cannot be dismissed).
   - `min_version <= current < latest_version` → dismissible "Update available" top banner (remembered per `latest_version`).
