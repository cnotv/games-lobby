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
