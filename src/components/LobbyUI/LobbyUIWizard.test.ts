import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import LobbyUIWizard from './LobbyUIWizard.vue'
import type { LobbyConfigField } from '@/types/lobbyWizard'
import LobbyLayout from '@/layout/LobbyLayout.vue'

const startSearching = vi.fn()
vi.mock('@/composables/useGameLobby', () => ({
  useGameLobby: () => ({
    isSearching: ref(false),
    pendingRequests: ref([]),
    startSearching,
    stopSearching: vi.fn(),
    announceRoom: vi.fn(),
    acceptRequest: vi.fn(),
    ignoreRequest: vi.fn(),
    displayName: (peerId: string) => peerId
  })
}))

const router = createRouter({
  history: createMemoryHistory(),
  routes: [{ path: '/', component: { render: () => null } }]
})

const modeField = (value: string): LobbyConfigField => ({
  type: 'select',
  key: 'mode',
  label: 'Mode',
  value,
  options: [
    { value: 'a', label: 'A' },
    { value: 'b', label: 'B' }
  ]
})

const mountWizard = (
  extra: { needsOthers?: boolean; isHost?: boolean; configFields?: LobbyConfigField[] } = {},
  setRoomHidden = vi.fn()
) =>
  mount(LobbyUIWizard, {
    global: { plugins: [createPinia(), router], provide: { setRoomHidden } },
    props: {
      playerName: 'Player',
      playerColor: '#fff',
      isHost: true,
      playerList: [],
      roomId: 'room',
      matchmakerRoom: 'matchmaker',
      configFields: [],
      ...extra,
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

  it('puts the last options back when the setup opens', () => {
    localStorage.setItem('lobby-config:matchmaker', '{"mode":"b"}')

    const wrapper = mountWizard({ configFields: [modeField('a')] })

    expect(wrapper.emitted('configChange')).toEqual([['mode', 'b']])
  })

  it('leaves a guest on what the host chose', () => {
    localStorage.setItem('lobby-config:matchmaker', '{"mode":"b"}')

    const wrapper = mountWizard({ isHost: false, configFields: [modeField('a')] })

    expect(wrapper.emitted('configChange')).toBeUndefined()
  })

  it('restores an option that only appears after another is set', async () => {
    localStorage.setItem('lobby-config:matchmaker', '{"mode":"b","rounds":4}')
    const rounds: LobbyConfigField = {
      type: 'number',
      key: 'rounds',
      label: 'Rounds',
      value: 3,
      min: 1,
      max: 5
    }
    const wrapper = mountWizard({ configFields: [modeField('a')] })

    await wrapper.setProps({ configFields: [modeField('b'), rounds] })

    expect(wrapper.emitted('configChange')).toEqual([
      ['mode', 'b'],
      ['rounds', 4]
    ])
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
    { isLoading: true, loaders: 1 },
    { isLoading: false, loaders: 0 }
  ])(
    'shows $loaders loaders beside a field loading: $isLoading',
    async ({ isLoading, loaders }) => {
      // Arrange
      const wrapper = mountWizard()

      // Act
      await wrapper.setProps({
        configFields: [
          { type: 'select', key: 'song', label: 'Song', value: 'a', options: [], isLoading }
        ]
      })

      // Assert
      expect(wrapper.findAll('.lui-row__loader')).toHaveLength(loaders)
    }
  )
})

describe('LobbyUIWizard with a twin in the room', () => {
  const twin = { name: 'Player', color: '#fff' }
  const playerList = [
    { id: 'a', ...twin },
    { id: 'b', ...twin }
  ]

  it('gives a guest a name and colour nobody has', async () => {
    const wrapper = mountWizard()

    await wrapper.setProps({ isHost: false, playerList })

    const [[name]] = wrapper.emitted('update:playerName') as string[][]
    const [[color]] = wrapper.emitted('update:playerColor') as string[][]
    expect(name).not.toBe(twin.name)
    expect(color).not.toBe(twin.color)
  })

  it.each([
    ['the host', true, playerList],
    [
      'a guest sharing only the name',
      false,
      [playerList[0], { id: 'b', name: 'Player', color: '#000' }]
    ]
  ])('leaves %s as they are', async (_who, isHost, players) => {
    const wrapper = mountWizard()

    await wrapper.setProps({ isHost, playerList: players })

    expect(wrapper.emitted('update:playerName')).toBeUndefined()
  })
})

describe('LobbyUIWizard in a layout', () => {
  it('keeps Mode and Private on the page, and only the player in the panel', async () => {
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
                playerList: [
                  { id: 'a', name: 'Player', color: '#fff' },
                  { id: 'b', name: 'Other', color: '#000' }
                ],
                roomId: 'room',
                matchmakerRoom: 'matchmaker',
                configFields: [{ type: 'checkbox', key: 'mode', label: 'Mode', value: false }]
              }),
            sidebar: () => h('p', 'Chat')
          }
        )
    })

    // Act
    const wrapper = mount(Room, { global: { plugins: [createPinia(), router] } })
    await nextTick()

    // Assert
    const main = wrapper.get('.lobby-layout__main').text()
    expect(main).toContain('Mode')
    expect(main).toContain('Private')
    const panel = wrapper.get('.lobby-layout__sidebar').text()
    expect(panel).toContain('Name')
    expect(panel).not.toContain('Private')
  })
})
