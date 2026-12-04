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
 * Keep the address in step with Private: a room open to others carries its ID there, ready to be
 * shared, and a private one drops an ID this tab made up. An ID from a link or a match stays.
 * @param isPrivate - Whether the room is private.
 * @param getRoomId - The room the player is in.
 */
export const useRoomIdInUrl = (isPrivate: Ref<boolean>, getRoomId: () => string): void => {
  const route = useRoute()
  const router = useRouter()
  const { path } = route

  watch(
    [isPrivate, () => route.query.room],
    ([isHidden, urlRoomId]) => {
      // The player is on the way elsewhere, whose address is not ours to write.
      if (route.path !== path) return
      const { room, ...otherQuery } = route.query
      if (!isHidden && !urlRoomId) router.replace({ query: { ...otherQuery, room: getRoomId() } })
      if (isHidden && readOwnRoomIds().includes(String(room))) router.replace({ query: otherQuery })
    },
    { immediate: true }
  )
}
