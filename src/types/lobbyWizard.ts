import type { MatchRequest } from '@webgamekit/multiplayer-p2p'

export type LobbyConfigValue = string | number | boolean

export type LobbyConfigSelectOption = { value: string | number; label: string }

export type LobbyConfigField =
  | {
      type: 'select'
      key: string
      label: string
      value: string | number
      options: LobbyConfigSelectOption[]
      /** Draws sliding text however few the options. */
      asText?: boolean
      /** Shows a spinner beside the label while the pick is not ready. */
      isLoading?: boolean
    }
  | { type: 'checkbox'; key: string; label: string; value: boolean }
  | {
      type: 'number'
      key: string
      label: string
      value: number
      min: number
      max: number
      /** Increment the field moves by; whole numbers when left out. */
      step?: number
    }

export type LobbyPlayer = {
  id: string
  name: string
  color: string
  /** What the player has taken on in this room, listed beside their name. */
  detail?: string
}

export type LobbyPendingRequest = { request: MatchRequest; fromPeerId: string }
