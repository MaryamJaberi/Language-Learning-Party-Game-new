# Changelog — دور: زبان (Dour: Language Party Game)

All notable changes to this project are documented in this file.

## [1.2.0] - 2026-12-17

### Added — Behavioral Design, Retention & Agent System
- **`.agent/` Skill & Multi-Agent System:**
  - `.agent/retention-engagement-skill.md` covering Behavioral Design (Fogg B=MAP, <15s Activation, Hook Model), Product Psychology (Intrinsic/Extrinsic Motivation, Zeigarnik Effect, Variable Rewards), Gamification, Retention Engineering (AARRR), Lifecycle Strategy, and Social-to-Habit Loops.
  - `.agent/agent-retention-architect.md`, `.agent/agent-game-developer.md`, `.agent/agent-qa-tester.md`.
- **Quick-Start Activation (<15s) & Lifecycle Strip (`IntroScreen.tsx`, `App.tsx`):**
  - Added 1-tap **«شروع فوری (۱۵ ثانیه) / Quick Play»** launching directly into a 10-card round using smart saved defaults.
  - Added compact client-side retention bar displaying daily streak, mastered words, unlocked badges, and dynamic Zeigarnik lifecycle prompts.
- **Client-Side Retention & Variable Reward Engine (`src/services/retentionService.ts`):**
  - Resilient `localStorage` persistence (`dour_retention_profile_v1`) tracking games played, consecutive daily streak, longest streak, best score, mastered/hard words, 5-level category mastery, and 7 milestone badges without requiring login.
  - Variable Reward Engine (`rollVariableReward`) delivering surprise bonuses (New Record, Precision Bonus, Lightning Round, Learning Momentum).
- **Post-Round Quick Word Review & 1-Tap Shareable Result (`EndGameScreen.tsx`):**
  - Inline **«مرور سریع کلمات این دست»** right on the end-of-round screen with alternating normal/slow audio and 1-tap **«بلدم ✓»** / **«سخت ★»** buttons synced into anti-repetition and Leitner Box 1.
  - 1-tap **«کپی نتیجه برای گروه / Copy Result»** formatting winner, accuracy, streak, badges, and canonical game URL (`https://maryamjaberi.github.io/Language-Learning-Party-Game/`).
- **QA Test Suite (`tests/behavioralRetentionQa.test.tsx`):**
  - Automated tests for empty/corrupted `localStorage`, consecutive streaks, badge unlocks, Quick-Start, Post-Round Review → Leitner sync, 1-tap copy, and empty round edge cases.

### Changed & Fixed
- Synced footer version badge in `IntroScreen.tsx` from stale `v1.0.5` to `v1.2.0`.
- Fixed TypeScript mismatches discovered during Phase 4 QA (`SinglePlayerSessionReport.totalScore` / `results` in `App.tsx`, `Team` winner label fallback in `retentionService.ts`).
- Verified all relative paths (`base: './'`) for zero-error static hosting on GitHub Pages.

## [1.1.4] - 2026-12-17
- Psychometric v2 multi-dimensional distractor engine (keep-the-keyword article/container/politeness/preposition traps).
- Picture Dictionary upgrades: removed popup modal, alternating normal/slow audio, Known/New/Leitner controls, sentence deduplication, single-word filtering, and per-visit shuffle.
- Background music (BGM) set to off by default; resilient image retry/fallback; automatic GitHub Pages sync trigger.
