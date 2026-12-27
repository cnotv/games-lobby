import type { LobbyConfigField, LobbyConfigValue } from '@/types/lobbyWizard'
import { readStorage, writeStorage } from '@/utils/storage'

/**
 * The key one game's remembered options are saved under.
 * @param matchmakerRoom The game's matchmaker room, which names the game.
 * @returns The storage key.
 */
export const lobbyConfigStorageKey = (matchmakerRoom: string): string =>
  `lobby-config:${matchmakerRoom}`

export type SavedLobbyConfig = Record<string, LobbyConfigValue>

const isConfigValue = (value: unknown): value is LobbyConfigValue =>
  ['string', 'number', 'boolean'].includes(typeof value)

/**
 * Reads the options last picked for a game.
 * @param storageKey The key the game's options are saved under.
 * @returns The saved values by field key; empty when nothing usable is stored.
 */
export const readSavedConfig = (storageKey: string): SavedLobbyConfig => {
  try {
    const parsed: unknown = JSON.parse(readStorage(storageKey) ?? '{}')
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return {}
    return Object.fromEntries(Object.entries(parsed).filter(([, value]) => isConfigValue(value)))
  } catch {
    return {}
  }
}

/**
 * Saves one option next to the others already saved for the game.
 * @param storageKey The key the game's options are saved under.
 * @param fieldKey The option's field key.
 * @param value The picked value.
 */
export const saveConfigValue = (
  storageKey: string,
  fieldKey: string,
  value: LobbyConfigValue
): void => {
  writeStorage(storageKey, JSON.stringify({ ...readSavedConfig(storageKey), [fieldKey]: value }))
}

/**
 * Whether a field still offers a saved value, so an option or range that changed is not restored.
 * @param field The field as the game shows it now.
 * @param value The saved value.
 * @returns True when the value can be applied to the field.
 */
export const isOfferedValue = (field: LobbyConfigField, value: LobbyConfigValue): boolean => {
  if (field.type === 'checkbox') return typeof value === 'boolean'
  if (field.type === 'number')
    return typeof value === 'number' && value >= field.min && value <= field.max
  return field.options.some((option) => option.value === value)
}

/**
 * Picks the saved values the form should be set to, those it offers and does not already show.
 * @param fields The fields as the game shows them now.
 * @param saved The saved values by field key.
 * @returns The field keys and values to apply.
 */
export const pickRestorableValues = (
  fields: LobbyConfigField[],
  saved: SavedLobbyConfig
): [string, LobbyConfigValue][] =>
  fields
    .filter((field) => !(field.type === 'select' && field.isLoading))
    .filter((field) => field.key in saved && isOfferedValue(field, saved[field.key]))
    .filter((field) => field.value !== saved[field.key])
    .map((field): [string, LobbyConfigValue] => [field.key, saved[field.key]])

/**
 * Drops one key from saved values.
 * @param saved The saved values by field key.
 * @param fieldKey The key to drop.
 * @returns A copy without that key.
 */
export const omitConfigKey = (saved: SavedLobbyConfig, fieldKey: string): SavedLobbyConfig =>
  Object.fromEntries(Object.entries(saved).filter(([key]) => key !== fieldKey))
