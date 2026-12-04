# Project Status — Dour: Language (`Language-Learning-Party-Game-new`)

## What It Is
Dour: Language (دور: زبان / Polyglot Party) is a pass-the-phone language-learning party game for 1–8 players (group, solo, and duel modes) supporting 51 languages across CEFR A1–C1 levels, with Leitner-box mistake review, adaptive difficulty, PWA offline mode, and Android packaging.

## What Works Now
- Core pass-the-phone party gameplay, solo/duel modes, 51-language CEFR A1–C1 curriculum, challenge cards, and streak counter.
- Leitner-box spaced repetition (`leitnerBoxService.ts`), mistake review (`mistakeReviewService.ts`), and adaptive difficulty engine (`dor-adaptive-engine.mjs`).
- Anti-repetition algorithm, server-driven versioned content, and forced/optional update gate (on `feature/server-content-anti-repetition-and-updates` / `wip/2026-10-29`).
- Offline PWA build hosted on GitHub Pages and Android closed beta on Google Play.

## What Is Half-Done
- Branch `wip/2026-10-29` (branched from `feature/server-content-anti-repetition-and-updates`) holds uncommitted dataset updates (`data/curatedDatabase.json`, `data/curatedDeckDatabase.json`, `data/reports/conflict_resolutions.csv`) not yet merged into `main`.
- AI coach (`@google/genai`) and online leaderboard require server + API keys; GitHub Pages static build runs offline without them.
- Test suite (`npm test`, 30 Vitest files): last recorded run (Nov 18, 2026) had **207 passing, 25 failing** — failing tests need triage to distinguish stale tests from real bugs (see `README.md`).

## Known Bugs / Security Notes
- 25 failing unit/flow tests in Vitest (documented in `README.md`).
- `firebase-applet-config.json` contains a hardcoded Firebase Web API key (`AIzaSy...IeZg`, already tracked in repo history). Local `.env` is gitignored and NOT committed.
- **Security note on older local snapshot (`Language-Learning-Party-Game-2026-10-26-d256c`):** That older folder contained `release.crt`, `release.key`, and `release.keystore` (Android signing keys). They were excluded from the archive branch pushed here; keep signing keys strictly outside git.

## Tech Stack
- React, TypeScript, Vite, Tailwind CSS, Lucide React
- Express (`server.ts`), Firebase / Firebase Admin, `@google/genai`, `@vis.gl/react-google-maps`
- Vitest + Testing Library + `@firebase/rules-unit-testing`
- Android wrapper (`android/`)

## Where Data / Images Live
- Curated language & deck datasets: `data/`, `phrases.json`, `cardsFocusData.json`, `cardsData.ts`, `c1SentencesData.ts`, `multiLangDictionary.ts`, `content-drop/`
- Source assets & public files: `assets-src/`, `public/`
- Docs & architecture notes: `docs/`, `ARCHITECTURE_NOTES.md`, `STATE_MACHINES.md`

## Live Link
- Web: https://maryamjaberi.github.io/Language-Learning-Party-Game/
- Android Beta: https://play.google.com/store/apps/details?id=io.github.maryamjaberi.dour
