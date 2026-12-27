---
sidebar_position: 21
---

# Trivia question bank

The Trivia game deals its questions from a bank of multiple-choice questions imported from
[Open Trivia DB](https://opentdb.com), which is licensed
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The bank in this repository
stays under that same licence, and the game shows the attribution line:
"Questions from Open Trivia DB, CC BY-SA 4.0".

## Where it lives

`src/views/Games/Trivia/questions/<category>.json`, one file per category.

| Category  | Open Trivia DB category | Questions |
| --------- | ----------------------- | --------- |
| science   | Science and Nature      | 250       |
| math      | Science: Mathematics    | 49        |
| geography | Geography               | 300       |
| history   | History                 | 349       |

Each entry is `{ id, category, difficulty, question, correct, wrong }` with exactly three wrong
answers. Open Trivia DB has no more multiple-choice mathematics questions than the 49 above, so
Math is the thin category; adding other sources later is the way to grow it.

## Importing again

```bash
node scripts/import-trivia-questions.mjs
```

The script requests a session token per category, pages through 50 questions at a time at the
rate the API allows (one request every five seconds), keeps multiple-choice questions only, and
decodes the text. It takes about two minutes. Ids are a hash of the question text, so a
re-import keeps the ids of questions that did not change.

## Validation

`validateQuestionBank` in `src/views/Games/Trivia/validateQuestionBank.ts` checks every
question: four distinct answers (ignoring case and spacing), a known difficulty, no empty text,
no leftover HTML entities, no true or false answers, and no repeated id or question text. The
unit test runs it over every bundled category and over all categories together.
