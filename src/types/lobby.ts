import type { AvatarConfig } from './avatar'

export const GAME_TYPES = [
  'Pictionary',
  'SquaresMultiplayer',
  'WordleMultiplayer',
  'Minigolf',
  'BubbleShooter',
  'RhythmGame',
  'MarbleMadness',
  'MarbleEditor',
  'RockRunner',
  'WordRunner',
  'TiltMaze',
  'Trivia'
] as const

export type GameType = (typeof GAME_TYPES)[number]

export type LobbyPlayer = {
  id: string
  name: string
  color: string
  /** Known only from the player's own hello, so missing on the players listed in a room. */
  avatar?: AvatarConfig
}

export type LobbyRoom = {
  id: string
  name: string
  game: GameType
  hostId: string
  hostName: string
  players: LobbyPlayer[]
  isHidden: boolean
  createdAt: number
}
