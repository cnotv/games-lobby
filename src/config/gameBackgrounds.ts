import type { GameType } from '@/types/lobby'

/** Top and bottom of each game's background: one dark, cold pastel hue, lighter above than below. */
export const GAME_BACKGROUNDS: Record<GameType, { top: string; bottom: string }> = {
  Pictionary: { top: '#7a7fc4', bottom: '#565b9c' },
  SquaresMultiplayer: { top: '#6f93c4', bottom: '#4d71a2' },
  WordleMultiplayer: { top: '#6fb5a6', bottom: '#4d9384' },
  Minigolf: { top: '#6fb590', bottom: '#4d9370' },
  BubbleShooter: { top: '#6fb0c4', bottom: '#4d8ea2' },
  RhythmGame: { top: '#9a7fc4', bottom: '#785da2' },
  MarbleMadness: { top: '#7a8fae', bottom: '#586d8c' },
  MarbleEditor: { top: '#8f84b8', bottom: '#6d6296' },
  RockRunner: { top: '#6f8f9a', bottom: '#4d6d78' },
  WordRunner: { top: '#a07fb8', bottom: '#7e5d96' },
  TiltMaze: { top: '#7fa8b8', bottom: '#5d8696' },
  Trivia: { top: '#7f9ad0', bottom: '#5d78ae' }
}
