# State machines in «دور: زبان»

A map of the state machines that live implicitly in the code, for people and agents.
Read this before touching navigation or game flow. Keep it in sync when you add a state.
Last checked against the code: 2026-12-24.

## 1. Screen navigation — `App.tsx` (`currentScreen: ScreenType`)

17 screens, changed by ~48 direct `setCurrentScreen(...)` calls.

| From | Event | To |
|---|---|---|
| INTRO | next | SETUP |
| INTRO | open history / dictionary | HISTORY / DICTIONARY → back to INTRO |
| INTRO | quick start | SINGLE_PLAYER (first time per target language: placement modal first) |
| INTRO | open Leitner | LEITNER (same first-time placement modal) |
| INTRO | resume a saved session | GAME (Paused) |
| INTRO | single-player setup confirmed | SINGLE_PLAYER |
| INTRO | duel setup confirmed | DUEL_GAME |
| INTRO | online duel created, or `?duel=` link | ONLINE_DUEL |
| INTRO | `?room=` link | ONLINE_LOBBY |
| SETUP | start | SEATING_CONFIRM |
| SETUP | open online | ONLINE_LOBBY → back to SETUP |
| SEATING_CONFIRM | confirm | GAME |
| GAME | exit | INTRO or SETUP |
| GAME | review in Leitner | LEITNER |
| SINGLE_PLAYER | finish | SINGLE_REPORT → SINGLE_PLAYER (replay) or INTRO |
| ONLINE_LOBBY | room joined | ONLINE_GAME or ONLINE_DUEL |
| any | help | HELP → back to `prevScreen` |

`LANGUAGE_SELECT`, `CATEGORIES` and `PLAYERS` still have render branches, but no code path opens them.

Rules that are easy to break:
- `HELP` is an overlay: it remembers `prevScreen` and must return there.
- Help auto-resumes the game **only** if it paused a running turn (`helpPausedTurnRef`).
- A `?room=` link jumps straight to ONLINE_LOBBY on load.

## 2. Local game — `App.tsx` (`gameStatus: GameStatus`, `types.ts`)

`Setup → SeatingConfirm → ActiveTurn ⇄ Paused`, `ActiveTurn → RoundEnded → ActiveTurn`,
`ActiveTurn → PassPhone → ActiveTurn` (only when `passPhoneScreenEnabled` is on),
running out of cards goes straight to `GameEnded` (`WordExhaustion` is never set), and finally `GameEnded / WinnerScreen` (terminal: resume never leaves them).

`currentScreen` and `gameStatus` are two variables describing one thing and must be set together:

| gameStatus | required currentScreen |
|---|---|
| Setup | INTRO or SETUP |
| SeatingConfirm | SEATING_CONFIRM |
| ActiveTurn, PassPhone, Paused, RoundEnded, TeamEliminated, WordExhaustion, GameEnded, WinnerScreen | GAME (or HELP over GAME) |

Always change both in the same handler (`startConfirmedGame`, `handleExitGame`, `handleExitToSetup`, …).
`GameStatus.RoundStarting` is only an alias of `PassPhone`.

## 3. Setup modals — `App.tsx`

`isSingleSetupOpen`, `isDuelSetupOpen`, `isLeaderboardOpen`, `isPlacementOpen` and `isBlitzOpen` are separate booleans that are only
meaningful on INTRO. Nothing prevents two being true at once; open one, close the others.
The Android back button closes all of them. No button opens Blitz (removed on purpose on 2026-12-21).

## 4. Online room — `onlineRoomService.ts`, `types.ts`

- Party room: `lobby → playing → game_over` (`seating` and `round_ended` are in the type, but the service never writes them)
- Online duel: `waiting → playing → finished`

The status lives in Firestore; every client derives its screen from it. Write status changes only
through the service functions, never from a screen component.

## 5. Single player / duel session

Screen-level only: `SINGLE_PLAYER → SINGLE_REPORT`, `DUEL_GAME → INTRO`. "Exit to settings" goes to
INTRO **and** reopens the matching setup modal (not the multiplayer SETUP screen).
