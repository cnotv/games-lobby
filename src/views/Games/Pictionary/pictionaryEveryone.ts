import type { PictionaryGuessLimit } from '@/stores/pictionary'

type GuessableInput = {
  words: Record<string, string>
  guesserId: string
  solvedOwnerIds: string[]
  guessLimit: PictionaryGuessLimit
}

type GuessTarget = { ownerId: string; word: string }

/**
 * The drawings a player can still solve in an everyone draws round.
 * @param input - Every player's word, who is guessing, what they solved, and the limit.
 * @returns The owner and word of each drawing still open to this guesser.
 */
export const guessableWords = ({
  words,
  guesserId,
  solvedOwnerIds,
  guessLimit
}: GuessableInput): GuessTarget[] =>
  guessLimit === 'one' && solvedOwnerIds.length > 0
    ? []
    : Object.entries(words)
        .filter(([ownerId]) => ownerId !== guesserId && !solvedOwnerIds.includes(ownerId))
        .map(([ownerId, word]) => ({ ownerId, word }))

type CompleteInput = {
  playerIds: string[]
  solves: Record<string, string[]>
  guessLimit: PictionaryGuessLimit
}

/**
 * Whether nobody has anything left to guess, so the round can end early.
 * @param input - The players, who solved whose drawing, and the guess limit.
 * @returns True when every player is done under the room's guess limit.
 */
export const isEveryoneRoundComplete = ({
  playerIds,
  solves,
  guessLimit
}: CompleteInput): boolean =>
  playerIds.every((playerId) => {
    const solved = solves[playerId] ?? []
    return guessLimit === 'one' ? solved.length >= 1 : solved.length >= playerIds.length - 1
  })

/**
 * Replace every letter with an underscore, keeping spaces.
 * @param word - The word to hide.
 * @returns The word as underscores.
 */
export const maskWord = (word: string): string =>
  [...word].map((char) => (char === ' ' ? ' ' : '_')).join('')
