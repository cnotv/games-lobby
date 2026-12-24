import { AVATAR_DEFAULT, AVATAR_EYES, AVATAR_HAIRS, AVATAR_MOUTHS } from '@/config/avatar'
import type { AvatarConfig } from '@/types/avatar'
import { randomPick } from '@/utils/playerProfile'

const pickFrom = <T extends string>(options: readonly T[], value: unknown, fallback: T): T =>
  options.find((option) => option === value) ?? fallback

/**
 * Anything off the wire or out of storage is checked here, so a bad value never reaches the SVG.
 * @param input - the untrusted value to check
 * @returns a complete avatar, with any bad layer replaced by its default
 */
export const normalizeAvatar = (input: unknown): AvatarConfig => {
  const source: Partial<Record<keyof AvatarConfig, unknown>> =
    typeof input === 'object' && input !== null ? input : {}
  return {
    eyes: pickFrom(AVATAR_EYES, source.eyes, AVATAR_DEFAULT.eyes),
    mouth: pickFrom(AVATAR_MOUTHS, source.mouth, AVATAR_DEFAULT.mouth),
    hair: pickFrom(AVATAR_HAIRS, source.hair, AVATAR_DEFAULT.hair)
  }
}

/**
 * Builds a random avatar, one independent pick per layer.
 * @returns a complete avatar
 */
export const randomAvatar = (): AvatarConfig => ({
  eyes: randomPick(AVATAR_EYES),
  mouth: randomPick(AVATAR_MOUTHS),
  hair: randomPick(AVATAR_HAIRS)
})

/**
 * Steps through a list, wrapping at both ends.
 * @param options - the values to step through
 * @param current - the value to step from; one not in the list counts as before the first
 * @param step - 1 for the next value, -1 for the previous one
 * @returns the value one step away
 */
export const cycleOption = <T>(options: readonly T[], current: T, step: 1 | -1): T => {
  const index = Math.max(options.indexOf(current), step === 1 ? -1 : 0)
  return options[(index + step + options.length) % options.length]
}
