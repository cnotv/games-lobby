import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent } from 'vue'
import type { LobbyCallbacks } from '@webgamekit/multiplayer-p2p'
import { P2P_CONFIG } from '@/config/p2p'
import { useGameLobby } from './useGameLobby'

const handle = {
  getPeerIds: () => ['other'],
  setName: vi.fn(),
  sendRequest: vi.fn(),
  acceptRequest: vi.fn(),
  ignoreRequest: vi.fn(),
  stop: vi.fn()
}
let callbacks: LobbyCallbacks
let joinedRoom = ''
let joinedConfig: unknown

vi.mock('@webgamekit/multiplayer-p2p', () => ({
  p2pIsSupported: () => true,
  p2pLobbyJoin: (room: string, config: unknown, given: LobbyCallbacks) => {
    joinedRoom = room
    joinedConfig = config
    callbacks = given
    return handle
  }
}))

const search = () => {
  let roomId = 'mine'
  let lobby!: ReturnType<typeof useGameLobby>
  mount(
    defineComponent({
      setup: () => {
        lobby = useGameLobby({
          matchmakerRoom: 'matchmaker',
          getRoomId: () => roomId,
          getPlayerName: () => 'Player'
        })
        return () => null
      }
    })
  )
  lobby.startSearching()
  return { lobby, moveTo: (next: string) => (roomId = next) }
}

describe('useGameLobby', () => {
  beforeEach(() => vi.clearAllMocks())

  it('searches a room named for the page origin, so local, preview and production stay apart', () => {
    search()

    expect(joinedRoom).toBe(`matchmaker@${window.location.origin}`)
  })

  it('searches over the pinned relays the game rooms use', () => {
    search()

    expect(joinedConfig).toBe(P2P_CONFIG)
  })

  it('keeps looking after a match, so a third player can still find the room', () => {
    const { lobby } = search()

    callbacks.onAccepted('request')

    expect(lobby.isSearching.value).toBe(true)
    expect(handle.stop).not.toHaveBeenCalled()
  })

  it('stays in the matchmaker after accepting, and offers the room moved to', () => {
    const { lobby, moveTo } = search()
    callbacks.onRequest({ requestId: '1', gameRoomId: 'theirs' }, 'other')

    moveTo(lobby.acceptRequest(lobby.pendingRequests.value[0]))
    lobby.announceRoom()

    expect(handle.stop).not.toHaveBeenCalled()
    expect(lobby.pendingRequests.value).toEqual([])
    expect(handle.sendRequest).toHaveBeenLastCalledWith('other', 'theirs')
  })

  it('shows only the room a player is in now', () => {
    const { lobby } = search()

    callbacks.onRequest({ requestId: '1', gameRoomId: 'first' }, 'other')
    callbacks.onRequest({ requestId: '2', gameRoomId: 'second' }, 'other')
    expect(lobby.pendingRequests.value.map((entry) => entry.request.gameRoomId)).toEqual(['second'])

    callbacks.onRequest({ requestId: '3', gameRoomId: 'mine' }, 'other')
    expect(lobby.pendingRequests.value).toEqual([])
  })
})
