import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { defineComponent, h } from 'vue'
import { useRoomId } from '@/composables/useRoomId'
import { useShareParameters } from '@/composables/useShareParameters'
import GameHeader from './GameHeader.vue'

vi.mock('vue-router', () => ({
  useRouter: () => ({ replace: vi.fn() }),
  useRoute: () => ({ query: { room: '5969305b-room' } })
}))

// A game only asks for its room; the header needs nothing handed to it.
const Game = defineComponent({
  setup: () => {
    useRoomId()
    useShareParameters(() => ({ speed: '100' }), ['speed'])
    return () => h(GameHeader)
  }
})

const mountInside = (component: typeof Game | typeof GameHeader) =>
  mount(component, { global: { plugins: [createPinia()] } })

describe('GameHeader', () => {
  it('copies the address with the game options and room from an icon button, without showing its id', async () => {
    // Arrange
    const writeText = vi.fn()
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } })
    window.history.replaceState(null, '', '/games/RhythmGame')
    const wrapper = mountInside(Game)

    // Act
    await wrapper.find('[aria-label="Share link"]').trigger('click')

    // Assert
    expect(writeText).toHaveBeenCalledWith(
      `${window.location.origin}/games/RhythmGame?speed=100&room=5969305b-room`
    )
    expect(wrapper.text()).not.toContain('5969305b')
    vi.unstubAllGlobals()
  })

  it('opens the share sheet with the room link on a phone', async () => {
    // Arrange
    const share = vi.fn().mockResolvedValue(undefined)
    const writeText = vi.fn()
    vi.stubGlobal('navigator', { ...navigator, share, clipboard: { writeText } })
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    window.history.replaceState(null, '', '/games/RhythmGame')
    const wrapper = mountInside(Game)

    // Act
    await wrapper.find('[aria-label="Share link"]').trigger('click')

    // Assert
    expect(share).toHaveBeenCalledWith(
      expect.objectContaining({
        url: `${window.location.origin}/games/RhythmGame?speed=100&room=5969305b-room`
      })
    )
    expect(writeText).not.toHaveBeenCalled()
    vi.unstubAllGlobals()
  })

  it('offers no share button outside a room', () => {
    expect(mountInside(GameHeader).find('[aria-label="Share link"]').exists()).toBe(false)
  })
})

describe('GameHeader fullscreen', () => {
  const stubFullscreen = (isEnabled: boolean | undefined): ReturnType<typeof vi.fn> => {
    const requestFullscreen = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(document, 'fullscreenEnabled', { value: isEnabled, configurable: true })
    document.documentElement.requestFullscreen = requestFullscreen
    return requestFullscreen
  }

  it('enters fullscreen on the whole page from an icon button', async () => {
    // Arrange
    const requestFullscreen = stubFullscreen(true)
    const wrapper = mountInside(GameHeader)

    // Act
    await wrapper.find('[aria-label="Fullscreen"]').trigger('click')

    // Assert
    expect(requestFullscreen).toHaveBeenCalled()
  })

  it.each([false, undefined])(
    'hides the button where fullscreen is not allowed (%s)',
    (isEnabled) => {
      // Arrange
      stubFullscreen(isEnabled)

      // Act
      const wrapper = mountInside(GameHeader)

      // Assert
      expect(wrapper.find('[aria-label="Fullscreen"]').exists()).toBe(false)
    }
  )
})

describe('GameHeader leave dialog', () => {
  it('tells the game while it asks whether to leave', async () => {
    // Arrange
    const wrapper = mount(GameHeader, {
      props: { phase: 'playing' },
      global: { plugins: [createPinia()] }
    })

    // Act
    await wrapper.find('[aria-label="Back to the game start"]').trigger('click')
    wrapper.findComponent({ name: 'LobbyUIConfirm' }).vm.$emit('cancel')

    // Assert
    expect(wrapper.emitted('leaveDialog')).toEqual([[true], [false]])
  })
})
