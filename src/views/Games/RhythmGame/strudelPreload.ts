import type { SoundLoadProgress } from './types'

/**
 * The Song row's label, which says what a pick is still waiting for.
 * @param isLoading - Whether the picked song is not ready yet
 * @param sounds - How many of its sounds are in, once its notes are read
 * @returns The label
 */
export const songFieldLabel = (isLoading: boolean, sounds: SoundLoadProgress | null): string => {
  if (!isLoading) return 'Song'
  return sounds === null
    ? 'Song (reading notes)'
    : `Song (loading sounds ${sounds.loaded}/${sounds.total})`
}

/**
 * Waits for a song's sounds, but never for good: a slow or broken download must not lock the
 * lobby, where the round only starts with some sounds still missing.
 * @param preload - Fetches the sounds
 * @param limitMs - The longest the round is held back
 * @returns once the sounds are in, have failed, or the limit has passed
 */
export const preloadSongSounds = (preload: () => Promise<void>, limitMs: number): Promise<void> =>
  new Promise((resolve) => {
    const limit = setTimeout(resolve, limitMs)
    void preload()
      .catch(() => undefined)
      .then(() => {
        clearTimeout(limit)
        resolve()
      })
  })
