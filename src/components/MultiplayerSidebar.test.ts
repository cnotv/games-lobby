import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import MultiplayerSidebar, { type MultiplayerPlayer } from './MultiplayerSidebar.vue'

const players: MultiplayerPlayer[] = [
  { id: 'me', name: 'Silent Hawk', color: '#f2c9d6', score: 12 },
  { id: 'other', name: 'Silent Otter', color: '#c9e4f2', score: 7, isHost: true }
]

const mountSidebar = (props: Record<string, unknown> = {}) =>
  mount(MultiplayerSidebar, {
    props: { players, localPeerId: 'me', messages: [], ...props },
    global: { stubs: { Chat: true, PlayerAvatar: true } }
  })

describe('MultiplayerSidebar', () => {
  it('lists every player with a score by default', () => {
    // Arrange, Act
    const wrapper = mountSidebar()
    // Assert
    expect(wrapper.text()).toContain('Silent Hawk')
    expect(
      wrapper.findAll('.multiplayer-sidebar__player-score').map((score) => score.text())
    ).toEqual(['12', '7'])
  })

  it('hides the scores when asked', () => {
    const wrapper = mountSidebar({ hideScores: true })
    expect(wrapper.find('.multiplayer-sidebar__player-score').exists()).toBe(false)
  })

  it('leaves the local player out when asked, since a player knows their own name', () => {
    const wrapper = mountSidebar({ hideLocalPlayer: true })
    expect(wrapper.text()).not.toContain('Silent Hawk')
    expect(wrapper.text()).toContain('Silent Otter')
  })
})
