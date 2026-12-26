import { GAME_BACKGROUNDS } from '@/config/gameBackgrounds'
import type { GameType } from '@/types/lobby'

/**
 * The fixed background of a game view.
 * @param gameType - The game whose view is being painted.
 * @returns A CSS background image running from a light top to a darker bottom of one hue.
 */
export const gameBackground = (gameType: GameType): string => {
  const { top, bottom } = GAME_BACKGROUNDS[gameType]
  return `linear-gradient(180deg, ${top}, ${bottom})`
}
