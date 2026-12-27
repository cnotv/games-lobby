export type TriviaCategory = 'science' | 'math' | 'geography' | 'history'
export type TriviaCategoryChoice = TriviaCategory | 'all'
export type TriviaDifficulty = 'easy' | 'medium' | 'hard'
export type TriviaDifficultyChoice = TriviaDifficulty | 'mixed'
export type TriviaMode = 'classic' | 'survival'
export type TriviaSource = 'bundled' | 'live'

export type TriviaQuestion = {
  id: string
  category: TriviaCategory
  difficulty: TriviaDifficulty
  question: string
  correct: string
  wrong: string[]
}

/** A question as dealt: answers already shuffled, the right one known only by its index. */
export type TriviaDealtQuestion = {
  id: string
  category: TriviaCategory
  difficulty: TriviaDifficulty
  question: string
  options: string[]
  correctIndex: number
}

/** What every player is sent before the answer is revealed. */
export type TriviaPublicQuestion = Omit<TriviaDealtQuestion, 'correctIndex'>

export type TriviaPoolRequest = {
  source: TriviaSource
  category: TriviaCategoryChoice
  difficulty: TriviaDifficultyChoice
  count: number
}

export type TriviaPool = {
  questions: TriviaQuestion[]
  /** True when a live fetch was asked for but the bundled bank answered instead. */
  usedFallback: boolean
}
