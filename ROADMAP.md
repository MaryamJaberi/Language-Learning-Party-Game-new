# Roadmap — Dour: Language

> Approved goals: [GOALS.md](GOALS.md). Generated from the command-room plan. Progress figures are a snapshot from when this file was generated; the linked issues and milestones are always the live state.

> Effort is estimated in **work hours** (S = 1–4 h, M = 5–12 h, L = 13–30 h). There are **no calendar dates or deadlines**. Gantt axes show cumulative effort hours, i.e. sequence and relative size. % = closed issues ÷ all issues in the milestone. Red bars = tasks owned by Maryam (decisions, reviews, accounts).

## Dour: Language

**Priority:** 2 · **Mode:** active · **Progress:** █░░░░░░░░░ 8% (2/25 issues closed) · **Total effort:** 219 h

**Direction.** A free party game that Persian speakers learning Dutch or English can play for a whole evening on one phone at their CEFR level, shipping without card images first; images come later and a paid tier only after real users exist.

### Milestones

| Milestone | Effort | Done | Progress |
|---|---:|---:|---|
| M1 — Baseline green | 34 h | 0 h | ░░░░░░░░░░ 0% (0/5) |
| M2 — fa→nl and fa→en playable end to end without images | 72 h | 24 h | █░░░░░░░░░ 14% (1/7) |
| M3 — Playtests with Persian-speaking learners | 26 h | 0 h | ░░░░░░░░░░ 0% (0/4) |
| M4 — Real users | 20 h | 0 h | ░░░░░░░░░░ 0% (0/4) |
| M5 — Card images for fa→nl and fa→en decks (later) | 58 h | 30 h | ███░░░░░░░ 33% (1/3) |
| M6 — Paid tier design (parked until real users) | 9 h | 0 h | ░░░░░░░░░░ 0% (0/2) |

```mermaid
gantt
    title Dour  Language (axis = effort hours, not dates)
    dateFormat X
    axisFormat %s h
    todayMarker off
    section M1 Baseline green
    Re-run the test suite and triage the 25 recorde… (3h) :dourlanguageM11, 0, 3
    Fix engine-level failing tests (dorAdaptiveEngi… (10h) :dourlanguageM12, 3, 13
    Fix UI-flow failing tests (userFlows  duelAndDi… (14h) :dourlanguageM13, 13, 27
    Keep /Language-Learning-Party-Game/ canonical  … (4h) :dourlanguageM14, 27, 31
    Add a CI workflow that runs build and tests on … (3h) :dourlanguageM15, 31, 34
    section M2 fa→nl and fa→en playable end to end …
    Training-wheel frameworks for nl  de  en and fa (24h) :done, dourlanguageM20, 34, 58
    Make cards render cleanly with no image (6h) :dourlanguageM21, 58, 64
    Build a curated evening deck for fa→nl and fa→e… (8h) :dourlanguageM22, 64, 72
    Audit and fix the Persian interface on the even… (8h) :dourlanguageM23, 72, 80
    Check nl and en training wheels with a Persian … (8h) :dourlanguageM24, 80, 88
    Add end-to-end tests  a full 4-player evening r… (8h) :dourlanguageM25, 88, 96
    Native-speaker review of the evening deck trans… (10h) :dourlanguageM26, 96, 106
    section M3 Playtests with Persian-speaking lear…
    Prepare a playtest kit  session script  observa… (4h) :dourlanguageM31, 106, 110
    Run playtest session 1  a full evening with 4+ … (4h) :dourlanguageM32, 110, 114
    Fix the stall points found in playtest session 1 (10h) :dourlanguageM33, 114, 124
    Run playtest sessions 2 and 3 and log them (8h) :dourlanguageM34, 124, 132
    section M4 Real users
    Finish the Play Console upload-key reset (2h) :crit, dourlanguageM41, 132, 134
    Add an in-app feedback link and a simple feedba… (5h) :dourlanguageM42, 134, 139
    Add basic cookieless usage counts (8h) :dourlanguageM43, 139, 147
    Release the current build on Google Play and th… (5h) :dourlanguageM44, 147, 152
    section M5 Card images for fa→nl and fa→en deck…
    Ship the first 245 Canva card images (30h) :done, dourlanguageM50, 152, 182
    Reorder the image plan so evening-deck cards co… (4h) :dourlanguageM51, 182, 186
    Make Canva images for the evening-deck cards (f… (24h) :dourlanguageM52, 186, 210
    section M6 Paid tier design (parked until real …
    Decide what the paid tier contains (3h) :crit, dourlanguageM61, 210, 213
    Write the technical design for the paid tier (6h) :dourlanguageM62, 213, 219
```

### Done so far

- 38 languages listed, 17 practice-ready (checked by tests/languageCoverage.test.ts)
- 8,918 card entries across CEFR levels A0–C2 incl. in-between levels; fa, nl and en decks each cover all 8,918
- Training-wheel frameworks for nl, de, en, fa (gender colours, fading, "why?")
- Party, single, duel and online-room modes; Leitner and mistake review; adaptive difficulty engine; placement test, daily quests and picture dictionary
- 1,262 concepts have a Canva card image (of 2,738 planned; 2026-12-24)
- PWA offline build and signed Android shell built by GitHub Actions; beta on Google Play
- One live address since PR #99 (merged 2026-12-08); the old -new address redirects
- Tests: 584 passed / 3 failed / 10 skipped (2026-12-24; was 207 / 25 on 2026-11-18)

### Next (unblocked)

- `M1.1` [Re-run the test suite and triage the 25 recorded failures](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/69) — 3 h, claude
- `M1.4` [Keep /Language-Learning-Party-Game/ canonical; redirect the -new address](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/72) — 4 h, claude
- `M4.1` [Finish the Play Console upload-key reset](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/85) — 2 h, maryam

### Blockers / waiting on Maryam

- Play Console upload-key reset request (owner)
- Native speakers to review fa, nl and en evening-deck translations
- Persian-speaking learners for playtest sessions
- `M4.1` [Finish the Play Console upload-key reset](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/85)
- `M6.1` [Decide what the paid tier contains](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/92)

### M1 — Baseline green

_The test suite is green or every remaining failure has a written reason, CI runs build and tests on every PR, and the live URL is /Language-Learning-Party-Game/ everywhere (GOALS.md criteria 1 and 2)._ · effort 34 h

| Task | Effort | Size | Owner | Depends on | State |
|---|---:|:-:|:-:|---|:-:|
| `M1.1` [Re-run the test suite and triage the 25 recorded failures](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/69) | 3 h | S | claude | — | ⬜ |
| `M1.2` [Fix engine-level failing tests (dorAdaptiveEngine, comprehensiveMasteryAndMatchmaking)](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/70) | 10 h | M | claude | [Language-Learning-Party-Game-new#69](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/69) | ⬜ |
| `M1.3` [Fix UI-flow failing tests (userFlows, duelAndDiverseScenarios, setupScreenFull, challengeAndComboSystem, usability audit)](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/71) | 14 h | L | claude | [Language-Learning-Party-Game-new#69](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/69) | ⬜ |
| `M1.4` [Keep /Language-Learning-Party-Game/ canonical; redirect the -new address](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/72) | 4 h | S | claude | — | ⬜ |
| `M1.5` [Add a CI workflow that runs build and tests on every PR](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/73) | 3 h | S | claude | [Language-Learning-Party-Game-new#70](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/70), [Language-Learning-Party-Game-new#71](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/71) | ⬜ |

### M2 — fa→nl and fa→en playable end to end without images

_A group can play a full evening in fa→nl and fa→en with a Persian interface, Dutch/English training wheels and no card images, checked by automated end-to-end tests (GOALS.md criteria 3 and 4)._ · effort 72 h

| Task | Effort | Size | Owner | Depends on | State |
|---|---:|:-:|:-:|---|:-:|
| `M2.0` [Training-wheel frameworks for nl, de, en and fa](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/74) | 24 h | L | claude | — | ✅ |
| `M2.1` [Make cards render cleanly with no image](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/75) | 6 h | M | claude | [Language-Learning-Party-Game-new#71](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/71) | ⬜ |
| `M2.2` [Build a curated evening deck for fa→nl and fa→en per CEFR level](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/76) | 8 h | M | claude | [Language-Learning-Party-Game-new#69](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/69) | ⬜ |
| `M2.3` [Audit and fix the Persian interface on the evening path](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/77) | 8 h | M | claude | [Language-Learning-Party-Game-new#71](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/71) | ⬜ |
| `M2.4` [Check nl and en training wheels with a Persian source language](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/78) | 8 h | M | both | [Language-Learning-Party-Game-new#74](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/74), [Language-Learning-Party-Game-new#70](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/70) | ⬜ |
| `M2.5` [Add end-to-end tests: a full 4-player evening round in fa→nl and fa→en](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/79) | 8 h | M | claude | [Language-Learning-Party-Game-new#75](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/75), [Language-Learning-Party-Game-new#76](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/76), [Language-Learning-Party-Game-new#77](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/77), [Language-Learning-Party-Game-new#73](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/73) | ⬜ |
| `M2.6` [Native-speaker review of the evening deck translations (fa, nl, en)](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/80) | 10 h | M | both | [Language-Learning-Party-Game-new#76](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/76) | ⬜ |

### M3 — Playtests with Persian-speaking learners

_At least three full evening sessions with 4+ real Persian-speaking learners of Dutch or English are logged, and the stall points from the first session are fixed (GOALS.md criterion 5)._ · effort 26 h

| Task | Effort | Size | Owner | Depends on | State |
|---|---:|:-:|:-:|---|:-:|
| `M3.1` [Prepare a playtest kit: session script, observation sheet and log template](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/81) | 4 h | S | claude | [Language-Learning-Party-Game-new#79](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/79) | ⬜ |
| `M3.2` [Run playtest session 1: a full evening with 4+ Persian-speaking learners](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/82) | 4 h | S | both | [Language-Learning-Party-Game-new#81](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/81), [Language-Learning-Party-Game-new#80](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/80) | ⬜ |
| `M3.3` [Fix the stall points found in playtest session 1](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/83) | 10 h | M | claude | [Language-Learning-Party-Game-new#82](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/82) | ⬜ |
| `M3.4` [Run playtest sessions 2 and 3 and log them](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/84) | 8 h | M | both | [Language-Learning-Party-Game-new#83](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/83) | ⬜ |

### M4 — Real users

_People beyond the playtest group play the released web and Android build, can send feedback from inside the app, and basic cookieless usage counts show whether they come back (GOALS.md criterion 6)._ · effort 20 h

| Task | Effort | Size | Owner | Depends on | State |
|---|---:|:-:|:-:|---|:-:|
| `M4.1` [Finish the Play Console upload-key reset](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/85) | 2 h | S | maryam | — | ⬜ |
| `M4.2` [Add an in-app feedback link and a simple feedback inbox](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/86) | 5 h | M | claude | [Language-Learning-Party-Game-new#83](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/83) | ⬜ |
| `M4.3` [Add basic cookieless usage counts](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/87) | 8 h | M | claude | [Language-Learning-Party-Game-new#72](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/72) | ⬜ |
| `M4.4` [Release the current build on Google Play and the web](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/88) | 5 h | M | both | [Language-Learning-Party-Game-new#85](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/85), [Language-Learning-Party-Game-new#86](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/86), [Language-Learning-Party-Game-new#87](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/87), [Language-Learning-Party-Game-new#84](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/84) | ⬜ |

### M5 — Card images for fa→nl and fa→en decks (later)

_The Canva image track resumes after real users exist, starting with the cards in the fa→nl and fa→en evening decks (GOALS.md criterion 7, later and not a launch gate)._ · effort 58 h

| Task | Effort | Size | Owner | Depends on | State |
|---|---:|:-:|:-:|---|:-:|
| `M5.0` [Ship the first 245 Canva card images](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/89) | 30 h | L | both | — | ✅ |
| `M5.1` [Reorder the image plan so evening-deck cards come first](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/90) | 4 h | S | claude | [Language-Learning-Party-Game-new#76](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/76), [Language-Learning-Party-Game-new#88](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/88) | ⬜ |
| `M5.2` [Make Canva images for the evening-deck cards (first batch)](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/91) | 24 h | L | both | [Language-Learning-Party-Game-new#90](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/90) | ⬜ |

### M6 — Paid tier design (parked until real users)

_Only after M4: a written decision on what stays free and what the paid tier contains, and a technical design for it. No build work in this milestone._ · effort 9 h

| Task | Effort | Size | Owner | Depends on | State |
|---|---:|:-:|:-:|---|:-:|
| `M6.1` [Decide what the paid tier contains](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/92) | 3 h | S | maryam | [Language-Learning-Party-Game-new#88](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/88) | ⬜ |
| `M6.2` [Write the technical design for the paid tier](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/93) | 6 h | M | claude | [Language-Learning-Party-Game-new#92](https://github.com/MaryamJaberi/Language-Learning-Party-Game-new/issues/92) | ⬜ |

