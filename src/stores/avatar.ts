import { defineStore } from 'pinia'
import { ref } from 'vue'
import { normalizeAvatar, randomAvatar } from '@/components/Avatar/avatarConfig'
import { AVATAR_STORAGE_KEY } from '@/config/avatar'
import type { AvatarConfig } from '@/types/avatar'
import { readStorage, writeStorage } from '@/utils/storage'

const loadAvatar = (): AvatarConfig => {
  const stored = readStorage(AVATAR_STORAGE_KEY)
  if (!stored) return randomAvatar()
  try {
    return normalizeAvatar(JSON.parse(stored))
  } catch {
    return randomAvatar()
  }
}

/** The player's own avatar, kept between visits; a new player starts with a random one. */
export const useAvatarStore = defineStore('avatar', () => {
  const avatar = ref<AvatarConfig>(loadAvatar())

  const setAvatar = (next: AvatarConfig): void => {
    avatar.value = next
    writeStorage(AVATAR_STORAGE_KEY, JSON.stringify(next))
  }
  setAvatar(avatar.value)

  return { avatar, setAvatar }
})
