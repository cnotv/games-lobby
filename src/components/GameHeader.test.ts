import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { defineComponent, h } from 'vue'
import { useRoomId } from '@/composables/useRoomId'
import GameHeader from './GameHeader.vue'

vi.mock('vue-router', () => ({
  useRouter: () => ({ replace: vi.fn() }),
  useRoute: () => ({ query: { room: '5969305b-room' } })
}))

// A game only asks for its room; the header needs nothing handed to it.
const Game = defineComponent({
  setup: () => {
    useRoomId()
    return () => h(GameHeader)
  }
})

const mountInside = (component: typeof Game | typeof GameHeader) =>
  mount(component, { global: { plugins: [createPinia()] } })

describe('GameHeader', () => {
  it('copies the address with the room from an icon button, without showing its id', async () => {
    // Arrange
    const writeText = vi.fn()
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } })
    window.history.replaceState(null, '', '/games/RhythmGame?speed=100')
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

  it('offers no share button outside a room', () => {
    expect(mountInside(GameHeader).find('[aria-label="Share link"]').exists()).toBe(false)
  })
})
