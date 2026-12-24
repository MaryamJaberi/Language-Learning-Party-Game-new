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
- **Tests**: 64 test files (vitest). No workflow runs them on pull requests yet (issue #73). Firestore rules tests (`npm run test:rules`) need the emulator.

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

Run of 2026-12-24 on `8597173`: **584 passed, 3 failed, 10 skipped** (64 files; the skipped ones are the Firestore rules tests, which need the emulator). Type check and build pass. On 2026-11-18 it was 207 passed and 25 failed.

The three failures are all in `tests/cardDatabaseIntegrity.test.ts` and have one cause: the committed `data/curatedDeckDatabase.json` is older than its import script `scripts/importDatabase.ts` (for example, Arabic texts still use Persian letters). The decks that players load (`public/data/decks/`) do not have the Arabic-letter problem. After the script runs, all five tests in that file pass. `tests/idempotency.test.ts` runs the script during `npm test`, which rewrites that data file on disk. So the result depends on which file runs first: a second run the same day, from a clean checkout, was fully green (587 passed, 10 skipped). The rewritten file should not be committed by accident. Fix: regenerate the file and commit it in its own PR.

### Found while reviewing the documents (2026-12-24)

- **Meetup pin**: a new meetup's map pin can start at the creator's own location (`components/MeetupMapModal.tsx`, `openCreateForm`), although the map screen says the exact location is never saved. `public/privacy.html` now warns about it; the code still needs the fix.
- **Account deletion is partial**: the in-app button removes the sign-in account, profile, matches, weak cards and mistakes, but not the history of seen cards, leaderboard entries, meetups or online rooms. On the device it leaves Leitner, streak and seen-card data (wrong or missing storage keys) (`firebase.ts`, `deleteUserAccountAndData`).
- **Online rooms**: `firestore.rules` checks only that a room's status is valid, not who changes it (see [`SECURITY.md`](SECURITY.md)).
- **Unreachable screens**: `LANGUAGE_SELECT`, `CATEGORIES`, `PLAYERS` and the 60-second Blitz duel exist in the code, but nothing in the interface opens them (see [`docs/STATE_MACHINES.md`](docs/STATE_MACHINES.md)).

## Security Notes

- Rules: [`SECURITY.md`](SECURITY.md). No keys go into the repo (`.env` is in `.gitignore`). `.env.example` only holds empty placeholders (`VITE_GOOGLE_MAPS_API_KEY`, `GEMINI_API_KEY`).
- `firebase-applet-config.json` contains the Firebase **web** API key and project IDs. `SECURITY.md` says these are public identifiers on purpose. Data is protected by `firestore.rules`: profile data is owner-only; the leaderboard, rooms and meetups are readable by everyone. Known gaps are listed in `SECURITY.md`.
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
- Android: the beta is on Google Play. The latest AAB and APK are in this repo's GitHub Releases (`dor-zaban.aab`, `dor-zaban.apk`).
- AI Studio: `language-app-dour.ai.studio`, `language-learning-party-game.ai.studio` (from the brief).
