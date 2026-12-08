# Goals — Dour: Language / دور: زبان

> **APPROVED by Maryam on 2026-12-04.** Roadmap: [ROADMAP.md](ROADMAP.md).

## Goal

Make Dour: Language a free party game that a group of Persian speakers learning Dutch or English can open on one phone and play for a whole evening at their CEFR level. The fa→nl and fa→en pairs come first: training wheels, playtests and native-speaker review start there before the work spreads to other pairs. Cards ship without images first; Canva card images are added later and are not a launch gate. Visual training wheels fade as each player gets better. The game stays freemium, with most features free, and spends no money beyond the existing Canva subscription. A paid tier is designed only after real users exist.

## Target user

- **First player**: Persian speakers learning Dutch or English, playing as a group of friends or family (4, 6 or 8 players) on one Android phone or in a browser, with a Persian interface.
- **Second user**: a single Persian-speaking learner practising alone, in a duel, or in an online room, who uses Leitner review between game nights.
- Any supported language can still be the source or the target language (including Persian as a language to learn). Other pairs keep working, but they get images, training-wheel work and native review after fa→nl and fa→en.

## What "done" means

For this goal, the game is done when:

- A group of four real Persian-speaking players can finish a full round in fa→nl and in fa→en without getting stuck, with no help from the developer, and with no card images required.
- The Dutch and English training wheels fade correctly as a player's mastery grows, and the Persian interface has no untranslated strings on the path a group uses in one evening.
- Real users outside the developer's own circle are playing the released web and Android build, and there is a way to hear from them.
- The test suite has no failing tests that nobody has looked at, and CI runs it.
- The live URL is the same everywhere: https://maryamjaberi.github.io/Language-Learning-Party-Game/

Later, not part of launch: Canva images for fa→nl and fa→en cards (no image is ever removed; weak images are improved), then a paid tier.

## Success criteria

| # | Metric | Target | How to measure | Baseline at approval |
|---|---|---|---|---|
| 1 | Failing automated tests | 0, or each remaining failure has a written reason | `npm test` (vitest), run in CI | 25 failed / 207 passed (last recorded run, see `STATUS.md`) |
| 2 | Places in the repo that use a live URL other than `/Language-Learning-Party-Game/` | 0 | `grep` for `github.io/Language-Learning-Party-Game-new` | 2 in code (`contentStore.ts`, `android-studio-project/app/build.gradle`), plus the Pages target of `deploy.yml` |
| 3 | fa→nl and fa→en: a full evening round playable end to end without images | Both pairs | An automated end-to-end test per pair plus one manual run-through | Decks exist (8,918 entries each in `data/decks/{fa,nl,en}.json`); no end-to-end check for these pairs |
| 4 | Native-speaker translation review for the first pairs | nl, en and fa decks used in an evening session checked | A checklist in `STATUS.md` (one line per language: reviewer role and date) | 0 of 3 |
| 5 | Playtests with real Persian-speaking learners | ≥ 3 sessions of 4+ players, each a full evening session, with notes on where play stalled | A dated playtest log in `docs/` | 0 |
| 6 | Real users | People outside the playtest group playing the released build, with a feedback channel and basic cookieless usage counts | Release notes, feedback inbox, cookieless metrics | 0 measured (Play beta exists, no metrics) |
| 7 | Card images for fa→nl and fa→en decks (later, not a launch gate) | Raised after real users exist | Count `status: done` in `data/card-images/plan.json` against `public/data/card-images/manifest.json` | 245 of 2,737 planned (8.9%) |

## Decisions (2026-12-04)

1. **First player**: Persian speakers learning Dutch or English. The fa→nl and fa→en pairs come first for training wheels, playtests and native-speaker review.
2. **Images**: cards ship **without** images first. Images are added later and are no longer a launch gate. The Canva image track stays as a later milestone; no existing image is removed.
3. **Paid tier**: only after real users exist. No paid-tier work happens before the real-users milestone.
4. **Live URL**: https://maryamjaberi.github.io/Language-Learning-Party-Game/ everywhere. One issue lists every file to fix (`contentStore.ts` `PUBLIC_SITE_URL`, `android-studio-project/app/build.gradle` `APP_URL`, the Pages target of `.github/workflows/deploy.yml`, and the docs that describe the mismatch).

## Based on

- [`docs/project-brief.fa.md`](docs/project-brief.fa.md): goal, fixed decisions (including the 2026-12-04 decisions, in Persian) and status
- [`STATUS.md`](STATUS.md): baselines checked against the code on 2026-12-04
- [`docs/card-image-logic.md`](docs/card-image-logic.md) and [`data/card-images/README.md`](data/card-images/README.md): image rules and plan
- [`docs/learning-aids-log.md`](docs/learning-aids-log.md): evidence for the training wheels
- [`README.md`](README.md): features and tests
- [`AGENTS.md`](AGENTS.md): working rules (CEFR levels, no duplicated content)
