import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import LobbyUIWizard from './LobbyUIWizard.vue'
import LobbyLayout from '@/layout/LobbyLayout.vue'

const startSearching = vi.fn()
vi.mock('@/composables/useGameLobby', () => ({
  useGameLobby: () => ({
    isSearching: ref(false),
    pendingRequests: ref([]),
    startSearching,
    stopSearching: vi.fn(),
    acceptRequest: vi.fn(),
    ignoreRequest: vi.fn(),
    displayName: (peerId: string) => peerId
  })
}))

const mountWizard = (extra: { needsOthers?: boolean } = {}, setRoomHidden = vi.fn()) =>
  mount(LobbyUIWizard, {
    global: { plugins: [createPinia()], provide: { setRoomHidden } },
    props: {
      ...extra,
      playerName: 'Player',
      playerColor: '#fff',
      isHost: true,
      playerList: [],
      roomId: 'room',
      matchmakerRoom: 'matchmaker',
      configFields: [],
      actionTabLabel: 'Songs'
    }
  })

describe('LobbyUIWizard', () => {
  beforeEach(() => {
    localStorage.clear()
    startSearching.mockClear()
  })

  it('remembers the Private choice for the next visit', async () => {
    const first = mountWizard()
    await first.find('input[type="checkbox"]').setValue(false)
    first.unmount()
    const setRoomHidden = vi.fn()

    mountWizard({}, setRoomHidden)

    expect(setRoomHidden).toHaveBeenCalledWith(false)
  })

  it('looks for players as soon as Private is unticked', async () => {
    const wrapper = mountWizard()

    await wrapper.find('input[type="checkbox"]').setValue(false)

    expect(startSearching).toHaveBeenCalled()
  })

  it('opens the game form on the Game tab', () => {
    // Arrange
    const wrapper = mountWizard()

    // Act
    const text = wrapper.text()

    // Assert
    expect(text).toContain('Game')
    expect(text).toContain('Songs')
  })

  it('runs the action of the Songs tab instead of opening a page', async () => {
    // Arrange
    const wrapper = mountWizard()
    const songsTab = wrapper.findAll('button').find((button) => button.text() === 'Songs')

    // Act
    await songsTab?.trigger('click')

    // Assert
    expect(wrapper.emitted('actionTab')).toEqual([[]])
    expect(wrapper.text()).toContain('Private')
  })

  it.each([
    [false, true],
    [true, false]
  ])('with needsOthers %s starts the room hidden: %s', (needsOthers, hidden) => {
    const setRoomHidden = vi.fn()

    mountWizard({ needsOthers }, setRoomHidden)

    expect(setRoomHidden).toHaveBeenCalledWith(hidden)
  })

  it.each([
    { isLoading: true, spinners: 1 },
    { isLoading: false, spinners: 0 }
  ])(
    'shows $spinners spinner beside a field loading: $isLoading',
    async ({ isLoading, spinners }) => {
      // Arrange
      const wrapper = mountWizard()

      // Act
      await wrapper.setProps({
        configFields: [
          { type: 'select', key: 'song', label: 'Song', value: 'a', options: [], isLoading }
        ]
      })

      // Assert
      expect(wrapper.findAll('.lui-row__spinner')).toHaveLength(spinners)
    }
  )
})

describe('LobbyUIWizard in a layout', () => {
  it('moves the multiplayer options into the chat panel', async () => {
    // Arrange
    const Room = defineComponent({
      render: () =>
        h(
          LobbyLayout,
          { phase: 'lobby' },
          {
            default: () =>
              h(LobbyUIWizard, {
                playerName: 'Player',
                playerColor: '#fff',
                isHost: true,
                playerList: [],
                roomId: 'room',
                matchmakerRoom: 'matchmaker',
                configFields: [
                  { type: 'checkbox', key: 'hold', label: 'Hold notes', value: false },
                  {
                    type: 'checkbox',
                    key: 'mode',
                    label: 'Mode',
                    value: false,
                    multiplayer: true
                  }
                ]
              }),
            sidebar: () => h('p', 'Chat')
          }
        )
    })

    // Act
    const wrapper = mount(Room, { global: { plugins: [createPinia()] } })
    await nextTick()

    // Assert
    const panel = wrapper.get('.lobby-layout__sidebar')
    expect(panel.text()).toContain('Private')
    expect(panel.text()).toContain('Mode')
    expect(panel.text()).not.toContain('Hold notes')
    expect(wrapper.get('.lobby-layout__main').text()).toContain('Hold notes')
  })
})
