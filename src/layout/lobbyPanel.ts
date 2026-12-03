import type { InjectionKey } from 'vue'
import type { LobbyPanelContext } from '@/types/lobbyWizard'

export const LOBBY_PANEL_KEY: InjectionKey<LobbyPanelContext> = Symbol('lobby-panel')
