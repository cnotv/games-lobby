import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import GameHeader from './GameHeader.vue'

vi.mock('vue-router', () => ({ useRouter: () => ({ replace: vi.fn() }) }))

const mountHeader = (roomId?: string) =>
  mount(GameHeader, { props: { roomId }, global: { plugins: [createPinia()] } })

describe('GameHeader', () => {
  it('shares the room through an icon button, without showing its id', async () => {
    // Arrange
    const wrapper = mountHeader('5969305b-room')

    // Act
    await wrapper.find('[aria-label="Share link"]').trigger('click')

    // Assert
    expect(wrapper.emitted('copyLink')).toHaveLength(1)
    expect(wrapper.text()).not.toContain('5969305b')
  })

  it('offers no share button without a room', () => {
    expect(mountHeader().find('[aria-label="Share link"]').exists()).toBe(false)
  })
})
