import type { GameType } from '@/types/lobby'
import { GAME_TYPES, LAB_GAMES } from './constants'

/**
 * The games the lobby picker offers.
 * @param showLab - whether the Lab switch is on
 * @returns the lab games when it is on, the ready games otherwise
 */
export const pickableGames = (showLab: boolean): GameType[] =>
  GAME_TYPES.filter((game) => LAB_GAMES.includes(game) === showLab)
