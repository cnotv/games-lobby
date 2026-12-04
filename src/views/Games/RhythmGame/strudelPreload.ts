import type { SoundLoadProgress } from './types'

/**
 * The Song row's label, which counts the sounds a pick is still waiting for. It stays as short as
 * "Song", so the label column keeps its width and the slider beside it does not move.
 * @param isLoading - Whether the picked song is not ready yet
 * @param sounds - How many of its sounds are in, once its notes are read
 * @returns The label
 */
export const songFieldLabel = (isLoading: boolean, sounds: SoundLoadProgress | null): string =>
  isLoading && sounds !== null ? `${sounds.loaded}/${sounds.total}` : 'Song'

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
