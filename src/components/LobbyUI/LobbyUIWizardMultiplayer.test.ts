import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import LobbyUIWizardMultiplayer from './LobbyUIWizardMultiplayer.vue'

const mountProfile = (others = [{ id: 'b', name: 'Other', color: '#000' }]) =>
  mount(LobbyUIWizardMultiplayer, {
    global: { plugins: [createPinia()] },
    props: {
      playerName: 'Player',
      playerColor: '#fff',
      playerList: [{ id: 'a', name: 'Player', color: '#fff' }, ...others]
    }
  })

describe('LobbyUIWizardMultiplayer', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('offers the name field to a player who is alone', () => {
    expect(mountProfile([]).find('input').exists()).toBe(true)
  })

  it('applies a typed name after one second of quiet', async () => {
    const wrapper = mountProfile()
    const input = wrapper.get('input')
    // setValue would also fire change, which applies at once
    const type = (name: string) => {
      input.element.value = name
      return input.trigger('input')
    }
    await type('Ne')
    vi.advanceTimersByTime(900)
    await type('New')
    vi.advanceTimersByTime(900)
    expect(wrapper.emitted('nameChange')).toBeUndefined()
    vi.advanceTimersByTime(100)
    expect(wrapper.emitted('nameChange')).toHaveLength(1)
  })
})
