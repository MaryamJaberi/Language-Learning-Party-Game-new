# Project Status — Dour: Language / دور: زبان (`Language-Learning-Party-Game-new`)

Last verified: 2026-12-04 (against `main` at `c17b2b2`, by reading code, data and docs; tests were not re-run for this update).

## What It Is

A multilingual party game for learning languages: one phone is passed around a group, and each player has to say or guess the word or sentence on screen in the target language. Any supported language can be both the source and the target language. Content is graded by CEFR level, including in-between levels such as A1+. It also has single-player and duel modes, online rooms, spaced review, and visual "training wheels" (for example, colour for grammatical gender) that fade as the learner improves.
Sources: [`README.md`](README.md), [`docs/project-brief.fa.md`](docs/project-brief.fa.md).

## What Works Now

- **Game modes**: local party game with one phone (`App.tsx`, screens in `screens/`), single player, duel, and online party room and online duel through Firestore (`onlineRoomService.ts`). The screen and game-state flow is mapped in [`docs/STATE_MACHINES.md`](docs/STATE_MACHINES.md).
- **Languages**: 38 languages in `SUPPORTED_LANGUAGES` (`constants.tsx`). 17 of them are listed as practice-ready in `PRACTICE_READY_LANGUAGES` (fa, ar, tr, en, en-US, nl, de, fr, es, it, pt, pl, uk, zh, ja, ko, hi), and this is checked by `tests/languageCoverage.test.ts`. Per-language decks are in `data/decks/*.json` (19 deck files plus `meta.json`).
- **Card content**: 8,918 card entries in `data/decks/meta.json`. By level: A0 133, A0+ 63, A1 468, A1+ 64, A2 983, A2+ 43, B1 979, B1+ 21, B2 1,524, B2+ 21, C1 3,842, C1+ 21, C2 467, plus 242 cards with older easy/medium/hard levels and 47 collocations.
- **Review and difficulty**: Leitner box review (`leitnerBoxService.ts`), mistake review (`mistakeReviewService.ts`), and an adaptive difficulty engine (`src/engine/adaptive/`, `dor-adaptive-engine.mjs`). Card pacing is in `src/engine/pacing/`.
- **Training wheels (visual-rule frameworks)**: done for **4 languages: nl, de, en, fa** (`src/engine/trainingWheels/languages/{nl,de,en,fa}.ts`). This includes gender colours (`genderColors.ts`), fading (`fadingEngine.ts`) and a "why?" explanation (`why.ts`). The design decisions and evidence grades are in [`docs/learning-aids-log.md`](docs/learning-aids-log.md).
- **Pattern mini-games** inside the existing modes: patterns for en, nl, de, fa (`patterns/`). Native-speaker equivalents exist for en, nl, de (`patterns/natives/`).
- **Card images (Canva)**: 245 images are done and shipped as WebP in `public/data/card-images/` (`manifest.json`, 245 entries). See the half-done section below for the totals.
- **Code-drawn scene fallback**: SVG scenes in `src/visual/` (`autoScene.ts`, `ArtScene.tsx`) show a picture only when the sentence contains something visible to anchor it. The rules are in [`docs/card-image-logic.md`](docs/card-image-logic.md).
- **Interface translation**: core UI keys exist for all 18 interface languages. In-code strings (~1,000) are translated for fa, en, nl, ar and de; the other languages fall back to English ([`i18n/README.md`](i18n/README.md)).
- **Offline and Android**: works offline as a PWA (`vite-plugin-pwa` in `vite.config.ts`). The Android app is a thin shell that opens the website. GitHub Actions builds and signs the AAB/APK (`.github/workflows/android-release.yml`, version 1.1.4 / code 10014 in `android-studio-project/app/build.gradle`). See [`android-studio-project/GOOGLE_PLAY_UPLOAD_GUIDE.md`](android-studio-project/GOOGLE_PLAY_UPLOAD_GUIDE.md).
- **Server features** (`server.ts`, Express): AI coach through Gemini (`geminiService.ts`, server-side `GEMINI_API_KEY`) and the leaderboard. These need a running server and keys. The GitHub Pages build is playable without them.
- **Tests**: 55 test files in `tests/` (vitest), plus `simulate.test.mjs`. Firestore rules tests (`npm run test:rules`) need the emulator.

## What Is Half-Done

- **Card images**: there are 7,705 concepts in `data/card-images/plan.json`:
  - **245 done** (about 3.2% of all concepts, or **8.9% of the 2,737 concepts planned to get an image**)
  - **2,492 to do**
  - **4,968 skipped on purpose** (idioms, or sentences with nothing visible to show; see `docs/card-image-logic.md`)

  The next batches are the sentence and phrase cards that show people.
- **Visual-rule frameworks**: 4 of 38 languages (nl, de, en, fa). The others will be added one at a time ([`docs/project-brief.fa.md`](docs/project-brief.fa.md)).
- **In-code string translation**: 5 of 18 interface languages.
- **Practice-ready decks**: 17 of 38 listed languages.
- **Open design questions** ([`docs/learning-aids-log.md`](docs/learning-aids-log.md)):
  - Dutch *de* is "blue" in Maryam's teaching map but cyan in the app.
  - German plural colour.
  - A "listen and pick the picture" game.
  - Persian vowel-mark and spoken-form data.
  - English stress and silent-letter data.
- **Google Play store images**: in progress ([`docs/project-brief.fa.md`](docs/project-brief.fa.md)).
- **Manual tests not done yet**: a native speaker has not reviewed the word translations for each language, and there has been no full round with four real players.

## Known Bugs

On the last recorded run (2026-11-18), **207 tests passed and 25 failed**. This table was moved here from `README.md`. Each failure still needs a check: either the test is out of date or the game has a bug.

| Test file | Failed |
|---|---|
| dorAdaptiveEngine | 6 |
| comprehensiveMasteryAndMatchmaking | 4 |
| duelAndDiverseScenarios | 4 |
| userFlows | 4 |
| setupScreenFull | 3 |
| challengeAndComboSystem | 2 |
| comprehensiveUsabilityAndQualityAudit | 2 |

There are also these mismatches in the docs (found 2026-12-04):

- **Live link**: `README.md` links to `.../Language-Learning-Party-Game/`. The app itself (`contentStore.ts` `PUBLIC_SITE_URL`) and the Android shell (`APP_URL` in `android-studio-project/app/build.gradle`) both use `.../Language-Learning-Party-Game-new/`, which is where `deploy.yml` publishes this repo. I could not check either URL from this environment.
- **Card image progress in the brief is out of date**: the brief says "about 25 card images out of ~6,900". The plan and manifest show 245 done out of 7,705 concepts.

## Security Notes

- Rules: [`SECURITY.md`](SECURITY.md). No keys go into the repo (`.env` is in `.gitignore`). `.env.example` only holds empty placeholders (`VITE_GOOGLE_MAPS_API_KEY`, `GEMINI_API_KEY`).
- `firebase-applet-config.json` contains the Firebase **web** API key and project IDs. `SECURITY.md` says these are public identifiers on purpose. Data is protected by `firestore.rules`: admin is set only by a custom claim, rooms can be written only by their host or players, and public content is readable on purpose.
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

- Web: https://maryamjaberi.github.io/Language-Learning-Party-Game/ (the link in `README.md`). The code and Android shell point to https://maryamjaberi.github.io/Language-Learning-Party-Game-new/ (see Known Bugs).
- Android: the beta is on Google Play. The latest AAB and APK are in this repo's GitHub Releases (`dor-zaban.aab`, `dor-zaban.apk`).
- AI Studio: `language-app-dour.ai.studio`, `language-learning-party-game.ai.studio` (from the brief).
