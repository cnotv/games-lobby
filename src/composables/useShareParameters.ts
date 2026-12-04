import { provide, watch, type InjectionKey } from 'vue'
import { useRoute, useRouter, type LocationQuery } from 'vue-router'

/** What the surrounding game adds to a share link, for the button that copies it. */
export const SHARE_PARAMETERS_KEY: InjectionKey<() => Record<string, string>> =
  Symbol('share-params')

const withoutKeys = (query: LocationQuery, keys: readonly string[]): LocationQuery =>
  Object.fromEntries(Object.entries(query).filter(([key]) => !keys.includes(key)))

/**
 * Offers a game's options to the share button. The address never gains them: those a link arrived
 * with are taken off once the game has read them, so they cannot go stale or override a later pick.
 * @param getParameters - The options as they are when the link is copied
 * @param keys - Every query key those options use
 */
export const useShareParameters = (
  getParameters: () => Record<string, string>,
  keys: readonly string[]
): void => {
  const route = useRoute()
  const router = useRouter()
  const { path } = route

  provide(SHARE_PARAMETERS_KEY, getParameters)

  // Watched, because another writer of the address may put back what was just taken off.
  watch(
    () => route.query,
    (query) => {
      // The player is on the way elsewhere, whose address is not ours to write.
      if (route.path !== path || !keys.some((key) => key in query)) return
      void router.replace({ query: withoutKeys(query, keys) })
    },
    { immediate: true }
  )
}
