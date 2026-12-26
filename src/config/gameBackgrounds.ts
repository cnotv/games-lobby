import type { GameType } from '@/types/lobby'

/** Top and bottom of each game's background: one dark pastel hue, lighter above than below. */
export const GAME_BACKGROUNDS: Record<GameType, { top: string; bottom: string }> = {
  Pictionary: { top: '#d98fa8', bottom: '#b36a85' },
  SquaresMultiplayer: { top: '#8fb4d9', bottom: '#6a8fb3' },
  WordleMultiplayer: { top: '#8fd9a8', bottom: '#6ab385' },
  Minigolf: { top: '#aed98f', bottom: '#88b36a' },
  BubbleShooter: { top: '#8fd9d3', bottom: '#6ab3ad' },
  RhythmGame: { top: '#b08fd9', bottom: '#8a6ab3' },
  MarbleMadness: { top: '#d9a88f', bottom: '#b3826a' },
  MarbleEditor: { top: '#d9cc8f', bottom: '#b3a66a' },
  RockRunner: { top: '#b8a090', bottom: '#92796a' },
  WordRunner: { top: '#d98f8f', bottom: '#b36a6a' },
  TiltMaze: { top: '#8f96d9', bottom: '#6a70b3' }
}
