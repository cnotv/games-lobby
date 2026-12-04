import { mount, flushPromises } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'
import { defineComponent, ref } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { createRoomId, useRoomIdInUrl } from './useRoomId'

const openRoom = async (address: string, roomId: string, isPrivate: boolean) => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:pathMatch(.*)*', component: { render: () => null } }]
  })
  await router.push(address)
  const privacy = ref(isPrivate)
  const Room = defineComponent({
    setup: () => useRoomIdInUrl(privacy, () => roomId),
    render: () => null
  })
  mount(Room, { global: { plugins: [router] } })
  await flushPromises()
  return { router, privacy }
}

describe('useRoomIdInUrl', () => {
  beforeEach(() => sessionStorage.clear())

  it('drops an ID made up here while the room is private, and shows it once it opens', async () => {
    const roomId = createRoomId()

    const { router, privacy } = await openRoom(
      `/games/SquaresMultiplayer?room=${roomId}`,
      roomId,
      true
    )
    expect(router.currentRoute.value.query).toEqual({})

    privacy.value = false
    await flushPromises()
    expect(router.currentRoute.value.query).toEqual({ room: roomId })
  })

  it('keeps an ID that came from a link, private or not', async () => {
    const { router } = await openRoom('/?room=shared', 'shared', true)

    expect(router.currentRoute.value.query).toEqual({ room: 'shared' })
  })
})
