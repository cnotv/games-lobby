export type TriviaCategory = 'science' | 'math' | 'geography' | 'history'

export type TriviaDifficulty = 'easy' | 'medium' | 'hard'

export interface TriviaQuestion {
  id: string
  category: TriviaCategory
  difficulty: TriviaDifficulty
  question: string
  correct: string
  wrong: [string, string, string]
}

export interface QuestionBankIssue {
  questionId: string
  problem: string
}

export type TriviaMode = 'classic' | 'survival'

export type TriviaPhase = 'lobby' | 'question' | 'reveal' | 'summary'

export type TriviaCategoryChoice = TriviaCategory | 'all'

export type TriviaDifficultyChoice = TriviaDifficulty | 'mixed'

export interface TriviaConfig {
  mode: TriviaMode
  category: TriviaCategoryChoice
  difficulty: TriviaDifficultyChoice
  questionCount: number
  secondsPerQuestion: number
  hints: boolean
}

export interface TriviaPlayer {
  id: string
  name: string
  color: string
  score: number
  streak: number
  bestStreak: number
  lives: number
  correctCount: number
  answeredCount: number
  totalAnswerMs: number
  fastestAnswerMs: number | null
  hintUsed: boolean
}

/** What every peer may see of a question: never the correct answer. */
export interface DealtQuestion {
  id: string
  question: string
  options: string[]
  difficulty: TriviaDifficulty
  index: number
  /** null when the question has no time limit. */
  endsAt: number | null
}

export interface TriviaAnswer {
  optionIndex: number
  answeredAt: number
}

export interface TriviaAnswerResult {
  playerId: string
  correct: boolean
  points: number
  answerMs: number
  chosenIndex: number | null
}

export interface TriviaReveal {
  correctIndex: number
  results: Record<string, TriviaAnswerResult>
}

/** One finished question, kept so the summary can go back over it. */
export interface TriviaRecapEntry {
  question: string
  options: string[]
  correctIndex: number
  results: Record<string, TriviaAnswerResult>
}

export interface DealtOptions {
  options: string[]
  correctIndex: number
}

export interface ScoreInput {
  correct: boolean
  remainingRatio: number
  previousStreak: number
  difficulty: TriviaDifficulty
  isFirstCorrect: boolean
}
