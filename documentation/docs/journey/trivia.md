---
sidebar_position: 20
---

# Trivia

The plan is in [the Trivia game plan](../guides/trivia-game-plan.md); this page records what building it settled.

## The host owns the answers

Every player sees a question and its four options; only the host holds which option is right. The host sends `tv-question` without the correct index, collects `tv-answer` messages, judges the time on its own clock, and sends the right index with the points in `tv-reveal`. Because scoring happens in one place, a client cannot claim a score it did not earn, and a late connection cannot cost an answer the round. The price is that the game cannot go on without the host: the dealt questions live only on its machine, so when the host leaves mid-game everyone is taken to the results.

Playing alone is the same code with one peer, so there is one path to test.

## The 50/50 hint leaks a little

A hint is answered by the host to the one player who asked. The reply is a broadcast like every message, so another client could read which two options were removed. It is a friendly game and the hint only removes wrong answers, so this was accepted rather than building a per-peer channel.

## Live questions fall back to the bundled bank

With the Live source the host fetches from Open Trivia DB, one category at a time because the service allows a request every five seconds, and deals the result. If the answer is short or the request fails, the bundled bank is used and the chat says so. A game never fails to start for want of a network.

## The bundled bank is hand-written for now

The plan was to import the bank from Open Trivia DB (CC BY-SA 4.0). The build environment could not reach the service, so the first bank is 12 questions in each of Science, Math, Geography and History, written by hand and checked by the bank test (four distinct options, known category and difficulty, unique ids). The import, with its attribution line, is still to do; the question shape already matches the service.

## Listed in the Lab

Trivia is in `LAB_GAMES` like every game that is not finished, so it shows in the lobby picker once the Lab switch is on. Moving it out of `LAB_GAMES` makes it a ready game, and `labGames.test.ts` lists the ready ones.
