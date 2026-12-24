# Project Status — Dour: Language / دور: زبان (`Language-Learning-Party-Game-new`)

Last verified: 2026-12-24 (against `main` at `8597173`, by reading code, data and docs and by running the tests, the type check and the build).

## What It Is

A multilingual party game for learning languages: one phone is passed around a group, and each player has to say or guess the word or sentence on screen in the target language. Any supported language can be both the source and the target language. Content is graded by CEFR level, including in-between levels such as A1+. It also has single-player and duel modes, online rooms, spaced review, and visual "training wheels" (for example, colour for grammatical gender) that fade as the learner improves.
Sources: [`README.md`](README.md), [`docs/project-brief.fa.md`](docs/project-brief.fa.md).

## What Works Now

- **Game modes**: local party game with one phone (`App.tsx`, screens in `screens/`), single player, duel, and online party room and online duel through Firestore (`onlineRoomService.ts`). The home screen puts solo practice first. The screen and game-state flow is mapped in [`docs/STATE_MACHINES.md`](docs/STATE_MACHINES.md).
- **Languages**: 38 languages in `SUPPORTED_LANGUAGES` (`constants.tsx`). 17 of them are listed as practice-ready in `PRACTICE_READY_LANGUAGES` (fa, ar, tr, en, en-US, nl, de, fr, es, it, pt, pl, uk, zh, ja, ko, hi), and this is checked by `tests/languageCoverage.test.ts`. Per-language decks are in `data/decks/*.json` (19 deck files plus `meta.json`; en-GB, en-US and Russian are among them, and Russian is still a limited beta).
- **Card content**: 8,918 card entries in `data/decks/meta.json`. By level: A0 133, A0+ 63, A1 468, A1+ 64, A2 983, A2+ 43, B1 979, B1+ 21, B2 1,524, B2+ 21, C1 3,842, C1+ 21, C2 467, plus 242 cards with older easy/medium/hard levels and 47 collocations. The game itself loads a slimmed copy, `public/data/decks/` (6,910 cards).
- **Placement test**: the first time a player starts quick practice or Leitner in a language, an adaptive test suggests a CEFR level; it can be skipped (`src/engine/placementEngine.ts`, `components/PlacementTestModal.tsx`).
- **Picture dictionary**: words, sentences and dialogues by topic, with a level filter and normal/slow audio (`screens/PictureDictionaryScreen.tsx`).
- **Return and habit features**: daily quests, streak with freezes, badges, round-end word review and a shareable result, stored on the device (`src/services/retentionService.ts`).
- **Anti-repetition**: seen cards are tracked per device and merged into the account on sign-in (`src/engine/antiRepetition.ts`).
- **Updates without a new build**: the app checks a content version and a minimum app version in Firestore (`remoteContentService.ts`, `versionCheckService.ts`, `components/UpdateGate.tsx`). Whether the live Firestore documents are set was not checked.
- **Review and difficulty**: Leitner box review (`leitnerBoxService.ts`), mistake review (`mistakeReviewService.ts`), and an adaptive difficulty engine (`src/engine/adaptive/`, `dor-adaptive-engine.mjs`). Card pacing is in `src/engine/pacing/`.
- **Training wheels (visual-rule frameworks)**: done for **4 languages: nl, de, en, fa** (`src/engine/trainingWheels/languages/{nl,de,en,fa}.ts`). This includes gender colours (`genderColors.ts`), fading (`fadingEngine.ts`) and a "why?" explanation (`why.ts`). The design decisions and evidence grades are in [`docs/learning-aids-log.md`](docs/learning-aids-log.md).
- **Pattern mini-games** inside the existing modes: patterns for en, nl, de, fa (`patterns/`). Native-speaker equivalents exist for en, nl, de (`patterns/natives/`).
- **Card images (Canva)**: 1,262 concepts have a finished image in `public/data/card-images/` (`manifest.json`, 1,262 entries; 1,078 WebP files, because some concepts share one). See the half-done section below for the totals.
- **Code-drawn scene fallback**: SVG scenes in `src/visual/` (`autoScene.ts`, `ArtScene.tsx`) show a picture only when the sentence contains something visible to anchor it. The rules are in [`docs/card-image-logic.md`](docs/card-image-logic.md).
- **Interface translation**: core UI keys exist for all 18 interface languages. In-code strings (about 1,060) are complete in fa and en and about 80% translated in nl, ar and de; the rest of those, and all other languages, fall back to English ([`i18n/README.md`](i18n/README.md)).
- **Offline and Android**: works offline as a PWA (`vite-plugin-pwa` in `vite.config.ts`). The Android app is a thin shell that opens the website. GitHub Actions builds and signs the AAB/APK (`.github/workflows/android-release.yml`, which numbers versions `1.2.<run>`; the 1.1.4 / 10014 in `build.gradle` are only local defaults). Latest release: `android-v1.2.20` (2026-12-18). See [`android-studio-project/GOOGLE_PLAY_UPLOAD_GUIDE.md`](android-studio-project/GOOGLE_PLAY_UPLOAD_GUIDE.md).
- **Server features** (`server.ts`, Express): AI coach, venue suggestions and text-to-speech through Gemini (server-side `GEMINI_API_KEY`). These need a running server and key; the GitHub Pages build is playable without them. The leaderboard uses Firestore directly.
- **Tests**: 69 test files (vitest). No workflow runs them on pull requests yet (issue #73). Firestore rules tests (`npm run test:rules`) need the emulator.

## What Is Half-Done

- **Card images**: there are 7,705 concepts in `data/card-images/plan.json`:
  - **1,262 done** (**46% of the 2,738 concepts planned to get an image**)
  - **1,476 to do** (5 of them are drawn but not exported yet)
  - **4,967 skipped on purpose** (idioms, or sentences with nothing visible to show; see `docs/card-image-logic.md`)

  Batches of sentence and phrase cards are being added almost daily.
- **Visual-rule frameworks**: 4 of 38 languages (nl, de, en, fa). The others will be added one at a time ([`docs/project-brief.fa.md`](docs/project-brief.fa.md)).
- **In-code string translation**: complete in 2 of 18 interface languages (fa, en), about 80% in 3 more (nl, ar, de).
- **Practice-ready decks**: 17 of 38 listed languages.
- **Open design questions** ([`docs/learning-aids-log.md`](docs/learning-aids-log.md)):
  - Gender colours are not the same everywhere: Dutch *de* is cyan in the training wheels but blue in the picture dictionary (and in Maryam's teaching map), and German *die* is amber in one and red in the other.
  - German plural colour.
  - A "listen and pick the picture" game.
  - Persian vowel-mark and spoken-form data.
  - English stress and silent-letter data.
- **Google Play store images**: in progress ([`docs/project-brief.fa.md`](docs/project-brief.fa.md)).
- **Manual tests not done yet**: a native speaker has not reviewed the word translations for each language, and there has been no full round with four real players.

## Known Bugs

### Tests

Run of 2026-12-24 with the bug fixes of that evening: 606 passed, 1 failed, 13 skipped (69 files; the skipped ones are the Firestore rules tests, which need the emulator). The failure (a beginner session could show the same word twice) was a real, intermittent bug; it is fixed and the affected test files then passed (67 of 67). Type check and build pass. `data/curatedDeckDatabase.json` was regenerated, so `npm test` no longer changes it.

### Known, not fixed

- **Weak cards after sign-in**: the list on the device is moved to the account and then cleared; practice reads only the device list, so signed-in players get fewer repeats of missed words from it (Leitner and mistake review are not affected).
- **Old meetups** keep the public name they were saved with; new ones never use the email address.

### Found while reviewing the documents (2026-12-24)

- **Privacy**: the meetup pin, full in-app account deletion and member-only online rooms are in the code. They need Anonymous sign-in enabled in Firebase and `firestore.rules` published (Maryam).
- **Unused code, not a bug**: `LANGUAGE_SELECT`, `CATEGORIES`, `PLAYERS` and the 60-second Blitz duel (its button was removed on purpose on 2026-12-21) exist in the code, but nothing in the interface opens them (see [`docs/STATE_MACHINES.md`](docs/STATE_MACHINES.md)).

## Security Notes

- Rules: [`SECURITY.md`](SECURITY.md). No keys go into the repo (`.env` is in `.gitignore`). `.env.example` only holds empty placeholders (`VITE_GOOGLE_MAPS_API_KEY`, `GEMINI_API_KEY`).
- `firebase-applet-config.json` contains the Firebase **web** API key and project IDs. `SECURITY.md` says these are public identifiers on purpose. Data is protected by `firestore.rules`: profile data is owner-only; the leaderboard, rooms and meetups are readable by everyone.
- A scan on 2026-12-04 found no Android keystore, `key.properties`, `.env` or private key tracked in the repo.
- Pending (Maryam): a request to reset the upload key in Play Console.
- Per `AGENTS.md`, the AI Studio mirror repo's history contains an old signing key. That is why its history is never merged here.

## Tech Stack

- React 19 + TypeScript 5.8, built with Vite 6 and `vite-plugin-pwa` (`package.json`, `vite.config.ts`).
- Express 5 server run with `tsx` (`server.ts`). Uses `@google/genai` (Gemini) and `firebase-admin`.
- Firebase: Auth and Firestore (`firebase.ts`, `firestore.rules`). Google Maps via `@vis.gl/react-google-maps` (for meetups, `meetupService.ts`).
- Tests: Vitest 4, Testing Library, jsdom, and `@firebase/rules-unit-testing`.
- Android: a thin Gradle shell in `android-studio-project/`. CI: GitHub Actions (`deploy.yml` deploys to Pages, `android-release.yml` builds the app, `aistudio-sync.yml` runs the AI Studio bridge).
- Content tooling: Python and Node scripts in `scripts/` and `scripts/card-images/`. Card images are made with Canva.

## Where Data / Images Live

- **Raw game data**: the project's Google Drive folder (see `docs/project-brief.fa.md`). There are Drive sync copies in `data/google_drive_sync/` (A0–C2 `.xlsx`) and older copies in `data/previous_folder_download/`.
- **Cleaned data**: `data/curatedDatabase.json`, `data/curatedDeckDatabase.json`, `data/decks/*.json`, and the root `*Data.ts` files (`cardsData.ts`, `c1SentencesData.ts`), plus `words.ts`, `phrases.json` and `phraseBank.ts`. The game loads decks from `public/data/decks/`.
- **Card images**: the plan is in `data/card-images/plan.json`. Briefs, situations and references are in `data/card-images/*.json`. The shipped images are `public/data/card-images/<conceptId>.webp` plus `manifest.json`. How it works: [`data/card-images/README.md`](data/card-images/README.md) and [`scripts/card-images/README.md`](scripts/card-images/README.md).
- **Canva base sheets**: [`assets-src/canva-base/README.md`](assets-src/canva-base/README.md) (48 sheets).
- **Code-drawn art and scenes**: `public/data/art/`, `public/data/scenes/`, and `src/visual/`.
- **Interface translations**: `translations.ts`, `translations.more.ts`, `ui.ts` and `i18n/` ([`i18n/README.md`](i18n/README.md)).

## Live Link

- Web: https://maryamjaberi.github.io/Language-Learning-Party-Game/ (canonical). The site repo builds and publishes it; this repo publishes only a redirect from the old `-new` address ([`redirect/README.md`](redirect/README.md)).
- Android: the Play Console app `com.solonovate.dour` is this game (confirmed by Maryam on 2026-12-24), not Dour (Tik-Tak). The beta is on Google Play. The latest AAB and APK are in this repo's GitHub Releases (`dor-zaban.aab`, `dor-zaban.apk`).
- AI Studio: `language-app-dour.ai.studio`, `language-learning-party-game.ai.studio` (from the brief).
