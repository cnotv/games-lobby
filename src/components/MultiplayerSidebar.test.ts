import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import MultiplayerSidebar from './MultiplayerSidebar.vue'
import { ROOM_ID_KEY } from '@/composables/useRoomId'

const mountSidebar = async (game: string, roomId: string) => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: MultiplayerSidebar, meta: { game } }]
  })
  await router.push('/')
  return mount(MultiplayerSidebar, {
    props: { players: [], localPeerId: 'me', messages: [] },
    global: { plugins: [router], provide: { [ROOM_ID_KEY as symbol]: ref(roomId) } }
  })
}

describe('MultiplayerSidebar head', () => {
  it('names the game and the room before the players', async () => {
    // Arrange
    const wrapper = await mountSidebar('Pictionary', '3f9a2c1e-0000-4000-8000-000000000000')

    // Act
    const head = wrapper.get('.multiplayer-sidebar__head')

    // Assert
    expect(head.get('h2').text()).toBe('Pictionary')
    expect(head.text()).toContain('3F9A2C')
  })
})
