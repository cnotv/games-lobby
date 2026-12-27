// Imports multiple-choice questions from Open Trivia DB (CC BY-SA 4.0) into
// src/views/Games/Trivia/questions/<category>.json. Run: node scripts/import-trivia-questions.mjs
import { mkdir, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'

const API_URL = 'https://opentdb.com'
const REQUEST_GAP_MS = 5500
const PAGE_SIZE = 50
const OUTPUT_DIRECTORY = fileURLToPath(
  new URL('../src/views/Games/Trivia/questions/', import.meta.url)
)

const CATEGORY_IDS = { science: 17, math: 19, geography: 22, history: 23 }

const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds))

const fetchJson = async (path) => {
  const response = await fetch(`${API_URL}/${path}`)
  if (!response.ok) throw new Error(`Open Trivia DB answered ${response.status} for ${path}`)
  return response.json()
}

const requestSessionToken = async () => (await fetchJson('api_token.php?command=request')).token

const toQuestion = (category, raw) => {
  const decode = (text) => decodeURIComponent(text)
  const question = decode(raw.question)
  const correct = decode(raw.correct_answer)
  const wrong = raw.incorrect_answers.map(decode)
  const id = `${category}-${createHash('sha1').update(question).digest('hex').slice(0, 10)}`
  return { id, category, difficulty: raw.difficulty, question, correct, wrong }
}

// response_code 4 means the token has served every question of the category.
const fetchCategory = async (category, token) => {
  const fetchPage = async (collected) => {
    await wait(REQUEST_GAP_MS)
    const page = await fetchJson(
      `api.php?amount=${PAGE_SIZE}&category=${CATEGORY_IDS[category]}&type=multiple&encode=url3986&token=${token}`
    )
    if (page.response_code === 4 || page.response_code === 1) return collected
    if (page.response_code !== 0) throw new Error(`Open Trivia DB code ${page.response_code}`)
    return fetchPage([...collected, ...page.results.map((raw) => toQuestion(category, raw))])
  }
  return fetchPage([])
}

const uniqueById = (questions) => [...new Map(questions.map((entry) => [entry.id, entry])).values()]

const importCategory = async (category) => {
  const token = await requestSessionToken()
  const questions = uniqueById(await fetchCategory(category, token))
  await writeFile(`${OUTPUT_DIRECTORY}${category}.json`, `${JSON.stringify(questions, null, 2)}\n`)
  console.log(`${category}: ${questions.length} questions`)
}

await mkdir(OUTPUT_DIRECTORY, { recursive: true })
await Object.keys(CATEGORY_IDS).reduce(
  (previous, category) => previous.then(() => importCategory(category)),
  Promise.resolve()
)
