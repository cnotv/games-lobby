import { provide, ref, watch, type InjectionKey, type Ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

// Kept for the tab's lifetime, so an id made up here is still known as one after a reload.
const OWN_ROOM_IDS_KEY = 'lobby-own-room-ids'

const readOwnRoomIds = (): string[] =>
  (sessionStorage.getItem(OWN_ROOM_IDS_KEY) ?? '').split(',').filter(Boolean)

/**
 * Make up a room ID and remember it as this tab's own, as opposed to one that came from a link.
 * @returns The new room ID.
 */
export const createRoomId = (): string => {
  const roomId = crypto.randomUUID()
  sessionStorage.setItem(OWN_ROOM_IDS_KEY, [...readOwnRoomIds(), roomId].join(','))
  return roomId
}

/** The room the surrounding game is in, for what shares it, such as the game header. */
export const ROOM_ID_KEY: InjectionKey<Ref<string>> = Symbol('room-id')

/**
 * Resolve the room ID from the current route query, or make one up, and offer it to
 * the components below.
 * @returns Reactive `roomId` ref and the resolved string value.
 */
export const useRoomId = () => {
  const route = useRoute()
  const resolved = (route.query.room as string | undefined) ?? createRoomId()

  const roomId = ref(resolved)
  provide(ROOM_ID_KEY, roomId)

  return { roomId, resolvedRoomId: resolved }
}

/**
 * Keeps an ID this tab made up out of the address; the share button is what hands it out. An ID
 * from a link or a match stays, so a reload goes back to that room.
 */
export const useOwnRoomIdOutOfUrl = (): void => {
  const route = useRoute()
  const router = useRouter()
  const { path } = route

  watch(
    () => route.query.room,
    (urlRoomId) => {
      // The player is on the way elsewhere, whose address is not ours to write.
      if (route.path !== path || !readOwnRoomIds().includes(String(urlRoomId))) return
      const otherQuery = Object.fromEntries(
        Object.entries(route.query).filter(([key]) => key !== 'room')
      )
      void router.replace({ query: otherQuery })
    },
    { immediate: true }
  )
}
