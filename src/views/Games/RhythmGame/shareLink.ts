import type { LocationQuery } from 'vue-router'
import { DIFFICULTIES, PLAY_INSTRUMENTS, SHARE_QUERY_KEYS } from './config'
import type { RgShareOption, RgShareSettings } from './types'

const readText = (query: LocationQuery, option: RgShareOption): string | undefined => {
  const value = query[SHARE_QUERY_KEYS[option]]
  return typeof value === 'string' && value !== '' ? value : undefined
}

const readFlag = (query: LocationQuery, option: RgShareOption): boolean | undefined => {
  const value = readText(query, option)
  return value === '1' || value === '0' ? value === '1' : undefined
}

// A speed is written as the share of full speed the player reads in the lobby, without the sign.
const speedOf = (label: string): string => label.replace('%', '')

/**
 * Reads the options a shared link carries, dropping any that are missing or invalid.
 * @param query - The address query
 * @returns Only the options the link sets
 */
export const readShareQuery = (query: LocationQuery): RgShareSettings => {
  const speed = readText(query, 'difficulty')
  const instrument = readText(query, 'playInstrument')
  const settings = {
    song: readText(query, 'song'),
    difficulty: DIFFICULTIES.find(({ label }) => speedOf(label) === speed)?.id,
    playInstrument: PLAY_INSTRUMENTS.find(({ id }) => id === instrument)?.id,
    holdNotes: readFlag(query, 'holdNotes'),
    learningMode: readFlag(query, 'learningMode'),
    channel: readText(query, 'channel'),
    isChannelMuted: readFlag(query, 'isChannelMuted')
  }
  return Object.fromEntries(Object.entries(settings).filter(([, value]) => value !== undefined))
}

const writeValue = (settings: RgShareSettings, option: RgShareOption): string | undefined => {
  const value = settings[option]
  if (typeof value === 'boolean') return value ? '1' : '0'
  if (option !== 'difficulty') return value
  const label = DIFFICULTIES.find(({ id }) => id === value)?.label
  return label === undefined ? undefined : speedOf(label)
}

/**
 * Puts the options the player picked into an address query, keeping everything else in it.
 * @param query - The address query as it is
 * @param settings - The options as they are now
 * @param picked - The options the player has picked, or that came with the link
 * @returns The new query
 */
export const buildShareQuery = (
  query: LocationQuery,
  settings: RgShareSettings,
  picked: readonly RgShareOption[]
): LocationQuery => {
  const shareKeys: string[] = Object.values(SHARE_QUERY_KEYS)
  return Object.fromEntries([
    ...Object.entries(query).filter(([key]) => !shareKeys.includes(key)),
    ...picked.flatMap((option) => {
      const value = writeValue(settings, option)
      return value === undefined ? [] : [[SHARE_QUERY_KEYS[option], value]]
    })
  ])
}
