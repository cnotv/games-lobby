import { mount, flushPromises } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { useShareParameters } from './useShareParameters'

describe('useShareParameters', () => {
  it('takes the options a link arrived with off the address, and keeps the rest', async () => {
    // Arrange
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/:pathMatch(.*)*', component: { render: () => null } }]
    })
    await router.push('/games/RhythmGame?speed=100&hold=0&room=abc')
    const Game = defineComponent({
      setup: () => useShareParameters(() => ({}), ['speed', 'hold']),
      render: () => null
    })

    // Act
    mount(Game, { global: { plugins: [router] } })
    await flushPromises()

    // Assert
    expect(router.currentRoute.value.query).toEqual({ room: 'abc' })
  })
})
