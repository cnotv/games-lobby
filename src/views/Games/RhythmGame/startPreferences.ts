import { readStorage, writeStorage } from '@/utils/storage'
import {
  DIFFICULTIES,
  PLAY_INSTRUMENTS,
  START_PREFERENCES_STORAGE_KEY,
  type RgDifficulty
} from './config'
import type { RgPlayInstrument, RgStartPreferences } from './types'

const DEFAULT_START_PREFERENCES: RgStartPreferences = {
  difficulty: 'medium',
  holdNotes: true,
  learningMode: false,
  playInstrument: 'keys'
}

const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

const readField = (stored: unknown, field: string): unknown =>
  typeof stored === 'object' && stored !== null ? Reflect.get(stored, field) : undefined

const isDifficulty = (value: unknown): value is RgDifficulty =>
  DIFFICULTIES.some((difficulty) => difficulty.id === value)

const isPlayInstrument = (value: unknown): value is RgPlayInstrument =>
  PLAY_INSTRUMENTS.some((playInstrument) => playInstrument.id === value)

// Before the Instrument dropdown a bass was a checkbox, and a player who ticked it still has one.
const readPlayInstrument = (stored: unknown): RgPlayInstrument => {
  const playInstrument = readField(stored, 'playInstrument')
  if (isPlayInstrument(playInstrument)) return playInstrument
  return readField(stored, 'useBass') === true ? 'bass' : DEFAULT_START_PREFERENCES.playInstrument
}

const booleanOr = (value: unknown, fallback: boolean): boolean =>
  typeof value === 'boolean' ? value : fallback

/**
 * What the player picked on the start page the last time, field by field, so a damaged or older
 * entry still keeps what it can.
 * @returns The remembered options, with the defaults for any that are missing or invalid
 */
export const readStartPreferences = (): RgStartPreferences => {
  const stored = parseJson(readStorage(START_PREFERENCES_STORAGE_KEY) ?? 'null')
  const difficulty = readField(stored, 'difficulty')
  return {
    difficulty: isDifficulty(difficulty) ? difficulty : DEFAULT_START_PREFERENCES.difficulty,
    holdNotes: booleanOr(readField(stored, 'holdNotes'), DEFAULT_START_PREFERENCES.holdNotes),
    learningMode: booleanOr(
      readField(stored, 'learningMode'),
      DEFAULT_START_PREFERENCES.learningMode
    ),
    playInstrument: readPlayInstrument(stored)
  }
}

/**
 * Keeps the start page's options for the next visit.
 * @param preferences - The options as they are now
 * @returns Nothing; storage that is unavailable simply forgets them
 */
export const writeStartPreferences = (preferences: RgStartPreferences): void =>
  writeStorage(START_PREFERENCES_STORAGE_KEY, JSON.stringify(preferences))
