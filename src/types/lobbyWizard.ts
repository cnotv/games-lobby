import type { Ref } from 'vue'
import type { MatchRequest } from '@webgamekit/multiplayer-p2p'

export type LobbyConfigValue = string | number | boolean

export type LobbyConfigSelectOption = { value: string | number; label: string }

export type LobbyConfigField = {
  /** Shown in the chat panel with the other multiplayer options, not among the game's own. */
  multiplayer?: boolean
} & (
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
)

export type LobbyPlayer = {
  id: string
  name: string
  color: string
}

export type LobbyPendingRequest = { request: MatchRequest; fromPeerId: string }

/** What a layout's chat panel shares with the wizard inside it. */
export type LobbyPanelContext = {
  /** Where the wizard moves its multiplayer options to. */
  element: Ref<HTMLElement | null>
  /** The header holding the panel's button, so a gamepad can reach it. */
  header: Ref<HTMLElement | null>
  isOpen: Ref<boolean>
  joinRequestNames: Ref<string[]>
}
