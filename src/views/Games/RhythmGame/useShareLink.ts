import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { buildShareQuery, readShareQuery } from './shareLink'
import type { RgShareOption, RgShareSettings } from './types'

/**
 * Keeps the picked start page options in the address, so copying it shares them. An option nobody
 * picked stays out, and the opener keeps their own.
 * @param getSettings - The options as they are now
 * @returns Marks an option as picked, or forgets it
 */
export const useShareLink = (getSettings: () => RgShareSettings) => {
  const route = useRoute()
  const router = useRouter()
  const { path } = route
  const picked = ref(Object.keys(readShareQuery(route.query)) as RgShareOption[])

  // Only a change writes: on opening, the address already says what is being restored.
  watch(
    () => JSON.stringify(buildShareQuery({}, getSettings(), picked.value)),
    () => {
      // The player is on the way elsewhere, whose address is not ours to write.
      if (route.path !== path) return
      void router.replace({ query: buildShareQuery(route.query, getSettings(), picked.value) })
    }
  )

  const markPicked = (option: RgShareOption): void => {
    if (!picked.value.includes(option)) picked.value = [...picked.value, option]
  }
  const forgetPicked = (option: RgShareOption): void => {
    picked.value = picked.value.filter((candidate) => candidate !== option)
  }

  return { markPicked, forgetPicked }
}
