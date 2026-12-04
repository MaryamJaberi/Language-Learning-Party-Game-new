# Goals — Dour: Language / دور: زبان

> **DRAFT — proposed by Claude on 2026-12-04. Not approved by Maryam. Nothing here is a commitment until she approves it.**

## Proposed goal

Make Dour: Language a free party game that a group can open on one phone and play for a whole evening at their CEFR level. Every card should either have a picture that clearly shows its meaning or deliberately have no picture. Visual training wheels should fade as each player gets better. The game stays freemium, with most features free, and spends no money beyond the existing Canva subscription.

## Target user

- **Main user**: a group of friends or family (4, 6 or 8 players) sitting together, who are learning a language together or share a target language. They play on one Android phone or in a browser.
- **Second user**: a single learner practising alone, in a duel, or in an online room, who uses Leitner review between game nights.
- Any supported language can be the source or the target language, including Persian as a language to learn.

## What "done" means

For this goal, the game is done when:

- A group of four real players can finish a full round in at least one language pair without getting stuck, with no help from the developer.
- Every card in a practice-ready language either has a Canva image or is marked as having no picture on purpose. No image is ever removed: weak images are improved instead.
- The four languages that already have training wheels (nl, de, en, fa) fade correctly as a player's mastery grows.
- The test suite has no failing tests that nobody has looked at.

## Success criteria

| # | Metric | Target | How to measure | Baseline today (2026-12-04) |
|---|---|---|---|---|
| 1 | Share of planned card images that are done (`status: done` out of `done` + `todo` in `data/card-images/plan.json`) | ≥ 50% (about 1,370 images) | Count statuses in `plan.json` and check against `public/data/card-images/manifest.json` | 245 / 2,737 = 8.9% (another 4,968 are skipped on purpose) |
| 2 | Failing automated tests | 0, or each remaining failure has a written reason | `npm test` (vitest) | 25 failed / 207 passed (run on 2026-11-18, see `STATUS.md`) |
| 3 | Languages with a finished visual-rule framework (training wheels) | 6 (add 2 to the current 4) | Files in `src/engine/trainingWheels/languages/` plus a rules doc in `docs/learning-aids-log.md` | 4 (nl, de, en, fa) |
| 4 | Practice-ready languages whose translations a native speaker has checked | ≥ 5 | A checklist in `STATUS.md` (one line per language: reviewer and date) | 0 of 17 |
| 5 | Playtests: full rounds with 4 or more real players, with notes | ≥ 3 sessions, each with notes on where play stalled | A dated playtest log in `docs/` | 0 |

## Questions for Maryam

1. **Who is the first player you are building for?** For example, Persian speakers learning Dutch or English, or any group in any of the 38 languages. The answer decides which language pairs get images, training wheels and native-speaker review first, instead of spreading the work thinly across all of them.
2. **Should a card wait for its Canva image, or ship without one?** If card images are the main measure of "ready", the target in criterion 1 should be higher and should come first. If they are not, playtests and test fixes should come first.
3. **What will the paid tier contain, and when?** The brief says "freemium, most features free", but nothing in the code is paid yet. Knowing what will never be free (for example online rooms, the AI coach, or extra decks) changes what has to be built before launch.

## Based on

- [`docs/project-brief.fa.md`](docs/project-brief.fa.md): goal, fixed decisions and status
- [`STATUS.md`](STATUS.md): baselines checked against the code on 2026-12-04
- [`docs/card-image-logic.md`](docs/card-image-logic.md) and [`data/card-images/README.md`](data/card-images/README.md): image rules and plan
- [`docs/learning-aids-log.md`](docs/learning-aids-log.md): evidence for the training wheels
- [`README.md`](README.md): features and tests
- [`AGENTS.md`](AGENTS.md): working rules (CEFR levels, no duplicated content)
