import {
  AVATAR_COLORS,
  AVATAR_DEFAULT,
  AVATAR_EYES,
  AVATAR_HAIRS,
  AVATAR_MOUTHS
} from '@/config/avatar'
import type { AvatarConfig } from '@/types/avatar'

const pickFrom = <T extends string>(options: readonly T[], value: unknown, fallback: T): T =>
  options.find((option) => option === value) ?? fallback

/**
 * Anything off the wire or out of storage is checked here, so a bad value never reaches the SVG.
 * @param input - the untrusted value to check
 * @returns a complete avatar, with any bad layer replaced by its default
 */
export const normalizeAvatar = (input: unknown): AvatarConfig => {
  const source =
    typeof input === 'object' && input !== null ? (input as Record<string, unknown>) : {}
  return {
    eyes: pickFrom(AVATAR_EYES, source.eyes, AVATAR_DEFAULT.eyes),
    mouth: pickFrom(AVATAR_MOUTHS, source.mouth, AVATAR_DEFAULT.mouth),
    hair: pickFrom(AVATAR_HAIRS, source.hair, AVATAR_DEFAULT.hair),
    color: pickFrom(AVATAR_COLORS, source.color, AVATAR_DEFAULT.color)
  }
}

const pickRandom = <T>(options: readonly T[], randomValue: number): T =>
  options[Math.min(options.length - 1, Math.floor(randomValue * options.length))]

/**
 * Builds a random avatar, one independent pick per layer.
 * @param randomSource - returns a number from 0 up to but not including 1
 * @returns a complete avatar
 */
export const randomAvatar = (randomSource: () => number = Math.random): AvatarConfig => ({
  eyes: pickRandom(AVATAR_EYES, randomSource()),
  mouth: pickRandom(AVATAR_MOUTHS, randomSource()),
  hair: pickRandom(AVATAR_HAIRS, randomSource()),
  color: pickRandom(AVATAR_COLORS, randomSource())
})
