---
sidebar_position: 20
---

# Trivia game plan

Status: plan only, nothing built. Working name: `Trivia` (game type `Trivia`, route `/games/Trivia`).

## 1. What it is

A fast question game: everyone sees the same multiple-choice question, answers before a timer ends, faster correct answers score more. Plays alone or with others in the same view, the way Wordle and Pictionary do.

## 2. Modes and rules

The mode is a lobby option, and every mode works alone and with others (2 to 8 players). With nobody else in the room the same rules apply with one player.

| Mode     | Rule                                                                                                                                                                                                                         |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Classic  | Fixed number of questions (10 default). Same question for everyone at once; the round ends when all have answered or the timer expires. Streak multiplier.                                                                   |
| Survival | Three lives, a wrong or missed answer costs one. Questions are split into thirds, easy then medium then hard, so difficulty only rises. Alone: play until out. With others: last player standing wins, ties broken by score. |

Lobby options (all `LobbyConfigField`s, per LobbyUI rules):

- Mode: select (Classic, Survival).
- Category: select (All, Science, Math, Geography, History). Easy to extend later.
- Source: select (Bundled, Live). See section 3.
- Difficulty: select (Easy, Medium, Hard, Mixed).
- Questions: select (5, 10, 15, 20); hidden in Survival.
- Seconds per question: select (No limit, 10, 15, 20, 30). No limit waits for every player and awards no time bonus.
- Private: checkbox, private by default (existing rule).
- Hints (50/50 once per game): checkbox.

Solo needs no other player, so the wizard does not pass `needs-others`. Maximum 8 players. English only.

## 3. Questions

Decided: import the Open Trivia DB questions into the repo, and also offer fetching them live.

- **Bundled (default):** a static JSON bank checked into the repo, imported from Open Trivia DB (CC BY-SA 4.0), so it needs an attribution line in the game and in the docs, and the bank stays under the same licence. Works offline, no rate limit, and the host deals the same questions to everyone.
- **Live:** the host fetches from the Open Trivia DB API at game start and deals the questions to the other players, so only one browser calls the API. The API allows one request every 5 seconds per IP and has session tokens to avoid repeats. If the fetch fails or returns too few questions, the host falls back to the bundled bank and says so in the lobby.
- Shape: `{ id, category, difficulty, question, correct, wrong: [3 items] }`. Answers are shuffled at deal time with a seeded shuffle so every peer shows the same order. Open Trivia DB text is HTML-encoded and is decoded before use.
- Categories: Science (Science and Nature), Math (Science: Mathematics), Geography, History, and All. Boolean questions are skipped so there are always four answers.
- Multiple-choice only, English only.

Bank lives in `src/views/Games/Trivia/questions/<category>.json`, loaded lazily per category. A script in `scripts/` imports and validates the bank (four distinct answers, no duplicates, ids unique) and a unit test runs it.

## 4. Scoring

- Correct answer: 100 base, plus up to 100 time bonus scaled linearly by remaining time.
- Streak: +10% per consecutive correct answer, capped at +50%.
- Versus: first correct answer gets +25 (mirrors Pictionary's first bonus).
- Wrong or no answer: 0, streak resets. No negative scores.
- Difficulty weight: easy x1, medium x1.25, hard x1.5.
- Ties on final score are broken by total answer time.

All of this is pure functions in `scoring.ts` with unit tests; constants in `constants.ts` as literal values.

## 5. Flow

Same phase model as Wordle: `lobby -> playing -> reveal -> (next question) -> summary`.

1. Lobby: wizard with the options above, player list, chat (versus), Start.
2. Question: question text, four answer buttons, countdown bar, answered-count indicator in versus.
3. Reveal (about 3 s): correct answer highlighted, your own points awarded. No standings between questions.
4. Summary: the leaderboard, shown only at the end of the game: final ranking, personal stats (accuracy, best streak, fastest answer), Play again.

Solo runs the same phases with the local player as host and no network. Use one session composable; the solo path just skips p2p join. This avoids a second code path for game logic.

## 6. Data and network

Reuse `@webgamekit/multiplayer-p2p` and `@webgamekit/chat`, following `useWordleMultiplayerSession.ts` and `usePictionarySession.ts`.

- Host authority: the elected host (`electHostId`) deals the questions and owns timing and scoring, so a client cannot claim a score.
- The host never sends the correct answer with the question. It sends the question, the shuffled options and `endsAt`; the correct answer arrives only in the reveal message. Clients send their chosen option index and the host timestamps arrival.
- Channels (prefix `tv-`): `tv-hello`, `tv-config`, `tv-question`, `tv-answer`, `tv-reveal`, `tv-score`, `tv-end`, `tv-restart`, `tv-avatar`, `tv-chat`.
- Late joiners wait for the next question; a leaving player is dropped from the answered-count so the round does not stall.
- Host leaving: re-elect, and the new host continues from the next question using the shared question list sent at start (the full ordered id list, not the answers).
- Store: `src/stores/trivia.ts` (Pinia), mirroring `wordleMultiplayer.ts`.
- Personal bests: `localStorage` through `src/utils/storage.ts`, no server.

## 7. Screens (LobbyUI)

All overlays use the `LobbyUI*` kit and `--lui-*` tokens, transparent, no solid panels.

1. Lobby wizard: `LobbyUIWizard`, select fields as `LobbyUIOptionSlider`, each control on the same row as its name.
2. Question: question text at `--lui-text-large`; four answers as large icon-less text buttons with hover and focus colour and key pills (1 to 4 keyboard, face buttons on gamepad); timer bar.
3. Reveal: correct option highlighted, wrong picks dimmed, your points popping, using `.lui-slide-in`.
4. Summary: like `MarbleMadnessSummary.vue`, transparent, ranking and stats.
5. Phone layout: answers stack in a single column, one row per option rule still holds.

Background: new entry `Trivia` in `src/config/gameBackgrounds.ts`, a dark cold pastel distinct from the others, lighter top and darker bottom. Suggested `top #7f9ad0`, `bottom #5d78ae` (checked against the existing hues before building). Sounds through `useGameAudio` (start, correct, wrong, round end, end), checked muted and never through the speakers.

### Screens

Designed in Designo ("cnotv games: sections", pages Trivia, Trivia summary, Trivia phone). The Trivia leaderboard page there is the dropped between-question standings screen.

![Setup: options as LobbyUI sliders, one row each](/img/trivia/setup.webp)
![Question: timer bar and four keyed answers](/img/trivia/question.webp)
![Reveal: correct answer and your points](/img/trivia/reveal.webp)
![Summary: ranking, stats and play again](/img/trivia/summary.webp)
![Phone layout, answers in one column](/img/trivia/phone.webp)

## 8. Designo first

Per project instructions, design before code, in the file "cnotv games: sections".

1. Read the existing "LobbyUI kit" components page and reuse its components; add only what is missing (answer button, timer bar, question card), as components, matching the code.
2. One design page per screen (lobby, question, reveal, intermission, summary), one artboard each, desktop and phone.
3. Apply the background and text-token rules in the design.
4. Upload the local Designo work to the hosted Designo when done, as the project requires.
5. Review with the user before building; the code then matches the design.

## 9. PR breakdown

Each is a fresh issue, branch and draft PR per the repo rules; tests first; screenshot and one GIF before ready.

1. Design: Designo screens and kit additions (no code PR; link in issue).
2. Question bank and validator: Open Trivia DB import script, types, JSON for the four categories, attribution, validation, tests.
3. Game logic: `scoring.ts`, seeded shuffle, store, session composable with solo path, unit tests. No UI.
4. Solo UI: view, lobby wizard, question, reveal, summary, background, registration in `GAME_TYPES`, `GAME_COMPONENTS`, `viewsMeta.json`, `knip.json`. Playable alone.
5. Multiplayer: p2p channels, host authority, chat, leave and host-migration handling, tests.
6. Polish: sounds, gamepad, phone layout, personal bests, journey doc `documentation/docs/journey/trivia.md`, `pnpm docs:build`.
7. Live source: host-side Open Trivia DB fetch with bundled fallback, tests with a mocked API.

Checks on every PR: `pnpm lint`, `pnpm lint:css`, `pnpm test:unit`, `pnpm build`.

## 10. Risks

- Question quality and volume is the real work; code is small next to it.
- Clock skew between peers: judge answer time on the host, never trust client timestamps.
- Answer leakage: correct answer must not be in any message before reveal.
- Licence of imported questions.

## 11. Decisions

- Questions: Open Trivia DB, imported (bundled) with a live-fetch option.
- English only. Categories: Science, Math, Geography, History, All.
- Modes (Classic, Survival) work alone and with others.
- Leaderboard only at the end of the game; the between-question standings screen is dropped.
- Maximum 8 players. Everything else as proposed above, including local personal bests and the 50/50 hint.
