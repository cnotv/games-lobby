import type { QuestionBankIssue, TriviaQuestion } from './types'

const DIFFICULTIES = ['easy', 'medium', 'hard']
const BOOLEAN_ANSWERS = ['true', 'false']
const HTML_ENTITY = /&(#\d+|#x[\da-f]+|[a-z]+);/i

const normalise = (text: string): string => text.trim().toLowerCase()

const repeatedValues = (values: string[]): Set<string> =>
  new Set(values.filter((value, index) => values.indexOf(value) !== index))

const problemsOfQuestion = (entry: TriviaQuestion): string[] => {
  const answers = [entry.correct, ...entry.wrong]
  const texts = [entry.question, ...answers]
  return [
    entry.question.trim() === '' ? 'question is empty' : '',
    answers.some((answer) => answer.trim() === '') ? 'an answer is empty' : '',
    entry.wrong.length === 3 && new Set(answers.map(normalise)).size === 4
      ? ''
      : 'answers are not four distinct values',
    !DIFFICULTIES.includes(entry.difficulty) ? 'difficulty is not easy, medium or hard' : '',
    texts.some((text) => HTML_ENTITY.test(text)) ? 'text still holds an HTML entity' : '',
    answers.some((answer) => BOOLEAN_ANSWERS.includes(normalise(answer)))
      ? 'is a true or false question'
      : ''
  ].filter(Boolean)
}

/**
 *
 * @param questions
 */
/**
 * Checks every question of a bank and reports each problem found.
 * @param questions - the questions of one category, or of several categories together
 * @returns one issue per problem, empty when the bank is sound
 */
export const validateQuestionBank = (questions: TriviaQuestion[]): QuestionBankIssue[] => {
  const repeatedIds = repeatedValues(questions.map((entry) => entry.id))
  const repeatedQuestions = repeatedValues(questions.map((entry) => normalise(entry.question)))
  return questions.flatMap((entry) =>
    [
      ...problemsOfQuestion(entry),
      repeatedIds.has(entry.id) ? 'id is used twice' : '',
      repeatedQuestions.has(normalise(entry.question)) ? 'question text is used twice' : ''
    ]
      .filter(Boolean)
      .map((problem) => ({ questionId: entry.id, problem }))
  )
}
