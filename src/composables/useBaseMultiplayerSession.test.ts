import { describe, expect, it, vi } from 'vitest'
import { p2pSendData } from '@webgamekit/multiplayer-p2p'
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

const joinRoom = async () => {
  const onAppendMessage = vi.fn()
  const profile = { name: 'SwiftCat', color: 'orange' }
  const players: Record<string, Player> = {}
  const session = useBaseMultiplayerSession<Player>({
    roomId: 'room',
    matchmakerRoom: 'matchmaker',
    channels: { avatar: 'avatar', chat: 'chat', restart: 'restart' },
    getProfile: () => ({ ...profile }),
    setProfile: (name, color) => Object.assign(profile, { name, color }),
    getHostId: () => 'self',
    getPlayer: (peerId) => players[peerId],
    onUpsertPlayer: (player) => {
      players[player.id] = player
    },
    onRemovePlayer: vi.fn(),
    onAppendMessage,
    makeSelfPlayer: (id) => ({ id, name: 'SwiftCat', color: 'orange', score: 7 }),
    makePeerPlayer: (id, data) => ({ id, ...data, score: 0 }),
    onRestart: vi.fn()
  })
  await session.init()
  return { session, players, onAppendMessage }
}

describe('useBaseMultiplayerSession', () => {
  it('puts what was written in the chat, not the colour of who wrote it', async () => {
    const { session, onAppendMessage } = await joinRoom()

    session.broadcastChat('hello')

    expect(onAppendMessage).toHaveBeenCalledWith(expect.objectContaining({ text: 'hello' }))
  })

  it('shows a new name and colour on the own player entry', async () => {
    const { session, players } = await joinRoom()

    // Act
    session.updateProfile('cnotv', 'green')

    // Assert
    expect(players.self).toEqual({ id: 'self', name: 'cnotv', color: 'green', score: 7 })
  })

  it('announces itself again under the name it has by then', async () => {
    vi.useFakeTimers()
    const { session } = await joinRoom()

    session.updateProfile('cnotv', 'green')
    vi.runAllTimers()

    expect(p2pSendData).toHaveBeenLastCalledWith(expect.anything(), 'avatar', {
      name: 'cnotv',
      color: 'green'
    })
    vi.useRealTimers()
  })
})
