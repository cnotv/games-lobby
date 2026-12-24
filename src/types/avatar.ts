import type { AVATAR_EYES, AVATAR_HAIRS, AVATAR_MOUTHS } from '@/config/avatar'

export type AvatarEyes = (typeof AVATAR_EYES)[number]
export type AvatarMouth = (typeof AVATAR_MOUTHS)[number]
export type AvatarHair = (typeof AVATAR_HAIRS)[number]

/** The colour is not here: an avatar is painted in its player's own colour. */
export type AvatarConfig = {
  eyes: AvatarEyes
  mouth: AvatarMouth
  hair: AvatarHair
}
