import { describe, expect, it, vi } from 'vitest'
import { useBaseMultiplayerSession } from './useBaseMultiplayerSession'

vi.mock('@webgamekit/multiplayer-p2p', () => ({
  p2pJoin: () => ({ peerId: 'self' }),
  p2pLeave: vi.fn(),
  p2pSendData: vi.fn(),
  p2pOnPeerJoin: vi.fn(),
  p2pOnPeerLeave: vi.fn(),
  p2pOnData: vi.fn(),
  p2pIsSupported: () => true
}))

type Player = { id: string; name: string; color: string; score: number }

describe('useBaseMultiplayerSession', () => {
  it('shows a new name and colour on the own player entry', async () => {
    // Arrange
    const players: Record<string, Player> = {}
    const session = useBaseMultiplayerSession<Player>({
      roomId: 'room',
      matchmakerRoom: 'matchmaker',
      channels: { avatar: 'avatar', chat: 'chat', restart: 'restart' },
      getProfile: () => ({ name: 'SwiftCat', color: 'orange' }),
      setProfile: vi.fn(),
      getHostId: () => 'self',
      getPlayer: (peerId) => players[peerId],
      onUpsertPlayer: (player) => {
        players[player.id] = player
      },
      onRemovePlayer: vi.fn(),
      onAppendMessage: vi.fn(),
      makeSelfPlayer: (id) => ({ id, name: 'SwiftCat', color: 'orange', score: 7 }),
      makePeerPlayer: (id, data) => ({ id, ...data, score: 0 }),
      onRestart: vi.fn()
    })
    await session.init()

    // Act
    session.updateProfile('cnotv', 'green')

    // Assert
    expect(players.self).toEqual({ id: 'self', name: 'cnotv', color: 'green', score: 7 })
  })
})
