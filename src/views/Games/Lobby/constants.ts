import { defineAsyncComponent } from 'vue'
import { GAME_TYPES, type GameType } from '@/types/lobby'

export { GAME_TYPES }
export const LOBBY_CHANNEL = 'games-lobby'
export const REANNOUNCE_MS = 30_000

export const GAME_LABELS: Record<GameType, string> = {
  Pictionary: 'Pictionary',
  SquaresMultiplayer: 'Squares',
  WordleMultiplayer: 'Wordle',
  Minigolf: 'Minigolf',
  BubbleShooter: 'Bubbles',
  RhythmGame: 'Rhythm',
  MarbleMadness: 'Marbles',
  MarbleEditor: 'Marble Builder',
  RockRunner: 'Rock Runner',
  WordRunner: 'Word Runner',
  TiltMaze: 'Tilt Maze',
  Trivia: 'Trivia'
}

export const LAB_GAMES: readonly GameType[] = [
  'SquaresMultiplayer',
  'WordleMultiplayer',
  'Minigolf',
  'BubbleShooter',
  'MarbleMadness',
  'MarbleEditor',
  'RockRunner',
  'WordRunner',
  'TiltMaze',
  'Trivia'
]

export const GAME_COMPONENTS: Record<GameType, ReturnType<typeof defineAsyncComponent>> = {
  Pictionary: defineAsyncComponent(() => import('@/views/Games/Pictionary/Pictionary.vue')),
  SquaresMultiplayer: defineAsyncComponent(
    () => import('@/views/Games/SquaresMultiplayer/SquaresMultiplayer.vue')
  ),
  WordleMultiplayer: defineAsyncComponent(
    () => import('@/views/Games/WordleMultiplayer/WordleMultiplayer.vue')
  ),
  Minigolf: defineAsyncComponent(() => import('@/views/Games/Minigolf/Minigolf.vue')),
  BubbleShooter: defineAsyncComponent(
    () => import('@/views/Games/BubbleShooter/BubbleShooter.vue')
  ),
  RhythmGame: defineAsyncComponent(() => import('@/views/Games/RhythmGame/RhythmGame.vue')),
  MarbleMadness: defineAsyncComponent(
    () => import('@/views/Games/MarbleMadness/MarbleMadness.vue')
  ),
  MarbleEditor: defineAsyncComponent(() => import('@/views/Games/MarbleEditor/MarbleEditor.vue')),
  RockRunner: defineAsyncComponent(() => import('@/views/Games/RockRunner/RockRunner.vue')),
  WordRunner: defineAsyncComponent(() => import('@/views/Games/WordRunner/WordRunner.vue')),
  TiltMaze: defineAsyncComponent(() => import('@/views/Games/TiltMaze/TiltMaze.vue')),
  Trivia: defineAsyncComponent(() => import('@/views/Games/Trivia/Trivia.vue'))
}
