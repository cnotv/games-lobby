import { mount, flushPromises } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'
import { defineComponent } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { createRoomId, useOwnRoomIdOutOfUrl } from './useRoomId'

const openRoom = async (address: string) => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:pathMatch(.*)*', component: { render: () => null } }]
  })
  await router.push(address)
  const Room = defineComponent({
    setup: () => useOwnRoomIdOutOfUrl(),
    render: () => null
  })
  mount(Room, { global: { plugins: [router] } })
  await flushPromises()
  return router
}

describe('useOwnRoomIdOutOfUrl', () => {
  beforeEach(() => sessionStorage.clear())

  it('drops an ID made up here and keeps the rest of the address', async () => {
    const roomId = createRoomId()

    const router = await openRoom(`/games/SquaresMultiplayer?room=${roomId}&experimental=1`)

    expect(router.currentRoute.value.query).toEqual({ experimental: '1' })
  })

  it('keeps an ID that came from a link', async () => {
    const router = await openRoom('/?room=shared')

    expect(router.currentRoute.value.query).toEqual({ room: 'shared' })
  })
})
