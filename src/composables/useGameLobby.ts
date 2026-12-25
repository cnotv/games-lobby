import { ref, computed, onUnmounted, type Ref } from 'vue'
import { p2pIsSupported, p2pLobbyJoin, type LobbyHandle } from '@webgamekit/multiplayer-p2p'
import { P2P_CONFIG } from '@/config/p2p'
import type { LobbyPendingRequest } from '@/types/lobbyWizard'

const PEER_ID_DISPLAY_LENGTH = 8

type UseGameLobbyOptions = {
  matchmakerRoom: string
  getRoomId: () => string
  getPlayerName: () => string
}

/**
 * Shared matchmaker lobby state and actions for multiplayer games.
 * @param options - Lobby configuration.
 * @returns Reactive state and handlers for lobby search/accept/ignore.
 */
export const useGameLobby = ({ matchmakerRoom, getRoomId, getPlayerName }: UseGameLobbyOptions) => {
  const lobbyHandle = ref<LobbyHandle | null>(null) as Ref<LobbyHandle | null>
  const pendingRequests = ref<LobbyPendingRequest[]>([])
  const peerNames = ref<Record<string, string>>({})
  const isSearching = computed(() => lobbyHandle.value !== null)

  const stopSearching = (): void => {
    lobbyHandle.value?.stop()
    lobbyHandle.value = null
    pendingRequests.value = []
    peerNames.value = {}
  }

  const startSearching = (): void => {
    if (!p2pIsSupported() || lobbyHandle.value) return

    const handle = p2pLobbyJoin(`${matchmakerRoom}@${window.location.origin}`, P2P_CONFIG, {
      onPeerJoin: (peerId) => {
        handle.sendRequest(peerId, getRoomId())
      },
      onPeerLeave: (peerId) => {
        pendingRequests.value = pendingRequests.value.filter((r) => r.fromPeerId !== peerId)
      },
      onRequest: (request, fromPeerId) => {
        // A peer sends again when it moves, so only its latest room is on offer.
        const others = pendingRequests.value.filter((r) => r.fromPeerId !== fromPeerId)
        const isAlreadyHere = request.gameRoomId === getRoomId()
        pendingRequests.value = isAlreadyHere ? others : [...others, { request, fromPeerId }]
      },
      // The other player is coming to this room: nothing to do, and others may still follow.
      onAccepted: () => {},
      onIgnored: () => {},
      onPeerName: (peerId, name) => {
        peerNames.value = { ...peerNames.value, [peerId]: name }
      }
    })

    handle.getPeerIds().forEach((peerId) => handle.sendRequest(peerId, getRoomId()))
    handle.setName(getPlayerName())
    lobbyHandle.value = handle
  }

  const acceptRequest = (entry: LobbyPendingRequest): string => {
    if (!lobbyHandle.value) return ''
    lobbyHandle.value.acceptRequest(entry.request, entry.fromPeerId)
    pendingRequests.value = pendingRequests.value.filter((r) => r.fromPeerId !== entry.fromPeerId)
    return entry.request.gameRoomId
  }

  // Leaving the matchmaker and joining it again at once loses it, so a move is sent from inside.
  const announceRoom = (): void => {
    pendingRequests.value = []
    lobbyHandle.value
      ?.getPeerIds()
      .forEach((peerId) => lobbyHandle.value?.sendRequest(peerId, getRoomId()))
  }

  const ignoreRequest = (entry: LobbyPendingRequest): void => {
    if (!lobbyHandle.value) return
    lobbyHandle.value.ignoreRequest(entry.request, entry.fromPeerId)
    pendingRequests.value = pendingRequests.value.filter(
      (r) => r.request.requestId !== entry.request.requestId
    )
  }

  const displayName = (peerId: string): string =>
    peerNames.value[peerId] ?? peerId.slice(0, PEER_ID_DISPLAY_LENGTH)

  onUnmounted(stopSearching)

  return {
    isSearching,
    pendingRequests,
    peerNames,
    startSearching,
    stopSearching,
    announceRoom,
    acceptRequest,
    ignoreRequest,
    displayName
  }
}
