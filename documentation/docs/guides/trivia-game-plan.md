---
sidebar_position: 20
---

# Trivia game plan

Status: plan only, nothing built. Working name: `Trivia` (game type `Trivia`, route `/games/Trivia`).

## 1. What it is

A fast question game: everyone sees the same multiple-choice question, answers before a timer ends, faster correct answers score more. Plays alone or with others in the same view, the way Wordle and Pictionary do.

## 2. Modes and rules

| Mode | Players | Rule |
| --- | --- | --- |
| Solo run | 1 | Fixed number of questions (10 default). Streak multiplier. Score saved locally as a personal best per category and difficulty. |
| Solo survival | 1 | Three lives, endless until out. Difficulty ramps every 5 questions. (Phase 2) |
| Versus | 2 to 8 | Same question for all, simultaneous. Everyone answers; round ends when all answered or the timer expires. |
| Elimination | 3 to 8 | Versus, but the slowest or wrong answerers lose a life. (Phase 2, only if wanted) |

Lobby options (all `LobbyConfigField`s, per LobbyUI rules):
- Category: select (All, plus one per category). Sliding text since there are more than four values; icon dialog past ten.
- Difficulty: select (Easy, Medium, Hard, Mixed).
- Questions: select (5, 10, 15, 20).
- Seconds per question: select (10, 15, 20, 30).
- Private: checkbox, private by default (existing rule).
- Hints (50/50 once per game): checkbox.

Solo needs no other player, so the wizard does not pass `needs-others`. Versus uses the normal room flow.

## 3. Questions

Decision needed (see open questions). Recommendation: a bundled static question bank, checked into the repo as JSON, with a loader that validates it.

- Why bundled: works offline, no API key, no rate limit, no third party calls from players' browsers, and the host can deal the same questions to everyone deterministically.
- Shape: `{ id, category, difficulty, question, correct, wrong: [3 items] }`. Answers shuffled at deal time with a seeded shuffle so every peer shows the same order.
- Categories (first release): General, Science, Geography, History, Film and TV, Music, Sport, Games, Food, Nature. Aim for 60 questions per category minimum, 20 per difficulty.
- Source: written by us or taken from an openly licensed set (Open Trivia DB is CC BY-SA 4.0; needs attribution and share-alike, so confirm the licence is acceptable before importing). No question text is invented from memory without a check.
- Future option: fetch from Open Trivia DB at runtime. Rejected for v1 because of the third party dependency and consistency across peers.

Bank lives in `src/views/Games/Trivia/questions/<category>.json`, loaded lazily per category. A script in `scripts/` validates the bank (four distinct answers, no duplicates, ids unique) and a unit test runs it.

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
3. Reveal (about 3 s): correct answer highlighted, who got it right and points awarded, running leaderboard.
4. Summary: final ranking, personal stats (accuracy, best streak, fastest answer), Play again.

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
3. Reveal: correct option highlighted, wrong picks dimmed, points popping per player, using `.lui-slide-in`.
4. Intermission leaderboard (versus): compact list, same pattern as `WordleMultiplayerIntermission.vue`.
5. Summary: like `MarbleMadnessSummary.vue`, transparent, ranking and stats.
6. Phone layout: answers stack in a single column, one row per option rule still holds.

Background: new entry `Trivia` in `src/config/gameBackgrounds.ts`, a dark cold pastel distinct from the others, lighter top and darker bottom. Suggested `top #7f9ad0`, `bottom #5d78ae` (checked against the existing hues before building). Sounds through `useGameAudio` (start, correct, wrong, round end, end), checked muted and never through the speakers.

### Screens

Designed in Designo ("cnotv games: sections", pages Trivia, Trivia summary, Trivia leaderboard, Trivia phone).

![Setup: options as LobbyUI sliders, one row each](/img/trivia/setup.webp)
![Question: timer bar and four keyed answers](/img/trivia/question.webp)
![Reveal: correct answer and points per player](/img/trivia/reveal.webp)
![Summary: ranking, stats and play again](/img/trivia/summary.webp)
![Versus leaderboard between questions](/img/trivia/leaderboard.webp)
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
2. Question bank and validator: types, JSON for categories, validation script, tests. Includes licence decision.
3. Game logic: `scoring.ts`, seeded shuffle, store, session composable with solo path, unit tests. No UI.
4. Solo UI: view, lobby wizard, question, reveal, summary, background, registration in `GAME_TYPES`, `GAME_COMPONENTS`, `viewsMeta.json`, `knip.json`. Playable alone.
5. Multiplayer: p2p channels, host authority, leaderboard intermission, chat, leave and host-migration handling, tests.
6. Polish: sounds, gamepad, phone layout, personal bests, journey doc `documentation/docs/journey/trivia.md`, `pnpm docs:build`.
7. Phase 2 (optional): survival and elimination modes, hints.

Checks on every PR: `pnpm lint`, `pnpm lint:css`, `pnpm test:unit`, `pnpm build`.

## 10. Risks

- Question quality and volume is the real work; code is small next to it.
- Clock skew between peers: judge answer time on the host, never trust client timestamps.
- Answer leakage: correct answer must not be in any message before reveal.
- Licence of imported questions.

## 11. Open questions for you

1. Question source: bundled bank we write (recommended), bundled bank imported from Open Trivia DB (CC BY-SA, needs attribution), or live fetch?
2. Language: English only for v1?
3. Which categories do you want first, and is about 60 questions each the right size to start?
4. Phase 2 modes (survival, elimination, hints): in scope now, or later?
5. Should solo personal bests stay local only, or do you want a shared leaderboard later (would need a server)?
6. Max players: 8 as in other games, or higher?
7. Tone of questions: general knowledge, or themed (games, music, your own topics)?
